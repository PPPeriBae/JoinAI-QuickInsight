"""
AI生成路由 - 完全兼容原项目的POST和PUT方法
支持真实的AI API调用，连接外部大模型服务
"""
import json
import logging
import asyncio
import time
from typing import Optional, AsyncGenerator
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from app.models import AIGenerateRequest, AIEditRequest
from app.prompts import (
    INITIAL_SYSTEM_PROMPT,
    FOLLOW_UP_SYSTEM_PROMPT,
    PPT_INITIAL_SYSTEM_PROMPT,
    PPT_FOLLOWUP_SYSTEM_PROMPT
)
from app.utils import apply_replacements, get_provider_config
from app.config import settings
from app.database import get_database
from app.services.stats_service import StatsService
from app.utils.logger import log_llm_request, log_llm_response
from openai import AsyncOpenAI


router = APIRouter()
logger = logging.getLogger(__name__)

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

@router.post("/ask-ai")
async def ask_ai(request: AIGenerateRequest):
    """
    AI生成接口 - 支持流式响应
    完全兼容原项目的POST方法
    """
    try:
        logger.info(f"[ASK-AI] Received request: prompt='{request.prompt}', mode='{request.mode}'")

        # 记录API调用统计
        try:
            db = get_database()
            logger.info(f"[STATS] Database instance: {db is not None}")
            
            if db is not None:
                stats_service = StatsService(db)
                stats_result = await stats_service.record_ai_call("ui")
                logger.info(f"[STATS] Record result: {stats_result} for mode: ui")
                
                if not stats_result:
                    logger.warning(f"[STATS] Failed to record stats for mode: ui")
            else:
                logger.error("[STATS] Database is None, cannot record stats")
        except Exception as stats_error:
            logger.error(f"[STATS] Exception while recording stats: {str(stats_error)}", exc_info=True)

        # 调用真实AI API
        client = create_openai_client(request.model)

        # Debug log
        logger.info(f"[ASK-AI][POST] mode: {request.mode}")
        logger.info(f"[ASK-AI][POST] prompt: {request.prompt[:100]}...")
        logger.info(f"[ASK-AI][POST] using model: {request.model}")

        async def generate_stream():
            complete_response = ""

            # 生成请求ID和会话ID用于log追踪
            import uuid
            request_id = str(uuid.uuid4())
            session_id = "ai_session_" + str(int(time.time()))
            llm_start_time = time.time()
            logger.info(f"[ASK-AI][STREAM] Starting stream generation - Request ID: {request_id}, Session ID: {session_id}")
            try:
                messages = [
                    {
                        "role": "system",
                        "content": INITIAL_SYSTEM_PROMPT,
                    },
                    {
                        "role": "user",
                        "content": (
                            f"以下是我目前的 Markdown 设计稿:\n\n{request.redesignMarkdown}\n\n请基于此创建一个新的设计。"
                            if request.redesignMarkdown
                            else f"以下是我目前的 HTML 代码：\n\n```html\n{request.html}\n```\n\n请基于此创建一个新的设计。"
                            if request.html
                            else ""
                        ) + (
                            f"\n\n我对新的 HTML 的需求如下：\n{request.prompt}"
                            if request.prompt
                            else ""
                        )
                    },
                ]

                # 记录LLM请求（异步，不阻塞）
                logger.info(f"[ASK-AI][LLM-LOG] Recording LLM request: {request_id}")
                asyncio.create_task(log_llm_request(
                    model=request.model,
                    messages=messages,
                    session_id=session_id,
                    request_id=request_id,
                    temperature=0.3,
                    max_tokens=16384,
                    stream=True
                ))

                openai_stream = await client.chat.completions.create(
                    model=request.model,
                    messages=messages,
                    stream=True,
                    temperature=0.3,
                    max_tokens=16384,  # 设置为16K，充分利用DeepSeek V3的token限制
                )
                
                # 记录生成中止原因
                finish_reason = "finish_reason"
                async for chunk in openai_stream:
                    # 记录中止原因
                    finish_reason = chunk.choices[0].finish_reason
                    content = chunk.choices[0].delta.content or ""
                    if content:
                        # 输出SSE格式的数据
                        sse_data = json.dumps({"content": content})
                        yield f"data: {sse_data}\n\n"
                        complete_response += content

                    if complete_response.find("</html>") != -1:
                        break



                # 记录LLM响应（异步，不阻塞）
                llm_duration = (time.time() - llm_start_time) * 1000  # 转换为毫秒
                logger.info(f"[ASK-AI][LLM-LOG] Recording LLM response: {request_id}, duration: {llm_duration:.2f}ms,finish_reason={finish_reason}")
                asyncio.create_task(log_llm_response(
                    response=complete_response,
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason=finish_reason,
                    is_stream=True
                ))

                # 发送完成信号
                yield f"data: {json.dumps({'done': True})}\n\n"

            except Exception as e:
                # 记录错误响应（异步，不阻塞）
                llm_duration = (time.time() - llm_start_time) * 1000
                error_finish_reason = finish_reason if 'finish_reason' in dir() else "error"
                logger.error(f"[ASK-AI][LLM-LOG] Recording LLM error response: {request_id}, duration: {llm_duration:.2f}ms,finish_reason={error_finish_reason}",exc_info=True)
                asyncio.create_task(log_llm_response(
                    response=f"ERROR: {str(e)}",
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason=error_finish_reason,
                    is_stream=True
                ))

                # 记录日志并通过SSE向前端透传统一的错误结构
                logger.error(f"[ASK-AI] 大模型出错: {str(e)}",exc_info=True)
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
        # 统一错误结构并记录日志
        logger.error(f"[ASK-AI] Error: {str(e)}",exc_info=True)
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail={
                "ok": False,
                "message": f"AI生成失败: {str(e)}"
            }
        )


