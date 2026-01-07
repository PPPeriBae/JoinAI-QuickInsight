"""
聚智博查搜索客户端（DeepResearch API）

使用 WebSocket + HMAC-SHA256 签名认证
返回格式与公网 AI Search 完全一致
"""

import json
import base64
import hashlib
import hmac
import asyncio
import logging
from typing import Dict, Any, Optional
from dataclasses import dataclass
from datetime import datetime
from time import mktime
from urllib.parse import urlencode, urlparse
from wsgiref.handlers import format_date_time

import websockets

logger = logging.getLogger(__name__)


@dataclass
class BochaJuzhiSearchConfig:
    """聚智博查搜索配置"""
    assistant_code: str
    app_id: str
    app_secret: str
    base_url: str = "http://172.16.251.142:9060"
    timeout: int = 30


class BochaJuzhiSearchError(Exception):
    """聚智博查搜索异常"""
    pass


class BochaJuzhiSearchClient:
    """
    聚智博查搜索客户端（异步版本）

    使用 WebSocket + HMAC-SHA256 签名认证
    返回格式与公网 AI Search 完全一致
    """

    def __init__(self, config: BochaJuzhiSearchConfig):
        self.config = config
        self.host = urlparse(config.base_url).hostname
        self.chat_endpoint = "/openapi/flames/api/v1/chat"
        self.session_id: Optional[str] = None

    def _create_auth_url(self, method: str, path: str) -> str:
        """
        生成带鉴权参数的 WebSocket URL

        使用 HMAC-SHA256 签名算法
        """
        # 生成RFC1123格式的时间戳
        now = datetime.now()
        date = format_date_time(mktime(now.timetuple()))

        # 拼接签名字符串
        signature_origin = "host: {}\ndate: {}\n{} {} HTTP/1.1".format(
            self.host, date, method, path
        )

        # 使用HMAC-SHA256加密
        signature_sha = hmac.new(
            self.config.app_secret.encode('utf-8'),
            signature_origin.encode('utf-8'),
            digestmod=hashlib.sha256
        ).digest()

        # Base64编码签名
        signature_sha_base64 = base64.b64encode(signature_sha).decode(encoding='utf-8')

        # 生成authorization字符串
        authorization_origin = (
            f'hmac api_key="{self.config.app_id}", '
            f'algorithm="hmac-sha256", '
            f'headers="host date request-line", '
            f'signature="{signature_sha_base64}"'
        )

        # Base64编码authorization
        authorization = base64.b64encode(authorization_origin.encode('utf-8')).decode(encoding='utf-8')

        # 组合鉴权参数
        auth_params = {
            "authorization": authorization,
            "date": date,
            "host": self.host,
            "assistantCode": self.config.assistant_code
        }

        # 转换为WebSocket URL
        ws_base_url = self.config.base_url.replace("https://", "wss://").replace("http://", "ws://")

        # 拼接完整URL
        url = ws_base_url + path + '?' + urlencode(auth_params)
        return url

    async def search(
        self,
        query: str,
        limit: int = 10,
        sites: str = "",
        **kwargs
    ) -> Dict[str, Any]:
        """
        执行搜索（异步 WebSocket 版本）

        :param query: 搜索关键词
        :param limit: 返回数量
        :param sites: 站点限制
        :return: 搜索结果（格式与公网 AI Search 一致）
        """
        request_url = self._create_auth_url("GET", self.chat_endpoint)

        logger.info(f"[BOCHA-JUZHI] 搜索: query={query}, limit={limit}")

        try:
            # 使用 asyncio 运行 WebSocket 连接
            result = await self._websocket_search(request_url, query, limit, sites)

            # 解析 bochaRes
            if result and "payload" in result:
                output = result.get("payload", {}).get("output", {})
                payload_data = output.get("payload", {})
                bocha_res_str = payload_data.get("bochaRes", "")

                if bocha_res_str:
                    # bochaRes 是 JSON 字符串，需要解析
                    bocha_data = json.loads(bocha_res_str)
                    logger.info(f"[BOCHA-JUZHI] 搜索成功: code={bocha_data.get('code')}")
                    return bocha_data

            logger.warning("[BOCHA-JUZHI] 未获取到有效的搜索结果")
            return {"messages": []}

        except Exception as exc:
            logger.error(f"[BOCHA-JUZHI] 搜索失败: {exc}")
            raise BochaJuzhiSearchError(str(exc)) from exc

    async def _websocket_search(
        self,
        url: str,
        query: str,
        limit: int,
        sites: str
    ) -> Optional[Dict[str, Any]]:
        """
        通过 WebSocket 执行搜索

        :param url: WebSocket URL（已包含鉴权参数）
        :param query: 搜索关键词
        :param limit: 返回数量
        :param sites: 站点限制
        :return: 原始响应数据
        """
        result = None

        try:
            # 连接 WebSocket
            async with websockets.connect(
                url,
                ssl=None,  # 跳过 SSL 验证（内网环境）
                ping_interval=None,
                close_timeout=self.config.timeout
            ) as websocket:
                # 构建请求数据
                import uuid
                request_data = {
                    "header": {
                        "traceId": str(uuid.uuid4()),
                        "appId": self.config.app_id,
                        "assistantCode": self.config.assistant_code
                    },
                    "parameter": {
                        "apiCheckCode": self.config.app_secret
                    },
                    "payload": {
                        "input": {
                            "a160cd190ab": {
                                "USER_INPUT": query,
                                "limit": limit,
                                "sites": sites
                            }
                        }
                    }
                }

                # 如果有 sessionId，添加到 payload
                if self.session_id:
                    request_data["payload"]["sessionId"] = self.session_id

                # 发送请求
                await websocket.send(json.dumps(request_data, ensure_ascii=False))
                logger.debug(f"[BOCHA-JUZHI] 已发送请求")

                # 接收响应
                async for message in websocket:
                    data = json.loads(message)
                    code = data.get('header', {}).get('code')

                    if code != 0:
                        logger.error(f"[BOCHA-JUZHI] 请求错误: {code}, {data}")
                        raise BochaJuzhiSearchError(f"API返回错误: code={code}")

                    # 保存 sessionId
                    if data.get("payload", {}).get("sessionId"):
                        self.session_id = data["payload"]["sessionId"]

                    # 检查是否有输出数据
                    output = data.get("payload", {}).get("output", {})
                    if output:
                        result = data
                        break

        except websockets.exceptions.WebSocketException as exc:
            logger.error(f"[BOCHA-JUZHI] WebSocket 错误: {exc}")
            raise BochaJuzhiSearchError(f"WebSocket 连接失败: {exc}") from exc

        return result

