import asyncio
import json

from bocha_internal_search import (
    BochaInternalSearchClient,
    BochaInternalSearchConfig,
)

# =========================
# ✅ prod 固定配置（直接改这里）
# =========================
APP_KEY = "YOUR_APP_KEY"
APP_ID = "YOUR_APP_ID"
URL = "http://10.xx.xx.xx:xxxx/xxx"   # 盘智内网 prod 地址
TIMEOUT = 30

QUERY = "你好，帮我查一下相关资料"
FRESHNESS = "noLimit"   # noLimit | day | week | month | year
COUNT = 10
ANSWER = True
# =========================


async def main():
    client = BochaInternalSearchClient(
        BochaInternalSearchConfig(
            app_key=APP_KEY,
            app_id=APP_ID,
            url=URL,
            timeout=TIMEOUT,
        )
    )

    try:
        print("🚀 开始 prod(内网盘智) 搜索测试 ...")

        resp = await client.search(
            query=QUERY,
            freshness=FRESHNESS,
            count=COUNT,
            answer=ANSWER,
        )

        print("✅ 请求成功，完整响应：")
        print(json.dumps(resp, ensure_ascii=False, indent=2))

        # ===== 可选：简单摘要 =====
        data = resp.get("data") or resp
        web_pages = (data.get("webPages") or {}).get("value", [])
        print(f"\n🔎 webPages 数量: {len(web_pages)}")
        if web_pages:
            print("Top1 title:", web_pages[0].get("name"))
            print("Top1 url  :", web_pages[0].get("url"))

    finally:
        await client.close()


if __name__ == "__main__":
    asyncio.run(main())