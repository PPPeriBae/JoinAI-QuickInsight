"""
定时任务调度器
用于定期清理过期数据
"""

import asyncio
import logging
from datetime import datetime, timedelta
from typing import Optional
from app.session import get_session_manager
from app.database import get_database

logger = logging.getLogger(__name__)


class DataCleanupScheduler:
    """数据清理调度器"""
    
    def __init__(self):
        self.running = False
        self.cleanup_task: Optional[asyncio.Task] = None
    
    async def start(self):
        """启动定时清理任务"""
        if self.running:
            logger.warning("清理调度器已在运行")
            return
        
        self.running = True
        self.cleanup_task = asyncio.create_task(self._cleanup_loop())
        logger.info("数据清理调度器已启动")
    
    async def stop(self):
        """停止定时清理任务"""
        if not self.running:
            return
        
        self.running = False
        if self.cleanup_task:
            self.cleanup_task.cancel()
            try:
                await self.cleanup_task
            except asyncio.CancelledError:
                pass
        
        logger.info("数据清理调度器已停止")
    
    async def _cleanup_loop(self):
        """清理循环"""
        while self.running:
            try:
                await self._perform_cleanup()
                # 每24小时执行一次清理
                await asyncio.sleep(24 * 60 * 60)
            except asyncio.CancelledError:
                break
            except Exception as e:
                logger.error(f"定时清理任务出错: {e}")
                # 出错后等待1小时再重试
                await asyncio.sleep(60 * 60)
    
    async def _perform_cleanup(self):
        """执行清理操作"""
        try:
            # 清理过期会话
            session_manager = get_session_manager()
            deleted_sessions = await session_manager.cleanup_expired_sessions()
            
            if deleted_sessions > 0:
                logger.info(f"清理了 {deleted_sessions} 个过期会话")
            
            # 清理孤立项目（超过7天且没有对应活跃会话的项目）
            await self._cleanup_orphaned_projects()
            
        except Exception as e:
            logger.error(f"执行清理操作时出错: {e}")
    
    async def _cleanup_orphaned_projects(self, days_threshold: int = 7):
        """清理孤立的项目"""
        try:
            db = get_database()
            
            # 获取所有活跃会话的session_id
            sessions_collection = db.sessions
            active_sessions = await sessions_collection.find(
                {"expires_at": {"$gt": datetime.utcnow()}},
                {"session_id": 1}
            ).to_list(None)
            
            active_session_ids = [session["session_id"] for session in active_sessions]
            
            # 删除没有对应活跃会话的项目
            projects_collection = db.projects
            cutoff_date = datetime.utcnow() - timedelta(days=days_threshold)
            
            delete_filter = {
                "$and": [
                    {"session_id": {"$nin": active_session_ids}},
                    {"created_at": {"$lt": cutoff_date}}
                ]
            }
            
            result = await projects_collection.delete_many(delete_filter)
            
            if result.deleted_count > 0:
                logger.info(f"清理了 {result.deleted_count} 个孤立项目")
                
        except Exception as e:
            logger.error(f"清理孤立项目时出错: {e}")


# 全局调度器实例
scheduler: Optional[DataCleanupScheduler] = None


def get_scheduler() -> DataCleanupScheduler:
    """获取调度器实例"""
    global scheduler
    if scheduler is None:
        scheduler = DataCleanupScheduler()
    return scheduler


async def start_scheduler():
    """启动调度器"""
    scheduler = get_scheduler()
    await scheduler.start()


async def stop_scheduler():
    """停止调度器"""
    scheduler = get_scheduler()
    await scheduler.stop()
