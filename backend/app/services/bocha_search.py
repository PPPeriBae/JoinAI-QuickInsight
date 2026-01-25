"""
BoCha搜索统一封装

支持公网/内网/聚智环境切换：
- BOCHA_ENV=dev: 使用公网接口（Bearer Token）
- BOCHA_ENV=prod: 使用内网接口（盘智，自定义 Header）
- BOCHA_ENV=juzhi: 使用聚智接口（DeepResearch，WebSocket + HMAC-SHA256）
"""
from __future__ import annotations

import json
import logging
import httpx
import asyncio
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
from .bocha_internal_search import (
    BochaInternalSearchClient,
    BochaInternalSearchConfig,
    BochaInternalSearchError,
)
from .bocha_juzhi_search import (
    BochaJuzhiSearchClient,
    BochaJuzhiSearchConfig,
    BochaJuzhiSearchError,
)

logger = logging.getLogger(__name__)


# 新增：图片有效性校验工具（httpx 版本 + 统计日志）
async def _check_image_url_valid(url: str, timeout: int = 5) -> bool:
    """
    校验图片链接是否有效：
    - HTTP 200
    - Content-Type 包含 image
    - Content-Length 大于 1000 字节（避免占位图）
    """
    if not url:
        return False

    try:
        async with httpx.AsyncClient(follow_redirects=True, timeout=timeout) as client:
            # 优先 HEAD（更快）
            try:
                resp = await client.head(url)
                content_type = resp.headers.get("Content-Type", "")
                content_length = resp.headers.get("Content-Length", "")
                logger.info(f"HEAD请求 - URL: {url}, 状态码: {resp.status_code}, Content-Type: {content_type}, Content-Length: {content_length}")
                
                if resp.status_code == 200 and "image" in content_type.lower():
                    # 检查Content-Length，如果太小则可能是占位图
                    if content_length:
                        try:
                            length = int(content_length)
                            if length < 1000:  # 小于1000字节可能是占位图
                                logger.debug(f"图片过小，可能是占位图: {url}, 大小: {length}字节")
                                return False
                        except ValueError:
                            pass  # Content-Length不是数字，忽略检查
                    return True
            except Exception as e:
                logger.info(f"HEAD请求失败 - URL: {url}, 错误: {e}")
                pass

            # HEAD 不支持则降级 GET（但不下载整个内容，只获取前1KB）
            try:
                # 使用流式请求，只读取前1KB
                async with client.stream("GET", url) as response:
                    if response.status_code != 200:
                        logger.info(f"GET请求失败 - URL: {url}, 状态码: {response.status_code}")
                        return False
                        
                    content_type = response.headers.get("Content-Type", "")
                    if "image" not in content_type.lower():
                        logger.info(f"GET请求Content-Type不是图片 - URL: {url}, Content-Type: {content_type}")
                        return False
                    
                    # 读取前1KB数据检查大小
                    content = b""
                    async for chunk in response.aiter_bytes(chunk_size=1024):
                        content = chunk
                        break  # 只读取第一个chunk
                        
                    if len(content) < 1000:  # 小于1000字节可能是占位图
                        logger.debug(f"图片内容过小，可能是占位图: {url}, 大小: {len(content)}字节")
                        return False
                        
                    logger.info(f"GET请求成功 - URL: {url}, Content-Type: {content_type}, 内容大小: {len(content)}字节")
                    return True
            except Exception as e:
                logger.info(f"GET请求异常 - URL: {url}, 错误: {e}")
                return False

    except Exception as e:
        logger.debug(f"图片链接不可用: {url}, error={e}")

    return False


