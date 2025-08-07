"""
AI生成路由 - 完全兼容原项目的POST和PUT方法
支持离线模式的模拟AI响应
"""
import json
import logging
import asyncio
from typing import Optional
from fastapi import APIRouter, HTTPException, status
from fastapi.responses import StreamingResponse
from app.models import AIGenerateRequest, AIEditRequest
from app.prompts import (
    INITIAL_SYSTEM_PROMPT,
    FOLLOW_UP_SYSTEM_PROMPT,
    PPT_INITIAL_SYSTEM_PROMPT,
    PPT_FOLLOWUP_SYSTEM_PROMPT
)
from app.utils import apply_replacements, get_provider_config
from app.config import settings
from openai import AsyncOpenAI

router = APIRouter()
logger = logging.getLogger(__name__)


def get_offline_response(prompt: str, mode: str = "ui") -> str:
    """
    离线模式的智能AI响应 - 根据prompt动态生成UI组件
    """
    if mode == "ui":
        return generate_ui_component(prompt)
    else:  # PPT mode
        return generate_ppt_content(prompt)


def generate_ui_component(prompt: str) -> str:
    """
    根据用户prompt生成相应的UI组件
    """
    prompt_lower = prompt.lower()

    # 分析prompt中的关键词，生成相应的UI组件
    if any(keyword in prompt_lower for keyword in ['按钮', 'button', '点击']):
        return generate_button_component(prompt)
    elif any(keyword in prompt_lower for keyword in ['表格', 'table', '数据', '列表']):
        return generate_table_component(prompt)
    elif any(keyword in prompt_lower for keyword in ['表单', 'form', '输入', '注册', '登录']):
        return generate_form_component(prompt)
    elif any(keyword in prompt_lower for keyword in ['卡片', 'card', '展示']):
        return generate_card_component(prompt)
    elif any(keyword in prompt_lower for keyword in ['导航', 'nav', '菜单', 'menu']):
        return generate_navigation_component(prompt)
    elif any(keyword in prompt_lower for keyword in ['图表', 'chart', '统计', '数据可视化']):
        return generate_chart_component(prompt)
    elif any(keyword in prompt_lower for keyword in ['页面', 'page', '网站', '主页']):
        return generate_page_component(prompt)
    else:
        # 默认生成一个通用的展示组件
        return generate_generic_component(prompt)


def generate_button_component(prompt: str) -> str:
    """生成按钮组件"""
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>按钮组件</title>
    <link rel="stylesheet" href="/libs/css/tailwind-base.css">
    <link rel="stylesheet" href="/libs/css/local-fonts.css">
    <script src="/libs/js/tailwindcss.min.js"></script>
</head>
<body class="bg-gray-100 min-h-screen flex items-center justify-center p-4">
    <div class="bg-white rounded-lg shadow-lg p-8 max-w-md w-full">
        <h1 class="text-2xl font-bold text-gray-800 mb-6 text-center">按钮组件展示</h1>

        <div class="space-y-4">
            <!-- 主要按钮 -->
            <button class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition duration-200 transform hover:scale-105">
                主要操作按钮
            </button>

            <!-- 次要按钮 -->
            <button class="w-full bg-gray-200 hover:bg-gray-300 text-gray-800 font-medium py-3 px-6 rounded-lg transition duration-200">
                次要操作按钮
            </button>

            <!-- 成功按钮 -->
            <button class="w-full bg-green-600 hover:bg-green-700 text-white font-medium py-3 px-6 rounded-lg transition duration-200">
                成功操作按钮
            </button>

            <!-- 警告按钮 -->
            <button class="w-full bg-yellow-500 hover:bg-yellow-600 text-white font-medium py-3 px-6 rounded-lg transition duration-200">
                警告操作按钮
            </button>

            <!-- 危险按钮 -->
            <button class="w-full bg-red-600 hover:bg-red-700 text-white font-medium py-3 px-6 rounded-lg transition duration-200">
                危险操作按钮
            </button>

            <!-- 轮廓按钮 -->
            <button class="w-full border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white font-medium py-3 px-6 rounded-lg transition duration-200">
                轮廓按钮
            </button>
        </div>

        <div class="mt-6 text-center">
            <p class="text-gray-600 text-sm">点击任意按钮查看效果</p>
        </div>
    </div>

    <script>
        // 为所有按钮添加点击事件
        document.querySelectorAll('button').forEach(button => {
            button.addEventListener('click', function() {
                const originalText = this.textContent;
                this.textContent = '已点击!';
                this.style.transform = 'scale(0.95)';

                setTimeout(() => {
                    this.textContent = originalText;
                    this.style.transform = '';
                }, 1000);
            });
        });
    </script>
</body>
</html>"""


def generate_table_component(prompt: str) -> str:
    """生成表格组件"""
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>数据表格</title>
    <link rel="stylesheet" href="/libs/css/tailwind-base.css">
    <link rel="stylesheet" href="/libs/css/local-fonts.css">
    <script src="/libs/js/tailwindcss.min.js"></script>
</head>
<body class="bg-gray-100 min-h-screen p-4">
    <div class="max-w-6xl mx-auto">
        <div class="bg-white rounded-lg shadow-lg overflow-hidden">
            <div class="px-6 py-4 bg-gray-50 border-b">
                <h1 class="text-xl font-semibold text-gray-800">用户数据表格</h1>
                <p class="text-gray-600 text-sm mt-1">管理和查看用户信息</p>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">姓名</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">邮箱</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">角色</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                        </tr>
                    </thead>
                    <tbody class="bg-white divide-y divide-gray-200">
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">001</td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <div class="flex items-center">
                                    <div class="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-medium">张</div>
                                    <div class="ml-4">
                                        <div class="text-sm font-medium text-gray-900">张三</div>
                                    </div>
                                </div>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">zhangsan@example.com</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">管理员</td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <span class="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">活跃</span>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <button class="text-blue-600 hover:text-blue-900 mr-3">编辑</button>
                                <button class="text-red-600 hover:text-red-900">删除</button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>
        </div>
    </div>

    <script>
        // 添加表格交互功能
        document.querySelectorAll('button').forEach(button => {
            if (button.textContent === '编辑') {
                button.addEventListener('click', function() {
                    alert('编辑功能 - 这是一个演示');
                });
            } else if (button.textContent === '删除') {
                button.addEventListener('click', function() {
                    if (confirm('确定要删除这条记录吗？')) {
                        alert('删除功能 - 这是一个演示');
                    }
                });
            }
        });
    </script>
</body>
</html>"""


def generate_form_component(prompt: str) -> str:
    """生成表格组件"""
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>数据表格</title>
    <link rel="stylesheet" href="/libs/css/tailwind-base.css">
    <link rel="stylesheet" href="/libs/css/local-fonts.css">
    <script src="/libs/js/tailwindcss.min.js"></script>
