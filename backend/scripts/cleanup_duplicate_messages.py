#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
清理重复的用户消息

问题：在 deepinsight 模式下，用户消息被保存了两次，使用相同的 message_id
解决：删除重复的消息，只保留第一条

使用方法：
    python backend/scripts/cleanup_duplicate_messages.py
"""
import asyncio
import os
import sys
from pathlib import Path
from datetime import datetime

# 添加项目根目录到 Python 路径
project_root = Path(__file__).parent.parent.parent
sys.path.insert(0, str(project_root))

from motor.motor_asyncio import AsyncIOMotorClient


async def cleanup_duplicate_messages():
    """清理重复的用户消息"""

    # 从环境变量获取 MongoDB URI
    mongodb_uri = os.getenv("MONGODB_URI", "mongodb://localhost:27017")
    db_name = os.getenv("MONGODB_DB_NAME", "vibe_coding")

    print(f"连接到 MongoDB: {mongodb_uri}")
    print(f"数据库: {db_name}")
    print("-" * 60)

    # 连接数据库
    client = AsyncIOMotorClient(mongodb_uri)
    db = client[db_name]
    collection = db["chat_sessions"]

    # 统计信息
    total_sessions = 0
    total_duplicates_removed = 0

    try:
        # 查找所有会话
        cursor = collection.find({})

        async for session_doc in cursor:
            total_sessions += 1
            staff_code = session_doc.get("staff_code", "unknown")
            messages = session_doc.get("messages", [])

            if not messages:
                continue

            # 检测重复的 message_id
            seen_message_ids = {}
            duplicates_to_remove = []

            for idx, msg in enumerate(messages):
                message_id = msg.get("message_id")
                role = msg.get("role")

                if not message_id:
                    continue

                # 只检查用户消息
                if role == "user":
                    if message_id in seen_message_ids:
                        # 发现重复
                        duplicates_to_remove.append(idx)
                        print(f"  发现重复消息: message_id={message_id}, "
                              f"staff_code={staff_code[:10]}***, "
                              f"索引={idx}")
                    else:
                        seen_message_ids[message_id] = idx

            # 删除重复消息
            if duplicates_to_remove:
                # 从后往前删除，避免索引变化
                new_messages = [
                    msg for idx, msg in enumerate(messages)
                    if idx not in duplicates_to_remove
                ]

                # 更新文档
                result = await collection.update_one(
                    {"_id": session_doc["_id"]},
                    {"$set": {"messages": new_messages}}
                )

                if result.modified_count > 0:
                    total_duplicates_removed += len(duplicates_to_remove)
                    print(f"  ✅ 已删除 {len(duplicates_to_remove)} 条重复消息")

        print("-" * 60)
        print(f"清理完成！")
        print(f"  处理会话数: {total_sessions}")
        print(f"  删除重复消息数: {total_duplicates_removed}")

    except Exception as e:
        print(f"❌ 清理失败: {e}")
        import traceback
        traceback.print_exc()
    finally:
        client.close()


if __name__ == "__main__":
    print("=" * 60)
    print("清理重复的用户消息")
    print(f"时间: {datetime.now().isoformat()}")
    print("=" * 60)

    asyncio.run(cleanup_duplicate_messages())
