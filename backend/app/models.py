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
    model: str = "deepseek-chat"
    conversation_history: Optional[list] = None


class AIEditRequest(BaseModel):
    """AI编辑请求 - 兼容原项目PUT方法"""
    prompt: str
    html: str
    previousPrompt: Optional[str] = None
    selectedElementHtml: Optional[str] = None
    mode: str = "ui"  # "ui" 或 "ppt"
    model: str = "deepseek-chat"



