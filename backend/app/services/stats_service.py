"""
统计服务 - 处理AI调用量统计
"""
import logging
from datetime import datetime, timedelta
from typing import Dict, List, Any
from motor.motor_asyncio import AsyncIOMotorDatabase
from app.models import DailyStats, GlobalStats

logger = logging.getLogger(__name__)


class StatsService:
    """统计服务"""
    
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
    
    async def record_ai_call(self, mode: str = "ui") -> bool:
        """
        记录AI调用

        Args:
            mode: "ui" 或 "ppt" 或 "report"

        Returns:
            bool: 记录是否成功
        """
        try:
            logger.info(f"[STATS] Starting to record AI call for mode: {mode}")

            # 检查数据库连接
            if self.db is None:
                logger.error("[STATS] Database instance is None")
                return False

            today = datetime.utcnow().strftime("%Y-%m-%d")
            logger.info(f"[STATS] Recording for date: {today}")

            # 根据模式确定要增加的字段
            if mode == "ui":
                inc_field = "ui_calls"
            elif mode == "ppt":
                inc_field = "ppt_calls"
            elif mode == "report":
                inc_field = "report_calls"
            else:
                logger.warning(f"[STATS] Unknown mode: {mode}")
                return False

            logger.info(f"[STATS] Using increment field: {inc_field}")

            # 使用 upsert 操作简化逻辑，避免先查询再更新的竞态条件
            # 注意：$setOnInsert 中不能包含与 $inc 操作相同的字段，否则会冲突
            set_on_insert_data = {
                "date": today,
                "created_at": datetime.utcnow()
            }

            # 根据模式设置初始值，避免与 $inc 字段冲突
            if inc_field == "ui_calls":
                set_on_insert_data["ppt_calls"] = 0
                set_on_insert_data["report_calls"] = 0
            elif inc_field == "ppt_calls":
                set_on_insert_data["ui_calls"] = 0
                set_on_insert_data["report_calls"] = 0
            else:  # report_calls
                set_on_insert_data["ui_calls"] = 0
                set_on_insert_data["ppt_calls"] = 0

            update_data = {
                "$inc": {inc_field: 1, "total_calls": 1},
                "$set": {"updated_at": datetime.utcnow()},
                "$setOnInsert": set_on_insert_data
            }

            logger.info(f"[STATS] Upserting daily stats for {today} with field {inc_field}")

            daily_result = await self.db.daily_stats.update_one(
                {"date": today},
                update_data,
                upsert=True
            )

            if daily_result.upserted_id:
                logger.info(f"[STATS] Created new daily stats document with id: {daily_result.upserted_id}")
            else:
                logger.info(f"[STATS] Updated existing daily stats - matched: {daily_result.matched_count}, modified: {daily_result.modified_count}")

            # 更新全局总调用量（按模式区分）
            global_inc_field = f"{mode}_total_calls"

            # 使用 upsert 操作更新全局统计
            # 避免 $inc 和 $setOnInsert 字段冲突
            global_set_on_insert_data = {
                "stat_name": "total_calls"
            }

            # 根据模式设置初始值，避免与 $inc 字段冲突
            if global_inc_field == "ui_total_calls":
                global_set_on_insert_data["ppt_total_calls"] = 0
                global_set_on_insert_data["report_total_calls"] = 0
            elif global_inc_field == "ppt_total_calls":
                global_set_on_insert_data["ui_total_calls"] = 0
                global_set_on_insert_data["report_total_calls"] = 0
            else:  # report_total_calls
                global_set_on_insert_data["ui_total_calls"] = 0
                global_set_on_insert_data["ppt_total_calls"] = 0

            global_update_data = {
                "$inc": {"stat_value": 1, global_inc_field: 1},
                "$set": {"updated_at": datetime.utcnow()},
                "$setOnInsert": global_set_on_insert_data
            }

            logger.info(f"[STATS] Upserting global stats with field {global_inc_field}")

            global_result = await self.db.global_stats.update_one(
                {"stat_name": "total_calls"},
                global_update_data,
                upsert=True
            )

            if global_result.upserted_id:
                logger.info(f"[STATS] Created new global stats document with id: {global_result.upserted_id}")
            else:
                logger.info(f"[STATS] Updated existing global stats - matched: {global_result.matched_count}, modified: {global_result.modified_count}")

            logger.info(f"[STATS] Successfully recorded call for {mode} mode on {today}")
            return True

        except Exception as e:
            logger.error(f"[STATS] Failed to record AI call: {str(e)}", exc_info=True)
            return False
    
    async def get_dashboard_data(self) -> Dict[str, Any]:
        """
        获取看板数据

        Returns:
            Dict: 包含总调用量和近7天数据（按ui/ppt/report模式区分）
        """
        try:
            # 获取总调用量（按模式区分）
            total_stats = await self.db.global_stats.find_one({"stat_name": "total_calls"})
            ui_total_calls = total_stats.get("ui_total_calls", 0) if total_stats else 0
            ppt_total_calls = total_stats.get("ppt_total_calls", 0) if total_stats else 0
            report_total_calls = total_stats.get("report_total_calls", 0) if total_stats else 0
            total_calls = total_stats.get("stat_value", 0) if total_stats else 0

            # 获取近7天的数据
            seven_days_ago = (datetime.utcnow() - timedelta(days=6)).strftime("%Y-%m-%d")
            today = datetime.utcnow().strftime("%Y-%m-%d")

            # 查询近7天的统计数据
            daily_docs = await self.db.daily_stats.find({
                "date": {"$gte": seven_days_ago, "$lte": today}
            }).sort("date", 1).to_list(length=7)

            # 构建完整的7天数据（补齐缺失的日期）
            daily_stats = []
            for i in range(7):
                target_date = (datetime.utcnow() - timedelta(days=6-i)).strftime("%Y-%m-%d")

                # 查找该日期的数据
                day_data = next((doc for doc in daily_docs if doc["date"] == target_date), None)

                ui_calls = 0
                ppt_calls = 0
                report_calls = 0
                if day_data:
                    ui_calls = day_data.get("ui_calls", 0)
                    ppt_calls = day_data.get("ppt_calls", 0)
                    report_calls = day_data.get("report_calls", 0)

                daily_stats.append({
                    "date": datetime.strptime(target_date, "%Y-%m-%d").strftime("%m-%d"),
                    "ui": ui_calls,
                    "ppt": ppt_calls,
                    "report": report_calls,
                    "total": ui_calls + ppt_calls + report_calls
                })

            return {
                "totalCalls": {
                    "ui": ui_total_calls,
                    "ppt": ppt_total_calls,
                    "report": report_total_calls,
                    "total": total_calls
                },
                "dailyStats": daily_stats,
                "timestamp": datetime.utcnow().isoformat()
            }

        except Exception as e:
            logger.error(f"Failed to get dashboard data: {str(e)}")
            # 返回模拟数据作为备选
            return self._get_mock_dashboard_data()
    
    async def get_detailed_stats(self) -> Dict[str, Any]:
        """
        获取详细统计数据
        
        Returns:
            Dict: 详细的统计信息
        """
        try:
            # 获取总调用量
            total_stats = await self.db.global_stats.find_one({"stat_name": "total_calls"})
            total_calls = total_stats["stat_value"] if total_stats else 0
            
            # 获取今日数据
            today = datetime.utcnow().strftime("%Y-%m-%d")
            today_stats = await self.db.daily_stats.find_one({"date": today})
            today_calls = today_stats["total_calls"] if today_stats else 0
            
            # 获取本月数据
            month_start = datetime.utcnow().replace(day=1).strftime("%Y-%m-%d")
            month_pipeline = [
                {"$match": {"date": {"$gte": month_start}}},
                {"$group": {"_id": None, "total": {"$sum": "$total_calls"}}}
            ]
            month_result = await self.db.daily_stats.aggregate(month_pipeline).to_list(length=1)
            month_calls = month_result[0]["total"] if month_result else 0
            
            # 获取POST和PUT的总调用量
            post_pipeline = [
                {"$group": {"_id": None, "total": {"$sum": "$post_calls"}}}
            ]
            put_pipeline = [
                {"$group": {"_id": None, "total": {"$sum": "$put_calls"}}}
            ]
            
            post_result = await self.db.daily_stats.aggregate(post_pipeline).to_list(length=1)
            put_result = await self.db.daily_stats.aggregate(put_pipeline).to_list(length=1)
            
            post_calls = post_result[0]["total"] if post_result else 0
            put_calls = put_result[0]["total"] if put_result else 0
            
            return {
                "totalCalls": total_calls,
                "todayCalls": today_calls,
                "monthCalls": month_calls,
                "postCalls": post_calls,
                "putCalls": put_calls,
                "timestamp": datetime.utcnow().isoformat()
            }
            
        except Exception as e:
            logger.error(f"Failed to get detailed stats: {str(e)}")
            return {
                "totalCalls": 0,
                "todayCalls": 0,
                "monthCalls": 0,
                "postCalls": 0,
                "putCalls": 0,
                "timestamp": datetime.utcnow().isoformat(),
                "error": "数据库查询失败"
            }
    
    def _get_mock_dashboard_data(self) -> Dict[str, Any]:
        """生成模拟看板数据"""
        import random

        daily_stats = []
        for i in range(7):
            date = datetime.utcnow() - timedelta(days=6-i)
            ui_calls = random.randint(5, 50)
            ppt_calls = random.randint(2, 20)
            report_calls = random.randint(1, 15)
            daily_stats.append({
                "date": date.strftime("%m-%d"),
                "ui": ui_calls,
                "ppt": ppt_calls,
                "report": report_calls,
                "total": ui_calls + ppt_calls + report_calls
            })

        ui_total = random.randint(300, 1000)
        ppt_total = random.randint(100, 500)
        report_total = random.randint(50, 300)

        return {
            "totalCalls": {
                "ui": ui_total,
                "ppt": ppt_total,
                "report": report_total,
                "total": ui_total + ppt_total + report_total
            },
            "dailyStats": daily_stats,
            "timestamp": datetime.utcnow().isoformat(),
            "note": "模拟数据 - 数据库连接失败"
        }
