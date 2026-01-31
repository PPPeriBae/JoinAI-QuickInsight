# -*- coding: utf-8 -*-
"""
统一聊天接口路由
根据mode参数路由到不同的功能模块（report/ui/ppt/deepinsight）
支持会话管理和历史消息查询
"""
import json
import logging
import uuid
import tempfile
import os
import asyncio
from pathlib import Path
from typing import Optional, Dict, Any
from datetime import datetime
from html import escape

import httpx
from fastapi import APIRouter, HTTPException, File, UploadFile, Form, Header, Query
from fastapi.responses import StreamingResponse, JSONResponse
from app.services.sensitive_word_filter import check_sensitive_words, SENSITIVE_WORD_RESPONSE,SENSITIVE_WORD_RESPONSE1,check_sensitive_intent, SENSITIVE_INTENT_RESPONSE
from app.database import get_database
from app.services.chat_session_service import get_chat_session_service
from app.services.chat_task_service import get_chat_task_service
from app.services.chat_task_runtime import runtime_manager, ChatTaskRuntimeState
from app.routers.chat.models import ChatHistoryResponse, ChatErrorResponse, ChatMessage
from app.routers.report.file_utils import validate_file_extension
from app.routers.report.models import SSEEventType
from app.routers.deepinsight_helper import query_deepinsight_project
# 导入现有的报告生成函数（复用逻辑）
from app.routers.report_router_v2 import (
    _format_sse,
    _get_actual_model,
    _generate_html_stream_v3,
    _extract_image_placeholders_from_html,
    _get_image_searcher,
    _parse_image_title,
    _search_with_multiple_words,
    SUPPORTED_EXTENSIONS
)
from app.services.bocha_search import (
    get_bocha_search_service,
    BochaSearchError,
    BochaSearchType,
)
from app.services.stats_service import StatsService

router = APIRouter()
logger = logging.getLogger(__name__)

# DeepInsight服务配置
DEEPINSIGHT_BASE_URL = os.getenv("DEEPINSIGHT_BASE_URL", "http://deepinsight-service:8000")
DEEPINSIGHT_REQUEST_TIMEOUT = 30  # 请求超时30秒


def _replace_image_placeholders_in_html(html_content: str, image_url_mapping: Dict[str, str]) -> str:
    """
    替换HTML中的图片占位符为实际URL

    Args:
        html_content: 包含占位符的HTML内容
        image_url_mapping: placeholder_id到实际URL的映射 {placeholder_id: url}

    Returns:
        替换后的HTML内容
    """
    import re

    if not image_url_mapping:
        return html_content

    result = html_content
    for placeholder_id, url in image_url_mapping.items():
        # 对URL进行HTML转义，防止特殊字符破坏HTML
        escaped_url = escape(url, quote=True)
        # 匹配 src="IMAGE_PLACEHOLDER_xxx" 的模式，替换为实际URL
        # 兼容 LLM 拼写错误：PLACEHOLDER / PACEHOLDER / PLACEHODLER 等
        pattern = re.compile(
            f'src=["\']IMAGE_P[LA]*CE?H?O?L?DER_{placeholder_id}["\']',
            re.IGNORECASE
        )
        replacement = f'src="{escaped_url}"'
        result = pattern.sub(replacement, result)
        logger.debug(f"替换占位符: IMAGE_PLACEHOLDER_{placeholder_id} -> {escaped_url}")

    return result


def _extract_staff_code_from_header(authorization: Optional[str]) -> Optional[str]:
    """
    从Authorization头中提取用户staffCode
    
    Args:
        authorization: Authorization头的值（格式: "Bearer <staffCode>"）
        
    Returns:
        用户staffCode，如果提取失败则返回None
    """
    if not authorization:
        return None
    
    parts = authorization.split()
    if len(parts) == 2 and parts[0].lower() == "bearer":
        return parts[1]
    
    return None


async def _stream_task_events(task_state: ChatTaskRuntimeState):
    queue = runtime_manager.subscribe(task_state)
    try:
        yield _format_sse("init", {
            "task_id": task_state.task_id,
            "message_id": task_state.assistant_message_id,
            "status": task_state.status,
        })
        while True:
            payload = await queue.get()
            if payload is None:
                break
            yield payload
    finally:
        runtime_manager.unsubscribe(task_state, queue)


