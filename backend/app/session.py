"""
会话管理模块
替代JWT认证，使用MongoDB存储会话数据
"""

import uuid
from datetime import datetime, timedelta
from typing import Optional, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.models import Session
from app.config import settings


class SessionManager:
    """会话管理器"""
    
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.sessions_collection = db.sessions
    
    async def create_session(self, user_preferences: Optional[Dict[str, Any]] = None) -> Session:
        """创建新会话"""
        session_id = str(uuid.uuid4())
        expires_at = datetime.utcnow() + timedelta(days=settings.session_expire_days)
        
        session = Session(
            session_id=session_id,
            expires_at=expires_at,
            user_preferences=user_preferences or {}
        )
        
        # 保存到数据库
        result = await self.sessions_collection.insert_one(session.dict(by_alias=True))
        session.id = result.inserted_id
        
        return session
    
    async def get_session(self, session_id: str) -> Optional[Session]:
        """获取会话信息"""
        session_data = await self.sessions_collection.find_one({"session_id": session_id})
        if not session_data:
            return None
        
        session = Session(**session_data)
        
        # 检查是否过期
        if session.expires_at < datetime.utcnow():
            await self.delete_session(session_id)
            return None
        
        # 更新最后访问时间
        await self.update_last_accessed(session_id)
        
        return session
    
    async def update_last_accessed(self, session_id: str) -> bool:
        """更新会话最后访问时间"""
        result = await self.sessions_collection.update_one(
            {"session_id": session_id},
            {"$set": {"last_accessed": datetime.utcnow()}}
        )
        return result.modified_count > 0
    
    async def update_preferences(self, session_id: str, preferences: Dict[str, Any]) -> bool:
        """更新用户偏好设置"""
        result = await self.sessions_collection.update_one(
            {"session_id": session_id},
            {"$set": {"user_preferences": preferences}}
        )
        return result.modified_count > 0
    
    async def extend_session(self, session_id: str, days: Optional[int] = None) -> bool:
        """延长会话有效期"""
        extend_days = days or settings.session_expire_days
        new_expires_at = datetime.utcnow() + timedelta(days=extend_days)
        
        result = await self.sessions_collection.update_one(
            {"session_id": session_id},
            {"$set": {"expires_at": new_expires_at}}
        )
        return result.modified_count > 0
    
    async def delete_session(self, session_id: str) -> bool:
        """删除会话"""
        result = await self.sessions_collection.delete_one({"session_id": session_id})
        return result.deleted_count > 0
    
    async def cleanup_expired_sessions(self) -> int:
        """清理过期会话"""
        result = await self.sessions_collection.delete_many(
            {"expires_at": {"$lt": datetime.utcnow()}}
        )
        return result.deleted_count
    
    async def get_session_stats(self) -> Dict[str, Any]:
        """获取会话统计信息"""
        total_sessions = await self.sessions_collection.count_documents({})
        active_sessions = await self.sessions_collection.count_documents(
            {"expires_at": {"$gt": datetime.utcnow()}}
        )
        expired_sessions = total_sessions - active_sessions
        
        return {
            "total_sessions": total_sessions,
            "active_sessions": active_sessions,
            "expired_sessions": expired_sessions
        }


# 全局会话管理器实例
session_manager: Optional[SessionManager] = None


def get_session_manager() -> SessionManager:
    """获取会话管理器实例"""
    if session_manager is None:
        raise RuntimeError("Session manager not initialized")
    return session_manager


def init_session_manager(db: AsyncIOMotorDatabase):
    """初始化会话管理器"""
    global session_manager
    session_manager = SessionManager(db)


async def get_or_create_session(session_id: Optional[str] = None) -> Session:
    """获取或创建会话"""
    manager = get_session_manager()
    
    if session_id:
        session = await manager.get_session(session_id)
        if session:
            return session
    
    # 创建新会话
    return await manager.create_session()
