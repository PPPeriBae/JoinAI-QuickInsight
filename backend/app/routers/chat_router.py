# -*- coding: utf-8 -*-
"""
统一聊天接口路由
根据mode参数路由到不同的功能模块（report/ui/ppt/deepinsight）
支持会话管理和历史消息查询
"""
import asyncio
import json
import logging
import uuid
import tempfile
import os
import time
from pathlib import Path
from typing import Optional, Dict, Any
from datetime import datetime
from html import escape

import httpx
from fastapi import APIRouter, HTTPException, File, UploadFile, Form, Header, Query, Body
from fastapi.responses import StreamingResponse, JSONResponse

from app.database import get_database
from app.services.chat_session_service import get_chat_session_service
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

# 轻量级内存任务注册表（单进程有效）
_CHAT_TASKS: Dict[str, "ChatGenerationState"] = {}
_CHAT_TASK_LOCK = asyncio.Lock()


class ChatGenerationState:
    """聊天生成任务状态（轻量版，内存级）"""

    def __init__(
        self,
        assistant_message_id: str,
        user_message_id: str,
        staff_code: str,
        session_id: str,
        mode: str,
        model: str
    ):
        self.assistant_message_id = assistant_message_id
        self.user_message_id = user_message_id
        self.staff_code = staff_code
        self.session_id = session_id
        self.mode = mode
        self.model = model
        self.queue: asyncio.Queue = asyncio.Queue(maxsize=200)
        self.connected = True
        self.stop_requested = asyncio.Event()
        self.task: Optional[asyncio.Task] = None
        self.full_content = ""
        self.last_persist_len = 0
        self.last_persist_at = time.monotonic()
        self.sent_image_ids: set = set()
        self.image_url_mapping: Dict[str, str] = {}

    def mark_disconnected(self) -> None:
        self.connected = False

    def enqueue(self, event_type: str, data: Dict[str, Any]) -> None:
        if not self.connected:
            return
        payload = _format_sse(event_type, data)
        try:
            self.queue.put_nowait(payload)
        except asyncio.QueueFull:
            logger.warning(
                f"[CHAT][SID:{self.session_id}] SSE队列已满，丢弃事件: {event_type}"
            )

    def close_stream(self) -> None:
        if not self.connected:
            return
        try:
            self.queue.put_nowait(None)
        except asyncio.QueueFull:
            pass


async def _register_chat_task(state: ChatGenerationState) -> None:
    async with _CHAT_TASK_LOCK:
        _CHAT_TASKS[state.assistant_message_id] = state


async def _remove_chat_task(assistant_message_id: str) -> None:
    async with _CHAT_TASK_LOCK:
        _CHAT_TASKS.pop(assistant_message_id, None)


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
    
    session_id = str(uuid.uuid4()) # 每次都生成生成会话ID
    
    logger.info(
        f"[CHAT][SID:{session_id}] 收到请求: "
        f"staffCode={staff_code[:10]}***, mode={mode}, query='{query[:50]}...', "
        f"message_id={message_id}, model={model}, has_file={file is not None}"
    )
    
    # 3. 解析metadata（如果有）
    metadata_dict = None
    if metadata:
        try:
            metadata_dict = json.loads(metadata)
            logger.info(f"[CHAT][SID:{session_id}] 收到metadata配置")
        except json.JSONDecodeError as e:
            logger.warning(f"[CHAT][SID:{session_id}] metadata解析失败: {e}")
    
    # 4. 保存用户消息到会话历史
    db = get_database()
    if db is not None:
        session_service = get_chat_session_service(db)
        file_name = file.filename if file and file.filename else None
        
        msg_metadata = {
            "session_id": session_id,# 会话ID
            "use_search": use_search,
            "search_type": search_type
        }
        if metadata_dict:
            msg_metadata["deepinsight_config"] = metadata_dict
        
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
            session_id=session_id,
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
            session_id=session_id,
            metadata=metadata_dict,
            #project_id=project_id  # 传递project_id用于轮询
        )
    else:
        raise HTTPException(status_code=400, detail=f"未知的mode: {mode}")


@router.post("/chat/stop")
async def stop_chat_generation(
    message_id: str = Body(..., embed=True),
    authorization: Optional[str] = Header(None)
):
    """
    停止生成（显式用户操作）

    Args:
        message_id: 用户消息ID或助手消息ID
        authorization: Authorization头（Bearer <staffCode>）
    """
    staff_code = _extract_staff_code_from_header(authorization)
    if not staff_code:
        raise HTTPException(status_code=401, detail="缺少有效的Authorization头")

    assistant_message_id = (
        message_id if message_id.startswith("assistant_") else f"assistant_{message_id}"
    )

    async with _CHAT_TASK_LOCK:
        state = _CHAT_TASKS.get(assistant_message_id)

    if not state:
        return JSONResponse(
            status_code=404,
            content={
                "code": "404",
                "message": "未找到正在生成的任务",
                "data": None
            }
        )

    if state.staff_code != staff_code:
        return JSONResponse(
            status_code=403,
            content={
                "code": "403",
                "message": "无权停止该任务",
                "data": None
            }
        )

    state.stop_requested.set()
    if state.task and not state.task.done():
        state.task.cancel()

    return JSONResponse(
        content={
            "code": "0",
            "message": "stopping",
            "data": {"assistant_message_id": assistant_message_id}
        }
    )