async def _run_report_task(
    *,
    task_state: ChatTaskRuntimeState,
    query: str,
    model: str,
    message_id: str,
    staff_code: str,
    use_search: bool,
    search_type: str,
    file_content_bytes: Optional[bytes],
    file_filename: Optional[str],
):
    request_id = f"chat_report_{message_id}"
    assistant_message_id = task_state.assistant_message_id
    full_html_content = ""
    image_url_mapping: Dict[str, str] = {}
    image_count = 0
    step_start_times: Dict[str, float] = {}
    last_persist_time = 0.0
    last_persist_len = 0

    def _update_step(step_id: str, **updates):
        for idx, step in enumerate(task_state.steps):
            if step.get("id") == step_id:
                task_state.steps[idx] = {**step, **updates}
                return

    async def _persist_runtime(force: bool = False):
        nonlocal last_persist_time, last_persist_len
        if task_service is None:
            return
        now = asyncio.get_event_loop().time()
        content_len = len(task_state.content)
        if not force and (now - last_persist_time) < 1.0 and (content_len - last_persist_len) < 1000:
            return
        last_persist_time = now
        last_persist_len = content_len
        await task_service.update_task(task_state.task_id, {
            "runtime": {
                "content_partial": task_state.content,
                "steps": task_state.steps,
                "search_results": task_state.search_results,
                "images": task_state.images,
            }
        })

    db = get_database()
    task_service = get_chat_task_service(db) if db is not None else None

    if task_service is not None:
        await task_service.update_task(task_state.task_id, {"status": "running"})

    try:
        content_material = ""

        if file_content_bytes and file_filename:
            step_start_times["search"] = asyncio.get_event_loop().time()
            _update_step("search", status="loading", description="正在解析文件...", started_at=datetime.utcnow().isoformat())
            await _persist_runtime(force=True)
            runtime_manager.publish(task_state, _format_sse(SSEEventType.SEARCH_START, {
                "message": "正在解析文件...",
                "type": "file",
                "message_id": message_id
            }))

            if not validate_file_extension(file_filename, SUPPORTED_EXTENSIONS):
                raise HTTPException(status_code=400, detail="不支持的文件类型")

            with tempfile.TemporaryDirectory(prefix=f"chat_report_{message_id}_") as temp_dir:
                temp_path = Path(temp_dir)
                from app.routers.report.file_utils import get_file_title
                file_title = get_file_title(Path(file_filename))
                file_ext = '.' + file_filename.split('.')[-1].lower()
                file_path = temp_path / f"{file_title}{file_ext}"

                with open(file_path, "wb") as f:
                    f.write(file_content_bytes)

                from app.routers.report.file_utils import extract_text_and_images
                extracted_text, _ = await extract_text_and_images(file_path, temp_path)
                content_material = extracted_text

            duration = int((asyncio.get_event_loop().time() - step_start_times["search"]) * 1000)
            _update_step(
                "search",
                status="done",
                description=f"文件解析完成，提取 {len(extracted_text)} 字符",
                updated_at=datetime.utcnow().isoformat(),
                duration_ms=duration,
            )
            task_state.search_results = {
                "message": f"文件解析完成，提取 {len(extracted_text)} 字符",
                "type": "file",
                "result_count": 0,
                "sources": [],
            }
            await _persist_runtime(force=True)
            runtime_manager.publish(task_state, _format_sse(SSEEventType.SEARCH_DONE, {
                "message": f"文件解析完成，提取 {len(extracted_text)} 字符",
                "type": "file",
                "char_count": len(extracted_text),
                "message_id": message_id
            }))

        if use_search and not file_content_bytes:
            step_start_times["search"] = asyncio.get_event_loop().time()
            _update_step("search", status="loading", description="正在搜索相关资料...", started_at=datetime.utcnow().isoformat())
            await _persist_runtime(force=True)
            runtime_manager.publish(task_state, _format_sse(SSEEventType.SEARCH_START, {
                "message": "正在搜索相关资料...",
                "type": "search",
                "query": query,
                "message_id": message_id
            }))

            try:
                search_service = get_bocha_search_service()
                search_type_enum = BochaSearchType.AI if search_type == "ai" else BochaSearchType.WEB
                search_result = await search_service.search(
                    query=query,
                    search_type=search_type_enum,
                    top_k=15,
                    answer=True,
                    summary=True,
                    count=15,
                )

                sources = []
                if search_result.web_pages:
                    content_material = search_service.format_search_result_for_summary(
                        web_pages=search_result.web_pages,
                        images=search_result.images,
                    )
                    sources = [
                        {
                            "id": idx,
                            "title": page.title,
                            "url": page.url,
                            "snippet": page.snippet or page.summary or "",
                            "site_name": page.site_name or ""
                        }
                        for idx, page in enumerate(search_result.web_pages, start=1)
                    ]

                duration = int((asyncio.get_event_loop().time() - step_start_times["search"]) * 1000)
                _update_step(
                    "search",
                    status="done",
                    description=f"搜索完成，找到 {len(sources)} 条结果",
                    updated_at=datetime.utcnow().isoformat(),
                    duration_ms=duration,
                )
                task_state.search_results = {
                    "message": f"搜索完成，找到 {len(sources)} 条结果",
                    "type": "search",
                    "result_count": len(sources),
                    "sources": sources,
                }
                await _persist_runtime(force=True)
                runtime_manager.publish(task_state, _format_sse(SSEEventType.SEARCH_DONE, {
                    "message": f"搜索完成，找到 {len(sources)} 条结果",
                    "type": "search",
                    "result_count": len(sources),
                    "message_id": message_id,
                    "sources": sources,
                }))

            except BochaSearchError as e:
                runtime_manager.publish(task_state, _format_sse(SSEEventType.ERROR, {
                    "message": f"搜索失败: {str(e)}",
                    "stage": "search",
                    "message_id": message_id
                }))
                task_state.status = "failed"
                if task_service is not None:
                    await task_service.update_task(task_state.task_id, {"status": "failed", "stop_reason": "error"})
                return

        if not content_material:
            runtime_manager.publish(task_state, _format_sse(SSEEventType.ERROR, {
                "message": "没有获取到任何素材，请上传文件或启用搜索",
                "stage": "material",
                "message_id": message_id
            }))
            task_state.status = "failed"
            if task_service is not None:
                await task_service.update_task(task_state.task_id, {"status": "failed", "stop_reason": "error"})
            return

        step_start_times["generate"] = asyncio.get_event_loop().time()
        _update_step("generate", status="loading", description="正在生成内容...", started_at=datetime.utcnow().isoformat())
        await _persist_runtime(force=True)
        runtime_manager.publish(task_state, _format_sse(SSEEventType.GENERATE_START, {
            "message": "正在生成报告...",
            "message_id": assistant_message_id
        }))

        sliding_buffer = ""
        detected_placeholder_ids = set()
        pending_search_tasks = []
        sent_image_ids = set()
        searcher = _get_image_searcher()
        used_urls: set = set()

        async def _search_single_image_task(placeholder: dict) -> Optional[dict]:
            nonlocal used_urls
            try:
                placeholder_id = placeholder["id"]
                alt_text = placeholder["alt"]
                domain = placeholder["domain"]
                parsed = _parse_image_title(f"{alt_text}|{domain}" if domain else alt_text)
                search_words = parsed["search_words"]
                all_words = parsed["all_words"]
                if not search_words:
                    return None
                result = await _search_with_multiple_words(
                    searcher=searcher,
                    search_words=search_words,
                    all_words=all_words,
                    domain=domain,
                    user_query=query,
                    timeout=10.0,
                    exclude_urls=used_urls
                )
                if result:
                    url = result.get("url")
                    hostpage_name = result.get("hostpage_name", "")
                    if url:
                        used_urls.add(url)
                        return {
                            "placeholder_id": placeholder_id,
                            "url": url,
                            "alt": alt_text,
                            "original_alt": alt_text,
                            "hostpage_name": hostpage_name
                        }
            except Exception:
                return None
            return None

        async for chunk in _generate_html_stream_v3(
            search_context=content_material,
            query=query,
            model=model,
            session_id=message_id,
            request_id=request_id
        ):
            if task_state.stop_requested:
                break
            task_state.content += chunk
            full_html_content += chunk
            await _persist_runtime()
            runtime_manager.publish(task_state, _format_sse(SSEEventType.CONTENT, {
                "content": chunk,
                "message_id": assistant_message_id
            }))

            sliding_buffer = (sliding_buffer + chunk)[-300:]
            new_placeholders = _extract_image_placeholders_from_html(sliding_buffer)

            for p in new_placeholders:
                if p["id"] not in detected_placeholder_ids:
                    detected_placeholder_ids.add(p["id"])
                    task = asyncio.create_task(_search_single_image_task(p))
                    pending_search_tasks.append(task)

            for task in pending_search_tasks[:]:
                if task.done() and task not in sent_image_ids:
                    result = task.result()
                    if result and result["placeholder_id"] not in sent_image_ids:
                        image_url_mapping[result["placeholder_id"]] = result["url"]
                        task_state.images[str(result["placeholder_id"])] = {
                            "url": result["url"],
                            "alt": result.get("alt"),
                            "hostpage_name": result.get("hostpage_name"),
                        }
                        await _persist_runtime(force=True)
                        runtime_manager.publish(task_state, _format_sse(SSEEventType.IMAGE_READY, {
                            **result,
                            "message_id": assistant_message_id
                        }))
                        sent_image_ids.add(result["placeholder_id"])

        if not task_state.stop_requested:
            final_placeholders = _extract_image_placeholders_from_html(full_html_content)
            for p in final_placeholders:
                if p["id"] not in detected_placeholder_ids:
                    detected_placeholder_ids.add(p["id"])
                    task = asyncio.create_task(_search_single_image_task(p))
                    pending_search_tasks.append(task)

            if pending_search_tasks:
                for task in asyncio.as_completed(pending_search_tasks):
                    result = await task
                    if result and result["placeholder_id"] not in sent_image_ids:
                        image_url_mapping[result["placeholder_id"]] = result["url"]
                        task_state.images[str(result["placeholder_id"])] = {
                            "url": result["url"],
                            "alt": result.get("alt"),
                            "hostpage_name": result.get("hostpage_name"),
                        }
                        await _persist_runtime(force=True)
                        runtime_manager.publish(task_state, _format_sse(SSEEventType.IMAGE_READY, {
                            **result,
                            "message_id": assistant_message_id
                        }))
                        sent_image_ids.add(result["placeholder_id"])

        final_html_content = _replace_image_placeholders_in_html(
            full_html_content,
            image_url_mapping
        )
        image_count = len(sent_image_ids)

        if task_state.stop_requested:
            task_state.status = "stopped"
            stop_reason = task_state.stop_reason or "user"
            duration = int((asyncio.get_event_loop().time() - step_start_times["generate"]) * 1000)
            _update_step(
                "generate",
                status="stopped",
                description="用户已停止生成",
                updated_at=datetime.utcnow().isoformat(),
                duration_ms=duration,
            )
            await _persist_runtime(force=True)
            if final_html_content.endswith("</br>"):
                final_html_content = f"{final_html_content}灵犀已停止思考"
            elif final_html_content=="":
                final_html_content = f"{final_html_content}灵犀已停止思考"
            else:
                final_html_content = f"{final_html_content}</br>灵犀已停止思考"
            runtime_manager.publish(task_state, _format_sse(SSEEventType.DONE, {
                "message": "已停止",
                "message_id": assistant_message_id
            }))
        else:
            task_state.status = "completed"
            duration = int((asyncio.get_event_loop().time() - step_start_times["generate"]) * 1000)
            _update_step(
                "generate",
                status="done",
                description="内容生成完成",
                updated_at=datetime.utcnow().isoformat(),
                duration_ms=duration,
            )
            await _persist_runtime(force=True)
            runtime_manager.publish(task_state, _format_sse(SSEEventType.DONE, {
                "message": "报告生成完成",
                "message_id": assistant_message_id
            }))

        if task_service is not None:
            await task_service.update_task(task_state.task_id, {
                "status": task_state.status,
                "stop_reason": task_state.stop_reason or ("user" if task_state.status == "stopped" else "unknown"),
            })

        if db is not None:
            session_service = get_chat_session_service(db)
            await session_service.add_message(
                staff_code=staff_code,
                message_id=assistant_message_id,
                role="assistant",
                content=final_html_content,
                mode="report",
                model=model,
                metadata={
                    "user_message_id": message_id,
                    "image_count": image_count,
                    "steps": task_state.steps,
                    "search_results": task_state.search_results,
                    "images": task_state.images,
                },
                task_id=task_state.task_id,
                status=task_state.status,
                stop_reason=task_state.stop_reason or ("user" if task_state.status == "stopped" else "unknown"),
            )

    except Exception as e:
        task_state.status = "failed"
        runtime_manager.publish(task_state, _format_sse(SSEEventType.ERROR, {
            "message": f"生成失败: {str(e)}",
            "stage": "unknown",
            "message_id": message_id
        }))
        if task_service is not None:
            await task_service.update_task(task_state.task_id, {"status": "failed", "stop_reason": "error"})
    finally:
        runtime_manager.close(task_state)
        await runtime_manager.remove(task_state.task_id)