async def _filter_valid_images(images: List["BochaImageItem"]) -> List["BochaImageItem"]:
    """
    并发校验图片有效性，自动剔除失效图片 + 统计过滤数量日志
    """
    if not images:
        return []

    total_count = len(images)

    tasks = [_check_image_url_valid(img.content_url) for img in images]
    results = await asyncio.gather(*tasks, return_exceptions=True)

    valid_images = []
    invalid_count = 0

    for img, ok in zip(images, results):
        if ok is True:
            valid_images.append(img)
        else:
            invalid_count += 1
            logger.debug(f"🚫 失效图片已过滤: {img.content_url}")

    # 统计日志（info 级别，方便线上监控）
    logger.info(
        f"🖼️ 图片有效性校验完成：总数={total_count}，"
        f"有效={len(valid_images)}，过滤={invalid_count}"
    )

    return valid_images


# 原始业务代码（仅在 search() 中插入 2 行调用）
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
    """
    统一处理BoCha AI/Web搜索

    支持公网/内网/聚智环境切换：
    - BOCHA_ENV=dev: 使用公网接口
    - BOCHA_ENV=prod: 使用内网接口（盘智）
    - BOCHA_ENV=juzhi: 使用聚智接口（DeepResearch）
    """

    def __init__(
        self,
        *,
        api_key: str = "",
        ai_url: str = "",
        web_url: str = "",
        timeout: int = 30,
        # 内网配置
        internal_app_key: str = "",
        internal_app_id: str = "",
        internal_url: str = "",
        # 聚智配置
        juzhi_assistant_code: str = "",
        juzhi_app_id: str = "",
        juzhi_app_secret: str = "",
        juzhi_url: str = "",
        # 环境
        env: str = "dev",
    ):
        self._env = env.lower()
        self._ai_client = None
        self._web_client = None
        self._internal_client = None
        self._juzhi_client = None

        if self._env == "prod":
            # 使用内网接口（盘智）
            if not all([internal_app_key, internal_app_id, internal_url]):
                logger.warning(
                    "[BOCHA-SERVICE] 内网配置不完整，回退到公网。"
                    "请检查 BOCHA_PANZHI_APP_KEY, BOCHA_PANZHI_APP_ID, BOCHA_PANZHI_URL"
                )
                self._env = "dev"
            else:
                logger.info(f"[BOCHA-SERVICE] 使用内网接口: {internal_url}")
                self._internal_client = BochaInternalSearchClient(
                    BochaInternalSearchConfig(
                        app_key=internal_app_key,
                        app_id=internal_app_id,
                        url=internal_url,
                        timeout=timeout
                    )
                )

        if self._env == "juzhi":
            # 使用聚智接口（DeepResearch）
            if not all([juzhi_assistant_code, juzhi_app_id, juzhi_app_secret, juzhi_url]):
                logger.warning(
                    "[BOCHA-SERVICE] 聚智配置不完整，回退到公网。"
                    "请检查 BOCHA_JUZHI_ASSISTANT_CODE, BOCHA_JUZHI_APP_ID, "
                    "BOCHA_JUZHI_APP_SECRET, BOCHA_JUZHI_URL"
                )
                self._env = "dev"
            else:
                logger.info(f"[BOCHA-SERVICE] 使用聚智接口: {juzhi_url}")
                self._juzhi_client = BochaJuzhiSearchClient(
                    BochaJuzhiSearchConfig(
                        assistant_code=juzhi_assistant_code,
                        app_id=juzhi_app_id,
                        app_secret=juzhi_app_secret,
                        base_url=juzhi_url,
                        timeout=timeout
                    )
                )

        if self._env == "dev":
            # 使用公网接口
            if not api_key:
                raise ValueError("BoCha搜索需要配置 api_key")

            logger.info(f"[BOCHA-SERVICE] 使用公网接口: {ai_url}")
            self._ai_client = BochaAISearchClient(
                BochaAISearchConfig(api_key=api_key, api_url=ai_url, timeout=timeout)
            )
            self._web_client = BochaWebSearchClient(
                BochaWebSearchConfig(api_key=api_key, api_url=web_url, timeout=timeout)
            )

    @property
    def is_internal(self) -> bool:
        """是否使用内网接口"""
        return self._env == "prod"

    @property
    def is_juzhi(self) -> bool:
        """是否使用聚智接口"""
        return self._env == "juzhi"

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
            if self.is_juzhi:
                # 聚智模式：使用聚智接口（返回格式与公网 AI Search 一致）
                logger.info(f"[BOCHA-SERVICE] 聚智搜索: query={query}")
                raw = await self._juzhi_client.search(
                    query=query,
                    limit=count,
                    sites="",
                )
                web_pages, images = self._extract_ai_items(raw, top_k)

                # 过滤失效图片
                images = await _filter_valid_images(images)

            elif self.is_internal:
                # 内网模式：统一使用内网接口（返回格式与公网 AI Search 一致）
                logger.info(f"[BOCHA-SERVICE] 内网搜索: query={query}")
                raw = await self._internal_client.search(
                    query=query,
                    freshness=freshness,
                    count=count,
                    answer=answer,
                )
                web_pages, images = self._extract_ai_items(raw, top_k)

                # 过滤失效图片
                images = await _filter_valid_images(images)

            elif search_type == BochaSearchType.AI:
                # 公网 AI Search
                raw = await self._ai_client.search(
                    query=query,
                    freshness=freshness,
                    answer=answer,
                    conversation_id=conversation_id,
                )
                web_pages, images = self._extract_ai_items(raw, top_k)

                # 过滤失效图片
                images = await _filter_valid_images(images)

            else:  # Web search（仅公网支持）
                raw = await self._web_client.search(
                    query=query,
                    summary=summary,
                    count=count,
                )
                web_pages, images = self._extract_web_items(raw, top_k)

                # 过滤失效图片
                images = await _filter_valid_images(images)

        except (BochaAISearchError, BochaWebSearchError, BochaInternalSearchError, BochaJuzhiSearchError) as exc:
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
            if self.is_juzhi:
                # 聚智模式：不支持流式搜索，直接返回完整结果
                logger.warning("[BOCHA-SERVICE] 聚智模式不支持流式搜索，使用普通搜索")
                result = await self._juzhi_client.search(
                    query=query,
                    limit=count,
                    sites="",
                )
                yield result
            elif self.is_internal:
                # 内网模式：不支持流式搜索，直接返回完整结果
                logger.warning("[BOCHA-SERVICE] 内网模式不支持流式搜索，使用普通搜索")
                result = await self._internal_client.search(
                    query=query,
                    freshness=freshness,
                    count=count,
                    answer=answer,
                )
                yield result
            elif search_type == BochaSearchType.AI:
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
        except (BochaAISearchError, BochaWebSearchError, BochaInternalSearchError, BochaJuzhiSearchError) as exc:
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
    """
    获取 BoCha 搜索服务单例

    根据 BOCHA_ENV 环境变量自动选择公网/内网/聚智接口：
    - dev: 使用公网接口
    - prod: 使用内网接口（盘智）
    - juzhi: 使用聚智接口（DeepResearch）
    """
    global _cached_service

    if _cached_service is None:
        env = settings.bocha_env.lower()

        logger.info(f"正在初始化BoCha搜索服务... (环境: {env})")

        _cached_service = BochaSearchService(
            # 公网配置
            api_key=settings.bocha_api_key,
            ai_url=settings.bocha_ai_search_url,
            web_url=settings.bocha_web_search_url,
            timeout=settings.bocha_search_timeout,
            # 内网配置
            internal_app_key=settings.bocha_panzhi_app_key,
            internal_app_id=settings.bocha_panzhi_app_id,
            internal_url=settings.bocha_panzhi_url,
            # 聚智配置
            juzhi_assistant_code=getattr(settings, 'bocha_juzhi_assistant_code', ''),
            juzhi_app_id=getattr(settings, 'bocha_juzhi_app_id', ''),
            juzhi_app_secret=getattr(settings, 'bocha_juzhi_app_secret', ''),
            juzhi_url=getattr(settings, 'bocha_juzhi_url', ''),
            # 环境
            env=env,
        )

    return _cached_service


async def cleanup_bocha_search_service():
    """清理BoCha搜索服务资源"""
    global _cached_service
    if _cached_service is not None:
        _cached_service = None
        logger.info("BoCha搜索服务资源已清理")