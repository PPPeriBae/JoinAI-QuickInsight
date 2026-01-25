#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
Chat Router 接口测试脚本
用于测试统一聊天接口和DeepInsight相关接口
"""

import requests
import json
import time
import uuid
from typing import Dict, Any, Optional
from pathlib import Path

# 基础配置
BASE_URL = "http://localhost:8000"
API_PREFIX = "/api/v1"

# 测试用户配置
TEST_STAFF_CODE = "test_user_123"
AUTH_HEADER = f"Bearer {TEST_STAFF_CODE}"

# 颜色输出配置
class Colors:
    GREEN = '\033[92m'
    RED = '\033[91m'
    YELLOW = '\033[93m'
    BLUE = '\033[94m'
    RESET = '\033[0m'

def print_test_header(test_name: str):
    """打印测试头部信息"""
    print(f"\n{Colors.BLUE}{'='*60}")
    print(f"测试: {test_name}")
    print(f"{'='*60}{Colors.RESET}")

def print_test_result(test_name: str, success: bool, message: str = ""):
    """打印测试结果"""
    status = f"{Colors.GREEN}✓ 通过" if success else f"{Colors.RED}✗ 失败"
    print(f"{status}{Colors.RESET} - {test_name}")
    if message:
        print(f"  详情: {message}")

def generate_message_id() -> str:
    """生成消息ID"""
    return str(int(time.time() * 1000))

def test_chat_report_mode():
    """测试报告生成模式"""
    print_test_header("报告生成模式测试")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    message_id = generate_message_id()
    
    data = {
        "query": "请帮我生成一份关于人工智能发展趋势的报告",
        "mode": "report",
        "model": "qwen-max",
        "message_id": message_id,
        "use_search": True,
        "search_type": "ai"
    }
    
    headers = {
        "Authorization": AUTH_HEADER
    }
    
    try:
        print(f"请求URL: {url}")
        print(f"请求数据: {json.dumps(data, ensure_ascii=False, indent=2)}")
        
        response = requests.post(url, data=data, headers=headers, stream=True)
        
        print(f"响应状态码: {response.status_code}")
        
        if response.status_code == 200:
            # 处理SSE流式响应
            print("收到流式响应:")
            for i, line in enumerate(response.iter_lines()):
                if line:
                    line_str = line.decode('utf-8')
                    if line_str.startswith('data: '):
                        try:
                            data_json = json.loads(line_str[6:])  # 去掉 'data: ' 前缀
                            print(f"  事件 {i+1}: {json.dumps(data_json, ensure_ascii=False)[:200]}...")
                        except json.JSONDecodeError:
                            print(f"  原始数据: {line_str[:200]}...")
                    
                    # 限制输出行数
                    if i >= 10:
                        print("  ... (更多事件)")
                        break
            
            print_test_result("报告生成模式", True, f"状态码: {response.status_code}")
            return True
        else:
            error_text = response.text
            print_test_result("报告生成模式", False, f"状态码: {response.status_code}, 错误: {error_text}")
            return False
            
    except Exception as e:
        print_test_result("报告生成模式", False, f"异常: {str(e)}")
        return False

def test_chat_deepinsight_mode():
    """测试深度洞察模式"""
    print_test_header("深度洞察模式测试")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    message_id = generate_message_id()
    
    # DeepInsight 模式的 metadata
    metadata = {
        "project_id": str(uuid.uuid4()),
        "task_type": "research",
        "max_iterations": 5
    }
    
    data = {
        "query": "请帮我研究一下智能体技术的发展现状和趋势",
        "mode": "deepinsight",
        "model": "qwen-max",
        "message_id": message_id,
        "metadata": json.dumps(metadata)
    }
    
    headers = {
        "Authorization": AUTH_HEADER
    }
    
    try:
        print(f"请求URL: {url}")
        print(f"请求数据: {json.dumps(data, ensure_ascii=False, indent=2)}")
        
        response = requests.post(url, data=data, headers=headers)
        
        print(f"响应状态码: {response.status_code}")
        
        if response.status_code == 200:
            response_data = response.json()
            print(f"响应数据: {json.dumps(response_data, ensure_ascii=False, indent=2)}")
            print_test_result("深度洞察模式", True, f"状态码: {response.status_code}")
            return True
        else:
            error_text = response.text
            print_test_result("深度洞察模式", False, f"状态码: {response.status_code}, 错误: {error_text}")
            return False
            
    except Exception as e:
        print_test_result("深度洞察模式", False, f"异常: {str(e)}")
        return False

def test_chat_with_file():
    """测试文件上传功能"""
    print_test_header("文件上传测试")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    message_id = generate_message_id()
    
    # 创建一个测试文件
    test_file_content = "这是一个测试文件内容，用于测试文件上传功能。"
    test_file_path = Path("/tmp/test_upload.txt")
    
    try:
        with open(test_file_path, 'w', encoding='utf-8') as f:
            f.write(test_file_content)
        
        data = {
            "query": "请分析这个文件的内容",
            "mode": "report",
            "model": "qwen-max",
            "message_id": message_id,
            "use_search": False
        }
        
        headers = {
            "Authorization": AUTH_HEADER
        }
        
        # 准备文件
        with open(test_file_path, 'rb') as f:
            files = {
                'file': ('test_upload.txt', f, 'text/plain')
            }
            
            print(f"请求URL: {url}")
            print(f"请求数据: {json.dumps(data, ensure_ascii=False, indent=2)}")
            
            response = requests.post(url, data=data, files=files, headers=headers)
            
            print(f"响应状态码: {response.status_code}")
            
            if response.status_code == 200:
                print_test_result("文件上传", True, f"状态码: {response.status_code}")
                return True
            else:
                error_text = response.text
                print_test_result("文件上传", False, f"状态码: {response.status_code}, 错误: {error_text}")
                return False
                
    except Exception as e:
        print_test_result("文件上传", False, f"异常: {str(e)}")
        return False
    finally:
        # 清理测试文件
        if test_file_path.exists():
            test_file_path.unlink()

def test_get_chat_history():
    """测试获取聊天历史"""
    print_test_header("获取聊天历史测试")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    params = {
        "staff_code": TEST_STAFF_CODE
    }
    
    headers = {
        "Authorization": AUTH_HEADER
    }
    
    try:
        print(f"请求URL: {url}")
        print(f"请求参数: {json.dumps(params, ensure_ascii=False, indent=2)}")
        
        response = requests.get(url, params=params, headers=headers)
        
        print(f"响应状态码: {response.status_code}")
        
        if response.status_code == 200:
            response_data = response.json()
            print(f"响应数据: {json.dumps(response_data, ensure_ascii=False, indent=2)}")
            
            # 检查响应结构
            if "code" in response_data and response_data["code"] == 200:
                print_test_result("获取聊天历史", True, f"获取到 {len(response_data.get('data', []))} 条消息")
                return True
            else:
                print_test_result("获取聊天历史", False, f"响应格式错误: {response_data}")
                return False
        else:
            error_text = response.text
            print_test_result("获取聊天历史", False, f"状态码: {response.status_code}, 错误: {error_text}")
            return False
            
    except Exception as e:
        print_test_result("获取聊天历史", False, f"异常: {str(e)}")
        return False

def test_clear_chat_history():
    """测试清除聊天历史"""
    print_test_header("清除聊天历史测试")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    params = {
        "staff_code": TEST_STAFF_CODE
    }
    
    headers = {
        "Authorization": AUTH_HEADER
    }
    
    try:
        print(f"请求URL: {url}")
        print(f"请求参数: {json.dumps(params, ensure_ascii=False, indent=2)}")
        
        response = requests.delete(url, params=params, headers=headers)
        
        print(f"响应状态码: {response.status_code}")
        
        if response.status_code == 200:
            response_data = response.json()
            print(f"响应数据: {json.dumps(response_data, ensure_ascii=False, indent=2)}")
            print_test_result("清除聊天历史", True, f"状态码: {response.status_code}")
            return True
        else:
            error_text = response.text
            print_test_result("清除聊天历史", False, f"状态码: {response.status_code}, 错误: {error_text}")
            return False
            
    except Exception as e:
        print_test_result("清除聊天历史", False, f"异常: {str(e)}")
        return False

def test_deepinsight_projects():
    """测试DeepInsight项目状态查询"""
    print_test_header("DeepInsight项目状态查询测试")
    
    # 首先创建一个DeepInsight项目
    project_id = str(uuid.uuid4())
    url = f"{BASE_URL}{API_PREFIX}/agentV2/general-agent/deepinsight/projects"
    params = {
        "project_id": project_id
    }
    
    headers = {
        "Authorization": AUTH_HEADER
    }
    
    try:
        print(f"请求URL: {url}")
        print(f"请求参数: {json.dumps(params, ensure_ascii=False, indent=2)}")
        
        response = requests.get(url, params=params, headers=headers)
        
        print(f"响应状态码: {response.status_code}")
        
        if response.status_code == 200:
            response_data = response.json()
            print(f"响应数据: {json.dumps(response_data, ensure_ascii=False, indent=2)}")
            print_test_result("DeepInsight项目状态", True, f"状态码: {response.status_code}")
            return True
        else:
            error_text = response.text
            print_test_result("DeepInsight项目状态", False, f"状态码: {response.status_code}, 错误: {error_text}")
            return False
            
    except Exception as e:
        print_test_result("DeepInsight项目状态", False, f"异常: {str(e)}")
        return False

def test_unauthorized_access():
    """测试未授权访问"""
    print_test_header("未授权访问测试")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    data = {
        "query": "测试未授权访问",
        "mode": "report",
        "message_id": generate_message_id()
    }
    
    # 不设置Authorization头
    headers = {}
    
    try:
        response = requests.post(url, data=data, headers=headers)
        
        print(f"响应状态码: {response.status_code}")
        
        if response.status_code == 401:
            print_test_result("未授权访问", True, "正确返回401未授权")
            return True
        else:
            print_test_result("未授权访问", False, f"期望401，实际: {response.status_code}")
            return False
            
    except Exception as e:
        print_test_result("未授权访问", False, f"异常: {str(e)}")
        return False

def test_invalid_mode():
    """测试无效模式"""
    print_test_header("无效模式测试")
    
    url = f"{BASE_URL}{API_PREFIX}/chat"
    data = {
        "query": "测试无效模式",
        "mode": "invalid_mode",
        "message_id": generate_message_id()
    }
    
    headers = {
        "Authorization": AUTH_HEADER
    }
    
    try:
        response = requests.post(url, data=data, headers=headers)
        
        print(f"响应状态码: {response.status_code}")
        
        if response.status_code == 400:
            print_test_result("无效模式", True, "正确返回400错误")
            return True
        else:
            print_test_result("无效模式", False, f"期望400，实际: {response.status_code}")
            return False
            
    except Exception as e:
        print_test_result("无效模式", False, f"异常: {str(e)}")
        return False

def run_all_tests():
    """运行所有测试"""
    print(f"{Colors.BLUE}开始运行Chat Router接口测试...{Colors.RESET}")
    print(f"基础URL: {BASE_URL}{API_PREFIX}")
    print(f"测试用户: {TEST_STAFF_CODE}")
    
    test_results = []
    
    # 基础功能测试
    test_results.append(("未授权访问", test_unauthorized_access()))
    test_results.append(("无效模式", test_invalid_mode()))
    test_results.append(("报告生成模式", test_chat_report_mode()))
    test_results.append(("深度洞察模式", test_chat_deepinsight_mode()))
    test_results.append(("文件上传", test_chat_with_file()))
    
    # 历史记录测试
    test_results.append(("获取聊天历史", test_get_chat_history()))
    test_results.append(("清除聊天历史", test_clear_chat_history()))
    
    # DeepInsight测试
    test_results.append(("DeepInsight项目状态", test_deepinsight_projects()))
    
    # 统计结果
    passed = sum(1 for _, result in test_results if result)
    total = len(test_results)
    
    print(f"\n{Colors.BLUE}{'='*60}")
    print(f"测试总结")
    print(f"{'='*60}{Colors.RESET}")
    
    for test_name, result in test_results:
        status = f"{Colors.GREEN}✓" if result else f"{Colors.RED}✗"
        print(f"{status} {test_name}{Colors.RESET}")
    
    print(f"\n总计: {Colors.GREEN}{passed}/{total}{Colors.RESET} 测试通过")
    
    if passed == total:
        print(f"{Colors.GREEN}所有测试通过! 🎉{Colors.RESET}")
    else:
        print(f"{Colors.RED}有 {total - passed} 个测试失败{Colors.RESET}")
    
    return passed == total

if __name__ == "__main__":
    # 检查服务是否可用
    try:
        health_check = requests.get(f"{BASE_URL}/docs")
        if health_check.status_code == 200:
            print(f"{Colors.GREEN}服务运行正常，开始测试...{Colors.RESET}")
            run_all_tests()
        else:
            print(f"{Colors.RED}服务可能未运行，请检查服务状态{Colors.RESET}")
    except requests.exceptions.ConnectionError:
        print(f"{Colors.RED}无法连接到服务，请确保服务正在运行{Colors.RESET}")
        print(f"请检查: {BASE_URL}")