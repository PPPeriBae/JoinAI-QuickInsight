# -*- coding: utf-8 -*-
"""
Report V2 三阶段生成路由
支持纯搜索模式和文件上传模式
流程: 搜索资料 → 整理内容(Markdown) → 生成报告(HTML)
"""
import json
import time
import logging
import uuid
import asyncio
from datetime import datetime
from pathlib import Path
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, HTTPException, File, UploadFile, Form
from fastapi.responses import StreamingResponse

from .juzhi_llm_api import create_openai_client
from .report.file_utils import extract_text_and_images, get_file_title, validate_file_extension
from .report.models import SSEEventType
from .report.prompt_utils import get_report_prompt

from app.database import get_database
from app.services.bocha_search import (
    get_bocha_search_service,
    BochaSearchError,
    BochaSearchType,
)
from app.services.stats_service import StatsService
from app.services.prompt import SEARCH_SUMMARIZE_SYSTEM_PROMPT, SEARCH_SUMMARIZE_USER_PROMPT_TEMPLATE
from app.utils.logger import log_llm_request, log_llm_response

router = APIRouter()
logger = logging.getLogger(__name__)

# 支持的文件格式
SUPPORTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md', '.markdown']

# 支持的模型列表
SUPPORTED_MODELS = [
    "Pro/deepseek-ai/DeepSeek-V3.2-Exp",
    "Pro/deepseek-ai/DeepSeek-V3.1-Terminus",
    "DeepSeek-V3", "DeepSeek-R1", "qwen3_coder", "Qwen3-235B_sort1"
]
DEFAULT_MODEL = "Pro/deepseek-ai/DeepSeek-V3.2-Exp"


def _format_sse(event: str, data: dict) -> str:
    """格式化 SSE 事件"""
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


def _get_actual_model(model: str) -> str:
    """获取实际使用的模型"""
    return model if model in SUPPORTED_MODELS else DEFAULT_MODEL


