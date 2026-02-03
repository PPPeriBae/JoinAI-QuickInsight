"""
PPT生成路由
"""
import json
import base64
import os
from datetime import datetime
import time
import logging
import uuid
import shutil
import asyncio
from pathlib import Path
from typing import Optional
from jinja2 import Template
import re
from fastapi import APIRouter, HTTPException, File, UploadFile, Form
from fastapi.responses import StreamingResponse, FileResponse
from .PPT.file_utils import extract_text_and_images
from .PPT.prompt_utils import get_prompt
from .PPT.juzhi_html2pptx_new import html2pptx
from .PPT.html_validator import validate_html_content
from .PPT.outline_validator import JsonValidator
from .PPT.html_parser import process_image_paths_in_html, extract_image_references, replace_image_urls_with_filenames, replace_css_paths
from .PPT.planning import planning, get_fallback_prompt
from .PPT.content_processor import search_gen
from .PPT.image_gen import generate_image

from app.database import get_database
from app.services.stats_service import StatsService
from app.utils.logger import log_llm_request, log_llm_response
from app.config import settings

router = APIRouter()
logger = logging.getLogger(__name__)

supported_extensions = ['.pdf', '.docx', '.txt']

# 根据环境变量动态导入 LLM API 客户端
# dev: 开发环境, test: 测试环境, prod: 生产环境
if settings.app_env == "dev":
    from .juzhi_llm_api import create_openai_client
    logger.info(f"使用开发环境大模型API，app_env: {settings.app_env}")
elif settings.app_env == "test":
    from .juzhi_llm_api_ceshi import create_openai_client
    logger.info(f"使用测试环境大模型API，app_env: {settings.app_env}")
elif settings.app_env == "prod":
    from .juzhi_llm_api_shengchan import create_openai_client
    logger.info(f"使用生产环境大模型API，app_env: {settings.app_env}")
else:
    # 默认使用办公环境/开发环境
    from .juzhi_llm_api import create_openai_client
    logger.warning(f"未知的 app_env 值: {settings.app_env}，使用默认的开发环境 API")


def filter_cover_pages(pages, session_id=None):
    """
    过滤掉可能的首页/封面页，避免重复生成首页

    Args:
        pages: 大纲页面列表
        session_id: 会话ID，用于日志记录

    Returns:
        list: 过滤后的页面列表
    """
    cover_keywords = [
        "封面", "首页", "标题页", "目录", "cover", "title page",
        "封面页", "目录页", "导言", "前言", "开场", "介绍页"
    ]
    filtered_pages = []

    for page in pages:
        page_title = page.get("title", "").lower()
        is_cover_page = any(keyword.lower() in page_title for keyword in cover_keywords)

        if not is_cover_page:
            filtered_pages.append(page)
        else:
            if session_id:
                logger.info(f"[PPT-GENERATE][SID:{session_id}] 跳过疑似首页: {page.get('title')}")

    if session_id:
        logger.info(f"[PPT-GENERATE][SID:{session_id}] 过滤前页面数: {len(pages)}, 过滤后页面数: {len(filtered_pages)}")

    return filtered_pages


@router.post("/upload")
async def upload_ppt(file: UploadFile = File(...),
                     prompt: Optional[str] = Form(default="")):
    """
    上传PPT文件并提取文本和图片
    
    Args:
        file: 上传的文件
        prompt: 用户提示词
        
    Returns:
        dict: 包含处理结果的响应
    """
    # 创建会话ID
    session_id = str(uuid.uuid4())
    logger.info(f"[PPT-UPLOAD] created: session_id='{session_id}'")

    try:   
        # 检查文件类型
        if not file.filename:
            raise HTTPException(status_code=400, detail="文件名不能为空")

        logger.info(f"[PPT-UPLOAD] request: filename='{file.filename}', prompt='{prompt}'")
        
        # 获取文件扩展名
        file_extension = file.filename.split(".")[-1].lower()
        file_name = file.filename.split(".")[0]
        
        # 支持的文件类型
        if f'.{file_extension}' not in supported_extensions:
            error_msg = (f"不支持的文件类型: {file_extension}。"
                        f"支持的类型: {', '.join(supported_extensions)}")
            raise HTTPException(status_code=400, detail=error_msg)
        
        # 创建output文件夹（如果不存在）
        output_base_dir = Path("/app/output")
        output_base_dir.mkdir(exist_ok=True)
        
        # 创建会话ID子文件夹        
        session_dir = output_base_dir / session_id
        session_dir.mkdir(exist_ok=True)
        
        # 保存上传的文件
        file_path = session_dir / f"{file_name}.{file_extension}"
        file_content = await file.read()
        
        with open(file_path, "wb") as f:
            f.write(file_content)
        
        logger.info(f"[PPT-UPLOAD] [SID:{session_id}]File saved to '{file_path}'")
        
        # 根据文件后缀调用相应的提取函数
        # 使用extract_text_and_images函数同时提取文本和图片
        extracted_text, extracted_images = await extract_text_and_images(
            file_path, session_dir
        )
        
        # 将提取的文本保存到input.txt
        input_file_path = session_dir / "input.txt"
        with open(input_file_path, "w", encoding="utf-8") as f:
            f.write(extracted_text)
        
        return {
            "message": "文件上传并处理成功",
            "session_dir": str(session_dir),
            "prompt": prompt
        }
        
    except Exception as e:
        logger.error(f"[PPT-UPLOAD][SID:{session_id}] 文件上传处理失败: {str(e)}",exc_info=True)
        raise HTTPException(status_code=500, detail=f"文件处理失败: {str(e)}")


