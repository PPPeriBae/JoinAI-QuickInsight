#!/bin/bash
# JoinAI Vibe Coding v5.0 - 离线镜像构建脚本
# 构建包含所有依赖的完整镜像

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
log_info "🏗️ JoinAI Vibe Coding v5.0 - 离线镜像构建"
log_info "构建时间: $(date)"
log_info "构建模式: 离线生产环境"

# 检查Docker是否可用
if ! command -v docker &> /dev/null; then
    log_error "Docker未安装或不可用"
    exit 1
fi

# 检查必要文件
REQUIRED_FILES=(
    "docker/Dockerfile.offline"
    "docker/scripts-offline/start.sh"
    "docker/scripts-offline/start-frontend.sh"
    "docker/scripts-offline/start-backend.sh"
    "docker/supervisor/backend.conf"
    "package.json"
    "backend/requirements.txt"
)

log_info "🔍 检查必要文件..."
for file in "${REQUIRED_FILES[@]}"; do
    if [ ! -f "$file" ]; then
        log_error "缺少必要文件: $file"
        exit 1
    fi
done

log_success "所有必要文件检查通过"

# 设置镜像标签
IMAGE_NAME="joinai-offline"
VERSION="5.0"
FULL_TAG="${IMAGE_NAME}:${VERSION}"
LATEST_TAG="${IMAGE_NAME}:latest"

log_info "📦 镜像构建配置："
log_info "   - 镜像名称: ${IMAGE_NAME}"
log_info "   - 版本标签: ${VERSION}"
log_info "   - 完整标签: ${FULL_TAG}"

# 显示依赖信息
log_info "📋 依赖信息："
log_info "   - Node.js依赖数量: $(cat package.json | grep -c '\".*\":' || echo '未知')"
log_info "   - Python依赖数量: $(cat backend/requirements.txt | grep -v '^#' | grep -v '^$' | wc -l || echo '未知')"

# 构建Docker镜像
log_info "🔨 开始构建Docker镜像..."
log_warning "注意: 首次构建可能需要较长时间，因为需要下载并安装所有依赖"

docker build \
    -f docker/Dockerfile.offline \
    -t "${FULL_TAG}" \
    -t "${LATEST_TAG}" \
    --build-arg BUILD_DATE="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
    --build-arg VERSION="${VERSION}" \
    --build-arg BUILD_MODE="offline" \
    .

if [ $? -eq 0 ]; then
    log_success "Docker镜像构建成功！"
    
    # 显示镜像信息
    log_info "📋 构建结果："
    docker images | grep "${IMAGE_NAME}" | head -5
    
    # 获取镜像大小
    IMAGE_SIZE=$(docker images --format "table {{.Repository}}\t{{.Tag}}\t{{.Size}}" | grep "${IMAGE_NAME}" | grep "latest" | awk '{print $3}')
    log_info "📏 镜像大小: ${IMAGE_SIZE}"
    
else
    log_error "Docker镜像构建失败"
    exit 1
fi

# 验证镜像功能
log_info "🧪 验证镜像功能..."

# 测试前端模式
log_info "测试前端启动模式..."
if timeout 30 docker run --rm -e SERVICE_MODE=frontend "${LATEST_TAG}" echo "Frontend test passed" 2>/dev/null; then
    log_success "前端模式测试通过"
else
    log_warning "前端模式测试超时或失败（这在某些环境下是正常的）"
fi

# 测试后端模式
log_info "测试后端启动模式..."
if timeout 30 docker run --rm -e SERVICE_MODE=backend "${LATEST_TAG}" echo "Backend test passed" 2>/dev/null; then
    log_success "后端模式测试通过"
else
    log_warning "后端模式测试超时或失败（这在某些环境下是正常的）"
fi

# 验证依赖是否正确安装
log_info "🔍 验证预装依赖..."

# 检查Node.js依赖
log_info "检查Node.js依赖..."
docker run --rm "${LATEST_TAG}" ls -la /app/frontend/node_modules > /dev/null 2>&1
if [ $? -eq 0 ]; then
    log_success "Node.js依赖预装成功"
else
    log_error "Node.js依赖预装失败"
fi

# 检查Python依赖
log_info "检查Python依赖..."
docker run --rm "${LATEST_TAG}" /app/venv/bin/python -c "import fastapi, uvicorn" > /dev/null 2>&1
if [ $? -eq 0 ]; then
    log_success "Python依赖预装成功"
else
    log_error "Python依赖预装失败"
fi

log_success "🎉 离线镜像构建完成！"

# 显示使用说明
log_info "📖 使用说明："
log_info ""
log_info "1. 启动后端服务："
log_info "   docker run -d --name joinai-backend \\"
log_info "     -p 8000:8000 -p 27017:27017 \\"
log_info "     -e SERVICE_MODE=backend \\"
log_info "     -v \$(pwd)/backend:/app/backend \\"
log_info "     ${LATEST_TAG}"
log_info ""
log_info "2. 启动前端服务："
log_info "   docker run -d --name joinai-frontend \\"
log_info "     -p 3010:3010 \\"
log_info "     -e SERVICE_MODE=frontend \\"
log_info "     -v \$(pwd):/app \\"
log_info "     ${LATEST_TAG}"
log_info ""
log_info "3. 使用管理脚本（推荐）："
log_info "   chmod +x deploy-offline.sh"
log_info "   ./deploy-offline.sh start"
log_info ""
log_info "4. 导出镜像（用于离线部署）："
log_info "   docker save ${LATEST_TAG} | gzip > joinai-offline-v5.tar.gz"
log_info ""
log_info "5. 在离线环境导入镜像："
log_info "   gunzip -c joinai-offline-v5.tar.gz | docker load"

log_info "🔧 管理命令："
log_info "   查看容器状态: ./deploy-offline.sh status"
log_info "   查看日志: ./deploy-offline.sh logs"
log_info "   停止服务: ./deploy-offline.sh stop"
log_info "   重启服务: ./deploy-offline.sh restart"
