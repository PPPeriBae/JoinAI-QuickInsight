# -*- coding: utf-8 -*-
"""
Report V2 两阶段生成路由
支持纯搜索模式和文件上传模式
流程: 搜索/解析 → 大纲 → 骨架HTML → 内容填充（流式）
"""
import json
import time
import logging
import uuid
import asyncio
from pathlib import Path
from typing import Optional, List, Dict, Any

from fastapi import APIRouter, HTTPException, File, UploadFile, Form
from fastapi.responses import StreamingResponse

from .juzhi_llm_api import create_openai_client
from .report.file_utils import extract_text_and_images, get_file_title, validate_file_extension
from .report.models import SSEEventType
from .report.prompt.outline_prompt import get_outline_prompt
from .report.prompt.skeleton_generator import generate_skeleton_html
from .report.prompt.content_filler_prompt import get_content_filler_prompt

from app.database import get_database
from app.services.bocha_search import (
    get_bocha_search_service,
    BochaSearchError,
    BochaSearchType,
)
from app.services.stats_service import StatsService
from app.utils.logger import log_llm_request, log_llm_response

router = APIRouter()
logger = logging.getLogger(__name__)

# 支持的文件格式
SUPPORTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md', '.markdown']


def _format_sse(event: str, data: dict) -> str:
    """格式化 SSE 事件"""
    return f"event: {event}\ndata: {json.dumps(data, ensure_ascii=False)}\n\n"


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
    
    async def generate_stream():
        """生成 SSE 流式响应"""
        content_material = ""  # 用于生成报告的素材
        outline = None  # 大纲 JSON
        
        try:
            # ========== 阶段1: 搜索/文件解析 ==========
            
            # 1.1 文件解析（如果有文件）
            if file and file.filename:
                yield _format_sse(SSEEventType.SEARCH_START, {
                    "message": "正在解析文件...",
                    "type": "file"
                })
                
                # 验证文件类型
                if not validate_file_extension(file.filename, SUPPORTED_EXTENSIONS):
                    raise HTTPException(status_code=400, detail="不支持的文件类型")
                
                # 保存文件
                file_title = get_file_title(Path(file.filename))
                file_ext = '.' + file.filename.split('.')[-1].lower()
                file_path = session_dir / f"{file_title}{file_ext}"
                
                file_content = await file.read()
                with open(file_path, "wb") as f:
                    f.write(file_content)
                
                # 提取文本
                extracted_text, _ = await extract_text_and_images(file_path, session_dir)
                content_material = extracted_text
                
                yield _format_sse(SSEEventType.SEARCH_DONE, {
                    "message": f"文件解析完成，提取 {len(extracted_text)} 字符",
                    "type": "file",
                    "char_count": len(extracted_text)
                })
                
                logger.info(f"[REPORT-V2][SID:{session_id}] 文件解析完成: {len(extracted_text)} 字符")
            
            # 1.2 博查搜索（如果启用且无文件或需要补充）
            if use_search and (not file or not file.filename):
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
            
            # ========== 阶段2: 大纲生成 ==========
            yield _format_sse(SSEEventType.OUTLINE_START, {
                "message": "正在生成报告大纲..."
            })
            
            outline = await _generate_outline(
                content=content_material,
                query=query,
                model=model,
                session_id=session_id,
                request_id=request_id
            )
            
            if not outline:
                yield _format_sse(SSEEventType.ERROR, {
                    "message": "大纲生成失败",
                    "stage": "outline"
                })
                return
            
            yield _format_sse(SSEEventType.OUTLINE, {
                "outline": outline,
                "message": "大纲生成完成"
            })
            
            logger.info(f"[REPORT-V2][SID:{session_id}] 大纲生成完成: {outline.get('title')}")
            
            # ========== 阶段3: 骨架HTML生成 ==========
            skeleton_html = generate_skeleton_html(outline)
            
            yield _format_sse(SSEEventType.SKELETON, {
                "html": skeleton_html,
                "message": "骨架页面已生成"
            })
            
            logger.info(f"[REPORT-V2][SID:{session_id}] 骨架HTML生成完成: {len(skeleton_html)} 字符")
            
            # ========== 阶段4: 内容流式填充 ==========
            yield _format_sse(SSEEventType.CONTENT_START, {
                "message": "开始生成报告内容..."
            })
            
            # 收集所有章节（包括子章节）
            all_sections = _collect_all_sections(outline)
            
            # 逐章节生成内容
            for section in all_sections:
                section_id = section.get("id")
                section_title = section.get("title")
                
                logger.info(f"[REPORT-V2][SID:{session_id}] 开始生成章节: {section_id} - {section_title}")
                
                async for chunk in _generate_section_content_stream(
                    section=section,
                    content=content_material,
                    model=model,
                    session_id=session_id,
                    request_id=request_id
                ):
                    yield _format_sse(SSEEventType.CONTENT_CHUNK, {
                        "section_id": section_id,
                        "content": chunk,
                    })
                
                yield _format_sse(SSEEventType.CONTENT_DONE, {
                    "section_id": section_id,
                    "message": f"章节 {section_title} 生成完成"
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


def _collect_all_sections(outline: Dict[str, Any]) -> List[Dict[str, Any]]:
    """收集大纲中的所有章节（扁平化）"""
    sections = []

    for section in outline.get("sections", []):
        sections.append(section)
        # 收集子章节
        for subsection in section.get("subsections", []):
            sections.append(subsection)

    # 添加结论章节
    conclusion = outline.get("conclusion")
    if conclusion:
        sections.append(conclusion)

    return sections


async def _generate_outline(
    content: str,
    query: str,
    model: str,
    session_id: str,
    request_id: str
) -> Optional[Dict[str, Any]]:
    """生成报告大纲（使用流式调用）"""
    result_text = ""
    try:
        # 支持的模型列表（优先使用公网 SiliconFlow API）
        supported_models = [
            "Pro/deepseek-ai/DeepSeek-V3.2-Exp",  # 公网
            "Pro/deepseek-ai/DeepSeek-V3.1-Terminus",  # 公网
            "DeepSeek-V3", "DeepSeek-R1", "qwen3_coder", "Qwen3-235B_sort1"  # 内网
        ]
        # 默认使用公网模型
        actual_model = model if model in supported_models else "Pro/deepseek-ai/DeepSeek-V3.2-Exp"

        prompt = get_outline_prompt(content, query)

        messages = [
            {"role": "system", "content": "你是一个专业的报告结构规划专家。请严格按照要求输出JSON格式的大纲。"},
            {"role": "user", "content": prompt}
        ]

        # 记录请求
        asyncio.create_task(log_llm_request(
            model=actual_model,
            messages=messages,
            session_id=session_id,
            request_id=f"{request_id}_outline",
            temperature=0.3,
            max_tokens=4096,
            stream=True  # 使用流式调用
        ))

        llm_start = time.time()
        client = create_openai_client(actual_model)

        logger.info(f"[REPORT-V2][SID:{session_id}] 调用 LLM 生成大纲（流式），模型: {actual_model}")

        # 使用流式调用
        response = await client.chat.completions.create(
            model=actual_model,
            messages=messages,
            temperature=0.3,
            max_tokens=4096,
            stream=True,  # 流式调用
        )

        finish_reason = "stop"

        # 收集流式响应
        async for chunk in response:
            finish_reason = chunk.choices[0].finish_reason or finish_reason
            delta = chunk.choices[0].delta.content or ""
            if delta:
                result_text += delta

        llm_duration = (time.time() - llm_start) * 1000

        logger.info(f"[REPORT-V2][SID:{session_id}] LLM 响应完成，耗时: {llm_duration:.0f}ms, 内容长度: {len(result_text)}")

        # 如果返回为空，记录警告
        if not result_text.strip():
            logger.warning(f"[REPORT-V2][SID:{session_id}] LLM 返回空内容")
            return None

        # 记录响应
        asyncio.create_task(log_llm_response(
            response=result_text,
            duration_ms=llm_duration,
            session_id=session_id,
            request_id=f"{request_id}_outline",
            finish_reason=finish_reason,
            is_stream=True
        ))

        # 解析 JSON（处理可能的 markdown 代码块）
        json_text = result_text.strip()
        if json_text.startswith("```"):
            # 移除 markdown 代码块
            lines = json_text.split("\n")
            # 找到第一个 { 或 [ 的位置
            start_idx = 1
            end_idx = len(lines) - 1
            for i, line in enumerate(lines):
                if line.strip().startswith('{') or line.strip().startswith('['):
                    start_idx = i
                    break
            # 找到最后一个 } 或 ] 的位置
            for i in range(len(lines) - 1, -1, -1):
                if lines[i].strip().endswith('}') or lines[i].strip().endswith(']'):
                    end_idx = i + 1
                    break
            json_text = "\n".join(lines[start_idx:end_idx])

        logger.debug(f"[REPORT-V2][SID:{session_id}] 解析JSON: {json_text[:200]}...")

        outline = json.loads(json_text)
        return outline

    except json.JSONDecodeError as e:
        logger.error(f"[REPORT-V2][SID:{session_id}] 大纲JSON解析失败: {e}, 原始内容: {result_text[:500] if result_text else 'EMPTY'}")
        return None
    except Exception as e:
        logger.error(f"[REPORT-V2][SID:{session_id}] 大纲生成失败: {e}", exc_info=True)
        return None


async def _generate_section_content_stream(
    section: Dict[str, Any],
    content: str,
    model: str,
    session_id: str,
    request_id: str
):
    """流式生成章节内容"""
    section_id = section.get("id", "unknown")
    section_title = section.get("title", "")
    estimated_length = section.get("estimatedLength", "medium")
    key_points = section.get("keyPoints", [])

    # 支持的模型列表（优先使用公网 SiliconFlow API）
    supported_models = [
        "Pro/deepseek-ai/DeepSeek-V3.2-Exp",  # 公网
        "Pro/deepseek-ai/DeepSeek-V3.1-Terminus",  # 公网
        "DeepSeek-V3", "DeepSeek-R1", "qwen3_coder", "Qwen3-235B_sort1"  # 内网
    ]
    # 默认使用公网模型
    actual_model = model if model in supported_models else "Pro/deepseek-ai/DeepSeek-V3.2-Exp"

    try:
        prompt = get_content_filler_prompt(
            section_id=section_id,
            section_title=section_title,
            estimated_length=estimated_length,
            key_points=key_points,
            content=content
        )

        messages = [
            {"role": "system", "content": "你是一个专业的报告内容撰写专家。请直接输出HTML内容片段，不要添加任何说明。"},
            {"role": "user", "content": prompt}
        ]

        # 记录请求
        asyncio.create_task(log_llm_request(
            model=actual_model,
            messages=messages,
            session_id=session_id,
            request_id=f"{request_id}_{section_id}",
            temperature=0.5,
            max_tokens=4096,
            stream=True
        ))

        llm_start = time.time()
        client = create_openai_client(actual_model)

        response = await client.chat.completions.create(
            model=actual_model,
            messages=messages,
            temperature=0.5,
            max_tokens=4096,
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
            request_id=f"{request_id}_{section_id}",
            finish_reason=finish_reason,
            is_stream=True
        ))

        logger.info(f"[REPORT-V2][SID:{session_id}] 章节 {section_id} 生成完成: {len(full_content)} 字符")

    except Exception as e:
        logger.error(f"[REPORT-V2][SID:{session_id}] 章节 {section_id} 生成失败: {e}", exc_info=True)
        yield f"<p class='error'>章节生成失败: {str(e)}</p>"

