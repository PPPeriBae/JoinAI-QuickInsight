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
    try:
        db.client = AsyncIOMotorClient(settings.mongodb_uri)
        db.database = db.client.get_default_database()
        
        # 测试连接
        await db.client.admin.command('ping')
        print(f"MongoDB连接成功 - URI: {settings.mongodb_uri}")
        print(f"数据库名称: {db.database.name}")
        
    except Exception as e:
        print(f"MongoDB连接失败: {str(e)}")
        db.client = None
        db.database = None
        raise


async def close_mongo_connection():
    """关闭MongoDB连接"""
    print("关闭MongoDB连接...")
    if db.client:
        db.client.close()
    print("MongoDB连接已关闭")


def get_database():
    """获取数据库实例"""
    if db.database is None:
        print("警告: 数据库实例为None，可能是连接未建立或连接失败")
    return db.database
