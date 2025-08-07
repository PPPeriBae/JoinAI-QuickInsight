"""
数据库连接和配置
"""
from motor.motor_asyncio import AsyncIOMotorClient
from typing import Optional
from app.config import settings


class Database:
    """数据库连接管理器"""
    
    client: Optional[AsyncIOMotorClient] = None
    database = None


# 全局数据库实例
db = Database()


async def connect_to_mongo():
    """连接到MongoDB"""
    print("连接到MongoDB...")
    db.client = AsyncIOMotorClient(settings.mongodb_uri)
    db.database = db.client.get_default_database()
    print("MongoDB连接成功")


async def close_mongo_connection():
    """关闭MongoDB连接"""
    print("关闭MongoDB连接...")
    if db.client:
        db.client.close()
    print("MongoDB连接已关闭")


def get_database():
    """获取数据库实例"""
    return db.database
