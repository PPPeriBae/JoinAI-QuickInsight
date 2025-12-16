# -*- coding: utf-8 -*-
"""
防盗链检测器
自动检测图片 URL 是否有防盗链机制
"""
import logging
import httpx
from datetime import datetime
from typing import Dict, Any
from motor.motor_asyncio import AsyncIOMotorDatabase

logger = logging.getLogger(__name__)


class AntiHotlinkDetector:
    """防盗链检测器"""
    
    def __init__(self, db: AsyncIOMotorDatabase):
        self.db = db
        self.detection_logs_collection = db.detection_logs
    
    async def detect_anti_hotlink(self, url: str) -> Dict[str, Any]:
        """
        检测单个 URL 是否有防盗链
        
        Args:
            url: 图片 URL
            
        Returns:
            dict: {
                "is_anti_hotlink": bool,
                "detection_method": str,  # referer_403, redirect_302, header_check, none
                "reason": str,
                "status_code": int,
                "error_info": str
            }
        """
        try:
            # 1. 不带 Referer 请求
            async with httpx.AsyncClient(timeout=5.0, follow_redirects=False) as client:
                resp_no_referer = await client.get(url)
            
            # 2. 带 Referer 请求
            async with httpx.AsyncClient(timeout=5.0, follow_redirects=False) as client:
                resp_with_referer = await client.get(
                    url,
                    headers={"Referer": "http://localhost:3012/"}
                )
            
            # 3. 检测方法 1：Referer 对比法 + 403 错误（最可靠）
            if resp_no_referer.status_code == 200 and resp_with_referer.status_code == 403:
                error_info = resp_with_referer.headers.get("x-error-info", "")
                result = {
                    "is_anti_hotlink": True,
                    "detection_method": "referer_403",
                    "reason": f"403 Forbidden with Referer, {error_info}",
                    "status_code": 403,
                    "error_info": error_info
                }
                await self._log_detection(url, result)
                return result

            # 4. 检测方法 2：双403检测（严格的防盗链机制）
            if resp_no_referer.status_code == 403 and resp_with_referer.status_code == 403:
                result = {
                    "is_anti_hotlink": True,
                    "detection_method": "double_403",
                    "reason": "403 Forbidden for both requests (strict anti-hotlink)",
                    "status_code": 403,
                    "error_info": "Both no-referer and with-referer requests return 403"
                }
                await self._log_detection(url, result)
                return result

            # 5. 检测方法 3：302 重定向到防盗链提示图
            if resp_with_referer.status_code == 302:
                location = resp_with_referer.headers.get("location", "")
                if "e_link" in location or "防盗链" in location or "error" in location:
                    result = {
                        "is_anti_hotlink": True,
                        "detection_method": "redirect_302",
                        "reason": f"302 Redirect to anti-hotlink image: {location}",
                        "status_code": 302,
                        "error_info": location
                    }
                    await self._log_detection(url, result)
                    return result

            # 6. 检测方法 4：响应头包含防盗链标识
            if resp_with_referer.status_code == 403:
                error_info = resp_with_referer.headers.get("x-error-info", "")
                if "Referer" in error_info or "防盗链" in error_info:
                    result = {
                        "is_anti_hotlink": True,
                        "detection_method": "header_check",
                        "reason": f"403 with anti-hotlink header: {error_info}",
                        "status_code": 403,
                        "error_info": error_info
                    }
                    await self._log_detection(url, result)
                    return result
            
            # 6. 未检测到防盗链
            result = {
                "is_anti_hotlink": False,
                "detection_method": "none",
                "reason": "No anti-hotlink detected",
                "status_code": resp_with_referer.status_code,
                "error_info": ""
            }
            return result
            
        except Exception as e:
            logger.error(f"[DETECTION] 检测失败: {url}, 错误: {e}")
            return {
                "is_anti_hotlink": False,
                "detection_method": "error",
                "reason": f"Detection error: {e}",
                "status_code": 0,
                "error_info": str(e)
            }
    
    async def _log_detection(self, url: str, result: Dict[str, Any]):
        """
        记录检测结果到数据库
        
        Args:
            url: 图片 URL
            result: 检测结果
        """
        try:
            from urllib.parse import urlparse
            parsed = urlparse(url)
            domain = parsed.netloc
            if ':' in domain:
                domain = domain.split(':')[0]
            
            await self.detection_logs_collection.insert_one({
                "url": url,
                "domain": domain,
                "is_anti_hotlink": result["is_anti_hotlink"],
                "detection_method": result["detection_method"],
                "reason": result["reason"],
                "status_code": result["status_code"],
                "error_info": result["error_info"],
                "detection_time": datetime.now(),
            })
            
        except Exception as e:
            logger.error(f"[DETECTION] 记录检测日志失败: {url}, 错误: {e}")
    
    def calculate_confidence(self, result: Dict[str, Any]) -> float:
        """
        计算置信度（简化版）

        Args:
            result: 检测结果

        Returns:
            float: 置信度（1.0 或 0.0）
                  1.0 = 确认是防盗链，加入黑名单
                  0.0 = 不是防盗链，不加入黑名单
        """
        if not result["is_anti_hotlink"]:
            return 0.0

        detection_method = result["detection_method"]

        # 所有检测到的防盗链都加入黑名单
        if detection_method in ["referer_403", "double_403", "redirect_302", "header_check"]:
            return 1.0  # 确认是防盗链
        else:
            return 0.0  # 未知方法，不加入黑名单

    async def detect_and_blacklist(self, url: str, blacklist_manager) -> bool:
        """
        检测防盗链并自动加入黑名单（置信度 = 1.0）

        Args:
            url: 图片 URL
            blacklist_manager: 黑名单管理器实例

        Returns:
            bool: 是否加入黑名单
        """
        try:
            from urllib.parse import urlparse

            # 提取域名
            parsed = urlparse(url)
            domain = parsed.netloc
            if ':' in domain:
                domain = domain.split(':')[0]

            # 检查是否已在黑名单
            if blacklist_manager.is_blacklisted(url):
                logger.debug(f"[AUTO-DETECT] 域名已在黑名单中: {domain}")
                return False

            # 检测防盗链
            result = await self.detect_anti_hotlink(url)

            # 计算置信度
            confidence = self.calculate_confidence(result)

            # 置信度 = 1.0 自动加入黑名单
            if result["is_anti_hotlink"] and confidence == 1.0:
                await blacklist_manager.add_blacklist(
                    domain=domain,
                    type="anti_hotlink",
                    reason=f"自动检测: {result['reason']}",
                    detection_method="auto",
                    confidence=confidence,
                    status="active"
                )
                logger.info(f"[AUTO-DETECT] 自动加入黑名单: {domain}, 置信度: {confidence}, 方法: {result['detection_method']}")
                return True
            else:
                logger.debug(f"[AUTO-DETECT] 未检测到防盗链或置信度不足: {domain}, 置信度: {confidence}")
                return False

        except Exception as e:
            logger.error(f"[AUTO-DETECT] 自动检测失败: {url}, 错误: {e}")
            return False

