#!/bin/bash
# JoinAI Vibe Coding v5.0 - 前端启动脚本（动态安装版本）
# 动态安装依赖并启动Next.js前端服务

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

log_info "📦 准备前端环境（动态安装模式）..."

# 检查代码挂载
if [ ! -f "/app/package.json" ]; then
    log_error "前端代码未正确挂载"
    log_info "请确保将项目根目录挂载到 /app"
    log_info "示例: docker run -v \$(pwd):/app ..."
    exit 1
fi

log_success "前端代码挂载检查通过"

# 进入工作目录
cd /app

# 创建log目录结构并设置权限
log_info "📁 创建log目录结构..."
mkdir -p /app/logs/status /app/logs/content
chmod -R 755 /app/logs
chown -R $(whoami):$(whoami) /app/logs 2>/dev/null || true

# 🎯 根据LOG_MODE自动设置log环境变量
LOG_MODE=${LOG_MODE:-status}

if [ "$LOG_MODE" = "full" ]; then
    # 完整log模式
    export LOG_LEVEL=2
    export ENABLE_CONTENT_LOG=true
    export NEXT_PUBLIC_LOG_LEVEL=2
    export NEXT_PUBLIC_ENABLE_CONTENT_LOG=true
    log_info "📊 Log模式: 完整模式 (记录所有内容)"
else
    # 状态log模式（默认）
    export LOG_LEVEL=1
    export ENABLE_CONTENT_LOG=false
    export NEXT_PUBLIC_LOG_LEVEL=1
    export NEXT_PUBLIC_ENABLE_CONTENT_LOG=false
    log_info "📊 Log模式: 状态模式 (只记录状态信息)"
fi

export LOG_RETENTION_DAYS=${LOG_RETENTION_DAYS:-30}
log_info "   - 保留天数: ${LOG_RETENTION_DAYS}"

# 检查package.json和package-lock.json
if [ ! -f "package-lock.json" ]; then
    log_warning "package-lock.json不存在，将使用npm install"
    INSTALL_CMD="npm install --no-audit --no-fund"
else
    log_info "使用package-lock.json进行精确安装"
    INSTALL_CMD="npm ci --no-audit --no-fund"
fi

# 动态安装前端依赖
log_info "开始检查和安装前端依赖..."

# 检查预安装的依赖
if [ -d "node_modules/next" ] && [ -d "node_modules/typescript" ] && [ -d "node_modules/react" ]; then
    log_success "使用预安装的前端依赖"
else
    log_error "预安装的依赖缺失，请重新构建镜像"
    exit 1
fi

log_success "前端依赖准备完成"

# 设置环境变量（Docker启动时已传入，这里只做备用设置）
export NODE_ENV=${NODE_ENV:-production}
export PORT=${PORT:-${FRONTEND_PORT:-3010}}
# 注意：NEXT_PUBLIC_API_URL 和 NEXT_PUBLIC_BASE_PATH 现在由Docker启动时直接传入
# 这里保留备用设置，使用完整的绝对路径
export NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL:-http://localhost:8079/agentV2/general-agent/vibe-coding/backend}
export NEXT_PUBLIC_BASE_PATH=${NEXT_PUBLIC_BASE_PATH:-/agentV2/general-agent/vibe-coding}
export NEXT_TELEMETRY_DISABLED=${NEXT_TELEMETRY_DISABLED:-1}

# 显示配置信息
log_info "🌐 前端服务配置："
log_info "   - 端口: ${PORT}"
log_info "   - API地址: ${NEXT_PUBLIC_API_URL}"
log_info "   - BasePath: ${NEXT_PUBLIC_BASE_PATH}"
log_info "   - 环境: ${NODE_ENV}"
log_info "   - 工作目录: $(pwd)"
log_info "   - 日志: 通过API发送到后端统一管理"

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
    log_info "🏭 生产模式：构建并启动..."
    # 总是执行构建，确保有最新的构建文件
    log_info "执行生产构建..."
    npx next build
    log_success "构建完成"
    log_success "启动生产服务器..."
    npx next start -p ${PORT}
else
    log_info "🔥 开发模式：启动开发服务器（支持热重载）..."
    log_success "热重载已启用 - 修改代码将自动更新"
    log_info "访问地址: http://localhost:${PORT}"
    npx next dev -p ${PORT}
fi