@router.put("/ask-ai")
async def edit_ai(request: AIEditRequest):
    """
    AI编辑接口 - 支持代码编辑和替换
    完全兼容原项目的PUT方法
    """
    try:
        logger.info(f"[ASK-AI] Edit request: prompt='{request.prompt}', mode='{request.mode}'")

        # 记录API调用统计
        try:
            db = get_database()
            logger.info(f"[STATS] Database instance: {db is not None}")
            
            if db is not None:
                stats_service = StatsService(db)
                stats_result = await stats_service.record_ai_call(request.mode)
                logger.info(f"[STATS] Record result: {stats_result} for mode: {request.mode}")
                
                if not stats_result:
                    logger.warning(f"[STATS] Failed to record stats for mode: {request.mode}")
            else:
                logger.error("[STATS] Database is None, cannot record stats")
        except Exception as stats_error:
            logger.error(f"[STATS] Exception while recording stats: {str(stats_error)}", exc_info=True)

        # 调用真实AI API进行编辑
        client = create_openai_client(request.model)

        # 构建编辑提示词
        edit_prompt = f"""
请根据以下要求编辑代码：

要求：{request.prompt}

原始代码：
```
{request.html}
```

请提供编辑后的完整代码，保持原有的结构和风格。
"""

        messages = [
            {"role": "system", "content": FOLLOW_UP_SYSTEM_PROMPT},
            {"role": "user", "content": edit_prompt}
        ]

        logger.info(f"[ASK-AI] Calling AI API for editing")

        response = await client.chat.completions.create(
            model=request.model,
            messages=messages,
            stream=True,
            temperature=0.3,
            max_tokens=16384
        )

        full_content = ""
        
        # 读取流式数据
        async for part in response:
            chunk = part.choices[0].delta.content
            if chunk:
                full_content += chunk

        if not full_content:
            raise HTTPException(
                status_code=400,
                detail={"ok": False, "message": "No content returned from the model"}
            )
        
        # 解析替换内容
        updated_html, updated_lines = apply_replacements(full_content, request.html)
        
        return {
            "ok": True,
            "html": updated_html,
            "updatedLines": updated_lines,
        }
        
    except Exception as error:
        # 统一错误结构并记录日志
        logger.error(f"[ASK-AI][PUT] Error: {str(error)}", exc_info=True)
        if "exceeded your monthly included credits" in str(error) or "insufficient quota" in str(error):
            raise HTTPException(
                status_code=402,
                detail={
                    "ok": False,
                    "message": str(error),
                    "openProModal": True,
                }
            )
        raise HTTPException(
            status_code=500,
            detail={
                "ok": False,
                "message": str(error) or "An error occurred while processing your request.",
                "openSelectProvider": True,
            }
        )        
