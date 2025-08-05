#!/bin/bash
# JoinAI Vibe Coding v5.0 - 后端启动脚本
# 启动FastAPI后端服务和MongoDB数据库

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

log_info "🐍 准备后端环境..."

# 检查后端代码挂载
if [ ! -f "/app/backend/requirements.txt" ]; then
    log_error "后端代码未正确挂载"
    log_info "请确保将backend目录挂载到 /app/backend"
    log_info "示例: docker run -v \$(pwd)/backend:/app/backend ..."
    exit 1
fi

log_success "后端代码挂载检查通过"

# 创建Python虚拟环境
if [ ! -d "/app/venv" ]; then
    log_info "🐍 创建Python虚拟环境..."
    python3.11 -m venv /app/venv
    log_success "Python虚拟环境创建完成"
else
    log_info "Python虚拟环境已存在"
fi

# 激活虚拟环境
log_info "激活Python虚拟环境..."
source /app/venv/bin/activate

# 安装Python依赖
log_info "📥 安装Python依赖..."
pip install --upgrade pip
pip install -r /app/backend/requirements.txt
log_success "Python依赖安装完成"

# 配置MongoDB
log_info "🗄️ 配置MongoDB..."
mkdir -p /data/db
chown -R mongodb:mongodb /data/db

# 设置环境变量
export MONGODB_URI=${MONGODB_URI:-mongodb://localhost:27017/joinai-vibe-coding}
export SESSION_EXPIRE_DAYS=${SESSION_EXPIRE_DAYS:-7}
export HOST=${HOST:-0.0.0.0}
export PORT=${PORT:-8000}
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

log_info "📋 启动Supervisor管理的后端服务..."
log_info "   - MongoDB: localhost:27017"
log_info "   - FastAPI: ${HOST}:${PORT}"

# 启动supervisor管理的服务
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/backend.conf
