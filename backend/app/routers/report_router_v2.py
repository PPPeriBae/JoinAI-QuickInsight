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
                    user_query=query,  # 传入用户原始 Query，用于图片相关性评分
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


def _parse_image_title(raw_title: str) -> Dict[str, Any]:
    """
    解析图片标题，支持自然语言描述（简化版）

    兼容两种格式：
    1. 自然语言：「兔朱迪和狐尼克」「动物城全景」
    2. 旧格式：「名词1 名词2|领域」（向后兼容）

    返回: {
        "search_words": ["词1", "词2"],  # 用于分别搜索
        "all_words": ["词1", "词2", ...],  # 用于打分
        "domain": ""  # 领域标签（可选）
    }

    例如:
    - "兔朱迪和狐尼克" → search_words=["兔朱迪和狐尼克"], all_words=["兔朱迪和狐尼克"]
    - "字节跳动抖音App" → search_words=["字节跳动抖音App"], all_words=["字节跳动抖音App"]
    - "乔布斯 iPhone|科技" → search_words=["乔布斯", "iPhone"], all_words=["乔布斯", "iPhone", "科技"]
    """
    raw_title = (raw_title or "").strip()
    if not raw_title:
        return {"search_words": [], "all_words": [], "domain": ""}

    # 解析领域标签（兼容旧格式）
    domain = ""
    subject_part = raw_title
    if "|" in raw_title:
        parts = raw_title.split("|", 1)
        subject_part = parts[0].strip()
        domain = parts[1].strip() if len(parts) > 1 else ""

    # 拆分词汇（按空格）
    words = [w.strip() for w in subject_part.split() if w.strip()]

    # 如果没有空格分隔，整个作为一个搜索词（自然语言描述）
    if not words:
        words = [subject_part] if subject_part else []
    elif len(words) == 1:
        # 只有一个词，直接使用
        words = [subject_part]

    # search_words: 用于搜索（最多2个）
    search_words = words[:2] if len(words) >= 2 else words

    # all_words: 所有词 + 领域（用于打分）
    all_words = words.copy()
    if domain and domain not in all_words:
        all_words.append(domain)

    return {
        "search_words": search_words,
        "all_words": all_words,
        "domain": domain
    }


def _extract_image_titles(content: str, max_titles: int = 2) -> List[Dict[str, Any]]:
    """
    从 Markdown 中提取图片占位符的标题，用作图片搜索关键词

    返回: [{
        "search_words": ["名词1", "名词2"],  # 前2个核心名词（用于分别搜索）
        "all_words": ["名词1", "名词2", "名词3", "领域"],  # 所有词（用于打分）
        "domain": "领域"  # 领域标签
    }, ...]

    支持 `名词1 名词2 名词3|领域` 格式:
    - ![乔布斯 iPhone 发布会|科技](IMAGE_PLACEHOLDER_1)

    兼容 LLM 拼写错误：PLACEHOLDER / PACEHOLDER / PLACEHODLER 等
    """
    if not content:
        return []
    # 宽松正则：IMAGE_P[L]A[C]EHOLDER_数字，兼容常见拼写错误
    pattern = re.compile(r"!\[(.*?)\]\(IMAGE_P[LA]*CE?H?O?L?DER_\d+\)", re.IGNORECASE)
    titles = []
    for match in pattern.finditer(content):
        raw_title = (match.group(1) or "").strip()
        if not raw_title:
            continue
        parsed = _parse_image_title(raw_title[:50])  # 限制长度
        if parsed["search_words"]:  # 至少有一个搜索词
            titles.append(parsed)
        if len(titles) >= max_titles:
            break
    return titles


