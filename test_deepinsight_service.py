#!/usr/bin/env python3
# -*- coding: utf-8 -*-
"""
DeepInsight API 模拟服务
完全模拟 DeepInsight API 的行为，不调用真实 API
运行方式: python test_deepinsight_service.py
"""
import json
import uuid
import time
import os
from datetime import datetime, timedelta
from typing import Optional, Dict, Any, List
from fastapi import FastAPI, HTTPException
from fastapi.responses import JSONResponse
from pydantic import BaseModel
import uvicorn

app = FastAPI(title="DeepInsight API 模拟服务", version="1.0.0")

# 模拟数据存储
mock_projects = {}

# 加载真实数据模板
SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
RUNNING_TEMPLATE_PATH = os.path.join(SCRIPT_DIR, "mobile-frontend/docs/getprojects_id.json")
COMPLETED_TEMPLATE_PATH = os.path.join(SCRIPT_DIR, "mobile-frontend/docs/getprojects_id_completed.json")

# 全局变量存储模板数据
RUNNING_TEMPLATE = None
COMPLETED_TEMPLATE = None

def load_templates():
    """加载真实数据模板（支持带注释的JSON）"""
    global RUNNING_TEMPLATE, COMPLETED_TEMPLATE

    def strip_json_comments(content: str) -> str:
        """移除 JSON 注释，避免误删字符串内的 http:// 等内容"""
        result = []
        in_string = False
        escape = False
        i = 0

        while i < len(content):
            ch = content[i]

            if in_string:
                result.append(ch)
                if escape:
                    escape = False
                elif ch == '\\':
                    escape = True
                elif ch == '"':
                    in_string = False
                i += 1
                continue

            if ch == '"':
                in_string = True
                result.append(ch)
                i += 1
                continue

            if ch == '/' and i + 1 < len(content) and content[i + 1] == '/':
                i += 2
                while i < len(content) and content[i] not in '\n\r':
                    i += 1
                continue

            if ch == '/' and i + 1 < len(content) and content[i + 1] == '*':
                i += 2
                while i + 1 < len(content) and not (content[i] == '*' and content[i + 1] == '/'):
                    i += 1
                i += 2
                continue

            if ch == '#':
                i += 1
                while i < len(content) and content[i] not in '\n\r':
                    i += 1
                continue

            result.append(ch)
            i += 1

        return ''.join(result)

    def load_json_with_comments(file_path: str):
        """加载带注释的JSON文件"""
        with open(file_path, 'r', encoding='utf-8') as f:
            content = f.read()
        cleaned_content = strip_json_comments(content)
        return json.loads(cleaned_content)

    try:
        RUNNING_TEMPLATE = load_json_with_comments(RUNNING_TEMPLATE_PATH)
        print(f"[INIT] 成功加载运行状态模板: {RUNNING_TEMPLATE_PATH}")
    except Exception as e:
        print(f"[INIT] 警告: 无法加载运行状态模板: {e}")
        RUNNING_TEMPLATE = None

    try:
        COMPLETED_TEMPLATE = load_json_with_comments(COMPLETED_TEMPLATE_PATH)
        print(f"[INIT] 成功加载完成状态模板: {COMPLETED_TEMPLATE_PATH}")
    except Exception as e:
        print(f"[INIT] 警告: 无法加载完成状态模板: {e}")
        COMPLETED_TEMPLATE = None


class CreateProjectRequest(BaseModel):
    """创建项目请求"""
    goal: str
    max_steps: int = 250
    config: Optional[Dict[str, Any]] = None


def generate_mock_project_data(project_id: str, goal: str, max_steps: int) -> Dict[str, Any]:
    """
    生成模拟的项目数据（初始状态：running）
    使用真实的运行状态模板
    """
    if RUNNING_TEMPLATE is None:
        print("[WARN] 运行状态模板未加载，使用空数据")
        return {"project": {}, "state": {}}

    # 深拷贝模板数据
    import copy
    project_data = copy.deepcopy(RUNNING_TEMPLATE)

    now = datetime.utcnow()

    # 更新项目基本信息
    project_data["project"]["id"] = project_id
    project_data["project"]["goal"] = goal
    project_data["project"]["title"] = goal
    project_data["project"]["description"] = goal
    project_data["project"]["max_steps"] = max_steps
    project_data["project"]["created_at"] = (now - timedelta(seconds=10)).isoformat()
    project_data["project"]["updated_at"] = now.isoformat()
    project_data["project"]["last_saved"] = now.isoformat()

    # 更新状态中的总体目标
    project_data["state"]["overall_project_goal"] = goal

    print(f"[GENERATE] 使用真实模板生成项目数据: {project_id}")
    return project_data


