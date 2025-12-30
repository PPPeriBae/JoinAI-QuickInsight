# -*- coding: utf-8 -*-
"""
DeepInsight辅助函数
用于创建和查询DeepInsight项目
"""
import httpx
from fastapi.responses import JSONResponse
from datetime import datetime
from typing import Optional, Dict, Any
import logging

logger = logging.getLogger(__name__)


async def create_deepinsight_project(
    client: httpx.AsyncClient,
    query: str,
    metadata: Optional[Dict[str, Any]],
    staff_code: str,
    message_id: str,
    model: str,
    session_id: str,
    deepinsight_base_url: str
) -> JSONResponse:
    """
    创建DeepInsight项目
    
    Args:
        client: HTTP客户端
        query: 用户查询
        metadata: 项目配置
        staff_code: 用户标识
        message_id: 消息ID
        model: 模型名称
        session_id: 会话ID
        deepinsight_base_url: DeepInsight服务地址
        
    Returns:
        JSONResponse
    """
    logger.info(f"[DEEPINSIGHT-CREATE][SID:{session_id}] 创建项目")
    
    # 解析metadata
    if not metadata:
        return JSONResponse(
            status_code=400,
            content={
                "code": 400,
                "message": "metadata参数缺失",
                "data": None
            }
        )
    
    goal = metadata.get("goal")
    max_steps = metadata.get("max_steps", 250)
    config = metadata.get("config", {})
    
    if not goal:
        return JSONResponse(
            status_code=400,
            content={
                "code": 400,
                "message": "goal字段缺失",
                "data": None
            }
        )
    
    # 调用DeepInsight API创建项目
    create_url = f"{deepinsight_base_url}/api/projects/configured"
    create_payload = {
        "goal": goal,
        "max_steps": max_steps,
        "config": config
    }
    
    logger.info(f"[DEEPINSIGHT-CREATE][SID:{session_id}] 调用API: {create_url}")
    response = await client.post(create_url, json=create_payload)
    
    if response.status_code != 201:
        logger.error(f"[DEEPINSIGHT-CREATE][SID:{session_id}] 创建失败: {response.status_code}")
        return JSONResponse(
            status_code=response.status_code,
            content={
                "code": response.status_code,
                "message": f"创建项目失败: {response.text}",
                "data": None
            }
        )
    
    create_result = response.json()
    project_data = create_result.get("project", {})
    project_id = project_data.get("id")
    
    if not project_id:
        logger.error(f"[DEEPINSIGHT-CREATE][SID:{session_id}] 响应中缺少project_id")
        return JSONResponse(
            status_code=500,
            content={
                "code": 500,
                "message": "创建项目成功但响应格式异常",
                "data": None
            }
        )
    
    logger.info(f"[DEEPINSIGHT-CREATE][SID:{session_id}] 项目创建成功: {project_id}")
    
    # 保存会话到MongoDB
    from app.database import get_database
    from app.services.chat_session_service import get_chat_session_service
    
    db = get_database()
    if db is not None:
        session_service = get_chat_session_service(db)
        # 保存user消息
        await session_service.add_message(
            staff_code=staff_code,
            message_id=message_id,
            role="user",
            content=query,
            mode="deepinsight",
            model=model,
            metadata={
                "session_id": session_id,
                "goal": goal,
                "max_steps": max_steps
            }
        )
        
        # 保存assistant消息(初始状态)
        assistant_message_id = f"assistant_{message_id}"
        await session_service.add_message(
            staff_code=staff_code,
            message_id=assistant_message_id,
            role="assistant",
            content="",  # deepinsight不使用content字段
            mode="deepinsight",
            model=model,
            metadata={
                "session_id": session_id,
                "user_message_id": message_id,
                "project_id": project_id,
                "project_data": project_data,
                "updated_at": datetime.utcnow().isoformat()
            }
        )
        logger.info(f"[DEEPINSIGHT-CREATE][SID:{session_id}] 会话已保存")
    
    # 返回成功响应
    return JSONResponse(
        status_code=200,
        content={
            "code": 0,
            "message": "success",
            "data": {
                "project_id": project_id,
                "project": project_data
            }
        }
    )


async def query_deepinsight_project(
    client: httpx.AsyncClient,
    project_id: str,
    staff_code: str,
    message_id: str,
    model: str,
    deepinsight_base_url: str
) -> JSONResponse:
    """
    查询DeepInsight项目状态
    
    Args:
        client: HTTP客户端
        project_id: 项目ID
        staff_code: 用户标识
        message_id: 消息ID
        model: 模型名称
        deepinsight_base_url: DeepInsight服务地址
        
    Returns:
        JSONResponse
    """
    logger.info(f"[DEEPINSIGHT-QUERY] 查询项目: {project_id}")
    
    # 调用DeepInsight API查询项目
    query_url = f"{deepinsight_base_url}/api/projects/{project_id}"
    logger.info(f"[DEEPINSIGHT-QUERY] 调用API: {query_url}")
    
    response = await client.get(query_url)
    
    if response.status_code != 200:
        logger.error(f"[DEEPINSIGHT-QUERY] 查询失败: {response.status_code}")
        return JSONResponse(
            status_code=response.status_code,
            content={
                "code": response.status_code,
                "message": f"查询项目失败: {response.text}",
                "data": None
            }
        )
    
    query_result = response.json()
    logger.info(f"[DEEPINSIGHT-QUERY] 查询成功: {project_id}")
    
    # 更新MongoDB中的assistant消息(upsert)
    from app.database import get_database
    
    db = get_database()
    if db is not None:
        try:
            assistant_message_id = f"assistant_{message_id}"
            
            # 使用update操作覆盖project_data字段
            collection = db["chat_sessions"]
            update_result = collection.update_one(
                {
                    "staff_code": staff_code,
                    "messages.message_id": assistant_message_id
                },
                {
                    "$set": {
                        "messages.$.metadata.project_data": query_result,
                        "messages.$.metadata.updated_at": datetime.utcnow().isoformat()
                    }
                }
            )
            
            if update_result.modified_count > 0:
                logger.info(f"[DEEPINSIGHT-QUERY] MongoDB已更新")
            else:
                logger.warning(f"[DEEPINSIGHT-QUERY] MongoDB未找到匹配消息")
        
        except Exception as e:
            logger.error(f"[DEEPINSIGHT-QUERY] MongoDB更新失败: {e}")
    
    # 返回成功响应
    return JSONResponse(
        status_code=200,
        content={
            "code": 0,
            "message": "success",
            "data": query_result
        }
    )
