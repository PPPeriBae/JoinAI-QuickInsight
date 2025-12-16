# -*- coding: utf-8 -*-
"""
图片黑名单管理器
支持热更新、MongoDB 存储、自动检测防盗链
"""
import logging
from datetime import datetime
from typing import Optional, Set, Dict, Any
from urllib.parse import urlparse
from motor.motor_asyncio import AsyncIOMotorDatabase

logger = logging.getLogger(__name__)


class BlacklistManager:
    """黑名单管理器"""
    
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.blacklist_collection = db.image_blacklist
        self.blacklist_domains: Set[str] = set()  # 内存缓存（O(1) 查询）
        self.blacklist_cache: Dict[str, Dict[str, Any]] = {}  # 完整信息缓存
        self.last_refresh: Optional[datetime] = None
    
    async def load_blacklist(self):
        """从 MongoDB 加载黑名单到内存"""
        try:
            cursor = self.blacklist_collection.find({"status": "active"})
            self.blacklist_domains = set()
            self.blacklist_cache = {}
            
            count = 0
            async for item in cursor:
                domain = item["domain"]
                self.blacklist_domains.add(domain)
                self.blacklist_cache[domain] = item
                count += 1
            
            self.last_refresh = datetime.now()
            logger.info(f"[BLACKLIST] 加载了 {count} 个黑名单域名")
            
        except Exception as e:
            logger.error(f"[BLACKLIST] 加载黑名单失败: {e}")
            raise
    
    def is_blacklisted(self, url: str) -> bool:
        """
        检查 URL 是否在黑名单中（O(1) 时间复杂度）
        
        Args:
            url: 图片 URL
            
        Returns:
            bool: 是否在黑名单中
        """
        url_lower = url.lower()
        return any(domain in url_lower for domain in self.blacklist_domains)
    
    def extract_domain(self, url: str) -> str:
        """
        从 URL 中提取域名
        
        Args:
            url: 完整 URL
            
        Returns:
            str: 域名（如 "example.com"）
        """
        try:
            parsed = urlparse(url)
            domain = parsed.netloc
            # 移除端口号
            if ':' in domain:
                domain = domain.split(':')[0]
            return domain
        except Exception as e:
            logger.error(f"[BLACKLIST] 提取域名失败: {url}, 错误: {e}")
            return ""
    
    async def add_blacklist(
        self,
        domain: str,
        type: str = "anti_hotlink",
        reason: str = "",
        detection_method: str = "manual",
        confidence: float = 1.0,
        status: str = "active"
    ) -> bool:
        """
        添加黑名单
        
        Args:
            domain: 域名
            type: 类型（anti_hotlink, low_quality, advertisement）
            reason: 原因
            detection_method: 检测方式（auto, manual）
            confidence: 置信度（0.0 - 1.0）
            status: 状态（active, inactive, pending）
            
        Returns:
            bool: 是否添加成功
        """
        try:
            # 检查是否已存在
            existing = await self.blacklist_collection.find_one({"domain": domain})
            if existing:
                logger.info(f"[BLACKLIST] 域名已在黑名单中: {domain}")
                return False
            
            # 插入新记录
            await self.blacklist_collection.insert_one({
                "domain": domain,
                "type": type,
                "reason": reason,
                "detection_method": detection_method,
                "detected_at": datetime.now(),
                "detected_count": 1,
                "last_detected_at": datetime.now(),
                "status": status,
                "confidence": confidence,
                "created_at": datetime.now(),
                "updated_at": datetime.now(),
            })
            
            logger.info(f"[BLACKLIST] 添加黑名单: {domain}, 类型: {type}, 方法: {detection_method}, 置信度: {confidence}")
            
            # 立即刷新内存缓存
            await self.load_blacklist()
            
            return True
            
        except Exception as e:
            logger.error(f"[BLACKLIST] 添加黑名单失败: {domain}, 错误: {e}")
            return False
    
    async def remove_blacklist(self, domain: str) -> bool:
        """
        删除黑名单
        
        Args:
            domain: 域名
            
        Returns:
            bool: 是否删除成功
        """
        try:
            result = await self.blacklist_collection.delete_one({"domain": domain})
            
            if result.deleted_count > 0:
                logger.info(f"[BLACKLIST] 删除黑名单: {domain}")
                # 立即刷新内存缓存
                await self.load_blacklist()
                return True
            else:
                logger.info(f"[BLACKLIST] 域名不在黑名单中: {domain}")
                return False
                
        except Exception as e:
            logger.error(f"[BLACKLIST] 删除黑名单失败: {domain}, 错误: {e}")
            return False

