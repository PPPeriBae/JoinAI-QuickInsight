"""
AI生成路由 - 完全兼容原项目的POST和PUT方法
"""
import json
import logging
from typing import Optional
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
from openai import AsyncOpenAI

router = APIRouter()
logger = logging.getLogger(__name__)


def create_openai_client(model_value: str = "deepseek-chat") -> AsyncOpenAI:
    """创建OpenAI客户端"""
    config = get_provider_config(model_value)
    logger.info(f"[ASK-AI] Using provider: {config['name']}, baseUrl: {config['base_url']}, model: {model_value}")

    return AsyncOpenAI(
        api_key=config["api_key"],
        base_url=config["base_url"],
    )



@router.post("/ask-ai")
async def post_ask_ai(request: AIGenerateRequest):
    """
    POST方法 - 首次生成，流式响应
    兼容原项目的POST /api/ask-ai
    """
    try:
        # 根据选择的模型创建客户端
        openai = create_openai_client(request.model)

        # Debug log
        logger.info(f"[ASK-AI][POST] mode: {request.mode}")
        logger.info(f"[ASK-AI][POST] prompt: {request.prompt[:100]}...")
        logger.info(f"[ASK-AI][POST] using model: {request.model}")

        async def generate():
            complete_response = ""

            try:
                openai_stream = await openai.chat.completions.create(
                    model=request.model,
                    messages=[
                        {
                            "role": "system",
                            "content": PPT_INITIAL_SYSTEM_PROMPT if request.mode == "ppt" else INITIAL_SYSTEM_PROMPT,
                        },
                        {
                            "role": "user",
                            "content": (
                                f"Here is my current design as a markdown:\n\n{request.redesignMarkdown}\n\nNow, please create a new design based on this markdown."
                                if request.redesignMarkdown
                                else f"Here is my current HTML code:\n\n```html\n{request.html}\n```\n\nNow, please create a new design based on this HTML."
                                if request.html
                                else request.prompt
                            ),
                        },
                    ],
                    stream=True,
                    max_tokens=16384,  # 设置为16K，充分利用DeepSeek V3的token限制
                )

                async for chunk in openai_stream:
                    content = chunk.choices[0].delta.content or ""
                    if content:
                        # 输出SSE格式的数据
                        sse_data = json.dumps({"content": content})
                        yield f"data: {sse_data}\n\n"
                        complete_response += content

                    if complete_response.find("</html>") != -1:
                        break

                # 发送完成信号
                yield f"data: {json.dumps({'done': True})}\n\n"

            except Exception as err:
                logger.error(f"[ASK-AI][POST] Error: {err}")
                error_message = json.dumps({"ok": False, "message": str(err)})
                yield error_message

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={
                "Content-Type": "text/event-stream",
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Headers": "Content-Type",
            },
        )

    except Exception as e:
        logger.error(f"[ASK-AI][POST] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/ask-ai")
async def put_ask_ai(request: AIEditRequest):
    """
    PUT方法 - 局部修改，JSON响应
    兼容原项目的PUT /api/ask-ai
    """
    if not request.prompt or not request.html:
        raise HTTPException(
            status_code=400,
            detail={"ok": False, "error": "Missing required fields"}
        )

    try:
        # 根据选择的模型创建客户端
        openai = create_openai_client(request.model)

        response = await openai.chat.completions.create(
            model=request.model,
            messages=[
                {
                    "role": "system",
                    "content": PPT_FOLLOWUP_SYSTEM_PROMPT if request.mode == "ppt" else FOLLOW_UP_SYSTEM_PROMPT
                },
                {
                    "role": "user",
                    "content": request.previousPrompt or "You are modifying the HTML file based on the user's request.",
                },
                {
                    "role": "assistant",
                    "content": f"The current code is: \n```html\n{request.html}\n```" + (f"\n\nYou have to update ONLY the following element, NOTHING ELSE: \n\n```html\n{request.selectedElementHtml}\n```" if request.selectedElementHtml else ""),
                },
                {"role": "user", "content": request.prompt},
            ],
            stream=True,
            max_tokens=16384,  # 设置为16K，充分利用DeepSeek V3的token限制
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
        if "exceeded your monthly included credits" in str(error) or "insufficient quota" in str(error):
            raise HTTPException(
                status_code=402,
                detail={
                    "ok": False,
                    "openProModal": True,
                    "message": str(error),
                }
            )
        raise HTTPException(
            status_code=500,
            detail={
                "ok": False,
                "openSelectProvider": True,
                "message": str(error) or "An error occurred while processing your request.",
            }
        )
