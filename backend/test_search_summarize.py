#!/usr/bin/env python3
"""
测试搜索总结API
用于验证 /search_and_summarize 端点的功能
"""

import asyncio
import json
import time
from pathlib import Path
import httpx


BASE_URL = "http://localhost:8079"
API_ENDPOINT = f"{BASE_URL}/agentV2/general-agent/vibe-coding/backend/api/chat/search_and_summarize_juzhi"


async def test_non_stream_request(query: str, model: str = "DeepSeek-V3"):
    """测试非流式请求"""
    print(f"\n{'='*80}")
    print(f"测试非流式请求")
    print(f"Query: {query}")
    print(f"Model: {model}")
    print(f"{'='*80}\n")
    
    request_data = {
        "query": query,
        "model": model,
        "temperature": 0.7,
        "top_k": 10,
        "target_words": 2000,
        "stream": False
    }
    
    start_time = time.time()
    
    async with httpx.AsyncClient(timeout=120.0) as client:
        try:
            response = await client.post(API_ENDPOINT, json=request_data)
            response.raise_for_status()
            
            result = response.json()
            elapsed = time.time() - start_time
            
            print(f"✅ 请求成功！耗时: {elapsed:.2f}秒\n")
            print(f"📊 统计信息:")
            print(f"  - 搜索结果数: {result['search_results']['count']}")
            print(f"  - 图片数量: {result.get('image_count', 0)}")
            if result.get("images"):
                print(f"  - 图片示例: {result['images'][:2]}")
            print(f"  - 生成字数: {result['word_count']}")
            print(f"  - 生成耗时: {result['generation_time_ms']:.2f}ms")
            print(f"  - 完成原因: {result['finish_reason']}\n")
            
            # 占位符替换（如果后端未替换完毕）
            markdown_content = result['markdown_content']
            images = result.get("images") or []
            if "IMAGE_PLACEHOLDER_" in markdown_content and images:
                for idx, img in enumerate(images[:2], start=1):
                    url = img.get("url")
                    if url:
                        markdown_content = markdown_content.replace(f"IMAGE_PLACEHOLDER_{idx}", url, 1)
                print("🖼️ 已在本地预览中替换图片占位符")

            # 保存Markdown内容
            output_dir = Path(__file__).parent / "test_output"
            output_dir.mkdir(exist_ok=True)
            
            timestamp = time.strftime("%Y%m%d_%H%M%S")
            output_file = output_dir / f"summary_{timestamp}.md"
            
            with open(output_file, "w", encoding="utf-8") as f:
                # f.write(f"# 搜索总结测试结果\n\n")
                # f.write(f"**查询**: {query}\n\n")
                # f.write(f"**生成时间**: {time.strftime('%Y-%m-%d %H:%M:%S')}\n\n")
                # f.write(f"**字数**: {result['word_count']}\n\n")
                # f.write(f"---\n\n")
                f.write(markdown_content)
            
            print(f"📄 Markdown内容已保存到: {output_file}\n")
            
            # 显示前500字符的预览
            preview = markdown_content[:500]
            print(f"📝 内容预览（前500字符）:")
            print(f"{'-'*80}")
            print(preview)
            if len(markdown_content) > 500:
                print(f"\n... (还有 {len(markdown_content) - 500} 字符)")
            print(f"{'-'*80}\n")
            
            return result
            
        except httpx.HTTPError as e:
            print(f"❌ HTTP请求失败: {e}")
            if hasattr(e, 'response') and e.response is not None:
                print(f"响应内容: {e.response.text}")
            return None
        except Exception as e:
            print(f"❌ 发生错误: {e}")
            return None


