"""
前端Log接收API v2.0
接收前端发送的log数据并写入结构化文件
支持按服务、类型、日期分类的日志架构
"""

import os
import json
import logging
from datetime import datetime, date
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel
from typing import Any, Dict
import traceback
logger = logging.getLogger(__name__)

router = APIRouter()

class FrontendLogRequest(BaseModel):
    log_type: str  # ui-frontend-status, ppt-frontend-status, etc.
    entry: Dict[str, Any]
    service: str = "ui"  # ui, ppt
    content_type: str = "status"  # status, content
    entry_type: str = "request"  # request, response

def get_frontend_log_path(service: str, content_type: str, entry_type: str, date_str: str, ppt_response_type: str = None) -> str:
    """生成前端日志文件路径"""
    # 统一架构：/app/logs/ui-frontend/status/requests-2025-08-27.log
    # PPT专用：/app/logs/ppt-frontend/content/outline-responses-2025-08-27.log
    service_dir = f"{service}-frontend"

    if service == 'ppt' and content_type == 'content' and entry_type == 'response' and ppt_response_type:
        # PPT专用分类
        filename = f"{ppt_response_type}-{entry_type}s-{date_str}.log"
    else:
        # 标准分类
        filename = f"{entry_type}s-{date_str}.log"

    # 使用统一的日志根目录，后端容器的/app/logs映射到宿主机的data/logs
    return os.path.join("/app/logs", service_dir, content_type, filename)

@router.post("/frontend")
async def receive_frontend_log(request: FrontendLogRequest):
    """接收前端log并写入结构化文件"""
    try:
        # 获取当前日期
        current_date = datetime.utcnow().strftime("%Y-%m-%d")

        # 解析请求参数
        service = request.service
        content_type = request.content_type
        entry_type = request.entry_type

        # 获取PPT专用分类（如果有）
        ppt_response_type = request.entry.get('ppt_response_type') if hasattr(request, 'entry') and request.entry else None

        # 生成日志文件路径
        log_path = get_frontend_log_path(service, content_type, entry_type, current_date, ppt_response_type)

        # 准备log数据
        log_data = {
            "timestamp": datetime.utcnow().isoformat(),
            "service": service,
            "content_type": content_type,
            "entry_type": entry_type,
            "log_type": request.log_type,
            **request.entry
        }

        # 写入日志文件
        os.makedirs(os.path.dirname(log_path), exist_ok=True)
        with open(log_path, "a", encoding="utf-8") as f:
            f.write(json.dumps(log_data, ensure_ascii=False) + "\n")
            f.flush()

        logger.debug(f"Frontend log written: {service}-{content_type}-{entry_type}")

        return {"status": "success", "message": "Log received", "path": log_path}

    except Exception as e:
        logger.error(f"Failed to write frontend log: {e}",exc_info=True)
        raise HTTPException(status_code=500, detail="Failed to write log")
