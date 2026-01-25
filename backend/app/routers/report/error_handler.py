# -*- coding: utf-8 -*-
"""
Report 模块统一错误处理
提供标准化的错误处理、日志记录和恢复策略
"""

from enum import Enum
from typing import Dict, Any, Optional
import logging

logger = logging.getLogger(__name__)


class ReportErrorCode(str, Enum):
    """报告生成错误码"""
    # 搜索相关
    SEARCH_FAILED = "SEARCH_FAILED"
    SEARCH_TIMEOUT = "SEARCH_TIMEOUT"
    SEARCH_NO_RESULTS = "SEARCH_NO_RESULTS"
    
    # 文件相关
    FILE_INVALID_TYPE = "FILE_INVALID_TYPE"
    FILE_PARSE_FAILED = "FILE_PARSE_FAILED"
    FILE_TOO_LARGE = "FILE_TOO_LARGE"
    
    # 生成相关
    LLM_FAILED = "LLM_FAILED"
    LLM_TIMEOUT = "LLM_TIMEOUT"
    LLM_CONTENT_INVALID = "LLM_CONTENT_INVALID"
    
    # 图片相关
    IMAGE_SEARCH_FAILED = "IMAGE_SEARCH_FAILED"
    IMAGE_PROXY_FAILED = "IMAGE_PROXY_FAILED"
    
    # 系统相关
    STATS_RECORD_FAILED = "STATS_RECORD_FAILED"
    UNKNOWN_ERROR = "UNKNOWN_ERROR"


class ReportErrorSeverity(str, Enum):
    """错误严重程度"""
    CRITICAL = "critical"  # 严重错误，必须终止流程
    ERROR = "error"        # 错误，但可以尝试恢复
    WARNING = "warning"    # 警告，不影响主流程
    INFO = "info"          # 信息，仅记录


class ReportError:
    """统一的错误处理类"""
    
    @staticmethod
    def format_sse_error(
        error_code: ReportErrorCode,
        message: str,
        stage: str,
        details: Optional[Dict[str, Any]] = None
    ) -> Dict[str, Any]:
        """
        格式化 SSE 错误事件
        
        Args:
            error_code: 错误码
            message: 用户友好的错误消息
            stage: 错误发生的阶段
            details: 额外的错误详情
            
        Returns:
            标准化的错误数据字典
        """
        error_data = {
            "code": error_code.value,
            "message": message,
            "stage": stage,
        }
        if details:
            error_data["details"] = details
        return error_data
    
    @staticmethod
    def log_error(
        session_id: str,
        error_code: ReportErrorCode,
        severity: ReportErrorSeverity,
        message: str,
        exception: Optional[Exception] = None,
        extra: Optional[Dict[str, Any]] = None
    ):
        """
        统一的错误日志记录
        
        Args:
            session_id: 会话ID
            error_code: 错误码
            severity: 严重程度
            message: 错误消息
            exception: 异常对象（可选）
            extra: 额外信息（可选）
        """
        log_msg = f"[REPORT][SID:{session_id}][{error_code.value}] {message}"
        if extra:
            log_msg += f" | Extra: {extra}"
        
        # 根据严重程度选择日志级别
        if severity == ReportErrorSeverity.CRITICAL:
            logger.error(log_msg, exc_info=exception)
        elif severity == ReportErrorSeverity.ERROR:
            logger.error(log_msg, exc_info=exception)
        elif severity == ReportErrorSeverity.WARNING:
            logger.warning(log_msg)
        else:
            logger.info(log_msg)
    
    @staticmethod
    def should_terminate(severity: ReportErrorSeverity) -> bool:
        """
        判断是否应该终止流程

        Args:
            severity: 错误严重程度

        Returns:
            是否应该终止
        """
        return severity == ReportErrorSeverity.CRITICAL


# 错误恢复策略配置
ERROR_RECOVERY_CONFIG = {
    ReportErrorCode.SEARCH_FAILED: {
        "severity": ReportErrorSeverity.CRITICAL,
        "user_message": "搜索服务暂时不可用，请稍后重试",
        "recovery": None  # 暂无恢复策略
    },
    ReportErrorCode.SEARCH_TIMEOUT: {
        "severity": ReportErrorSeverity.ERROR,
        "user_message": "搜索超时，请尝试简化查询",
        "recovery": "retry"  # 可以重试
    },
    ReportErrorCode.SEARCH_NO_RESULTS: {
        "severity": ReportErrorSeverity.WARNING,
        "user_message": "未找到相关搜索结果，请尝试其他关键词",
        "recovery": None
    },
    ReportErrorCode.FILE_INVALID_TYPE: {
        "severity": ReportErrorSeverity.CRITICAL,
        "user_message": "不支持的文件类型，请上传 PDF、DOCX、TXT 或 MD 文件",
        "recovery": None
    },
    ReportErrorCode.FILE_PARSE_FAILED: {
        "severity": ReportErrorSeverity.CRITICAL,
        "user_message": "文件解析失败，请检查文件是否损坏",
        "recovery": None
    },
    ReportErrorCode.FILE_TOO_LARGE: {
        "severity": ReportErrorSeverity.CRITICAL,
        "user_message": "文件过大，请上传小于 10MB 的文件",
        "recovery": None
    },
    ReportErrorCode.LLM_FAILED: {
        "severity": ReportErrorSeverity.CRITICAL,
        "user_message": "AI 生成失败，请稍后重试",
        "recovery": "retry"
    },
    ReportErrorCode.LLM_TIMEOUT: {
        "severity": ReportErrorSeverity.ERROR,
        "user_message": "AI 生成超时，请稍后重试",
        "recovery": "retry"
    },
    ReportErrorCode.LLM_CONTENT_INVALID: {
        "severity": ReportErrorSeverity.ERROR,
        "user_message": "AI 生成内容格式错误，正在重试",
        "recovery": "retry"
    },
    ReportErrorCode.IMAGE_SEARCH_FAILED: {
        "severity": ReportErrorSeverity.WARNING,
        "user_message": "图片搜索失败，将使用默认占位符",
        "recovery": "fallback"  # 使用降级方案
    },
    ReportErrorCode.IMAGE_PROXY_FAILED: {
        "severity": ReportErrorSeverity.WARNING,
        "user_message": "图片加载失败",
        "recovery": "fallback"
    },
    ReportErrorCode.STATS_RECORD_FAILED: {
        "severity": ReportErrorSeverity.WARNING,
        "user_message": None,  # 不通知用户
        "recovery": "ignore"  # 忽略错误
    },
    ReportErrorCode.UNKNOWN_ERROR: {
        "severity": ReportErrorSeverity.ERROR,
        "user_message": "发生未知错误，请稍后重试",
        "recovery": None
    },
}


def get_error_config(error_code: ReportErrorCode) -> Dict[str, Any]:
    """
    获取错误配置

    Args:
        error_code: 错误码

    Returns:
        错误配置字典，包含 severity、user_message、recovery
    """
    return ERROR_RECOVERY_CONFIG.get(
        error_code,
        {
            "severity": ReportErrorSeverity.ERROR,
            "user_message": "发生未知错误",
            "recovery": None
        }
    )