@router.post("/generate_v2")
async def generate_report_v2(
    query: str = Form(...),
    model: str = Form(default="qwen-max"),
    prompt: Optional[str] = Form(default=""),
    use_search: bool = Form(default=True),
    search_type: str = Form(default="ai"),
    file: Optional[UploadFile] = File(default=None),
):
    """
    两阶段报告生成 API
    
    Args:
        query: 用户查询或报告主题
        model: 使用的模型名称
        prompt: 用户自定义提示词（可选）
        use_search: 是否使用博查搜索
        search_type: 搜索类型 (ai/web)
        file: 上传的文件（可选）
    
    Returns:
        StreamingResponse: SSE 流式响应
    """
    session_id = str(uuid.uuid4())
    request_id = f"report_v2_{session_id}"
    
    logger.info(f"[REPORT-V2][SID:{session_id}] 开始处理: query='{query}', model='{model}', "
                f"use_search={use_search}, has_file={file is not None}")
    
    # 创建会话目录
    current_file = Path(__file__)
    output_base_dir = current_file.parent / "report" / "test" / "output"
    output_base_dir.mkdir(parents=True, exist_ok=True)
    session_dir = output_base_dir / session_id
    session_dir.mkdir(exist_ok=True)
    
    # 记录 API 调用统计
    try:
        db = get_database()
        if db is not None:
            stats_service = StatsService(db)
            await stats_service.record_ai_call("report_v2")
    except Exception as e:
        logger.warning(f"[REPORT-V2][SID:{session_id}] 统计记录失败: {e}")

    # ✅ 在返回 StreamingResponse 之前先读取文件内容
    # 避免在生成器内部读取时请求上下文已关闭导致 "read of closed file" 错误
    file_content_bytes = None
    file_filename = None
    if file and file.filename:
        file_content_bytes = await file.read()
        file_filename = file.filename
        logger.info(f"[REPORT-V2][SID:{session_id}] 文件已读取: {file_filename}, {len(file_content_bytes)} bytes")

    async def generate_stream():
        """生成 SSE 流式响应"""
        content_material = ""  # 用于生成报告的素材
        outline = None  # 大纲 JSON

        try:
            # ========== 阶段1: 搜索/文件解析 ==========

            # 1.1 文件解析（如果有文件）
            if file_content_bytes and file_filename:
                yield _format_sse(SSEEventType.SEARCH_START, {
                    "message": "正在解析文件...",
                    "type": "file"
                })

                # 验证文件类型
                if not validate_file_extension(file_filename, SUPPORTED_EXTENSIONS):
                    raise HTTPException(status_code=400, detail="不支持的文件类型")

                # 保存文件（使用已读取的内容）
                file_title = get_file_title(Path(file_filename))
                file_ext = '.' + file_filename.split('.')[-1].lower()
                file_path = session_dir / f"{file_title}{file_ext}"

                with open(file_path, "wb") as f:
                    f.write(file_content_bytes)

                # 提取文本
                extracted_text, _ = await extract_text_and_images(file_path, session_dir)
                content_material = extracted_text

                yield _format_sse(SSEEventType.SEARCH_DONE, {
                    "message": f"文件解析完成，提取 {len(extracted_text)} 字符",
                    "type": "file",
                    "char_count": len(extracted_text)
                })

                logger.info(f"[REPORT-V2][SID:{session_id}] 文件解析完成: {len(extracted_text)} 字符")

            # 1.2 博查搜索（如果启用且无文件）
            if use_search and not file_content_bytes:
                yield _format_sse(SSEEventType.SEARCH_START, {
                    "message": "正在搜索相关资料...",
                    "type": "search",
                    "query": query
                })
                
                try:
                    search_service = get_bocha_search_service()
                    search_type_enum = BochaSearchType.AI if search_type == "ai" else BochaSearchType.WEB
                    
                    search_result = await search_service.search(
                        query=query,
                        search_type=search_type_enum,
                        top_k=8,
                        answer=True,
                        summary=True,
                        count=8,
                    )
                    
                    if search_result.web_pages:
                        content_material = search_service.format_search_result_for_summary(
                            web_pages=search_result.web_pages,
                            images=search_result.images,
                        )
                        
                        yield _format_sse(SSEEventType.SEARCH_DONE, {
                            "message": f"搜索完成，找到 {len(search_result.web_pages)} 条结果",
                            "type": "search",
                            "result_count": len(search_result.web_pages)
                        })
                        
                        logger.info(f"[REPORT-V2][SID:{session_id}] 搜索完成: {len(search_result.web_pages)} 条结果")
                    else:
                        yield _format_sse(SSEEventType.SEARCH_DONE, {
                            "message": "未找到相关搜索结果",
                            "type": "search",
                            "result_count": 0
                        })
                        
                except BochaSearchError as e:
                    logger.error(f"[REPORT-V2][SID:{session_id}] 搜索失败: {e}")
                    yield _format_sse(SSEEventType.ERROR, {
                        "message": f"搜索失败: {str(e)}",
                        "stage": "search"
                    })
                    return
            
            # 检查是否有素材
            if not content_material:
                yield _format_sse(SSEEventType.ERROR, {
                    "message": "没有获取到任何素材，请上传文件或启用搜索",
                    "stage": "material"
                })
                return

            # ========== 阶段2: 整理内容（生成 Markdown）==========
            yield _format_sse(SSEEventType.SUMMARIZE_START, {
                "message": "正在整理内容..."
            })

            markdown_content = await _generate_markdown_summary(
                content=content_material,
                query=query,
                model=model,
                session_id=session_id,
                request_id=request_id
            )

            if not markdown_content:
                yield _format_sse(SSEEventType.ERROR, {
                    "message": "内容整理失败",
                    "stage": "summarize"
                })
                return

            yield _format_sse(SSEEventType.SUMMARIZE_DONE, {
                "message": "内容整理完成",
                "word_count": len(markdown_content)
            })

            logger.info(f"[REPORT-V2][SID:{session_id}] 内容整理完成: {len(markdown_content)} 字符")

            # ========== 阶段3: 生成报告（Markdown → HTML）==========
            yield _format_sse(SSEEventType.GENERATE_START, {
                "message": "正在生成报告..."
            })

            # 流式生成 HTML
            async for chunk in _generate_html_stream(
                markdown_content=markdown_content,
                extra_prompt=prompt or "",
                model=model,
                session_id=session_id,
                request_id=request_id
            ):
                yield _format_sse(SSEEventType.CONTENT, {
                    "content": chunk
                })

            # ========== 完成 ==========
            yield _format_sse(SSEEventType.DONE, {
                "message": "报告生成完成",
                "session_dir": str(session_dir)
            })

            logger.info(f"[REPORT-V2][SID:{session_id}] 报告生成完成")
            
        except Exception as e:
            logger.error(f"[REPORT-V2][SID:{session_id}] 生成失败: {e}", exc_info=True)
            yield _format_sse(SSEEventType.ERROR, {
                "message": f"生成失败: {str(e)}",
                "stage": "unknown"
            })
    
    return StreamingResponse(
        generate_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
        }
    )


