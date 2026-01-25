"""
BoCha Web Search 封装
"""
from __future__ import annotations

import logging
from dataclasses import dataclass
from typing import Any, Dict

import httpx


logger = logging.getLogger(__name__)


class BochaWebSearchError(RuntimeError):
    """BoCha Web Search 调用异常"""


@dataclass
class BochaWebSearchConfig:
    api_key: str
    api_url: str = "https://api.bocha.cn/v1/web-search"
    timeout: int = 30


class BochaWebSearchClient:
    """BoCha Web Search 客户端"""

    def __init__(self, config: BochaWebSearchConfig):
        if not config.api_key:
            raise ValueError("BoCha Web search 需要提供 api_key")
        self._config = config
        self._headers = {
            "Authorization": f"Bearer {config.api_key}",
            "Content-Type": "application/json",
        }

    async def search(
        self,
        query: str,
        *,
        summary: bool = True,
        count: int = 10,
    ) -> Dict[str, Any]:
        payload = {
            "query": query,
            "summary": summary,
            "count": count,
        }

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
            logger.error("BoCha Web search 请求失败: %s", exc, exc_info=True)
            raise BochaWebSearchError(str(exc)) from exc

    async def stream_search(
        self,
        query: str,
        *,
        summary: bool = True,
        count: int = 10,
    ):
        """Web搜索接口暂不提供真实流式，这里以一次性结果模拟"""
        result = await self.search(query=query, summary=summary, count=count)
        yield {"event": "web_result", "data": result, "is_finish": True}