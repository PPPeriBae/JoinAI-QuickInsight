#!/bin/bash
# JoinAI Vibe Coding v5.0 - Report前端启动脚本
# 专门为Report服务前端设计的启动脚本，确保环境变量正确加载

set -e

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

log_info() {
    echo -e "${PURPLE}[REPORT-FRONTEND]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[REPORT-FRONTEND]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[REPORT-FRONTEND]${NC} $1"
}

log_error() {
    echo -e "${RED}[REPORT-FRONTEND]${NC} $1"
}

log_info "📊 准备Report前端环境..."

# 检查Report前端代码挂载
if [ ! -f "/app/package.json" ]; then
    log_error "Report前端代码未正确挂载"
    log_info "请确保将report-front目录挂载到 /app"
    log_info "示例: docker run -v \$(pwd)/report-front:/app ..."
    exit 1
fi

log_success "Report前端代码挂载检查通过"

# 进入Report前端工作目录
cd /app

# 创建log目录结构并设置权限
log_info "📁 创建Report前端log目录结构..."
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
    log_info "📊 Report前端Log模式: 完整模式 (记录所有内容)"
else
    # 状态log模式（默认）
    export LOG_LEVEL=1
    export ENABLE_CONTENT_LOG=false
    export NEXT_PUBLIC_LOG_LEVEL=1
    export NEXT_PUBLIC_ENABLE_CONTENT_LOG=false
    log_info "📊 Report前端Log模式: 状态模式 (只记录状态信息)"
fi

export LOG_RETENTION_DAYS=${LOG_RETENTION_DAYS:-30}
log_info "   - 保留天数: ${LOG_RETENTION_DAYS}"

# 检查预安装的依赖
if [ -d "node_modules/next" ] && [ -d "node_modules/typescript" ] && [ -d "node_modules/react" ]; then
    log_success "使用预安装的前端依赖"
else
    log_error "预安装的依赖缺失，请重新构建镜像"
    exit 1
fi

log_success "Report前端依赖准备完成"

# 设置环境变量（关键的环境变量修正层）
export NODE_ENV=${NODE_ENV:-production}
export PORT=${PORT:-${REPORT_FRONTEND_PORT:-3012}}
# 确保API URL正确设置
export NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL:-http://localhost:8079/agentV2/general-agent/vibe-coding/backend}
export NEXT_PUBLIC_REPORT_BASE_PATH=${NEXT_PUBLIC_REPORT_BASE_PATH:-/agentV2/general-agent/report}
export NEXT_TELEMETRY_DISABLED=${NEXT_TELEMETRY_DISABLED:-1}

# 显示配置信息（重要的调试信息）
log_info "📊 Report前端服务配置："
log_info "   - 端口: ${PORT}"
log_info "   - API地址: ${NEXT_PUBLIC_API_URL}"
log_info "   - BasePath: ${NEXT_PUBLIC_REPORT_BASE_PATH}"
log_info "   - 环境: ${NODE_ENV}"
log_info "   - 工作目录: $(pwd)"
log_info "   - 日志: 通过API发送到后端统一管理"

# 创建健康检查端点（Pages Router格式）
log_info "📋 创建Report前端健康检查配置..."
mkdir -p /app/pages/api
cat > /app/pages/api/health.js << 'EOF'
export default function handler(req, res) {
  res.status(200).json({
    status: 'ok',
    service: 'report-frontend',
    timestamp: new Date().toISOString(),
    version: '5.0.0',
    mode: 'offline'
  });
}
EOF

# 启动Report前端服务
log_info "📊 启动Report前端服务（离线模式）..."

cd /app

# 确保PATH包含node_modules/.bin
export PATH="/app/node_modules/.bin:$PATH"

if [ "${NODE_ENV}" = "production" ]; then
    log_info "🏭 生产模式：构建并启动Report前端..."
    log_info "执行Report前端生产构建..."
    npx next build
    log_success "Report前端构建完成"
    log_success "启动Report前端生产服务器..."
    npx next start -p ${PORT}
else
    log_info "🔥 开发模式：启动Report前端开发服务器（支持热重载）..."
    log_success "Report前端热重载已启用 - 修改代码将自动更新"
    log_info "Report服务访问地址: http://localhost:${PORT}"
    npx next dev -p ${PORT}
fi

