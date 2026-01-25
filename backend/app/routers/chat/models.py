# -*- coding: utf-8 -*-
"""
统一聊天接口数据模型
"""
from typing import Optional, List, Dict, Any
from pydantic import BaseModel, Field
from datetime import datetime


class ChatMessage(BaseModel):
    """聊天消息模型"""
    message_id: str = Field(..., description="消息ID（前端生成）")
    role: str = Field(..., description="角色: user 或 assistant")
    content: str = Field(..., description="消息内容")
    mode: str = Field(..., description="模式: report | ui | ppt | deepinsight")
    model: str = Field(..., description="使用的模型名称")
    timestamp: str = Field(..., description="时间戳（ISO格式）")
    file_name: Optional[str] = Field(None, description="上传的文件名")
    metadata: Optional[Dict[str, Any]] = Field(None, description="其他元数据")


class ChatHistoryResponse(BaseModel):
    """聊天历史响应模型"""
    code: str = Field(..., description="状态码: 0表示成功，其他为错误码")
    message: str = Field(..., description="响应消息: success 或错误描述")
    data: List[ChatMessage] = Field(..., description="消息列表")


class ChatErrorResponse(BaseModel):
    """聊天错误响应模型"""
    code: str = Field(..., description="错误码")
    message: str = Field(..., description="错误描述")
    data: Optional[Any] = Field(None, description="错误详情")

