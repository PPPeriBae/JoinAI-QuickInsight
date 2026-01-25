# -*- coding: utf-8 -*-
"""
Chat task persistence service
"""
import logging
from datetime import datetime
from typing import Optional, Dict, Any

from motor.motor_asyncio import AsyncIOMotorDatabase, AsyncIOMotorCollection
from pymongo.errors import PyMongoError

logger = logging.getLogger(__name__)


class ChatTaskService:
    """Chat task persistence service"""

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.collection: AsyncIOMotorCollection = db.chat_tasks

    async def ensure_indexes(self):
        """Ensure indexes exist"""
        try:
            await self.collection.create_index("task_id", unique=True)
            await self.collection.create_index([("staff_code", 1), ("created_at", -1)])
            await self.collection.create_index([("staff_code", 1), ("mode", 1), ("status", 1)])
            await self.collection.create_index("assistant_message_id")
            await self.collection.create_index("user_message_id")
            await self.collection.create_index("project_id")
            await self.collection.create_index("updated_at")
            logger.info("chat_tasks indexes ensured")
        except PyMongoError as e:
            logger.error(f"ensure chat_tasks indexes failed: {e}", exc_info=True)

    async def create_task(
        self,
        *,
        task_id: str,
        staff_code: str,
        mode: str,
        user_message_id: str,
        assistant_message_id: str,
        model: str,
        user_query: Optional[str] = None,
        use_search: Optional[bool] = None,
        search_type: Optional[str] = None,
        file_name: Optional[str] = None,
        project_id: Optional[str] = None,
        status: str = "queued",
    ) -> bool:
        now = datetime.utcnow()
        doc: Dict[str, Any] = {
            "task_id": task_id,
            "staff_code": staff_code,
            "mode": mode,
            "status": status,
            "stop_requested": False,
            "stop_reason": "unknown",
            "user_message_id": user_message_id,
            "assistant_message_id": assistant_message_id,
            "model": model,
            "created_at": now,
            "updated_at": now,
        }
        if user_query:
            doc["user_query"] = user_query
        if use_search is not None:
            doc["use_search"] = use_search
        if search_type:
            doc["search_type"] = search_type
        if file_name:
            doc["file_name"] = file_name
        if project_id:
            doc["project_id"] = project_id

        try:
            await self.collection.update_one(
                {"task_id": task_id},
                {"$setOnInsert": doc},
                upsert=True,
            )
            return True
        except PyMongoError as e:
            logger.error(f"create_task failed: {e}", exc_info=True)
            return False

    async def update_task(
        self,
        task_id: str,
        updates: Dict[str, Any],
    ) -> bool:
        if not updates:
            return True
        updates = dict(updates)
        updates["updated_at"] = datetime.utcnow()
        try:
            result = await self.collection.update_one(
                {"task_id": task_id},
                {"$set": updates},
            )
            return result.modified_count >= 0
        except PyMongoError as e:
            logger.error(f"update_task failed: {e}", exc_info=True)
            return False

    async def request_stop(self, task_id: str, reason: str = "user") -> bool:
        return await self.update_task(
            task_id,
            {"stop_requested": True, "stop_reason": reason},
        )

    async def get_tasks(
        self,
        staff_code: str,
        status: Optional[str] = None,
        mode: Optional[str] = None,
        limit: Optional[int] = None,
    ) -> list:
        query: Dict[str, Any] = {"staff_code": staff_code}
        if status:
            query["status"] = status
        if mode:
            query["mode"] = mode

        cursor = self.collection.find(query, {"_id": 0})
        cursor = cursor.sort("updated_at", -1)
        if limit and limit > 0:
            cursor = cursor.limit(limit)
        try:
            tasks = await cursor.to_list(length=limit or 100)
        except PyMongoError as e:
            logger.error(f"get_tasks failed: {e}", exc_info=True)
            return []
        return tasks

    @staticmethod
    def normalize_task(task: Dict[str, Any]) -> Dict[str, Any]:
        updated_at = task.get("updated_at")
        if updated_at and hasattr(updated_at, "isoformat"):
            task["updated_at"] = updated_at.isoformat()
        created_at = task.get("created_at")
        if created_at and hasattr(created_at, "isoformat"):
            task["created_at"] = created_at.isoformat()
        runtime = task.get("runtime")
        if isinstance(runtime, dict):
            for key in ("steps",):
                steps = runtime.get(key)
                if isinstance(steps, list):
                    for step in steps:
                        for time_key in ("started_at", "updated_at"):
                            value = step.get(time_key)
                            if value and hasattr(value, "isoformat"):
                                step[time_key] = value.isoformat()
        return task

    async def get_task_by_id(self, task_id: str) -> Optional[Dict[str, Any]]:
        try:
            task = await self.collection.find_one({"task_id": task_id}, {"_id": 0})
            return task
        except PyMongoError as e:
            logger.error(f"get_task_by_id failed: {e}", exc_info=True)
            return None


def get_chat_task_service(db: AsyncIOMotorDatabase) -> ChatTaskService:
    return ChatTaskService(db)