async def _run_report_generation(
    state: ChatGenerationState,
    query: str,
    model: str,
    message_id: str,
    staff_code: str,
    session_id: str,
    use_search: bool,
    search_type: str,
    file_content_bytes: Optional[bytes],
    file_filename: Optional[str]
):
    """后台生成任务（与SSE订阅解耦）"""
    request_id = f"chat_report_{session_id}"
    assistant_message_id = state.assistant_message_id
    content_material = ""

    db = get_database()
    session_service = get_chat_session_service(db) if db is not None else None

    async def _persist_content(
        status: Optional[str] = None,
        metadata_updates: Optional[Dict[str, Any]] = None
    ) -> None:
        if session_service is None:
            return
        await session_service.update_message(
            staff_code=staff_code,
            message_id=assistant_message_id,
            content=state.full_content,
            status=status,
            metadata_updates=metadata_updates
        )

    async def _finalize_content(status: str, extra_text: str = "") -> None:
        if extra_text:
            if not state.full_content.endswith(extra_text):
                state.full_content += extra_text
        final_html_content = _replace_image_placeholders_in_html(
            state.full_content,
            state.image_url_mapping
        )
        if session_service is not None:
            await session_service.update_message(
                staff_code=staff_code,
                message_id=assistant_message_id,
                content=final_html_content,
                status=status,
                metadata_updates={
                    "session_id": session_id,
                    "user_message_id": message_id,
                    "image_count": len(state.sent_image_ids),
                    "stopped": status == "stopped"
                }
            )

    try:
        # 标记生成中
        await _persist_content(status="generating")

        # ========== 阶段1: 搜索/文件解析 ==========
        if file_content_bytes and file_filename:
            state.enqueue(SSEEventType.SEARCH_START, {
                "message": "正在解析文件...",
                "type": "file",
                "message_id": message_id
            })

            if not validate_file_extension(file_filename, SUPPORTED_EXTENSIONS):
                state.enqueue(SSEEventType.ERROR, {
                    "message": "不支持的文件类型",
                    "stage": "file",
                    "message_id": message_id
                })
                await _finalize_content(status="error")
                return

            with tempfile.TemporaryDirectory(prefix=f"chat_report_{session_id}_") as temp_dir:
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

            state.enqueue(SSEEventType.SEARCH_DONE, {
                "message": f"文件解析完成，提取 {len(extracted_text)} 字符",
                "type": "file",
                "char_count": len(extracted_text),
                "message_id": message_id
            })
            logger.info(
                f"[CHAT-REPORT][SID:{session_id}] 文件解析完成: "
                f"{len(extracted_text)} 字符"
            )

        if use_search and not file_content_bytes:
            state.enqueue(SSEEventType.SEARCH_START, {
                "message": "正在搜索相关资料...",
                "type": "search",
                "query": query,
                "message_id": message_id
            })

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

                    state.enqueue(SSEEventType.SEARCH_DONE, {
                        "message": f"搜索完成，找到 {len(search_result.web_pages)} 条结果",
                        "type": "search",
                        "result_count": len(search_result.web_pages),
                        "message_id": message_id,
                        "sources": sources
                    })
                    logger.info(
                        f"[CHAT-REPORT][SID:{session_id}] 搜索完成: "
                        f"{len(search_result.web_pages)} 条结果"
                    )
                else:
                    state.enqueue(SSEEventType.SEARCH_DONE, {
                        "message": "未找到相关搜索结果",
                        "type": "search",
                        "result_count": 0,
                        "message_id": message_id
                    })

            except BochaSearchError as e:
                logger.error(f"[CHAT-REPORT][SID:{session_id}] 搜索失败: {e}")
                state.enqueue(SSEEventType.ERROR, {
                    "message": f"搜索失败: {str(e)}",
                    "stage": "search",
                    "message_id": message_id
                })
                await _finalize_content(status="error")
                return

        if not content_material:
            state.enqueue(SSEEventType.ERROR, {
                "message": "没有获取到任何素材，请上传文件或启用搜索",
                "stage": "material",
                "message_id": message_id
            })
            await _finalize_content(status="error")
            return

        # ========== 阶段2: 生成HTML报告 ==========
        state.enqueue(SSEEventType.GENERATE_START, {
            "message": "正在生成报告...",
            "message_id": assistant_message_id
        })

        sliding_buffer = ""
        detected_placeholder_ids = set()
        pending_search_tasks = []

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
                    logger.warning(
                        f"[CHAT-REPORT][SID:{session_id}] "
                        f"占位符{placeholder_id}没有有效搜索词"
                    )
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
                        logger.info(
                            f"[CHAT-REPORT][SID:{session_id}] "
                            f"图片{placeholder_id}选中: LLM描述='{alt_text}'"
                        )
                        return {
                            "placeholder_id": placeholder_id,
                            "url": url,
                            "alt": alt_text,
                            "original_alt": alt_text,
                            "hostpage_name": hostpage_name
                        }
            except Exception as e:
                logger.warning(
                    f"[CHAT-REPORT][SID:{session_id}] "
                    f"图片{placeholder['id']}搜索失败: {e}"
                )
            return None

        async for chunk in _generate_html_stream_v3(
            search_context=content_material,
            query=query,
            model=model,
            session_id=session_id,
            request_id=request_id
        ):
            if state.stop_requested.is_set():
                raise asyncio.CancelledError

            state.enqueue(SSEEventType.CONTENT, {
                "content": chunk,
                "message_id": assistant_message_id
            })
            state.full_content += chunk

            if (
                len(state.full_content) - state.last_persist_len >= 1000
                or time.monotonic() - state.last_persist_at >= 2.0
            ):
                state.last_persist_len = len(state.full_content)
                state.last_persist_at = time.monotonic()
                await _persist_content()

            sliding_buffer = (sliding_buffer + chunk)[-300:]
            new_placeholders = _extract_image_placeholders_from_html(sliding_buffer)

            for p in new_placeholders:
                if p["id"] not in detected_placeholder_ids:
                    detected_placeholder_ids.add(p["id"])
                    logger.info(
                        f"[CHAT-REPORT][SID:{session_id}] "
                        f"检测到占位符{p['id']}，立即启动搜索: alt='{p['alt'][:20]}...'"
                    )
                    task = asyncio.create_task(_search_single_image_task(p))
                    pending_search_tasks.append(task)

            for task in pending_search_tasks[:]:
                if task.done():
                    try:
                        result = task.result()
                        if result and result['placeholder_id'] not in state.sent_image_ids:
                            state.image_url_mapping[result['placeholder_id']] = result['url']
                            state.enqueue(SSEEventType.IMAGE_READY, {
                                **result,
                                "message_id": assistant_message_id
                            })
                            state.sent_image_ids.add(result['placeholder_id'])
                            logger.info(
                                f"[CHAT-REPORT][SID:{session_id}] "
                                f"图片实时发送: id={result['placeholder_id']}"
                            )
                    except Exception as e:
                        logger.warning(
                            f"[CHAT-REPORT][SID:{session_id}] "
                            f"图片搜索任务异常: {e}"
                        )

        logger.info(
            f"[CHAT-REPORT][SID:{session_id}] HTML生成完成，"
            f"流式过程中已启动 {len(pending_search_tasks)} 个搜索任务"
        )

        final_placeholders = _extract_image_placeholders_from_html(state.full_content)
        for p in final_placeholders:
            if p["id"] not in detected_placeholder_ids:
                detected_placeholder_ids.add(p["id"])
                logger.info(
                    f"[CHAT-REPORT][SID:{session_id}] "
                    f"补充检测到占位符{p['id']}，启动搜索"
                )
                task = asyncio.create_task(_search_single_image_task(p))
                pending_search_tasks.append(task)

        if pending_search_tasks:
            for task in asyncio.as_completed(pending_search_tasks):
                try:
                    result = await task
                    if result and result['placeholder_id'] not in state.sent_image_ids:
                        state.image_url_mapping[result['placeholder_id']] = result['url']
                        state.enqueue(SSEEventType.IMAGE_READY, {
                            **result,
                            "message_id": assistant_message_id
                        })
                        state.sent_image_ids.add(result['placeholder_id'])
                        logger.info(
                            f"[CHAT-REPORT][SID:{session_id}] "
                            f"图片补发: id={result['placeholder_id']}"
                        )
                except Exception as e:
                    logger.warning(
                        f"[CHAT-REPORT][SID:{session_id}] "
                        f"图片搜索任务异常: {e}"
                    )

        state.enqueue(SSEEventType.DONE, {
            "message": "报告生成完成",
            "session_id": session_id,
            "message_id": assistant_message_id
        })

        await _finalize_content(status="done")
        logger.info(f"[CHAT-REPORT][SID:{session_id}] 报告生成完成")

    except asyncio.CancelledError:
        logger.info(f"[CHAT-REPORT][SID:{session_id}] 生成被停止")
        await _finalize_content(status="stopped", extra_text="灵犀已停止思考")
        if state.connected:
            state.enqueue(SSEEventType.DONE, {
                "message": "已停止生成",
                "session_id": session_id,
                "message_id": assistant_message_id
            })
    except Exception as e:
        logger.error(f"[CHAT-REPORT][SID:{session_id}] 生成失败: {e}", exc_info=True)
        state.enqueue(SSEEventType.ERROR, {
            "message": f"生成失败: {str(e)}",
            "stage": "unknown",
            "message_id": message_id
        })
        await _finalize_content(status="error")
    finally:
        state.close_stream()
        await _remove_chat_task(assistant_message_id)


