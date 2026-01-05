import argparse
import base64
import hashlib
import hmac
import logging
import os
import uuid
import asyncio
from datetime import datetime, timezone
from urllib.parse import urlparse

from openai import AsyncOpenAI

logger = logging.getLogger(__name__)
logging.basicConfig(level=logging.INFO)


def get_uuid() -> str:
    return uuid.uuid4().hex


def get_signature(host: str, date: str, request_line: str, api_secret: str) -> str:
    if not host:
        raise ValueError("host is empty")
    if not date:
        raise ValueError("date is empty")
    if not request_line:
        raise ValueError("request_line is empty")
    if not api_secret:
        raise ValueError("api_secret is empty")

    signing_str = f"host: {host}\ndate: {date}\n{request_line}"
    logger.debug("Signing string:\n%s", signing_str)

    digest = hmac.new(
        api_secret.encode("utf-8"),
        signing_str.encode("utf-8"),
        hashlib.sha256,
    ).digest()
    return base64.b64encode(digest).decode("utf-8")


def build_auth_base64(
    request_url: str,
    api_key: str,
    api_secret: str,
    model_id: str,
    model_source: str,
    trace_id: str,
) -> str:
    http_method = "POST"
    http_request_url = request_url.replace("ws://", "http://").replace("wss://", "https://")
    parsed_url = urlparse(http_request_url)
    host = parsed_url.hostname

    date_str = datetime.now(timezone.utc).strftime("%a, %d %b %Y %H:%M:%S GMT")
    path = parsed_url.path
    request_line = f"{http_method} {path} HTTP/1.1"

    signature = get_signature(host, date_str, request_line, api_secret)

    api_key_key = "hmac api_key"
    auth_string = (
        f'{api_key_key}="{api_key}", algorithm="hmac-sha256", '
        f'headers="host date request-line", signature="{signature}", '
        f'modelId="{model_id}", modelSource="{model_source}", '
        f'traceId="{trace_id}", host="{host}", '
        f'date="{date_str}", request-line="{request_line}"'
    )

    return base64.b64encode(auth_string.encode("utf-8")).decode("utf-8")


def create_openai_client_from_config(cfg: dict) -> AsyncOpenAI:
    auth_base64 = build_auth_base64(
        request_url=cfg["base_url"],
        api_key=cfg["api_key"],
        api_secret=cfg["api_secret"],
        model_id=cfg["model_id"],
        model_source=cfg.get("model_source", "public"),
        trace_id=cfg.get("trace_id", get_uuid()),
    )

    logger.info("[Creating OpenAI client] base_url=%s model_name=%s", cfg["base_url"], cfg["model_name"])
    return AsyncOpenAI(api_key=auth_base64, base_url=cfg["base_url"])


def prompt_input(prompt: str, default: str | None = None, secret: bool = False) -> str:
    # 不用 getpass，避免有些运行环境没有 TTY；你也可以改成 getpass.getpass
    suffix = f" (默认: {default})" if default else ""
    val = input(f"{prompt}{suffix}: ").strip()
    return val if val else (default or "")


def load_config_interactive() -> dict:
    print("\n=== 控制台输入配置（回车使用默认值）===")

    # 你给的 DeepSeek-V3 默认值直接放这里
    model_name = prompt_input("model_name", "DeepSeek-V3")
    base_url = prompt_input("base_url", "http://10.255.131.60:9062/openapi/flames/api/v1/openai/chat")
    api_key = prompt_input("api_key", "BD907C40E98C417EACF1")
    api_secret = prompt_input("api_secret", "57AEDFBEBBE94F679BDD0243A638BB67")
    model_id = prompt_input("model_id", "c1eab462-b433-4dcf-87eb-83fea974743b")
    model_source = prompt_input("model_source", "public")

    return {
        "model_name": model_name,
        "base_url": base_url,
        "api_key": api_key,
        "api_secret": api_secret,
        "model_id": model_id,
        "model_source": model_source,
        "trace_id": get_uuid(),
    }


def load_config_from_args() -> dict:
    parser = argparse.ArgumentParser(description="Console configurable OpenAI-compatible client (HMAC auth).")
    parser.add_argument("--interactive", action="store_true", help="use interactive prompts")
    parser.add_argument("--model-name", default=os.getenv("MODEL_NAME", "DeepSeek-V3"))
    parser.add_argument("--base-url", default=os.getenv("BASE_URL", "http://10.255.131.60:9062/openapi/flames/api/v1/openai/chat"))
    parser.add_argument("--api-key", default=os.getenv("API_KEY", "BD907C40E98C417EACF1"))
    parser.add_argument("--api-secret", default=os.getenv("API_SECRET", "57AEDFBEBBE94F679BDD0243A638BB67"))
    parser.add_argument("--model-id", default=os.getenv("MODEL_ID", "c1eab462-b433-4dcf-87eb-83fea974743"))
    parser.add_argument("--model-source", default=os.getenv("MODEL_SOURCE", "public"))
    parser.add_argument("--prompt", default="你好", help="test prompt")
    args = parser.parse_args()

    if args.interactive:
        cfg = load_config_interactive()
        cfg["prompt"] = args.prompt
        return cfg

    # 非交互模式：如果环境变量/参数没提供关键项，就给出更明确的报错
    missing = []
    if not args.api_key:
        missing.append("api_key(--api-key 或环境变量 API_KEY)")
    if not args.api_secret:
        missing.append("api_secret(--api-secret 或环境变量 API_SECRET)")
    if not args.model_id:
        missing.append("model_id(--model-id 或环境变量 MODEL_ID)")
    if missing:
        raise SystemExit("缺少必要配置: " + ", ".join(missing) + "。或者使用 --interactive 交互输入。")

    return {
        "model_name": args.model_name,
        "base_url": args.base_url,
        "api_key": args.api_key,
        "api_secret": args.api_secret,
        "model_id": args.model_id,
        "model_source": args.model_source,
        "trace_id": get_uuid(),
        "prompt": args.prompt,
    }


async def test_client(cfg: dict):
    client = create_openai_client_from_config(cfg)

    print("\n正在测试API连接...")
    response = await client.chat.completions.create(
        model=cfg["model_name"],
        messages=[{"role": "user", "content": cfg.get("prompt", "你好")}],
        stream=False,
    )
    print("✅ API调用成功!")
    print(f"响应内容: {response}")
    return response


def main():
    cfg = load_config_from_args()
    asyncio.run(test_client(cfg))


if __name__ == "__main__":
    main()

# cd backend
# python -m app.routers.juzhi_llm_test --interactive 