@router.post("/generate_outline")
async def generate_outline(session_dir: str = Form(...),
                           model: str = Form(...),
                           prompt: Optional[str] = Form(default="")):
    """
    根据提示词生成PPT大纲
    Args:
        session_dir: 会话目录
        model: 模型名称
        prompt: 用户提示词
        
    Returns:
        StreamingResponse: 流式响应
    """
    # 从session_dir中提取session_id简记为sid，用于跟踪完整的数据链路，避免与大模型的log冲突
    sid = session_dir.split("/")[-1]
    try:
        logger.info(f"[PPT-OUTLINE] [SID:{sid}] Generating outline... session_dir={session_dir}, model={model}, prompt={prompt}")
        
        # 同时启动图片描述生成任务
        logger.info(f"[PPT-OUTLINE][SID:{sid}] Starting image description generation task concurrently")
        asyncio.create_task(generate_img_desc(session_dir))
        
        # 记录API调用统计
        try:
            db = get_database()
            logger.info(f"[STATS] Database instance: {db is not None}")
            
            if db is not None:
                stats_service = StatsService(db)
                stats_result = await stats_service.record_ai_call("ppt")
                logger.info(f"[STATS] Record result: {stats_result} for mode: ppt")
                
                if not stats_result:
                    logger.warning(f"[STATS] Failed to record stats for mode: ppt")
            else:
                logger.error("[STATS] Database is None, cannot record stats",exc_info=True)
        except Exception as stats_error:
            logger.error(f"[STATS] Exception while recording stats: {str(stats_error)}", exc_info=True)
        
        # 生成大纲  
        outline_prompt = get_prompt("outline")

        input_file_path = Path(session_dir) / "input.txt"
        if not input_file_path.exists():
            raise HTTPException(status_code=400, detail="input.txt文件不存在")
        
        system_prompt = Template(outline_prompt['system']).render(date=datetime.now().strftime("%Y-%m-%d"))
        
        with open(input_file_path, "r", encoding="utf-8") as f:
            input_text = f.read()
        user_prompt = Template(outline_prompt['user']).render(content=input_text)
        if prompt:
            user_prompt = f"{user_prompt}\n## 要求\n{prompt}"

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]

        logger.info(f"[PPT-OUTLINE] [SID:{sid}]  Calling AI API for outline generation")

        async def generate_stream():
            complete_response = "" 
            outline = {}

            # 生成请求ID和会话ID用于log追踪
            session_id = f"ppt_outline_{session_dir.split('/')[-1]}"
            request_id = f"ppt_outline_{session_dir.split('/')[-1]}"
            llm_start_time = time.time()

            try:
                # 记录LLM请求（异步，不阻塞）
                logger.info(f"[PPT-OUTLINE][LLM-LOG][SID:{sid}]  Recording LLM request: {request_id}")
                asyncio.create_task(log_llm_request(
                    model=model,
                    messages=messages,
                    session_id=session_id,
                    request_id=request_id,
                    temperature=0.3,
                    max_tokens=16384,
                    stream=True
                ))

                # 记录生成中止原因
                finish_reason = "finish_reason"
                # 如果失败重新调用，不超过3次
                max_retries = 3
                for t in range(max_retries):
                    try:
                        # 重试时通知前端并清理状态
                        if t > 0:
                            retry_message = f"大模型出错：流式中断。正在尝试重新生成大纲（第{t+1}次尝试）"
                            logger.warning(f"[PPT-OUTLINE][SID:{sid}] {retry_message}")
                            yield f"data: {json.dumps({'retry': True, 'attempt': t + 1, 'message': retry_message})}\n\n"
                            complete_response = ""  # 清空累积内容
                            await asyncio.sleep(1)  # 短暂延迟，让前端有时间处理重试消息

                        client = create_openai_client(model)
                        openai_stream = await client.chat.completions.create(
                            model=model,
                            messages=messages,
                            stream=True,
                            temperature=0.3,
                            # max_tokens=16384,  # 设置为16K，充分利用DeepSeek V3的token限制
                        )

                        logger.info(f"[PPT-OUTLINE][SID:{sid}] Stream created, starting to yield data (attempt {t+1})")

                        async for chunk in openai_stream:
                            # 记录中止原因
                            finish_reason = chunk.choices[0].finish_reason
                            content = chunk.choices[0].delta.content or ""
                            if content:
                                # 输出SSE格式的数据
                                sse_data = json.dumps({"content": content})
                                yield f"data: {sse_data}\n\n"
                                complete_response += content
                        
                        # 解析json
                        is_valid, parsed_data = JsonValidator.validate(complete_response)
                        if not is_valid:
                            if t < max_retries - 1:  # 前两次失败，继续重试
                                logger.warning(f"[PPT-OUTLINE][SID:{sid}] JSON解析失败,重试第 {t+2} 次 , 原始json前100字符为: {str(complete_response)[:100]} , 原始json长度 : {len(complete_response)} ")
                                continue  # 继续重试循环，不执行后续代码
                            else:  # 第三次失败，抛异常
                                raise HTTPException(status_code=500, detail=f"大纲内容校验失败(3次尝试均失败)")
                        # 如果校验成功，parsed_data就是解析后的数据
                        outline =  parsed_data
                        
                        # 发送完成信号
                        logger.info(f"[PPT-OUTLINE][SID:{sid}] Stream completed, total length: {len(outline)}")

                        # 记录LLM响应（异步，不阻塞）
                        llm_duration = (time.time() - llm_start_time) * 1000  # 转换为毫秒
                        logger.info(f"[PPT-OUTLINE][LLM-LOG][SID:{sid}]  Recording LLM response: {request_id}, duration: {llm_duration:.2f}ms ,finish_reason: {finish_reason}")
                        asyncio.create_task(log_llm_response(
                            response=complete_response,
                            duration_ms=llm_duration,
                            session_id=session_id,
                            request_id=request_id,
                            finish_reason=finish_reason,
                            is_stream=True
                        ))
                        break
                    except Exception as e:
                        logger.error(f"[PPT-OUTLINE][SID:{sid}] 大模型调用出错，tried {t+1} time(s): {str(e)}",exc_info=True)
                        time.sleep(1)
                        continue
                
                if not outline:
                    raise HTTPException(status_code=500, detail="大模型生成大纲失败")
                
                # 将生成的大纲存到会话目录
                outline_file_path = Path(session_dir) / "outline.json" 
                with open(outline_file_path, "w", encoding="utf-8") as f:
                    json.dump(outline, f, ensure_ascii=False, indent=4)
                
                logger.info(f"[PPT-OUTLINE][SID:{sid}] Outline saved to '{outline_file_path}'")

                yield f"data: {json.dumps({'done': True})}\n\n"

            except Exception as e:
                # 记录错误响应（异步，不阻塞）
                llm_duration = (time.time() - llm_start_time) * 1000
                error_finish_reason = getattr(locals(), 'finish_reason', 'error')  # 使用局部变量或默认值
                logger.info(f"[PPT-OUTLINE][LLM-LOG][SID:{sid}]  Recording LLM error response: {request_id}, duration: {llm_duration:.2f}ms, finish_reason: {error_finish_reason}")
                asyncio.create_task(log_llm_response(
                    response=f"ERROR: {str(e)}",
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason=error_finish_reason,
                    is_stream=True
                ))

                logger.error(f"[PPT-OUTLINE][SID:{sid}] 大模型大纲生成出错: {str(e)}",exc_info=True)
                yield f"data: {json.dumps({'ok': False, 'error': True, 'message': str(e)})}\n\n"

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
        logger.error(f"[PPT-OUTLINE][SID:{sid}] 生成PPT大纲失败: {str(e)}",exc_info=True)
        raise HTTPException(status_code=500, detail=f"生成PPT大纲失败: {str(e)}")


