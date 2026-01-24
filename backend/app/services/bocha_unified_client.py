"""
统一博查搜索客户端

根据 BOCHA_ENV 环境变量自动选择公网或内网接口：
- BOCHA_ENV=public: 使用公网接口（Bearer Token）
- BOCHA_ENV=dev: 使用内网办公环境接口（磐智，自定义 Header）
- BOCHA_ENV=test: 使用内网测试环境接口（磐智，自定义 Header）
- BOCHA_ENV=prod: 使用内网生产环境接口（磐智，自定义 Header）

返回格式完全一致，业务代码无需关心底层实现。
"""

import logging
from typing import Dict, Any, Optional

from app.config import settings
from .bocha_ai_search import BochaAISearchClient, BochaAISearchConfig
from .bocha_internal_search import BochaInternalSearchClient, BochaInternalSearchConfig

logger = logging.getLogger(__name__)

# 全局单例实例
_unified_client: Optional["BochaUnifiedClient"] = None


class BochaUnifiedClient:
    """
    统一博查搜索客户端
    
    自动根据 BOCHA_ENV 环境变量选择公网或内网接口。
    """
    
    def __init__(self):
        self.env = settings.bocha_env.lower()
        self._client = None
        self._init_client()
    
    def _init_client(self):
        """初始化底层客户端"""
        if self.env == "prod":
            # 使用内网客户端（盘智）
            if not all([
                settings.bocha_panzhi_app_key,
                settings.bocha_panzhi_app_id,
                settings.bocha_panzhi_url
            ]):
                logger.warning(
                    "[BOCHA-UNIFIED] 内网配置不完整，回退到公网。"
                    "请检查 BOCHA_PANZHI_APP_KEY, BOCHA_PANZHI_APP_ID, BOCHA_PANZHI_URL"
                )
                self.env = "dev"
                self._init_public_client()
            else:
                logger.info(f"[BOCHA-UNIFIED] 使用内网接口: {settings.bocha_panzhi_url}")
                self._client = BochaInternalSearchClient(
                    BochaInternalSearchConfig(
                        app_key=settings.bocha_panzhi_app_key,
                        app_id=settings.bocha_panzhi_app_id,
                        url=settings.bocha_panzhi_url,
                        timeout=settings.bocha_search_timeout
                    )
                )
        else:
            self._init_public_client()
    
    def _init_public_client(self):
        """初始化公网客户端"""
        logger.info(f"[BOCHA-UNIFIED] 使用公网接口: {settings.bocha_ai_search_url}")
        self._client = BochaAISearchClient(
            BochaAISearchConfig(
                api_key=settings.bocha_api_key,
                api_url=settings.bocha_ai_search_url,
                timeout=settings.bocha_search_timeout
            )
        )
    
    @property
    def is_internal(self) -> bool:
        """是否使用内网接口"""
        return self._env in ["dev", "test", "prod"]
    
    @property
    def is_public(self) -> bool:
        """是否使用公网接口"""
        return self.env == "public"
    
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
        :param freshness: 时间范围
        :param count: 返回数量
        :param answer: 是否生成 AI 答案
        :return: 搜索结果
        """
        return await self._client.search(
            query=query,
            freshness=freshness,
            count=count,
            answer=answer,
            **kwargs
        )
    
    async def close(self):
        """关闭客户端"""
        if self._client:
            await self._client.close()


def get_bocha_unified_client() -> BochaUnifiedClient:
    """
    获取统一博查客户端单例
    
    :return: BochaUnifiedClient 实例
    """
    global _unified_client
    
    if _unified_client is None:
        _unified_client = BochaUnifiedClient()
    
    return _unified_client


async def cleanup_bocha_unified_client():
    """清理统一博查客户端"""
    global _unified_client
    
    if _unified_client:
        await _unified_client.close()
        _unified_client = None

