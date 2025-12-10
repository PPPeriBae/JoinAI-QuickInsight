import requests
import json
import logging

logger = logging.getLogger(__name__)
logger.setLevel(logging.INFO)
handler = logging.StreamHandler()
handler.setFormatter(logging.Formatter('%(asctime)s - %(name)s - %(levelname)s - %(message)s'))
logger.addHandler(handler)
class BochaImageSearcher:
    def __init__(self, api_key,url="https://api.bocha.cn/v1/web-search"):
        self.api_key = api_key
        # ✅ 修正：根据您提供的文档，使用准确的 Endpoint
        self.url = url
        
        # 预置的高质量图片源（域名白名单）
        # 注意：移除了有防盗链的网站（zcool.com.cn, huaban.com）
        self.site_groups = {
            # 高清无版权/素材站（推荐，无防盗链）
            "stock": [
                "unsplash.com", "pexels.com", "pixabay.com", "500px.com"
            ],
            # 新闻/权威媒体
            "news": [
                "gettyimages.com", "reuters.com", "bbc.com", "chinadaily.com.cn", "xinhuanet.com"
            ],
            # 设计/艺术（移除有防盗链的 huaban.com, zcool.com.cn）
            "design": [
                "behance.net", "dribbble.com", "artstation.com"
            ],
            "all": [
                # 优先无防盗链的素材站
                "unsplash.com", "pexels.com", "pixabay.com", "500px.com",
                # 新闻媒体
                "gettyimages.com", "reuters.com", "bbc.com", "chinadaily.com.cn", "xinhuanet.com",
                # 设计社区（无防盗链）
                "behance.net", "dribbble.com", "artstation.com",
            ]
        }

    def search(self, query, category="all", count=10):
        """
        :param query: 搜索关键词
        :param category: 类别 (all/stock/news/design)
        :param count: 返回数量 (1-50)
        """
        
        # 1. 准备 include 参数
        # 获取对应的域名列表，默认为 all
        target_sites_list = self.site_groups.get(category, self.site_groups["all"])
        # 文档说明：多个域名用逗号分隔
        include_domains = ",".join(target_sites_list)

        # 2. 优化 Query
        # 虽然限定了网站，但为了确保搜到的是图片页面，建议在词后加 "图片" 或 "image"
        # 如果搜英文资源建议加 " image"，中文建议加 " 图片"
        optimized_query = f"{query} 图片" 

        logger.info(f"DEBUG: 搜索词='{optimized_query}', 限定域名='{include_domains}'")

        headers = {
            "Authorization": f"Bearer {self.api_key}",
            "Content-Type": "application/json"
        }

        # 3. 构建符合文档的 Payload
        payload = {
            "query": optimized_query,
            "count": count,
            "summary": False,      # 图片搜索不需要长摘要
            "freshness": "noLimit",# 建议 noLimit 以防无结果
            "include": include_domains # ✅ 这里使用了文档中的 include 参数
        }

        try:
            logger.info(f"[BOCHA-IMAGE-SEARCH] 发送请求...payload={payload}")
            response = requests.post(self.url, headers=headers, json=payload)
            
            # 检查 HTTP 状态码
            if response.status_code != 200:
                print(f"❌ 请求失败 (状态码 {response.status_code})")
                print(f"错误详情: {response.text}")
                return []
            logger.info(f"[BOCHA-IMAGE-SEARCH] 响应数据: {response.json()}")
            return self._process_results(response.json())

        except Exception as e:
            print(f"❌ 发生异常: {e}")
            return []

    def _process_results(self, data):
        results = []
        data_block = data.get("data") or {}

        # 1) 构建 hostPageUrl → webPage 标题的映射
        # 博查的 images 没有 name，但 webPages 有，需要关联
        webpages_block = data_block.get("webPages") or {}
        webpage_values = webpages_block.get("value") or []

        # 映射：页面URL → 页面标题
        url_to_title = {}
        for wp in webpage_values:
            page_url = wp.get("url") or ""
            page_name = wp.get("name") or ""
            if page_url and page_name:
                url_to_title[page_url] = page_name
                # 同时用 displayUrl 做映射（有时候 hostPageUrl 匹配的是 displayUrl）
                display_url = wp.get("displayUrl") or ""
                if display_url:
                    url_to_title[display_url] = page_name

        # 2) 提取图片结果，关联 webPages 标题
        images_block = data_block.get("images") or {}
        image_values = images_block.get("value") or []

        for item in image_values:
            content_url = item.get("contentUrl") or item.get("thumbnailUrl")
            if not content_url:
                continue

            host_page_url = item.get("hostPageUrl") or ""

            # 尝试从 webPages 映射中获取标题
            title = item.get("name") or ""
            if not title and host_page_url:
                title = url_to_title.get(host_page_url, "")
            if not title:
                # 尝试用 hostPageDisplayUrl
                display_url = item.get("hostPageDisplayUrl") or ""
                title = url_to_title.get(display_url, "")

            results.append({
                "title": title or "图片",
                "url": content_url,
                "snippet": item.get("thumbnailUrl") or "",
                "host_page_url": host_page_url,
                "thumbnail_url": item.get("thumbnailUrl"),
            })

        # 3) 错误提示
        if data.get("code") not in (None, 200) and data.get("msg"):
            print(f"API 返回错误: {data.get('msg')}")
        elif not results:
            print("⚠️ 搜索成功但未找到匹配结果，请尝试减少限定的网站或放宽搜索词。")

        return results

# ================= 使用入口 =================

if __name__ == "__main__":
    # ⚠️ 请在此处填入您的真实 API Key
    YOUR_API_KEY = "sk-1e44df1508b04172a8bb161f3a9b2d3d"

    if "sk-xxxx" in YOUR_API_KEY:
        print("❌ 请先在代码中填入您的 API Key")
    else:
        searcher = BochaImageSearcher(YOUR_API_KEY)

        # --- 测试 1: 搜索高清素材 ---
        print("\n>>> 正在搜索素材 (Unsplash, Pexels等)...")
        # 比如搜：赛博朋克 风格
        all_imgs = searcher.search("周杰伦舞台表演 图片", category="all", count=5)
        
        for idx, item in enumerate(all_imgs):
            print(f"[{idx+1}] {item['title']}\n    👉 {item['url']}")
