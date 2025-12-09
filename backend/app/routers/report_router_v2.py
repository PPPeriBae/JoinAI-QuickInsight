# -*- coding: utf-8 -*-
"""
Report V2 三阶段生成路由
支持纯搜索模式和文件上传模式
流程: 搜索资料 → 整理内容(Markdown) → 图片搜索 → 生成报告(HTML)
"""
import re
import json
import time
import logging
import uuid
import asyncio
import tempfile
from datetime import datetime
from pathlib import Path
from typing import Optional, List, Dict, Any, Tuple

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
from app.services.bocha_image_search import BochaImageSearcher
from app.services.stats_service import StatsService
from app.services.prompt import SEARCH_SUMMARIZE_SYSTEM_PROMPT, SEARCH_SUMMARIZE_USER_PROMPT_TEMPLATE
from app.utils.logger import log_llm_request, log_llm_response
from app.config import settings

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
    三阶段报告生成 API

    流程: 搜索资料/分析文件 → 整理内容(Markdown) → 生成报告(HTML)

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

                # 使用临时目录处理文件（处理完自动清理）
                with tempfile.TemporaryDirectory(prefix=f"report_{session_id}_") as temp_dir:
                    temp_path = Path(temp_dir)

                    # 保存文件到临时目录
                    file_title = get_file_title(Path(file_filename))
                    file_ext = '.' + file_filename.split('.')[-1].lower()
                    file_path = temp_path / f"{file_title}{file_ext}"

                    with open(file_path, "wb") as f:
                        f.write(file_content_bytes)

                    # 提取文本（图片也在临时目录，处理完自动清理）
                    extracted_text, _ = await extract_text_and_images(file_path, temp_path)
                    content_material = extracted_text
                # 临时目录在这里自动删除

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

            # ========== 阶段2.5: 图片搜索（如果有占位符）==========
            # 兼容 LLM 拼写错误：PLACEHOLDER / PACEHOLDER / PLACEHODLER 等
            if re.search(r"IMAGE_PLA?CE?HOLDER_\d+", markdown_content, re.IGNORECASE):
                yield _format_sse(SSEEventType.IMAGE_SEARCH_START, {
                    "message": "正在搜索配图..."
                })

                markdown_content, image_count = await _process_image_placeholders(
                    markdown_content=markdown_content,
                    session_id=session_id,
                    request_id=request_id,
                    timeout=3.0
                )

                yield _format_sse(SSEEventType.IMAGE_SEARCH_DONE, {
                    "message": f"配图搜索完成",
                    "image_count": image_count
                })

                logger.info(f"[REPORT-V2][SID:{session_id}] 图片处理完成: 替换 {image_count} 张图片")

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
                "session_id": session_id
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


# ========== 图片搜索相关函数 ==========

def _get_image_searcher() -> BochaImageSearcher:
    """获取图片搜索器实例"""
    image_search_url = getattr(settings, "bocha_web_search_url", "") or "https://api.bocha.cn/v1/web-search"
    image_search_url = image_search_url.replace("web_search", "web-search")
    return BochaImageSearcher(api_key=settings.bocha_api_key, url=image_search_url)


def _extract_image_titles(content: str, max_titles: int = 2) -> List[str]:
    """
    从 Markdown 中提取图片占位符的标题，用作图片搜索关键词
    例如: ![AI医疗应用](IMAGE_PLACEHOLDER_1) → "AI医疗应用"

    兼容 LLM 拼写错误：PLACEHOLDER / PACEHOLDER / PLACEHODLER 等
    """
    if not content:
        return []
    # 宽松正则：IMAGE_P[L]A[C]EHOLDER_数字，兼容常见拼写错误
    pattern = re.compile(r"!\[(.*?)\]\(IMAGE_P[LA]*CE?H?O?L?DER_\d+\)", re.IGNORECASE)
    titles = []
    for match in pattern.finditer(content):
        title = (match.group(1) or "").strip()
        if not title:
            continue
        titles.append(title[:40])  # 限制长度
        if len(titles) >= max_titles:
            break
    return titles


def _replace_image_placeholders(content: str, images: List[Dict[str, str]], max_replace: int = 2) -> str:
    """
    按顺序替换 IMAGE_PLACEHOLDER_X 为真实图片 URL
    images: [{"title": "...", "url": "..."}]

    兼容 LLM 拼写错误：PLACEHOLDER / PACEHOLDER 等
    """
    if not content or not images:
        return content

    # 宽松正则，兼容常见拼写错误
    pattern = re.compile(r"IMAGE_P[LA]*CE?H?O?L?DER_\d+", re.IGNORECASE)
    placeholders = pattern.findall(content)
    if not placeholders:
        return content

    result = content
    for placeholder, img in zip(placeholders[:max_replace], images[:max_replace]):
        if not img or not img.get("url"):
            continue
        result = result.replace(placeholder, img["url"], 1)
    return result