async def _handle_report_mode(
    query: str,
    model: str,
    message_id: str,
    staff_code: str,
    session_id: str,
    use_search: bool,
    search_type: str,
    file: Optional[UploadFile]
):
    """
    处理report模式的请求
    复用现有的报告生成逻辑（改为后台任务）
    """
    logger.info(f"[CHAT-REPORT][SID:{session_id}] 开始处理报告生成请求")

    try:
        db = get_database()
        if db is not None:
            stats_service = StatsService(db)
            await stats_service.record_ai_call("chat_report")
    except Exception as e:
        logger.warning(f"[CHAT-REPORT][SID:{session_id}] 统计记录失败: {e}")

    file_content_bytes = None
    file_filename = None
    if file and file.filename:
        file_content_bytes = await file.read()
        file_filename = file.filename
        logger.info(
            f"[CHAT-REPORT][SID:{session_id}] 文件已读取: "
            f"{file_filename}, {len(file_content_bytes)} bytes"
        )

    assistant_message_id = f"assistant_{message_id}"
    db = get_database()
    if db is not None:
        session_service = get_chat_session_service(db)
        await session_service.add_message(
            staff_code=staff_code,
            message_id=assistant_message_id,
            role="assistant",
            content="",
            mode="report",
            model=model,
            metadata={
                "session_id": session_id,
                "user_message_id": message_id
            }
        )

    state = ChatGenerationState(
        assistant_message_id=assistant_message_id,
        user_message_id=message_id,
        staff_code=staff_code,
        session_id=session_id,
        mode="report",
        model=model
    )
    await _register_chat_task(state)
    state.task = asyncio.create_task(
        _run_report_generation(
            state=state,
            query=query,
            model=model,
            message_id=message_id,
            staff_code=staff_code,
            session_id=session_id,
            use_search=use_search,
            search_type=search_type,
            file_content_bytes=file_content_bytes,
            file_filename=file_filename
        )
    )

    async def stream_events():
        try:
            while True:
                item = await state.queue.get()
                if item is None:
                    break
                yield item
        except asyncio.CancelledError:
            state.mark_disconnected()
            raise
        finally:
            state.mark_disconnected()

    return StreamingResponse(
        stream_events(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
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
                "message": f"清空历史消息失败: {str(e)}",
                "data": None
            }
        )


