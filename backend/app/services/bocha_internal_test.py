import argparse
import asyncio
import json

from .bocha_internal_search import (
    BochaInternalSearchClient,
    BochaInternalSearchConfig,
)


def parse_args():
    parser = argparse.ArgumentParser(
        description="Bocha Internal Search PROD CLI Test"
    )

    # ===== prod 连接参数 =====
    parser.add_argument("--app-key", required=False,default="3a35abbfd5d9e14df4ebec7159585834", help="app_key")
    parser.add_argument("--app-id", required=False,default="bocsever", help="app_id")
    parser.add_argument("--url", required=False,default="http://172.21.153.58:9050/boc-sever/v1", help="url") # http://10.255.131.60:9062
    parser.add_argument("--timeout", type=int, default=60, help="请求超时（秒）")

    # ===== 搜索参数 =====
    parser.add_argument("--query", required=False,default="智能体", help="搜索 query")
    parser.add_argument(
        "--freshness",
        default="noLimit",
        choices=["noLimit", "day", "week", "month", "year"],
        help="时间范围"
    )
    parser.add_argument("--count", type=int, default=10, help="返回条数")
    parser.add_argument(
        "--answer",
        action="store_true",
        help="是否返回 answer（不传则 false）"
    )

    # ===== 输出控制 =====
    parser.add_argument(
        "--summary",
        action="store_true",
        help="仅打印摘要信息"
    )

    return parser.parse_args()


async def main():
    args = parse_args()

    client = BochaInternalSearchClient(
        BochaInternalSearchConfig(
            app_key=args.app_key,
            app_id=args.app_id,
            url=args.url,
            timeout=args.timeout,
        )
    )

    try:
        print("🚀 开始 bocha_internal_search prod CLI 测试 ...")

        resp = await client.search(
            query=args.query,
            freshness=args.freshness,
            count=args.count,
            answer=args.answer,
        )

        if args.summary:
            data = resp.get("data") or resp
            web_pages = (data.get("webPages") or {}).get("value", [])
            images = (data.get("images") or {}).get("value", [])
            answer = data.get("answer")

            print("\n===== SUMMARY =====")
            print(f"webPages: {len(web_pages)}")
            if web_pages:
                print("Top1 title:", web_pages[0].get("name"))
                print("Top1 url  :", web_pages[0].get("url"))

            print(f"images: {len(images)}")
            if answer:
                if isinstance(answer, str):
                    print("answer:", answer[:300])
                elif isinstance(answer, dict):
                    print("answer:", (answer.get("text") or "")[:300])
            print("===================\n")
        else:
            print("✅ 请求成功，完整响应：")
            print(json.dumps(resp, ensure_ascii=False, indent=2))

    finally:
        await client.close()


if __name__ == "__main__":
    asyncio.run(main())


# cd backend 
# python -m app.services.bocha_internal_test

# python test_bocha_internal_prod_cli.py \
#   --app-key YOUR_APP_KEY \
#   --app-id YOUR_APP_ID \
#   --url http://10.xx.xx.xx:xxxx/xxx \
#   --query "你好，帮我查一下资料"