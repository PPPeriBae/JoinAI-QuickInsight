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
        deepinsight_base_url: DeepInsight服务地址

    Returns:
        JSONResponse
    """
    logger.info(f"[DEEPINSIGHT-CREATE][MID:{message_id}] 创建项目")
    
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
    # create_url = f"{deepinsight_base_url}/api/projects/configured"
    create_url = f"{deepinsight_base_url}/api/projects"
    create_payload = {
        "goal": goal,
        "max_steps": max_steps,
        #"config": config
    }
    
    logger.info(f"[DEEPINSIGHT-CREATE][MID:{message_id}] 调用API: {create_url}")
    response = await client.post(create_url, json=create_payload)
    
    if response.status_code != 201:
        logger.error(f"[DEEPINSIGHT-CREATE][MID:{message_id}] 创建失败: {response.status_code}")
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
        logger.error(f"[DEEPINSIGHT-CREATE][MID:{message_id}] 响应中缺少project_id")
        return JSONResponse(
            status_code=500,
            content={
                "code": 500,
                "message": "创建项目成功但响应格式异常",
                "data": None
            }
        )
    
    logger.info(f"[DEEPINSIGHT-CREATE][MID:{message_id}] 项目创建成功: {project_id}")

    # 保存assistant消息到MongoDB（用户消息已在chat_router中保存）
    from app.database import get_database
    from app.services.chat_session_service import get_chat_session_service
    from app.services.chat_task_service import get_chat_task_service

    db = get_database()
    if db is not None:
        session_service = get_chat_session_service(db)
        task_service = get_chat_task_service(db)

        # 只保存assistant消息(初始状态)，用户消息已在chat_router.py中保存
        assistant_message_id = f"assistant_{message_id}"
        # 创建/更新任务记录（deepinsight 使用 project_id 作为 task_id）
        await task_service.create_task(
            task_id=project_id,
            staff_code=staff_code,
            mode="deepinsight",
            user_message_id=message_id,
            assistant_message_id=assistant_message_id,
            model=model,
            user_query=query,
            project_id=project_id,
            status="running",
        )
        await session_service.add_message(
            staff_code=staff_code,
            message_id=assistant_message_id,
            role="assistant",
            content="",  # deepinsight不使用content字段
            mode="deepinsight",
            model=model,
            task_id=project_id,
            status="running",
            metadata={
                "user_message_id": message_id,
                "project_id": project_id,
                "project_data": project_data,
                "updated_at": datetime.utcnow().isoformat()
            }
        )
        logger.info(f"[DEEPINSIGHT-CREATE][MID:{message_id}] assistant消息已保存")
    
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
    deepinsight_base_url: str
) -> JSONResponse:
    """
    查询DeepInsight项目状态
    
    调用 DeepInsight API: GET /api/projects/{project_id}
    同时更新 MongoDB 中的会话历史记录
    
    注意：DeepInsight API 本身只需要 project_id。
    MongoDB 更新使用 project_id 查找对应的 assistant 消息记录。

    Args:
        client: HTTP客户端
        project_id: 项目ID（DeepInsight API 路径参数，同时用于MongoDB查找）
        staff_code: 用户标识（用于MongoDB更新时的查询条件）
        deepinsight_base_url: DeepInsight服务地址

    Returns:
        JSONResponse: 包含项目状态信息的响应
    """
    logger.info(f"[DEEPINSIGHT-QUERY] 查询项目: {project_id}")

    # 先检查本地任务状态，避免重复查询外部接口
    from app.database import get_database
    from app.services.chat_task_service import get_chat_task_service

    db = get_database()
    if db is not None:
        task_service = get_chat_task_service(db)
        task = await task_service.get_task_by_id(project_id)
        if task:
            if task.get("stop_requested"):
                await task_service.update_task(project_id, {
                    "status": "stopped",
                    "stop_reason": "user",
                })
                await _update_message_status(db, staff_code, project_id, "stopped", "user")
                return JSONResponse(
                    status_code=200,
                    content={
                        "code": 0,
                        "message": "stopped",
                        "data": {"project": {"id": project_id, "status": "stopped"}}
                    }
                )

            if task.get("status") in ["completed", "failed", "stopped"]:
                project_data = await _fetch_project_data_from_db(db, staff_code, project_id)
                return JSONResponse(
                    status_code=200,
                    content={
                        "code": 0,
                        "message": "success",
                        "data": project_data or {"project": {"id": project_id, "status": task.get("status")}}
                    }
                )
    
    # 调用DeepInsight API查询项目（只需要project_id）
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
    
    # 检查项目状态
    project = query_result.get("project", {})
    status = project.get("status", "")

    # 更新 task 状态（deepinsight 使用 project.status 驱动）
    db = get_database()
    if db is not None:
        task_service = get_chat_task_service(db)
        mapped_status = status if status in ["running", "completed", "failed"] else "running"
        stop_reason = "error" if mapped_status == "failed" else "unknown"
        await task_service.update_task(project_id, {
            "status": mapped_status,
            "stop_reason": stop_reason,
        })

    if status == "failed":
        logger.error(f"[DEEPINSIGHT-QUERY] 项目执行失败: {project_id}")
        if db is not None:
            try:
                task_service = get_chat_task_service(db)
                await task_service.update_task(project_id, {
                    "status": "failed",
                    "stop_reason": "error",
                })
                await _update_message_status(db, staff_code, project_id, "failed", "error")
                await _update_message_content(db, staff_code, project_id, "服务器繁忙，请稍后再试")
            except Exception as e:
                logger.warning(f"[DEEPINSIGHT-QUERY] 失败状态写入异常: {e}")
        return JSONResponse(
            status_code=200,
            content={
                "code": 0,
                "message": "服务器繁忙，请稍后尝试",
                "data": query_result
            }
        )
    elif status in ["running", "completed"]:
        # 异步更新MongoDB（不阻塞响应）
        import asyncio
        asyncio.create_task(_update_mongodb_async(staff_code, project_id, query_result))

        # 先返回响应给前端，不等待MongoDB更新完成
        return JSONResponse(
            status_code=200,
            content={
                "code": 0,
                "message": "success",
                "data": query_result
            }
        )
    else:
        # 对于其他未知状态，也返回成功，但可以记录警告
        logger.warning(f"[DEEPINSIGHT-QUERY] 未知项目状态: {status} for project: {project_id}")
        # 异步更新MongoDB（不阻塞响应）
        import asyncio
        asyncio.create_task(_update_mongodb_async(staff_code, project_id, query_result))

        # 先返回响应给前端，不等待MongoDB更新完成
        return JSONResponse(
            status_code=200,
            content={
                "code": 0,
                "message": "success",
                "data": query_result
            }
        )


async def _update_mongodb_async(staff_code: str, project_id: str, query_result: dict):
    """
    异步更新MongoDB中的assistant消息
    
    Args:
        staff_code: 用户标识
        project_id: 项目ID
        query_result: DeepInsight返回的项目数据
    """
    from app.database import get_database
    
    db = get_database()
    if db is not None:
        try:
            project_status = (query_result.get("project") or {}).get("status", "")
            terminal_status = project_status if project_status in ["completed", "failed"] else None
            stop_reason = "error" if terminal_status == "failed" else "unknown"
            # 使用 arrayFilters 确保同一条 message 同时满足条件
            collection = db["chat_sessions"]
            update_result = await collection.update_one(
                {"staff_code": staff_code},
                {
                    "$set": {
                        "messages.$[target].metadata.project_data": query_result,
                        "messages.$[target].metadata.updated_at": datetime.utcnow().isoformat(),
                        **({
                            "messages.$[target].status": terminal_status,
                            "messages.$[target].stop_reason": stop_reason,
                        } if terminal_status else {})
                    }
                },
                array_filters=[
                    {
                        "target.metadata.project_id": project_id,
                        "target.role": "assistant",
                        "target.mode": "deepinsight"
                    }
                ]
            )

            if update_result.modified_count > 0:
                logger.info(f"[DEEPINSIGHT-QUERY] MongoDB已更新: project_id={project_id}")
            else:
                logger.warning(f"[DEEPINSIGHT-QUERY] MongoDB未找到匹配消息: project_id={project_id}")

        except Exception as e:
            logger.error(f"[DEEPINSIGHT-QUERY] MongoDB更新失败: {e}")


async def _fetch_project_data_from_db(db, staff_code: str, project_id: str) -> Optional[dict]:
    try:
        collection = db["chat_sessions"]
        session = await collection.find_one(
            {"staff_code": staff_code},
            {"messages": {"$elemMatch": {"metadata.project_id": project_id, "role": "assistant", "mode": "deepinsight"}}}
        )
        if not session or "messages" not in session or not session["messages"]:
            return None
        return session["messages"][0].get("metadata", {}).get("project_data")
    except Exception as e:
        logger.error(f"[DEEPINSIGHT-QUERY] 获取项目数据失败: {e}")
        return None


async def _update_message_status(db, staff_code: str, project_id: str, status: str, stop_reason: str):
    try:
        collection = db["chat_sessions"]
        await collection.update_one(
            {"staff_code": staff_code},
            {
                "$set": {
                    "messages.$[target].status": status,
                    "messages.$[target].stop_reason": stop_reason,
                    "messages.$[target].metadata.updated_at": datetime.utcnow().isoformat()
                }
            },
            array_filters=[
                {
                    "target.metadata.project_id": project_id,
                    "target.role": "assistant",
                    "target.mode": "deepinsight"
                }
            ]
        )
    except Exception as e:
        logger.error(f"[DEEPINSIGHT-QUERY] 更新消息状态失败: {e}")


async def _update_message_content(db, staff_code: str, project_id: str, content: str):
    try:
        collection = db["chat_sessions"]
        await collection.update_one(
            {"staff_code": staff_code},
            {
                "$set": {
                    "messages.$[target].content": content,
                    "messages.$[target].metadata.updated_at": datetime.utcnow().isoformat()
                }
            },
            array_filters=[
                {
                    "target.metadata.project_id": project_id,
                    "target.role": "assistant",
                    "target.mode": "deepinsight"
                }
            ]
        )
    except Exception as e:
        logger.error(f"[DEEPINSIGHT-QUERY] 更新消息内容失败: {e}")