async def generate_img_desc(session_dir: str,
                            model: str = "Qwen25_VL_72B"):
    """
    生成图片提示词
    默认使用Qwen2.5 VL 72B模型
    args:
        session_dir: 会话目录
        model: 模型名称
    return:
        dict: 图片提示词字典，键为图片路径，值为描述
    """
    # 从session_dir中提取session_id简记为sid，用于跟踪完整的数据链路，避免与大模型的log冲突
    sid = session_dir.split("/")[-1]
    img_dir = Path(session_dir) / "images"
    img_desc_file_path = Path(session_dir) / "img_desc.json"

    logger.info(f"[PPT-IMG-DESC][SID:{sid}] 开始图片描述生成, model={model}")
    
    if not img_dir.exists():
        logger.info(f"[PPT-IMG-DESC][SID:{sid}] 图片目录不存在: {img_dir}")
        # 创建空img_desc.json文件
        with open(img_desc_file_path, "w", encoding="utf-8") as f:
            json.dump({}, f, ensure_ascii=False, indent=4) 
        return
    
    img_files = list(img_dir.glob("*.png"))
    if not img_files:
        logger.info(f"[PPT-IMG-DESC][SID:{sid}] No PNG images found in {img_dir}")
        # 创建空img_desc.json文件
        with open(img_desc_file_path, "w", encoding="utf-8") as f:
            json.dump({}, f, ensure_ascii=False, indent=4)        
        return
    
    logger.info(f"[PPT-IMG-DESC][SID:{sid}] Found {len(img_files)} images to process")
    
    img_desc = {}
    img_prompt = get_prompt("images")
    
    # 生成会话ID用于log追踪
    session_id = f"ppt_img_desc_{sid}"
    
    for i, img_file in enumerate(img_files):
        img_name = img_file.name
        logger.info(f"[PPT-IMG-DESC][SID:{sid}] Processing image {i+1}/{len(img_files)}: {img_name}")
        
        # 生成请求ID和开始时间
        request_id = f"img_desc_{sid}_{i+1}"
        llm_start_time = time.time()
        
        # 最多重试3次
        max_retries = 3
        success = False
        
        for attempt in range(max_retries):
            try:
                # 如果是重试，记录日志
                if attempt > 0:
                    logger.warning(f"[PPT-IMG-DESC][SID:{sid}] Retrying image description for {img_name} (attempt {attempt + 1}/{max_retries})")
                
                # 读取图片并转换为base64
                base64_image = base64.b64encode(img_file.read_bytes()).decode("utf-8")
                user_content = [
                    {"type": "image_url", "image_url": {"url": f"data:image/png;base64,{base64_image}"}},
                ]
                messages = [
                    {"role": "system", "content": img_prompt['system']},
                    {"role": "user", "content": user_content}
                ]
                
                # 记录LLM请求（异步，不阻塞）
                logger.info(f"[PPT-IMG-DESC][LLM-LOG][SID:{sid}] Recording LLM request: {request_id}")
                asyncio.create_task(log_llm_request(
                    model=model,
                    messages=messages,
                    session_id=session_id,
                    request_id=request_id,
                    temperature=0.3,
                    max_tokens=16384,
                    stream=True
                ))
                
                client = create_openai_client(model)
                response = await client.chat.completions.create(
                    model=model,
                    messages=messages,
                    stream=True,
                    temperature=0.3,
                    # max_tokens=16384
                )

                full_content = ""
                finish_reason = "finish_reason"
                
                async for chunk in response:
                    finish_reason = chunk.choices[0].finish_reason or finish_reason
                    content = chunk.choices[0].delta.content or ""
                    if content:
                        full_content += content
                
                # 记录LLM响应（异步，不阻塞）
                llm_duration = (time.time() - llm_start_time) * 1000
                logger.info(f"[PPT-IMG-DESC][LLM-LOG][SID:{sid}] Recording LLM response: {request_id}, duration: {llm_duration:.2f}ms, finish_reason: {finish_reason}")
                asyncio.create_task(log_llm_response(
                    response=full_content,
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason=finish_reason,
                    is_stream=True
                ))
                
                img_desc[img_name] = full_content
                success = True
                logger.info(f"[PPT-IMG-DESC][SID:{sid}] Successfully generated description for {img_name} (length: {len(full_content)})")
                break
                
            except Exception as e:
                logger.error(f"[PPT-IMG-DESC][SID:{sid}] Failed to generate image description for {img_name} (attempt {attempt + 1}/{max_retries}): {str(e)}")
                
                # 如果是最后一次尝试，记录错误响应
                if attempt == max_retries - 1:
                    llm_duration = (time.time() - llm_start_time) * 1000
                    logger.info(f"[PPT-IMG-DESC][LLM-LOG][SID:{sid}] Recording LLM error response: {request_id}, duration: {llm_duration:.2f}ms")
                    asyncio.create_task(log_llm_response(
                        response=f"ERROR: {str(e)}",
                        duration_ms=llm_duration,
                        session_id=session_id,
                        request_id=request_id,
                        finish_reason="error",
                        is_stream=True
                    ))
                
                continue
        
        if not success:
            logger.warning(f"[PPT-IMG-DESC][SID:{sid}] Failed to generate description for {img_name} after {max_retries} attempts")
    
    logger.info(f"[PPT-IMG-DESC][SID:{sid}] Image description generation completed. Successfully processed {len(img_desc)}/{len(img_files)} images")
    
    # 将图片描述保存到会话目录的img_desc.json文件
    with open(img_desc_file_path, "w", encoding="utf-8") as f:
        json.dump(img_desc, f, ensure_ascii=False, indent=4)
    logger.info(f"[PPT-IMG-DESC][SID:{sid}] Image descriptions saved to '{img_desc_file_path}'")
    
    return


