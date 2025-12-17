import requests
import json
import logging

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)
handler = logging.StreamHandler()
handler.setFormatter(logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s'))
logger.addHandler(handler)

class BochaImageSearcher:
    """
    博查图片搜索器 - 使用 AI Search API

    优势：
    1. 自动过滤音频/音乐相关内容
    2. 返回 hostPage 的 name 和 summary，可用于内容验证
    3. 图片来源更多样化，不受域名白名单限制
    """
    def __init__(self, api_key, url="https://api.bocha.cn/v1/ai-search"):
        self.api_key = api_key
        # 使用 AI Search API（不再使用 Web Search）
        self.url = url.replace("web-search", "ai-search")  # 自动转换
        logger.info(f"[BOCHA-IMAGE-SEARCH] 初始化，使用 AI Search API: {self.url}")

    def search(self, query, category="all", count=10):
        """
        使用 AI Search API 搜索图片

        :param query: 搜索关键词
        :param category: 类别（已废弃，保留参数兼容性）
        :param count: 返回数量 (1-50)
        :return: [{"title": "标题", "url": "图片URL", "hostpage_name": "页面标题", "hostpage_summary": "页面摘要", ...}]
        """

        # 优化 Query：添加"图片"关键词，提高图片搜索准确性
        optimized_query = f"{query} 图片"

        logger.info(f"[BOCHA-IMAGE-SEARCH] 搜索词='{optimized_query}'")

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        # AI Search API 的 Payload（不支持 include 参数）
        payload = {
            "query": optimized_query,
            "freshness": "noLimit",  # 不限制时间范围
            "answer": False,         # 不需要 AI 生成答案
            "stream": False          # 非流式响应
        }

        try:
            logger.info(f"[BOCHA-IMAGE-SEARCH] 发送请求...payload={payload}")
            response = requests.post(self.url, headers=headers, json=payload, timeout=15)

            # 检查 HTTP 状态码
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