@router.post("/chat")
async def unified_chat_endpoint(
    query: str = Form(...),
    mode: str = Form(...),
    model: str = Form(default="qwen-max"),
    message_id: str = Form(...),
    use_search: bool = Form(default=True),
    search_type: str = Form(default="ai"),
    metadata: Optional[str] = Form(default=None),
    file: Optional[UploadFile] = File(default=None),
    authorization: Optional[str] = Header(None)
):
    """
    统一聊天接口
    
    根据mode参数路由到不同的功能模块：
    - mode='report': 报告生成
    - mode='ui': UI生成（待实现）
    - mode='ppt': PPT生成（待实现）
    - mode='deepinsight': 深度洞察
    
    Args:
        query: 用户查询文本
        mode: 模式选择 'report' | 'ui' | 'ppt' | 'deepinsight'
        model: 使用的模型名称
        message_id: 前端生成的消息ID（时间戳）
        use_search: 是否使用博查搜索，默认True
        search_type: 搜索类型 'ai' | 'web'，默认'ai'
        metadata: deepinsight模式的配置（JSON字符串）
        file: 上传的文件（可选）
        authorization: Authorization头（Bearer <staffCode>）
        
    Returns:
        SSE流式响应
    """
    # 1. 提取用户staffCode
    staff_code = _extract_staff_code_from_header(authorization)
    if not staff_code:
        raise HTTPException(status_code=401, detail="缺少有效的Authorization头")
    
    # 2. 验证mode参数
    supported_modes = ["report", "ui", "ppt", "deepinsight"]
    if mode not in supported_modes:
        raise HTTPException(
            status_code=400, 
            detail=f"不支持的mode: {mode}，支持的模式: {', '.join(supported_modes)}"
        )
    
    logger.info(
        f"[CHAT][MID:{message_id}] 收到请求: "
        f"staffCode={staff_code[:10]}***, mode={mode}, query='{query[:50]}...', "
        f"model={model}, has_file={file is not None}"
    )

    # 3. 敏感词过滤检查
    is_sensitive, matched_word = check_sensitive_words(query)
    is_sensitive_intent, matched_intent = check_sensitive_intent(query)
    if is_sensitive or is_sensitive_intent:
        logger.warning(
            f"[CHAT][MID:{message_id}] 敏感词拦截: "
            f"staffCode={staff_code[:10]}***, matched_word='{matched_word or matched_intent}'"
        )
        response = SENSITIVE_WORD_RESPONSE if is_sensitive else SENSITIVE_INTENT_RESPONSE

        # 根据mode返回不同格式的响应
        if mode == "deepinsight":
            # DeepInsight模式：返回JSON格式
            return JSONResponse(
                status_code=200,
                content={
                    "code": 50010,
                    "message": response,
                    "data": None
                }
            )
        else:
            # Report/UI/PPT模式：返回SSE流式格式
            async def sensitive_word_stream():
                error_data = json.dumps({
                    "message": response,
                    "stage": "sensitive_filter",
                    "message_id": message_id
                }, ensure_ascii=False)
                yield f"event: error\ndata: {error_data}\n\n"

            return StreamingResponse(
                sensitive_word_stream(),
                media_type="text/event-stream",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "Access-Control-Allow-Origin": "*",
                }
            )
    
    logger.info(
        f"[CHAT][MID:{message_id}] 收到请求: "
        f"staffCode={staff_code[:10]}***, mode={mode}, query='{query[:50]}...', "
        f"model={model}, has_file={file is not None}"
    )
    
    
    # 3. 解析metadata（如果有）
    metadata_dict = None
    if metadata:
        try:
            metadata_dict = json.loads(metadata)
            logger.info(f"[CHAT][MID:{message_id}] 收到metadata配置")
        except json.JSONDecodeError as e:
            logger.warning(f"[CHAT][MID:{message_id}] metadata解析失败: {e}")
    
    # 4. 保存用户消息到会话历史
    db = get_database()
    if db is not None:
        session_service = get_chat_session_service(db)
        file_name = file.filename if file and file.filename else None
        
        msg_metadata = {
            "use_search": use_search,
            "search_type": search_type
        }
        if metadata_dict:
            msg_metadata["deepinsight_config"] = metadata_dict
        
        should_insert_user_msg = True
        try:
            if await session_service.message_exists(staff_code, message_id, role="user"):
                should_insert_user_msg = False
        except Exception:
            should_insert_user_msg = True

        if should_insert_user_msg:
            await session_service.add_message(
                staff_code=staff_code,
                message_id=message_id,
                role="user",
                content=query,
                mode=mode,
                model=model,
                file_name=file_name,
                metadata=msg_metadata
            )
    
    # 5. 根据mode路由到不同的处理函数
    if mode == "report":
        return await _handle_report_mode(
            query=query,
            model=model,
            message_id=message_id,
            staff_code=staff_code,
            use_search=use_search,
            search_type=search_type,
            file=file
        )
    elif mode == "ui":
        # TODO: 实现UI生成逻辑
        raise HTTPException(status_code=501, detail="UI生成模式待实现")
    elif mode == "ppt":
        # TODO: 实现PPT生成逻辑
        raise HTTPException(status_code=501, detail="PPT生成模式待实现")
    elif mode == "deepinsight":
        return await _handle_deepinsight_mode(
            query=query,
            model=model,
            message_id=message_id,
            staff_code=staff_code,
            metadata=metadata_dict,
            #project_id=project_id  # 传递project_id用于轮询
        )
    else:
        raise HTTPException(status_code=400, detail=f"未知的mode: {mode}")