@router.post("/generate_ppt")
async def generate_ppt(session_dir: str = Form(...),
                        model: str = Form(...),
                        prompt: Optional[str] = Form(default=""),
                        template: str = Form(...)):
    """
    生成PPT
    Args:
        session_dir: 会话目录
        model: 模型名称
        prompt: 用户提示词
        template: PPT模板名称（cmit/simple/tech）
        
    Returns:
        StreamingResponse: 流式响应
    """
    # 从session_dir中提取session_id简记为sid，用于跟踪完整的数据链路，避免与大模型的log冲突
    sid = session_dir.split("/")[-1]
    try:
        outline_file_path = Path(session_dir) / "outline.json"
        if not outline_file_path.exists():
            raise HTTPException(status_code=400, detail="outline.json文件不存在")
        with open(outline_file_path, "r", encoding="utf-8") as f:
            outline = json.load(f)
    except Exception as e:
        logger.error(f"PPT-GENERATE][SID:{sid}]读取PPT大纲失败: {str(e)}",exc_info=True)
        raise HTTPException(status_code=500, detail=f"读取PPT大纲失败: {str(e)}")
    
    # 记录API调用统计
    try:
        db = get_database()
        logger.info(f"[STATS] Database instance: {db is not None}")
        
        if db is not None:
            stats_service = StatsService(db)
            stats_result = await stats_service.record_ai_call("ppt")
            logger.info(f"[STATS] Record result: {stats_result} for mode: ppt")
            
            if not stats_result:
                logger.warning(f"[STATS] Failed to record stats for mode: ppt")
        else:
            logger.error("[STATS] Database is None, cannot record stats",exc_info=True)
    except Exception as stats_error:
        logger.error(f"[STATS] Exception while recording stats: {str(stats_error)}", exc_info=True)
    
    logger.info(f"[PPT-GENERATE][SID:{sid}] Read outline success! session_dir={session_dir}, prompt={prompt}, template={template}")
        
    async def generate_stream():
        # 生成会话ID用于log追踪
        session_id = f"ppt_generate_{session_dir.split('/')[-1]}"

        try:
            logger.info(f"[PPT-GENERATE][SID:{sid}] Start Generating PPT... session_dir={session_dir}, template={template}")

            # 按照大纲分页生成PPT的HTML
            full_html = ""
            ppt_prompt = get_prompt("ppt", template=template)
            
            # 生成首页HTML
            title = outline.get("title", "总标题")
            speaker = outline.get("speaker", "发言人")
            date = outline.get("date", datetime.now().strftime("%Y-%m-%d"))
            
            if template == "simple":
                # 简单模板不包含 speaker
                cover_page_html = Template(ppt_prompt['cover_page_html']).render(title=title, date=date)
            else:
                # 其他模板包含 title, date 和 speaker
                cover_page_html = Template(ppt_prompt['cover_page_html']).render(title=title, speaker=speaker, date=date)
            
            yield f"data: {json.dumps({'content': cover_page_html})}\n\n"
            
            full_html += cover_page_html

            # 生成内容页HTML
            system_prompt = ppt_prompt['system']
            
            # 检查img_desc.json是否存在，如果不存在则等待
            img_desc_file_path = Path(session_dir) / "img_desc.json"
            image_desc = {}
        
            if img_desc_file_path.exists():
                logger.info(f"[PPT-GENERATE][SID:{sid}] Found img_desc.json, loading image descriptions")
                with open(img_desc_file_path, "r", encoding="utf-8") as f:
                    image_desc = json.load(f)
            else:
                logger.info(f"[PPT-GENERATE][SID:{sid}] img_desc.json not found, waiting for image description generation...")
                # 等待img_desc.json文件生成，首次最多等待120秒
                max_wait_time = 120
                wait_interval = 1
                waited_time = 0
                
                while not img_desc_file_path.exists() and waited_time < max_wait_time:
                    await asyncio.sleep(wait_interval)
                    waited_time += wait_interval
                    # 每30秒打印一次等待进度
                    if waited_time % 30 == 0:
                        logger.info(f"[PPT-GENERATE][SID:{sid}] Waiting for img_desc.json... ({waited_time}s/{max_wait_time}s)")
                
                if img_desc_file_path.exists():
                    logger.info(f"[PPT-GENERATE][SID:{sid}] img_desc.json found after waiting {waited_time}s, loading image descriptions")
                    with open(img_desc_file_path, "r", encoding="utf-8") as f:
                        image_desc = json.load(f)
                else:
                    logger.warning(f"[PPT-GENERATE][SID:{sid}] img_desc.json not found after waiting {max_wait_time}s, proceeding without image descriptions")

            input_file_path = Path(session_dir) / "input.txt"
            with open(input_file_path, "r", encoding="utf-8") as f:
                input_text = f.read()
            
            outline_pages = outline.get("pages", [])

            # 过滤掉可能的首页/封面页，避免重复生成首页
            outline_pages = filter_cover_pages(outline_pages, sid)

            # 如果使用beta模板，进行planning阶段
            if template == "beta":
                try:
                    logger.info(f"[PPT-GENERATE][SID:{sid}] Beta模板，开始planning阶段")
                    # 传入 create_openai_client 函数，适配不同环境
                    planning_prompts = await planning(session_dir, model, create_openai_client)
                    
                    # 将planning提示词与outline_pages合并
                    if planning_prompts:
                        logger.info(f"[PPT-GENERATE][SID:{sid}] Planning生成了{len(planning_prompts)}条提示词，开始合并到outline_pages")
                        for i in range(min(len(outline_pages), len(planning_prompts))):
                            if planning_prompts[i]:  # 只有非空提示词才合并
                                outline_pages[i] = f"{outline_pages[i]}\n\n## 布局规范\n{planning_prompts[i]}"
                        logger.info(f"[PPT-GENERATE][SID:{sid}] Planning提示词合并完成")
                    else:
                        # Planning 返回空列表，使用组合兜底提示词
                        logger.warning(f"[PPT-GENERATE][SID:{sid}] Planning返回空列表，使用兜底提示词")
                        system_prompt = get_fallback_prompt()
                        logger.info(f"[PPT-GENERATE][SID:{sid}] 兜底提示词长度: {len(system_prompt)}")
                except Exception as e:
                    # Planning 阶段异常，使用组合兜底提示词
                    logger.error(f"[PPT-GENERATE][SID:{sid}] Planning阶段出错，使用兜底提示词: {str(e)}", exc_info=True)
                    system_prompt = get_fallback_prompt()

            for i, page in enumerate(outline_pages):
                page = f"页码{i+1}\n{page}"
                logger.info(f"[PPT-GENERATE][SID:{sid}] Generating PPT page: {page}")

                # Beta模板：user_prompt 不传入 image_desc（image_desc 只在 image_match_prompt 中使用）
                # 其他模板：正常传入 image_desc
                if template == "beta":
                    user_prompt = Template(ppt_prompt['user']).render(
                        content=input_text, 
                        outline=page
                    )
                    # logger.info(f"[PPT-GENERATE][SID:{sid}] Beta模板：user_prompt 不传入 image_desc")
                else:
                    user_prompt = Template(ppt_prompt['user']).render(
                        content=input_text, 
                        image_desc=image_desc, 
                        outline=page
                    )
                
                if prompt:
                    user_prompt = f"{user_prompt}\n## 要求\n{prompt}"

                messages = [
                    {"role": "system", "content": system_prompt},
                    {"role": "user", "content": user_prompt}
                ]

                # 生成页面请求ID和开始时间
                page_request_id = f"ppt_page_{i+1}"
                llm_start_time = time.time()

                # 记录LLM请求（异步，不阻塞）
                logger.info(f"[PPT-GENERATE][LLM-LOG][SID:{sid}] Recording LLM request for page {i+1}: {page_request_id}")
                asyncio.create_task(log_llm_request(
                    model=model,
                    messages=messages,
                    session_id=session_id,
                    request_id=page_request_id,
                    temperature=0.3,
                    max_tokens=16384,
                    stream=True
                ))

                # 如果失败重新调用，不超过3次
                max_retries = 3
                page_response = ""
                for t in range(max_retries):
                    # 每次调用重新生成鉴权，以免过期
                    client = create_openai_client(model)
                    # 记录生成结束原因
                    finish_reason = "finish_reason"
                    # 每页HTML
                    page_html = ""
                    try:
                        response = await client.chat.completions.create(
                            model=model,
                            messages=messages,
                            stream=True,
                            temperature=0.3,
                            # max_tokens=16384
                        )
                        async for chunk in response:
                            finish_reason = chunk.choices[0].finish_reason
                            content = chunk.choices[0].delta.content or ""
                            if content:
                                page_html += content
                                page_response += content
                                
                        # 记录LLM响应（异步，不阻塞）
                        llm_duration = (time.time() - llm_start_time) * 1000
                        logger.info(f"[PPT-GENERATE][LLM-LOG][SID:{sid}] Recording LLM response for page {i+1}: {page_request_id}, duration: {llm_duration:.2f}ms,finish_reason: {finish_reason}")
                        asyncio.create_task(log_llm_response(
                            response=page_response,
                            duration_ms=llm_duration,
                            session_id=session_id,
                            request_id=page_request_id,
                            finish_reason=finish_reason,
                            is_stream=True
                        ))
                        logger.info(f"[PPT-GENERATE][SID:{sid}] 生成的HTML: {page_html}")

            
                        # 检查page_html是否合法
                        is_valid, errors = validate_html_content(page_html)
                        if is_valid:
                            logger.info(f"[PPT-GENERATE][SID:{sid}] 生成的HTML合法，开始处理图标/图片/图表")
                            # 图标检索，图片匹配，图表生成
                            page_html = await search_gen(
                                page_html=page_html,
                                session_dir=session_dir,
                                img_desc=image_desc,
                                model=model
                            )
                            # 处理当前页面HTML中的图片路径
                            processed_page_html, original_image_paths = process_image_paths_in_html(page_html, sid)
                            # 从image_desc中删除原始图片路径，以免重复使用图片
                            for img_path in original_image_paths:
                                image_desc.pop(img_path, None)
                            logger.info(f"[PPT-GENERATE][SID:{sid}] 已使用 {len(original_image_paths)} 张图片，剩余 {len(image_desc)} 张图片")
                            # 每页输出一次处理后的html代码
                            yield f"data: {json.dumps({'content': processed_page_html})}\n\n"
                            # 注意：将原始HTML添加到full_html中，而不是处理后的HTML，方便后续下载时图片引用
                            # full_html += page_html
                            full_html += processed_page_html
                            break
                        else:
                            logger.warning(f"[PPT-GENERATE][SID:{sid}] 生成的HTML不合法: {errors}")
                            # 重新生成该页HTML
                            continue
                    except Exception as e:
                        logger.error(f"[PPT-GENERATE][SID:{sid}] 大模型调用出错, tried {t+1} time(s): {str(e)}",exc_info=True)

                        # 如果是最后一次尝试，记录错误响应
                        if t == max_retries - 1:  # 最后一次尝试
                            llm_duration = (time.time() - llm_start_time) * 1000
                            logger.info(f"[PPT-GENERATE][LLM-LOG][SID:{sid}] Recording LLM error response for page {i+1}: {page_request_id}, duration: {llm_duration:.2f}ms,finish_reason: {finish_reason}")
                            asyncio.create_task(log_llm_response(
                                response=f"ERROR: {str(e)}",
                                duration_ms=llm_duration,
                                session_id=session_id,
                                request_id=page_request_id,
                                finish_reason=finish_reason,
                                is_stream=True
                            ))

                        time.sleep(1)
                        continue
                # 不退出，直接继续生成结束页
                # else:
                #     raise HTTPException(status_code=500, detail=f"生成PPT页码{i+1}失败")
            
            # 生成结束页HTML
            # 检测是否需要加载 charts.js（仅 beta 模板需要）
            charts_js_path = None
            if template == "beta":
                # 先检查 flag 文件，判断是否有图表需要生成
                charts_flag_file = Path(session_dir) / ".charts_required"
                if charts_flag_file.exists():
                    # 有图表，检测 charts.js 是否已生成
                    charts_js_file = Path(session_dir) / "charts.js"
                    if charts_js_file.exists():
                        base_service_path = os.getenv('NEXT_PUBLIC_API_URL', '/agentV2/general-agent/vibe-coding/backend') + "/api/files"
                        charts_js_path = f"{base_service_path}/{sid}/charts.js"
                        logger.info(f"[PPT-GENERATE][SID:{sid}] 检测到 charts.js，将在封底页加载")
                    else:
                        logger.warning(f"[PPT-GENERATE][SID:{sid}] 图表标记存在但 charts.js 未生成，跳过图表脚本加载")
                else:
                    logger.info(f"[PPT-GENERATE][SID:{sid}] 无图表内容，跳过图表脚本加载")
            
            end_page_html = Template(ppt_prompt['end_page_html']).render(charts_js_path=charts_js_path)
            yield f"data: {json.dumps({'content': end_page_html})}\n\n"
            full_html += end_page_html

            # 保存PPT的HTML
            ppt_html_file_path = Path(session_dir) / "result.html"
            with open(ppt_html_file_path, "w", encoding="utf-8") as f:
                f.write(full_html)

            # 发送完成信号
            logger.info(f"[PPT-GENERATE][SID:{sid}] PPT HTML stream completed, total length: {len(full_html)}")
            yield f"data: {json.dumps({'done': True})}\n\n"

        except Exception as e:
            logger.error(f"[PPT-GENERATE][SID:{sid}] PPT生成出错: {str(e)}",exc_info=True)
            yield f"data: {json.dumps({'ok': False, 'error': True, 'message': str(e)})}\n\n"

    return StreamingResponse(
        generate_stream(),
        media_type="text/event-stream",
        headers={
            "Cache-Control": "no-cache",
            "Connection": "keep-alive",
            "Access-Control-Allow-Origin": "*",
        }
    )