def _replace_image_placeholders(content: str, images: List[Dict[str, str]], max_replace: int = 3) -> str:
    """
    按顺序替换 ![alt](IMAGE_PLACEHOLDER_X) 为 ![title](url)，并清理未替换的占位符
    images: [{"title": "显示标题", "url": "图片URL"}]

    - 同时替换 alt 文本和 URL
    - 兼容 LLM 拼写错误：PLACEHOLDER / PACEHOLDER 等
    """
    if not content:
        return content

    # 匹配完整的 Markdown 图片语法 ![alt](IMAGE_PLACEHOLDER_X)
    pattern = re.compile(r"!\[.*?\]\(IMAGE_P[LA]*CE?H?O?L?DER_(\d+)\)", re.IGNORECASE)
    matches = list(pattern.finditer(content))
    if not matches:
        return content

    result = content
    images = images or []

    # 按占位符编号顺序替换（从后往前替换，避免位置偏移）
    replaced_count = 0
    for match in reversed(matches):
        if replaced_count >= max_replace or replaced_count >= len(images):
            break

        # 根据占位符编号获取对应的图片（编号从1开始）
        placeholder_num = int(match.group(1))
        img_index = placeholder_num - 1

        if img_index < 0 or img_index >= len(images):
            # 如果编号超出范围，按顺序使用
            img_index = replaced_count

        if img_index < len(images):
            img = images[img_index]
            if img and img.get("url"):
                # 构建新的图片标签，使用 display 标题
                new_img = f'![{img.get("title", "")}]({img["url"]})'
                result = result[:match.start()] + new_img + result[match.end():]
                replaced_count += 1

    # 清理剩余未替换的占位符（包括整行 Markdown 图片语法）
    result = re.sub(
        r"!\[.*?\]\(IMAGE_P[LA]*CE?H?O?L?DER_\d+\)\s*",
        "",
        result,
        flags=re.IGNORECASE
    )

    return result


# 图片 URL 黑名单关键词（用于过滤二维码、图标等垃圾图片）
IMAGE_URL_BLACKLIST_KEYWORDS = [
    "qrcode", "qr", "twocode", "2dcode",  # 二维码
    "zxcode", "zx_code", "code_",         # 新华网二维码格式（zxcode = 资讯code）
    "wechat", "weixin", "weibo",           # 社交平台码
    "logo", "icon", "avatar", "badge",     # 小图标
    "favicon", "thumb",                    # 缩略图/图标
    "erweima",                             # 二维码拼音
    "_11n", "_22n", "_33n",               # 新华网缩略图格式（_11n = 小图）
    "_thumb", "_small", "_mini", "_s.",   # 通用缩略图标识
    "_120x120", "_150x150", "_200x200",   # 固定尺寸小图
]

# 图片域名黑名单（有防盗链或连接问题的域名）
IMAGE_DOMAIN_BLACKLIST = [
    "cri.cn",        # 中国国际广播电台 CDN，有防盗链
    "huaban.com",    # 花瓣网，有防盗链
    "zcool.cn",      # 站酷，有防盗链（匹配 zcool.cn 和 zcool.com.cn）
]

# 最小图片文件大小（字节），过滤太小的图片
MIN_IMAGE_SIZE = 10 * 1024  # 10KB

# URL 评分：负面关键词（不相关领域，降权）
IMAGE_URL_NEGATIVE_KEYWORDS = [
    "sports", "sport", "game", "gaming",  # 体育/游戏
    "fashion", "beauty", "makeup",         # 时尚/美妆
    "food", "recipe", "cook",              # 美食
    "travel", "tour", "hotel",             # 旅游
    "music", "movie", "entertainment",     # 娱乐
    "cartoon", "anime", "comic",           # 动漫
]

# URL 评分：中文权威域名
IMAGE_CHINESE_TRUSTED_DOMAINS = [
    "xinhuanet", "chinadaily", "people.com.cn",  # 官方媒体
    "gov.cn", "cctv.com",                         # 政府/央视
    "sina.com.cn", "163.com", "sohu.com",         # 门户网站
    "qq.com", "baidu.com",                        # 大厂
]

# URL 评分：国际图库
IMAGE_INTERNATIONAL_STOCKS = [
    "pixabay.com", "unsplash.com", "pexels.com", "500px.com",
    "gettyimages.com", "shutterstock.com",
]

def _is_trusted_domain(url: str) -> bool:
    """检查是否是权威域名（中文媒体或国际图库）"""
    url_lower = url.lower()
    # 中文权威媒体
    if any(domain in url_lower for domain in IMAGE_CHINESE_TRUSTED_DOMAINS):
        return True
    # 国际图库
    if any(stock in url_lower for stock in IMAGE_INTERNATIONAL_STOCKS):
        return True
    return False