</head>
<body class="bg-gray-100 min-h-screen p-4">
    <div class="max-w-6xl mx-auto">
        <div class="bg-white rounded-lg shadow-lg overflow-hidden">
            <div class="px-6 py-4 bg-gray-50 border-b">
                <h1 class="text-xl font-semibold text-gray-800">用户数据表格</h1>
                <p class="text-gray-600 text-sm mt-1">管理和查看用户信息</p>
            </div>

            <div class="overflow-x-auto">
                <table class="w-full">
                    <thead class="bg-gray-50">
                        <tr>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">ID</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">姓名</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">邮箱</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">角色</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">状态</th>
                            <th class="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">操作</th>
                        </tr>
                    </thead>
                    <tbody class="bg-white divide-y divide-gray-200">
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">001</td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <div class="flex items-center">
                                    <div class="h-10 w-10 rounded-full bg-blue-500 flex items-center justify-center text-white font-medium">张</div>
                                    <div class="ml-4">
                                        <div class="text-sm font-medium text-gray-900">张三</div>
                                    </div>
                                </div>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">zhangsan@example.com</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">管理员</td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <span class="px-2 py-1 text-xs font-semibold rounded-full bg-green-100 text-green-800">活跃</span>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <button class="text-blue-600 hover:text-blue-900 mr-3">编辑</button>
                                <button class="text-red-600 hover:text-red-900">删除</button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">002</td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <div class="flex items-center">
                                    <div class="h-10 w-10 rounded-full bg-green-500 flex items-center justify-center text-white font-medium">李</div>
                                    <div class="ml-4">
                                        <div class="text-sm font-medium text-gray-900">李四</div>
                                    </div>
                                </div>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">lisi@example.com</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">用户</td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <span class="px-2 py-1 text-xs font-semibold rounded-full bg-yellow-100 text-yellow-800">待审核</span>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <button class="text-blue-600 hover:text-blue-900 mr-3">编辑</button>
                                <button class="text-red-600 hover:text-red-900">删除</button>
                            </td>
                        </tr>
                        <tr class="hover:bg-gray-50">
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">003</td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <div class="flex items-center">
                                    <div class="h-10 w-10 rounded-full bg-purple-500 flex items-center justify-center text-white font-medium">王</div>
                                    <div class="ml-4">
                                        <div class="text-sm font-medium text-gray-900">王五</div>
                                    </div>
                                </div>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">wangwu@example.com</td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm text-gray-900">编辑者</td>
                            <td class="px-6 py-4 whitespace-nowrap">
                                <span class="px-2 py-1 text-xs font-semibold rounded-full bg-red-100 text-red-800">已禁用</span>
                            </td>
                            <td class="px-6 py-4 whitespace-nowrap text-sm font-medium">
                                <button class="text-blue-600 hover:text-blue-900 mr-3">编辑</button>
                                <button class="text-red-600 hover:text-red-900">删除</button>
                            </td>
                        </tr>
                    </tbody>
                </table>
            </div>

            <div class="px-6 py-4 bg-gray-50 border-t">
                <div class="flex items-center justify-between">
                    <div class="text-sm text-gray-700">
                        显示 <span class="font-medium">1</span> 到 <span class="font-medium">3</span> 条，共 <span class="font-medium">3</span> 条记录
                    </div>
                    <div class="flex space-x-2">
                        <button class="px-3 py-1 text-sm bg-gray-200 text-gray-600 rounded hover:bg-gray-300">上一页</button>
                        <button class="px-3 py-1 text-sm bg-blue-600 text-white rounded hover:bg-blue-700">1</button>
                        <button class="px-3 py-1 text-sm bg-gray-200 text-gray-600 rounded hover:bg-gray-300">下一页</button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script>
        // 添加表格交互功能
        document.querySelectorAll('button').forEach(button => {
            if (button.textContent === '编辑') {
                button.addEventListener('click', function() {
                    alert('编辑功能 - 这是一个演示');
                });
            } else if (button.textContent === '删除') {
                button.addEventListener('click', function() {
                    if (confirm('确定要删除这条记录吗？')) {
                        alert('删除功能 - 这是一个演示');
                    }
                });
            }
        });
    </script>
</body>
</html>"""


def generate_form_component(prompt: str) -> str:
    """生成表单组件"""
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>用户注册表单</title>
    <link rel="stylesheet" href="/libs/css/tailwind-base.css">
    <link rel="stylesheet" href="/libs/css/local-fonts.css">
    <script src="/libs/js/tailwindcss.min.js"></script>
</head>
<body class="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen flex items-center justify-center p-4">
    <div class="bg-white rounded-xl shadow-xl p-8 max-w-md w-full">
        <div class="text-center mb-8">
            <h1 class="text-3xl font-bold text-gray-800 mb-2">用户注册</h1>
            <p class="text-gray-600">创建您的新账户</p>
        </div>

        <form id="registerForm" class="space-y-6">
            <div>
                <label for="username" class="block text-sm font-medium text-gray-700 mb-2">用户名</label>
                <input type="text" id="username" name="username" required
                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                       placeholder="请输入用户名">
            </div>

            <div>
                <label for="email" class="block text-sm font-medium text-gray-700 mb-2">邮箱地址</label>
                <input type="email" id="email" name="email" required
                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                       placeholder="请输入邮箱地址">
            </div>

            <div>
                <label for="password" class="block text-sm font-medium text-gray-700 mb-2">密码</label>
                <input type="password" id="password" name="password" required
                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                       placeholder="请输入密码">
            </div>

            <div>
                <label for="confirmPassword" class="block text-sm font-medium text-gray-700 mb-2">确认密码</label>
                <input type="password" id="confirmPassword" name="confirmPassword" required
                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                       placeholder="请再次输入密码">
            </div>

            <div>
                <label for="phone" class="block text-sm font-medium text-gray-700 mb-2">手机号码</label>
                <input type="tel" id="phone" name="phone"
                       class="w-full px-4 py-3 border border-gray-300 rounded-lg focus:ring-2 focus:ring-blue-500 focus:border-transparent transition duration-200"
                       placeholder="请输入手机号码（可选）">
            </div>

            <div class="flex items-center">
                <input type="checkbox" id="agreement" name="agreement" required
                       class="h-4 w-4 text-blue-600 focus:ring-blue-500 border-gray-300 rounded">
                <label for="agreement" class="ml-2 block text-sm text-gray-700">
                    我同意 <a href="#" class="text-blue-600 hover:text-blue-800">用户协议</a> 和 <a href="#" class="text-blue-600 hover:text-blue-800">隐私政策</a>
                </label>
            </div>

            <button type="submit"
                    class="w-full bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition duration-200 transform hover:scale-105">
                注册账户
            </button>
        </form>

        <div class="mt-6 text-center">
            <p class="text-gray-600">
                已有账户？ <a href="#" class="text-blue-600 hover:text-blue-800 font-medium">立即登录</a>
            </p>
        </div>
    </div>

    <script>
        document.getElementById('registerForm').addEventListener('submit', function(e) {
            e.preventDefault();

            const password = document.getElementById('password').value;
            const confirmPassword = document.getElementById('confirmPassword').value;

            if (password !== confirmPassword) {
                alert('两次输入的密码不一致，请重新输入！');
                return;
            }

            if (password.length < 6) {
                alert('密码长度至少为6位！');
                return;
            }

            alert('注册成功！这是一个演示页面。');
        });
    </script>
</body>
</html>"""