@router.post("/download")
async def download_ppt(session_dir: str = Form(...),
                        template: str = Form(...)):
    """
    下载PPT
    Args:
        session_dir: 会话目录
        template: PPT模板名称（cmit/simple/tech）
    Returns:
        FileResponse: 文件响应
    """
    # 从session_dir中提取session_id简记为sid，用于跟踪完整的数据链路，避免与大模型的log冲突
    sid = session_dir.split("/")[-1]
    logger.info(f"[PPT-DOWNLOAD][SID:{sid}] 开始下载PPT...")

    try:
        ppt_html_file_path = Path(session_dir) / "result.html"
        if not ppt_html_file_path.exists():
            raise HTTPException(status_code=400, detail="result.html文件不存在")
        # 读取HTML内容
        with open(ppt_html_file_path, "r", encoding="utf-8") as f:
            html_content = f.read()
        
        # 将HTML中的图片URL替换为文件名
        html_content = replace_image_urls_with_filenames(html_content)
        # 将HTML中的CSS文件名替换为模板对应的名称{template}_style.css
        if template != "cmit":
            html_content = replace_css_paths(html_content, template)
        # 保存处理后的HTML到result.html文件（覆盖原有内容）
        with open(ppt_html_file_path, "w", encoding="utf-8") as f:
            f.write(html_content)
        # 提取图片路径
        images = extract_image_references(html_content)
        images = [Path(session_dir) / "images" / img for img in images]
        logger.info(f"[PPT-DOWNLOAD][SID:{sid}] 发现 {len(images)} 张图片")
        # 调用html2pptx函数，html2pptx是同步函数，在异步环境中需要在线程池中运行
        result = await asyncio.get_event_loop().run_in_executor(
            None, html2pptx, ppt_html_file_path, images, Path(session_dir) / "result.pptx"
        )
        if result is None:
            raise HTTPException(status_code=500, detail="PPT转换失败")
        return FileResponse(Path(session_dir) / "result.pptx")
    except Exception as e:
        logger.error(f"[PPT-DOWNLOAD][SID:{sid}]下载PPT失败: {str(e)}",exc_info=True)
        raise HTTPException(status_code=500, detail=f"下载PPT失败: {str(e)}")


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
        output_base_dir = Path("/app/output")
        if not str(session_path).startswith(str(output_base_dir)):
            raise HTTPException(status_code=400, detail="无效的session目录路径")
        
        if session_path.exists() and session_path.is_dir():
            shutil.rmtree(session_path)
            logger.info(f"[SESSION-CLEANUP] Successfully deleted session: {session_dir}")
            return {"message": "会话文件夹已成功删除", "session_dir": session_dir}
        else:
            return {"message": "会话文件夹不存在或已被删除", "session_dir": session_dir}
            
    except Exception as e:
        logger.error(f"[SESSION-CLEANUP] Failed to delete session {session_dir}: {str(e)}",exc_info=True)
        raise HTTPException(status_code=500, detail=f"删除会话文件夹失败: {str(e)}")

