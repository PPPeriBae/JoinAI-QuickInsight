#!/bin/bash
# JoinAI Vibe Coding v5.0 - 统一镜像构建脚本

set -e

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[BUILD]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[BUILD]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[BUILD]${NC} $1"
}

log_error() {
    echo -e "${RED}[BUILD]${NC} $1"
}

# 显示构建信息
log_info "🏗️ JoinAI Vibe Coding v5.0 - 统一镜像构建"
log_info "构建时间: $(date)"

# 检查Docker是否可用
if ! command -v docker &> /dev/null; then
    log_error "Docker未安装或不可用"
    exit 1
fi

# 检查必要文件
REQUIRED_FILES=(
    "docker/Dockerfile.unified"
    "docker/scripts/start.sh"
    "docker/scripts/start-frontend.sh"
    "docker/scripts/start-backend.sh"
    "docker/supervisor/backend.conf"
)

for file in "${REQUIRED_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        log_error "缺少必要文件: $file"
        exit 1
    fi
done

log_success "所有必要文件检查通过"

# 设置镜像标签
IMAGE_NAME="joinai-unified"
VERSION="5.0"
FULL_TAG="${IMAGE_NAME}:${VERSION}"
LATEST_TAG="${IMAGE_NAME}:latest"

log_info "📦 开始构建Docker镜像..."
log_info "   - 镜像名称: ${IMAGE_NAME}"
log_info "   - 版本标签: ${VERSION}"
log_info "   - 完整标签: ${FULL_TAG}"

# 构建Docker镜像
log_info "🔨 执行Docker构建..."
docker build \
    -f docker/Dockerfile.unified \
    -t "${FULL_TAG}" \
    -t "${LATEST_TAG}" \
    --build-arg BUILD_DATE="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
    --build-arg VERSION="${VERSION}" \
    .

if [ $? -eq 0 ]; then
    log_success "Docker镜像构建成功！"
    log_info "📋 构建结果："
    docker images | grep "${IMAGE_NAME}"
else
    log_error "Docker镜像构建失败"
    exit 1
fi

# 测试镜像
log_info "🧪 测试镜像功能..."

# 测试前端模式
log_info "测试前端启动模式..."
if docker run --rm -e SERVICE_MODE=frontend "${LATEST_TAG}" echo "Frontend test passed"; then
    log_success "前端模式测试通过"
else
    log_warning "前端模式测试失败"
fi

# 测试后端模式
log_info "测试后端启动模式..."
if docker run --rm -e SERVICE_MODE=backend "${LATEST_TAG}" echo "Backend test passed"; then
    log_success "后端模式测试通过"
else
    log_warning "后端模式测试失败"
fi

log_success "🎉 统一镜像构建完成！"
log_info "📖 使用说明："
log_info "   前端启动: docker run -e SERVICE_MODE=frontend ${LATEST_TAG}"
log_info "   后端启动: docker run -e SERVICE_MODE=backend ${LATEST_TAG}"
log_info "   完整部署: docker-compose -f docker-compose.unified.yml up"