async def _handle_report_mode(
    query: str,
    model: str,
    message_id: str,
    staff_code: str,
    use_search: bool,
    search_type: str,
    file: Optional[UploadFile]
):
    """
    处理report模式的请求
    复用现有的报告生成逻辑

    Args:
        query: 用户查询
        model: 模型名称
        message_id: 消息ID
        staff_code: 用户staffCode
        use_search: 是否使用搜索
        search_type: 搜索类型
        file: 上传的文件

    Returns:
        SSE流式响应
    """
    logger.info(f"[CHAT-REPORT][MID:{message_id}] 开始处理报告生成请求")
    
    # 记录API调用统计
    try:
        db = get_database()
        if db is not None:
            stats_service = StatsService(db)
            await stats_service.record_ai_call("chat_report")
    except Exception as e:
        logger.warning(f"[CHAT-REPORT][MID:{message_id}] 统计记录失败: {e}")
    
    # 读取文件内容（如果有）
    file_content_bytes = None
    file_filename = None
    if file and file.filename:
        file_content_bytes = await file.read()
        file_filename = file.filename
        logger.info(
            f"[CHAT-REPORT][MID:{message_id}] 文件已读取: "
            f"{file_filename}, {len(file_content_bytes)} bytes"
        )
    
    task_id = message_id
    assistant_message_id = f"assistant_{message_id}"

    db = get_database()
    task_service = get_chat_task_service(db) if db is not None else None

    task_state, created = await runtime_manager.get_or_create(
        task_id=task_id,
        staff_code=staff_code,
        user_message_id=message_id,
        assistant_message_id=assistant_message_id,
        mode="report",
        model=model,
    )

    if created:
        task_state.steps = [
            {
                "id": "search",
                "title": "搜索资料",
                "status": "pending",
                "description": "",
                "started_at": None,
                "updated_at": None,
                "duration_ms": 0,
            },
            {
                "id": "generate",
                "title": "生成内容",
                "status": "pending",
                "description": "",
                "started_at": None,
                "updated_at": None,
                "duration_ms": 0,
            },
        ]

        if task_service is not None:
            await task_service.create_task(
                task_id=task_id,
                staff_code=staff_code,
                mode="report",
                user_message_id=message_id,
                assistant_message_id=assistant_message_id,
                model=model,
                user_query=query,
                use_search=use_search,
                search_type=search_type,
                file_name=file_filename,
                status="running",
            )

        task_state.task = asyncio.create_task(_run_report_task(
            task_state=task_state,
            query=query,
            model=model,
            message_id=message_id,
            staff_code=staff_code,
            use_search=use_search,
            search_type=search_type,
            file_content_bytes=file_content_bytes,
            file_filename=file_filename,
        ))

    return StreamingResponse(
        _stream_task_events(task_state),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
        }
    )


