from calendar import c
import json
import base64
import os
import random
from datetime import datetime
import time
import logging
import uuid
import shutil
import asyncio
from urllib.parse import urlparse
from pathlib import Path
from typing import List, Optional
from openai import AsyncOpenAI, OpenAI
from fastapi import APIRouter, HTTPException, File, UploadFile, Form
from fastapi.responses import StreamingResponse, FileResponse

from app.database import get_database
from app.models import SearchSummarizeRequest
from app.services.bocha_search import (
    get_bocha_search_service,
    BochaSearchError,
    BochaSearchResult,
    BochaSearchType,
    BochaWebPage,
    BochaImageItem,
)
from app.services.bocha_image_search import BochaImageSearcher
from app.services.stats_service import StatsService
from app.utils.logger import log_llm_request, log_llm_response
from app.services.prompt import SEARCH_SUMMARIZE_SYSTEM_PROMPT, SEARCH_SUMMARIZE_USER_PROMPT_TEMPLATE
from app.config import settings
# 本地
from app.routers.juzhi_llm_api import create_openai_client
logger = logging.getLogger(__name__)

# 公网OPENAPI配置
API_URL = settings.SiliconFlow_base_url
API_KEY = settings.SiliconFlow_api_key

class SearchSummarizeService:
    """封装搜索+总结流程，便于复用和测试。"""

    def __init__(self, api_key: str, api_url: str):
        self.client = AsyncOpenAI(api_key=api_key, base_url=api_url)
        image_search_url = getattr(settings, "bocha_web_search_url", "") or "https://api.bocha.cn/v1/web-search"
        # 博查图片搜索文档使用 web-search，配置里可能是 web_search，这里统一转换
        image_search_url = image_search_url.replace("web_search", "web-search")
        self.image_searcher = BochaImageSearcher(api_key=settings.bocha_api_key, url=image_search_url)
        
    @staticmethod
    def _format_sse(payload: dict) -> str:
        return f"data: {json.dumps(payload, ensure_ascii=False)}\n\n"


    @staticmethod
    def _collect_citations(items: List[BochaWebPage]) -> list:
        """
        收集引用来源信息
        
        Args:
            items: 搜索结果页面列表
            
        Returns:
            引用列表
        """
        citations = []
        for idx, item in enumerate(items, start=1):
            citations.append({
                "index": idx,
                "title": item.title,
                "url": item.url,
                "site": item.site_name,
            })
        return citations


    @staticmethod
    def _compose_summarize_prompt(request: SearchSummarizeRequest, context_str: str, source_count: int) -> List[dict]:
        """
        构建搜索总结的消息列表
        
        Args:
            request: 搜索总结请求
            context_str: 格式化的搜索上下文
            source_count: 搜索来源数量
            
        Returns:
            消息列表
        """
        # 获取当前日期
        current_date = datetime.now().strftime("%Y年%m月%d日")
        
        user_prompt = SEARCH_SUMMARIZE_USER_PROMPT_TEMPLATE.format(
            query=request.query,
            search_context=context_str,
            target_words=request.target_words,
            current_date=current_date,
            source_count=source_count,
        )
        
        messages = [
            {"role": "system", "content": SEARCH_SUMMARIZE_SYSTEM_PROMPT},
            {"role": "user", "content": user_prompt}
        ]
        
        return messages

    @staticmethod
    def _build_image_query_from_pages(web_pages: List[BochaWebPage]) -> Optional[str]:
        """
        基于网页搜索结果生成图片检索词，避免直接使用用户原始query
        """
        if not web_pages:
            return None
        titles = [page.title for page in web_pages if page.title]
        if not titles:
            return None
        sampled = random.sample(titles, min(len(titles), 3))
        base = sampled[0][:40]
        extras = [title[:20] for title in sampled[1:]]
        query = " ".join([base] + extras).strip()
        return query or None

    @staticmethod
    def _infer_image_category(web_pages: List[BochaWebPage]) -> str:
        """
        简单基于来源域名推断图片来源类别，优先匹配新闻/设计站点
        """
        news_domains = ["reuters", "bbc", "xinhuanet", "chinadaily", "nytimes", "bloomberg"]
        design_domains = ["behance", "dribbble", "artstation", "huaban", "zcool"]
        for page in web_pages:
            text = f"{(page.site_name or '').lower()} {urlparse(page.url or '').netloc.lower()}"
            if any(domain in text for domain in news_domains):
                return "news"
            if any(domain in text for domain in design_domains):
                return "design"
        return "stock"

    @staticmethod
    def _convert_image_results(raw_results: Optional[List[dict]]) -> List[BochaImageItem]:
        if not raw_results:
            return []
        images: List[BochaImageItem] = []
        for item in raw_results:
            url = item.get("url")
            if not url:
                continue
            images.append(
                BochaImageItem(
                    content_url=url,
                    name=item.get("title") or item.get("snippet"),
                    host_page_url=url,
                )
            )
        return images

    @staticmethod
    def _combine_images(primary: List[BochaImageItem], extra: List[BochaImageItem]) -> List[BochaImageItem]:
        combined: List[BochaImageItem] = []
        seen = set()
        for img in (primary or []) + (extra or []):
            if not img:
                continue
            url = img.content_url
            if not url or url in seen:
                continue
            seen.add(url)
            combined.append(img)
        return combined

    @staticmethod
    def _replace_image_placeholders(content: str, images: List[BochaImageItem], max_replace: int = 2) -> str:
        """
        按出现顺序替换任意编号的 IMAGE_PLACEHOLDER_X，避免只替换到 1 号占位符。
        """
        if not content or not images:
            return content
        import re

        # 找出内容中按顺序出现的占位符（不限编号），最多替换 max_replace 个
        pattern = re.compile(r"IMAGE_PLACEHOLDER_\d+", re.IGNORECASE)
        placeholders = pattern.findall(content)
        if not placeholders:
            return content

        out = content
        replace_pairs = zip(placeholders[:max_replace], images[:max_replace])
        for placeholder, img in replace_pairs:
            if not img or not img.content_url:
                continue
            out = out.replace(placeholder, img.content_url, 1)
        return out

    @staticmethod
    def _extract_image_titles(content: str, max_titles: int = 2) -> List[str]:
        """
        从模型生成的 Markdown 中提取图片占位符的标题，用作图片搜索提示词
        """
        if not content:
            return []
        import re
        pattern = re.compile(r"!\[(.*?)\]\(IMAGE_PLACEHOLDER_\d+\)", re.IGNORECASE)
        titles = []
        for match in pattern.finditer(content):
            title = (match.group(1) or "").strip()
            if not title:
                continue
            titles.append(title[:40])
            if len(titles) >= max_titles:
                break
        return titles

    async def _search_images_by_titles(self, titles: List[str], request_id: str) -> List[BochaImageItem]:
        """
        使用占位符中的标题作为图片搜索关键词
        """
        if not titles:
            return []
        results: List[BochaImageItem] = []
        for title in titles[:2]:
            try:
                raw = await asyncio.wait_for(
                    asyncio.to_thread(self.image_searcher.search, title, "all", 10),
                    timeout=5,
                )
                converted = SearchSummarizeService._convert_image_results(raw)
                if converted:
                    results.append(converted[0])  # 只取第一条
            except Exception as exc:
                logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 图片按标题搜索失败: {exc}")
        # 去重并仅保留与占位符对应的顺序
        unique = []
        seen = set()
        for img in results:
            if not img or not img.content_url or img.content_url in seen:
                continue
            seen.add(img.content_url)
            unique.append(img)
        return unique

    async def _run_image_search(self, request_id: str, web_pages: List[BochaWebPage]) -> List[BochaImageItem]:
        """
        基于网页结果执行二次图片搜索（不直接使用用户query）
        """
        query = SearchSummarizeService._build_image_query_from_pages(web_pages)
        if not query:
            logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 图片搜索跳过：无合适检索词")
            return []
        # category = SearchSummarizeService._infer_image_category(web_pages)
        category = "all"
        try:
            raw_results = await asyncio.wait_for(
                asyncio.to_thread(self.image_searcher.search, query, category=category, count=10),
                timeout=2.5,
            )
            images = SearchSummarizeService._convert_image_results(raw_results)
            images = images[:2]
            logger.info(
                f"[SEARCH-SUMMARIZE][RID:{request_id}] 图片搜索完成，"
                f"query='{query}', category='{category}', raw_count={len(raw_results) if raw_results else 0}, chosen={len(images)}"
            )
            return images
        except asyncio.TimeoutError:
            logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 图片搜索超时，已跳过")
        except Exception as exc:
            logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 图片搜索失败: {exc}", exc_info=True)
        return []


    async def handle(self, request: SearchSummarizeRequest):
        request_id = f"search_summarize_{uuid.uuid4().hex}"
        session_id = f"search_summarize_{int(time.time() * 1000)}"

        logger.info(
            f"[SEARCH-SUMMARIZE][RID:{request_id}] 开始处理 query='{request.query}', "
            f"model='{request.model}', target_words={request.target_words}"
        )

        search_service = self._get_search_service(request_id)
        await self._record_stats(request_id)

        search_result = await self._run_search(request, request_id, search_service)
        if not search_result.web_pages:
            logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 搜索结果为空")
            raise HTTPException(status_code=404, detail="未找到相关搜索结果，请尝试其他关键词")

        search_context = search_service.format_search_result_for_summary(
            web_pages=search_result.web_pages,
            images=None,  # 图片由后置并行搜索提供，这里不加入上下文
        )
        logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 搜索上下文已格式化，长度: {len(search_context)}")
        logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 格式化搜索上下文: search_context= {search_context}")

        messages = SearchSummarizeService._compose_summarize_prompt(request, search_context, len(search_result.web_pages))
        logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 构建提示词: messages= {messages}")

        max_tokens = min(max(int(request.target_words * 2), 512), 2048)  # 控制在约1000字内

        asyncio.create_task(
            log_llm_request(
                model=request.model,
                messages=messages,
                session_id=session_id,
                request_id=request_id,
                temperature=request.temperature,
                max_tokens=max_tokens,
                stream=request.stream,
            )
        )

        if request.stream:
            return self._build_streaming_response(
                request=request,
                messages=messages,
                search_result=search_result,
                max_tokens=max_tokens,
                session_id=session_id,
                request_id=request_id,
            )

        return await self._build_non_stream_response(
            request=request,
            messages=messages,
            search_result=search_result,
            max_tokens=max_tokens,
            session_id=session_id,
            request_id=request_id,
        )

    def _get_search_service(self, request_id: str):
        try:
            return get_bocha_search_service()
        except BochaSearchError as exc:
            logger.error(f"[SEARCH-SUMMARIZE][RID:{request_id}] 搜索服务初始化失败: {exc}", exc_info=True)
            raise HTTPException(status_code=500, detail=f"搜索服务异常: {str(exc)}")

    async def _record_stats(self, request_id: str):
        try:
            db = get_database()
            if db is not None:
                stats_service = StatsService(db)
                await stats_service.record_ai_call("search_summarize")
                logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 已记录统计")
        except Exception as stats_error:
            logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 统计记录失败: {stats_error}", exc_info=True)

    async def _run_search(self, request: SearchSummarizeRequest, request_id: str, search_service):
        search_start_time = time.time()
        try:
            logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 开始博查AI搜索，top_k={request.top_k}")
            search_result = await search_service.search(
                query=request.query,
                search_type=BochaSearchType.AI,
                top_k=request.top_k,
                freshness=request.freshness,
                answer=True,
                summary=True,
                count=request.top_k,
            )
            search_duration = (time.time() - search_start_time) * 1000
            logger.info(
                f"[SEARCH-SUMMARIZE][RID:{request_id}] 搜索完成，"
                f"搜索结果: {search_result}，"
                f"获得{len(search_result.web_pages)}条结果，耗时{search_duration:.2f}ms"
            )
            return search_result
        except BochaSearchError as exc:
            logger.error(f"[SEARCH-SUMMARIZE][RID:{request_id}] 搜索失败: {exc}", exc_info=True)
            raise HTTPException(status_code=500, detail=f"搜索失败: {str(exc)}")

    def _build_streaming_response(
        self,
        request: SearchSummarizeRequest,
        messages: List[dict],
        search_result: BochaSearchResult,
        max_tokens: int,
        session_id: str,
        request_id: str,
    ):
        async def generate_stream():
            try:
                yield SearchSummarizeService._format_sse({
                    "stage": "search",
                    "query": request.query,
                    "source_count": len(search_result.web_pages),
                    #"sources": SearchSummarizeService._collect_citations(search_result.web_pages),
                })

                yield SearchSummarizeService._format_sse({
                    "stage": "generating",
                    "message": "正在生成深度内容...",
                })

                llm_start_time = time.time()
                response_stream = await self.client.chat.completions.create(
                    model=request.model,
                    messages=messages,
                    stream=True,
                    temperature=request.temperature,
                    max_tokens=max_tokens,
                )

                full_content = ""
                finish_reason = "stop"
                image_task: Optional[asyncio.Task] = None
                images_sent = False
                images_sent_count = 0

                async for chunk in response_stream:
                    finish_reason = chunk.choices[0].finish_reason or finish_reason
                    delta = chunk.choices[0].delta.content or ""
                    if delta:
                        full_content += delta
                        yield SearchSummarizeService._format_sse({
                            "stage": "content",
                            "content": delta,
                        })

                    # 当首个图片占位符出现后立即并行启动图片搜索
                    if image_task is None:
                        titles = SearchSummarizeService._extract_image_titles(full_content, max_titles=2)
                        if titles:
                            image_task = asyncio.create_task(self._search_images_by_titles(titles, request_id))

                    # 若图片搜索已完成，尽早推送
                    if (not images_sent) and image_task and image_task.done():
                        try:
                            imgs = image_task.result()
                        except Exception as img_exc:
                            logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 图片任务异常: {img_exc}")
                            imgs = []
                        limited_imgs = imgs[:2] if imgs else []
                        if limited_imgs:
                            yield SearchSummarizeService._format_sse({
                                "stage": "image_ready",
                                "image_count": len(limited_imgs),
                                "images": [
                                    {"title": img.name or "图片", "url": img.content_url}
                                    for img in limited_imgs
                                    if img and img.content_url
                                ],
                            })
                            images_sent = True
                            images_sent_count = len(limited_imgs)

                # 生成结束后，基于最终占位符再补一次图片搜索，确保最多两张都能替换
                imgs_from_task: List[BochaImageItem] = []
                if image_task:
                    try:
                        imgs_from_task = await asyncio.wait_for(image_task, timeout=1.5)
                    except Exception as img_exc:
                        logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 图片任务尾部异常: {img_exc}")

                titles_final = SearchSummarizeService._extract_image_titles(full_content, max_titles=2)
                imgs_by_titles: List[BochaImageItem] = []
                if titles_final:
                    try:
                        imgs_by_titles = await self._search_images_by_titles(titles_final, request_id)
                    except Exception as img_exc:
                        logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 最终图片搜索失败: {img_exc}")

                combined_imgs = SearchSummarizeService._combine_images(imgs_from_task, imgs_by_titles)[:2]
                if combined_imgs and (not images_sent or len(combined_imgs) > images_sent_count):
                    yield SearchSummarizeService._format_sse({
                        "stage": "image_ready",
                        "image_count": len(combined_imgs),
                        "images": [
                            {"title": img.name or "图片", "url": img.content_url}
                            for img in combined_imgs
                            if img and img.content_url
                        ],
                    })
                    images_sent = True
                    images_sent_count = len(combined_imgs)

                llm_duration = (time.time() - llm_start_time) * 1000

                asyncio.create_task(
                    log_llm_response(
                        response=full_content,
                        duration_ms=llm_duration,
                        session_id=session_id,
                        request_id=request_id,
                        finish_reason=finish_reason,
                        is_stream=True,
                    )
                )

                word_count = len(full_content)

                logger.info(
                    f"[SEARCH-SUMMARIZE][RID:{request_id}] 生成完成，"
                    f"字数={word_count}, 耗时={llm_duration:.2f}ms"
                )

                yield SearchSummarizeService._format_sse({
                    "stage": "done",
                    "word_count": word_count,
                    "generation_time_ms": llm_duration,
                    "finish_reason": finish_reason,
                })

            except Exception as exc:
                logger.error(f"[SEARCH-SUMMARIZE][RID:{request_id}] 流式生成失败: {exc}", exc_info=True)
                yield SearchSummarizeService._format_sse({
                    "stage": "error",
                    "error": True,
                    "message": str(exc),
                })

        return StreamingResponse(
            generate_stream(),
            media_type="text/event-stream",
            headers={
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Access-Control-Allow-Origin": "*",
            }
        )

    async def _build_non_stream_response(
        self,
        request: SearchSummarizeRequest,
        messages: List[dict],
        search_result: BochaSearchResult,
        max_tokens: int,
        session_id: str,
        request_id: str,
    ):
        try:
            llm_start_time = time.time()
            logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 开始非流式生成")

            response = await self.client.chat.completions.create(
                model=request.model,
                messages=messages,
                stream=False,
                temperature=request.temperature,
                max_tokens=max_tokens,
            )

            finish_reason = response.choices[0].finish_reason or "stop"
            markdown_content = response.choices[0].message.content or ""

            titles = SearchSummarizeService._extract_image_titles(markdown_content, max_titles=2)
            images = await self._search_images_by_titles(titles, request_id)
            markdown_content = SearchSummarizeService._replace_image_placeholders(markdown_content, images, max_replace=2)
            llm_duration = (time.time() - llm_start_time) * 1000

            asyncio.create_task(
                log_llm_response(
                    response=markdown_content,
                    duration_ms=llm_duration,
                    session_id=session_id,
                    request_id=request_id,
                    finish_reason=finish_reason,
                    is_stream=False,
                )
            )

            word_count = len(markdown_content)

            logger.info(
                f"[SEARCH-SUMMARIZE][RID:{request_id}] 生成完成，"
                f"字数={word_count}, 耗时={llm_duration:.2f}ms"
            )

            return {
                "query": request.query,
                "search_results": {
                    "count": len(search_result.web_pages),
                    #"sources": SearchSummarizeService._collect_citations(search_result.web_pages),
                },
                    # "image_count": len(images),
                    # "images": [
                    #     {"title": img.name or "图片", "url": img.content_url}
                    #     for img in images[:2]
                    #     if img and img.content_url
                    # ],
                "markdown_content": markdown_content,
                "word_count": word_count,
                "generation_time_ms": llm_duration,
                "finish_reason": finish_reason,
            }

        except Exception as exc:
            logger.error(f"[SEARCH-SUMMARIZE][RID:{request_id}] 非流式生成失败: {exc}", exc_info=True)
            raise HTTPException(status_code=500, detail=f"内容生成失败: {str(exc)}")

    async def handle_juzhi_model(self,request: SearchSummarizeRequest):
        """
        搜索并生成深度总结文章
        
        处理流程：
        1. 调用博查AI Search非流式接口获取权威搜索结果
        2. 格式化搜索结果为结构化上下文
        3. 调用大模型生成约1000字的富格式Markdown文档
        4. 返回生成的内容及相关元数据
        
        Args:
            request: 搜索总结请求
            
        Returns:
            StreamingResponse 或 dict: 根据stream参数返回流式或完整响应
        """
        request_id = f"search_summarize_{uuid.uuid4().hex}"
        session_id = f"search_summarize_{int(time.time() * 1000)}"

        logger.info(
            f"[SEARCH-SUMMARIZE][RID:{request_id}] 开始处理 query='{request.query}', "
            f"model='{request.model}', target_words={request.target_words}"
        )

        search_service = self._get_search_service(request_id)
        await self._record_stats(request_id)

        search_result = await self._run_search(request, request_id, search_service)
        image_task = asyncio.create_task(self._run_image_search(request_id, search_result.web_pages))

        if not search_result.web_pages:
            logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 搜索结果为空")
            raise HTTPException(status_code=404, detail="未找到相关搜索结果，请尝试其他关键词")

        search_context = search_service.format_search_result_for_summary(
            web_pages=search_result.web_pages,
            images=None,  # 图片由后置并行搜索提供，这里不加入上下文
        )
        logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 搜索上下文已格式化，长度: {len(search_context)}")
        logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 格式化搜索上下文: search_context= {search_context}")

        messages = SearchSummarizeService._compose_summarize_prompt(request, search_context, len(search_result.web_pages))
        logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 构建提示词: messages= {messages}")
        # 步骤4：调用大模型生成
        client = create_openai_client(request.model)
        max_tokens = min(max(int(request.target_words * 2), 512), 2000)  # 控制在约1000字内
        
        # 记录LLM请求
        asyncio.create_task(
            log_llm_request(
                model=request.model,
                messages=messages,
                session_id=session_id,
                request_id=request_id,
                temperature=request.temperature,
                max_tokens=max_tokens,
                stream=request.stream,
            )
        )
        # 流式响应
        if request.stream:
            # 流式响应
            async def generate_stream():
                try:
                    format_sse = SearchSummarizeService._format_sse
                    # 先发送搜索结果
                    yield format_sse({
                        "stage": "search",
                        "query": request.query,
                        "source_count": len(search_result.web_pages),
                        #"sources": self._collect_citations(search_result.web_pages),
                    })

                    # 开始生成内容
                    yield format_sse({
                        "stage": "generating",
                        "message": "正在生成深度内容...",
                    })
                    
                    llm_start_time = time.time()
                    response_stream = await client.chat.completions.create(
                        model=request.model,
                        messages=messages,
                        stream=True,
                        temperature=request.temperature,
                        max_tokens=max_tokens,
                    )
                    
                    full_content = ""
                    finish_reason = "stop"
                    images_sent = False
                    
                    async for chunk in response_stream:
                        finish_reason = chunk.choices[0].finish_reason or finish_reason
                        delta = chunk.choices[0].delta.content or ""
                        if delta:
                            full_content += delta
                            yield format_sse({
                                "stage": "content",
                                "content": delta,
                            })

                        if (not images_sent) and image_task.done():
                            try:
                                imgs = image_task.result()
                            except Exception as img_exc:
                                logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 图片任务异常: {img_exc}")
                                imgs = []
                            limited_imgs = imgs[:2] if imgs else []
                            yield format_sse({
                                "stage": "image_ready",
                                "image_count": len(limited_imgs),
                                "images": [
                                    {"title": img.name or "图片", "url": img.content_url}
                                    for img in limited_imgs
                                    if img and img.content_url
                                ],
                            })
                            images_sent = True
                    
                    if not images_sent:
                        try:
                            imgs = await asyncio.wait_for(image_task, timeout=0.1)
                        except Exception as img_exc:
                            logger.warning(f"[SEARCH-SUMMARIZE][RID:{request_id}] 图片任务尾部异常: {img_exc}")
                            imgs = []
                        limited_imgs = imgs[:2] if imgs else []
                        yield format_sse({
                            "stage": "image_ready",
                            "image_count": len(limited_imgs),
                            "images": [
                                {"title": img.name or "图片", "url": img.content_url}
                                for img in limited_imgs
                                if img and img.content_url
                            ],
                        })
                    
                    llm_duration = (time.time() - llm_start_time) * 1000
                    
                    # 记录LLM响应
                    asyncio.create_task(
                        log_llm_response(
                            response=full_content,
                            duration_ms=llm_duration,
                            session_id=session_id,
                            request_id=request_id,
                            finish_reason=finish_reason,
                            is_stream=True,
                        )
                    )
                    
                    # 计算字数
                    word_count = len(full_content)
                    
                    logger.info(
                        f"[SEARCH-SUMMARIZE][RID:{request_id}] 生成完成，"
                        f"字数={word_count}, 耗时={llm_duration:.2f}ms"
                    )
                    
                    # 发送完成信号
                    yield format_sse({
                        "stage": "done",
                        "word_count": word_count,
                        "generation_time_ms": llm_duration,
                        "finish_reason": finish_reason,
                    })
                    
                except Exception as exc:
                    logger.error(f"[SEARCH-SUMMARIZE][RID:{request_id}] 流式生成失败: {exc}", exc_info=True)
                    yield format_sse({
                        "stage": "error",
                        "error": True,
                        "message": str(exc),
                    })
            
            return StreamingResponse(
                generate_stream(),
                media_type="text/event-stream",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "Access-Control-Allow-Origin": "*",
                }
            )
        
        else:
            # 非流式响应
            try:
                llm_start_time = time.time()
                logger.info(f"[SEARCH-SUMMARIZE][RID:{request_id}] 开始非流式生成")
                
                llm_future = asyncio.create_task(
                    client.chat.completions.create(
                        model=request.model,
                        messages=messages,
                        stream=False,
                        temperature=request.temperature,
                        max_tokens=max_tokens,
                    )
                )
                images_future = asyncio.create_task(image_task)

                response, images = await asyncio.gather(llm_future, images_future)

                finish_reason = response.choices[0].finish_reason or "stop"
                markdown_content = response.choices[0].message.content or ""
                markdown_content = SearchSummarizeService._replace_image_placeholders(markdown_content, images, max_replace=2)
                llm_duration = (time.time() - llm_start_time) * 1000
                
                # 记录LLM响应
                asyncio.create_task(
                    log_llm_response(
                        response=markdown_content,
                        duration_ms=llm_duration,
                        session_id=session_id,
                        request_id=request_id,
                        finish_reason=finish_reason,
                        is_stream=False,
                    )
                )
                
                # 计算字数
                word_count = len(markdown_content)
                
                logger.info(
                    f"[SEARCH-SUMMARIZE][RID:{request_id}] 生成完成，"
                    f"字数={word_count}, 耗时={llm_duration:.2f}ms"
                )
                
                return {
                    "query": request.query,
                    "search_results": {
                        "count": len(search_result.web_pages),
                        #"sources": self._collect_citations(search_result.web_pages),
                    },
                    "image_count": len(images),
                    "images": [
                        {"title": img.name or "图片", "url": img.content_url}
                        for img in images[:2]
                        if img and img.content_url
                    ],
                    "markdown_content": markdown_content,
                    "word_count": word_count,
                    "generation_time_ms": llm_duration,
                    "finish_reason": finish_reason,
                }
                
            except Exception as exc:
                logger.error(f"[SEARCH-SUMMARIZE][RID:{request_id}] 非流式生成失败: {exc}", exc_info=True)
                raise HTTPException(status_code=500, detail=f"内容生成失败: {str(exc)}")