def generate_ppt_content(prompt: str) -> str:
    """根据prompt生成PPT内容"""
    prompt_lower = prompt.lower()

    if any(keyword in prompt_lower for keyword in ['ai', '人工智能', '技术']):
        return """# AI技术发展趋势 - 专业演示

## 第一页：AI技术概览
### 人工智能的定义与发展
- 🤖 **定义**：模拟人类智能的计算机系统
- 📈 **发展历程**：从1956年达特茅斯会议至今
- 🌟 **核心技术**：机器学习、深度学习、自然语言处理
- 🎯 **应用领域**：医疗、金融、教育、交通等

## 第二页：当前AI技术热点
### 主要技术方向
- 🧠 **大语言模型**：GPT、BERT、ChatGPT等
- 👁️ **计算机视觉**：图像识别、目标检测
- 🗣️ **语音技术**：语音识别、语音合成
- 🤖 **机器人技术**：自动驾驶、服务机器人

## 第三页：AI技术应用案例
### 实际应用场景
- 🏥 **医疗健康**：疾病诊断、药物研发
- 🏦 **金融服务**：风险控制、智能投顾
- 🎓 **教育培训**：个性化学习、智能辅导
- 🚗 **智能交通**：自动驾驶、交通优化

## 第四页：未来发展趋势
### AI技术展望
- 🔮 **通用人工智能**：AGI的发展路径
- 🌐 **边缘计算**：AI模型轻量化部署
- 🔒 **AI安全**：可解释性、隐私保护
- 🤝 **人机协作**：增强人类能力而非替代

## 第五页：挑战与机遇
### 发展中的关键问题
- ⚖️ **伦理问题**：AI偏见、决策透明度
- 💼 **就业影响**：职业转型、技能升级
- 🔐 **数据安全**：隐私保护、数据治理
- 🌍 **全球合作**：技术标准、监管框架

## 第六页：总结与展望
### 关键要点
- ✅ AI技术正在快速发展并深度融入各行各业
- ✅ 需要平衡技术创新与伦理责任
- ✅ 人才培养和技能升级至关重要
- ✅ 国际合作是推动AI健康发展的关键"""

    elif any(keyword in prompt_lower for keyword in ['公司', '企业', '商业', '业务']):
        return """# 企业数字化转型战略 - 商业演示

## 第一页：数字化转型概述
### 什么是数字化转型
- 💡 **定义**：利用数字技术重塑业务模式和运营方式
- 🎯 **目标**：提升效率、创新服务、增强竞争力
- 📊 **现状**：全球企业数字化转型加速
- 🚀 **趋势**：从数字化到智能化的演进

## 第二页：转型驱动因素
### 推动数字化转型的关键因素
- 🌐 **技术发展**：云计算、大数据、AI、IoT
- 👥 **客户需求**：个性化、便捷性、实时响应
- 🏢 **市场竞争**：新兴企业的颠覆性创新
- 📈 **业务增长**：新收入来源、成本优化

## 第三页：转型关键领域
### 数字化转型的核心方向
- 💼 **业务流程**：自动化、智能化改造
- 👨‍💼 **客户体验**：全渠道、个性化服务
- 📱 **产品服务**：数字化产品创新
- 🏗️ **组织架构**：敏捷组织、数字化文化

## 第四页：实施策略
### 数字化转型实施路径
- 🎯 **战略规划**：明确转型目标和路线图
- 🛠️ **技术选型**：选择合适的数字化技术栈
- 👥 **人才培养**：数字化技能提升和组织变革
- 📊 **数据驱动**：建立数据分析和决策体系

## 第五页：成功案例
### 行业数字化转型典型案例
- 🛒 **零售行业**：全渠道购物体验
- 🏭 **制造业**：智能工厂、工业4.0
- 🏦 **金融服务**：数字银行、移动支付
- 🎓 **教育行业**：在线学习、智慧校园

## 第六页：挑战与建议
### 转型过程中的关键挑战
- 💰 **投资回报**：平衡短期成本与长期收益
- 🔒 **安全风险**：数据安全、网络安全
- 👥 **组织变革**：员工适应、文化转变
- 🎯 **执行落地**：从战略到实施的有效转化"""

    else:
        return f"""# {prompt} - 专业演示

## 第一页：主题介绍
### {prompt}
- 📋 **概述**：关于{prompt}的详细介绍
- 🎯 **目标**：深入了解相关内容
- 📊 **范围**：全面覆盖核心要点
- 💡 **价值**：提供实用的见解和建议

## 第二页：核心内容
### 主要特点
- ⭐ **特点一**：重要特征描述
- 🔧 **特点二**：关键功能说明
- 📈 **特点三**：优势和价值
- 🎨 **特点四**：创新和亮点

## 第三页：详细分析
### 深入探讨
- 🔍 **分析角度一**：从技术角度分析
- 💼 **分析角度二**：从商业角度分析
- 👥 **分析角度三**：从用户角度分析
- 🌍 **分析角度四**：从市场角度分析

## 第四页：实际应用
### 应用场景
- 🏢 **场景一**：企业级应用
- 👨‍💼 **场景二**：个人用户应用
- 🎓 **场景三**：教育培训应用
- 🔬 **场景四**：研究开发应用

## 第五页：未来展望
### 发展趋势
- 🚀 **趋势一**：技术发展方向
- 📊 **趋势二**：市场发展预测
- 🌟 **趋势三**：创新机会识别
- 🎯 **趋势四**：战略建议

## 第六页：总结
### 关键要点
- ✅ 核心价值和重要性
- ✅ 实际应用的可行性
- ✅ 未来发展的潜力
- ✅ 行动建议和下一步"""


def generate_card_component(prompt: str) -> str:
    """生成卡片组件"""
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>卡片组件展示</title>
    <link rel="stylesheet" href="/libs/css/tailwind-base.css">
    <link rel="stylesheet" href="/libs/css/local-fonts.css">
    <script src="/libs/js/tailwindcss.min.js"></script>