@router.post("/chat/stop")
async def stop_chat_task(
    task_id: str = Form(...),
    authorization: Optional[str] = Header(None)
):
    """
    停止正在生成的任务
    """
    staff_code = _extract_staff_code_from_header(authorization)
    if not staff_code:
        raise HTTPException(status_code=401, detail="缺少有效的Authorization头")

    task_state = runtime_manager.get(task_id)
    if task_state and task_state.staff_code != staff_code:
        raise HTTPException(status_code=403, detail="无权限停止该任务")

    if task_state:
        runtime_manager.request_stop(task_state, reason="user")

    db = get_database()
    if db is not None:
        task_service = get_chat_task_service(db)
        await task_service.request_stop(task_id, reason="user")
        try:
            task = await task_service.get_task_by_id(task_id)
            if task and task.get("mode") == "deepinsight":
                session_service = get_chat_session_service(db)
                await session_service.collection.update_one(
                    {"staff_code": staff_code},
                    {
                        "$set": {
                            "messages.$[target].content": "灵犀已停止思考",
                            "messages.$[target].status": "stopped",
                            "messages.$[target].stop_reason": "user",
                            "messages.$[target].metadata.updated_at": datetime.utcnow().isoformat()
                        }
                    },
                    array_filters=[
                        {
                            "target.message_id": task.get("assistant_message_id"),
                            "target.role": "assistant",
                            "target.mode": "deepinsight"
                        }
                    ]
                )
        except Exception as e:
            logger.warning(f"[CHAT-STOP] 更新DeepInsight消息失败: {e}")

    return JSONResponse(
        content={
            "code": "0",
            "message": "success",
            "data": {"task_id": task_id}
        }
    )


