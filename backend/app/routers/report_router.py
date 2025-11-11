"""
Report多模态渲染路由
支持文档上传、内容精简、UI定制渲染的完整流程
"""
import json
import base64
from datetime import datetime
import time
import logging
import uuid
import shutil
import asyncio
from pathlib import Path
from typing import Optional
from jinja2 import Template

from fastapi import APIRouter, HTTPException, File, UploadFile, Form
from fastapi.responses import StreamingResponse, FileResponse

# 本地
from .juzhi_llm_api import create_openai_client
# 生产
# from .juzhi_llm_api_shengchan import create_openai_client

from .report.prompt_utils import get_prompt
from .report.file_utils import extract_text_and_images, get_file_title, validate_file_extension
from .report.html_validator import validate_report_html, validate_html_completeness, extract_html_title

from app.database import get_database
from app.services.stats_service import StatsService
from app.utils.logger import log_llm_request, log_llm_response

router = APIRouter()
logger = logging.getLogger(__name__)

# 支持的文件格式
SUPPORTED_EXTENSIONS = ['.pdf', '.docx', '.txt', '.md', '.markdown']


@router.post("/upload_and_generate")
async def upload_and_generate_report(
    file: UploadFile = File(...),
    model: str = Form(...),
    prompt: Optional[str] = Form(default="")
):
    """
    上传文件并一次性生成报告
    处理流程：文件上传 → 内容提取 → 内容精简 → UI定制渲染
    
    Args:
        file: 上传的文件
        model: 使用的模型名称
        prompt: 用户自定义提示词
        
    Returns:
        StreamingResponse: 流式响应
    """
    session_id = None
    try:
        # 检查文件
        if not file.filename:
            raise HTTPException(status_code=400, detail="文件名不能为空")

        logger.info(f"[REPORT-GENERATE] 开始处理文件: filename='{file.filename}', model='{model}', prompt='{prompt}'")
        
        # 验证文件类型
        if not validate_file_extension(file.filename, SUPPORTED_EXTENSIONS):
            error_msg = (f"不支持的文件类型。"
                        f"支持的类型: {', '.join(SUPPORTED_EXTENSIONS)}")
            raise HTTPException(status_code=400, detail=error_msg)
        
        # 创建会话目录（使用test/output目录）
        current_file = Path(__file__)
        output_base_dir = current_file.parent / "report" / "test" / "output"
        output_base_dir.mkdir(parents=True, exist_ok=True)
        
        session_id = str(uuid.uuid4())
        session_dir = output_base_dir / session_id
        session_dir.mkdir(exist_ok=True)

        logger.info(f"[REPORT-GENERATE] 创建会话: session_id='{session_id}'")
        
        # 保存上传的文件
        file_title = get_file_title(Path(file.filename))
        file_extension = '.' + file.filename.split('.')[-1].lower()
        file_path = session_dir / f"{file_title}{file_extension}"
        
        file_content = await file.read()
        with open(file_path, "wb") as f:
            f.write(file_content)
        
        logger.info(f"[REPORT-GENERATE][SID:{session_id}] 文件保存完成: '{file_path}'")
        
        # 提取文本和图片
        extracted_text, extracted_images = await extract_text_and_images(
            file_path, session_dir
        )
        
        # 保存原始文本
        input_file_path = session_dir / "input.txt"
        with open(input_file_path, "w", encoding="utf-8") as f:
            f.write(extracted_text)
        
        logger.info(f"[REPORT-GENERATE][SID:{session_id}] 文本提取完成，长度: {len(extracted_text)}")

        # 记录API调用统计
        try:
            db = get_database()
            if db is not None:
                stats_service = StatsService(db)
                await stats_service.record_ai_call("report")
                logger.info(f"[STATS] 记录report调用统计")
        except Exception as stats_error:
            logger.error(f"[STATS] 统计记录失败: {str(stats_error)}", exc_info=True)

        async def generate_stream():
            """生成流式响应"""
            try:
                # 步骤1: 内容精简
                logger.info(f"[REPORT-GENERATE][SID:{session_id}] 开始内容精简")
                
                simplification_prompt = get_prompt("simplification")
                system_prompt = simplification_prompt['system']
                
                # 直接使用字符串替换，避免Jinja2解析内容中的大括号
                user_prompt = system_prompt.replace('{{ title }}', file_title).replace('{{ content }}', extracted_text)
                
                if prompt:
                    user_prompt = f"{user_prompt}\n\n## 额外要求\n{prompt}"

                messages = [
                    {"role": "system", "content": "你是一位专业的研究报告分析师。"},
                    {"role": "user", "content": user_prompt}
                ]

                # 生成请求ID用于追踪
                simplification_request_id = f"report_simplification_{session_id}"
                llm_start_time = time.time()

                # 记录LLM请求
                asyncio.create_task(log_llm_request(
                    model=model,
                    messages=messages,
                    session_id=session_id,
                    request_id=simplification_request_id,
                    temperature=0.3,
                    max_tokens=16384,
                    stream=True
                ))

                # 调用大模型进行内容精简
                client = create_openai_client(model)
                simplified_content = ""
                finish_reason = "unknown"

                # 重试机制
                max_retries = 3
                for attempt in range(max_retries):
                    try:
                        if attempt > 0:
                            retry_message = f"内容精简重试中（第{attempt+1}次尝试）"
                            logger.warning(f"[REPORT-GENERATE][SID:{session_id}] {retry_message}")
                            yield f"data: {json.dumps({'retry': True, 'attempt': attempt + 1, 'message': retry_message, 'stage': 'simplification'}, ensure_ascii=False)}\n\n"
                            simplified_content = ""
                            await asyncio.sleep(1)

                        response = await client.chat.completions.create(
                            model=model,
                            messages=messages,
                            stream=True,
                            temperature=0.3,
                            max_tokens=16384
                        )

                        async for chunk in response:
                            finish_reason = chunk.choices[0].finish_reason or "unknown"
                            content = chunk.choices[0].delta.content or ""
                            if content:
                                simplified_content += content
                                # 精简阶段不流式返回内容，只在内部累积

                        # 验证精简内容
                        if len(simplified_content.strip()) < 100:
                            if attempt < max_retries - 1:
                                logger.warning(f"[REPORT-GENERATE][SID:{session_id}] 精简内容过短，重试")
                                continue
                            else:
                                raise HTTPException(status_code=500, detail="内容精简失败：生成内容过短")

                        break

                    except Exception as e:
                        logger.error(f"[REPORT-GENERATE][SID:{session_id}] 内容精简出错（尝试{attempt+1}）: {str(e)}", exc_info=True)
                        if attempt == max_retries - 1:
                            raise HTTPException(status_code=500, detail=f"内容精简失败: {str(e)}")
                        continue

                # 记录精简阶段LLM响应
                llm_duration = (time.time() - llm_start_time) * 1000
                asyncio.create_task(log_llm_response(
                    response=simplified_content,
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=simplification_request_id,
                    finish_reason=finish_reason,
                    is_stream=True
                ))

                # 保存精简后的内容
                simplified_file_path = session_dir / "simplified.md"
                with open(simplified_file_path, "w", encoding="utf-8") as f:
                    f.write(simplified_content)

                logger.info(f"[REPORT-GENERATE][SID:{session_id}] 内容精简完成，长度: {len(simplified_content)}")
                yield f"data: {json.dumps({'stage_complete': 'simplification', 'message': '内容精简完成，开始UI定制渲染'}, ensure_ascii=False)}\n\n"

                # 步骤2: UI定制渲染
                logger.info(f"[REPORT-GENERATE][SID:{session_id}] 开始UI定制渲染")

                ui_prompt = get_prompt("ui_customization")
                ui_system_prompt = ui_prompt['system']

                # 直接使用字符串替换，避免Jinja2解析内容中的大括号
                ui_user_prompt = ui_system_prompt.replace('{{ title }}', file_title).replace('{{ content }}', simplified_content)

                ui_messages = [
                    {"role": "system", "content": "你是一个专业的网页开发助手。请直接输出完整的HTML代码，不要添加任何说明文字。"},
                    {"role": "user", "content": ui_user_prompt}
                ]

                # 生成UI渲染请求ID
                ui_request_id = f"report_ui_{session_id}"
                ui_llm_start_time = time.time()

                # 记录UI渲染LLM请求
                asyncio.create_task(log_llm_request(
                    model=model,
                    messages=ui_messages,
                    session_id=session_id,
                    request_id=ui_request_id,
                    temperature=0.3,
                    max_tokens=16384,
                    stream=True
                ))

                # 调用大模型进行UI渲染
                html_content = ""
                ui_finish_reason = "unknown"

                for attempt in range(max_retries):
                    try:
                        if attempt > 0:
                            retry_message = f"UI渲染重试中（第{attempt+1}次尝试）"
                            logger.warning(f"[REPORT-GENERATE][SID:{session_id}] {retry_message}")
                            yield f"data: {json.dumps({'retry': True, 'attempt': attempt + 1, 'message': retry_message, 'stage': 'ui_rendering'}, ensure_ascii=False)}\n\n"
                            html_content = ""
                            await asyncio.sleep(1)

                        ui_response = await client.chat.completions.create(
                            model=model,
                            messages=ui_messages,
                            stream=True,
                            temperature=0.3,
                            max_tokens=16384
                        )

                        async for chunk in ui_response:
                            ui_finish_reason = chunk.choices[0].finish_reason or "unknown"
                            content = chunk.choices[0].delta.content or ""
                            if content:
                                html_content += content
                                try:
                                    yield f"data: {json.dumps({'content': content, 'stage': 'ui_rendering'}, ensure_ascii=False)}\n\n"
                                except Exception as json_error:
                                    logger.warning(f"[REPORT-GENERATE][SID:{session_id}] JSON序列化警告: {str(json_error)}")
                                    # 跳过这个chunk，继续处理
                                    pass

                        # 验证HTML内容
                        is_valid, errors = validate_report_html(html_content)
                        if not is_valid:
                            if attempt < max_retries - 1:
                                logger.warning(f"[REPORT-GENERATE][SID:{session_id}] HTML验证失败，重试: {errors}")
                                continue
                            else:
                                logger.error(f"[REPORT-GENERATE][SID:{session_id}] HTML验证失败: {errors}")
                                # 即使验证失败也继续，让用户看到结果

                        break

                    except Exception as e:
                        logger.error(f"[REPORT-GENERATE][SID:{session_id}] UI渲染出错（尝试{attempt+1}）: {str(e)}", exc_info=True)
                        if attempt == max_retries - 1:
                            raise HTTPException(status_code=500, detail=f"UI渲染失败: {str(e)}")
                        continue

                # 记录UI渲染LLM响应
                ui_llm_duration = (time.time() - ui_llm_start_time) * 1000
                asyncio.create_task(log_llm_response(
                    response=html_content,
                    duration_ms=ui_llm_duration,
                    session_id=session_id,
                    request_id=ui_request_id,
                    finish_reason=ui_finish_reason,
                    is_stream=True
                ))

                # 保存HTML文件
                html_file_path = session_dir / "report.html"
                with open(html_file_path, "w", encoding="utf-8") as f:
                    f.write(html_content)

                logger.info(f"[REPORT-GENERATE][SID:{session_id}] 报告生成完成，HTML长度: {len(html_content)}")

                # 发送完成信号
                yield f"data: {json.dumps({'done': True, 'session_dir': str(session_dir), 'message': '报告生成完成'}, ensure_ascii=False)}\n\n"

            except Exception as e:
                logger.error(f"[REPORT-GENERATE][SID:{session_id}] 生成流程出错: {str(e)}", exc_info=True)
                # 错误消息也需要安全处理
                try:
                    error_msg = str(e)
                    yield f"data: {json.dumps({'error': True, 'message': error_msg}, ensure_ascii=False)}\n\n"
                except:
                    # 如果连错误消息都无法序列化，使用通用错误
                    yield f"data: {json.dumps({'error': True, 'message': '生成过程出现错误'}, ensure_ascii=False)}\n\n"

        return StreamingResponse(
            generate_stream(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Access-Control-Allow-Origin": "*",
            }
        )

    except Exception as e:
        if session_id:
            logger.error(f"[REPORT-GENERATE][SID:{session_id}] 上传和生成失败: {str(e)}", exc_info=True)
        else:
            logger.error(f"[REPORT-GENERATE] 上传和生成失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"报告生成失败: {str(e)}")


@router.post("/download")
async def download_report(session_dir: str = Form(...)):
    """
    下载生成的HTML报告
    
    Args:
        session_dir: 会话目录
        
    Returns:
        FileResponse: HTML文件响应
    """
    sid = session_dir.split("/")[-1]

    try:
        html_file_path = Path(session_dir) / "report.html"
        if not html_file_path.exists():
            raise HTTPException(status_code=400, detail="报告文件不存在")

        # 读取HTML内容以获取标题
        with open(html_file_path, "r", encoding="utf-8") as f:
            html_content = f.read()

        # 提取标题作为文件名
        title = extract_html_title(html_content)
        filename = f"{title}.html"

        logger.info(f"[REPORT-DOWNLOAD][SID:{sid}] 开始下载: {filename}")

        return FileResponse(
            html_file_path,
            filename=filename,
            media_type="text/html"
        )

    except Exception as e:
        logger.error(f"[REPORT-DOWNLOAD][SID:{sid}] 下载失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"下载报告失败: {str(e)}")


@router.delete("/cleanup_session")
async def cleanup_session(session_dir: str):
    """
    清理指定的session文件夹
    
    Args:
        session_dir: 会话目录路径
        
    Returns:
        dict: 清理结果
    """
    try:
        session_path = Path(session_dir)
        
        # 验证路径是否在允许的output目录下
        current_file = Path(__file__)
        output_base_dir = current_file.parent / "report" / "test" / "output"
        
        # 转换为绝对路径进行比较
        session_abs = session_path.resolve()
        output_abs = output_base_dir.resolve()
        
        if not str(session_abs).startswith(str(output_abs)):
            raise HTTPException(status_code=400, detail="无效的session目录路径")
        
        if session_path.exists() and session_path.is_dir():
            shutil.rmtree(session_path)
            logger.info(f"[REPORT-CLEANUP] 成功删除会话: {session_dir}")
            return {"message": "会话文件夹已成功删除", "session_dir": session_dir}
        else:
            return {"message": "会话文件夹不存在或已被删除", "session_dir": session_dir}
            
    except Exception as e:
        logger.error(f"[REPORT-CLEANUP] 删除会话失败 {session_dir}: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"删除会话文件夹失败: {str(e)}")


@router.get("/preview")
async def preview_report(session_dir: str):
    """
    预览生成的报告（返回HTML内容）
    
    Args:
        session_dir: 会话目录
        
    Returns:
        dict: 包含HTML内容的响应
    """
    sid = session_dir.split("/")[-1]

    try:
        html_file_path = Path(session_dir) / "report.html"
        if not html_file_path.exists():
            raise HTTPException(status_code=400, detail="报告文件不存在")

        with open(html_file_path, "r", encoding="utf-8") as f:
            html_content = f.read()

        # 验证HTML完整性
        is_complete, missing_items = validate_html_completeness(html_content)
        
        logger.info(f"[REPORT-PREVIEW][SID:{sid}] 预览报告，HTML长度: {len(html_content)}")

        return {
            "html_content": html_content,
            "is_complete": is_complete,
            "missing_items": missing_items,
            "title": extract_html_title(html_content)
        }

    except Exception as e:
        logger.error(f"[REPORT-PREVIEW][SID:{sid}] 预览失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"预览报告失败: {str(e)}")
