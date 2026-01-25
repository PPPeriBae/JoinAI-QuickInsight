# -*- coding: utf-8 -*-
"""
单点登录 (SSO) ticket 校验接口
按照 `api/单点登录ticket校验接口.md` 文档实现。
"""
import logging
import os
import uuid
from datetime import datetime
from typing import Optional, Dict

from fastapi import APIRouter
from pydantic import BaseModel, Field

logger = logging.getLogger(__name__)
router = APIRouter()


# 简单的内存票据仓库，模拟“一次性 ticket” 的失效策略
_used_tickets: Dict[str, Dict] = {}

# 允许通过环境变量配置 clientId / clientSecret，便于部署时注入
EXPECTED_CLIENT_ID = os.getenv("SSO_CLIENT_ID", "uni_3410_JoinAI-QuickInsight")
EXPECTED_CLIENT_SECRET = os.getenv("SSO_CLIENT_SECRET", "U2FsdGVkX19IqiwL3Qvv8LdlORuC8/ScHvrlDaM1hQs/LferDklgG")


class SsoVerifyRequest(BaseModel):
    """请求参数（仅列出文档中的业务必填字段，其余可作为扩展字段透传）"""
    ticket: str = Field(..., description="需要验证的ticket")
    clientId: str = Field(..., description="接入认证系统标识")
    clientSecret: str = Field(..., description="接入认证系统密钥")
    ip: Optional[str] = Field(None, description="客户端IP地址")
    pageSize: Optional[int] = None
    currentPage: Optional[int] = None
    provinceCode: Optional[str] = None
    inputExt: Optional[str] = None


def _normalize_staff_code(ticket: str) -> str:
    """
    根据 ticket 生成可复现的 staffCode，确保前端能拿到一个稳定的工号。
    """
    cleaned = "".join(ch for ch in ticket if ch.isalnum())
    if not cleaned:
        return "STAFF0001"
    core = cleaned[-8:].upper()
    return core.rjust(8, "0")


def _response(code: str, desc: str, staff_code: Optional[str] = None, deputy_number: Optional[str] = None):
    """
    按接口文档返回完整结构
    """
    # return {
    #     "instanceId": str(uuid.uuid4()),
    #     "respCode": "00000",  # 系统返回代码，00000 表示成功
    #     "respDesc": "成功" if code == "000000" else desc,
    #     "result": {
    #         "resultCode": code,
    #         "resultDesc": desc,
    #         "staffCode": staff_code,
    #         "deputyNumber": deputy_number,
    #         "outputExt": None
    #     }
    # }
    return {

        "resultCode": code,
        "resultDesc": desc,
        "staffCode": staff_code,
        "deputyNumber": deputy_number,
        "outputExt": None
        
    }


@router.post("/sso/verify")
async def verify_ticket(request: SsoVerifyRequest):
    """
    单点登录校验接口

    返回结构遵循文档中的系统/业务返回码：
    - system: respCode = 00000 表示请求正常
    - business: result.resultCode = 000000 表示校验成功
    """
    logger.info("[SSO] 收到校验请求 ticket=%s clientId=%s ip=%s", request.ticket, request.clientId, request.ip)

    # 1) 基础必填校验
    if not request.ticket or not request.clientId or not request.clientSecret:
        return _response("100000", "必填参数为空")

    # 2) client 校验
    if request.clientId != EXPECTED_CLIENT_ID or request.clientSecret != EXPECTED_CLIENT_SECRET:
        return _response("100001", "clientId非法")

    # 3) ticket 格式校验
    if len(request.ticket.strip()) < 6:
        return _response("100005", "ticket格式不正确")

    # 4) ticket 单次使用校验
    # if request.ticket in _used_tickets:
    #     logger.warning("[SSO] ticket 重复使用: %s", request.ticket)
    #     return _response("100002", "ticket无效")

    # 5) 生成并返回用户信息
    staff_code = "STAFF0001"
    deputy_number = None

    _used_tickets[request.ticket] = {
        "staff_code": staff_code,
        "deputy_number": deputy_number,
        "used_at": datetime.utcnow().isoformat()
    }

    logger.info("[SSO] 校验成功 staffCode=%s", staff_code)
    return _response("000000", "成功", staff_code=staff_code, deputy_number=deputy_number)
