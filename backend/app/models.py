"""
数据模型定义
保持与现有MongoDB结构兼容
"""
from pydantic import BaseModel, Field
from typing import List, Optional
from datetime import datetime
from bson import ObjectId


class PyObjectId(ObjectId):
    """自定义ObjectId类型"""

    @classmethod
    def __get_validators__(cls):
        yield cls.validate

    @classmethod
    def validate(cls, v, validation_info=None):
        if not ObjectId.is_valid(v):
            raise ValueError("Invalid objectid")
        return ObjectId(v)

    @classmethod
    def __get_pydantic_json_schema__(cls, field_schema):
        field_schema.update(type="string")
        return field_schema


class Session(BaseModel):
    """会话模型 - 替代用户认证"""
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    session_id: str = Field(..., description="唯一会话标识符")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    last_accessed: datetime = Field(default_factory=datetime.utcnow)
    expires_at: datetime = Field(..., description="会话过期时间")
    user_preferences: dict = Field(default_factory=dict, description="用户偏好设置")

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


class Project(BaseModel):
    """项目模型 - 使用会话ID替代用户ID"""
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    session_id: str = Field(..., description="关联的会话ID")
    name: str = "Untitled Project"
    description: Optional[str] = None
    content: str = ""  # 生成的代码内容
    prompts: List[str] = []  # 提示词历史
    project_type: str = "ui"  # "ui" 或 "ppt"
    created_at: datetime = Field(default_factory=datetime.utcnow, alias="_createdAt")
    updated_at: datetime = Field(default_factory=datetime.utcnow, alias="_updatedAt")

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


# 会话相关模型
class SessionResponse(BaseModel):
    """会话响应"""
    session_id: str
    created_at: datetime
    last_accessed: datetime
    expires_at: datetime
    user_preferences: dict


class ProjectCreate(BaseModel):
    """创建项目请求"""
    name: Optional[str] = "Untitled Project"
    description: Optional[str] = None
    project_type: str = "ui"


class ProjectUpdate(BaseModel):
    """更新项目请求"""
    name: Optional[str] = None
    description: Optional[str] = None
    content: Optional[str] = None
    prompts: Optional[List[str]] = None


class ProjectResponse(BaseModel):
    """项目响应"""
    id: str
    session_id: str
    name: str
    description: Optional[str] = None
    content: str
    prompts: List[str]
    project_type: str
    created_at: datetime
    updated_at: datetime


class AIGenerateRequest(BaseModel):
    """AI生成请求 - 兼容原项目POST方法"""
    prompt: str
    redesignMarkdown: Optional[str] = None
    html: Optional[str] = None
    mode: str = "ui"  # "ui" 或 "ppt"
    model: str = "DeepSeek-V3"
    conversation_history: Optional[list] = None


class AIEditRequest(BaseModel):
    """AI编辑请求 - 兼容原项目PUT方法"""
    prompt: str
    html: str
    previousPrompt: Optional[str] = None
    selectedElementHtml: Optional[str] = None
    mode: str = "ui"  # "ui" 或 "ppt"
    model: str = "DeepSeek-V3"


# 统计相关模型
class DailyStats(BaseModel):
    """每日统计数据模型"""
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    date: str = Field(..., description="日期 YYYY-MM-DD")
    ui_calls: int = Field(default=0, description="UI模式调用次数")
    ppt_calls: int = Field(default=0, description="PPT模式调用次数")
    report_calls: int = Field(default=0, description="Report模式调用次数")
    total_calls: int = Field(default=0, description="当日总调用量")
    created_at: datetime = Field(default_factory=datetime.utcnow)
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


class GlobalStats(BaseModel):
    """全局统计数据模型"""
    id: PyObjectId = Field(default_factory=PyObjectId, alias="_id")
    stat_name: str = Field(..., description="统计项名称")
    ui_total_calls: int = Field(default=0, description="UI模式总调用量")
    ppt_total_calls: int = Field(default=0, description="PPT模式总调用量")
    report_total_calls: int = Field(default=0, description="Report模式总调用量")
    stat_value: int = Field(default=0, description="统计值（总调用量）")
    updated_at: datetime = Field(default_factory=datetime.utcnow)

    class Config:
        populate_by_name = True
        arbitrary_types_allowed = True
        json_encoders = {ObjectId: str}


class SearchSummarizeRequest(BaseModel):
    """搜索总结请求 - 基于博查AI搜索生成深度内容"""
    query: str = Field(..., description="搜索关键词或问题")
    model: str = Field(default="DeepSeek-V3", description="使用的大模型")
    temperature: float = Field(default=0.7, ge=0.0, le=2.0, description="生成温度")
    top_k: int = Field(default=10, ge=1, le=20, description="搜索结果数量")
    target_words: int = Field(default=2000, ge=500, le=5000, description="目标字数")
    freshness: str = Field(default="noLimit", description="搜索时效性")
    stream: bool = Field(default=False, description="是否流式输出")

