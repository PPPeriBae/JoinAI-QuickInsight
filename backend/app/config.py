"""
应用配置模块
"""
from pydantic_settings import BaseSettings
from typing import List
import os

class Settings(BaseSettings):
    """应用设置"""
    
    # MongoDB配置
    mongodb_uri: str = "mongodb://localhost:27017/joinai-vibe-coding"

    # 会话配置
    session_expire_days: int = 7  # 会话过期天数

    # AI模型配置
    custom_base_url: str = "https://api.deepseek.com/v1"
    custom_api_key: str = "your-ai-api-key-here"
    custom_model_name: str = "deepseek-chat"

    # DeepSeek配置
    deepseek_base_url: str = "https://api.deepseek.com/v1"
    deepseek_api_key: str = "your-deepseek-api-key-here"

    # Qwen配置
    qwen_coder_base_url: str = "https://dashscope.aliyuncs.com/compatible-mode/v1"
    qwen_coder_api_key: str = "your-qwen-api-key-here"

    # 离线模式配置
    offline_mode: bool = False  # 禁用离线模式，使用真实AI API

    # 图片验证配置
    skip_image_validation: bool = False  # 是否跳过图片URL验证（内网环境设为True）

    # 应用环境配置（用于选择 LLM API 客户端）
    # dev: 开发环境, test: 测试环境, prod: 生产环境
    app_env: str = "test"  # 默认使用测试环境

    # BoCha搜索配置
    # 环境切换：dev=公网, prod=内网（盘智）
    bocha_env: str = "prod"  # 默认使用内网

    # 公网配置
    bocha_api_key: str = "sk-1e44df1508b04172a8bb161f3a9b2d3d"
    bocha_ai_search_url: str = "https://api.bocha.cn/v1/ai-search"
    bocha_web_search_url: str = "https://api.bocha.cn/v1/web_search"
    bocha_search_timeout: int = 30

    # 内网配置（盘智）
    bocha_panzhi_app_key: str = ""
    bocha_panzhi_app_id: str = ""
    bocha_panzhi_url: str = ""

    # 聚智配置（DeepResearch）
    bocha_juzhi_assistant_code: str = ""
    bocha_juzhi_app_id: str = ""
    bocha_juzhi_app_secret: str = ""
    bocha_juzhi_url: str = "http://172.16.251.142:9060"

    # 模型配置
    # SiliconFlow API配置
    SiliconFlow_base_url: str = os.getenv("SILICONFLOW_BASE_URL", "https://api.siliconflow.cn/v1")
    SiliconFlow_api_key: str = os.getenv("SILICONFLOW_API_KEY", "sk-neqbejylufpcstngbwwzfbkbnaxrwxcsvoasevfphsfalyrp")  # 从环境变量获取API密钥

    # 敏感词过滤配置
    sensitive_words: str = ""  # 敏感词列表，逗号分隔
    sensitive_intent: str = ""  # 敏感意图列表，逗号分隔

    @property
    def sensitive_word_list(self) -> List[str]:
        """获取敏感词列表"""
        if not self.sensitive_words:
            return []
        return [word.strip() for word in self.sensitive_words.split(",") if word.strip()]
    
    
    # 服务器配置
    host: str = "0.0.0.0"
    port: int = 8079
    debug: bool = True
    
    # CORS配置 - 支持前后端分离部署
    # allowed_origins: str = "http://localhost:3010,http://localhost:3000,http://localhost:8080,/agentV2/general-agent/vibe-coding/backend"
    allowed_origins: str = "http://localhost:3010,http://localhost:3011,http://localhost:3012,http://localhost:3000,http://localhost:8080,/agentV2/general-agent/vibe-coding/backend,/agentV2/general-agent/ppt"

    @property
    def cors_origins(self) -> List[str]:
        """获取CORS允许的源列表"""
        return [origin.strip() for origin in self.allowed_origins.split(",")]
    
    class Config:
        env_file = "../.env"  # 项目根目录的 .env 文件
        case_sensitive = False
        extra = "ignore"  # 忽略 .env 中未定义的字段


# 全局设置实例
settings = Settings()