def _extract_year_from_url(url: str) -> Optional[int]:
    """
    从 URL 中提取年份

    支持格式：
    - /2024/07/21/  → 2024
    - /20240721/    → 2024
    - _2024_07      → 2024
    - -2024-07      → 2024
    """
    if not url:
        return None

    patterns = [
        r'/(\d{4})/\d{1,2}/\d{1,2}/',   # /2024/07/21/
        r'/(\d{4})\d{2}\d{2}/',          # /20240721/
        r'[/_-](\d{4})[/_-]\d{1,2}',     # _2024_07 或 -2024-07
        r'/(\d{4})[/-]',                  # /2024/ 或 /2024-
    ]

    for pattern in patterns:
        match = re.search(pattern, url)
        if match:
            year = int(match.group(1))
            if 2000 <= year <= 2025:  # 合理年份范围
                return year
    return None


def _score_image_time(url: str) -> int:
    """
    时间新鲜度评分

    评分规则：
    - ≥2024: +5 (最新)
    - 2022-2023: +2 (较新)
    - <2022: 0 (不加分)
    """
    year = _extract_year_from_url(url)
    if not year:
        return 0

    if year >= 2024:
        return 5
    elif year >= 2022:
        return 2
    else:
        return 0


def _score_image(
    image_title: str,
    image_url: str,
    search_query: str,
    user_query: str = ""
) -> int:
    """
    综合评分 = Query 相关性 + 内容匹配分 + 时间新鲜度 + 域名分

    评分规则：
    1. Query 相关性：+15分/词（最高优先）- 图片标题包含用户原始 Query 关键词
    2. 内容匹配：+10分/词（核心）- 图片标题包含搜索词
    3. 时间新鲜度：+5/+2分 - ≥2024年+5，2022-2023年+2
    4. 权威域名：+2分
    5. 负面词：-5分

    Args:
        image_title: 图片标题（博查 API 返回的 name 字段）
        image_url: 图片 URL
        search_query: 搜索关键词（图片标题中的词）
        user_query: 用户原始查询（如"介绍一下苹果公司"）

    Returns:
        综合评分，分数越高越优先选择
    """
    score = 0
    url_lower = image_url.lower()
    title_lower = (image_title or "").lower()

    # ========== A. Query 相关性（最高优先）==========
    # 从用户 Query 中提取关键词，如果图片标题包含这些词，额外加分
    if user_query:
        # 停用词列表（常见无意义词）
        stop_words = {'的', '是', '在', '了', '和', '与', '或', '有', '个', '一', '不', '这', '那', '什么', '怎么', '如何', '为什么', '介绍', '一下', '关于', '请', '我', '你', '他', '她', '它', '吗', '呢', '吧', '啊', '哪', '谁', '哪些', '多少', '能', '会', '要', '想', '可以', '应该', '需要'}

        # 1. 先按空格和标点分割
        query_parts = re.split(r'[\s,，。？！、：；""''【】\(\)（）]+', user_query)
        query_words = []

        for part in query_parts:
            part = part.strip()
            if not part:
                continue
            # 2. 过滤停用词短语（如"介绍一下"）
            cleaned = part
            for sw in stop_words:
                cleaned = cleaned.replace(sw, ' ')
            # 3. 提取剩余的有意义词
            sub_words = [w.strip() for w in cleaned.split() if w.strip()]
            query_words.extend(sub_words)

        # 4. 去重
        query_words = list(set(query_words))

        for qw in query_words:
            qw_lower = qw.lower().strip()
            # 跳过太短的词（至少2个字符）
            if len(qw_lower) >= 2 and qw_lower in title_lower:
                score += 15  # Query 关键词命中，高于普通匹配
                logger.debug(f"[IMAGE-SCORE] Query相关: '{qw}' in '{image_title}' → +15")

    # ========== B. 内容匹配度（基于图片标题）==========
    search_words = search_query.replace("|", " ").split()

    for word in search_words:
        word_lower = word.lower().strip()
        if len(word_lower) >= 2 and word_lower in title_lower:
            score += 10  # 每命中一个关键词 +10
            logger.debug(f"[IMAGE-SCORE] 内容匹配: '{word}' in '{image_title}' → +10")

    # ========== C. 时间新鲜度（URL 中提取年份）==========
    time_score = _score_image_time(image_url)
    if time_score > 0:
        score += time_score
        year = _extract_year_from_url(image_url)
        logger.debug(f"[IMAGE-SCORE] 时间新鲜度: {year}年 → +{time_score}")

    # ========== D. 域名评分（权威域名小加分）==========
    if _is_trusted_domain(url_lower):
        score += 2
        logger.debug(f"[IMAGE-SCORE] 权威域名 → +2")

    # ========== E. 通用负面词过滤 ==========
    for kw in IMAGE_URL_NEGATIVE_KEYWORDS:
        if kw in url_lower:
            score -= 5
            logger.debug(f"[IMAGE-SCORE] URL负面词: '{kw}' → -5")
            break  # 只扣一次

    return score


