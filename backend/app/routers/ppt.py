"""
PPT生成路由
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
import asyncio

from fastapi import APIRouter, HTTPException, File, UploadFile, Form
from fastapi.responses import StreamingResponse, FileResponse

from .juzhi_llm_api import create_openai_client
from .PPT.file_utils import extract_text_and_images
from .PPT.prompt_utils import get_prompt
from .PPT.juzhi_html2pptx import html2pptx
from .PPT.html_validator import validate_html_content

from app.database import get_database
from app.services.stats_service import StatsService
from app.utils.logger import log_llm_request, log_llm_response

router = APIRouter()
logger = logging.getLogger(__name__)

supported_extensions = ['.pdf', '.docx', '.txt']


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
        
        # 创建UUID子文件夹
        session_id = str(uuid.uuid4())
        session_dir = output_base_dir / session_id
        session_dir.mkdir(exist_ok=True)

        logger.info(f"[PPT-UPLOAD] created: session_id='{session_id}'")
        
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
        logger.error(f"[PPT-UPLOAD] [SID:{session_id}] 文件上传处理失败: {str(e)}",exc_info=True)
        raise HTTPException(status_code=500, detail=f"文件处理失败: {str(e)}")


# @router.post("/generate_outline")
# async def generate_outline(session_dir: str = Form(...),
#                            model: str = Form(...),
#                            prompt: Optional[str] = Form(default="")):
#     """
#     根据提示词生成PPT大纲
#     Args:
#         session_dir: 会话目录
#         model: 模型名称
#         prompt: 用户提示词
        
#     Returns:
#         StreamingResponse: 流式响应
#     """
#     # 从session_dir中提取session_id简记为sid，用于跟踪完整的数据链路，避免与大模型的log冲突
#     sid = session_dir.split("/")[-1]
#     try:
#         logger.info(f"[PPT-OUTLINE] [SID:{sid}] Generating outline... session_dir={session_dir}, model={model}, prompt={prompt}")
        
#         # 记录API调用统计
#         try:
#             db = get_database()
#             logger.info(f"[STATS] Database instance: {db is not None}")
            
#             if db is not None:
#                 stats_service = StatsService(db)
#                 stats_result = await stats_service.record_ai_call("ppt")
#                 logger.info(f"[STATS] Record result: {stats_result} for mode: ppt")
                
#                 if not stats_result:
#                     logger.warning(f"[STATS] Failed to record stats for mode: ppt")
#             else:
#                 logger.error("[STATS] Database is None, cannot record stats",exc_info=True)
#         except Exception as stats_error:
#             logger.error(f"[STATS] Exception while recording stats: {str(stats_error)}", exc_info=True)
        
#         # 生成大纲  
#         outline_prompt = get_prompt("outline")

#         input_file_path = Path(session_dir) / "input.txt"
#         if not input_file_path.exists():
#             raise HTTPException(status_code=400, detail="input.txt文件不存在")
        
#         system_prompt = Template(outline_prompt['system']).render(date=datetime.now().strftime("%Y-%m-%d"))
        
#         with open(input_file_path, "r", encoding="utf-8") as f:
#             input_text = f.read()
#         user_prompt = Template(outline_prompt['user']).render(content=input_text)
#         if prompt:
#             user_prompt = f"{user_prompt}\n## 要求\n{prompt}"

#         messages = [
#             {"role": "system", "content": system_prompt},
#             {"role": "user", "content": user_prompt}
#         ]

#         logger.info(f"[PPT-OUTLINE] [SID:{sid}]  Calling AI API for outline generation")

#         async def generate_stream():
#             complete_response = ""
#             outline = {}

#             # 生成请求ID和会话ID用于log追踪
#             session_id = f"ppt_outline_{session_dir.split('/')[-1]}"
#             request_id = f"ppt_outline_{session_dir.split('/')[-1]}"
#             llm_start_time = time.time()

