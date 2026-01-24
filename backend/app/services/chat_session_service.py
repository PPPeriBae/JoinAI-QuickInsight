# -*- coding: utf-8 -*-
"""
聊天会话管理服务
负责管理用户会话历史和消息记录
"""
import logging
from datetime import datetime
from typing import Optional, List, Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase, AsyncIOMotorCollection
from pymongo.errors import PyMongoError

logger = logging.getLogger(__name__)


class ChatSessionService:
    """聊天会话服务"""
    
    def __init__(self, db: AsyncIOMotorDatabase):
        """
        初始化聊天会话服务
        
        Args:
            db: MongoDB数据库实例
        """
        self.db = db
        self.collection: AsyncIOMotorCollection = db.chat_sessions
        
    async def ensure_indexes(self):
        """确保索引存在"""
        try:
            # 为 staff_code 创建索引
            await self.collection.create_index("staff_code")
            # 为 messages.message_id 创建索引
            await self.collection.create_index("messages.message_id")
            # 为 updated_at 创建索引（用于排序）
            await self.collection.create_index("updated_at")
            logger.info("聊天会话索引创建成功")
        except PyMongoError as e:
            logger.error(f"创建聊天会话索引失败: {e}")
    
    async def add_message(
        self,
        staff_code: str,
        message_id: str,
        role: str,
        content: str,
        mode: str,
        model: str,
        file_name: Optional[str] = None,
        metadata: Optional[Dict[str, Any]] = None
    ) -> bool:
        """
        添加消息到用户会话
        
        Args:
            staff_code: 用户staffCode标识
            message_id: 消息ID（前端生成）
            role: 角色 'user' 或 'assistant'
            content: 消息内容
            mode: 模式 'report' | 'ui' | 'ppt' | 'deepinsight'
            model: 使用的模型名称
            file_name: 上传的文件名（可选）
            metadata: 其他元数据（可选）
            
        Returns:
            是否添加成功
        """
        try:
            now = datetime.utcnow()
            
            message = {
                "message_id": message_id,
                "role": role,
                "content": content,
                "mode": mode,
                "model": model,
                "timestamp": now,
            }
            
            if file_name:
                message["file_name"] = file_name
                
            if metadata:
                message["metadata"] = metadata
            
            # 使用 upsert 创建或更新会话
            result = await self.collection.update_one(
                {"staff_code": staff_code},
                {
                    "$push": {"messages": message},
                    "$set": {"updated_at": now},
                    "$setOnInsert": {
                        "staff_code": staff_code,
                        "created_at": now
                    }
                },
                upsert=True
            )
            
            logger.info(f"消息已添加到会话: staffCode={staff_code}, message_id={message_id}, role={role}")
            return True
            
        except PyMongoError as e:
            logger.error(f"添加消息失败: {e}", exc_info=True)
            return False
    
    async def get_session_history(
        self,
        staff_code: str,
        limit: Optional[int] = None,
        mode: Optional[str] = None
    ) -> List[Dict[str, Any]]:
        """
        获取用户会话历史
        
        Args:
            staff_code: 用户staffCode标识
            limit: 限制返回的消息数量（可选）
            mode: 按模式过滤（可选）
            
        Returns:
            消息列表
        """
        try:
            session = await self.collection.find_one(
                {"staff_code": staff_code},
                {"messages": 1, "_id": 0}
            )
            
            if not session or "messages" not in session:
                logger.info(f"未找到会话历史: staffCode={staff_code}")
                return []
            
            messages = session["messages"]
            
            # 按模式过滤
            if mode:
                messages = [msg for msg in messages if msg.get("mode") == mode]
            
            # 限制数量（返回最新的N条）
            if limit and limit > 0:
                messages = messages[-limit:]
            
            # 转换 datetime 为字符串（用于JSON序列化）
            for msg in messages:
                if "timestamp" in msg and isinstance(msg["timestamp"], datetime):
                    msg["timestamp"] = msg["timestamp"].isoformat()
            
            logger.info(f"获取会话历史成功: staffCode={staff_code}, count={len(messages)}")
            return messages
            
        except PyMongoError as e:
            logger.error(f"获取会话历史失败: {e}", exc_info=True)
            return []
    
    async def get_session_info(self, staff_code: str) -> Optional[Dict[str, Any]]:
        """
        获取会话基本信息
        
        Args:
            staff_code: 用户staffCode标识
            
        Returns:
            会话信息（不包含消息详情）
        """
        try:
            session = await self.collection.find_one(
                {"staff_code": staff_code},
                {"staff_code": 1, "created_at": 1, "updated_at": 1, "_id": 0}
            )
            
            if session:
                # 转换 datetime 为字符串
                if "created_at" in session:
                    session["created_at"] = session["created_at"].isoformat()
                if "updated_at" in session:
                    session["updated_at"] = session["updated_at"].isoformat()
            
            return session
            
        except PyMongoError as e:
            logger.error(f"获取会话信息失败: {e}", exc_info=True)
            return None
    
    async def get_message_count(self, staff_code: str) -> int:
        """
        获取用户消息总数
        
        Args:
            staff_code: 用户staffCode标识
            
        Returns:
            消息数量
        """
        try:
            result = await self.collection.aggregate([
                {"$match": {"staff_code": staff_code}},
                {"$project": {"message_count": {"$size": "$messages"}}}
            ]).to_list(length=1)
            
            if result:
                return result[0].get("message_count", 0)
            return 0
            
        except PyMongoError as e:
            logger.error(f"获取消息数量失败: {e}", exc_info=True)
            return 0

    async def update_message(
        self,
        staff_code: str,
        message_id: str,
        content: Optional[str] = None,
        status: Optional[str] = None,
        metadata_updates: Optional[Dict[str, Any]] = None
    ) -> bool:
        """
        更新指定消息内容或元数据

        Args:
            staff_code: 用户staffCode标识
            message_id: 消息ID
            content: 更新后的内容（可选）
            status: 状态（generating/stopped/done/error）（可选）
            metadata_updates: 需要合并的metadata字段（可选）

        Returns:
            是否更新成功
        """
        try:
            now = datetime.utcnow()
            set_fields: Dict[str, Any] = {"updated_at": now}

            if content is not None:
                set_fields["messages.$.content"] = content

            if status is not None:
                set_fields["messages.$.status"] = status

            if metadata_updates:
                for key, value in metadata_updates.items():
                    set_fields[f"messages.$.metadata.{key}"] = value

            result = await self.collection.update_one(
                {"staff_code": staff_code, "messages.message_id": message_id},
                {"$set": set_fields}
            )

            if result.modified_count > 0:
                logger.info(
                    f"消息已更新: staffCode={staff_code}, message_id={message_id}, status={status}"
                )
                return True

            logger.warning(f"消息未更新: staffCode={staff_code}, message_id={message_id}")
            return False
        except PyMongoError as e:
            logger.error(f"更新消息失败: {e}", exc_info=True)
            return False
    
    async def clear_session(self, staff_code: str) -> bool:
        """
        清空用户会话历史
        
        Args:
            staff_code: 用户staffCode标识
            
        Returns:
            是否清空成功
        """
        try:
            result = await self.collection.delete_one({"staff_code": staff_code})
            
            if result.deleted_count > 0:
                logger.info(f"会话已清空: staffCode={staff_code}")
                return True
            else:
                logger.warning(f"未找到要清空的会话: staffCode={staff_code}")
                return False
                
        except PyMongoError as e:
            logger.error(f"清空会话失败: {e}", exc_info=True)
            return False


def get_chat_session_service(db: AsyncIOMotorDatabase) -> ChatSessionService:
    """
    获取聊天会话服务实例
    
    Args:
        db: MongoDB数据库实例
        
    Returns:
        ChatSessionService实例
    """
    return ChatSessionService(db)