def _is_url_blacklisted(url: str) -> bool:
    """检查 URL 是否包含黑名单关键词或黑名单域名"""
    url_lower = url.lower()

    # 检查域名黑名单
    for domain in IMAGE_DOMAIN_BLACKLIST:
        if domain in url_lower:
            logger.debug(f"[IMAGE-FILTER] URL 包含黑名单域名 '{domain}': {url[:60]}...")
            return True

    # 检查关键词黑名单
    for keyword in IMAGE_URL_BLACKLIST_KEYWORDS:
        if keyword in url_lower:
            logger.debug(f"[IMAGE-FILTER] URL 包含黑名单关键词 '{keyword}': {url[:60]}...")
            return True

    return False


async def _check_image_url_valid(url: str, timeout: float = 2.0) -> bool:
    """
    校验图片 URL 是否有效
    - HTTP 200
    - Content-Type 包含 image
    - Content-Length >= 10KB（过滤小图标/二维码）
    - URL 不包含黑名单关键词
    """
    if not url:
        return False

    # 1. 先检查 URL 黑名单（无需网络请求）
    if _is_url_blacklisted(url):
        return False

    try:
        import httpx
        async with httpx.AsyncClient(timeout=timeout) as client:
            resp = await client.head(url, follow_redirects=True)
            if resp.status_code != 200:
                return False

            # 2. 检查 Content-Type
            content_type = resp.headers.get("content-type", "")
            if content_type and "image" not in content_type.lower() and "octet-stream" not in content_type.lower():
                return False

            # 3. 检查 Content-Length（过滤小图片）
            content_length = resp.headers.get("content-length", "")
            if content_length:
                try:
                    size = int(content_length)
                    if size < MIN_IMAGE_SIZE:
                        logger.debug(f"[IMAGE-FILTER] 图片太小 ({size} bytes < {MIN_IMAGE_SIZE}): {url[:60]}...")
                        return False
                except ValueError:
                    pass  # 无法解析大小，不过滤
            else:
                # 4. 如果没有 Content-Length，发起 GET 请求读取部分数据检查实际大小
                logger.debug(f"[IMAGE-FILTER] 没有 Content-Length，发起 GET 请求检查: {url[:60]}...")
                try:
                    get_resp = await client.get(url, follow_redirects=True)
                    if get_resp.status_code != 200:
                        return False

                    # 读取实际内容大小
                    actual_size = len(get_resp.content)
                    if actual_size < MIN_IMAGE_SIZE:
                        logger.debug(f"[IMAGE-FILTER] 实际图片太小 ({actual_size} bytes < {MIN_IMAGE_SIZE}): {url[:60]}...")
                        return False
                except Exception as e:
                    logger.debug(f"[IMAGE-FILTER] GET 请求失败: {url[:60]}... - {e}")
                    return False

            return True
    except Exception:
        return False


def _simplify_search_title(title: str) -> str:
    """
    简化图片搜索标题，提取核心名词，去除修饰词和动作描述
    例如: "库里三分投篮瞬间" → "库里 投篮"
         "AI技术改变医疗行业" → "AI 医疗"
    """
    import re

    # 需要移除的修饰词/动作词（按优先级排序）
    remove_patterns = [
        r"瞬间|时刻|场景|场面|画面|现场|实况",  # 时间/场景修饰
        r"展示|呈现|体现|彰显|凸显",  # 展示类动词
        r"精彩|震撼|惊艳|壮观|宏伟",  # 形容词
        r"正在|即将|已经|曾经",  # 时态词
        r"进行|开展|实施|推进",  # 进行类动词
        r"改变|影响|推动|引领|革新",  # 变化类动词
        r"的|之|与|和|及",  # 连接词
    ]

    result = title
    for pattern in remove_patterns:
        result = re.sub(pattern, " ", result)

    # 清理多余空格
    result = re.sub(r"\s+", " ", result).strip()

    # 如果简化后太短（<2字），保留原标题
    if len(result) < 2:
        return title

    # 如果简化后仍然太长（>10字），只保留前10字
    if len(result) > 10:
        result = result[:10]

    logger.debug(f"[IMAGE-SEARCH] 简化搜索词: '{title}' → '{result}'")
    return result


