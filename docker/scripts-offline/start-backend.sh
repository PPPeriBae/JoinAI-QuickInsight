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

# 简单检查关键包是否存在
if echo "$INSTALLED_PACKAGES" | grep -q "fastapi" && echo "$INSTALLED_PACKAGES" | grep -q "uvicorn"; then
    log_info "关键依赖已存在，检查版本一致性..."

    # 尝试安装以确保版本一致
    /app/venv/bin/pip install -r "$REQUIREMENTS_FILE" --quiet
    if [ $? -eq 0 ]; then
        log_success "后端依赖版本检查完成"
    else
        log_warning "依赖版本检查失败，重新安装..."
        /app/venv/bin/pip install -r "$REQUIREMENTS_FILE"
    fi
else
    log_info "安装后端依赖..."
    /app/venv/bin/pip install -r "$REQUIREMENTS_FILE"

    if [ $? -eq 0 ]; then
        log_success "后端依赖安装完成"
    else
        log_error "后端依赖安装失败"
        exit 1
    fi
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

log_info "📋 启动Supervisor管理的后端服务..."
log_info "   - MongoDB: localhost:27017"
log_info "   - FastAPI: ${HOST}:${PORT}"

# 启动supervisor管理的服务
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/backend.conf