# 全局服务实例缓存
_cached_search_summarize_service: Optional[SearchSummarizeService] = None


def get_search_summarize_service() -> SearchSummarizeService:
    """
    获取搜索总结服务的单例实例
    
    Returns:
        SearchSummarizeService: 搜索总结服务实例
    """
    global _cached_search_summarize_service
    if _cached_search_summarize_service is None:
        logger.info("正在初始化搜索总结服务...")
        _cached_search_summarize_service = SearchSummarizeService(api_key=API_KEY, api_url=API_URL)
    return _cached_search_summarize_service

async def test_search_summarize(test_request: SearchSummarizeRequest):
    """
    测试搜索总结功能的主函数 - 直接使用handle方法
    """
    import os
    import sys
    
    # 添加项目根目录到Python路径，以便导入模块
    sys.path.append(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))))
    
    print("=" * 50)
    print("开始测试搜索总结服务 - 直接使用handle方法")
    print("=" * 50)
    
    try:
        print(f"测试查询: {test_request.query}")
        print(f"使用模型: {test_request.model}")
        print(f"目标字数: {test_request.target_words}")
        print(f"响应模式: {'流式' if test_request.stream else '非流式'}")
        print("-" * 50)
        
        # 直接使用handle方法测试
        print("调用SearchSummarizeService.handle方法...")
        result = await get_search_summarize_service().handle(test_request)
        
        if test_request.stream:
            # 流式响应处理
            print("开始接收流式响应...")
            
            # 创建输出文件
            stream_output_file = f"test_output/stream_output_{uuid.uuid4().hex}.md"
            os.makedirs(os.path.dirname(stream_output_file), exist_ok=True)
            
            # 初始化变量
            full_content = ""
            source_count = 0
            image_count = 0
            images_list = []
            word_count = 0
            generation_time = 0
            finish_reason = "unknown"
            
            # 处理流式响应
            async for chunk in result.body_iterator:
                # 解析SSE数据
                chunk_str = chunk  # chunk已经是字符串类型，不需要解码
                lines = chunk_str.strip().split('\n')
                
                for line in lines:
                    if line.startswith('data: '):
                        try:
                            data = json.loads(line[6:])  # 去掉'data: '前缀
                            
                            if data.get('stage') == 'search':
                                source_count = data.get('source_count', 0)
                                print(f"搜索阶段: 找到 {source_count} 个来源")

                            elif data.get('stage') in ('image_search', 'image_ready'):
                                image_count = data.get('image_count', 0)
                                images = data.get('images') or []
                                images_list = images or images_list
                                logger.info(f"图片阶段: 找到 {image_count} 张，示例: {images}")
                                
                            elif data.get('stage') == 'generating':
                                logger.info("生成阶段: 正在生成深度内容...")
                                
                            elif data.get('stage') == 'content':
                                content = data.get('content', '')
                                full_content += content
                                logger.info(f"接收到内容片段: {content[:50]}..." if len(content) > 50 else content)
                                
                            elif data.get('stage') == 'done':
                                word_count = data.get('word_count', 0)
                                generation_time = data.get('generation_time_ms', 0)
                                finish_reason = data.get('finish_reason', 'unknown')
                                print(f"完成: 字数={word_count}, 耗时={generation_time:.2f}ms")
                                
                            elif data.get('stage') == 'error':
                                error_msg = data.get('message', '未知错误')
                                print(f"错误: {error_msg}")
                                
                        except json.JSONDecodeError:
                            continue
            
            # 占位符替换
            if "IMAGE_PLACEHOLDER_" in full_content and images_list:
                for idx, img in enumerate(images_list[:2], start=1):
                    url = img.get("url")
                    if url:
                        full_content = full_content.replace(f"IMAGE_PLACEHOLDER_{idx}", url, 1)
                print("🖼️ 已在本地预览中替换图片占位符")

            # 保存流式响应内容到文件
            with open(stream_output_file, 'w', encoding='utf-8') as f:
                # f.write(f"# 查询: {test_request.query}\n\n")
                # f.write(f"## 搜索结果数量: {source_count}\n\n")
                f.write(full_content)
            
            print(f"流式响应内容已保存到: {stream_output_file}")
            print(f"完整内容长度: {len(full_content)} 字符")
            
        else:
            # 非流式响应处理
            print("非流式响应测试成功!")
            print(f"查询: {result['query']}")
            print(f"搜索结果数量: {result['search_results']['count']}")
            print(f"图片数量: {result.get('image_count', 0)}")
            if result.get('images'):
                print(f"图片示例: {result['images'][:3]}")
            print(f"生成内容字数: {result['word_count']}")
            print(f"生成耗时: {result['generation_time_ms']:.2f}ms")
            print(f"完成原因: {result['finish_reason']}")
            
            # 保存非流式响应内容到文件
            output_file = f"test_output/stream_output_{uuid.uuid4().hex}.md"

            os.makedirs(os.path.dirname(output_file), exist_ok=True)
            with open(output_file, 'w', encoding='utf-8') as f:
                # f.write(f"# 查询: {result['query']}\n\n")
                # f.write(f"## 搜索结果数量: {result['search_results']['count']}\n\n")
                # f.write(f"## 生成内容字数: {result['word_count']}\n\n")
                # f.write(f"## 生成耗时: {result['generation_time_ms']:.2f}ms\n\n")
                # f.write(f"## 完成原因: {result['finish_reason']}\n\n")
                # f.write("## 生成内容:\n\n")
                f.write(result['markdown_content'])
            
            print(f"非流式响应内容已保存到: {output_file}")
            print("\n生成内容预览:")
            print(f"markdown_content={result['markdown_content']}")
        
    except Exception as e:
        print(f"测试失败: {e}")
        import traceback
        traceback.print_exc()
    
    print("\n" + "=" * 50)
    print("测试完成")



# 可用模型列表
AVAILABLE_MODELS = [
    "Qwen/Qwen2.5-VL-72B-Instruct",
    "Pro/moonshotai/Kimi-K2-Thinking",
    "zai-org/GLM-4.6",
    "Qwen/Qwen3-VL-32B-Thinking",
    "deepseek-ai/DeepSeek-V3.1-Terminus",
    "Pro/deepseek-ai/DeepSeek-V3.2-Exp"
]
if __name__ == "__main__":
    # 运行测试
    # 创建测试请求
    test_request = SearchSummarizeRequest(
        query="介绍宠物狗狗的品种",
        model="deepseek-ai/DeepSeek-V3.1-Terminus",
        temperature=0.6,
        target_words=1024,
        top_k=10,
        freshness="noLimit",
        stream=False  # 先测试非流式
    )
    
    asyncio.run(test_search_summarize(test_request))
