"""
项目管理路由 - 无认证版本
使用会话ID管理项目
"""
from typing import List, Optional
from fastapi import APIRouter, HTTPException, status, Depends, Header
from app.models import Project, ProjectCreate, ProjectUpdate, ProjectResponse
from app.session import get_or_create_session
from app.database import get_database
from bson import ObjectId
from datetime import datetime

router = APIRouter()


def project_to_response(project: Project) -> ProjectResponse:
    """将项目模型转换为响应模型"""
    return ProjectResponse(
        id=str(project.id),
        session_id=project.session_id,
        name=project.name,
        description=project.description,
        content=project.content,
        prompts=project.prompts,
        project_type=project.project_type,
        created_at=project.created_at,
        updated_at=project.updated_at
    )


async def get_session_id(x_session_id: Optional[str] = Header(None)) -> str:
    """获取或创建会话ID"""
    session = await get_or_create_session(x_session_id)
    return session.session_id


@router.get("/", response_model=List[ProjectResponse])
async def get_projects(session_id: str = Depends(get_session_id)):
    """获取会话的所有项目"""
    db = get_database()

    cursor = db.projects.find({"session_id": session_id})
    projects = []

    async for project_data in cursor:
        project = Project(**project_data)
        projects.append(project_to_response(project))

    return projects


@router.post("/", response_model=ProjectResponse)
async def create_project(
    project_data: ProjectCreate,
    session_id: str = Depends(get_session_id)
):
    """创建新项目"""
    db = get_database()

    # 创建项目数据
    project_dict = {
        "session_id": session_id,
        "name": project_data.name,
        "description": project_data.description,
        "content": "",
        "prompts": [],
        "project_type": project_data.project_type,
        "_createdAt": datetime.utcnow(),
        "_updatedAt": datetime.utcnow()
    }

    result = await db.projects.insert_one(project_dict)

    # 获取创建的项目
    created_project_data = await db.projects.find_one({"_id": result.inserted_id})
    project = Project(**created_project_data)

    return project_to_response(project)


@router.get("/{project_id}", response_model=ProjectResponse)
async def get_project(
    project_id: str,
    session_id: str = Depends(get_session_id)
):
    """获取特定项目"""
    db = get_database()

    try:
        project_data = await db.projects.find_one({
            "_id": ObjectId(project_id),
            "session_id": session_id
        })
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="无效的项目ID"
        )
    
    if not project_data:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    
    project = Project(**project_data)
    return project_to_response(project)


@router.put("/{project_id}", response_model=ProjectResponse)
async def update_project(
    project_id: str,
    project_update: ProjectUpdate,
    session_id: str = Depends(get_session_id)
):
    """更新项目"""
    db = get_database()

    try:
        # 检查项目是否存在且属于当前会话
        existing_project = await db.projects.find_one({
            "_id": ObjectId(project_id),
            "session_id": session_id
        })
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="无效的项目ID"
        )
    
    if not existing_project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )
    
    # 构建更新数据
    update_data = {"_updatedAt": datetime.utcnow()}
    
    if project_update.name is not None:
        update_data["name"] = project_update.name
    if project_update.description is not None:
        update_data["description"] = project_update.description
    if project_update.content is not None:
        update_data["content"] = project_update.content
    if project_update.prompts is not None:
        update_data["prompts"] = project_update.prompts
    
    # 更新项目
    await db.projects.update_one(
        {"_id": ObjectId(project_id)},
        {"$set": update_data}
    )
    
    # 获取更新后的项目
    updated_project_data = await db.projects.find_one({"_id": ObjectId(project_id)})
    project = Project(**updated_project_data)
    
    return project_to_response(project)


@router.delete("/{project_id}")
async def delete_project(
    project_id: str,
    session_id: str = Depends(get_session_id)
):
    """删除项目"""
    db = get_database()

    try:
        # 检查项目是否存在且属于当前会话
        existing_project = await db.projects.find_one({
            "_id": ObjectId(project_id),
            "session_id": session_id
        })
    except Exception:
        raise HTTPException(
            status_code=status.HTTP_400_BAD_REQUEST,
            detail="无效的项目ID"
        )

    if not existing_project:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="项目不存在"
        )

    # 删除项目
    await db.projects.delete_one({"_id": ObjectId(project_id)})

    return {"message": "项目删除成功"}
