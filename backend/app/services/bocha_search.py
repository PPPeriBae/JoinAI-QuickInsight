"""
BoCha搜索统一封装
"""
from __future__ import annotations

import json
import logging
from dataclasses import dataclass, field, asdict
from enum import Enum
from typing import Any, AsyncIterator, Dict, List, Optional

from app.config import settings

from .bocha_ai_search import (
    BochaAISearchClient,
    BochaAISearchConfig,
    BochaAISearchError,
)
from .bocha_web_search import (
    BochaWebSearchClient,
    BochaWebSearchConfig,
    BochaWebSearchError,
)


logger = logging.getLogger(__name__)


class BochaSearchType(str, Enum):
    AI = "ai"
    WEB = "web"


class BochaSearchError(RuntimeError):
    """统一异常"""


@dataclass
class BochaWebPage:
    title: str
    url: str
    display_url: Optional[str] = None
    snippet: Optional[str] = None
    summary: Optional[str] = None
    site_name: Optional[str] = None
    site_icon: Optional[str] = None
    date_published: Optional[str] = None
    date_last_crawled: Optional[str] = None
    cached_page_url: Optional[str] = None
    language: Optional[str] = None
    is_family_friendly: Optional[bool] = None
    is_navigational: Optional[bool] = None

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class BochaImageItem:
    content_url: Optional[str]
    name: Optional[str] = None
    thumbnail_url: Optional[str] = None
    host_page_url: Optional[str] = None
    host_page_display_url: Optional[str] = None
    width: Optional[int] = None
    height: Optional[int] = None
    content_size: Optional[str] = None
    encoding_format: Optional[str] = None

    def to_dict(self) -> Dict[str, Any]:
        return asdict(self)


@dataclass
class BochaSearchResult:
    query: str
    search_type: BochaSearchType
    raw: Dict[str, Any]
    web_pages: List[BochaWebPage] = field(default_factory=list)
    images: List[BochaImageItem] = field(default_factory=list)

    def to_dict(self) -> Dict[str, Any]:
        return {
            "query": self.query,
            "search_type": self.search_type.value,
            "web_pages": [item.to_dict() for item in self.web_pages],
            "images": [img.to_dict() for img in self.images],
            "raw": self.raw,
        }


