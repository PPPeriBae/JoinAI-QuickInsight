#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
从黑名单中移除 csdnimg.cn

原因：测试表明代理方案可以 100% 绕过 CSDN 图床的防盗链
"""

import asyncio
import logging
from motor.motor_asyncio import AsyncIOMotorClient

# 配置日志
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(levelname)s - %(message)s'
)
logger = logging.getLogger(__name__)

# MongoDB 配置
MONGODB_URI = "mongodb://localhost:27017/joinai-vibe-coding"


async def main():
    """主流程"""
    logger.info("=" * 80)
    logger.info("从黑名单中移除 csdnimg.cn")
    logger.info("=" * 80)
    
    # 连接 MongoDB
    client = AsyncIOMotorClient(MONGODB_URI)
    db = client["joinai-vibe-coding"]
    blacklist_collection = db.image_blacklist
    
    # 查询是否存在
    domain = "csdnimg.cn"
    existing = await blacklist_collection.find_one({"domain": domain})
    
    if existing:
        logger.info(f"找到黑名单记录: {domain}")
        logger.info(f"  类型: {existing.get('type')}")
        logger.info(f"  原因: {existing.get('reason')}")
        logger.info(f"  状态: {existing.get('status')}")
        
        # 删除记录
        result = await blacklist_collection.delete_one({"domain": domain})
        
        if result.deleted_count > 0:
            logger.info(f"✅ 成功删除黑名单记录: {domain}")
        else:
            logger.error(f"❌ 删除失败: {domain}")
    else:
        logger.info(f"⚠️ 黑名单中没有找到: {domain}")
    
    # 关闭连接
    client.close()
    
    logger.info("=" * 80)
    logger.info("完成")
    logger.info("=" * 80)


if __name__ == "__main__":
    asyncio.run(main())