@router.post("/modify_outline")
async def modify_outline(session_dir: str = Form(...), outline: str = Form(...)):
    """
    修改PPT大纲
    Args:
        session_dir: 会话目录
        outline: 大纲（JSON字符串）
    Returns:
        dict: 修改结果
    """
    # 从session_dir中提取session_id
    sid = session_dir.split("/")[-1]
    try:
        outline_file_path = Path(session_dir) / "outline.json"
        if not outline_file_path.exists():
            raise HTTPException(status_code=400, detail="outline.json文件不存在")


        # 先校验 outline 是否是合法 JSON
        try:
            outline_data = json.loads(outline)
        except json.JSONDecodeError as e:
            raise HTTPException(status_code=400, detail=f"无效的JSON格式: {str(e)}")

        # 覆盖写入
        with open(outline_file_path, "w", encoding="utf-8") as f:
            json.dump(outline_data, f, ensure_ascii=False, indent=2)

    except HTTPException as e:
        # 重新抛出业务异常
        raise
    except Exception as e:
        logger.error(f"[PPT-MODIFY][SID:{sid}] 修改PPT大纲失败: {str(e)}",exc_info=True)
        raise HTTPException(status_code=500, detail=f"修改PPT大纲失败: {str(e)}")

    logger.info(f"[PPT-MODIFY][SID:{sid}],修改outline成功! session_dir={session_dir}")
    return {"status": "success", "message": "outline修改成功", "outline": outline_data}