async def _search_single_word(
    searcher: BochaImageSearcher,
    word: str,
    domain: str,
    timeout: float = 5.0,
    count: int = 5
) -> List[Dict[str, Any]]:
    """
    搜索单个词，返回候选图片列表（每张图标记来源词）

    Args:
        searcher: 图片搜索器
        word: 搜索词（单个名词）
        domain: 领域标签
        timeout: 超时时间
        count: 返回数量

    Returns:
        [{"url": "...", "image_title": "...", "source_word": "..."}]
    """
    # 拼接搜索词：名词 + 领域
    search_query = f"{word} {domain}".strip() if domain else word

    try:
        raw_results = await asyncio.wait_for(
            asyncio.to_thread(searcher.search, search_query, "all", count),
            timeout=timeout
        )

        candidates = []
        if raw_results:
            for item in raw_results:
                if isinstance(item, dict):
                    url = item.get("url") or item.get("thumbnail_url")
                    image_title = item.get("title") or ""
                    if url and not _is_url_blacklisted(url):
                        candidates.append({
                            "url": url,
                            "image_title": image_title,
                            "source_word": word  # 标记来源词
                        })

        logger.info(f"[IMAGE-SEARCH] 搜索'{search_query}'，返回 {len(candidates)} 张候选图")
        return candidates

    except asyncio.TimeoutError:
        logger.warning(f"[IMAGE-SEARCH] 搜索超时: {search_query}")
        return []
    except Exception as e:
        logger.warning(f"[IMAGE-SEARCH] 搜索失败: {search_query}, error={e}")
        return []


async def _search_with_multiple_words(
    searcher: BochaImageSearcher,
    search_words: List[str],
    all_words: List[str],
    domain: str,
    user_query: str = "",
    timeout: float = 5.0,
    exclude_urls: Optional[set] = None
) -> Optional[Dict[str, str]]:
    """
    并行搜索多个词，合并去重后统一打分，返回最高分的有效图片

    Args:
        searcher: 图片搜索器
        search_words: 搜索词列表（前2个核心名词，用于分别搜索）
        all_words: 所有词列表（用于打分）
        domain: 领域标签
        user_query: 用户原始查询（用于 Query 相关性加分）
        timeout: 超时时间
        exclude_urls: 需要排除的 URL 集合

    Returns:
        {"title": "显示标题(来源词)", "url": "图片URL"} 或 None
    """
    exclude_urls = exclude_urls or set()

    if not search_words:
        return None

    # 1. 并行搜索多个词
    search_tasks = [
        _search_single_word(searcher, word, domain, timeout, count=5)
        for word in search_words
    ]

    results = await asyncio.gather(*search_tasks, return_exceptions=True)

    # 2. 合并所有候选图片（去重）
    all_candidates = []
    seen_urls = set()

    for result in results:
        if isinstance(result, Exception):
            continue
        for candidate in result:
            url = candidate.get("url")
            if url and url not in seen_urls and url not in exclude_urls:
                seen_urls.add(url)
                all_candidates.append(candidate)

    if not all_candidates:
        logger.warning(f"[IMAGE-SEARCH] 所有搜索词都没有返回有效候选图片: {search_words}")
        return None

    # 3. 用所有词进行统一打分（包含 Query 相关性）
    scoring_query = " ".join(all_words)
    for candidate in all_candidates:
        score = _score_image(candidate["image_title"], candidate["url"], scoring_query, user_query)
        candidate["score"] = score

    # 4. 按分数排序（高分优先）
    all_candidates.sort(key=lambda x: x["score"], reverse=True)

    logger.info(f"[IMAGE-SEARCH] 合并候选图片 {len(all_candidates)} 张，打分词: {all_words}, Query: '{user_query[:20]}...'")
    for i, c in enumerate(all_candidates[:5]):
        logger.info(f"  [{i+1}] 分数:{c['score']:+3d} | 来源:'{c['source_word']}' | 标题:'{c['image_title'][:25]}' | URL:{c['url'][:40]}...")

    # 5. 依次校验有效性，返回第一个有效的（显示标题用来源词）
    for candidate in all_candidates:
        url = candidate["url"]
        if await _check_image_url_valid(url):
            display_title = candidate["source_word"]  # 显示标题用来源词
            logger.info(f"[IMAGE-SEARCH] 选中图片(分数:{candidate['score']:+d}, 来源:{display_title}): {url[:60]}...")
            return {"title": display_title, "url": url}
        else:
            logger.debug(f"[IMAGE-SEARCH] 图片无效，跳过: {url[:60]}...")

    logger.warning(f"[IMAGE-SEARCH] 所有候选图片都无效: {search_words}")
    return None