#             try:
#                 # 记录LLM请求（异步，不阻塞）
#                 logger.info(f"[PPT-OUTLINE][LLM-LOG][SID:{sid}]  Recording LLM request: {request_id}")
#                 asyncio.create_task(log_llm_request(
#                     model=model,
#                     messages=messages,
#                     session_id=session_id,
#                     request_id=request_id,
#                     temperature=0.3,
#                     max_tokens=16384,
#                     stream=True
#                 ))

#                 # 记录生成中止原因
#                 finish_reason = "finish_reason"
#                 # 如果失败重新调用，不超过3次
#                 max_retries = 3
#                 for t in range(max_retries):
#                     try:
#                         client = create_openai_client(model)
#                         openai_stream = await client.chat.completions.create(
#                             model=model,
#                             messages=messages,
#                             stream=True,
#                             temperature=0.3,
#                             # max_tokens=16384,  # 设置为16K，充分利用DeepSeek V3的token限制
#                         )
                        
#                         logger.info(f"[PPT-OUTLINE][SID:{sid}]  Stream created, starting to yield data")
                        
#                         async for chunk in openai_stream:
#                             # 记录中止原因
#                             finish_reason = chunk.choices[0].finish_reason
#                             content = chunk.choices[0].delta.content or ""
#                             if content:
#                                 # 输出SSE格式的数据
#                                 sse_data = json.dumps({"content": content})
#                                 yield f"data: {sse_data}\n\n"
#                                 complete_response += content
                        
#                         # 解析json
#                         outline = json.loads(complete_response)

#                         # 发送完成信号
#                         logger.info(f"[PPT-OUTLINE][SID:{sid}] Stream completed, total length: {len(complete_response)}")

#                         # 记录LLM响应（异步，不阻塞）
#                         llm_duration = (time.time() - llm_start_time) * 1000  # 转换为毫秒
#                         logger.info(f"[PPT-OUTLINE][LLM-LOG][SID:{sid}]  Recording LLM response: {request_id}, duration: {llm_duration:.2f}ms")
#                         asyncio.create_task(log_llm_response(
#                             response=complete_response,
#                             duration_ms=llm_duration,
#                             session_id=session_id,
#                             request_id=request_id,
#                             finish_reason=finish_reason,
#                             is_stream=True
#                         ))

#                         break
#                     except Exception as e:
#                         logger.error(f"[PPT-OUTLINE][SID:{sid}] 大模型调用出错，tried {t+1} time(s): {str(e)}",exc_info=True)
#                         time.sleep(1)
#                         continue
                
#                 if not outline:
#                     raise HTTPException(status_code=500, detail="大模型生成大纲失败")
                
#                 # 将生成的大纲存到会话目录
#                 outline_file_path = Path(session_dir) / "outline.json" 
#                 with open(outline_file_path, "w", encoding="utf-8") as f:
#                     json.dump(outline, f, ensure_ascii=False, indent=4)
                
#                 logger.info(f"[PPT-OUTLINE][SID:{sid}] Outline saved to '{outline_file_path}'")

#                 yield f"data: {json.dumps({'done': True})}\n\n"

#             except Exception as e:
#                 # 记录错误响应（异步，不阻塞）
#                 llm_duration = (time.time() - llm_start_time) * 1000
#                 logger.info(f"[PPT-OUTLINE][LLM-LOG][SID:{sid}]  Recording LLM error response: {request_id}, duration: {llm_duration:.2f}ms")
#                 asyncio.create_task(log_llm_response(
#                     response=f"ERROR: {str(e)}",
#                     duration_ms=llm_duration,
#                     session_id=session_id,
#                     request_id=request_id,
#                     finish_reason=finish_reason,
#                     is_stream=True
#                 ))

#                 logger.error(f"[PPT-OUTLINE][SID:{sid}] 大模型大纲生成出错: {str(e)}",exc_info=True)
#                 yield f"data: {json.dumps({'ok': False, 'error': True, 'message': str(e)})}\n\n"

#         return StreamingResponse(
#             generate_stream(),
#             media_type="text/event-stream",
#             headers={
#                 "Cache-Control": "no-cache",
#                 "Connection": "keep-alive",
#                 "Access-Control-Allow-Origin": "*",
#             }
#         )
          
