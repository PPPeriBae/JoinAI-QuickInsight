"""
内网博查搜索客户端（盘智）

使用自定义 Header 认证：
- X-Server-Param: Base64 编码的 JSON
- X-CurTime: 当前时间戳
- X-CheckSum: MD5 签名

返回格式与公网 AI Search 完全一致。
"""

import json
import base64
import hashlib
import math
import time
import uuid
import logging
from typing import Dict, Any, Optional
from dataclasses import dataclass

import httpx

logger = logging.getLogger(__name__)


@dataclass
class BochaInternalSearchConfig:
    """内网博查搜索配置"""
    app_key: str
    app_id: str
    url: str
    timeout: int = 30


class BochaInternalSearchError(Exception):
    """内网博查搜索异常"""
    pass


class BochaInternalSearchClient:
    """
    内网博查搜索客户端
    
    使用自定义 Header 认证，返回格式与公网 AI Search 完全一致。
    """
    
    def __init__(self, config: BochaInternalSearchConfig):
        self.config = config
        self._client: Optional[httpx.AsyncClient] = None
    
    def _get_headers(self) -> Dict[str, str]:
        """
        生成认证 Header
        
        参考 mcp_server.py 的 get_hearder 函数
        """
        capabilityname = "semantic0000000000000000"
        _uuid = "".join(str(uuid.uuid4()).split("-"))
        
        xServerParam = {
            "appid": self.config.app_id,
            "csid": self.config.app_id + capabilityname + _uuid
        }
        xCurTime = str(math.floor(time.time()))
        xServerParam_encoded = str(
            base64.b64encode(json.dumps(xServerParam).encode("utf-8")),
            encoding="utf8"
        )
        xCheckSum = hashlib.md5(
            bytes(self.config.app_key + xCurTime + xServerParam_encoded, encoding="utf8")
        ).hexdigest()
        
        return {
            "X-Server-Param": xServerParam_encoded,
            "X-CurTime": xCurTime,
            "X-CheckSum": xCheckSum,
            "Content-Type": "application/json"
        }
    
    async def _get_client(self) -> httpx.AsyncClient:
        """获取或创建 HTTP 客户端"""
        if self._client is None or self._client.is_closed:
            self._client = httpx.AsyncClient(timeout=self.config.timeout)
        return self._client
    
    async def search(
        self,
        query: str,
        freshness: str = "noLimit",
        count: int = 10,
        answer: bool = True,
        **kwargs
    ) -> Dict[str, Any]:
        """
        执行搜索
        
        :param query: 搜索关键词
        :param freshness: 时间范围 (noLimit, day, week, month, year)
        :param count: 返回数量
        :param answer: 是否使用大模型生成答案
        :return: 搜索结果（格式与公网 AI Search 一致）
        """
        headers = self._get_headers()
        
        payload = {
            "query": query,
            "freshness": freshness,
            "count": count,
            "answer": answer
        }
        
        logger.info(f"[BOCHA-INTERNAL] 搜索: query={query}, count={count}")
        
        try:
            client = await self._get_client()
            resp = await client.post(
                self.config.url,
                json=payload,
                headers=headers
            )
            resp.raise_for_status()
            result = resp.json()
            
            if result.get("code") != 200:
                logger.error(f"[BOCHA-INTERNAL] API错误: {result}")
                raise BochaInternalSearchError(f"API返回错误: {result.get('msg', 'Unknown error')}")
            
            logger.info(f"[BOCHA-INTERNAL] 搜索成功: code={result.get('code')}")
            return result
            
        except httpx.HTTPStatusError as exc:
            logger.error(f"[BOCHA-INTERNAL] HTTP错误: {exc}")
            raise BochaInternalSearchError(str(exc)) from exc
        except Exception as exc:
            logger.error(f"[BOCHA-INTERNAL] 请求失败: {exc}")
            raise BochaInternalSearchError(str(exc)) from exc
    
    async def close(self):
        """关闭客户端"""
        if self._client and not self._client.is_closed:
            await self._client.aclose()
            self._client = None

