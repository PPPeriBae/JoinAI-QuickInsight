#!/usr/bin/env python3
"""
快速AI提示词优化验证脚本
"""

import requests
import json

def quick_test():
    """快速测试AI生成效果"""
    url = "http://localhost:8000/api/ai/ask-ai"
    headers = {
        "Content-Type": "application/json",
        "X-Session-ID": "quick-test"
    }
    data = {
        "prompt": "创建一个简单的登录页面",
        "mode": "ui",
        "model": "deepseek-ai/DeepSeek-V3"
    }
    
    print("🧪 快速测试AI生成优化效果...")
    
    try:
        response = requests.post(url, headers=headers, json=data, stream=True, timeout=30)
        
        if response.status_code != 200:
            print(f"❌ 请求失败: {response.status_code}")
            return
            
        # 收集前100个tokens
        content_parts = []
        token_count = 0
        
        for line in response.iter_lines():
            if line and token_count < 100:
                line_str = line.decode('utf-8')
                if line_str.startswith('data: '):
                    try:
                        data = json.loads(line_str[6:])
                        content = data.get('content', '')
                        content_parts.append(content)
                        token_count += 1
                    except json.JSONDecodeError:
                        continue
            else:
                break
        
        # 分析前100个tokens
        first_100_tokens = ''.join(content_parts)
        
        print(f"📊 前100个tokens分析:")
        print(f"   内容预览: {first_100_tokens[:200]}...")
        
        # 检查关键指标
        has_doctype = '<!DOCTYPE html>' in first_100_tokens
        has_explanation = any(phrase in first_100_tokens for phrase in ['以下是', '这是一个', '我来为您', '根据您的要求'])
        has_markdown = '```html' in first_100_tokens or '```' in first_100_tokens
        
        print(f"   ✅ 直接HTML输出: {'是' if has_doctype else '否'}")
        print(f"   ✅ 无解释文字: {'是' if not has_explanation else '否'}")
        print(f"   ✅ 无markdown块: {'是' if not has_markdown else '否'}")
        
        success = has_doctype and not has_explanation and not has_markdown
        print(f"   🎯 优化效果: {'✅ 成功' if success else '❌ 需要改进'}")
        
    except Exception as e:
        print(f"❌ 测试异常: {e}")

if __name__ == "__main__":
    quick_test()