async def _handle_deepinsight_mode(
    query: str,
    model: str,
    message_id: str,
    staff_code: str,
    session_id: str,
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
        session_id: 会话ID
        metadata: deepinsight配置
        project_id: 项目ID(可选,用于轮询查询)
        
    Returns:
        JSONResponse: 标准格式响应
    """
    from app.routers.deepinsight_helper import create_deepinsight_project, query_deepinsight_project
    
    logger.info(f"[CHAT-DEEPINSIGHT][SID:{session_id}] mode={'query' if project_id else 'create'}")
    
    # 记录API调用统计
    try:
        db = get_database()
        if db is not None:
            stats_service = StatsService(db)
            await stats_service.record_ai_call("chat_deepinsight")
    except Exception as e:
        logger.warning(f"[CHAT-DEEPINSIGHT][SID:{session_id}] 统计记录失败: {e}")
    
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
                    session_id=session_id,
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
        logger.error(f"[CHAT-DEEPINSIGHT][SID:{session_id}] DeepInsight请求超时: {e}")
        return JSONResponse(
            status_code=504,
            content={
                "code": 504,
                "message": "DeepInsight服务请求超时",
                "data": None
            }
        )
    except httpx.HTTPError as e:
        logger.error(f"[CHAT-DEEPINSIGHT][SID:{session_id}] DeepInsight请求失败: {e}")
        return JSONResponse(
            status_code=502,
            content={
                "code": 502,
                "message": f"DeepInsight服务不可用: {str(e)}",
                "data": None
            }
        )
    except Exception as e:
        logger.error(f"[CHAT-DEEPINSIGHT][SID:{session_id}] 处理失败: {e}", exc_info=True)
        return JSONResponse(
            status_code=500,
            content={
                "code": 500,
                "message": f"服务器内部错误: {str(e)}",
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
                "message": f"服务器内部错误: {str(e)}",
                "data": None
            }
        )