async def _process_image_placeholders(
    markdown_content: str,
    session_id: str,
    request_id: str,
    user_query: str = "",
    timeout: float = 5.0
) -> Tuple[str, int]:
    """
    处理 Markdown 中的图片占位符（并行搜索多词 + 去重 + 智能排序 + Query 相关性）

    流程：
    1. 解析占位符，提取 search_words（前2个核心名词）、all_words（所有词）、domain（领域）
    2. 对每个占位符，并行搜索 search_words 中的每个词
    3. 合并去重，用 all_words + user_query 统一打分（Query 相关性加分）
    4. 选最高分的有效图片，显示标题用来源词（source_word）

    Args:
        markdown_content: 包含占位符的 Markdown 内容
        session_id: 会话 ID
        request_id: 请求 ID
        user_query: 用户原始查询（用于 Query 相关性加分）
        timeout: 单次搜索超时时间（秒）

    Returns:
        (处理后的内容, 替换的图片数量)
    """
    # 提取占位符中的标题信息
    # 返回格式: [{"search_words": [...], "all_words": [...], "domain": "..."}, ...]
    title_infos = _extract_image_titles(markdown_content, max_titles=2)
    if not title_infos:
        logger.info(f"[REPORT-V2][SID:{session_id}] 未发现图片占位符，跳过图片搜索")
        return markdown_content, 0

    logger.info(f"[REPORT-V2][SID:{session_id}] 开始搜索 {len(title_infos)} 张图片（并行多词搜索，Query:'{user_query[:20]}...'）:")
    for i, info in enumerate(title_infos):
        logger.info(f"  图片{i+1}: search_words={info['search_words']}, all_words={info['all_words']}, domain={info['domain']}")

    start_time = time.time()
    searcher = _get_image_searcher()

    # 串行处理每个占位符（占位符之间串行，词搜索之间并行）
    # 支持去重（后一张图排除前面已用的 URL）
    images = []
    used_urls: set = set()

    for i, title_info in enumerate(title_infos):
        search_words = title_info["search_words"]
        all_words = title_info["all_words"]
        domain = title_info["domain"]

        result = await _search_with_multiple_words(
            searcher=searcher,
            search_words=search_words,
            all_words=all_words,
            domain=domain,
            user_query=user_query,
            timeout=timeout,
            exclude_urls=used_urls
        )

        if result and result.get("url"):
            images.append(result)
            used_urls.add(result["url"])
            logger.info(f"[REPORT-V2][SID:{session_id}] 图片{i+1}搜索成功: 显示标题='{result['title']}', URL={result['url'][:50]}...")

    duration_ms = (time.time() - start_time) * 1000
    logger.info(f"[REPORT-V2][SID:{session_id}] 图片搜索完成，耗时: {duration_ms:.0f}ms, 找到: {len(images)}/{len(title_infos)}")

    if not images:
        # 没找到图片，清理占位符（兼容拼写错误）
        cleaned_content = re.sub(
            r"!\[.*?\]\(IMAGE_P[LA]*CE?H?O?L?DER_\d+\)\s*",
            "",
            markdown_content,
            flags=re.IGNORECASE
        )
        return cleaned_content, 0

    # 替换占位符为真实 URL（最多替换 2 张，多余的占位符会被清理）
    processed_content = _replace_image_placeholders(markdown_content, images, max_replace=2)

    return processed_content, len(images)
