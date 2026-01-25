#!/usr/bin/env python3
"""
FastAPI后端API测试脚本
"""
import requests
import json

BASE_URL = "http://localhost:8000"

def test_health():
    """测试健康检查"""
    print("🔍 测试健康检查...")
    response = requests.get(f"{BASE_URL}/health")
    print(f"状态码: {response.status_code}")
    print(f"响应: {response.json()}")
    return response.status_code == 200

def test_register():
    """测试用户注册"""
    print("\n🔍 测试用户注册...")
    data = {
        "username": "testuser3",
        "email": "test3@example.com", 
        "password": "testpassword123"
    }
    response = requests.post(f"{BASE_URL}/api/auth/register", json=data)
    print(f"状态码: {response.status_code}")
    result = response.json()
    print(f"响应: {json.dumps(result, indent=2, ensure_ascii=False)}")
    
    if response.status_code == 200:
        return result.get("access_token")
    return None

def test_login():
    """测试用户登录"""
    print("\n🔍 测试用户登录...")
    data = {
        "username": "testuser3",
        "password": "testpassword123"
    }
    response = requests.post(f"{BASE_URL}/api/auth/login", json=data)
    print(f"状态码: {response.status_code}")
    result = response.json()
    print(f"响应: {json.dumps(result, indent=2, ensure_ascii=False)}")
    
    if response.status_code == 200:
        return result.get("access_token")
    return None

def test_me(token):
    """测试获取当前用户信息"""
    print("\n🔍 测试获取当前用户信息...")
    headers = {"Authorization": f"Bearer {token}"}
    response = requests.get(f"{BASE_URL}/api/auth/me", headers=headers)
    print(f"状态码: {response.status_code}")
    result = response.json()
    print(f"响应: {json.dumps(result, indent=2, ensure_ascii=False)}")
    return response.status_code == 200

def test_create_project(token):
    """测试创建项目"""
    print("\n🔍 测试创建项目...")
    headers = {"Authorization": f"Bearer {token}"}
    data = {
        "name": "测试项目",
        "description": "这是一个测试项目",
        "project_type": "ui"
    }
    response = requests.post(f"{BASE_URL}/api/projects", json=data, headers=headers)
    print(f"状态码: {response.status_code}")
    result = response.json()
    print(f"响应: {json.dumps(result, indent=2, ensure_ascii=False)}")
    
    if response.status_code == 200:
        return result.get("id")
    return None

def test_get_projects(token):
    """测试获取项目列表"""
    print("\n🔍 测试获取项目列表...")
    headers = {"Authorization": f"Bearer {token}"}
    response = requests.get(f"{BASE_URL}/api/projects", headers=headers)
    print(f"状态码: {response.status_code}")
    result = response.json()
    print(f"响应: {json.dumps(result, indent=2, ensure_ascii=False)}")
    return response.status_code == 200

def test_update_project(token, project_id):
    """测试更新项目"""
    print(f"\n🔍 测试更新项目 {project_id}...")
    headers = {"Authorization": f"Bearer {token}"}
    data = {
        "name": "更新后的测试项目",
        "content": "<h1>Hello World</h1>",
        "prompts": ["创建一个简单的HTML页面"]
    }
    response = requests.put(f"{BASE_URL}/api/projects/{project_id}", json=data, headers=headers)
    print(f"状态码: {response.status_code}")
    result = response.json()
    print(f"响应: {json.dumps(result, indent=2, ensure_ascii=False)}")
    return response.status_code == 200

def main():
    """主测试函数"""
    print("🧪 开始FastAPI后端API测试")
    print("=" * 50)
    
    # 测试健康检查
    if not test_health():
        print("❌ 健康检查失败")
        return
    print("✅ 健康检查通过")
    
    # 测试用户注册
    token = test_register()
    if not token:
        print("❌ 用户注册失败")
        return
    print("✅ 用户注册通过")
    
    # 测试用户登录
    login_token = test_login()
    if not login_token:
        print("❌ 用户登录失败")
        return
    print("✅ 用户登录通过")
    
    # 使用登录获得的token
    token = login_token
    
    # 测试获取当前用户信息
    if not test_me(token):
        print("❌ 获取用户信息失败")
        return
    print("✅ 获取用户信息通过")
    
    # 测试创建项目
    project_id = test_create_project(token)
    if not project_id:
        print("❌ 创建项目失败")
        return
    print("✅ 创建项目通过")
    
    # 测试获取项目列表
    if not test_get_projects(token):
        print("❌ 获取项目列表失败")
        return
    print("✅ 获取项目列表通过")
    
    # 测试更新项目
    if not test_update_project(token, project_id):
        print("❌ 更新项目失败")
        return
    print("✅ 更新项目通过")
    
    print("\n" + "=" * 50)
    print("🎉 所有API测试通过！")
    print("✅ 后端API功能正常")

if __name__ == "__main__":
    main()