async def _generate_markdown_summary(
    content: str,
    query: str,
    model: str,
    session_id: str,
    request_id: str
) -> Optional[str]:
    """
    整理内容，生成 Markdown 格式的文档
    使用 search_and_summarize 中的 prompt 模板
    """
    try:
        actual_model = _get_actual_model(model)

        # 构建 summarize prompt（参考 search_and_summarize.py）
        current_date = datetime.now().strftime("%Y年%m月%d日")
        target_words = 2500  # 默认目标字数

        user_prompt = SEARCH_SUMMARIZE_USER_PROMPT_TEMPLATE.format(
            query=query,
            search_context=content,
            target_words=target_words,
            current_date=current_date,
            source_count=1,  # 简化，默认1个来源
        )

        messages = [
            {"role": "system", "content": SEARCH_SUMMARIZE_SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt}
        ]

        # 记录请求
        asyncio.create_task(log_llm_request(
            model=actual_model,
            messages=messages,
            session_id=session_id,
            request_id=f"{request_id}_summarize",
            temperature=0.6,
            max_tokens=8192,
            stream=False
        ))

        llm_start = time.time()
        client = create_openai_client(actual_model)

        logger.info(f"[REPORT-V2][SID:{session_id}] 调用 LLM 整理内容，模型: {actual_model}")

        # 非流式调用
        response = await client.chat.completions.create(
            model=actual_model,
            messages=messages,
            temperature=0.6,
            max_tokens=8192,
            stream=False,
        )

        markdown_content = response.choices[0].message.content or ""
        finish_reason = response.choices[0].finish_reason or "stop"
        llm_duration = (time.time() - llm_start) * 1000

        # 记录响应
        asyncio.create_task(log_llm_response(
            response=markdown_content,
            duration_ms=llm_duration,
            session_id=session_id,
            request_id=f"{request_id}_summarize",
            finish_reason=finish_reason,
            is_stream=False
        ))

        logger.info(f"[REPORT-V2][SID:{session_id}] 内容整理完成，耗时: {llm_duration:.0f}ms, 字数: {len(markdown_content)}")

        return markdown_content if markdown_content.strip() else None

    except Exception as e:
        logger.error(f"[REPORT-V2][SID:{session_id}] 内容整理失败: {e}", exc_info=True)
        return None


async def _generate_html_stream(
    markdown_content: str,
    extra_prompt: str,
    model: str,
    session_id: str,
    request_id: str
):
    """
    流式生成 HTML 报告
    使用 prompt.py 的 Markdown → HTML 转换
    """
    try:
        actual_model = _get_actual_model(model)

        # 获取完整的 HTML 生成提示词
        html_prompt = get_report_prompt(markdown_content, extra_prompt)

        messages = [
            {"role": "system", "content": "你是一个专业的网页开发助手。请直接输出完整的HTML代码，不要添加任何说明文字。"},
            {"role": "user", "content": html_prompt}
        ]

        # 记录请求
        asyncio.create_task(log_llm_request(
            model=actual_model,
            messages=messages,
            session_id=session_id,
            request_id=f"{request_id}_html",
            temperature=0.3,
            max_tokens=16384,
            stream=True
        ))

        llm_start = time.time()
        client = create_openai_client(actual_model)

        logger.info(f"[REPORT-V2][SID:{session_id}] 调用 LLM 生成 HTML，模型: {actual_model}")

        # 流式调用
        response = await client.chat.completions.create(
            model=actual_model,
            messages=messages,
            temperature=0.3,
            max_tokens=16384,
            stream=True,
        )

        full_content = ""
        finish_reason = "stop"

        async for chunk in response:
            finish_reason = chunk.choices[0].finish_reason or finish_reason
            delta = chunk.choices[0].delta.content or ""
            if delta:
                full_content += delta
                yield delta

        llm_duration = (time.time() - llm_start) * 1000

        # 记录响应
        asyncio.create_task(log_llm_response(
            response=full_content,
            duration_ms=llm_duration,
            session_id=session_id,
            request_id=f"{request_id}_html",
            finish_reason=finish_reason,
            is_stream=True
        ))

        logger.info(f"[REPORT-V2][SID:{session_id}] HTML 生成完成，耗时: {llm_duration:.0f}ms, 字符数: {len(full_content)}")

    except Exception as e:
        logger.error(f"[REPORT-V2][SID:{session_id}] HTML 生成失败: {e}", exc_info=True)
        yield f"<html><body><h1>生成失败</h1><p>{str(e)}</p></body></html>"

