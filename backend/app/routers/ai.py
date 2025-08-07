"""
AI生成路由 - 完全兼容原项目的POST和PUT方法
支持真实的AI API调用，连接外部大模型服务
"""
import json
import logging
import asyncio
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
async def ask_ai(request: AIGenerateRequest):
    """
    AI生成接口 - 支持流式响应
    完全兼容原项目的POST方法
    """
    try:
        logger.info(f"[ASK-AI] Received request: prompt='{request.prompt}', mode='{request.mode}'")

        # 调用真实AI API
        client = create_openai_client(request.model)

        # 根据模式选择系统提示词
        if request.mode == "ppt":
            system_prompt = PPT_INITIAL_SYSTEM_PROMPT if not request.conversation_history else PPT_FOLLOWUP_SYSTEM_PROMPT
        else:
            system_prompt = INITIAL_SYSTEM_PROMPT if not request.conversation_history else FOLLOW_UP_SYSTEM_PROMPT

        # 构建消息列表
        messages = [{"role": "system", "content": system_prompt}]

        # 添加对话历史
        if request.conversation_history:
            messages.extend(request.conversation_history)

        # 添加当前用户消息
        messages.append({"role": "user", "content": request.prompt})

        logger.info(f"[ASK-AI] Calling AI API with {len(messages)} messages")

        # 调用AI API
        response = await client.chat.completions.create(
            model=request.model,
            messages=messages,
            stream=True,
            temperature=0.7,
            max_tokens=4000
        )

        async def generate_stream():
            try:
                async for chunk in response:
                    if chunk.choices[0].delta.content:
                        content = chunk.choices[0].delta.content
                        yield f"data: {json.dumps({'content': content})}\n\n"

                yield f"data: {json.dumps({'done': True})}\n\n"

            except Exception as e:
                logger.error(f"[ASK-AI] Stream error: {str(e)}")
                yield f"data: {json.dumps({'error': str(e)})}\n\n"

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
        logger.error(f"[ASK-AI] Error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI生成失败: {str(e)}"
        )


@router.put("/ask-ai")
async def edit_ai(request: AIEditRequest):
    """
    AI编辑接口 - 支持代码编辑和替换
    完全兼容原项目的PUT方法
    """
    try:
        logger.info(f"[ASK-AI] Edit request: prompt='{request.prompt}', mode='{request.mode}'")

        # 调用真实AI API进行编辑
        client = create_openai_client(request.model)

        # 构建编辑提示词
        edit_prompt = f"""
请根据以下要求编辑代码：

要求：{request.prompt}

原始代码：
```
{request.content}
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
            max_tokens=4000
        )

        async def generate_stream():
            try:
                async for chunk in response:
                    if chunk.choices[0].delta.content:
                        content = chunk.choices[0].delta.content
                        yield f"data: {json.dumps({'content': content})}\n\n"

                yield f"data: {json.dumps({'done': True})}\n\n"

            except Exception as e:
                logger.error(f"[ASK-AI] Edit stream error: {str(e)}")
                yield f"data: {json.dumps({'error': str(e)})}\n\n"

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
        logger.error(f"[ASK-AI] Edit error: {str(e)}")
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail=f"AI编辑失败: {str(e)}"
        )