async def _check_image_url_valid(url: str, timeout: float = 2.0) -> bool:
    """
    校验图片 URL 是否有效（HTTP 200 且 Content-Type 包含 image）
    """
    if not url:
        return False
    try:
        import httpx
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.head(url, follow_redirects=True)
            if resp.status_code != 200:
                return False
            content_type = resp.headers.get("content-type", "")
            # 允许 image/* 或没有明确 content-type 的情况
            if content_type and "image" not in content_type.lower() and "octet-stream" not in content_type.lower():
                return False
            return True
    except Exception:
        return False


async def _search_single_image(
    searcher: BochaImageSearcher,
    title: str,
    timeout: float = 5.0,
    exclude_urls: Optional[set] = None
) -> Optional[Dict[str, str]]:
    """
    搜索单张图片（带超时保护 + 有效性校验 + 去重）
    返回: {"title": "...", "url": "..."} 或 None

    Args:
        searcher: 图片搜索器
        title: 搜索关键词
        timeout: 超时时间
        exclude_urls: 需要排除的 URL 集合（用于去重）

    博查图片搜索返回格式:
    [{"title": "...", "url": "图片URL", "thumbnail_url": "...", ...}, ...]
    """
    exclude_urls = exclude_urls or set()
    try:
        raw_results = await asyncio.wait_for(
            asyncio.to_thread(searcher.search, title, "all", 10),  # 多搜几个备选
            timeout=timeout
        )
        if raw_results and len(raw_results) > 0:
            # 遍历结果，找到第一个有效且不重复的图片 URL
            for item in raw_results:
                if isinstance(item, dict):
                    # 优先使用 url 字段
                    url = item.get("url") or item.get("thumbnail_url")
                    if url:
                        # 跳过已使用的 URL（去重）
                        if url in exclude_urls:
                            logger.debug(f"[IMAGE-SEARCH] 图片重复，跳过: {url[:60]}...")
                            continue
                        # 校验图片 URL 有效性
                        if await _check_image_url_valid(url):
                            logger.info(f"[IMAGE-SEARCH] 找到有效图片: {title} -> {url[:60]}...")
                            return {"title": title, "url": url}
                        else:
                            logger.debug(f"[IMAGE-SEARCH] 图片无效，跳过: {url[:60]}...")
            logger.warning(f"[IMAGE-SEARCH] 所有图片都无效或重复: {title}")
        return None
    except asyncio.TimeoutError:
        logger.warning(f"[IMAGE-SEARCH] 搜索超时: {title}")
        return None
    except Exception as e:
        logger.warning(f"[IMAGE-SEARCH] 搜索失败: {title}, error={e}")
        return None


async def _process_image_placeholders(
    markdown_content: str,
    session_id: str,
    request_id: str,
    timeout: float = 3.0
) -> Tuple[str, int]:
    """
    处理 Markdown 中的图片占位符（串行搜索，支持去重）

    Args:
        markdown_content: 包含占位符的 Markdown 内容
        session_id: 会话 ID
        request_id: 请求 ID
        timeout: 单次搜索超时时间（秒）

    Returns:
        (处理后的内容, 替换的图片数量)
    """
    # 提取占位符中的标题
    titles = _extract_image_titles(markdown_content, max_titles=2)
    if not titles:
        logger.info(f"[REPORT-V2][SID:{session_id}] 未发现图片占位符，跳过图片搜索")
        return markdown_content, 0

    logger.info(f"[REPORT-V2][SID:{session_id}] 开始搜索 {len(titles)} 张图片（带去重）: {titles}")

    start_time = time.time()
    searcher = _get_image_searcher()

    # 串行搜索，支持去重（后一张图排除前面已用的 URL）
    images = []
    used_urls: set = set()
    for title in titles:
        result = await _search_single_image(searcher, title, timeout, exclude_urls=used_urls)
        if result and result.get("url"):
            images.append(result)
            used_urls.add(result["url"])

    duration_ms = (time.time() - start_time) * 1000
    logger.info(f"[REPORT-V2][SID:{session_id}] 图片搜索完成，耗时: {duration_ms:.0f}ms, 找到: {len(images)}/{len(titles)}")

    if not images:
        # 没找到图片，清理占位符（兼容拼写错误）
        cleaned_content = re.sub(
            r"!\[.*?\]\(IMAGE_P[LA]*CE?H?O?L?DER_\d+\)\s*",
            "",
            markdown_content,
            flags=re.IGNORECASE
        )
        return cleaned_content, 0

    # 替换占位符为真实 URL
    processed_content = _replace_image_placeholders(markdown_content, images, max_replace=2)

    return processed_content, len(images)