@router.get("/chat")
async def get_chat_history(
    staff_code: str = Query(..., description="用户staffCode"),
    authorization: Optional[str] = Header(None),
    limit: Optional[int] = Query(None, description="限制返回的消息数量"),
    mode: Optional[str] = Query(None, description="按模式过滤")
):
    """
    获取用户聊天历史
    
    Args:
        staffCode: 用户staffCode（从查询参数获取）
        authorization: Authorization头（Bearer <staffCode>，可选）
        limit: 限制返回的消息数量（可选）
        mode: 按模式过滤（可选）
        
    Returns:
        JSON响应，包含消息列表
    """
    # 优先使用查询参数中的staff_code，其次使用Authorization头
    if not staff_code and authorization:
        staff_code = _extract_staff_code_from_header(authorization)
    
    if not staff_code:
        return JSONResponse(
            status_code=400,
            content={
                "code": "400",
                "message": "缺少用户staffCode",
                "data": None
            }
        )
    
    logger.info(
        f"[CHAT-HISTORY] 获取历史消息: "
        f"staffCode={staff_code[:10]}***, limit={limit}, mode={mode}"
    )
    
    try:
        db = get_database()
        if db is None:
            return JSONResponse(
                status_code=500,
                content={
                    "code": "500",
                    "message": "数据库连接失败",
                    "data": None
                }
            )
        
        session_service = get_chat_session_service(db)
        messages = await session_service.get_session_history(
            staff_code=staff_code,
            limit=limit,
            mode=mode
        )
        
        logger.info(
            f"[CHAT-HISTORY] 获取成功: "
            f"staffCode={staff_code[:10]}***, count={len(messages)}"
        )
        
        return JSONResponse(
            content={
                "code": "0",
                "message": "success",
                "data": messages
            }
        )
        
    except Exception as e:
        logger.error(f"[CHAT-HISTORY] 获取失败: {e}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={
                "code": "500",
                "message": f"获取历史消息失败: {str(e)}",
                "data": None
            }
        )


@router.get("/chat/tasks")
async def get_chat_tasks(
    staff_code: str = Query(..., description="用户staffCode"),
    status: Optional[str] = Query(None, description="任务状态过滤"),
    mode: Optional[str] = Query(None, description="任务模式过滤"),
    limit: Optional[int] = Query(None, description="限制返回数量"),
    authorization: Optional[str] = Header(None),
):
    """
    获取用户任务列表（用于恢复运行中的任务）
    """
    if not staff_code and authorization:
        staff_code = _extract_staff_code_from_header(authorization)

    if not staff_code:
        return JSONResponse(
            status_code=400,
            content={
                "code": "400",
                "message": "缺少用户staffCode",
                "data": None
            }
        )

    db = get_database()
    if db is None:
        return JSONResponse(
            status_code=500,
            content={
                "code": "500",
                "message": "数据库连接失败",
                "data": None
            }
        )

    task_service = get_chat_task_service(db)
    tasks = await task_service.get_tasks(
        staff_code=staff_code,
        status=status,
        mode=mode,
        limit=limit,
    )
    tasks = [task_service.normalize_task(task) for task in tasks]

    return JSONResponse(
        content={
            "code": "0",
            "message": "success",
            "data": tasks
        }
    )