</head>
<body class="bg-gray-100 min-h-screen p-4">
    <div class="max-w-6xl mx-auto">
        <h1 class="text-3xl font-bold text-gray-800 mb-8 text-center">卡片组件展示</h1>

        <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            <!-- 产品卡片 -->
            <div class="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition duration-300">
                <div class="h-48 bg-gradient-to-r from-blue-500 to-purple-600"></div>
                <div class="p-6">
                    <h3 class="text-xl font-semibold text-gray-800 mb-2">产品展示卡片</h3>
                    <p class="text-gray-600 mb-4">这是一个产品展示卡片的示例，可以用来展示产品信息、特性和价格等内容。</p>
                    <div class="flex items-center justify-between">
                        <span class="text-2xl font-bold text-blue-600">¥299</span>
                        <button class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition duration-200">
                            立即购买
                        </button>
                    </div>
                </div>
            </div>

            <!-- 用户信息卡片 -->
            <div class="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition duration-300">
                <div class="p-6">
                    <div class="flex items-center mb-4">
                        <div class="h-16 w-16 rounded-full bg-green-500 flex items-center justify-center text-white text-xl font-bold">
                            张
                        </div>
                        <div class="ml-4">
                            <h3 class="text-xl font-semibold text-gray-800">张三</h3>
                            <p class="text-gray-600">高级开发工程师</p>
                        </div>
                    </div>
                    <p class="text-gray-600 mb-4">专注于前端开发和用户体验设计，拥有5年以上的开发经验。</p>
                    <div class="flex space-x-2">
                        <button class="flex-1 bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition duration-200">
                            查看详情
                        </button>
                        <button class="flex-1 border border-blue-600 text-blue-600 hover:bg-blue-50 py-2 rounded-lg transition duration-200">
                            发送消息
                        </button>
                    </div>
                </div>
            </div>

            <!-- 统计卡片 -->
            <div class="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition duration-300">
                <div class="p-6">
                    <div class="flex items-center justify-between mb-4">
                        <h3 class="text-lg font-semibold text-gray-800">月度销售</h3>
                        <div class="h-8 w-8 rounded-full bg-green-100 flex items-center justify-center">
                            <span class="text-green-600 text-sm">↗</span>
                        </div>
                    </div>
                    <div class="mb-4">
                        <div class="text-3xl font-bold text-gray-800">¥128,500</div>
                        <div class="text-sm text-green-600">+12.5% 较上月</div>
                    </div>
                    <div class="w-full bg-gray-200 rounded-full h-2">
                        <div class="bg-green-600 h-2 rounded-full" style="width: 75%"></div>
                    </div>
                    <div class="text-sm text-gray-600 mt-2">目标完成度: 75%</div>
                </div>
            </div>

            <!-- 文章卡片 -->
            <div class="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition duration-300">
                <div class="h-32 bg-gradient-to-r from-purple-500 to-pink-600"></div>
                <div class="p-6">
                    <div class="text-sm text-gray-500 mb-2">2024年8月6日</div>
                    <h3 class="text-xl font-semibold text-gray-800 mb-2">AI技术发展趋势</h3>
                    <p class="text-gray-600 mb-4">探讨人工智能技术的最新发展趋势和未来应用前景...</p>
                    <div class="flex items-center justify-between">
                        <div class="flex items-center space-x-2">
                            <span class="text-sm text-gray-500">阅读时间: 5分钟</span>
                        </div>
                        <button class="text-blue-600 hover:text-blue-800 font-medium">
                            阅读更多
                        </button>
                    </div>
                </div>
            </div>

            <!-- 通知卡片 -->
            <div class="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition duration-300">
                <div class="p-6">
                    <div class="flex items-start">
                        <div class="h-10 w-10 rounded-full bg-yellow-100 flex items-center justify-center mr-4">
                            <span class="text-yellow-600">⚠</span>
                        </div>
                        <div class="flex-1">
                            <h3 class="text-lg font-semibold text-gray-800 mb-2">系统维护通知</h3>
                            <p class="text-gray-600 mb-4">系统将于今晚22:00-24:00进行维护升级，期间可能影响部分功能使用。</p>
                            <div class="flex space-x-2">
                                <button class="bg-yellow-600 hover:bg-yellow-700 text-white px-4 py-2 rounded-lg text-sm transition duration-200">
                                    了解详情
                                </button>
                                <button class="text-gray-600 hover:text-gray-800 px-4 py-2 text-sm transition duration-200">
                                    稍后提醒
                                </button>
                            </div>
                        </div>
                    </div>
                </div>
            </div>

            <!-- 功能卡片 -->
            <div class="bg-white rounded-lg shadow-lg overflow-hidden hover:shadow-xl transition duration-300">
                <div class="p-6">
                    <div class="text-center">
                        <div class="h-16 w-16 rounded-full bg-blue-100 flex items-center justify-center mx-auto mb-4">
                            <span class="text-blue-600 text-2xl">🚀</span>
                        </div>
                        <h3 class="text-xl font-semibold text-gray-800 mb-2">快速部署</h3>
                        <p class="text-gray-600 mb-4">一键部署您的应用到云端，支持多种部署环境和配置选项。</p>
                        <button class="w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg transition duration-200">
                            开始部署
                        </button>
                    </div>
                </div>
            </div>
        </div>
    </div>

    <script>
        // 为所有按钮添加点击事件
        document.querySelectorAll('button').forEach(button => {
            button.addEventListener('click', function() {
                const originalText = this.textContent;
                this.textContent = '已点击!';

                setTimeout(() => {
                    this.textContent = originalText;
                }, 1500);
            });
        });
    </script>
</body>
</html>"""


def generate_navigation_component(prompt: str) -> str:
    """生成导航组件"""
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>导航菜单组件</title>
    <link rel="stylesheet" href="/libs/css/tailwind-base.css">
    <link rel="stylesheet" href="/libs/css/local-fonts.css">
    <script src="/libs/js/tailwindcss.min.js"></script>
</head>
<body class="bg-gray-100 min-h-screen">
    <!-- 顶部导航栏 -->
    <nav class="bg-white shadow-lg">
        <div class="max-w-7xl mx-auto px-4">
            <div class="flex justify-between items-center h-16">
                <!-- Logo -->
                <div class="flex items-center">
                    <div class="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
                        <span class="text-white font-bold">J</span>
                    </div>
                    <span class="ml-2 text-xl font-bold text-gray-800">JoinAI</span>
                </div>

                <!-- 桌面端菜单 -->
                <div class="hidden md:flex items-center space-x-8">
                    <a href="#" class="text-blue-600 hover:text-blue-800 font-medium">首页</a>
                    <a href="#" class="text-gray-600 hover:text-gray-800">产品</a>
                    <a href="#" class="text-gray-600 hover:text-gray-800">解决方案</a>
                    <a href="#" class="text-gray-600 hover:text-gray-800">文档</a>
                    <a href="#" class="text-gray-600 hover:text-gray-800">关于我们</a>
                </div>

                <!-- 用户菜单 -->
                <div class="hidden md:flex items-center space-x-4">
                    <button class="text-gray-600 hover:text-gray-800">登录</button>
                    <button class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition duration-200">
                        注册
                    </button>
                </div>

                <!-- 移动端菜单按钮 -->
                <div class="md:hidden">
                    <button id="mobileMenuBtn" class="text-gray-600 hover:text-gray-800">
                        <svg class="h-6 w-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M4 6h16M4 12h16M4 18h16" />
                        </svg>
                    </button>
                </div>
            </div>
        </div>

        <!-- 移动端菜单 -->
        <div id="mobileMenu" class="md:hidden hidden bg-white border-t">
            <div class="px-4 py-2 space-y-2">
                <a href="#" class="block text-blue-600 hover:text-blue-800 font-medium py-2">首页</a>
                <a href="#" class="block text-gray-600 hover:text-gray-800 py-2">产品</a>
                <a href="#" class="block text-gray-600 hover:text-gray-800 py-2">解决方案</a>
                <a href="#" class="block text-gray-600 hover:text-gray-800 py-2">文档</a>
                <a href="#" class="block text-gray-600 hover:text-gray-800 py-2">关于我们</a>
                <div class="border-t pt-2 mt-2">
                    <button class="block w-full text-left text-gray-600 hover:text-gray-800 py-2">登录</button>
                    <button class="block w-full bg-blue-600 hover:bg-blue-700 text-white py-2 rounded-lg mt-2 transition duration-200">
                        注册
                    </button>
                </div>
            </div>
        </div>
    </nav>

    <!-- 侧边导航栏 -->
    <div class="flex">
        <aside class="w-64 bg-white shadow-lg min-h-screen">
            <div class="p-4">
                <h2 class="text-lg font-semibold text-gray-800 mb-4">功能菜单</h2>
                <nav class="space-y-2">
                    <a href="#" class="flex items-center px-4 py-2 text-blue-600 bg-blue-50 rounded-lg">
                        <span class="mr-3">📊</span>
                        仪表板
                    </a>
                    <a href="#" class="flex items-center px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg">
                        <span class="mr-3">👥</span>
                        用户管理
                    </a>
                    <a href="#" class="flex items-center px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg">
                        <span class="mr-3">📁</span>
                        项目管理
                    </a>
                    <a href="#" class="flex items-center px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg">
                        <span class="mr-3">📈</span>
                        数据分析
                    </a>
                    <a href="#" class="flex items-center px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg">
                        <span class="mr-3">⚙️</span>
                        系统设置
                    </a>
                </nav>

                <div class="mt-8">
                    <h3 class="text-sm font-medium text-gray-500 mb-2">快捷操作</h3>
                    <div class="space-y-2">
                        <button class="w-full text-left px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg">
                            <span class="mr-3">➕</span>
                            新建项目
                        </button>
                        <button class="w-full text-left px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg">
                            <span class="mr-3">📤</span>
                            导出数据
                        </button>
                        <button class="w-full text-left px-4 py-2 text-gray-600 hover:text-gray-800 hover:bg-gray-50 rounded-lg">
                            <span class="mr-3">🔄</span>
                            同步数据
                        </button>
                    </div>
                </div>
            </div>
        </aside>

        <!-- 主内容区域 -->
        <main class="flex-1 p-8">
            <div class="max-w-4xl">
                <h1 class="text-3xl font-bold text-gray-800 mb-6">导航组件演示</h1>
                <div class="bg-white rounded-lg shadow-lg p-6">
                    <h2 class="text-xl font-semibold text-gray-800 mb-4">功能特点</h2>
                    <ul class="space-y-2 text-gray-600">
                        <li>✅ 响应式设计，支持桌面和移动设备</li>
                        <li>✅ 顶部导航栏，包含Logo、主菜单和用户操作</li>
                        <li>✅ 侧边导航栏，提供功能菜单和快捷操作</li>
                        <li>✅ 移动端适配，包含折叠菜单</li>
                        <li>✅ 悬停效果和活跃状态指示</li>
                        <li>✅ 清晰的视觉层次和用户体验</li>
                    </ul>
                </div>
            </div>
        </main>
    </div>

    <script>
        // 移动端菜单切换
        document.getElementById('mobileMenuBtn').addEventListener('click', function() {
            const mobileMenu = document.getElementById('mobileMenu');
            mobileMenu.classList.toggle('hidden');
        });

        // 侧边栏菜单点击事件
        document.querySelectorAll('aside a, aside button').forEach(item => {
            item.addEventListener('click', function(e) {
                if (this.tagName === 'A') {
                    e.preventDefault();
                }

                // 移除其他活跃状态
                document.querySelectorAll('aside a').forEach(link => {
                    link.classList.remove('text-blue-600', 'bg-blue-50');
                    link.classList.add('text-gray-600');
                });

                // 添加当前活跃状态
                if (this.tagName === 'A') {
                    this.classList.remove('text-gray-600');
                    this.classList.add('text-blue-600', 'bg-blue-50');
                }

                alert(`点击了: ${this.textContent.trim()}`);
            });
        });
    </script>
</body>
</html>"""