#     except Exception as e:
#         logger.error(f"[PPT-OUTLINE][SID:{sid}] 生成PPT大纲失败: {str(e)}",exc_info=True)
#         raise HTTPException(status_code=500, detail=f"生成PPT大纲失败: {str(e)}")

# 添加日志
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
        logger.info(f"[PPT-OUTLINE][SID:{sid}] Generating outline... session_dir={session_dir}, model={model}, prompt={prompt}")
        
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
            logger.error(f"[PPT-OUTLINE][SID:{sid}] input.txt文件不存在: {input_file_path}")
            raise HTTPException(status_code=400, detail="input.txt文件不存在")
        
        system_prompt = Template(outline_prompt['system']).render(date=datetime.now().strftime("%Y-%m-%d"))
        
        try:
            with open(input_file_path, "r", encoding="utf-8") as f:
                input_text = f.read()
        except Exception as e:
            logger.error(f"[PPT-OUTLINE][SID:{sid}] 读取input.txt失败: {str(e)}", exc_info=True)
            raise HTTPException(status_code=500, detail="读取输入文件失败")
            
        user_prompt = Template(outline_prompt['user']).render(content=input_text)
        if prompt:
            user_prompt = f"{user_prompt}\n## 要求\n{prompt}"

        messages = [
            {"role": "system", "content": system_prompt},
            {"role": "user", "content": user_prompt}
        ]

        logger.info(f"[PPT-OUTLINE][SID:{sid}] Calling AI API for outline generation")

        async def generate_stream():
            complete_response = ""
            outline = {}

            # 生成请求ID和会话ID用于log追踪
            session_id = f"ppt_outline_{session_dir.split('/')[-1]}"
            request_id = f"ppt_outline_{session_dir.split('/')[-1]}"
            llm_start_time = time.time()

            try:
                # 记录LLM请求（异步，不阻塞）
                logger.info(f"[PPT-OUTLINE][LLM-LOG][SID:{sid}] Recording LLM request: {request_id}")
                asyncio.create_task(log_llm_request(
                    model=model,
                    messages=messages,
                    session_id=session_id,
                    request_id=request_id,
                    temperature=0.3,
                    max_tokens=16384,
                    stream=True
                ))

                # 重试机制，不超过3次
                max_retries = 3
                last_error = None
                finish_reason = "unknown"
                
                for attempt in range(max_retries):
                    try:
                        logger.info(f"[PPT-OUTLINE][SID:{sid}] 第{attempt + 1}次尝试调用LLM")
                        
                        client = create_openai_client(model)
                        openai_stream = await client.chat.completions.create(
                            model=model,
                            messages=messages,
                            stream=True,
                            temperature=0.3,
                        )
                        
                        logger.info(f"[PPT-OUTLINE][SID:{sid}] Stream created, starting to yield data")
                        
                        # 重置响应内容（重试时清空之前的内容）
                        complete_response = ""
                        chunk_count = 0
                        
                        async for chunk in openai_stream:
                            chunk_count += 1
                            if chunk.choices and len(chunk.choices) > 0:
                                choice = chunk.choices[0]
                                # 记录中止原因
                                finish_reason = choice.finish_reason or finish_reason
                                content = choice.delta.content or ""
                                
                                if content:
                                    # 输出SSE格式的数据
                                    sse_data = json.dumps({"content": content}, ensure_ascii=False)
                                    yield f"data: {sse_data}\n\n"
                                    complete_response += content
                        
                        logger.info(f"[PPT-OUTLINE][SID:{sid}] Stream completed, processed {chunk_count} chunks, 原始内容长度: {len(complete_response)}")
                        
                        # 验证响应内容
                        if not complete_response.strip():
                            raise ValueError("LLM返回空响应")

                        def extract_json_from_markdown(text: str) -> str:
                            """从Markdown代码块中提取JSON内容"""
                            import re
                            
                            # 移除开头和结尾的空白字符
                            text = text.strip()
                            
                            # 匹配 ```json ... ``` 或 ``` ... ``` 格式
                            json_pattern = r'```(?:json)?\s*(.*?)\s*```'
                            match = re.search(json_pattern, text, re.DOTALL)
                            
                            if match:
                                # 提取代码块内容
                                extracted = match.group(1).strip()
                                logger.info(f"[PPT-OUTLINE][SID:{sid}] 从Markdown代码块中提取JSON，长度: {len(extracted)}")
                                return extracted
                            else:
                                # 没有找到代码块，直接返回原文本
                                logger.info(f"[PPT-OUTLINE][SID:{sid}] 未发现Markdown代码块，使用原始内容")
                                return text
                        
                        # 清理响应内容
                        cleaned_response = extract_json_from_markdown(complete_response)
                        logger.info(f"[PPT-OUTLINE][SID:{sid}] 清理后内容长度: {len(cleaned_response)}")
                        # 解析json
                        try:
                            outline = json.loads(cleaned_response)
                            logger.info(f"[PPT-OUTLINE][SID:{sid}] JSON解析成功")
                        except json.JSONDecodeError as json_error:
                            logger.error(f"[PPT-OUTLINE][SID:{sid}] JSON解析失败: {str(json_error)}")
                            logger.error(f"[PPT-OUTLINE][SID:{sid}] 原始响应内容前500字符: {complete_response[:500]}...")
                            logger.error(f"[PPT-OUTLINE][SID:{sid}] 清理后内容前500字符: {cleaned_response[:500]}...")

                        # 尝试修复常见的JSON格式问题
                        try:
                            # 移除可能的前后缀
                            fixed_response = cleaned_response
                            
                            # 移除可能的前导文本（如"Here is the JSON:"等）
                            if '{' in fixed_response:
                                start_idx = fixed_response.find('{')
                                fixed_response = fixed_response[start_idx:]
                            
                            # 移除可能的后缀文本
                            if '}' in fixed_response:
                                end_idx = fixed_response.rfind('}') + 1
                                fixed_response = fixed_response[:end_idx]
                            
                            outline = json.loads(fixed_response)
                            logger.info(f"[PPT-OUTLINE][SID:{sid}] JSON修复成功")
                        except Exception as fix_error:
                            logger.error(f"[PPT-OUTLINE][SID:{sid}] JSON修复也失败: {str(fix_error)}")
                            raise ValueError(f"LLM返回内容不是有效JSON: {str(json_error)}")
                    
                        # 成功，跳出重试循环
                        break
                        
                    except Exception as e:
                        last_error = e
                        logger.error(f"[PPT-OUTLINE][SID:{sid}] 大模型调用出错，tried {attempt + 1} time(s): {str(e)}", exc_info=True)
                        
                        if attempt < max_retries - 1:
                            sleep_time = (attempt + 1)  # 简单的线性退避
                            logger.info(f"[PPT-OUTLINE][SID:{sid}] {sleep_time}秒后重试...")
                            await asyncio.sleep(sleep_time)
                        else:
                            logger.error(f"[PPT-OUTLINE][SID:{sid}] 所有重试失败，最后错误: {str(last_error)}")
                
                # 检查是否生成成功
                if not outline:
                    error_msg = f"经过{max_retries}次重试后大模型生成大纲失败"
                    if last_error:
                        error_msg += f"，最后错误: {str(last_error)}"
                    logger.error(f"[PPT-OUTLINE][SID:{sid}] {error_msg}")
                    raise HTTPException(status_code=500, detail="大模型生成大纲失败")
                
                # 将生成的大纲存到会话目录
                try:
                    outline_file_path = Path(session_dir) / "outline.json" 
                    with open(outline_file_path, "w", encoding="utf-8") as f:
                        json.dump(outline, f, ensure_ascii=False, indent=4)
                    
                    logger.info(f"[PPT-OUTLINE][SID:{sid}] Outline saved to '{outline_file_path}'")
                except Exception as save_error:
                    logger.error(f"[PPT-OUTLINE][SID:{sid}] 保存大纲文件失败: {str(save_error)}", exc_info=True)
                    raise HTTPException(status_code=500, detail="保存大纲文件失败")

                # 记录LLM响应（异步，不阻塞）
                llm_duration = (time.time() - llm_start_time) * 1000  # 转换为毫秒
                logger.info(f"[PPT-OUTLINE][LLM-LOG][SID:{sid}] Recording LLM response: {request_id}, duration: {llm_duration:.2f}ms")
                asyncio.create_task(log_llm_response(
                    response=complete_response,
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason=finish_reason,
                    is_stream=True
                ))

                # 发送完成信号
                yield f"data: {json.dumps({'done': True}, ensure_ascii=False)}\n\n"
                logger.info(f"[PPT-OUTLINE][SID:{sid}] 大纲生成流程完成")

            except HTTPException:
                # 重新抛出HTTP异常
                raise
            except Exception as e:
                # 记录错误LLM响应
                llm_duration = (time.time() - llm_start_time) * 1000
                logger.error(f"[PPT-OUTLINE][LLM-LOG][SID:{sid}] Recording LLM error response: {request_id}, duration: {llm_duration:.2f}ms")
                asyncio.create_task(log_llm_response(
                    response=f"ERROR: {str(e)}",
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason="error",
                    is_stream=True
                ))
                
                logger.error(f"[PPT-OUTLINE][SID:{sid}] 大模型大纲生成出错: {str(e)}", exc_info=True)
                raise HTTPException(status_code=500, detail="大模型生成大纲失败")

        return StreamingResponse(
            generate_stream(),
            media_type="text/plain",
            headers={"Cache-Control": "no-cache", "Connection": "keep-alive"}
        )

    except HTTPException:
        # 重新抛出HTTP异常
        raise
    except Exception as e:
        # 记录主函数级别的错误
        logger.error(f"[PPT-OUTLINE][SID:{sid}] 大纲生成主函数异常: {str(e)}", exc_info=True)
        raise HTTPException(status_code=500, detail=f"大纲生成失败: {str(e)}")