@router.get("/chat/task")
async def get_chat_task_snapshot(
    task_id: str = Query(..., description="任务ID"),
    include_runtime: bool = Query(False, description="是否包含运行时信息"),
    runtime_content_limit: int = Query(2000, description="运行时内容截断长度"),
    authorization: Optional[str] = Header(None),
):
    """
    获取单个任务的精简快照（可选运行时字段）
    """
    staff_code = _extract_staff_code_from_header(authorization)
    if not staff_code:
        return JSONResponse(
            status_code=401,
            content={
                "code": "401",
                "message": "缺少有效的Authorization头",
                "data": None
            }
        )

    db = get_database()
    if db is None:
        return JSONResponse(
            status_code=500,
            content={
                "code": "500",
                "message": "数据库连接失败",
                "data": None
            }
        )

    task_service = get_chat_task_service(db)
    task = await task_service.get_task_by_id(task_id)
    if not task:
        return JSONResponse(
            status_code=404,
            content={
                "code": "404",
                "message": "任务不存在",
                "data": None
            }
        )

    if task.get("staff_code") != staff_code:
        return JSONResponse(
            status_code=403,
            content={
                "code": "403",
                "message": "无权限访问该任务",
                "data": None
            }
        )

    data = task_service.normalize_task({
        "task_id": task.get("task_id"),
        "mode": task.get("mode"),
        "status": task.get("status"),
        "stop_reason": task.get("stop_reason"),
        "assistant_message_id": task.get("assistant_message_id"),
        "user_message_id": task.get("user_message_id"),
        "model": task.get("model"),
        "project_id": task.get("project_id"),
        "updated_at": task.get("updated_at"),
    })

    if include_runtime:
        runtime = task.get("runtime") or {}
        content_partial = runtime.get("content_partial", "") or ""
        if runtime_content_limit >= 0 and len(content_partial) > runtime_content_limit:
            content_partial = content_partial[-runtime_content_limit:]
        runtime_payload = {
            "content_partial": content_partial,
            "steps": runtime.get("steps", []),
            "search_results": runtime.get("search_results", {}),
            "images": runtime.get("images", {}),
        }
        data["runtime"] = task_service.normalize_task({"runtime": runtime_payload}).get("runtime", runtime_payload)

    return JSONResponse(
        content={
            "code": "0",
            "message": "success",
            "data": data
        }
    )


@router.delete("/chat")
async def clear_chat_history(
    staff_code: str = Query(..., description="用户staffCode"),
    authorization: Optional[str] = Header(None)
):
    """
    清空用户聊天历史
    
    Args:
        staff_code: 用户staffCode（从查询参数获取）
        authorization: Authorization头（Bearer <staffCode>，可选）
        
    Returns:
        JSON响应
    """
    # 优先使用查询参数中的staff_code，其次使用Authorization头
    if not staff_code and authorization:
        staff_code = _extract_staff_code_from_header(authorization)
    
    if not staff_code:
        return JSONResponse(
            status_code=400,
            content={
                "code": "400",
                "message": "缺少用户staffCode",
                "data": None
            }
        )
    
    logger.info(f"[CHAT-CLEAR] 清空历史消息: staffCode={staff_code[:10]}***")
    
    try:
        db = get_database()
        if db is None:
            return JSONResponse(
                status_code=500,
                content={
                    "code": "500",
                    "message": "数据库连接失败",
                    "data": None
                }
            )
        
        session_service = get_chat_session_service(db)
        success = await session_service.clear_session(staff_code=staff_code)
        
        if success:
            logger.info(f"[CHAT-CLEAR] 清空成功: staffCode={staff_code[:10]}***")
            return JSONResponse(
                content={
                    "code": "0",
                    "message": "success",
                    "data": None
                }
            )
        else:
            logger.warning(f"[CHAT-CLEAR] 未找到会话: staffCode={staff_code[:10]}***")
            return JSONResponse(
                status_code=404,
                content={
                    "code": "404",
                    "message": "未找到用户会话",
                    "data": None
                }
            )
        
    except Exception as e:
        logger.error(f"[CHAT-CLEAR] 清空失败: {e}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={
                "code": "500",
                "message": f"清空历史消息失败",
                "data": None
            }
        )