def generate_generic_component(prompt: str) -> str:
    """生成通用组件"""
    return f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>{prompt} - 自定义组件</title>
    <link rel="stylesheet" href="/libs/css/tailwind-base.css">
    <link rel="stylesheet" href="/libs/css/local-fonts.css">
    <script src="/libs/js/tailwindcss.min.js"></script>
</head>
<body class="bg-gradient-to-br from-blue-50 to-indigo-100 min-h-screen flex items-center justify-center p-4">
    <div class="bg-white rounded-xl shadow-xl p-8 max-w-2xl w-full">
        <div class="text-center mb-8">
            <div class="h-16 w-16 bg-blue-600 rounded-full flex items-center justify-center mx-auto mb-4">
                <span class="text-white text-2xl">✨</span>
            </div>
            <h1 class="text-3xl font-bold text-gray-800 mb-2">{prompt}</h1>
            <p class="text-gray-600">根据您的需求定制的UI组件</p>
        </div>

        <div class="space-y-6">
            <div class="bg-gray-50 rounded-lg p-6">
                <h2 class="text-xl font-semibold text-gray-800 mb-4">组件特性</h2>
                <div class="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div class="flex items-center">
                        <div class="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                            <span class="text-green-600 text-sm">✓</span>
                        </div>
                        <span class="text-gray-700">响应式设计</span>
                    </div>
                    <div class="flex items-center">
                        <div class="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                            <span class="text-green-600 text-sm">✓</span>
                        </div>
                        <span class="text-gray-700">现代化样式</span>
                    </div>
                    <div class="flex items-center">
                        <div class="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                            <span class="text-green-600 text-sm">✓</span>
                        </div>
                        <span class="text-gray-700">交互效果</span>
                    </div>
                    <div class="flex items-center">
                        <div class="h-8 w-8 bg-green-100 rounded-full flex items-center justify-center mr-3">
                            <span class="text-green-600 text-sm">✓</span>
                        </div>
                        <span class="text-gray-700">易于定制</span>
                    </div>
                </div>
            </div>

            <div class="bg-blue-50 rounded-lg p-6">
                <h3 class="text-lg font-semibold text-gray-800 mb-3">用户输入内容</h3>
                <div class="bg-white rounded-lg p-4 border-l-4 border-blue-600">
                    <p class="text-gray-700 italic">"{prompt}"</p>
                </div>
            </div>

            <div class="flex space-x-4">
                <button class="flex-1 bg-blue-600 hover:bg-blue-700 text-white font-medium py-3 px-6 rounded-lg transition duration-200 transform hover:scale-105">
                    主要操作
                </button>
                <button class="flex-1 border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white font-medium py-3 px-6 rounded-lg transition duration-200">
                    次要操作
                </button>
            </div>

            <div class="text-center">
                <p class="text-gray-600 text-sm">
                    这是根据您的输入 "<strong>{prompt}</strong>" 生成的自定义UI组件
                </p>
            </div>
        </div>
    </div>

    <script>
        // 添加交互效果
        document.querySelectorAll('button').forEach(button => {{
            button.addEventListener('click', function() {{
                const originalText = this.textContent;
                this.textContent = '操作成功!';
                this.style.transform = 'scale(0.95)';

                setTimeout(() => {{
                    this.textContent = originalText;
                    this.style.transform = '';
                }}, 1500);
            }});
        }});

        // 添加页面加载动画
        document.addEventListener('DOMContentLoaded', function() {{
            const container = document.querySelector('.bg-white');
            container.style.opacity = '0';
            container.style.transform = 'translateY(20px)';

            setTimeout(() => {{
                container.style.transition = 'all 0.5s ease-out';
                container.style.opacity = '1';
                container.style.transform = 'translateY(0)';
            }}, 100);
        }});
    </script>
