# -*- coding: utf-8 -*-
"""
Report 模块数据模型
定义请求和响应的数据结构
"""

from typing import Optional, List
from pydantic import BaseModel, Field


class GenerateV2Request(BaseModel):
    """
    两阶段报告生成请求模型
    支持纯搜索模式（无文件）和文件上传模式
    """
    query: str = Field(
        ...,
        description="用户查询或报告主题",
        min_length=1,
        max_length=500
    )
    model: str = Field(
        default="qwen-max",
        description="使用的模型名称"
    )
    prompt: Optional[str] = Field(
        default="",
        description="用户自定义提示词（可选）"
    )
    use_search: bool = Field(
        default=True,
        description="是否使用博查搜索获取素材"
    )
    search_type: str = Field(
        default="ai",
        description="搜索类型: ai（AI搜索）或 web（网页搜索）"
    )


class OutlineSection(BaseModel):
    """大纲章节模型"""
    id: str = Field(..., description="章节唯一ID，如 section-1")
    level: int = Field(..., description="标题级别，2或3")
    title: str = Field(..., description="章节标题")
    icon: str = Field(default="file-text", description="Lucide图标名")
    estimatedLength: str = Field(default="medium", description="预估长度: short/medium/long")
    keyPoints: List[str] = Field(default_factory=list, description="核心要点")
    subsections: Optional[List["OutlineSection"]] = Field(default=None, description="子章节")


class ReportOutline(BaseModel):
    """报告大纲模型"""
    title: str = Field(..., description="报告标题")
    subtitle: Optional[str] = Field(default="", description="副标题")
    sections: List[OutlineSection] = Field(..., description="章节列表")
    conclusion: Optional[OutlineSection] = Field(default=None, description="结论章节")


class SSEEvent(BaseModel):
    """SSE事件模型"""
    event: str = Field(..., description="事件类型")
    data: dict = Field(..., description="事件数据")


# SSE事件类型常量
class SSEEventType:
    """SSE事件类型定义 - 三阶段流程"""
    # 阶段1: 搜索资料
    SEARCH_START = "search_start"       # 开始搜索
    SEARCH_DONE = "search_done"         # 搜索完成

    # 阶段2: 整理内容（生成 Markdown）
    SUMMARIZE_START = "summarize_start" # 开始整理内容
    SUMMARIZE_DONE = "summarize_done"   # 整理完成

    # 阶段2.5: 图片搜索（可选）
    IMAGE_SEARCH_START = "image_search_start"  # 开始搜索图片
    IMAGE_SEARCH_DONE = "image_search_done"    # 图片搜索完成

    # 阶段3: 生成报告（Markdown → HTML）
    GENERATE_START = "generate_start"   # 开始生成报告
    CONTENT = "content"                 # HTML内容片段（流式）

    # 完成/错误
    DONE = "done"                       # 全部完成
    ERROR = "error"                     # 错误


# 允许 OutlineSection 自引用
OutlineSection.model_rebuild()