async def _handle_deepinsight_mode(
    query: str,
    model: str,
    message_id: str,
    staff_code: str,
    metadata: Optional[Dict[str, Any]],
    project_id: Optional[str] = None
):
    """
    处理deepinsight模式的请求

    支持两种模式:
    1. 创建新项目: project_id=None, 调用DeepInsight创建项目
    2. 查询项目状态: project_id不为None, 查询并返回状态

    Args:
        query: 用户查询
        model: 模型名称
        message_id: 消息ID
        staff_code: 用户staffCode
        metadata: deepinsight配置
        project_id: 项目ID(可选,用于轮询查询)

    Returns:
        JSONResponse: 标准格式响应
    """
    from app.routers.deepinsight_helper import create_deepinsight_project, query_deepinsight_project

    logger.info(f"[CHAT-DEEPINSIGHT][MID:{message_id}] mode={'query' if project_id else 'create'}")
    
    # 记录API调用统计
    try:
        db = get_database()
        if db is not None:
            stats_service = StatsService(db)
            await stats_service.record_ai_call("chat_deepinsight")
    except Exception as e:
        logger.warning(f"[CHAT-DEEPINSIGHT][MID:{message_id}] 统计记录失败: {e}")
    
    try:
        async with httpx.AsyncClient(timeout=DEEPINSIGHT_REQUEST_TIMEOUT) as client:
            # 根据project_id判断是创建还是查询
            if project_id:
                # 查询模式：查询已有项目状态（使用project_id更新MongoDB）
                return await query_deepinsight_project(
                    client=client,
                    project_id=project_id,
                    staff_code=staff_code,
                    deepinsight_base_url=DEEPINSIGHT_BASE_URL
                )
            else:
                # 创建模式：创建新项目
                return await create_deepinsight_project(
                    client=client,
                    query=query,
                    metadata=metadata,
                    staff_code=staff_code,
                    message_id=message_id,
                    model=model,
                    deepinsight_base_url=DEEPINSIGHT_BASE_URL
                )
        # mock 返回数据
        #     return JSONResponse(
        #         status_code=200,
        #         content={
        #             "code": 0,
        #             "message": "Project created and started",
        #             "data": {
        #                 "project": {
        #                     "completion_percentage": 0.0,
        #                     "created_at": "2025-12-17T01:47:58.440574",
        #                     "description": "\u4f4e\u4ee3\u7801",
        #                     "error": None,
        #                     "goal": "\u4f4e\u4ee3\u7801",
        #                     "id": "2412c4da-1e98-4030-a803-cec55b6af042",
        #                     "max_steps": 250,
        #                     "node_count": 0,
        #                     "status": "active",
        #                     "title": "\u4f4e\u4ee3\u7801",
        #                     "updated_at": "2025-12-17T01:47:58.440576"
        #                 }
        #             }
        #         }
        # )
    
    except httpx.TimeoutException as e:
        logger.error(f"[CHAT-DEEPINSIGHT][MID:{message_id}] DeepInsight请求超时: {e}")
        return JSONResponse(
            status_code=504,
            content={
                "code": 504,
                "message": "DeepInsight服务请求超时",
                "data": None
            }
        )
    except httpx.HTTPError as e:
        logger.error(f"[CHAT-DEEPINSIGHT][MID:{message_id}] DeepInsight请求失败: {e}")
        return JSONResponse(
            status_code=502,
            content={
                "code": 502,
                "message": f"DeepInsight服务不可用",
                "data": None
            }
        )
    except Exception as e:
        logger.error(f"[CHAT-DEEPINSIGHT][MID:{message_id}] 处理失败: {e}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={
                "code": 500,
                "message": f"服务器内部错误",
                "data": None
            }
        )

@router.get("/deepinsight/projects")
async def check_status(
    project_id: str = Query(..., description="DeepInsight项目ID"),
    authorization: Optional[str] = Header(None)
):
    """
    查询DeepInsight项目状态

    Args:
        project_id: DeepInsight项目ID（必填）
        authorization: Authorization头（Bearer <staffCode>）

    Returns:
        JSONResponse: 项目状态信息
    """
    
    # 1. 提取用户staffCode
    staff_code = _extract_staff_code_from_header(authorization)
    if not staff_code:
        raise HTTPException(status_code=401, detail="缺少有效的Authorization头")

    logger.info(f"[DEEPINSIGHT-STATUS] 查询项目状态: project_id={project_id}, staffCode={staff_code[:10]}***")

    try:
        async with httpx.AsyncClient(timeout=DEEPINSIGHT_REQUEST_TIMEOUT) as client:
            # 查询项目状态（独立查询接口也需要更新MongoDB保存会话历史）
            return await query_deepinsight_project(
                client=client,
                project_id=project_id,
                staff_code=staff_code,
                deepinsight_base_url=DEEPINSIGHT_BASE_URL
                # 不需要传递message_id，使用project_id查找MongoDB记录
              )
            # mock 返回数据
            # from app.routers.deepinsightexample import PROJECT_COMPLETED,PROJECT_RUNNING
            # return JSONResponse( 
            #     status_code=200,
            #     content={
            #         "code": 0,
            #         "message": f"project_id={project_id}",
            #         "data": PROJECT_RUNNING
            #     }
            # )
    except Exception as e:
        return JSONResponse(
            status_code=500,
            content={
                "code": 500,
                "message": f"服务器内部错误",
                "data": None
            }
        )
