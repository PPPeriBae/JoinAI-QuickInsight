#!/usr/bin/env python3
"""
数据库测试数据设置脚本
1. 清理现有统计数据
2. 生成当前日期以及之前7天的模拟调用量数据
3. UI调用量为50~200递增趋势，PPT调用量为0
"""

import asyncio
import random
from datetime import datetime, timedelta
from motor.motor_asyncio import AsyncIOMotorClient

# 数据库配置
MONGODB_URI = "mongodb://localhost:27017/joinai-vibe-coding"

async def clear_existing_data():
    """清理现有统计数据"""
    client = AsyncIOMotorClient(MONGODB_URI)
    db = client.get_default_database()
    
    print("🗑️  清理现有统计数据...")
    
    # 删除日统计数据
    daily_result = await db.daily_stats.delete_many({})
    print(f"   删除了 {daily_result.deleted_count} 条日统计记录")
    
    # 删除全局统计数据
    global_result = await db.global_stats.delete_many({})
    print(f"   删除了 {global_result.deleted_count} 条全局统计记录")
    
    client.close()
    print("✅ 数据清理完成")

async def generate_test_data():
    """生成当前日期以及之前7天的测试数据"""
    client = AsyncIOMotorClient(MONGODB_URI)
    db = client.get_default_database()
    
    print("📊 生成测试数据...")
    
    # 获取当前日期，生成当前日期以及之前6天的数据（共7天）
    today = datetime.now().date()
    dates = [today - timedelta(days=i) for i in range(6, -1, -1)]  # 从6天前到今天
    
    print(f"📅 数据日期范围: {dates[0]} 到 {dates[-1]}")
    
    total_ui_calls = 0
    total_ppt_calls = 0
    
    # 为每一天生成数据
    for i, date in enumerate(dates):
        date_str = date.strftime("%Y-%m-%d")
        
        # UI调用量：50~200递增趋势
        # 起始值在50-80之间，每天递增15-25
        ui_calls = random.randint(50, 80) + i * random.randint(15, 25)
        
        # PPT调用量：20递增趋势
        # 起始值在20-50之间，每天递增10-20
        ppt_calls = random.randint(20, 50) + i * random.randint(10, 20)
        
        total_calls = ui_calls + ppt_calls
        
        # 插入日统计数据
        daily_data = {
            "date": date_str,
            "ui_calls": ui_calls,
            "ppt_calls": ppt_calls,
            "total_calls": total_calls,
            "created_at": datetime.utcnow(),
            "updated_at": datetime.utcnow()
        }
        
        await db.daily_stats.insert_one(daily_data)
        
        total_ui_calls += ui_calls
        total_ppt_calls += ppt_calls
        
        print(f"   {date_str}: UI={ui_calls}, PPT={ppt_calls}, 总计={total_calls}")
    
    # 插入全局统计数据
    global_data = {
        "stat_name": "total_calls",
        "ui_total_calls": total_ui_calls,
        "ppt_total_calls": total_ppt_calls,
        "stat_value": total_ui_calls + total_ppt_calls,
        "updated_at": datetime.utcnow()
    }
    
    await db.global_stats.insert_one(global_data)
    
    print(f"📈 全局统计: UI总计={total_ui_calls}, PPT总计={total_ppt_calls}, 总计={total_ui_calls + total_ppt_calls}")
    
    client.close()
    print("✅ 测试数据生成完成")

async def verify_data():
    """验证数据是否正确插入"""
    client = AsyncIOMotorClient(MONGODB_URI)
    db = client.get_default_database()
    
    print("🔍 验证数据...")
    
    # 检查日统计数据
    daily_count = await db.daily_stats.count_documents({})
    print(f"   日统计记录数: {daily_count}")
    
    # 检查全局统计数据
    global_count = await db.global_stats.count_documents({})
    print(f"   全局统计记录数: {global_count}")
    
    # 显示最近的数据
    recent_data = await db.daily_stats.find({}).sort("date", -1).limit(3).to_list(length=3)
    print("   最近3天的数据:")
    for data in recent_data:
        print(f"     {data['date']}: UI={data['ui_calls']}, PPT={data['ppt_calls']}, 总计={data['total_calls']}")
    
    client.close()
    print("✅ 数据验证完成")

async def main():
    """主函数"""
    print("🚀 开始设置测试数据...")
    
    try:
        # 1. 清理现有数据
        await clear_existing_data()
        
        # 2. 生成测试数据
        await generate_test_data()
        
        # 3. 验证数据
        await verify_data()
        
        print("\n🎉 测试数据设置完成！")
        print("现在可以访问 http://localhost:8079/agentV2/general-agent/vibe-coding/backend/api/stats/dashboard 查看数据")
        print(f"📊 数据特点：UI调用量50~200递增趋势，PPT调用量为20~100递增趋势")
        
    except Exception as e:
        print(f"❌ 错误: {str(e)}")

if __name__ == "__main__":
    asyncio.run(main())
