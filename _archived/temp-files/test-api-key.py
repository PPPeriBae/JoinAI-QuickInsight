#!/usr/bin/env python3
"""
测试SiliconFlow API Key的有效性
"""
import asyncio
import aiohttp
import json

async def test_siliconflow_api():
    """测试SiliconFlow API"""
    
    api_key = "sk-adlggdsflxrcoaqzpclvowqrevpdwxidyiiiweuzhylxuaqq"
    base_url = "https://api.siliconflow.cn/v1"
    model = "deepseek-ai/DeepSeek-V3"
    
    headers = {
        "Content-Type": "application/json",
        "Authorization": f"Bearer {api_key}"
    }
    
    data = {
        "model": model,
        "messages": [
            {"role": "user", "content": "Hello, test message"}
        ],
        "max_tokens": 10,
        "stream": False
    }
    
    print(f"🔑 测试API Key: {api_key[:20]}...")
    print(f"🌐 API地址: {base_url}")
    print(f"🤖 模型: {model}")
    print()
    
    try:
        async with aiohttp.ClientSession() as session:
            async with session.post(
                f"{base_url}/chat/completions",
                headers=headers,
                json=data,
                timeout=aiohttp.ClientTimeout(total=30)
            ) as response:
                
                print(f"📊 HTTP状态码: {response.status}")
                print(f"📋 响应头: {dict(response.headers)}")
                
                response_text = await response.text()
                print(f"📄 响应内容: {response_text}")
                
                if response.status == 200:
                    print("✅ API Key有效，调用成功！")
                    try:
                        response_json = json.loads(response_text)
                        if "choices" in response_json:
                            content = response_json["choices"][0]["message"]["content"]
                            print(f"🤖 AI回复: {content}")
                    except:
                        pass
                elif response.status == 401:
                    print("❌ API Key无效或已过期 (401 Unauthorized)")
                elif response.status == 403:
                    print("❌ API Key权限不足 (403 Forbidden)")
                elif response.status == 429:
                    print("⚠️ API调用频率限制 (429 Too Many Requests)")
                else:
                    print(f"❌ API调用失败 (HTTP {response.status})")
                    
    except asyncio.TimeoutError:
        print("⏰ API调用超时")
    except Exception as e:
        print(f"💥 API调用异常: {str(e)}")

if __name__ == "__main__":
    asyncio.run(test_siliconflow_api())
