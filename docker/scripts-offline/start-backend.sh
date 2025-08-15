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

# 显示配置信息
log_info "🚀 后端服务配置："
log_info "   - MongoDB URI: ${MONGODB_URI}"
log_info "   - 服务端口: ${PORT}"
log_info "   - 调试模式: ${DEBUG}"
log_info "   - 会话过期: ${SESSION_EXPIRE_DAYS}天"
log_info "   - Python路径: ${PYTHONPATH}"

# 创建日志目录
mkdir -p /app/logs
touch /app/logs/supervisord.log
touch /app/logs/mongodb.log
touch /app/logs/fastapi.log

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
    sudo -u mongodb mongod --dbpath /data/db --logpath /app/logs/mongodb.log --fork --bind_ip_all --port ${MONGODB_PORT:-27017}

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
    exec uvicorn app.main:app \
        --host ${HOST} \
        --port ${PORT} \
        --reload \
        --reload-dir /app/backend \
        --log-level info \
        --access-log
else
    log_info "📋 启动生产模式后端服务（Supervisor管理）..."
    log_info "   - MongoDB: localhost:27017"
    log_info "   - FastAPI: ${HOST}:${PORT}"

    # 启动supervisor管理的服务
    exec /usr/bin/supervisord -c /etc/supervisor/conf.d/backend.conf
fi