</body>
</html>"""


def generate_chart_component(prompt: str) -> str:
    """生成图表组件"""
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>数据图表展示</title>
    <link rel="stylesheet" href="/libs/css/tailwind-base.css">
    <link rel="stylesheet" href="/libs/css/local-fonts.css">
    <script src="/libs/js/tailwindcss.min.js"></script>
    <script src="/libs/js/chart.min.js"></script>
</head>
<body class="bg-gray-100 min-h-screen p-4">
    <div class="max-w-7xl mx-auto">
        <h1 class="text-3xl font-bold text-gray-800 mb-8 text-center">数据可视化图表</h1>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 mb-6">
            <!-- 柱状图 -->
            <div class="bg-white rounded-lg shadow-lg p-6">
                <h2 class="text-xl font-semibold text-gray-800 mb-4">月度销售数据</h2>
                <canvas id="barChart" width="400" height="200"></canvas>
            </div>

            <!-- 饼图 -->
            <div class="bg-white rounded-lg shadow-lg p-6">
                <h2 class="text-xl font-semibold text-gray-800 mb-4">产品类别分布</h2>
                <canvas id="pieChart" width="400" height="200"></canvas>
            </div>
        </div>

        <div class="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <!-- 折线图 -->
            <div class="bg-white rounded-lg shadow-lg p-6">
                <h2 class="text-xl font-semibold text-gray-800 mb-4">用户增长趋势</h2>
                <canvas id="lineChart" width="400" height="200"></canvas>
            </div>

            <!-- 环形图 -->
            <div class="bg-white rounded-lg shadow-lg p-6">
                <h2 class="text-xl font-semibold text-gray-800 mb-4">任务完成情况</h2>
                <canvas id="doughnutChart" width="400" height="200"></canvas>
            </div>
        </div>

        <!-- 数据统计卡片 -->
        <div class="grid grid-cols-1 md:grid-cols-4 gap-6 mt-6">
            <div class="bg-white rounded-lg shadow-lg p-6 text-center">
                <div class="text-3xl font-bold text-blue-600 mb-2">1,234</div>
                <div class="text-gray-600">总用户数</div>
                <div class="text-sm text-green-600 mt-1">+12% 本月</div>
            </div>
            <div class="bg-white rounded-lg shadow-lg p-6 text-center">
                <div class="text-3xl font-bold text-green-600 mb-2">¥89,500</div>
                <div class="text-gray-600">月度收入</div>
                <div class="text-sm text-green-600 mt-1">+8% 本月</div>
            </div>
            <div class="bg-white rounded-lg shadow-lg p-6 text-center">
                <div class="text-3xl font-bold text-purple-600 mb-2">456</div>
                <div class="text-gray-600">活跃项目</div>
                <div class="text-sm text-red-600 mt-1">-3% 本月</div>
            </div>
            <div class="bg-white rounded-lg shadow-lg p-6 text-center">
                <div class="text-3xl font-bold text-orange-600 mb-2">98.5%</div>
                <div class="text-gray-600">系统可用性</div>
                <div class="text-sm text-green-600 mt-1">+0.2% 本月</div>
            </div>
        </div>
    </div>

    <script>
        // 柱状图
        const barCtx = document.getElementById('barChart').getContext('2d');
        new Chart(barCtx, {
            type: 'bar',
            data: {
                labels: ['1月', '2月', '3月', '4月', '5月', '6月'],
                datasets: [{
                    label: '销售额 (万元)',
                    data: [12, 19, 3, 5, 2, 3],
                    backgroundColor: 'rgba(59, 130, 246, 0.8)',
                    borderColor: 'rgba(59, 130, 246, 1)',
                    borderWidth: 1
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });

        // 饼图
        const pieCtx = document.getElementById('pieChart').getContext('2d');
        new Chart(pieCtx, {
            type: 'pie',
            data: {
                labels: ['电子产品', '服装', '食品', '图书', '其他'],
                datasets: [{
                    data: [30, 25, 20, 15, 10],
                    backgroundColor: [
                        'rgba(59, 130, 246, 0.8)',
                        'rgba(16, 185, 129, 0.8)',
                        'rgba(245, 158, 11, 0.8)',
                        'rgba(239, 68, 68, 0.8)',
                        'rgba(139, 92, 246, 0.8)'
                    ]
                }]
            },
            options: {
                responsive: true
            }
        });

        // 折线图
        const lineCtx = document.getElementById('lineChart').getContext('2d');
        new Chart(lineCtx, {
            type: 'line',
            data: {
                labels: ['1月', '2月', '3月', '4月', '5月', '6月'],
                datasets: [{
                    label: '新增用户',
                    data: [65, 59, 80, 81, 56, 55],
                    borderColor: 'rgba(16, 185, 129, 1)',
                    backgroundColor: 'rgba(16, 185, 129, 0.1)',
                    tension: 0.4
                }]
            },
            options: {
                responsive: true,
                scales: {
                    y: {
                        beginAtZero: true
                    }
                }
            }
        });

        // 环形图
        const doughnutCtx = document.getElementById('doughnutChart').getContext('2d');
        new Chart(doughnutCtx, {
            type: 'doughnut',
            data: {
                labels: ['已完成', '进行中', '待开始'],
                datasets: [{
                    data: [70, 20, 10],
                    backgroundColor: [
                        'rgba(16, 185, 129, 0.8)',
                        'rgba(245, 158, 11, 0.8)',
                        'rgba(156, 163, 175, 0.8)'
                    ]
                }]
            },
            options: {
                responsive: true
            }
        });
    </script>
</body>
</html>"""


