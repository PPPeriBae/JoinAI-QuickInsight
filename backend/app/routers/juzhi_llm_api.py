import base64
import hashlib
import hmac
import json
import logging
import time
from datetime import datetime, timezone
from urllib.parse import urlparse
from openai import AsyncOpenAI
import uuid
import os
from dotenv import load_dotenv

# 加载 .env 文件到环境变量（确保 os.getenv 能正确读取）
load_dotenv()

logger = logging.getLogger(__name__)

def getUUID():
    return "".join(str(uuid.uuid4()).split("-"))

def get_signature(host, date, request_line, api_secret):
    if not host:
        raise ValueError("host is empty")
    if not date:
        raise ValueError("date is empty")
    if not request_line:
        raise ValueError("request_line is empty")
    if not api_secret:
        raise ValueError("apiSecret is empty")
    
    signing_str = f"host: {host}\ndate: {date}\n{request_line}"
    logger.debug(f"\n--signing string:---------------------------------------\n{signing_str}\n--signing string:---------------------------------------")
    print(f"\n--signing string:---------------------------------------\n{signing_str}\n--signing string:---------------------------------------")
    try:
        digest = hmac.new(
            api_secret.encode('utf-8'),
            signing_str.encode('utf-8'),
            hashlib.sha256
        ).digest()
        signature = base64.b64encode(digest).decode('utf-8')
        logger.debug(f"Generated signature: {signature}")
        return signature
    except Exception as e:
        logger.error(f"Error generating signature: {str(e)}", exc_info=True)
        raise

def get_client(request_url, api_key, api_secret, model_id, model_source, trace_id):
    try:
        # Generate authorization
        http_method = "POST"
        http_request_url = request_url.replace("ws://", "http://").replace("wss://", "https://")
        api_key_key = "hmac api_key"
        
        parsed_url = urlparse(http_request_url)
        host = parsed_url.hostname
        
        # Generate GMT date string
        date_str = datetime.now(timezone.utc).strftime('%a, %d %b %Y %H:%M:%S GMT')
        
        # Construct request line
        path = parsed_url.path
        request_line = f"{http_method} {path} HTTP/1.1"
        
        # Generate signature
        signature = get_signature(host, date_str, request_line, api_secret)
        
        # Build auth string
        auth_string = (
            f'{api_key_key}=\"{api_key}\", algorithm=\"hmac-sha256\", '
            f'headers=\"host date request-line\", signature=\"{signature}\", '
            f'modelId=\"{model_id}\", modelSource=\"{model_source}\", '
            f'traceId=\"{trace_id}\", host=\"{host}\", '
            f'date=\"{date_str}\", request-line=\"{request_line}\"'
        )
        
        auth_base64 = base64.b64encode(auth_string.encode('utf-8')).decode('utf-8')
        #authorization = f"Bearer {auth_base64}"
        #print(f"authorization的值: {authorization}")
        
        # openAI 
        print(f"base_url的值: {request_url}")
        print(f"api_key的值: {auth_base64}")
        client = AsyncOpenAI(api_key=auth_base64, base_url=request_url)
        logger.info(f"[Creating OpenAI client] URL: {request_url}, Model ID: {model_id}, Host: {host}")
        return client
    except Exception as e:
        logger.error(f"Error creating OpenAI client: {str(e)}", exc_info=True)
        raise