async def generate_img_desc(session_dir: str,
                            model: str = "Qwen25_VL_72B"):
    """
    生成图片提示词
    默认使用Qwen2.5 VL 72B模型
    args:
        session_dir: 会话目录
    return:
        dict: 图片提示词字典，键为图片路径，值为描述
    """
    # 从session_dir中提取session_id简记为sid，用于跟踪完整的数据链路，避免与大模型的log冲突
    sid = session_dir.split("/")[-1]
    img_dir = Path(session_dir) / "images"
    if not img_dir.exists():
        return {}
    
    img_desc = {}
     
    img_prompt = get_prompt("images")
    for img_file in img_dir.glob("*.png"):
        try:
            base64_image = base64.b64encode(img_file.read_bytes()).decode("utf-8")
            user_content = [
                    {"type": "image_url", "image_url": {"url":f"data:image/png;base64,{base64_image}"}},
                ]
            messages = [
                    {"role": "system", "content": img_prompt['system']},
                    {"role": "user", "content": user_content}
                ]
            
            client = create_openai_client(model)
            response = await client.chat.completions.create(
                model=model,
                messages=messages,
                stream=True,
                temperature=0.3,
                # max_tokens=16384
            )

            full_content = ""
            async for chunk in response:
                content = chunk.choices[0].delta.content or ""
                if content:
                    full_content += content

            # TODO image路径需要修改为前端服务路径
            img_desc[f"{img_dir}/{img_file.name}"] = full_content
        except Exception as e:
            logger.warning(f"[PPT-GENERATE][SID:{sid}] Failed to generate image description for {img_dir}/{img_file.name}: {str(e)}")
            continue
    return img_desc


