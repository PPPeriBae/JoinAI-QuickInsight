"""
管理员接口路由
提供数据清理和系统管理功能
"""

from fastapi import APIRouter, HTTPException, Depends
from typing import Dict, Any
from app.session import get_session_manager
from app.database import get_database
from motor.motor_asyncio import AsyncIOMotorDatabase
from datetime import datetime, timedelta

router = APIRouter()


@router.post("/cleanup/sessions")
async def cleanup_expired_sessions() -> Dict[str, Any]:
    """清理过期会话数据"""
    try:
        session_manager = get_session_manager()
        deleted_count = await session_manager.cleanup_expired_sessions()
        
        return {
            "message": "过期会话清理完成",
            "deleted_sessions": deleted_count,
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"清理失败: {str(e)}")


@router.post("/cleanup/projects")
async def cleanup_orphaned_projects(
    days_threshold: int = 30,
    db: AsyncIOMotorDatabase = Depends(get_database)
) -> Dict[str, Any]:
    """清理孤立的项目数据（没有对应会话的项目）"""
    try:
        # 获取所有活跃会话的session_id
        sessions_collection = db.sessions
        active_sessions = await sessions_collection.find(
            {"expires_at": {"$gt": datetime.utcnow()}},
            {"session_id": 1}
        ).to_list(None)
        
        active_session_ids = [session["session_id"] for session in active_sessions]
        
        # 删除没有对应活跃会话的项目
        projects_collection = db.projects
        
        # 删除条件：session_id不在活跃会话列表中，且创建时间超过阈值
        cutoff_date = datetime.utcnow() - timedelta(days=days_threshold)
        
        delete_filter = {
            "$and": [
                {"session_id": {"$nin": active_session_ids}},
                {"created_at": {"$lt": cutoff_date}}
            ]
        }
        
        result = await projects_collection.delete_many(delete_filter)
        
        return {
            "message": "孤立项目清理完成",
            "deleted_projects": result.deleted_count,
            "days_threshold": days_threshold,
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"清理失败: {str(e)}")


@router.get("/stats")
async def get_system_stats(
    db: AsyncIOMotorDatabase = Depends(get_database)
) -> Dict[str, Any]:
    """获取系统统计信息"""
    try:
        session_manager = get_session_manager()
        session_stats = await session_manager.get_session_stats()
        
        # 项目统计
        projects_collection = db.projects
        total_projects = await projects_collection.count_documents({})
        
        # 按项目类型统计
        ui_projects = await projects_collection.count_documents({"project_type": "ui"})
        ppt_projects = await projects_collection.count_documents({"project_type": "ppt"})
        
        # 最近7天创建的项目
        week_ago = datetime.utcnow() - timedelta(days=7)
        recent_projects = await projects_collection.count_documents(
            {"created_at": {"$gte": week_ago}}
        )
        
        return {
            "sessions": session_stats,
            "projects": {
                "total_projects": total_projects,
                "ui_projects": ui_projects,
                "ppt_projects": ppt_projects,
                "recent_projects": recent_projects
            },
            "timestamp": datetime.utcnow().isoformat()
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"获取统计信息失败: {str(e)}")


@router.post("/cleanup/all")
async def cleanup_all_data(
    confirm: bool = False,
    db: AsyncIOMotorDatabase = Depends(get_database)
) -> Dict[str, Any]:
    """清理所有数据（危险操作，需要确认）"""
    if not confirm:
        raise HTTPException(
            status_code=400, 
            detail="此操作将删除所有数据，请设置 confirm=true 参数确认"
        )
    
    try:
        # 清理会话
        session_manager = get_session_manager()
        sessions_deleted = await session_manager.cleanup_expired_sessions()
        
        # 清理所有会话（包括活跃的）
        sessions_collection = db.sessions
        all_sessions_result = await sessions_collection.delete_many({})
        
        # 清理所有项目
        projects_collection = db.projects
        projects_result = await projects_collection.delete_many({})
        
        return {
            "message": "所有数据清理完成",
            "deleted_sessions": all_sessions_result.deleted_count,
            "deleted_projects": projects_result.deleted_count,
            "timestamp": datetime.utcnow().isoformat(),
            "warning": "所有用户数据已被删除"
        }
    except Exception as e:
        raise HTTPException(status_code=500, detail=f"清理失败: {str(e)}")


@router.get("/health")
async def admin_health_check() -> Dict[str, Any]:
    """管理员健康检查"""
    return {
        "status": "healthy",
        "service": "admin",
        "timestamp": datetime.utcnow().isoformat()
    }