async def test_stream_request(query: str, model: str = "DeepSeek-V3"):
    """测试流式请求"""
    print(f"\n{'='*80}")
    print(f"测试流式请求")
    print(f"Query: {query}")
    print(f"Model: {model}")
    print(f"{'='*80}\n")
    
    request_data = {
        "query": query,
        "model": model,
        "temperature": 0.7,
        "top_k": 10,
        "target_words": 2000,
        "stream": True
    }
    
    start_time = time.time()
    full_content = ""
    
    async with httpx.AsyncClient(timeout=120.0) as client:
        try:
            async with client.stream("POST", API_ENDPOINT, json=request_data) as response:
                response.raise_for_status()
                
                print(f"🔄 开始接收流式数据...\n")
                
                async for line in response.aiter_lines():
                    if not line.strip() or not line.startswith("data: "):
                        continue
                    
                    try:
                        data_str = line[6:]  # 移除 "data: " 前缀
                        data = json.loads(data_str)
                        stage = data.get("stage")
                        
                        if stage == "search":
                            print(f"📊 搜索完成: 找到 {data.get('source_count', 0)} 个来源")

                        elif stage == "image_ready":
                            imgs = data.get("images") or []
                            print(f"🖼️ 图片就绪: {data.get('image_count', 0)} 张，示例: {imgs}")
                        
                        elif stage == "generating":
                            print(f"✍️  {data.get('message', '生成中...')}\n")
                        
                        elif stage == "content":
                            content = data.get("content", "")
                            full_content += content
                            # 实时显示（每100字符换行一次，避免刷屏）
                            print(content, end="", flush=True)
                        
                        elif stage == "done":
                            elapsed = time.time() - start_time
                            print(f"\n\n✅ 生成完成！")
                            print(f"  - 总字数: {data.get('word_count', 0)}")
                            print(f"  - 生成耗时: {data.get('generation_time_ms', 0):.2f}ms")
                            print(f"  - 总耗时: {elapsed:.2f}秒")
                            print(f"  - 完成原因: {data.get('finish_reason', 'unknown')}\n")
                        
                        elif stage == "error":
                            print(f"\n❌ 生成失败: {data.get('message', 'Unknown error')}")
                            return None
                    
                    except json.JSONDecodeError:
                        continue
                
                # 保存内容
                if full_content:
                    output_dir = Path(__file__).parent / "test_output"
                    output_dir.mkdir(exist_ok=True)
                    
                    timestamp = time.strftime("%Y%m%d_%H%M%S")
                    output_file = output_dir / f"summary_stream_{timestamp}.md"
                    
                    with open(output_file, "w", encoding="utf-8") as f:
                        # f.write(f"# 搜索总结测试结果（流式）\n\n")
                        # f.write(f"**查询**: {query}\n\n")
                        # f.write(f"**生成时间**: {time.strftime('%Y-%m-%d %H:%M:%S')}\n\n")
                        # f.write(f"---\n\n")
                        f.write(full_content)
                    
                    print(f"📄 Markdown内容已保存到: {output_file}\n")
                
                return full_content
                
        except httpx.HTTPError as e:
            print(f"❌ HTTP请求失败: {e}")
            if hasattr(e, 'response') and e.response is not None:
                print(f"响应内容: {e.response.text}")
            return None
        except Exception as e:
            print(f"❌ 发生错误: {e}")
            return None


async def main():
    """主测试函数"""
    print("\n" + "="*80)
    print("🚀 搜索总结API测试工具")
    print("="*80)
    
    # 测试用例
    test_cases = [
        {
            "name": "川剧变脸测试",
            "query": "川剧变脸的历史和技艺",
            "model": "Qwen/Qwen2.5-VL-72B-Instruct"
        },
        {
            "name": "人工智能应用测试",
            "query": "人工智能在医疗领域的应用",
            "model": "deepseek-ai/DeepSeek-V3.1-Terminus"
        },
        {
            "name": "技术趋势测试",
            "query": "2024年Web开发技术趋势",
            "model": "zai-org/GLM-4.6"
        }
    ]
    
    print("\n📋 可用测试用例:")
    for idx, case in enumerate(test_cases, 1):
        print(f"  {idx}. {case['name']} - \"{case['query']}\"")
    print(f"  0. 自定义查询")
    
    try:
        choice = input("\n请选择测试用例 (0-3): ").strip()
        choice_idx = int(choice)
        
        if choice_idx == 0:
            custom_query = input("请输入查询内容: ").strip()
            if not custom_query:
                print("❌ 查询内容不能为空")
                return
            test_query = custom_query
            test_model = "Qwen/Qwen2.5-VL-72B-Instruct"
        elif 1 <= choice_idx <= len(test_cases):
            case = test_cases[choice_idx - 1]
            test_query = case["query"]
            test_model = case["model"]
        else:
            print("❌ 无效的选择")
            return
        
        mode = input("\n选择测试模式 (1=非流式, 2=流式, 3=两者都测): ").strip()
        
        if mode == "1":
            await test_non_stream_request(test_query, test_model)
        elif mode == "2":
            await test_stream_request(test_query, test_model)
        elif mode == "3":
            await test_non_stream_request(test_query, test_model)
            print("\n" + "="*80 + "\n")
            await test_stream_request(test_query, test_model)
        else:
            print("❌ 无效的模式选择")
            return
        
        print("\n" + "="*80)
        print("✅ 测试完成！")
        print("="*80 + "\n")
        
    except KeyboardInterrupt:
        print("\n\n⚠️  测试已取消")
    except ValueError:
        print("\n❌ 请输入有效的数字")
    except Exception as e:
        print(f"\n❌ 测试过程中发生错误: {e}")


if __name__ == "__main__":
    asyncio.run(main())