@router.post("/generate_ppt")
async def generate_ppt(session_dir: str = Form(...),
                        model: str = Form(...),
                        prompt: Optional[str] = Form(default="")):
    """
    生成PPT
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
    
    logger.info(f"[PPT-GENERATE][SID:{sid}] Read outline success! session_dir={session_dir}, prompt={prompt}")

    # 构建图片提示词
    image_desc = {}
    # try:
    #     image_desc = await generate_img_desc(session_dir)
    # except Exception as e:
    #     logger.warning(f"[PPT-GENERATE] Failed to generate image descriptions at all: {str(e)}")
    # logger.info(f"[PPT-GENERATE] generate image descriptions success! session_dir={session_dir}")
            
    async def generate_stream():
        # 生成会话ID用于log追踪
        session_id = f"ppt_generate_{session_dir.split('/')[-1]}"

        try:
            logger.info(f"[PPT-GENERATE][SID:{sid}] Start Generating PPT... session_dir={session_dir}")

            # 按照大纲分页生成PPT的HTML
            full_html = ""
            ppt_prompt = get_prompt("ppt")
            
            # 生成首页HTML
            title = outline.get("title", "总标题")
            speaker = outline.get("speaker", "发言人")
            date = outline.get("date", datetime.now().strftime("%Y-%m-%d"))
            
            cover_page_html = Template(ppt_prompt['cover_page_html']).render(title=title, speaker=speaker, date=date)
            yield f"data: {json.dumps({'content': cover_page_html})}\n\n"
            
            full_html += cover_page_html

            # 生成内容页HTML
            system_prompt = ppt_prompt['system']

            input_file_path = Path(session_dir) / "input.txt"
            with open(input_file_path, "r", encoding="utf-8") as f:
                input_text = f.read()
            
            outline_pages = outline.get("pages", [])

            for i, page in enumerate(outline_pages):
                page = f"页码{i+1}\n{page}"
                logger.info(f"[PPT-GENERATE][SID:{sid}] Generating PPT page: {page}")

                user_prompt = Template(ppt_prompt['user']).render(content=input_text, image_desc=image_desc, outline=page)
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

                        # 检查page_html是否合法
                        is_valid, errors = validate_html_content(page_html)
                        if is_valid:
                            full_html += page_html
                            # 每页输出一次html代码
                            yield f"data: {json.dumps({'content': page_html})}\n\n"

                            # 记录LLM响应（异步，不阻塞）
                            llm_duration = (time.time() - llm_start_time) * 1000
                            logger.info(f"[PPT-GENERATE][LLM-LOG][SID:{sid}] Recording LLM response for page {i+1}: {page_request_id}, duration: {llm_duration:.2f}ms")
                            asyncio.create_task(log_llm_response(
                                response=page_response,
                                duration_ms=llm_duration,
                                session_id=session_id,
                                request_id=page_request_id,
                                finish_reason=finish_reason,
                                is_stream=True
                            ))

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
                            logger.info(f"[PPT-GENERATE][LLM-LOG][SID:{sid}] Recording LLM error response for page {i+1}: {page_request_id}, duration: {llm_duration:.2f}ms")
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
            end_page_html = ppt_prompt['end_page_html']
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
async def download_ppt(session_dir: str = Form(...)):
    """
    下载PPT
    Args:
        session_dir: 会话目录
    Returns:
        FileResponse: 文件响应
    """
    # 从session_dir中提取session_id简记为sid，用于跟踪完整的数据链路，避免与大模型的log冲突
    session_id = session_dir.split("/")[-1]

    try:
        ppt_html_file_path = Path(session_dir) / "result.html"
        if not ppt_html_file_path.exists():
            raise HTTPException(status_code=400, detail="result.html文件不存在")
        # 调用html2pptx函数
        with open(ppt_html_file_path, "r", encoding="utf-8") as f:
            html_content = f.read()
        # html2pptx是同步函数，在异步环境中需要在线程池中运行
        result = await asyncio.get_event_loop().run_in_executor(
            None, html2pptx, html_content, Path(session_dir) / "result.pptx"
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
    session_id = session_dir.split("/")[-1]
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
        logger.error(f"[PPT-MODIFY][SID:{sid}] 文件处理失败: {str(e)}",exc_info=True)
        raise
    except Exception as e:
        logger.error(f"[PPT-MODIFY][SID:{sid}] 修改PPT大纲失败: {str(e)}",exc_info=True)
        raise HTTPException(status_code=500, detail=f"修改PPT大纲失败: {str(e)}")

    logger.info(f"[PPT-MODIFY][SID:{sid}],修改outline成功! session_dir={session_dir}")
    return {"status": "success", "message": "outline修改成功", "outline": outline_data}