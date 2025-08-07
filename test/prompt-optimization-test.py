#!/usr/bin/env python3
"""
AI提示词优化测试脚本
测试优化后的提示词是否能解决AI生成HTML时的中断问题
"""

import requests
import json
import time
import sys
import os

# 添加项目根目录到Python路径
sys.path.append(os.path.dirname(os.path.dirname(os.path.abspath(__file__))))

def test_ai_generation(prompt, mode="ui", model="deepseek-ai/DeepSeek-V3"):
    """测试AI生成功能"""
    url = "http://localhost:8000/api/ai/ask-ai"
    headers = {
        "Content-Type": "application/json",
        "X-Session-ID": "prompt-optimization-test"
    }
    data = {
        "prompt": prompt,
        "mode": mode,
        "model": model
    }
    
    print(f"🧪 测试提示词: {prompt}")
    print(f"📡 发送请求到: {url}")
    
    try:
        response = requests.post(url, headers=headers, json=data, stream=True, timeout=60)
        
        if response.status_code != 200:
            print(f"❌ 请求失败: {response.status_code}")
            return None
            
        # 收集流式响应
        full_response = ""
        token_count = 0
        line_count = 0
        has_html_start = False
        has_html_end = False
        has_markdown_blocks = False
        has_explanation = False
        
        print("📥 接收响应...")
        
        for line in response.iter_lines():
            if line:
                line_str = line.decode('utf-8')
                if line_str.startswith('data: '):
                    try:
                        data = json.loads(line_str[6:])
                        content = data.get('content', '')
                        full_response += content
                        token_count += 1
                        
                        # 检查关键指标
                        if '<!DOCTYPE html>' in content or '<html' in content:
                            has_html_start = True
                        if '</html>' in content:
                            has_html_end = True
                        if '```html' in content or '```' in content:
                            has_markdown_blocks = True
                        if any(phrase in content for phrase in ['以下是', '这是一个', '我来为您', '根据您的要求']):
                            has_explanation = True
                            
                    except json.JSONDecodeError:
                        continue
        
        # 计算行数
        line_count = len(full_response.split('\n'))
        
        # 分析结果
        print(f"\n📊 生成结果分析:")
        print(f"   Token数量: {token_count}")
        print(f"   代码行数: {line_count}")
        print(f"   HTML开始标签: {'✅' if has_html_start else '❌'}")
        print(f"   HTML结束标签: {'✅' if has_html_end else '❌'}")
        print(f"   无markdown块: {'✅' if not has_markdown_blocks else '❌'}")
        print(f"   无解释文字: {'✅' if not has_explanation else '❌'}")
        
        # 判断是否成功
        success = (has_html_start and has_html_end and 
                  not has_markdown_blocks and not has_explanation and 
                  line_count <= 350 and token_count <= 8000)
        
        print(f"   整体评估: {'✅ 成功' if success else '❌ 需要改进'}")
        
        return {
            'success': success,
            'token_count': token_count,
            'line_count': line_count,
            'has_html_start': has_html_start,
            'has_html_end': has_html_end,
            'has_markdown_blocks': has_markdown_blocks,
            'has_explanation': has_explanation,
            'content': full_response
        }
        
    except requests.exceptions.Timeout:
        print("❌ 请求超时")
        return None
    except Exception as e:
        print(f"❌ 请求异常: {e}")
        return None

def main():
    """主测试函数"""
    print("🚀 AI提示词优化测试开始")
    print("=" * 50)
    
    # 测试用例
    test_cases = [
        {
            "name": "简单登录页面",
            "prompt": "创建一个简单的用户登录页面",
            "expected_lines": 100
        },
        {
            "name": "企业管理系统",
            "prompt": "生成一个企业管理系统的主页面，包含导航栏、侧边栏、数据统计卡片",
            "expected_lines": 250
        },
        {
            "name": "电商产品页面",
            "prompt": "创建一个电商网站的产品详情页面，包含产品图片、描述、价格、购买按钮",
            "expected_lines": 200
        }
    ]
    
    results = []
    
    for i, test_case in enumerate(test_cases, 1):
        print(f"\n🧪 测试 {i}/{len(test_cases)}: {test_case['name']}")
        print("-" * 30)
        
        result = test_ai_generation(test_case['prompt'])
        
        if result:
            results.append({
                'name': test_case['name'],
                'success': result['success'],
                'token_count': result['token_count'],
                'line_count': result['line_count'],
                'issues': []
            })
            
            # 记录问题
            if not result['has_html_start']:
                results[-1]['issues'].append('缺少HTML开始标签')
            if not result['has_html_end']:
                results[-1]['issues'].append('缺少HTML结束标签')
            if result['has_markdown_blocks']:
                results[-1]['issues'].append('包含markdown代码块')
            if result['has_explanation']:
                results[-1]['issues'].append('包含解释文字')
            if result['line_count'] > 300:
                results[-1]['issues'].append(f'代码行数超限({result["line_count"]}行)')
            if result['token_count'] > 8000:
                results[-1]['issues'].append(f'Token数量超限({result["token_count"]})')
        else:
            results.append({
                'name': test_case['name'],
                'success': False,
                'token_count': 0,
                'line_count': 0,
                'issues': ['请求失败或超时']
            })
        
        # 等待一下避免请求过快
        time.sleep(2)
    
    # 输出总结报告
    print("\n" + "=" * 50)
    print("📋 测试总结报告")
    print("=" * 50)
    
    success_count = sum(1 for r in results if r['success'])
    total_count = len(results)
    
    print(f"总测试数量: {total_count}")
    print(f"成功数量: {success_count}")
    print(f"成功率: {success_count/total_count*100:.1f}%")
    
    print("\n📊 详细结果:")
    for result in results:
        status = "✅" if result['success'] else "❌"
        print(f"{status} {result['name']}")
        print(f"   Token: {result['token_count']}, 行数: {result['line_count']}")
        if result['issues']:
            print(f"   问题: {', '.join(result['issues'])}")
    
    # 给出优化建议
    if success_count < total_count:
        print(f"\n💡 优化建议:")
        all_issues = []
        for result in results:
            all_issues.extend(result['issues'])
        
        issue_counts = {}
        for issue in all_issues:
            issue_counts[issue] = issue_counts.get(issue, 0) + 1
        
        for issue, count in sorted(issue_counts.items(), key=lambda x: x[1], reverse=True):
            print(f"   - {issue} (出现{count}次)")
    else:
        print(f"\n🎉 所有测试通过！提示词优化成功！")

if __name__ == "__main__":
    main()
