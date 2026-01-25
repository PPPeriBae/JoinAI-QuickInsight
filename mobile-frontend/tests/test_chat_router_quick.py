#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Chat Router 快速测试脚本
用于快速验证接口基本功能
"""

import requests
import json
import time

# 基础配置 - 请根据实际情况修改
BASE_URL = "http://localhost:8000"
API_PREFIX = "/api/v1"

# 测试用户
TEST_STAFF_CODE = "test_user_123"
AUTH_HEADER = f"Bearer {TEST_STAFF_CODE}"

def generate_message_id():
    """生成消息ID"""
    return str(int(time.time() * 1000))

def test_basic_chat():
    """基本聊天测试"""
    print("=== 基本聊天测试 ===")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    message_id = generate_message_id()
    
    data = {
        "query": "你好，请帮我生成一份简单的报告",
        "mode": "report",
        "model": "qwen-max",
        "message_id": message_id,
        "use_search": True,
        "search_type": "ai"
    }
    
    headers = {"Authorization": AUTH_HEADER}
    
    try:
        print(f"请求: POST {url}")
        print(f"数据: {json.dumps(data, ensure_ascii=False, indent=2)}")
        
        response = requests.post(url, data=data, headers=headers, stream=True)
        
        print(f"状态码: {response.status_code}")
        
        if response.status_code == 200:
            print("✓ 请求成功，收到流式响应:")
            for i, line in enumerate(response.iter_lines()):
                if line and i < 5:  # 只显示前5行
                    print(f"  {line.decode('utf-8')[:100]}...")
            return True
        else:
            print(f"✗ 请求失败: {response.text}")
            return False
            
    except Exception as e:
        print(f"✗ 异常: {str(e)}")
        return False

def test_deepinsight():
    """深度洞察测试"""
    print("\n=== 深度洞察测试 ===")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    message_id = generate_message_id()
    
    data = {
        "query": "研究人工智能的发展趋势",
        "mode": "deepinsight",
        "model": "qwen-max",
        "message_id": message_id
    }
    
    headers = {"Authorization": AUTH_HEADER}
    
    try:
        print(f"请求: POST {url}")
        print(f"数据: {json.dumps(data, ensure_ascii=False, indent=2)}")
        
        response = requests.post(url, data=data, headers=headers)
        
        print(f"状态码: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            print(f"✓ 请求成功: {json.dumps(result, ensure_ascii=False, indent=2)}")
            return True
        else:
            print(f"✗ 请求失败: {response.text}")
            return False
            
    except Exception as e:
        print(f"✗ 异常: {str(e)}")
        return False

def test_chat_history():
    """聊天历史测试"""
    print("\n=== 聊天历史测试 ===")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    params = {"staff_code": TEST_STAFF_CODE}
    headers = {"Authorization": AUTH_HEADER}
    
    try:
        print(f"请求: GET {url}")
        print(f"参数: {json.dumps(params, ensure_ascii=False, indent=2)}")
        
        response = requests.get(url, params=params, headers=headers)
        
        print(f"状态码: {response.status_code}")
        
        if response.status_code == 200:
            result = response.json()
            messages = result.get('data', [])
            print(f"✓ 请求成功，获取到 {len(messages)} 条消息")
            return True
        else:
            print(f"✗ 请求失败: {response.text}")
            return False
            
    except Exception as e:
        print(f"✗ 异常: {str(e)}")
        return False

def test_unauthorized():
    """未授权测试"""
    print("\n=== 未授权测试 ===")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    data = {
        "query": "测试未授权访问",
        "mode": "report",
        "message_id": generate_message_id()
    }
    
    # 不设置Authorization头
    try:
        response = requests.post(url, data=data)
        
        print(f"状态码: {response.status_code}")
        
        if response.status_code == 401:
            print("✓ 正确返回401未授权")
            return True
        else:
            print(f"✗ 期望401，实际: {response.status_code}")
            return False
            
    except Exception as e:
        print(f"✗ 异常: {str(e)}")
        return False

def main():
    """主函数"""
    print("Chat Router 快速测试")
    print(f"服务地址: {BASE_URL}{API_PREFIX}")
    print(f"测试用户: {TEST_STAFF_CODE}")
    print("-" * 50)
    
    # 测试列表
    tests = [
        ("基本聊天", test_basic_chat),
        ("深度洞察", test_deepinsight),
        ("聊天历史", test_chat_history),
        ("未授权访问", test_unauthorized)
    ]
    
    passed = 0
    total = len(tests)
    
    for test_name, test_func in tests:
        try:
            if test_func():
                passed += 1
            print("-" * 50)
        except Exception as e:
            print(f"测试 '{test_name}' 异常: {str(e)}")
            print("-" * 50)
    
    print(f"\n测试结果: {passed}/{total} 通过")
    
    if passed == total:
        print("🎉 所有测试通过!")
    else:
        print(f"⚠️  {total - passed} 个测试失败")

if __name__ == "__main__":
    # 检查服务是否可用
    try:
        response = requests.get(f"{BASE_URL}/docs", timeout=5)
        if response.status_code == 200:
            print("✓ 服务运行正常")
            main()
        else:
            print(f"⚠️ 服务状态异常: {response.status_code}")
    except requests.exceptions.ConnectionError:
        print(f"❌ 无法连接到服务: {BASE_URL}")
        print("请确保服务正在运行")
    except Exception as e:
        print(f"❌ 连接测试失败: {str(e)}")