def get_provider_config(model_value: str = "deepseek-chat") -> dict:
    """
    根据模型名称获取provider配置
    
    Args:
        model_value: 模型名称
        
    Returns:
        dict: provider配置
    """
    import os
    
    # 模型配置映射
    models = {
        "DeepSeek-V3": {
            "name": "DeepSeek V3",
            "provider": "local",
            "base_url": "http://172.16.251.142:9060/openapi/flames/api/v1/openai/chat",# os.getenv("DEEPSEEK_V3_BASE_URL", ""),
            "api_key": "BD907C40E98C417EACF1",
            "api_secret": "57AEDFBEBBE94F679BDD0243A638BB67",
            "model_id": "c1eab462-b433-4dcf-87eb-83fea974743b",
        },
        "DeepSeek-R1": {
            "name": "DeepSeek R1",
            "provider": "local",
            "base_url": "http://172.16.251.142:9060/openapi/flames/api/v1/openai/chat",
            "api_key": "BD907C40E98C417EACF1",
            "api_secret": "57AEDFBEBBE94F679BDD0243A638BB67",
            "model_id":"eafbff3b-b65d-4909-bab9-59f3dee1102e",
        },
        "qwen3_coder": {
            "name": "Qwen3 Coder",
            "provider": "local",
            "base_url": "http://172.16.251.142:9060/openapi/flames/api/v1/openai/chat",
            "api_key": "545813E08FD8419E87AC",
            "api_secret": "17702C85E1AD4124A96365ED43DC5501",
            "model_id":"95fbc1f8-fc4a-44ec-a591-3a2149de8942",
        },
        "Qwen3-235B_sort1": {
            "name": "Qwen3 235B",
            "provider": "local",
            "base_url": "http://172.16.251.142:9060/openapi/flames/api/v1/openai/chat",
            "api_key": "545813E08FD8419E87AC",
            "api_secret": "17702C85E1AD4124A96365ED43DC5501",
            "model_id":"fbd95b0d-a225-4228-955b-abb58140091b",
        },
        "Qwen25_VL_72B": {
            "name": "Qwen2.5 VL 72B",
            "provider": "local",
            "base_url": "http://172.16.251.142:9060/openapi/flames/api/v1/openai/chat",
            "api_key": "9C37B06DB9A54784BDE5",
            "api_secret": "7DBCC2AD87994C1A9873E9F984117C1E",
            "model_id": "46f090472d954471900a6a45df3ad34f",
        },
        # ========== 公网 API：SiliconFlow ==========
        "Pro/deepseek-ai/DeepSeek-V3.2-Exp": {
            "name": "DeepSeek V3.2 (SiliconFlow)",
            "provider": "siliconflow",  # 标记为公网 API
            "base_url": os.getenv("SILICONFLOW_BASE_URL", "https://api.siliconflow.cn/v1"),
            "api_key": os.getenv("SILICONFLOW_API_KEY", " "),
            # 公网 API 不需要 api_secret 和 model_id
        },
        "Pro/deepseek-ai/DeepSeek-V3.1-Terminus": {
            "name": "DeepSeek V3.1 Terminus (SiliconFlow)",
            "provider": "siliconflow",
            "base_url": os.getenv("SILICONFLOW_BASE_URL", "https://api.siliconflow.cn/v1"),
            "api_key": os.getenv("SILICONFLOW_API_KEY", " "),
        },
    }

    config = models.get(model_value)
    if not config:
        # 使用默认配置
        print(f"Model {model_value} not found, using default deepseek")
        config = models["DeepSeek-V3"]
    
    return config

def create_openai_client(model_value: str = "Deepseek-V3") -> AsyncOpenAI:
    """创建OpenAI客户端"""
    try:
        config = get_provider_config(model_value)
        logger.info(f"[ASK-AI] Using provider: {config['name']}, baseUrl: {config['base_url']}, model: {model_value}")

        # 判断是公网 API 还是内网 API
        if config.get("provider") == "siliconflow":
            # 公网 API：简单的 Bearer Token 鉴权
            if not config["api_key"]:
                raise ValueError("请在 .env 文件中配置 SILICONFLOW_API_KEY")
            logger.info(f"[SiliconFlow] Creating client with Bearer Token auth")
            client = AsyncOpenAI(
                api_key=config["api_key"],
                base_url=config["base_url"],
            )
            return client
        else:
            # 内网 API：使用 HMAC 签名鉴权
            client = get_client(
                request_url=config["base_url"],
                api_key=config["api_key"],
                api_secret=config["api_secret"],
                model_id=config["model_id"],
                model_source="public",
                trace_id=getUUID()
            )
            return client
    except Exception as e:
        logger.error(f"Error creating OpenAI client for model {model_value}: {str(e)}", exc_info=True)
        raise


async def test_client():
    """测试客户端连接"""
    try:
        model_value = "DeepSeek-V3"
        client = create_openai_client(model_value)

        print("正在测试API连接...")
        response = await client.chat.completions.create(
            model="DeepSeek-V3",
            messages=[
                {"role": "user", "content": "你好"},
            ],
            stream=False
        )

        print("✅ API调用成功!")
        print(f"响应内容: {response}")
        return response

    except Exception as e:
        print(f"❌ API调用失败: {str(e)}", exc_info=True)
        return None

if __name__ == "__main__":
    import asyncio

    a = os.getenv("DEEPSEEK_V3_BASE_URL", "")
    print(f"环境变量 DEEPSEEK_V3_BASE_URL: {a}")

    # 运行异步测试
    asyncio.run(test_client())

