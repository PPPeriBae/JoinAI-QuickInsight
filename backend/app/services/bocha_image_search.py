"""
博查图片搜索器

支持公网/内网环境切换：
- BOCHA_ENV=public: 使用公网接口（Bearer Token）
- BOCHA_ENV=dev: 使用内网办公环境接口（磐智，自定义 Header）
- BOCHA_ENV=test: 使用内网测试环境接口（磐智，自定义 Header）
- BOCHA_ENV=prod: 使用内网生产环境接口（磐智，自定义 Header）
"""
import requests
import json
import logging
import base64
import hashlib
import math
import time
import uuid

from app.config import settings

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)
handler = logging.StreamHandler()
handler.setFormatter(logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s'))
logger.addHandler(handler)


class BochaImageSearcher:
    """
    博查图片搜索器 - 支持公网/内网环境切换

    优势：
    1. 自动过滤音频/音乐相关内容
    2. 返回 hostPage 的 name 和 summary，可用于内容验证
    3. 图片来源更多样化，不受域名白名单限制
    4. 支持公网/内网环境切换
    """
    def __init__(self, api_key=None, url=None):
        # 根据环境变量决定使用哪个接口
        self._env = settings.bocha_env.lower()

        if self._env == "prod":
            # 生产环境
            self._app_key = settings.bocha_panzhi_app_key
            self._app_id = settings.bocha_panzhi_app_id
            self._url = settings.bocha_panzhi_url_prod

            if not all([self._app_key, self._app_id, self._url]):
                logger.warning("[BOCHA-IMAGE-SEARCH] 内网配置不完整，回退到公网")
                self._env = "public"
                self._init_public(api_key, url)
            else:
                logger.info(f"[BOCHA-IMAGE-SEARCH] 使用内网接口: {self._url}")
        elif self._env == "test":
            # 测试环境
            self._app_key = settings.bocha_panzhi_app_key
            self._app_id = settings.bocha_panzhi_app_id
            self._url = settings.bocha_panzhi_url_test
            if not all([self._app_key, self._app_id, self._url]):
                logger.warning("[BOCHA-IMAGE-SEARCH] 内网配置不完整，回退到公网")
                self._env = "public"
                self._init_public(api_key, url)
            else:
                logger.info(f"[BOCHA-IMAGE-SEARCH] 使用内网接口: {self._url}")
        elif self._env == "dev":
            # 办公环境
            self._app_key = settings.bocha_panzhi_app_key
            self._app_id = settings.bocha_panzhi_app_id
            self._url = settings.bocha_panzhi_url
            if not all([self._app_key, self._app_id, self._url]):
                logger.warning("[BOCHA-IMAGE-SEARCH] 内网配置不完整，回退到公网")
                self._env = "public"
                self._init_public(api_key, url)
            else:
                logger.info(f"[BOCHA-IMAGE-SEARCH] 使用内网接口: {self._url}")
        else:
            self._init_public(api_key, url)

    def _init_public(self, api_key, url):
        """初始化公网模式"""
        self._env = "public"
        self.api_key = api_key or settings.bocha_api_key
        self.url = (url or settings.bocha_ai_search_url).replace("web-search", "ai-search")
        logger.info(f"[BOCHA-IMAGE-SEARCH] 使用公网接口: {self.url}")

    def _get_internal_headers(self):
        """生成内网接口认证 Header"""
        capabilityname = "semantic0000000000000000"
        _uuid = "".join(str(uuid.uuid4()).split("-"))

        xServerParam = {
            "appid": self._app_id,
            "csid": self._app_id + capabilityname + _uuid
        }
        xCurTime = str(math.floor(time.time()))
        xServerParam_encoded = str(
            base64.b64encode(json.dumps(xServerParam).encode("utf-8")),
            encoding="utf8"
        )
        xCheckSum = hashlib.md5(
            bytes(self._app_key + xCurTime + xServerParam_encoded, encoding="utf8")
        ).hexdigest()

        return {
            "X-Server-Param": xServerParam_encoded,
            "X-CurTime": xCurTime,
            "X-CheckSum": xCheckSum,
            "Content-Type": "application/json"
        }

    @property
    def is_internal(self):
        """是否使用内网接口"""
        return self._env in ["dev", "test", "prod"]

    def search(self, query, category="all", count=10):
        """
        搜索图片（自动选择公网/内网接口）

        :param query: 搜索关键词
        :param category: 类别（已废弃，保留参数兼容性）
        :param count: 返回数量 (1-50)
        :return: [{"title": "标题", "url": "图片URL", ...}]
        """
        # 优化 Query：添加"图片"关键词，提高图片搜索准确性
        optimized_query = f"{query} 图片"
        logger.info(f"[BOCHA-IMAGE-SEARCH] 搜索词='{optimized_query}' (环境: {self._env})")

        payload = {
            "query": optimized_query,
            "freshness": "noLimit",
            "answer": False,
            "count": count
        }

        try:
            if self.is_internal:
                # 内网请求
                headers = self._get_internal_headers()
                logger.info(f"[BOCHA-IMAGE-SEARCH] 内网请求...payload={payload}")
                response = requests.post(self._url, headers=headers, json=payload, timeout=15)
            else:
                # 公网请求
                headers = {
                    "Authorization": f"Bearer {self.api_key}",
                    "Content-Type": "application/json"
                }
                logger.info(f"[BOCHA-IMAGE-SEARCH] 公网请求...payload={payload}")
                response = requests.post(self.url, headers=headers, json=payload, timeout=15)

            if response.status_code != 200:
                logger.error(f"[BOCHA-IMAGE-SEARCH] 请求失败 (状态码 {response.status_code}): {response.text}")
                return []

            response_data = response.json()
            logger.info(f"[BOCHA-IMAGE-SEARCH] 响应成功，code={response_data.get('code')}")
            return self._process_results(response_data)

        except Exception as e:
            logger.error(f"[BOCHA-IMAGE-SEARCH] 发生异常: {e}", exc_info=True)
            return []

    def _process_results(self, data):
        """
        处理 AI Search API 的响应数据

        AI Search 返回格式：
        {
            "code": 200,
            "messages": [
                {"type": "source", "content_type": "webpage", "content": "{\"value\":[{\"name\":\"...\",\"url\":\"...\",\"summary\":\"...\"}]}"},
                {"type": "source", "content_type": "image", "content": "{\"value\":[{\"contentUrl\":\"...\",\"hostPageUrl\":\"...\"}]}"}
            ]
        }
        """
        results = []

        # 检查响应状态
        if data.get("code") != 200:
            logger.error(f"[BOCHA-IMAGE-SEARCH] API 返回错误: code={data.get('code')}, msg={data.get('msg')}")
            return []

        messages = data.get("messages") or []

        # 1) 提取网页信息，构建 URL → (name, summary) 的映射
        url_to_webpage = {}
        for msg in messages:
            if msg.get("content_type") == "webpage":
                try:
                    content = json.loads(msg.get("content") or "{}")
                    webpages = content.get("value") or []
                    for wp in webpages:
                        page_url = wp.get("url") or ""
                        page_name = wp.get("name") or ""
                        page_summary = wp.get("summary") or ""
                        if page_url:
                            url_to_webpage[page_url] = {
                                "name": page_name,
                                "summary": page_summary
                            }
                except json.JSONDecodeError as e:
                    logger.warning(f"[BOCHA-IMAGE-SEARCH] 解析 webpage content 失败: {e}")

        logger.info(f"[BOCHA-IMAGE-SEARCH] 提取到 {len(url_to_webpage)} 个网页信息")
        if url_to_webpage:
            logger.debug(f"[BOCHA-IMAGE-SEARCH] 网页URL示例: {list(url_to_webpage.keys())[:3]}")

        # 2) 提取图片信息，关联网页的 name 和 summary
        image_count = 0
        matched_count = 0
        for msg in messages:
            if msg.get("content_type") == "image":
                try:
                    content = json.loads(msg.get("content") or "{}")
                    images = content.get("value") or []

                    for item in images:
                        content_url = item.get("contentUrl") or item.get("thumbnailUrl")
                        if not content_url:
                            continue

                        image_count += 1
                        host_page_url = item.get("hostPageUrl") or ""

                        # 提取图片自身的字段
                        image_name = item.get("name") or ""
                        image_description = item.get("description") or ""
                        image_alt = item.get("alt") or ""

                        # 关联网页信息
                        webpage_info = url_to_webpage.get(host_page_url, {})
                        hostpage_name = webpage_info.get("name") or ""
                        hostpage_summary = webpage_info.get("summary") or ""

                        # 记录匹配情况
                        if hostpage_name:
                            matched_count += 1

                        # 图片标题优先使用 hostPage name，降级到 image name，再降级到 "图片"
                        title = hostpage_name or image_name or "图片"

                        results.append({
                            "title": title,
                            "url": content_url,
                            "host_page_url": host_page_url,
                            "image_name": image_name,            # 新增：图片自身的 name
                            "image_description": image_description, # 新增：图片自身的 description
                            "image_alt": image_alt,              # 新增：图片自身的 alt
                            "hostpage_name": hostpage_name,      # 网页标题
                            "hostpage_summary": hostpage_summary, # 网页摘要
                            "thumbnail_url": item.get("thumbnailUrl") or "",
                        })

                except json.JSONDecodeError as e:
                    logger.warning(f"[BOCHA-IMAGE-SEARCH] 解析 image content 失败: {e}")

        logger.info(f"[BOCHA-IMAGE-SEARCH] 图片匹配统计: {matched_count}/{image_count} 张图片成功关联 hostPage 信息")

        logger.info(f"[BOCHA-IMAGE-SEARCH] 提取到 {len(results)} 张图片")

        if not results:
            logger.warning("[BOCHA-IMAGE-SEARCH] 未找到匹配结果")

        return results

# ================= 使用入口 =================

if __name__ == "__main__":
    # ⚠️ 请在此处填入您的真实 API Key
    YOUR_API_KEY = "sk-1e44df1508b04172a8bb161f3a9b2d3d"

    if "sk-xxxx" in YOUR_API_KEY:
        print("❌ 请先在代码中填入您的 API Key")
    else:
        searcher = BochaImageSearcher(YOUR_API_KEY)

        # --- 测试：使用 AI Search 搜索图片 ---
        print("\n>>> 正在使用 AI Search 搜索图片...")
        all_imgs = searcher.search("黑人音乐", count=5)

        print(f"\n找到 {len(all_imgs)} 张图片：\n")
        for idx, item in enumerate(all_imgs):
            print(f"[{idx+1}] 标题: {item['title']}")
            print(f"    URL: {item['url'][:80]}...")
            print(f"    hostPage: {item['hostpage_name'][:50] if item['hostpage_name'] else '(无)'}...")
            print(f"    summary: {item['hostpage_summary'][:50] if item['hostpage_summary'] else '(无)'}...")
            print()