def update_project_to_completed(project_data: Dict[str, Any]) -> Dict[str, Any]:
    """
    将项目状态更新为已完成
    使用真实的完成状态模板
    """
    if COMPLETED_TEMPLATE is None:
        print("[WARN] 完成状态模板未加载，使用简单更新")
        # 降级处理：简单更新状态
        now = datetime.utcnow()
        project_data["project"]["status"] = "completed"
        project_data["project"]["completion_status"] = "completed"
        project_data["project"]["completion_percentage"] = 100
        project_data["project"]["updated_at"] = now.isoformat()
        return project_data

    # 深拷贝完成状态模板
    import copy
    completed_data = copy.deepcopy(COMPLETED_TEMPLATE)

    now = datetime.utcnow()

    # 保留原项目的ID和goal
    project_id = project_data["project"]["id"]
    goal = project_data["project"]["goal"]
    max_steps = project_data["project"]["max_steps"]
    created_at = project_data["project"]["created_at"]

    # 更新项目基本信息
    completed_data["project"]["id"] = project_id
    completed_data["project"]["goal"] = goal
    completed_data["project"]["title"] = goal
    completed_data["project"]["description"] = goal
    completed_data["project"]["max_steps"] = max_steps
    completed_data["project"]["created_at"] = created_at
    completed_data["project"]["updated_at"] = now.isoformat()
    completed_data["project"]["last_saved"] = now.isoformat()

    # 更新状态中的总体目标
    completed_data["state"]["overall_project_goal"] = goal

    print(f"[UPDATE] 使用真实模板更新项目为完成状态: {project_id}")
    return completed_data


@app.get("/")
async def root():
    """根路径"""
    return {
        "service": "DeepInsight API 模拟服务",
        "version": "1.0.0",
        "mode": "mock",
        "endpoints": {
            "创建项目": "POST /api/projects",
            "查询项目": "GET /api/projects/{project_id}",
            "列出所有项目": "GET /api/projects",
            "健康检查": "GET /health"
        }
    }


@app.get("/health")
async def health_check():
    """健康检查"""
    return {
        "status": "ok",
        "mode": "mock",
        "timestamp": datetime.utcnow().isoformat(),
        "projects_count": len(mock_projects)
    }


@app.post("/api/projects")
async def create_project(request: CreateProjectRequest):
    """
    创建 DeepInsight 项目（模拟）

    返回格式与真实 DeepInsight API 一致
    """
    try:
        # 生成项目 ID
        project_id = str(uuid.uuid4())

        print(f"[CREATE] 创建模拟项目: {project_id}")
        print(f"[CREATE] 目标: {request.goal}")
        print(f"[CREATE] 最大步数: {request.max_steps}")

        # 生成模拟项目数据
        project_data = generate_mock_project_data(
            project_id=project_id,
            goal=request.goal,
            max_steps=request.max_steps
        )

        # 保存到内存
        mock_projects[project_id] = {
            "data": project_data,
            "created_at": datetime.utcnow().isoformat(),
            "query_count": 0  # 用于模拟状态变化
        }

        print(f"[CREATE] 项目创建成功: {project_id}")

        # 返回创建响应（模拟 DeepInsight API 的返回格式）
        return JSONResponse(
            status_code=201,
            content={
                "project": project_data["project"]
            }
        )

    except Exception as e:
        print(f"[CREATE] 创建失败: {e}")
        raise HTTPException(status_code=500, detail=f"创建项目失败: {str(e)}")


