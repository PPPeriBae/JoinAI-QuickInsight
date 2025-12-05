"""
BoCha AI Search 封装

提供同步结果和真实流式结果两种模式，供业务层自由选择。
"""
from __future__ import annotations

import json
import logging
from dataclasses import dataclass
from typing import Any, AsyncIterator, Dict, Optional

import httpx


logger = logging.getLogger(__name__)


class BochaAISearchError(RuntimeError):
    """BoCha AI Search 调用异常"""


@dataclass
class BochaAISearchConfig:
    """BoCha AI 搜索配置"""

    api_key: str
    api_url: str = "https://api.bocha.cn/v1/ai-search"
    timeout: int = 30


class BochaAISearchClient:
    """BoCha AI 搜索客户端"""

    def __init__(self, config: BochaAISearchConfig):
        if not config.api_key:
            raise ValueError("BoCha AI search 需要提供 api_key")
        self._config = config
        self._headers = {
            "Authorization": f"Bearer {config.api_key}",
            "Content-Type": "application/json",
        }

    async def search(
        self,
        query: str,
        *,
        freshness: str = "noLimit",
        answer: bool = False,
        conversation_id: Optional[str] = None,
        extra_params: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        """非流式搜索"""
        payload = self._build_payload(
            query=query,
            freshness=freshness,
            answer=answer,
            stream=False,
            conversation_id=conversation_id,
            extra_params=extra_params,
        )

        try:
            async with httpx.AsyncClient(timeout=self._config.timeout) as client:
                resp = await client.post(
                    self._config.api_url,
                    headers=self._headers,
                    json=payload,
                )
                resp.raise_for_status()
                return resp.json()
        except httpx.HTTPError as exc:
            logger.error("BoCha AI search 请求失败: %s", exc, exc_info=True)
            raise BochaAISearchError(str(exc)) from exc

    async def stream_search(
        self,
        query: str,
        *,
        freshness: str = "noLimit",
        answer: bool = True,
        conversation_id: Optional[str] = None,
        extra_params: Optional[Dict[str, Any]] = None,
    ) -> AsyncIterator[Dict[str, Any]]:
        """真实流式搜索，逐条yield解析后的SSE数据"""
        payload = self._build_payload(
            query=query,
            freshness=freshness,
            answer=answer,
            stream=True,
            conversation_id=conversation_id,
            extra_params=extra_params,
        )

        timeout = httpx.Timeout(
            timeout=self._config.timeout,
            read=None,  # 流式读取不限制 read timeout
        )

        try:
            async with httpx.AsyncClient(timeout=timeout) as client:
                async with client.stream(
                    "POST",
                    self._config.api_url,
                    headers=self._headers,
                    json=payload,
                ) as resp:
                    resp.raise_for_status()
                    async for line in resp.aiter_lines():
                        chunk = self._parse_stream_line(line)
                        if chunk is not None:
                            yield chunk
        except httpx.HTTPError as exc:
            logger.error("BoCha AI search 流式请求失败: %s", exc, exc_info=True)
            raise BochaAISearchError(str(exc)) from exc

    @staticmethod
    def _build_payload(
        *,
        query: str,
        freshness: str,
        answer: bool,
        stream: bool,
        conversation_id: Optional[str],
        extra_params: Optional[Dict[str, Any]] = None,
    ) -> Dict[str, Any]:
        payload: Dict[str, Any] = {
            "query": query,
            "freshness": freshness,
            "answer": answer,
            "stream": stream,
        }
        if conversation_id:
            payload["conversation_id"] = conversation_id
        if extra_params:
            payload.update(extra_params)
        return payload

    @staticmethod
    def _parse_stream_line(line: Optional[str]) -> Optional[Dict[str, Any]]:
        if not line:
            return None
        data = line.strip()
        if not data:
            return None
        if data.startswith("data:"):
            data = data[len("data:") :].strip()
        if not data or data == "[DONE]":
            return None
        try:
            return json.loads(data)
        except json.JSONDecodeError:
            logger.debug("BoCha AI search 无法解析的流数据: %s", data)
            return None