class BochaSearchService:
    """统一处理BoCha AI/Web搜索"""

    def __init__(
        self,
        *,
        api_key: str,
        ai_url: str,
        web_url: str,
        timeout: int = 30,
    ):
        if not api_key:
            raise ValueError("BoCha搜索需要配置 api_key")

        self._ai_client = BochaAISearchClient(
            BochaAISearchConfig(api_key=api_key, api_url=ai_url, timeout=timeout)
        )
        self._web_client = BochaWebSearchClient(
            BochaWebSearchConfig(api_key=api_key, api_url=web_url, timeout=timeout)
        )

    async def search(
        self,
        *,
        query: str,
        search_type: BochaSearchType,
        top_k: int = 5,
        freshness: str = "noLimit",
        answer: bool = False,
        summary: bool = True,
        count: int = 10,
        conversation_id: Optional[str] = None,
    ) -> BochaSearchResult:
        web_pages: List[BochaWebPage] = []
        images: List[BochaImageItem] = []
        try:
            if search_type == BochaSearchType.AI:
                raw = await self._ai_client.search(
                    query=query,
                    freshness=freshness,
                    answer=answer,
                    conversation_id=conversation_id,
                )
                web_pages, images = self._extract_ai_items(raw, top_k)
            else:# Web search
                raw = await self._web_client.search(
                    query=query,
                    summary=summary,
                    count=count,
                )
                web_pages, images = self._extract_web_items(raw, top_k)
        except (BochaAISearchError, BochaWebSearchError) as exc:
            raise BochaSearchError(str(exc)) from exc

        return BochaSearchResult(
            query=query,
            search_type=search_type,
            raw=raw,
            web_pages=web_pages,
            images=images,
        )

    async def stream_search(
        self,
        *,
        query: str,
        search_type: BochaSearchType,
        freshness: str = "noLimit",
        answer: bool = True,
        summary: bool = True,
        count: int = 10,
        conversation_id: Optional[str] = None,
    ) -> AsyncIterator[Dict[str, Any]]:
        try:
            if search_type == BochaSearchType.AI:
                async for chunk in self._ai_client.stream_search(
                    query=query,
                    freshness=freshness,
                    answer=answer,
                    conversation_id=conversation_id,
                ):
                    yield chunk
            else:
                async for chunk in self._web_client.stream_search(
                    query=query,
                    summary=summary,
                    count=count,
                ):
                    yield chunk
        except (BochaAISearchError, BochaWebSearchError) as exc:
            raise BochaSearchError(str(exc)) from exc

    @staticmethod
    def build_context(items: List[BochaWebPage], max_items: int = 5) -> str:
        if not items:
            return "未获得有效的搜索结果。"

        snippets = []
        for idx, item in enumerate(items[:max_items], start=1):
            snippet = item.summary or item.snippet or ""
            snippets.append(
                f"{idx}. 标题：{item.title}\n"
                f"   摘要：{snippet}\n"
                f"   来源：{item.site_name or '未知来源'}\n"
                f"   链接：{item.url}"
            )
        return "\n".join(snippets)

    @staticmethod
    def _extract_ai_items(raw: Dict[str, Any], top_k: int) -> tuple[List[BochaWebPage], List[BochaImageItem]]:
        web_pages: List[BochaWebPage] = []
        images: List[BochaImageItem] = []
        seen_pages = set()
        for message in raw.get("messages", []):
            content_type = message.get("content_type")
            if content_type not in {"webpage", "baike_pro", "image"}:
                continue
            content_raw = message.get("content")
            if not content_raw:
                continue
            try:
                content = json.loads(content_raw)
            except json.JSONDecodeError:
                continue

            values = []
            if isinstance(content, dict):
                if isinstance(content.get("value"), list):
                    values = content["value"]
                elif isinstance(content.get("webPages"), dict):
                    values = content["webPages"].get("value") or []

            if content_type in {"webpage", "baike_pro"}:
                for entry in values:
                    url = entry.get("url")
                    title = entry.get("name") or entry.get("title") or url
                    if not url or not title or url in seen_pages:
                        continue
                    seen_pages.add(url)
                    web_pages.append(
                        BochaWebPage(
                            title=title,
                            url=url,
                            display_url=entry.get("displayUrl"),
                            snippet=entry.get("snippet"),
                            summary=entry.get("summary"),
                            site_name=entry.get("siteName"),
                            site_icon=entry.get("siteIcon"),
                            date_published=entry.get("datePublished"),
                            date_last_crawled=entry.get("dateLastCrawled"),
                            cached_page_url=entry.get("cachedPageUrl"),
                            language=entry.get("language"),
                            is_family_friendly=entry.get("isFamilyFriendly"),
                            is_navigational=entry.get("isNavigational"),
                        )
                    )
                    if len(web_pages) >= top_k:
                        break
            elif content_type == "image":
                for entry in values:
                    images.append(
                        BochaImageItem(
                            name=entry.get("name"),
                            content_url=entry.get("contentUrl"),
                            thumbnail_url=entry.get("thumbnailUrl"),
                            host_page_url=entry.get("hostPageUrl"),
                            host_page_display_url=entry.get("hostPageDisplayUrl"),
                            width=entry.get("width"),
                            height=entry.get("height"),
                            content_size=entry.get("contentSize"),
                            encoding_format=entry.get("encodingFormat"),
                        )
                    )
        # logger.info(f"[提取原始BOCHA AI SEARCH API文本结果] web_pages= {web_pages}")
        # logger.info(f"[提取原始BOCHA AI SEARCH API图片结果] images= {images}")
        return web_pages, images

    @staticmethod
    def _extract_web_items(raw: Dict[str, Any], top_k: int) -> tuple[List[BochaWebPage], List[BochaImageItem]]:
        web_pages: List[BochaWebPage] = []
        images: List[BochaImageItem] = []
        seen = set()
        data = raw.get("data") or {}
        web_pages_data = data.get("webPages") or {}
        page_values = web_pages_data.get("value") or []
        for entry in page_values:
            url = entry.get("url")
            title = entry.get("name") or entry.get("title") or url
            if not url or not title or url in seen:
                continue
            seen.add(url)
            web_pages.append(
                BochaWebPage(
                    title=title,
                    url=url,
                    display_url=entry.get("displayUrl"),
                    snippet=entry.get("snippet"),
                    summary=entry.get("summary"),
                    site_name=entry.get("siteName"),
                    site_icon=entry.get("siteIcon"),
                    date_published=entry.get("datePublished"),
                    date_last_crawled=entry.get("dateLastCrawled"),
                    cached_page_url=entry.get("cachedPageUrl"),
                    language=entry.get("language"),
                    is_family_friendly=entry.get("isFamilyFriendly"),
                    is_navigational=entry.get("isNavigational"),
                )
            )
            if len(web_pages) >= top_k:
                break
        image_values = (data.get("images") or {}).get("value") or []
        for entry in image_values:
            images.append(
                BochaImageItem(
                    content_url=entry.get("contentUrl"),
                    thumbnail_url=entry.get("thumbnailUrl"),
                    host_page_url=entry.get("hostPageUrl"),
                    host_page_display_url=entry.get("hostPageDisplayUrl"),
                    width=entry.get("width"),
                    height=entry.get("height"),
                    content_size=entry.get("contentSize"),
                    encoding_format=entry.get("encodingFormat"),
                )
            )
        # logger.info(f"[提取原始BOCHA WEB SEARCH API文本结果] web_pages= {web_pages}")
        # logger.info(f"[提取原始BOCHA WEB SEARCH API图片结果] images= {images}")
        return web_pages, images

    @staticmethod
    def format_search_result_for_summary(
        web_pages: List[BochaWebPage],
        images: List[BochaImageItem] = None,
        max_images: int = 6
    ) -> str:
        """
        格式化搜索结果用于深度总结（包含网页和图片）
        
        Args:
            web_pages: 搜索结果页面列表
            images: 图片列表（可选）
            max_images: 最多包含的图片数量
            
        Returns:
            格式化后的搜索上下文字符串
        """
        if not web_pages:
            return "未获得有效的搜索结果。"
        
        blocks = []
        
        # 格式化网页搜索结果
        for idx, page in enumerate(web_pages, start=1):
            summary = page.summary or page.snippet or "（暂无摘要）"
            blocks.append(
                f"### [{idx}] {page.title}\n"
                f"**来源**：{page.site_name or '未知'}\n"
                f"**链接**：{page.url}\n"
                f"**内容摘要**：\n{summary}\n"
            )
        
        # 添加图片信息（如果有）
        if images:
            blocks.append("\n---\n\n### 相关图片资源\n")
            for idx, image in enumerate(images[:max_images], start=1):
                if image.content_url:
                    blocks.append(
                        f"{idx}. **图片链接**：{image.content_url}\n"
                        f"   **来源页面**：{image.host_page_url or '未知'}\n"
                    )
        
        return "\n".join(blocks)

    @staticmethod
    def format_images_for_summary(images: List[BochaImageItem]) -> str:
        """
        格式化图片结果用于深度总结
        
        Args:
            images: 搜索结果图片列表
            
        Returns:
            格式化后的图片上下文字符串
        """
        if not images:
            return "未获得有效的图片结果。"
        
        blocks = []
        for idx, image in enumerate(images, start=1):
            name = image.name or "（未命名图片）"
            blocks.append(
                f"### [图片{idx}] {name}\n"
                f"**图片链接**：{image.content_url or '无'}\n"
                f"**缩略图**：{image.thumbnail_url or '无'}\n"
                f"**来源页面**：{image.host_page_url or '未知'}\n"
                f"**尺寸**：{image.width or '未知'} × {image.height or '未知'}\n"
                f"**大小**：{image.content_size or '未知'}\n"
                f"**格式**：{image.encoding_format or '未知'}\n"
            )
        return "\n".join(blocks)

        
    
_cached_service: Optional[BochaSearchService] = None


def get_bocha_search_service() -> BochaSearchService:
    global _cached_service
    if _cached_service is None:
        if not settings.bocha_api_key:
            logger.error("BoCha API Key 未配置")
            raise BochaSearchError("BoCha API Key 未配置")
        logger.info("正在初始化BoCha搜索服务...")
        _cached_service = BochaSearchService(
            api_key=settings.bocha_api_key,
            ai_url=settings.bocha_ai_search_url,
            web_url=settings.bocha_web_search_url,
            timeout=settings.bocha_search_timeout,
        )
    return _cached_service
