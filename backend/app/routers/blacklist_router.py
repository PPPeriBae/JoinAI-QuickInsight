# -*- coding: utf-8 -*-
"""
黑名单管理 API 路由
提供黑名单的增删改查、手动上报、自动检测等功能
"""
import logging
from typing import List, Optional
from fastapi import APIRouter, HTTPException
from pydantic import BaseModel

from app.database import get_database
from app.services.blacklist_manager import BlacklistManager
from app.services.anti_hotlink_detector import AntiHotlinkDetector

router = APIRouter()
logger = logging.getLogger(__name__)

# 全局实例（在应用启动时初始化）
blacklist_manager: Optional[BlacklistManager] = None
anti_hotlink_detector: Optional[AntiHotlinkDetector] = None


class BlacklistItem(BaseModel):
    """黑名单条目"""
    domain: str
    type: str = "anti_hotlink"  # anti_hotlink, low_quality, advertisement
    reason: str = ""
    detection_method: str = "manual"  # auto, manual
    confidence: float = 1.0
    status: str = "active"  # active, inactive, pending


class ReportImageRequest(BaseModel):
    """用户上报图片请求"""
    url: str
    reason: str = "manual"  # manual, load_failed, anti_hotlink


@router.get("/blacklist")
async def get_blacklist():
    """获取黑名单列表"""
    try:
        db = get_database()
        cursor = db.image_blacklist.find({"status": "active"})
        blacklist = []
        async for item in cursor:
            item["_id"] = str(item["_id"])  # 转换 ObjectId 为字符串
            blacklist.append(item)
        
        return {
            "count": len(blacklist),
            "blacklist": blacklist
        }
    except Exception as e:
        logger.error(f"[API] 获取黑名单失败: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/blacklist")
async def add_blacklist(item: BlacklistItem):
    """添加黑名单"""
    try:
        global blacklist_manager
        if blacklist_manager is None:
            db = get_database()
            blacklist_manager = BlacklistManager(db)
            await blacklist_manager.load_blacklist()
        
        success = await blacklist_manager.add_blacklist(
            domain=item.domain,
            type=item.type,
            reason=item.reason,
            detection_method=item.detection_method,
            confidence=item.confidence,
            status=item.status
        )
        
        if success:
            return {"message": "已加入黑名单", "domain": item.domain}
        else:
            return {"message": "该域名已在黑名单中", "domain": item.domain}
            
    except Exception as e:
        logger.error(f"[API] 添加黑名单失败: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.delete("/blacklist/{domain}")
async def remove_blacklist(domain: str):
    """删除黑名单"""
    try:
        global blacklist_manager
        if blacklist_manager is None:
            db = get_database()
            blacklist_manager = BlacklistManager(db)
            await blacklist_manager.load_blacklist()
        
        success = await blacklist_manager.remove_blacklist(domain)
        
        if success:
            return {"message": "已删除黑名单", "domain": domain}
        else:
            raise HTTPException(status_code=404, detail="域名不在黑名单中")
            
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[API] 删除黑名单失败: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/blacklist/refresh")
async def refresh_blacklist():
    """手动刷新黑名单"""
    try:
        global blacklist_manager
        if blacklist_manager is None:
            db = get_database()
            blacklist_manager = BlacklistManager(db)
        
        await blacklist_manager.load_blacklist()
        
        return {
            "message": "黑名单已刷新",
            "count": len(blacklist_manager.blacklist_domains)
        }
    except Exception as e:
        logger.error(f"[API] 刷新黑名单失败: {e}")
        raise HTTPException(status_code=500, detail=str(e))


@router.post("/report-image")
async def report_image(request: ReportImageRequest):
    """
    用户手动上报图片问题
    
    Args:
        request: 上报请求（包含 URL 和原因）
        
    Returns:
        {"message": "已加入黑名单", "domain": "example.com", "is_anti_hotlink": true}
    """
    try:
        global blacklist_manager, anti_hotlink_detector
        
        # 初始化管理器
        if blacklist_manager is None or anti_hotlink_detector is None:
            db = get_database()
            blacklist_manager = BlacklistManager(db)
            anti_hotlink_detector = AntiHotlinkDetector(db)
            await blacklist_manager.load_blacklist()
        
        # 提取域名
        domain = blacklist_manager.extract_domain(request.url)
        if not domain:
            raise HTTPException(status_code=400, detail="无效的 URL")
        
        # 检查是否已在黑名单
        if blacklist_manager.is_blacklisted(request.url):
            return {"message": "该域名已在黑名单中", "domain": domain}
        
        # 可选：检测防盗链（验证用户上报是否正确）
        detection_result = await anti_hotlink_detector.detect_anti_hotlink(request.url)
        
        # 直接加入黑名单（用户手动上报，置信度 100%）
        await blacklist_manager.add_blacklist(
            domain=domain,
            type="anti_hotlink" if detection_result["is_anti_hotlink"] else "low_quality",
            reason=f"用户手动上报: {request.reason}",
            detection_method="manual",
            confidence=1.0,
            status="active"
        )
        
        logger.info(f"[MANUAL-BLACKLIST] 用户手动拉黑: {domain}, 原因: {request.reason}")
        
        return {
            "message": "已加入黑名单",
            "domain": domain,
            "is_anti_hotlink": detection_result["is_anti_hotlink"]
        }
        
    except HTTPException:
        raise
    except Exception as e:
        logger.error(f"[API] 用户上报失败: {e}")
        raise HTTPException(status_code=500, detail=str(e))