@router.post("/modify_html")
async def modify_html(session_dir: str = Form(...), html: str = Form(...)):
    """
    修改PPT的HTML内容
    Args:
        session_dir: 会话目录
        html: 修改后的完整HTML内容
    Returns:
        dict: 修改结果
    """
    # 从session_dir中提取session_id
    sid = session_dir.split("/")[-1]
    try:
        # 验证session_dir是否存在
        session_path = Path(session_dir)
        if not session_path.exists():
            raise HTTPException(status_code=400, detail="会话目录不存在")
        
        # 将HTML中的图片URL替换回文件名
        # html = replace_image_urls_with_filenames(html)
        # 保存HTML到result.html文件（覆盖原有内容）
        html_file_path = session_path / "result.html"
        with open(html_file_path, "w", encoding="utf-8") as f:
            f.write(html)

        logger.info(f"[PPT-MODIFY-HTML][SID:{sid}] 修改HTML成功! session_dir={session_dir}, html_length={len(html)}")
        return {
            "status": "success", 
            "message": "HTML修改成功",
            "file_path": str(html_file_path),
            "html_length": len(html)
        }

    except HTTPException as e:
        # 重新抛出业务异常
        raise
    except Exception as e:
        logger.error(f"[PPT-MODIFY-HTML][SID:{sid}] 修改PPT HTML失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"修改PPT HTML失败: {str(e)}")


@router.post("/get_outline")
async def get_outline(session_dir: str = Form(...)):
    """
    获取PPT大纲
    Args:
        session_dir: 会话目录
    Returns:
        dict: 包含大纲内容的响应
    """
    # 从session_dir中提取session_id
    sid = session_dir.split("/")[-1]
    try:
        outline_file_path = Path(session_dir) / "outline.json"
        if not outline_file_path.exists():
            raise HTTPException(status_code=400, detail="outline.json文件不存在")

        # 读取大纲文件
        with open(outline_file_path, "r", encoding="utf-8") as f:
            outline_content = json.load(f)

        logger.info(f"[PPT-GET-OUTLINE][SID:{sid}] 获取大纲成功! session_dir={session_dir}")
        return {"outline": outline_content}
        
    except HTTPException as e:
        # 重新抛出业务异常
        raise
    except Exception as e:
        logger.error(f"[PPT-GET-OUTLINE][SID:{sid}] 获取PPT大纲失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"获取PPT大纲失败: {str(e)}")


# ==================== 图片和图表编辑接口 ====================

@router.post("/upload_image")
async def upload_image(
    session_dir: str = Form(...),
    image_filename: str = Form(...),
    file: UploadFile = File(...)
):
    """
    上传替换图片
    Args:
        session_dir: 会话目录
        image_filename: 原图片文件名（用于记录）
        file: 新上传的图片文件
    Returns:
        dict: 包含新图片路径的响应
    """
    sid = session_dir.split("/")[-1]
    logger.info(f"[PPT-UPLOAD-IMAGE][SID:{sid}] 开始上传替换图片: {image_filename}")
    
    try:
        # 验证session_dir存在
        session_path = Path(session_dir)
        if not session_path.exists():
            raise HTTPException(status_code=400, detail="会话目录不存在")
        
        # 验证图片目录
        images_dir = session_path / "images"
        images_dir.mkdir(exist_ok=True)
        
        # 验证文件类型
        allowed_extensions = ['.jpg', '.jpeg', '.png']
        file_extension = Path(file.filename).suffix.lower() if file.filename else '.png'
        if file_extension not in allowed_extensions:
            raise HTTPException(
                status_code=400, 
                detail=f"不支持的图片格式: {file_extension}。支持: {', '.join(allowed_extensions)}"
            )
        
        # 生成新文件名
        new_filename = f"upload_{int(time.time())}_{uuid.uuid4().hex[:8]}{file_extension}"
        new_file_path = images_dir / new_filename
        
        # 保存上传的图片
        file_content = await file.read()
        with open(new_file_path, "wb") as f:
            f.write(file_content)
        
        logger.info(f"[PPT-UPLOAD-IMAGE][SID:{sid}] 图片保存成功: {new_filename}")
        
        # 构建完整URL供前端显示
        base_service_path = os.getenv('NEXT_PUBLIC_API_URL', '/agentV2/general-agent/vibe-coding/backend') + "/api/files"
        full_image_path = f"{base_service_path}/{sid}/images/{new_filename}"
        
        return {
            "status": "success",
            "message": "图片上传成功",
            "old_filename": image_filename,
            "new_filename": new_filename,
            "image_path": full_image_path
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[PPT-UPLOAD-IMAGE][SID:{sid}] 上传图片失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"上传图片失败: {str(e)}")


@router.post("/regenerate_image")
async def regenerate_image(
    session_dir: str = Form(...),
    prompt: str = Form(...),
    width: int = Form(default=1024),
    height: int = Form(default=768)
):
    """
    使用AI重新生成图片
    Args:
        session_dir: 会话目录
        prompt: 图片生成提示词
        width: 图片宽度
        height: 图片高度
    Returns:
        dict: 包含新图片路径的响应
    """
    sid = session_dir.split("/")[-1]
    logger.info(f"[PPT-REGENERATE-IMAGE][SID:{sid}] 开始AI重新生成图片, prompt={prompt[:50]}...")
    
    try:
        # 验证session_dir存在
        session_path = Path(session_dir)
        if not session_path.exists():
            raise HTTPException(status_code=400, detail="会话目录不存在")
        
        # 确保图片目录存在
        images_dir = session_path / "images"
        images_dir.mkdir(exist_ok=True)
        
        # 生成新文件名
        new_filename = f"regen_{int(time.time())}_{uuid.uuid4().hex[:8]}.png"
        
        data = {
            "input": prompt,
            "width": str(width),
            "height": str(height)
        }
        
        generated_filename = generate_image(data, str(images_dir), new_filename)
        
        logger.info(f"[PPT-REGENERATE-IMAGE][SID:{sid}] AI生成图片成功: {generated_filename}")
        
        # 构建完整URL供前端显示
        base_service_path = os.getenv('NEXT_PUBLIC_API_URL', '/agentV2/general-agent/vibe-coding/backend') + "/api/files"
        full_image_path = f"{base_service_path}/{sid}/images/{generated_filename}"
        
        return {
            "status": "success",
            "message": "图片生成成功",
            "filename": generated_filename,
            "image_path": full_image_path
        }
        
    except Exception as e:
        logger.error(f"[PPT-REGENERATE-IMAGE][SID:{sid}] 图片生成失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"图片生成失败: {str(e)}")


@router.post("/get_chart_code")
async def get_chart_code(
    session_dir: str = Form(...),
    chart_id: str = Form(...)
):
    """
    获取指定图表的代码
    Args:
        session_dir: 会话目录
        chart_id: 图表元素ID
    Returns:
        dict: 包含图表代码的响应
    """
    sid = session_dir.split("/")[-1]
    logger.info(f"[PPT-GET-CHART-CODE][SID:{sid}] 获取图表代码: {chart_id}")
    
    try:
        session_path = Path(session_dir)
        charts_js_path = session_path / "charts.js"
        
        if not charts_js_path.exists():
            return {
                "status": "success",
                "chart_id": chart_id,
                "chart_code": "",
                "found": False
            }
        
        with open(charts_js_path, "r", encoding="utf-8") as f:
            charts_content = f.read()
        
        # 使用正则提取指定chart_id的代码块
        # 匹配 const chartId = ... 到下一个 const ...Chart = 或文件末尾
        pattern = rf'(const\s+{re.escape(chart_id)}\s*=[\s\S]*?)(?=const\s+\w+\s*=\s*echarts\.init|$)'
        match = re.search(pattern, charts_content)
        
        if match:
            chart_code = match.group(1).strip()
            logger.info(f"[PPT-GET-CHART-CODE][SID:{sid}] 找到图表代码, 长度: {len(chart_code)}")
            return {
                "status": "success",
                "chart_id": chart_id,
                "chart_code": chart_code,
                "found": True
            }
        else:
            logger.info(f"[PPT-GET-CHART-CODE][SID:{sid}] 未找到图表代码: {chart_id}")
            return {
                "status": "success",
                "chart_id": chart_id,
                "chart_code": "",
                "found": False
            }
        
    except Exception as e:
        logger.error(f"[PPT-GET-CHART-CODE][SID:{sid}] 获取图表代码失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"获取图表代码失败: {str(e)}")


@router.post("/edit_chart")
async def edit_chart(
    session_dir: str = Form(...),
    chart_id: str = Form(...),
    current_chart_code: str = Form(...),
    chart_container_html: str = Form(...),
    edit_prompt: str = Form(...),
    model: str = Form(default="Qwen3-235B_sort1")
):
    """
    基于现有代码修改图表（参考UI助手局部编辑模式）
    Args:
        session_dir: 会话目录
        chart_id: 图表元素ID
        current_chart_code: 当前图表ECharts代码
        chart_container_html: 图表容器HTML
        edit_prompt: 用户的修改需求
        model: 使用的模型
    Returns:
        dict: 包含新图表代码的响应
    """
    sid = session_dir.split("/")[-1]
    logger.info(f"[PPT-EDIT-CHART][SID:{sid}] 开始编辑图表: {chart_id}, prompt={edit_prompt[:50]}...")
    
    try:
        # 验证session_dir存在
        session_path = Path(session_dir)
        if not session_path.exists():
            raise HTTPException(status_code=400, detail="会话目录不存在")
        
        # 构建AI提示词
        system_prompt = """你是图表代码修改专家。用户需要基于现有ECharts代码进行修改。

## 输出要求
1. 理解用户需求，基于当前代码进行最小化修改
2. 保持原有代码结构，只修改需要变更的部分
3. 只输出完整的新ECharts代码，不要任何解释或markdown标记
4. 确保代码格式正确，可以直接执行

## 配色参考（可选，以用户需求为准）
- 主蓝 #2F6FB0
- 浅蓝 #8AABC8
- 水雾蓝 #9BC4CB
- 春芽绿 #A3D977
- 强调色 #F5A623
- 差异化色 #9A7BB5
"""

        user_prompt = f"""## 图表ID
{chart_id}

## 当前图表容器HTML
```html
{chart_container_html}
```

## 当前图表代码
```javascript
{current_chart_code}
```

## 用户修改需求
{edit_prompt}

请直接输出修改后的完整ECharts代码，格式如下：
const {chart_id} = echarts.init(document.getElementById("{chart_id}"));
{chart_id}.setOption({{ ... }});
window.addEventListener("resize", () => {{ {chart_id}.resize(); }});
"""

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]
        
        # 生成请求ID和会话ID用于log追踪
        session_id = f"ppt_edit_chart_{sid}"
        request_id = f"edit_chart_{sid}_{chart_id}"
        llm_start_time = time.time()
        
        # 记录LLM请求（异步，不阻塞）
        logger.info(f"[PPT-EDIT-CHART][LLM-LOG][SID:{sid}] Recording LLM request: {request_id}")
        asyncio.create_task(log_llm_request(
            model=model,
            messages=messages,
            session_id=session_id,
            request_id=request_id,
            temperature=0.3,
            max_tokens=16384,
            stream=False
        ))
        
        # 调用大模型，最多重试3次
        max_retries = 3
        new_chart_code = ""
        finish_reason = "finish_reason"
        
        for attempt in range(max_retries):
            try:
                # 如果是重试，记录日志
                if attempt > 0:
                    logger.warning(f"[PPT-EDIT-CHART][SID:{sid}] 重试图表编辑 (attempt {attempt + 1}/{max_retries})")
                    await asyncio.sleep(1)  # 短暂延迟
                
                # 每次调用重新生成鉴权，以免过期
                client = create_openai_client(model)
                response = await client.chat.completions.create(
                    model=model,
                    messages=messages,
                    temperature=0.3,
                    stream=False
                )
                
                # 记录完成原因
                finish_reason = response.choices[0].finish_reason or finish_reason
                new_chart_code = response.choices[0].message.content.strip()
                
                # 清理可能的markdown代码块标记
                if new_chart_code.startswith("```"):
                    lines = new_chart_code.split("\n")
                    # 移除第一行的 ```javascript 或 ```
                    if lines[0].startswith("```"):
                        lines = lines[1:]
                    # 移除最后一行的 ```
                    if lines and lines[-1].strip() == "```":
                        lines = lines[:-1]
                    new_chart_code = "\n".join(lines)
                
                if not new_chart_code:
                    if attempt < max_retries - 1:
                        logger.warning(f"[PPT-EDIT-CHART][SID:{sid}] 图表代码为空，重试第 {attempt + 2} 次")
                        continue
                    else:
                        raise HTTPException(status_code=500, detail="图表代码生成失败(3次尝试均失败)")
                
                # 记录LLM响应（异步，不阻塞）
                llm_duration = (time.time() - llm_start_time) * 1000
                logger.info(f"[PPT-EDIT-CHART][LLM-LOG][SID:{sid}] Recording LLM response: {request_id}, duration: {llm_duration:.2f}ms, finish_reason: {finish_reason}")
                asyncio.create_task(log_llm_response(
                    response=new_chart_code,
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason=finish_reason,
                    is_stream=False
                ))
                
                # 成功生成，跳出重试循环
                break
                
            except Exception as e:
                logger.error(f"[PPT-EDIT-CHART][SID:{sid}] 大模型调用出错 (attempt {attempt + 1}/{max_retries}): {str(e)}", exc_info=True)
                
                # 如果是最后一次尝试，记录错误响应并抛出异常
                if attempt == max_retries - 1:
                    llm_duration = (time.time() - llm_start_time) * 1000
                    logger.info(f"[PPT-EDIT-CHART][LLM-LOG][SID:{sid}] Recording LLM error response: {request_id}, duration: {llm_duration:.2f}ms")
                    asyncio.create_task(log_llm_response(
                        response=f"ERROR: {str(e)}",
                        duration_ms=llm_duration,
                        session_id=session_id,
                        request_id=request_id,
                        finish_reason="error",
                        is_stream=False
                    ))
                    raise HTTPException(status_code=500, detail=f"图表代码生成失败: {str(e)}")
                
                continue
        
        if not new_chart_code:
            raise HTTPException(status_code=500, detail="图表代码生成失败")
        
        # 更新charts.js文件
        charts_js_path = session_path / "charts.js"
        
        # 读取现有的charts.js内容
        existing_content = ""
        if charts_js_path.exists():
            with open(charts_js_path, "r", encoding="utf-8") as f:
                existing_content = f.read()
        
        # 查找并替换对应chart_id的代码块
        pattern = rf'(const\s+{re.escape(chart_id)}\s*=[\s\S]*?)(?=const\s+\w+\s*=\s*echarts\.init|$)'
        
        if re.search(pattern, existing_content):
            # 替换已有的图表代码
            new_content = re.sub(pattern, new_chart_code + "\n\n", existing_content)
        else:
            # 追加新的图表代码
            new_content = existing_content + "\n\n" + new_chart_code
        
        with open(charts_js_path, "w", encoding="utf-8") as f:
            f.write(new_content)
        
        logger.info(f"[PPT-EDIT-CHART][SID:{sid}] 图表代码编辑成功并保存")
        
        return {
            "status": "success",
            "message": "图表修改成功",
            "chart_id": chart_id,
            "chart_code": new_chart_code
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[PPT-EDIT-CHART][SID:{sid}] 图表编辑失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"图表编辑失败: {str(e)}")


@router.post("/get_charts_js")
async def get_charts_js(session_dir: str = Form(...)):
    """
    获取完整的charts.js内容（用于编辑模式备份）
    Args:
        session_dir: 会话目录
    Returns:
        dict: 包含charts.js内容的响应
    """
    sid = session_dir.split("/")[-1]
    logger.info(f"[PPT-GET-CHARTS-JS][SID:{sid}] 获取charts.js内容")
    
    try:
        session_path = Path(session_dir)
        charts_js_path = session_path / "charts.js"
        
        if not charts_js_path.exists():
            return {
                "status": "success",
                "content": "",
                "exists": False
            }
        
        with open(charts_js_path, "r", encoding="utf-8") as f:
            content = f.read()
        
        logger.info(f"[PPT-GET-CHARTS-JS][SID:{sid}] 获取成功, 长度: {len(content)}")
        return {
            "status": "success",
            "content": content,
            "exists": True
        }
        
    except Exception as e:
        logger.error(f"[PPT-GET-CHARTS-JS][SID:{sid}] 获取charts.js失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"获取charts.js失败: {str(e)}")


@router.post("/restore_charts_js")
async def restore_charts_js(
    session_dir: str = Form(...),
    content: str = Form(...)
):
    """
    恢复charts.js内容（用于取消编辑时恢复）
    Args:
        session_dir: 会话目录
        content: 要恢复的charts.js内容
    Returns:
        dict: 恢复结果
    """
    sid = session_dir.split("/")[-1]
    logger.info(f"[PPT-RESTORE-CHARTS-JS][SID:{sid}] 恢复charts.js内容")
    
    try:
        session_path = Path(session_dir)
        if not session_path.exists():
            raise HTTPException(status_code=400, detail="会话目录不存在")
        
        charts_js_path = session_path / "charts.js"
        
        # 如果content为空且文件存在，删除文件
        if not content:
            if charts_js_path.exists():
                charts_js_path.unlink()
                logger.info(f"[PPT-RESTORE-CHARTS-JS][SID:{sid}] charts.js已删除（恢复为空）")
            return {
                "status": "success",
                "message": "charts.js已恢复（删除）"
            }
        
        # 写入备份的内容
        with open(charts_js_path, "w", encoding="utf-8") as f:
            f.write(content)
        
        logger.info(f"[PPT-RESTORE-CHARTS-JS][SID:{sid}] charts.js恢复成功, 长度: {len(content)}")
        return {
            "status": "success",
            "message": "charts.js恢复成功"
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[PPT-RESTORE-CHARTS-JS][SID:{sid}] 恢复charts.js失败: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"恢复charts.js失败: {str(e)}")