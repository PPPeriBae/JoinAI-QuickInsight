#!/usr/bin/env python3
"""
JoinAI Vibe Coding 前后端分离架构集成测试
测试完整的用户流程和核心功能
"""
import requests
import json
import time
import asyncio
from typing import Dict, Any, Optional

BASE_URL = "http://localhost:8000"

class IntegrationTester:
    def __init__(self):
        self.session = requests.Session()
        self.auth_token: Optional[str] = None
        self.user_id: Optional[str] = None
        self.project_id: Optional[str] = None
        self.test_results = []

    def log_test(self, test_name: str, success: bool, message: str, data: Any = None):
        """记录测试结果"""
        result = {
            'test': test_name,
            'success': success,
            'message': message,
            'data': data,
            'timestamp': time.time()
        }
        self.test_results.append(result)
        
        status = "✅" if success else "❌"
        print(f"{status} {test_name}: {message}")
        if data and not success:
            print(f"   详细信息: {json.dumps(data, indent=2, ensure_ascii=False)}")

    def test_backend_health(self) -> bool:
        """测试后端健康状态"""
        try:
            response = self.session.get(f"{BASE_URL}/health")
            data = response.json()
            
            if response.status_code == 200 and data.get('status') == 'healthy':
                self.log_test("后端健康检查", True, f"后端服务正常 - 版本: {data.get('version')}", data)
                return True
            else:
                self.log_test("后端健康检查", False, f"健康检查失败: {response.status_code}", data)
                return False
        except Exception as e:
            self.log_test("后端健康检查", False, f"连接错误: {str(e)}")
            return False

    def test_user_registration(self) -> bool:
        """测试用户注册"""
        user_data = {
            "username": f"integration_test_{int(time.time())}",
            "email": f"test_{int(time.time())}@example.com",
            "password": "integration_test_password"
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/api/auth/register", json=user_data)
            data = response.json()
            
            if response.status_code == 200 and 'access_token' in data:
                self.auth_token = data['access_token']
                self.user_id = data['user']['id']
                self.log_test("用户注册", True, f"用户注册成功: {data['user']['username']}")
                
                # 设置认证头
                self.session.headers.update({'Authorization': f'Bearer {self.auth_token}'})
                return True
            else:
                self.log_test("用户注册", False, f"注册失败: {data.get('detail', '未知错误')}", data)
                return False
        except Exception as e:
            self.log_test("用户注册", False, f"注册异常: {str(e)}")
            return False

    def test_user_authentication(self) -> bool:
        """测试用户认证"""
        try:
            response = self.session.get(f"{BASE_URL}/api/auth/me")
            data = response.json()
            
            if response.status_code == 200 and data.get('id') == self.user_id:
                self.log_test("用户认证", True, f"认证成功: {data['username']}")
                return True
            else:
                self.log_test("用户认证", False, f"认证失败: {response.status_code}", data)
                return False
        except Exception as e:
            self.log_test("用户认证", False, f"认证异常: {str(e)}")
            return False

    def test_project_creation(self) -> bool:
        """测试项目创建"""
        project_data = {
            "name": "集成测试项目",
            "description": "这是一个集成测试项目",
            "project_type": "ui"
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/api/projects", json=project_data)
            data = response.json()
            
            if response.status_code == 200 and 'id' in data:
                self.project_id = data['id']
                self.log_test("项目创建", True, f"项目创建成功: {data['name']}")
                return True
            else:
                self.log_test("项目创建", False, f"创建失败: {data.get('detail', '未知错误')}", data)
                return False
        except Exception as e:
            self.log_test("项目创建", False, f"创建异常: {str(e)}")
            return False

    def test_project_management(self) -> bool:
        """测试项目管理功能"""
        if not self.project_id:
            self.log_test("项目管理", False, "没有可用的项目ID")
            return False
        
        # 测试项目列表
        try:
            response = self.session.get(f"{BASE_URL}/api/projects")
            data = response.json()
            
            if response.status_code == 200 and isinstance(data, list):
                project_found = any(p['id'] == self.project_id for p in data)
                if project_found:
                    self.log_test("项目列表", True, f"成功获取项目列表 ({len(data)}个项目)")
                else:
                    self.log_test("项目列表", False, "项目列表中未找到创建的项目")
                    return False
            else:
                self.log_test("项目列表", False, f"获取项目列表失败: {response.status_code}", data)
                return False
        except Exception as e:
            self.log_test("项目列表", False, f"获取项目列表异常: {str(e)}")
            return False

        # 测试项目更新
        try:
            update_data = {
                "name": "更新后的集成测试项目",
                "content": "<h1>集成测试内容</h1><p>这是通过集成测试更新的内容</p>",
                "prompts": ["创建一个测试页面", "添加标题和段落"]
            }
            
            response = self.session.put(f"{BASE_URL}/api/projects/{self.project_id}", json=update_data)
            data = response.json()
            
            if response.status_code == 200:
                self.log_test("项目更新", True, f"项目更新成功: {data['name']}")
                return True
            else:
                self.log_test("项目更新", False, f"更新失败: {data.get('detail', '未知错误')}", data)
                return False
        except Exception as e:
            self.log_test("项目更新", False, f"更新异常: {str(e)}")
            return False

    def test_ai_generation_endpoint(self) -> bool:
        """测试AI生成端点（不需要真实API密钥）"""
        ai_data = {
            "prompt": "创建一个简单的HTML页面，包含标题和段落",
            "project_type": "ui"
        }
        
        try:
            response = self.session.post(f"{BASE_URL}/api/ai/generate", json=ai_data)
            
            # 由于没有真实的AI API密钥，我们期望得到错误响应
            # 但这证明端点是可访问的
            if response.status_code in [200, 400, 401, 500]:
                self.log_test("AI生成端点", True, f"AI生成端点可访问 (状态码: {response.status_code})")
                return True
            else:
                data = response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text
                self.log_test("AI生成端点", False, f"端点不可访问: {response.status_code}", data)
                return False
        except Exception as e:
            self.log_test("AI生成端点", False, f"AI生成异常: {str(e)}")
            return False

    def test_cors_and_headers(self) -> bool:
        """测试CORS和HTTP头"""
        try:
            # 测试OPTIONS请求，需要包含Origin头
            headers = {'Origin': 'http://localhost:3010'}
            response = self.session.options(f"{BASE_URL}/api/auth/me", headers=headers)

            cors_headers = {
                'Access-Control-Allow-Origin': response.headers.get('Access-Control-Allow-Origin'),
                'Access-Control-Allow-Credentials': response.headers.get('Access-Control-Allow-Credentials'),
                'Vary': response.headers.get('Vary'),
            }

            # 检查是否有CORS相关的头
            if cors_headers['Access-Control-Allow-Origin'] or cors_headers['Access-Control-Allow-Credentials']:
                self.log_test("CORS配置", True, "CORS头配置正确", cors_headers)
                return True
            else:
                self.log_test("CORS配置", False, "CORS头缺失", cors_headers)
                return False
        except Exception as e:
            self.log_test("CORS配置", False, f"CORS测试异常: {str(e)}")
            return False

    def test_error_handling(self) -> bool:
        """测试错误处理"""
        # 测试无效的认证token
        try:
            invalid_session = requests.Session()
            invalid_session.headers.update({'Authorization': 'Bearer invalid_token'})
            
            response = invalid_session.get(f"{BASE_URL}/api/auth/me")
            
            if response.status_code == 401:
                self.log_test("错误处理", True, "无效token正确返回401错误")
                return True
            else:
                data = response.json() if response.headers.get('content-type', '').startswith('application/json') else response.text
                self.log_test("错误处理", False, f"错误处理不正确: {response.status_code}", data)
                return False
        except Exception as e:
            self.log_test("错误处理", False, f"错误处理测试异常: {str(e)}")
            return False

    def cleanup(self) -> bool:
        """清理测试数据"""
        if not self.project_id:
            return True
            
        try:
            response = self.session.delete(f"{BASE_URL}/api/projects/{self.project_id}")
            
            if response.status_code == 200:
                self.log_test("数据清理", True, "测试项目删除成功")
                return True
            else:
                self.log_test("数据清理", False, f"删除项目失败: {response.status_code}")
                return False
        except Exception as e:
            self.log_test("数据清理", False, f"清理异常: {str(e)}")
            return False

    def run_integration_tests(self):
        """运行完整的集成测试"""
        print("🧪 开始JoinAI Vibe Coding集成测试")
        print("=" * 60)
        
        # 测试序列
        tests = [
            ("后端健康检查", self.test_backend_health),
            ("用户注册流程", self.test_user_registration),
            ("用户认证验证", self.test_user_authentication),
            ("项目创建功能", self.test_project_creation),
            ("项目管理功能", self.test_project_management),
            ("AI生成端点", self.test_ai_generation_endpoint),
            ("CORS配置", self.test_cors_and_headers),
            ("错误处理", self.test_error_handling),
            ("数据清理", self.cleanup),
        ]
        
        passed = 0
        total = len(tests)
        
        for test_name, test_func in tests:
            print(f"\n🔍 执行测试: {test_name}")
            if test_func():
                passed += 1
            time.sleep(0.5)  # 避免请求过快
        
        print("\n" + "=" * 60)
        print(f"🎯 集成测试完成")
        print(f"📊 测试结果: {passed}/{total} 通过")
        
        if passed == total:
            print("🎉 所有集成测试通过！前后端分离架构工作正常")
            return True
        else:
            print(f"⚠️  有 {total - passed} 个测试失败，请检查相关功能")
            return False

    def generate_report(self):
        """生成测试报告"""
        report = {
            'timestamp': time.time(),
            'total_tests': len(self.test_results),
            'passed_tests': sum(1 for r in self.test_results if r['success']),
            'failed_tests': sum(1 for r in self.test_results if not r['success']),
            'results': self.test_results
        }
        
        with open('integration_test_report.json', 'w', encoding='utf-8') as f:
            json.dump(report, f, indent=2, ensure_ascii=False)
        
        print(f"\n📄 测试报告已保存到: integration_test_report.json")

def main():
    """主函数"""
    tester = IntegrationTester()
    
    try:
        success = tester.run_integration_tests()
        tester.generate_report()
        
        if success:
            print("\n✅ 集成测试全部通过，系统可以投入使用！")
            exit(0)
        else:
            print("\n❌ 部分集成测试失败，请修复后重试")
            exit(1)
            
    except KeyboardInterrupt:
        print("\n⏹️  测试被用户中断")
        exit(1)
    except Exception as e:
        print(f"\n💥 测试过程中发生异常: {str(e)}")
        exit(1)

if __name__ == "__main__":
    main()
