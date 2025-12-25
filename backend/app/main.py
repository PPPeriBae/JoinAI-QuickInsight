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

    # 初始化黑名单管理器
    from app.services.blacklist_manager import BlacklistManager
    from app.services.anti_hotlink_detector import AntiHotlinkDetector
    from app.routers import blacklist_router
    from app.routers import report_router_v2

    # 创建黑名单管理器实例
    manager = BlacklistManager(db.database)
    await manager.load_blacklist()

    # 创建防盗链检测器实例
    detector = AntiHotlinkDetector(db.database)

    # 注入到 blacklist_router
    blacklist_router.blacklist_manager = manager
    blacklist_router.anti_hotlink_detector = detector

    # 注入到 report_router_v2
    report_router_v2.blacklist_manager = manager
    report_router_v2.anti_hotlink_detector = detector

    logging.info("[STARTUP] 黑名单管理器初始化完成")
    logging.info("[STARTUP] 防盗链检测器初始化完成")

    # 初始化聊天会话服务索引
    from app.services.chat_session_service import get_chat_session_service
    chat_service = get_chat_session_service(db.database)
    await chat_service.ensure_indexes()
    logging.info("[STARTUP] 聊天会话服务初始化完成")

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
from app.routers import projects, ai, admin, stats, ppt, logs, blacklist_router, sso_router
from app.routers.report_router_v2 import router as report_v2_router
from app.routers.chat_router import router as chat_router

# 注册路由
app.include_router(projects.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/projects", tags=["项目"])
app.include_router(ai.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/ai", tags=["AI生成"])
app.include_router(admin.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/admin", tags=["管理员"])
app.include_router(stats.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/stats", tags=["统计"])
app.include_router(ppt.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/ppt", tags=["PPT生成"])
app.include_router(report_v2_router, prefix="/agentV2/general-agent/vibe-coding/backend/api/report", tags=["报告生成"])
app.include_router(chat_router, prefix="/agentV2/general-agent", tags=["统一聊天"])
app.include_router(logs.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/logs", tags=["日志"])
app.include_router(blacklist_router.router, prefix="/agentV2/general-agent/vibe-coding/backend/api", tags=["黑名单管理"])
app.include_router(sso_router.router, prefix="/agentV2/general-agent/login", tags=["单点登录"])

# 确保output目录存在
os.makedirs("/app/output", exist_ok=True)
# 挂载静态文件服务，用于PPT图片访问，PPT前端通过后端API路径访问，所以挂载在backend路径下
app.mount(
    "/agentV2/general-agent/vibe-coding/backend/api/files",
    StaticFiles(directory="/app/output"),
    name="ppt_files"
)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(
        "app.main:app",
        host=settings.host,
        port=settings.port,
        reload=settings.debug
    )