def generate_page_component(prompt: str) -> str:
    """生成完整页面组件"""
    return """<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>企业官网首页</title>
    <link rel="stylesheet" href="/libs/css/tailwind-base.css">
    <link rel="stylesheet" href="/libs/css/local-fonts.css">
    <link rel="stylesheet" href="/libs/css/animate.min.css">
    <script src="/libs/js/tailwindcss.min.js"></script>
</head>
<body class="bg-white">
    <!-- 导航栏 -->
    <nav class="bg-white shadow-lg fixed w-full z-50">
        <div class="max-w-7xl mx-auto px-4">
            <div class="flex justify-between items-center h-16">
                <div class="flex items-center">
                    <div class="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
                        <span class="text-white font-bold">J</span>
                    </div>
                    <span class="ml-2 text-xl font-bold text-gray-800">JoinAI</span>
                </div>
                <div class="hidden md:flex items-center space-x-8">
                    <a href="#" class="text-blue-600 hover:text-blue-800 font-medium">首页</a>
                    <a href="#" class="text-gray-600 hover:text-gray-800">产品</a>
                    <a href="#" class="text-gray-600 hover:text-gray-800">解决方案</a>
                    <a href="#" class="text-gray-600 hover:text-gray-800">关于我们</a>
                    <button class="bg-blue-600 hover:bg-blue-700 text-white px-4 py-2 rounded-lg transition duration-200">
                        免费试用
                    </button>
                </div>
            </div>
        </div>
    </nav>

    <!-- 英雄区域 -->
    <section class="pt-16 bg-gradient-to-br from-blue-50 to-indigo-100">
        <div class="max-w-7xl mx-auto px-4 py-20">
            <div class="text-center">
                <h1 class="text-5xl font-bold text-gray-800 mb-6 animate__animated animate__fadeInUp">
                    AI驱动的智能解决方案
                </h1>
                <p class="text-xl text-gray-600 mb-8 max-w-3xl mx-auto animate__animated animate__fadeInUp animate__delay-1s">
                    利用人工智能技术，为您的业务提供创新的解决方案，提升效率，降低成本，创造更大价值
                </p>
                <div class="flex flex-col sm:flex-row gap-4 justify-center animate__animated animate__fadeInUp animate__delay-2s">
                    <button class="bg-blue-600 hover:bg-blue-700 text-white px-8 py-3 rounded-lg text-lg font-medium transition duration-200 transform hover:scale-105">
                        立即开始
                    </button>
                    <button class="border-2 border-blue-600 text-blue-600 hover:bg-blue-600 hover:text-white px-8 py-3 rounded-lg text-lg font-medium transition duration-200">
                        了解更多
                    </button>
                </div>
            </div>
        </div>
    </section>

    <!-- 特性介绍 -->
    <section class="py-20 bg-white">
        <div class="max-w-7xl mx-auto px-4">
            <div class="text-center mb-16">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">为什么选择我们</h2>
                <p class="text-gray-600 max-w-2xl mx-auto">我们提供全面的AI解决方案，帮助企业实现数字化转型</p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div class="text-center p-6 rounded-lg hover:shadow-lg transition duration-300">
                    <div class="h-16 w-16 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <span class="text-blue-600 text-2xl">🚀</span>
                    </div>
                    <h3 class="text-xl font-semibold text-gray-800 mb-3">快速部署</h3>
                    <p class="text-gray-600">一键部署，快速上线，让您的AI应用立即投入使用</p>
                </div>

                <div class="text-center p-6 rounded-lg hover:shadow-lg transition duration-300">
                    <div class="h-16 w-16 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <span class="text-green-600 text-2xl">🛡️</span>
                    </div>
                    <h3 class="text-xl font-semibold text-gray-800 mb-3">安全可靠</h3>
                    <p class="text-gray-600">企业级安全保障，数据加密传输，保护您的隐私</p>
                </div>

                <div class="text-center p-6 rounded-lg hover:shadow-lg transition duration-300">
                    <div class="h-16 w-16 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-4">
                        <span class="text-purple-600 text-2xl">⚡</span>
                    </div>
                    <h3 class="text-xl font-semibold text-gray-800 mb-3">高性能</h3>
                    <p class="text-gray-600">优化的算法和架构，提供卓越的性能和用户体验</p>
                </div>
            </div>
        </div>
    </section>

    <!-- 产品展示 -->
    <section class="py-20 bg-gray-50">
        <div class="max-w-7xl mx-auto px-4">
            <div class="text-center mb-16">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">我们的产品</h2>
                <p class="text-gray-600 max-w-2xl mx-auto">提供多样化的AI产品和服务，满足不同行业需求</p>
            </div>

            <div class="grid grid-cols-1 lg:grid-cols-2 gap-8">
                <div class="bg-white rounded-lg shadow-lg overflow-hidden">
                    <div class="h-48 bg-gradient-to-r from-blue-500 to-purple-600"></div>
                    <div class="p-6">
                        <h3 class="text-xl font-semibold text-gray-800 mb-3">AI代码生成</h3>
                        <p class="text-gray-600 mb-4">智能代码生成工具，提升开发效率，减少重复工作</p>
                        <button class="text-blue-600 hover:text-blue-800 font-medium">了解详情 →</button>
                    </div>
                </div>

                <div class="bg-white rounded-lg shadow-lg overflow-hidden">
                    <div class="h-48 bg-gradient-to-r from-green-500 to-blue-600"></div>
                    <div class="p-6">
                        <h3 class="text-xl font-semibold text-gray-800 mb-3">智能数据分析</h3>
                        <p class="text-gray-600 mb-4">自动化数据分析和可视化，洞察业务趋势</p>
                        <button class="text-blue-600 hover:text-blue-800 font-medium">了解详情 →</button>
                    </div>
                </div>
            </div>
        </div>
    </section>

    <!-- 客户评价 -->
    <section class="py-20 bg-white">
        <div class="max-w-7xl mx-auto px-4">
            <div class="text-center mb-16">
                <h2 class="text-3xl font-bold text-gray-800 mb-4">客户评价</h2>
                <p class="text-gray-600 max-w-2xl mx-auto">听听我们的客户怎么说</p>
            </div>

            <div class="grid grid-cols-1 md:grid-cols-3 gap-8">
                <div class="bg-gray-50 rounded-lg p-6">
                    <div class="flex items-center mb-4">
                        <div class="h-12 w-12 bg-blue-500 rounded-full flex items-center justify-center text-white font-bold mr-4">
                            张
                        </div>
                        <div>
                            <div class="font-semibold text-gray-800">张总</div>
                            <div class="text-gray-600 text-sm">科技公司CEO</div>
                        </div>
                    </div>
                    <p class="text-gray-600">"JoinAI的解决方案帮助我们大大提升了开发效率，团队生产力提升了50%以上。"</p>
                </div>

                <div class="bg-gray-50 rounded-lg p-6">
                    <div class="flex items-center mb-4">
                        <div class="h-12 w-12 bg-green-500 rounded-full flex items-center justify-center text-white font-bold mr-4">
                            李
                        </div>
                        <div>
                            <div class="font-semibold text-gray-800">李经理</div>
                            <div class="text-gray-600 text-sm">制造企业CTO</div>
                        </div>
                    </div>
                    <p class="text-gray-600">"AI数据分析功能让我们能够更好地理解客户需求，优化产品设计。"</p>
                </div>

                <div class="bg-gray-50 rounded-lg p-6">
                    <div class="flex items-center mb-4">
                        <div class="h-12 w-12 bg-purple-500 rounded-full flex items-center justify-center text-white font-bold mr-4">
                            王
                        </div>
                        <div>
                            <div class="font-semibold text-gray-800">王主任</div>
                            <div class="text-gray-600 text-sm">教育机构负责人</div>
                        </div>
                    </div>
                    <p class="text-gray-600">"部署简单，使用方便，为我们的在线教育平台提供了强大的AI支持。"</p>
                </div>
            </div>
        </div>
    </section>

    <!-- 联系我们 -->
    <section class="py-20 bg-blue-600">
        <div class="max-w-7xl mx-auto px-4 text-center">
            <h2 class="text-3xl font-bold text-white mb-4">准备开始了吗？</h2>
            <p class="text-blue-100 mb-8 max-w-2xl mx-auto">立即体验我们的AI解决方案，开启您的智能化转型之旅</p>
            <div class="flex flex-col sm:flex-row gap-4 justify-center">
                <button class="bg-white text-blue-600 hover:bg-gray-100 px-8 py-3 rounded-lg text-lg font-medium transition duration-200">
                    免费试用
                </button>
                <button class="border-2 border-white text-white hover:bg-white hover:text-blue-600 px-8 py-3 rounded-lg text-lg font-medium transition duration-200">
                    联系销售
                </button>
            </div>
        </div>
    </section>

    <!-- 页脚 -->
    <footer class="bg-gray-800 text-white py-12">
        <div class="max-w-7xl mx-auto px-4">
            <div class="grid grid-cols-1 md:grid-cols-4 gap-8">
                <div>
                    <div class="flex items-center mb-4">
                        <div class="h-8 w-8 bg-blue-600 rounded-lg flex items-center justify-center">
                            <span class="text-white font-bold">J</span>
                        </div>
                        <span class="ml-2 text-xl font-bold">JoinAI</span>
                    </div>
                    <p class="text-gray-400">AI驱动的智能解决方案提供商</p>
                </div>

                <div>
                    <h3 class="text-lg font-semibold mb-4">产品</h3>
                    <ul class="space-y-2 text-gray-400">
                        <li><a href="#" class="hover:text-white">AI代码生成</a></li>
                        <li><a href="#" class="hover:text-white">数据分析</a></li>
                        <li><a href="#" class="hover:text-white">智能客服</a></li>
                    </ul>
                </div>

                <div>
                    <h3 class="text-lg font-semibold mb-4">支持</h3>
                    <ul class="space-y-2 text-gray-400">
                        <li><a href="#" class="hover:text-white">文档中心</a></li>
                        <li><a href="#" class="hover:text-white">技术支持</a></li>
                        <li><a href="#" class="hover:text-white">社区论坛</a></li>
                    </ul>
                </div>

                <div>
                    <h3 class="text-lg font-semibold mb-4">联系我们</h3>
                    <ul class="space-y-2 text-gray-400">
                        <li>邮箱: contact@joinai.com</li>
                        <li>电话: 400-123-4567</li>
                        <li>地址: 北京市朝阳区</li>
                    </ul>
                </div>
            </div>

            <div class="border-t border-gray-700 mt-8 pt-8 text-center text-gray-400">
                <p>&copy; 2024 JoinAI. 保留所有权利。</p>
            </div>
        </div>
    </footer>

    <script>
        // 平滑滚动
        document.querySelectorAll('a[href^="#"]').forEach(anchor => {
            anchor.addEventListener('click', function (e) {
                e.preventDefault();
                const target = document.querySelector(this.getAttribute('href'));
                if (target) {
                    target.scrollIntoView({
                        behavior: 'smooth'
                    });
                }
            });
        });

        // 按钮点击效果
        document.querySelectorAll('button').forEach(button => {
            button.addEventListener('click', function() {
                if (this.textContent.includes('免费试用') || this.textContent.includes('立即开始')) {
                    alert('欢迎体验我们的产品！这是一个演示页面。');
                } else if (this.textContent.includes('联系销售') || this.textContent.includes('了解更多')) {
                    alert('感谢您的关注！我们的销售团队会尽快与您联系。');
                }
            });
        });
    </script>
</body>
</html>"""


