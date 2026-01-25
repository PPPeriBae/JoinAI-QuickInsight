import base64
import hashlib
import logging
import math
import os
import time
import uuid

import requests
from dotenv import load_dotenv
from mcp.cli import app
from mcp.server.fastmcp import FastMCP, Context
from typing import Optional, List
from mcp.server.sse import SseServerTransport
import json

from pydantic import Field

logger = logging.getLogger(__name__)

# 加载环境变量
load_dotenv()
appkey = os.getenv("app_key")
appid = os.getenv("app_id")
url = os.getenv("url")


def get_hearder(appkey,appid):
    capabilityname = "semantic0000000000000000"
    _uuid = "".join(str(uuid.uuid4()).split('-'))

    xServerParam = {
        "appid": appid,
        "csid": appid + capabilityname + _uuid
    }
    xCurTime = str(math.floor(time.time()))
    xServerParam = str(base64.b64encode(json.dumps(xServerParam).encode('utf-8')), encoding="utf8")
    xCheckSum = hashlib.md5(bytes(appkey + xCurTime + xServerParam, encoding="utf8")).hexdigest()
    headers = {
        "X-Server-Param": xServerParam,
        "X-CurTime": xCurTime,
        "X-CheckSum": xCheckSum
    }
    return headers

search_mcp = FastMCP(name="search-service")


@search_mcp.tool(name="博查网页搜索")
async def web_search(
        query: str = Field(..., description="用户的搜索内容"),
        freshness: Optional[str] = Field(
            "noLimit",
            description="搜索指定时间范围内的网页。可填值：oneDay, oneWeek, oneMonth, oneYear, noLimit"
        ),
        include: Optional[str] = Field(
            None,
            description="指定搜索的site范围。多个域名使用|或,分隔，最多不能超过20个"
        ),
        count: Optional[int] = Field(
            10,
            description="每次搜索返回搜索结果的数量，最多50条"
        ),
        answer: Optional[bool] = Field(
            True,
            description="是否使用大模型进行回答"
        )
) -> dict:
    """
    执行博查搜索并返回结果

    Args:
        query: 搜索关键词(必填)
        freshness: 时间范围(可选，默认noLimit)
        include: 指定站点范围(可选)
        count: 返回结果数量(可选，默认10)
        answer: 是否使用大模型回答(可选，默认true)

    Returns:
        dict: 包含搜索结果的对象，结构如下:
        {
            "code": 200,
            "msg": "success",
            "data": {
                "results": [
                    {
                        "title": "结果标题",
                        "url": "结果URL",
                        "snippet": "摘要内容",
                        "date": "发布日期"
                    },
                    ...
                ],
                "answer": "大模型生成的总结答案(如果answer为true)",
                "follow_up_questions": ["追问问题1", "追问问题2"]
            }
        }
    """
    try:
        data = {
            "query": query,
            "freshness": freshness,
            "include": include,
            "count": count,
            "answer": answer
        }

        res  = requests.post(url, json=data,headers=get_hearder(appkey,appid))
        return res.json()

    except Exception as e:
        logger.error(f"搜索失败: {str(e)}", exc_info=True)
        return {
            "code": 500,
            "msg": "搜索失败",
            "data": None
        }


if __name__ == "__main__":
    search_mcp.run(transport='stdio')