@app.get("/api/projects/{project_id}")
async def query_project(project_id: str):
    """
    查询 DeepInsight 项目状态（模拟）

    模拟状态变化:
    - 第1-2次查询: running 状态
    - 第3次及以后: completed 状态
    """
    try:
        print(f"[QUERY] 查询项目: {project_id}")

        # 检查项目是否存在
        if project_id not in mock_projects:
            print(f"[QUERY] 项目不存在: {project_id}")
            raise HTTPException(status_code=404, detail="项目不存在")

        project_info = mock_projects[project_id]
        project_data = project_info["data"]

        # 增加查询计数
        project_info["query_count"] += 1
        query_count = project_info["query_count"]

        print(f"[QUERY] 查询次数: {query_count}")

        # 计算项目运行时间
        from datetime import datetime
        created_at_str = project_info["created_at"]
        created_at = datetime.fromisoformat(created_at_str)
        now = datetime.utcnow()
        elapsed_seconds = (now - created_at).total_seconds()

        print(f"[QUERY] 项目 {project_id} 已运行: {elapsed_seconds:.1f} 秒")

        # 模拟状态变化: 根据运行时间更新
        if elapsed_seconds >= 30:  # 3分钟 - 最终失败状态
            if project_data["project"]["status"] == "running":
                print(f"[QUERY] 模拟项目完成: {project_id} (运行时间: {elapsed_seconds:.1f}秒)")
                project_data = update_project_to_completed(project_data)
                project_info["data"] = project_data
            # if project_data["project"]["status"] == "running":
            #     print(f"[QUERY] ❌ 模拟项目失败: {project_id} (运行时间: {elapsed_seconds:.1f}秒)")
            #     print(f"[QUERY] 设置 completion_status=failed, status=failed")
            #     project_data["project"]["status"] = "failed"
            #     project_data["project"]["completion_status"] = "failed"
            #     project_data["project"]["completion_percentage"] = 100
            #     project_data["project"]["error"] = "Test: Simulated project failure"
            #     project_data["project"]["updated_at"] = now.isoformat()
            #     project_info["data"] = project_data
        elif elapsed_seconds >= 20:  # 2.5分钟 - 测试不一致状态
            # 特殊测试场景：completion_status 为 failed，但 status 仍为 running
            # 用于测试前端是否正确依赖 status 字段来终止轮询
            if project_data["project"]["status"] == "running":
                print(f"[QUERY] ⚠️  模拟不一致状态: {project_id} (completion_status=failed, status=running)")
                project_data["project"]["completion_status"] = "failed"
                project_data["project"]["status"] = "running"  # 保持 running
                project_data["project"]["completion_percentage"] = 90
                project_data["project"]["error"] = "Test: Inconsistent state for frontend validation"
                project_data["project"]["updated_at"] = now.isoformat()
        elif elapsed_seconds >= 10:  # 2分钟
            if project_data["project"].get("completion_percentage", 0) < 70:
                print(f"[QUERY] 模拟项目更新: {project_id} (运行时间: {elapsed_seconds:.1f}秒, 70% 完成)")
                project_data["project"]["completion_percentage"] = 70
                project_data["project"]["updated_at"] = now.isoformat()
        elif elapsed_seconds >= 5:  # 5秒
            if project_data["project"].get("completion_percentage", 0) < 30:
                print(f"[QUERY] 模拟项目更新: {project_id} (运行时间: {elapsed_seconds:.1f}秒, 30% 完成)")
                project_data["project"]["completion_percentage"] = 30
                project_data["project"]["updated_at"] = now.isoformat()

        print(f"[QUERY] 查询成功: {project_id}, 状态: {project_data['project']['status']}")

        # 返回完整的项目数据
        return JSONResponse(
            status_code=200,
            content=project_data
        )

    except HTTPException:
        raise
    except Exception as e:
        print(f"[QUERY] 查询失败: {e}")
        raise HTTPException(status_code=500, detail=f"查询项目失败: {str(e)}")


@app.get("/api/projects")
async def list_projects():
    """
    列出所有模拟项目
    """
    projects_list = []
    for project_id, project_info in mock_projects.items():
        project_data = project_info["data"]["project"]
        projects_list.append({
            "id": project_id,
            "goal": project_data["goal"],
            "status": project_data["status"],
            "created_at": project_info["created_at"],
            "query_count": project_info["query_count"]
        })

    return JSONResponse(
        status_code=200,
        content={
            "projects": projects_list,
            "total": len(projects_list)
        }
    )


if __name__ == "__main__":
    print("=" * 60)
    print("DeepInsight API 模拟服务启动中...")
    print("=" * 60)
    print(f"服务地址: http://localhost:8888")
    print(f"API文档: http://localhost:8888/docs")
    print(f"健康检查: http://localhost:8888/health")
    print("=" * 60)
    print("\n可用接口:")
    print("  POST   /api/projects              - 创建项目")
    print("  GET    /api/projects/{id}         - 查询项目")
    print("  GET    /api/projects              - 列出所有项目")
    print("=" * 60)
    print("\n模拟行为:")
    print("  - 创建项目时返回 running 状态")
    print("  - 5秒后: 30% 完成")
    print("  - 120秒后: 70% 完成")
    print("  - 150秒后: ⚠️  不一致状态 (completion_status=failed, status=running)")
    print("  - 180秒后: ❌ 失败状态 (completion_status=failed, status=failed)")
    print("=" * 60)
    print("\n⚠️  特殊测试场景:")
    print("  1. 在150-180秒之间，返回不一致状态:")
    print("     - completion_status: 'failed'")
    print("     - status: 'running'")
    print("     前端应该继续轮询（依赖 status 字段）")
    print("")
    print("  2. 在180秒后，返回真正的失败状态:")
    print("     - completion_status: 'failed'")
    print("     - status: 'failed'")
    print("     前端应该终止轮询并显示失败状态")
    print("=" * 60)

    # 加载真实数据模板
    load_templates()
    print()

    uvicorn.run(
        app,
        host="0.0.0.0",
        port=8888,
        log_level="info"
    )
