"""
后端URL配置管理
统一管理后端API的路径前缀
"""
import os

class URLConfig:
    """URL配置类"""
    
    def __init__(self):
        # 从环境变量获取配置，如果没有设置则使用默认值
        self.BACKEND_BASE_PATH = os.getenv('BACKEND_BASE_PATH', '/agentV2/general-agent/vibe-coding/backend')
        self.API_PREFIX = '/api'
        
    def get_full_api_prefix(self) -> str:
        """获取完整的API前缀"""
        return f"{self.BACKEND_BASE_PATH}{self.API_PREFIX}"
    
    def get_projects_prefix(self) -> str:
        """获取项目API前缀"""
        return f"{self.get_full_api_prefix()}/projects"
    
    def get_ai_prefix(self) -> str:
        """获取AI API前缀"""
        return f"{self.get_full_api_prefix()}/ai"
    
    def get_admin_prefix(self) -> str:
        """获取管理员API前缀"""
        return f"{self.get_full_api_prefix()}/admin"
    
    def get_health_path(self) -> str:
        """获取健康检查路径"""
        return f"{self.BACKEND_BASE_PATH}/health"

# 创建全局配置实例
url_config = URLConfig()

# 导出常用配置
BACKEND_BASE_PATH = url_config.BACKEND_BASE_PATH
API_PREFIX = url_config.API_PREFIX
PROJECTS_PREFIX = url_config.get_projects_prefix()
AI_PREFIX = url_config.get_ai_prefix()
ADMIN_PREFIX = url_config.get_admin_prefix()
HEALTH_PATH = url_config.get_health_path()