def create_openai_client(model_value: str = "deepseek-chat") -> AsyncOpenAI:
    """创建OpenAI客户端"""
    config = get_provider_config(model_value)
    logger.info(f"[ASK-AI] Using provider: {config['name']}, baseUrl: {config['base_url']}, model: {model_value}")

    return AsyncOpenAI(
        api_key=config["api_key"],
        base_url=config["base_url"],
    )



@router.post("/ask-ai")
async def post_ask_ai(request: AIGenerateRequest):
    """
    POST方法 - 首次生成，流式响应
    兼容原项目的POST /api/ask-ai
    支持离线模式
    """
    try:
        # Debug log
        logger.info(f"[ASK-AI][POST] mode: {request.mode}")
        logger.info(f"[ASK-AI][POST] prompt: {request.prompt[:100]}...")
        logger.info(f"[ASK-AI][POST] using model: {request.model}")
        logger.info(f"[ASK-AI][POST] offline_mode: {settings.offline_mode}")

        # 检查是否为离线模式
        if settings.offline_mode:
            async def generate_offline():
                """离线模式的流式响应"""
                response = get_offline_response(request.prompt, request.mode)

                # 模拟流式输出
                chunk_size = 50
                for i in range(0, len(response), chunk_size):
                    chunk = response[i:i + chunk_size]
                    sse_data = json.dumps({"content": chunk})
                    yield f"data: {sse_data}\n\n"
                    await asyncio.sleep(0.05)  # 模拟网络延迟

                # 发送完成信号
                yield f"data: {json.dumps({'done': True})}\n\n"

            return StreamingResponse(
                generate_offline(),
                media_type="text/plain",
                headers={
                    "Cache-Control": "no-cache",
                    "Connection": "keep-alive",
                    "Access-Control-Allow-Origin": "*",
                    "Access-Control-Allow-Headers": "*",
                }
            )

        # 在线模式 - 原有逻辑
        # 根据选择的模型创建客户端
        openai = create_openai_client(request.model)

        async def generate():
            complete_response = ""

            try:
                openai_stream = await openai.chat.completions.create(
                    model=request.model,
                    messages=[
                        {
                            "role": "system",
                            "content": PPT_INITIAL_SYSTEM_PROMPT if request.mode == "ppt" else INITIAL_SYSTEM_PROMPT,
                        },
                        {
                            "role": "user",
                            "content": (
                                f"Here is my current design as a markdown:\n\n{request.redesignMarkdown}\n\nNow, please create a new design based on this markdown."
                                if request.redesignMarkdown
                                else f"Here is my current HTML code:\n\n```html\n{request.html}\n```\n\nNow, please create a new design based on this HTML."
                                if request.html
                                else request.prompt
                            ),
                        },
                    ],
                    stream=True,
                    max_tokens=16384,  # 设置为16K，充分利用DeepSeek V3的token限制
                )

                async for chunk in openai_stream:
                    content = chunk.choices[0].delta.content or ""
                    if content:
                        # 输出SSE格式的数据
                        sse_data = json.dumps({"content": content})
                        yield f"data: {sse_data}\n\n"
                        complete_response += content

                    if complete_response.find("</html>") != -1:
                        break

                # 发送完成信号
                yield f"data: {json.dumps({'done': True})}\n\n"

            except Exception as err:
                logger.error(f"[ASK-AI][POST] Error: {err}")
                error_message = json.dumps({"ok": False, "message": str(err)})
                yield error_message

        return StreamingResponse(
            generate(),
            media_type="text/event-stream",
            headers={
                "Content-Type": "text/event-stream",
                "Cache-Control": "no-cache",
                "Connection": "keep-alive",
                "Access-Control-Allow-Origin": "*",
                "Access-Control-Allow-Headers": "Content-Type",
            },
        )

    except Exception as e:
        logger.error(f"[ASK-AI][POST] Error: {str(e)}")
        raise HTTPException(status_code=500, detail=str(e))


@router.put("/ask-ai")
async def put_ask_ai(request: AIEditRequest):
    """
    PUT方法 - 局部修改，JSON响应
    兼容原项目的PUT /api/ask-ai
    """
    if not request.prompt or not request.html:
        raise HTTPException(
            status_code=400,
            detail={"ok": False, "error": "Missing required fields"}
        )

    try:
        # 根据选择的模型创建客户端
        openai = create_openai_client(request.model)

        response = await openai.chat.completions.create(
            model=request.model,
            messages=[
                {
                    "role": "system",
                    "content": PPT_FOLLOWUP_SYSTEM_PROMPT if request.mode == "ppt" else FOLLOW_UP_SYSTEM_PROMPT
                },
                {
                    "role": "user",
                    "content": request.previousPrompt or "You are modifying the HTML file based on the user's request.",
                },
                {
                    "role": "assistant",
                    "content": f"The current code is: \n```html\n{request.html}\n```" + (f"\n\nYou have to update ONLY the following element, NOTHING ELSE: \n\n```html\n{request.selectedElementHtml}\n```" if request.selectedElementHtml else ""),
                },
                {"role": "user", "content": request.prompt},
            ],
            stream=True,
            max_tokens=16384,  # 设置为16K，充分利用DeepSeek V3的token限制
        )

        full_content = ""

        # 读取流式数据
        async for part in response:
            chunk = part.choices[0].delta.content
            if chunk:
                full_content += chunk

        if not full_content:
            raise HTTPException(
                status_code=400,
                detail={"ok": False, "message": "No content returned from the model"}
            )

        # 解析替换内容
        updated_html, updated_lines = apply_replacements(full_content, request.html)

        return {
            "ok": True,
            "html": updated_html,
            "updatedLines": updated_lines,
        }

    except Exception as error:
        if "exceeded your monthly included credits" in str(error) or "insufficient quota" in str(error):
            raise HTTPException(
                status_code=402,
                detail={
                    "ok": False,
                    "openProModal": True,
                    "message": str(error),
                }
            )
        raise HTTPException(
            status_code=500,
            detail={
                "ok": False,
                "openSelectProvider": True,
                "message": str(error) or "An error occurred while processing your request.",
            }
        )
