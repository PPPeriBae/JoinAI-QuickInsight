#!/bin/bash
# JoinAI Vibe Coding v5.0 - 前端启动脚本（离线版本）
# 使用预装依赖启动Next.js前端服务

set -e

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[FRONTEND]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[FRONTEND]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[FRONTEND]${NC} $1"
}

log_error() {
    echo -e "${RED}[FRONTEND]${NC} $1"
}

log_info "📦 准备前端环境（离线模式）..."

# 检查代码挂载
if [ ! -f "/app/package.json" ]; then
    log_error "前端代码未正确挂载"
    log_info "请确保将项目根目录挂载到 /app"
    log_info "示例: docker run -v \$(pwd):/app ..."
    exit 1
fi

log_success "前端代码挂载检查通过"

# 检查预装依赖是否存在（在镜像的备份位置）
PREINSTALLED_MODULES="/usr/local/share/joinai/node_modules"
if [ ! -d "/app/node_modules" ]; then
    if [ -d "${PREINSTALLED_MODULES}" ]; then
        log_info "从预装位置复制node_modules..."
        cp -r "${PREINSTALLED_MODULES}" /app/node_modules
        log_success "node_modules复制完成"
    else
        log_error "预装的前端依赖未找到"
        log_info "检查预装位置: ${PREINSTALLED_MODULES}"
        log_info "当前/app目录内容:"
        ls -la /app/ || true
        exit 1
    fi
else
    log_info "node_modules已存在，跳过复制"
fi

log_success "前端依赖准备完成"

# 设置环境变量
export NODE_ENV=${NODE_ENV:-production}
export PORT=${PORT:-3010}
export NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL:-http://localhost:8000}
export NEXT_PUBLIC_API_BASE_URL=${NEXT_PUBLIC_API_BASE_URL:-http://localhost:8000}
export NEXT_TELEMETRY_DISABLED=1

# 显示配置信息
log_info "🌐 前端服务配置："
log_info "   - 端口: ${PORT}"
log_info "   - API地址: ${NEXT_PUBLIC_API_URL}"
log_info "   - 环境: ${NODE_ENV}"
log_info "   - 工作目录: $(pwd)"

# 创建健康检查端点
log_info "📋 创建健康检查配置..."
mkdir -p /app/pages/api
cat > /app/pages/api/health.js << 'EOF'
export default function handler(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'frontend',
    timestamp: new Date().toISOString(),
    version: '5.0.0',
    mode: 'offline'
  });
}
EOF

# 启动前端服务
log_info "🚀 启动Next.js前端服务（离线模式）..."

cd /app

# 确保PATH包含node_modules/.bin
export PATH="/app/node_modules/.bin:$PATH"

if [ "${NODE_ENV}" = "production" ]; then
    log_info "生产模式：构建并启动..."
    # 总是执行构建，确保有最新的构建文件
    log_info "执行生产构建..."
    npx next build
    log_success "构建完成"
    log_success "启动生产服务器..."
    npx next start -p ${PORT}
else
    log_info "开发模式：启动开发服务器（支持热重载）..."
    npx next dev -p ${PORT}
fi
