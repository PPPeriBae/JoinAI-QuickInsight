#!/usr/bin/env python3
"""
JoinAI Vibe Coding 前后端分离架构部署验证脚本
验证完整系统的部署状态和功能
"""
import requests
import json
import time
import subprocess
import os
from typing import Dict, Any, List

class DeploymentVerifier:
    def __init__(self):
        self.backend_url = "http://localhost:8000"
        self.frontend_url = "http://localhost:3010"
        self.results = []

    def log_result(self, component: str, test: str, success: bool, message: str, details: Any = None):
        """记录验证结果"""
        result = {
            'component': component,
            'test': test,
            'success': success,
            'message': message,
            'details': details,
            'timestamp': time.time()
        }
        self.results.append(result)
        
        status = "✅" if success else "❌"
        print(f"{status} [{component}] {test}: {message}")
        if details and not success:
            print(f"   详细信息: {json.dumps(details, indent=2, ensure_ascii=False)}")

    def verify_backend_deployment(self) -> bool:
        """验证后端部署状态"""
        print("\n🔍 验证后端部署状态...")
        
        # 1. 健康检查
        try:
            response = requests.get(f"{self.backend_url}/health", timeout=5)
            data = response.json()
            
            if response.status_code == 200 and data.get('status') == 'healthy':
                self.log_result("后端", "健康检查", True, f"服务正常 - 版本: {data.get('version')}")
            else:
                self.log_result("后端", "健康检查", False, f"健康检查失败: {response.status_code}", data)
                return False
        except Exception as e:
            self.log_result("后端", "健康检查", False, f"连接失败: {str(e)}")
            return False

        # 2. API文档可访问性
        try:
            response = requests.get(f"{self.backend_url}/docs", timeout=5)
            if response.status_code == 200:
                self.log_result("后端", "API文档", True, "API文档可访问")
            else:
                self.log_result("后端", "API文档", False, f"API文档不可访问: {response.status_code}")
        except Exception as e:
            self.log_result("后端", "API文档", False, f"API文档访问异常: {str(e)}")

        # 3. 数据库连接
        try:
            # 通过尝试注册用户来测试数据库连接
            test_user = {
                "username": f"deploy_test_{int(time.time())}",
                "email": f"deploy_test_{int(time.time())}@example.com",
                "password": "deploy_test_password"
            }
            
            response = requests.post(f"{self.backend_url}/api/auth/register", json=test_user, timeout=10)
            
            if response.status_code == 200:
                self.log_result("后端", "数据库连接", True, "数据库连接正常")
                
                # 清理测试数据
                data = response.json()
                if 'access_token' in data:
                    headers = {'Authorization': f'Bearer {data["access_token"]}'}
                    # 这里可以添加删除用户的逻辑，但目前API没有提供
                    
            else:
                self.log_result("后端", "数据库连接", False, f"数据库连接测试失败: {response.status_code}")
        except Exception as e:
            self.log_result("后端", "数据库连接", False, f"数据库连接测试异常: {str(e)}")

        return True

    def verify_frontend_deployment(self) -> bool:
        """验证前端部署状态"""
        print("\n🔍 验证前端部署状态...")
        
        # 检查前端是否可访问
        try:
            response = requests.get(self.frontend_url, timeout=5)
            if response.status_code == 200:
                self.log_result("前端", "服务可访问性", True, "前端服务可访问")
                return True
            else:
                self.log_result("前端", "服务可访问性", False, f"前端服务不可访问: {response.status_code}")
                return False
        except requests.exceptions.ConnectionError:
            self.log_result("前端", "服务可访问性", False, "前端服务未启动或不可访问")
            return False
        except Exception as e:
            self.log_result("前端", "服务可访问性", False, f"前端访问异常: {str(e)}")
            return False

    def verify_environment_config(self) -> bool:
        """验证环境配置"""
        print("\n🔍 验证环境配置...")
        
        # 1. 检查后端环境变量文件
        backend_env_path = "backend/.env"
        if os.path.exists(backend_env_path):
            self.log_result("配置", "后端环境变量", True, "后端.env文件存在")
            
            # 读取并验证关键配置
            try:
                with open(backend_env_path, 'r') as f:
                    env_content = f.read()
                    
                required_vars = ['MONGODB_URI', 'JWT_SECRET_KEY', 'CUSTOM_API_KEY']
                missing_vars = []
                
                for var in required_vars:
                    if var not in env_content:
                        missing_vars.append(var)
                
                if missing_vars:
                    self.log_result("配置", "后端环境变量", False, f"缺少必要环境变量: {', '.join(missing_vars)}")
                else:
                    self.log_result("配置", "后端环境变量", True, "所有必要环境变量已配置")
                    
            except Exception as e:
                self.log_result("配置", "后端环境变量", False, f"读取环境变量文件失败: {str(e)}")
        else:
            self.log_result("配置", "后端环境变量", False, "后端.env文件不存在")

        # 2. 检查前端环境变量文件
        frontend_env_path = ".env.local"
        if os.path.exists(frontend_env_path):
            self.log_result("配置", "前端环境变量", True, "前端.env.local文件存在")
        else:
            self.log_result("配置", "前端环境变量", False, "前端.env.local文件不存在")

        return True

    def verify_docker_deployment(self) -> bool:
        """验证Docker部署配置"""
        print("\n🔍 验证Docker部署配置...")
        
        # 检查Docker配置文件
        docker_files = [
            "docker-compose.yml",
            "Dockerfile.frontend", 
            "backend/Dockerfile",
            "deploy.sh"
        ]
        
        all_present = True
        for file_path in docker_files:
            if os.path.exists(file_path):
                self.log_result("Docker", f"{file_path}", True, "配置文件存在")
            else:
                self.log_result("Docker", f"{file_path}", False, "配置文件缺失")
                all_present = False
        
        if all_present:
            self.log_result("Docker", "部署配置", True, "所有Docker配置文件完整")
        else:
            self.log_result("Docker", "部署配置", False, "部分Docker配置文件缺失")
        
        return all_present

    def verify_api_endpoints(self) -> bool:
        """验证关键API端点"""
        print("\n🔍 验证关键API端点...")
        
        endpoints = [
            ("GET", "/health", "健康检查"),
            ("GET", "/docs", "API文档"),
            ("POST", "/api/auth/register", "用户注册"),
            ("POST", "/api/auth/login", "用户登录"),
            ("GET", "/api/projects", "项目列表"),
            ("POST", "/api/ai/generate", "AI生成"),
        ]
        
        for method, endpoint, description in endpoints:
            try:
                url = f"{self.backend_url}{endpoint}"
                
                if method == "GET":
                    response = requests.get(url, timeout=5)
                elif method == "POST":
                    # 对于POST请求，我们只测试端点是否存在，不关心具体响应
                    response = requests.post(url, json={}, timeout=5)
                elif method == "OPTIONS":
                    response = requests.options(url, timeout=5)
                
                # 对于大多数端点，我们只关心它们是否可访问（不是404）
                if response.status_code != 404:
                    self.log_result("API", description, True, f"端点可访问 ({response.status_code})")
                else:
                    self.log_result("API", description, False, f"端点不存在 (404)")
                    
            except Exception as e:
                self.log_result("API", description, False, f"端点访问异常: {str(e)}")

        return True

    def generate_deployment_report(self):
        """生成部署验证报告"""
        total_tests = len(self.results)
        passed_tests = sum(1 for r in self.results if r['success'])
        failed_tests = total_tests - passed_tests
        
        report = {
            'timestamp': time.time(),
            'summary': {
                'total_tests': total_tests,
                'passed_tests': passed_tests,
                'failed_tests': failed_tests,
                'success_rate': f"{(passed_tests/total_tests*100):.1f}%" if total_tests > 0 else "0%"
            },
            'results': self.results
        }
        
        # 保存报告
        with open('deployment_verification_report.json', 'w', encoding='utf-8') as f:
            json.dump(report, f, indent=2, ensure_ascii=False)
        
        return report

    def run_verification(self):
        """运行完整的部署验证"""
        print("🚀 开始JoinAI Vibe Coding部署验证")
        print("=" * 60)
        
        # 执行各项验证
        self.verify_backend_deployment()
        self.verify_frontend_deployment()
        self.verify_environment_config()
        self.verify_docker_deployment()
        self.verify_api_endpoints()
        
        # 生成报告
        report = self.generate_deployment_report()
        
        print("\n" + "=" * 60)
        print("📊 部署验证完成")
        print(f"总测试数: {report['summary']['total_tests']}")
        print(f"通过测试: {report['summary']['passed_tests']}")
        print(f"失败测试: {report['summary']['failed_tests']}")
        print(f"成功率: {report['summary']['success_rate']}")
        
        print(f"\n📄 详细报告已保存到: deployment_verification_report.json")
        
        if report['summary']['failed_tests'] == 0:
            print("\n🎉 所有验证通过！系统已准备好部署使用")
            return True
        else:
            print(f"\n⚠️  有 {report['summary']['failed_tests']} 项验证失败，请检查相关配置")
            return False

def main():
    """主函数"""
    verifier = DeploymentVerifier()
    
    try:
        success = verifier.run_verification()
        
        if success:
            print("\n✅ 部署验证全部通过！")
            print("🚀 系统可以投入生产使用")
            exit(0)
        else:
            print("\n❌ 部分验证失败，请修复后重试")
            exit(1)
            
    except KeyboardInterrupt:
        print("\n⏹️  验证被用户中断")
        exit(1)
    except Exception as e:
        print(f"\n💥 验证过程中发生异常: {str(e)}")
        exit(1)

if __name__ == "__main__":
    main()
