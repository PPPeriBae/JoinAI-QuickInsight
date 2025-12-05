import logging
import sys

# 配置日志输出到stdout，确保Docker能捕获
logging.basicConfig(
    level=logging.INFO,
    format='%(asctime)s - %(name)s - %(levelname)s - %(message)s',
    handlers=[
        logging.StreamHandler(sys.stdout)
    ]
)

# 设置所有相关模块的日志级别
logging.getLogger("app.routers.ai").setLevel(logging.INFO)
logging.getLogger("uvicorn").setLevel(logging.INFO)

"""
FastAPI主应用
"""
import os
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
from contextlib import asynccontextmanager
from app.config import settings
from app.database import connect_to_mongo, close_mongo_connection
from app.session import init_session_manager
from app.scheduler import start_scheduler, stop_scheduler
from app.middleware import ErrorHandlingMiddleware


@asynccontextmanager
async def lifespan(app: FastAPI):
    """应用生命周期管理"""
    # 启动时执行
    await connect_to_mongo()
    # 初始化会话管理器
    from app.database import db
    init_session_manager(db.database)
    # 启动数据清理调度器
    await start_scheduler()

    # 初始化BoCha搜索服务
    from app.services.bocha_search import get_bocha_search_service
    get_bocha_search_service()  # 初始化单例实例

    # 初始化搜索总结服务
    from app.services.search_and_summarize import get_search_summarize_service
    get_search_summarize_service()  # 初始化单例实例
    
    
    yield
    # 关闭时执行
    await stop_scheduler()
    await close_mongo_connection()


# 创建FastAPI应用
app = FastAPI(
    title="JoinAI Vibe Coding API",
    description="AI辅助代码生成平台后端API",
    version="3.0.0",
    lifespan=lifespan
)

# 配置CORS (必须在其他中间件之前)
app.add_middleware(
    CORSMiddleware,
    allow_origins=settings.cors_origins,
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

# 添加其他中间件
app.add_middleware(ErrorHandlingMiddleware)


@app.get("/agentV2/general-agent/vibe-coding/backend")
async def root():
    """根路径"""
    return {
        "message": "JoinAI Vibe Coding API",
        "version": "3.0.0",
        "status": "running"
    }


@app.get("/agentV2/general-agent/vibe-coding/backend/health")
async def health_check():
    """健康检查"""
    return {
        "status": "healthy",
        "version": "3.0.0"
    }


# 导入路由
from app.routers import projects, ai, admin, stats, ppt, logs, report_router as report
from app.routers import report_router_v2 as report_v2

# 注册路由
# 修改后
app.include_router(projects.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/projects", tags=["项目"])
app.include_router(ai.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/ai", tags=["AI生成"])
app.include_router(admin.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/admin", tags=["管理员"])
app.include_router(stats.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/stats", tags=["统计"])
app.include_router(ppt.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/ppt", tags=["PPT生成"])
app.include_router(report.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/report", tags=["报告生成"])
app.include_router(report_v2.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/report", tags=["报告生成V2"])
app.include_router(logs.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/logs", tags=["日志"])

# 确保output目录存在
os.makedirs("/app/output", exist_ok=True)
# 挂载静态文件服务，用于PPT图片访问，PPT前端通过后端API路径访问，所以挂载在backend路径下
app.mount(
    "/agentV2/general-agent/vibe-coding/backend/api/files",
    StaticFiles(directory="/app/output"),
    name="ppt_files"
)

# 挂载静态资源（CSS/JS库），用于Report组件样式
# 路径：backend/static/libs/css/report-components.css, skeleton.css
# 注意：由于 Docker 只挂载 backend 目录，CSS 文件需要放在 backend/static 下
from pathlib import Path
static_libs_dir = Path(__file__).resolve().parent.parent / "static" / "libs"
if static_libs_dir.exists():
    app.mount(
        "/agentV2/general-agent/vibe-coding/backend/libs",
        StaticFiles(directory=str(static_libs_dir)),
        name="static_libs"
    )
    logging.getLogger(__name__).info(f"已挂载静态资源目录: {static_libs_dir}")
else:
    logging.getLogger(__name__).warning(f"静态资源目录不存在: {static_libs_dir}")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug
    )
