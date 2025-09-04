#!/bin/bash
# JoinAI Vibe Coding v5.0 - 后端启动脚本（离线版本）
# 使用预装依赖启动FastAPI后端服务和MongoDB数据库

set -e

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[BACKEND]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[BACKEND]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[BACKEND]${NC} $1"
}

log_error() {
    echo -e "${RED}[BACKEND]${NC} $1"
}

log_info "🐍 准备后端环境（动态安装模式）..."

# 检查后端代码挂载
if [ ! -f "/app/backend/requirements.txt" ]; then
    log_error "后端代码未正确挂载"
    log_info "请确保将backend目录挂载到 /app/backend"
    log_info "示例: docker run -v \$(pwd)/backend:/app/backend ..."
    exit 1
fi

log_success "后端代码挂载检查通过"

# 检查Python虚拟环境
if [ ! -d "/app/venv" ]; then
    log_error "Python虚拟环境未找到，正在创建..."
    python3.11 -m venv /app/venv
    if [ $? -eq 0 ]; then
        log_success "Python虚拟环境创建完成"
    else
        log_error "Python虚拟环境创建失败"
        exit 1
    fi
fi

log_success "Python环境检查通过"

# 动态安装后端依赖
log_info "开始检查和安装后端依赖..."
source /app/venv/bin/activate

# 检查是否需要安装依赖
REQUIREMENTS_FILE="/app/backend/requirements.txt"
INSTALLED_PACKAGES=$(/app/venv/bin/pip list --format=freeze)

# 检查预安装的Python依赖
if /app/venv/bin/python -c "import fastapi, uvicorn, motor, pymongo" 2>/dev/null; then
    log_success "使用预安装的Python依赖"
else
    log_error "预安装的Python依赖缺失，请重新构建镜像"
    exit 1
fi

# 激活虚拟环境
log_info "激活Python虚拟环境..."
source /app/venv/bin/activate

# 验证关键依赖
log_info "验证Python依赖..."
python -c "import fastapi, uvicorn, motor, pymongo" 2>/dev/null
if [ $? -eq 0 ]; then
    log_success "Python依赖验证通过"
else
    log_error "Python依赖验证失败"
    exit 1
fi

# 配置MongoDB
log_info "🗄️ 配置MongoDB..."
mkdir -p /data/db /app/logs
chown -R mongodb:mongodb /data/db /app/logs
chmod 755 /data/db

