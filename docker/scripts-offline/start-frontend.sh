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

# 确保 TARGETARCH 环境变量存在，默认 amd64
TARGETARCH=${TARGETARCH:-amd64}

# 检查 package-lock.json 并设置安装命令，带架构参数
if [ ! -f "package-lock.json" ]; then
    log_warning "package-lock.json不存在，将使用npm install"
    INSTALL_CMD="npm install --no-audit --no-fund --arch=${TARGETARCH} --platform=linux --include=optional"
else
    log_info "使用package-lock.json进行精确安装"
    INSTALL_CMD="npm ci --no-audit --no-fund --arch=${TARGETARCH} --platform=linux --include=optional"
fi

# 动态安装前端依赖
log_info "开始检查和安装前端依赖..."

# 检查关键依赖是否存在
SKIP_INSTALL=false
if [ -d "node_modules" ]; then
    log_info "检测到现有node_modules，检查完整性..."
    if [ -d "node_modules/next" ] && [ -d "node_modules/typescript" ] && [ -d "node_modules/react" ]; then
        log_info "关键依赖完整，跳过安装"
        SKIP_INSTALL=true
    else
        log_warning "node_modules不完整，重新安装..."
        rm -rf node_modules
    fi
fi

# 执行依赖安装
if [ "$SKIP_INSTALL" != "true" ]; then
    log_info "执行命令: $INSTALL_CMD"

    # 设置npm配置以提高安装成功率
    npm config set fund false
    npm config set audit false

    $INSTALL_CMD

    if [ $? -eq 0 ]; then
        log_success "前端依赖安装完成"
    else
        log_error "前端依赖安装失败，尝试清理缓存后重试..."
        npm cache clean --force
        rm -rf node_modules package-lock.json

        log_info "重新执行: npm install --no-audit --no-fund"
        npm install --no-audit --no-fund

        if [ $? -eq 0 ]; then
            log_success "前端依赖重新安装完成"
        else
            log_error "前端依赖安装失败，请检查package.json"
            log_info "当前目录内容:"
            ls -la
            exit 1
        fi
    fi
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
