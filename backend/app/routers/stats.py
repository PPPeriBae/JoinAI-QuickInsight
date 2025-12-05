"""
统计数据路由
提供调用量统计和看板数据
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any
from datetime import datetime
from app.database import get_database
from app.services.stats_service import StatsService
from motor.motor_asyncio import AsyncIOMotorDatabase

router = APIRouter()


@router.get("/dashboard")
async def get_dashboard_stats(
    db: AsyncIOMotorDatabase = Depends(get_database)
) -> Dict[str, Any]:
    """
    获取看板统计数据
    包含总调用量和近7天的调用量趋势（全局数据，不区分用户）
    """
    stats_service = StatsService(db)
    return await stats_service.get_dashboard_data()


@router.get("/usage-summary")
async def get_usage_summary(
    db: AsyncIOMotorDatabase = Depends(get_database)
) -> Dict[str, Any]:
    """
    获取使用情况摘要
    包含更详细的统计信息（全局数据，不区分用户）
    """
    stats_service = StatsService(db)
    return await stats_service.get_detailed_stats()


@router.post("/manual-record")
async def manual_record_call(
    call_data: Dict[str, Any],
    db: AsyncIOMotorDatabase = Depends(get_database)
) -> Dict[str, Any]:
    """
    手动记录AI调用（仅用于测试或数据修正）
    """
    try:
        mode = call_data.get("mode", "ui")  # "ui" 或 "ppt" 或 "report"

        if mode not in ["ui", "ppt", "report"]:
            raise HTTPException(status_code=400, detail="模式必须是 'ui'、'ppt' 或 'report'")
        
        stats_service = StatsService(db)
        success = await stats_service.record_ai_call(mode)
        
        return {
            "success": success,
            "message": f"成功记录 {mode} 模式调用" if success else "记录失败",
            "timestamp": datetime.utcnow().isoformat()
        }
        
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"记录失败: {str(e)}")