# 设置环境变量
export MONGODB_URI=${MONGODB_URI:-mongodb://localhost:${MONGODB_PORT:-27017}/joinai-vibe-coding}
export SESSION_EXPIRE_DAYS=${SESSION_EXPIRE_DAYS:-7}
export HOST=${HOST:-${BACKEND_HOST:-0.0.0.0}}
export PORT=${PORT:-${BACKEND_PORT:-8079}}
export DEBUG=${DEBUG:-true}
export PYTHONPATH="/app/backend"
export CURRENT_DATE=${CURRENT_DATE}

# 显示配置信息
log_info "🚀 后端服务配置："
log_info "   - MongoDB URI: ${MONGODB_URI}"
log_info "   - 服务端口: ${PORT}"
log_info "   - 调试模式: ${DEBUG}"
log_info "   - 会话过期: ${SESSION_EXPIRE_DAYS}天"
log_info "   - Python路径: ${PYTHONPATH}"

# 确保日志目录结构和权限正确（目录已在Dockerfile中创建）
log_info "📁 设置日志目录权限..."

# 确保目录存在（防御性编程）
mkdir -p /app/logs/backend/status /app/logs/backend/content
mkdir -p /app/logs/ui-frontend/status /app/logs/ui-frontend/content
mkdir -p /app/logs/ppt-frontend/status /app/logs/ppt-frontend/content
mkdir -p /app/logs/mongodb

# 设置目录权限
chmod -R 755 /app/logs
chown -R $(whoami):$(whoami) /app/logs 2>/dev/null || true
chown -R mongodb:mongodb /app/logs/mongodb 2>/dev/null || true

# 创建当前日期的基础日志文件
CURRENT_DATE=$(date +%Y-%m-%d)

# 后端服务日志文件
touch /app/logs/backend/fastapi-${CURRENT_DATE}.log
touch /app/logs/backend/supervisord-${CURRENT_DATE}.log

# MongoDB日志文件
touch /app/logs/mongodb/mongodb-${CURRENT_DATE}.log

log_success "统一日志目录结构创建完成"

# 清理旧的MongoDB日志文件（只保留带时间戳的版本）
log_info "🧹 清理旧的MongoDB日志文件..."
if [ -f "/app/logs/mongodb.log" ]; then
    rm -f /app/logs/mongodb.log
    log_info "已删除旧的mongodb.log文件"
fi

# 清理根目录下的旧日志文件
if [ -f "/app/logs/fastapi.log" ]; then
    rm -f /app/logs/fastapi.log
    log_info "已删除旧的fastapi.log文件"
fi

if [ -f "/app/logs/supervisord.log" ]; then
    rm -f /app/logs/supervisord.log
    log_info "已删除旧的supervisord.log文件"
fi

# 🎯 根据LOG_MODE自动设置log环境变量
LOG_MODE=${LOG_MODE:-status}

if [ "$LOG_MODE" = "full" ]; then
    # 完整log模式
    export LOG_LEVEL=2
    export ENABLE_CONTENT_LOG=true
    log_info "📊 后端Log模式: 完整模式 (记录所有内容)"
else
    # 状态log模式（默认）
    export LOG_LEVEL=1
    export ENABLE_CONTENT_LOG=false
    log_info "📊 后端Log模式: 状态模式 (只记录状态信息)"
fi

export LOG_RETENTION_DAYS=${LOG_RETENTION_DAYS:-30}
log_info "   - 保留天数: ${LOG_RETENTION_DAYS}"

# 创建日志文件重命名脚本
log_info "📝 创建日志文件管理脚本..."
cat > /usr/local/bin/joinai/log-rename.sh << 'EOF'
#!/bin/bash
# 日志文件重命名脚本 - 将普通日志文件重命名为带时间戳的版本

CURRENT_DATE=$(date +%Y-%m-%d)
LOG_DIR="/app/logs"

# 重命名MongoDB日志文件
if [ -f "${LOG_DIR}/mongodb/mongodb.log" ] && [ -s "${LOG_DIR}/mongodb/mongodb.log" ]; then
    mv "${LOG_DIR}/mongodb/mongodb.log" "${LOG_DIR}/mongodb/mongodb-${CURRENT_DATE}.log"
    echo "$(date): Renamed mongodb.log to mongodb-${CURRENT_DATE}.log"
fi

# 重命名FastAPI日志文件
if [ -f "${LOG_DIR}/backend/fastapi.log" ] && [ -s "${LOG_DIR}/backend/fastapi.log" ]; then
    mv "${LOG_DIR}/backend/fastapi.log" "${LOG_DIR}/backend/fastapi-${CURRENT_DATE}.log"
    echo "$(date): Renamed fastapi.log to fastapi-${CURRENT_DATE}.log"
fi

# 重命名Supervisor日志文件
if [ -f "${LOG_DIR}/backend/supervisord.log" ] && [ -s "${LOG_DIR}/backend/supervisord.log" ]; then
    mv "${LOG_DIR}/backend/supervisord.log" "${LOG_DIR}/backend/supervisord-${CURRENT_DATE}.log"
    echo "$(date): Renamed supervisord.log to supervisord-${CURRENT_DATE}.log"
fi
EOF

chmod +x /usr/local/bin/joinai/log-rename.sh

# 设置定时任务：每天凌晨1点重命名日志文件，2点清理旧日志
log_info "⏰ 设置log管理定时任务..."

# 检查crontab是否可用
if command -v crontab >/dev/null 2>&1; then
    # 启动cron服务
    service cron start 2>/dev/null || true

    # 设置定时任务
    echo "0 1 * * * /usr/local/bin/joinai/log-rename.sh" | crontab - 2>/dev/null || log_warning "无法设置日志重命名定时任务"
    echo "0 2 * * * /usr/local/bin/joinai/log-cleanup.sh" | crontab - 2>/dev/null || log_warning "无法设置日志清理定时任务"

    log_success "定时任务设置完成"
else
    log_warning "crontab命令不可用，跳过定时任务设置"
    log_info "日志管理将依赖手动执行或容器重启时的清理"
fi

# 创建健康检查端点
log_info "📋 创建后端健康检查..."
mkdir -p /app/backend/app/api
cat > /app/backend/app/api/health.py << 'EOF'
from fastapi import APIRouter

router = APIRouter()

@router.get("/health")
async def health_check():
    return {
        "status": "ok",
        "service": "backend",
        "version": "5.0.0",
        "mode": "offline"
    }
EOF

# 根据环境模式选择启动方式
if [ "${NODE_ENV}" = "development" ] || [ "${DEBUG}" = "true" ]; then
    log_info "🔥 启动开发模式后端服务（支持热重载）..."
    log_info "   - MongoDB: localhost:27017"
    log_info "   - FastAPI: ${HOST}:${PORT} (热重载模式)"

    # 启动MongoDB（后台运行）
    log_info "启动MongoDB数据库..."
    sudo -u mongodb mongod --dbpath /data/db --logpath /app/logs/mongodb/mongodb-${CURRENT_DATE}.log --fork --bind_ip_all --port ${MONGODB_PORT:-27017}

    # 等待MongoDB启动
    sleep 5

    # 检查MongoDB是否启动成功
    if pgrep mongod > /dev/null; then
        log_success "MongoDB启动成功"
    else
        log_error "MongoDB启动失败"
        exit 1
    fi

    # 进入后端目录
    cd /app/backend

    # 启动FastAPI开发服务器（支持热重载）
    log_info "启动FastAPI开发服务器..."

    # 创建日志文件
    touch /app/logs/backend/fastapi-${CURRENT_DATE}.log

    # 启动uvicorn并重定向日志
    uvicorn app.main:app \
        --host ${HOST} \
        --port ${PORT} \
        --reload \
        --reload-dir /app/backend \
        --log-level info \
        --access-log 2>&1 | tee -a /app/logs/backend/fastapi-${CURRENT_DATE}.log &

    # 获取uvicorn进程ID
    UVICORN_PID=$!

    # 等待uvicorn进程
    wait $UVICORN_PID
else
    log_info "📋 启动生产模式后端服务（Supervisor管理）..."
    log_info "   - MongoDB: localhost:27017"
    log_info "   - FastAPI: ${HOST}:${PORT}"

    # 启动supervisor管理的服务，并在后台运行日志重命名任务
    /usr/bin/supervisord -c /etc/supervisor/conf.d/backend.conf &
    SUPERVISOR_PID=$!

    # 等待服务启动后执行日志重命名
    (
        sleep 30  # 等待服务完全启动
        /usr/local/bin/joinai/log-rename.sh
        echo "$(date): Initial log rename completed"
    ) &

    # 等待supervisor进程
    wait $SUPERVISOR_PID
fi
