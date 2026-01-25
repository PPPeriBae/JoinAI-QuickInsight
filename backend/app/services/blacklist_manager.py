# -*- coding: utf-8 -*-
"""
图片黑名单管理器
支持热更新、MongoDB 存储、自动检测防盗链
"""
import logging
from datetime import datetime
from typing import Optional, Set, Dict, Any, List, Tuple
from urllib.parse import urlparse
from motor.motor_asyncio import AsyncIOMotorDatabase

logger = logging.getLogger(__name__)


class BlacklistManager:
    """黑名单管理器"""

    # 默认黑名单（用于自动初始化）
    DEFAULT_BLACKLIST: List[Tuple[str, str, str]] = [
        # 防盗链域名
        ("cri.cn", "anti_hotlink", "中国国际广播电台 CDN，有防盗链"),
        ("huaban.com", "anti_hotlink", "花瓣网，有防盗链"),
        ("zcool.cn", "anti_hotlink", "站酷，有防盗链"),
        ("vcg.cn", "anti_hotlink", "视觉中国，严格防盗链"),
        ("vcg.com", "anti_hotlink", "视觉中国，严格防盗链"),
        ("cfp.cn", "anti_hotlink", "视觉中国 CDN，严格防盗链"),
        ("quanjing.com", "anti_hotlink", "全景网，防盗链"),
        ("tuchong.com", "anti_hotlink", "图虫，防盗链"),
        ("redocn.com", "anti_hotlink", "红动中国，防盗链"),
        ("51yuansu.com", "anti_hotlink", "觅元素，防盗链"),
        ("588ku.com", "anti_hotlink", "千库网，防盗链"),
        ("90sheji.com", "anti_hotlink", "90设计，防盗链"),
        ("ooopic.com", "anti_hotlink", "我图网，防盗链"),
        ("nipic.com", "anti_hotlink", "昵图网，防盗链"),
        ("qiantucdn.com", "anti_hotlink", "千图网，有防盗链"),
        ("nximg.cn", "anti_hotlink", "宁夏图片网，有防盗链（302 重定向）"),
        ("dtstatic.com", "anti_hotlink", "凤凰网 CDN，有防盗链（403 Forbidden，x-error-info: RefererWhite）"),
        # ("csdnimg.cn", "anti_hotlink", "CSDN 图床，有防盗链（403 Forbidden）"),  # 已移除：代理方案可以 100% 绕过

        # 广告内容多的域名
        ("itc.cn", "advertisement", "搜狐号，广告内容多"),

        # 低质量素材网站
        ("sucai999.com", "low_quality", "质量分 -2.25"),
        ("ibaotu.com", "low_quality", "质量分 -1.69（包图网）"),
        ("tusij.com", "low_quality", "质量分 -1.57（图司机）"),
        ("616pic.com", "low_quality", "质量分 -1.50（图精灵）"),

        # 低质量内容网站
        ("jianbiaoku.com", "low_quality", "建标库，图片多为建筑标准文档封面"),
        ("chd.edu.cn", "low_quality", "长安大学，图片多为招聘信息中的二维码"),
    ]

    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.blacklist_collection = db.image_blacklist
        self.blacklist_domains: Set[str] = set()  # 内存缓存（O(1) 查询）
        self.blacklist_cache: Dict[str, Dict[str, Any]] = {}  # 完整信息缓存
        self.last_refresh: Optional[datetime] = None
    
    async def load_blacklist(self):
        """从 MongoDB 加载黑名单到内存，如果数据库为空则自动初始化"""
        try:
            # 检查数据库是否为空
            count_in_db = await self.blacklist_collection.count_documents({})

            if count_in_db == 0:
                logger.info("[BLACKLIST] 数据库为空，开始自动初始化默认黑名单...")
                await self._initialize_default_blacklist()

            # 从数据库加载黑名单到内存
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

    async def _initialize_default_blacklist(self):
        """初始化默认黑名单到数据库"""
        try:
            success_count = 0

            for domain, type, reason in self.DEFAULT_BLACKLIST:
                # 检查是否已存在（避免重复）
                existing = await self.blacklist_collection.find_one({"domain": domain})
                if existing:
                    continue

                # 插入新记录
                await self.blacklist_collection.insert_one({
                    "domain": domain,
                    "type": type,
                    "reason": reason,
                    "detection_method": "default",  # 默认初始化
                    "detected_at": datetime.now(),
                    "detected_count": 1,
                    "last_detected_at": datetime.now(),
                    "status": "active",
                    "confidence": 1.0,
                    "created_at": datetime.now(),
                    "updated_at": datetime.now(),
                })

                success_count += 1

            # 创建索引
            await self.blacklist_collection.create_index("domain", unique=True)
            await self.blacklist_collection.create_index("status")
            await self.blacklist_collection.create_index("type")

            logger.info(f"[BLACKLIST] 自动初始化完成，添加了 {success_count} 个默认黑名单域名")

        except Exception as e:
            logger.error(f"[BLACKLIST] 初始化默认黑名单失败: {e}")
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

