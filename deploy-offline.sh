#!/bin/bash
# JoinAI Vibe Coding v5.0 - 离线部署管理脚本
# 纯bash脚本管理，不依赖docker-compose

set -e

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[DEPLOY]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[DEPLOY]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[DEPLOY]${NC} $1"
}

log_error() {
    echo -e "${RED}[DEPLOY]${NC} $1"
}

# 配置变量
IMAGE_NAME="joinai-offline"
IMAGE_TAG="latest"
FRONTEND_CONTAINER="joinai-v5-frontend-offline"
BACKEND_CONTAINER="joinai-v5-backend-offline"
NETWORK_NAME="joinai-v5-network-offline"

# 显示帮助信息
show_help() {
    echo "JoinAI Vibe Coding v5.0 - 离线部署管理脚本"
    echo ""
    echo "用法: $0 [命令]"
    echo ""
    echo "命令:"
    echo "  start     - 启动前后端服务"
    echo "  stop      - 停止所有服务"
    echo "  restart   - 重启所有服务"
    echo "  status    - 查看服务状态"
    echo "  logs      - 查看服务日志"
    echo "  clean     - 清理所有容器和网络"
    echo "  build     - 构建多架构离线镜像（本地加载）"
    echo "  help      - 显示此帮助信息"
    echo ""
    echo "示例:"
    echo "  $0 start    # 启动服务"
    echo "  $0 logs     # 查看日志"
    echo "  $0 stop     # 停止服务"
}

# 检查Docker是否可用
check_docker() {
    if ! command -v docker &> /dev/null; then
        log_error "Docker未安装或不可用"
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        log_error "Docker服务未运行"
        exit 1
    fi
}

# 检查镜像是否存在
check_image() {
    if ! docker images | grep -q "${IMAGE_NAME}"; then
        log_error "未找到${IMAGE_NAME}镜像"
        log_info "请先运行: $0 build"
        exit 1
    fi
}

# 创建网络
create_network() {
    if ! docker network ls | grep -q "${NETWORK_NAME}"; then
        log_info "创建Docker网络: ${NETWORK_NAME}"
        docker network create ${NETWORK_NAME}
        log_success "网络创建完成"
    else
        log_info "网络已存在: ${NETWORK_NAME}"
    fi
}

# 启动后端服务
start_backend() {
    log_info "🚀 启动后端服务..."
    
    # 停止现有容器（如果存在）
    docker stop ${BACKEND_CONTAINER} 2>/dev/null || true
    docker rm ${BACKEND_CONTAINER} 2>/dev/null || true
    
    # 启动后端容器
    docker run -d \
        --name ${BACKEND_CONTAINER} \
        --network ${NETWORK_NAME} \
        -p 8000:8000 \
        -p 27017:27017 \
        -e SERVICE_MODE=backend \
        -e MONGODB_URI=mongodb://localhost:27017/joinai-vibe-coding \
        -e HOST=0.0.0.0 \
        -e PORT=8000 \
        -e DEBUG=true \
        --env-file .env \
        -v $(pwd)/backend:/app/backend \
        -v joinai-mongodb-data:/data/db \
        -v joinai-backend-logs:/app/logs \
        --restart unless-stopped \
        ${IMAGE_NAME}:${IMAGE_TAG}
    
    log_success "后端服务启动完成"
}

# 启动前端服务
start_frontend() {
    log_info "🚀 启动前端服务..."
    
    # 停止现有容器（如果存在）
    docker stop ${FRONTEND_CONTAINER} 2>/dev/null || true
    docker rm ${FRONTEND_CONTAINER} 2>/dev/null || true
    
    # 启动前端容器
    docker run -d \
        --name ${FRONTEND_CONTAINER} \
        --network ${NETWORK_NAME} \
        -p 3010:3010 \
        -e SERVICE_MODE=frontend \
        -e NODE_ENV=production \
        -e PORT=3010 \
        -e NEXT_PUBLIC_API_URL=http://localhost:8000 \
        -e NEXT_PUBLIC_API_BASE_URL=http://localhost:8000 \
        -e NEXT_TELEMETRY_DISABLED=1 \
        -v $(pwd):/app \
        -v /app/backend \
        -v /app/node_modules \
        -v /app/.next \
        --restart unless-stopped \
        ${IMAGE_NAME}:${IMAGE_TAG}
    
    log_success "前端服务启动完成"
}

# 启动所有服务
start_services() {
    log_info "🚀 启动JoinAI Vibe Coding v5.0 离线部署..."
    
    check_docker
    check_image
    create_network
    
    start_backend
    sleep 10  # 等待后端启动
    start_frontend
    
    log_success "🎉 所有服务启动完成！"
    log_info "📋 服务信息："
    log_info "   - 前端地址: http://localhost:3010"
    log_info "   - 后端API: http://localhost:8000"
    log_info "   - API文档: http://localhost:8000/docs"
    log_info "   - MongoDB: localhost:27017"
}

# 停止所有服务
stop_services() {
    log_info "🛑 停止所有服务..."
    
    docker stop ${FRONTEND_CONTAINER} 2>/dev/null || true
    docker stop ${BACKEND_CONTAINER} 2>/dev/null || true
    
    log_success "所有服务已停止"
}

# 重启所有服务
restart_services() {
    log_info "🔄 重启所有服务..."
    stop_services
    sleep 5
    start_services
}

# 查看服务状态
show_status() {
    log_info "📊 服务状态："
    echo ""
    
    # 检查容器状态
    if docker ps | grep -q ${BACKEND_CONTAINER}; then
        echo -e "${GREEN}✓${NC} 后端服务: 运行中"
    else
        echo -e "${RED}✗${NC} 后端服务: 未运行"
    fi
    
    if docker ps | grep -q ${FRONTEND_CONTAINER}; then
        echo -e "${GREEN}✓${NC} 前端服务: 运行中"
    else
        echo -e "${RED}✗${NC} 前端服务: 未运行"
    fi
    
    echo ""
    log_info "容器详情："
    docker ps -a --filter name=joinai-v5 --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
}

# 查看日志
show_logs() {
    log_info "📋 服务日志："
    echo ""
    echo "=== 后端日志 ==="
    docker logs --tail 50 ${BACKEND_CONTAINER} 2>/dev/null || echo "后端容器未运行"
    echo ""
    echo "=== 前端日志 ==="
    docker logs --tail 50 ${FRONTEND_CONTAINER} 2>/dev/null || echo "前端容器未运行"
}

# 清理所有资源
clean_all() {
    log_warning "⚠️  这将删除所有容器、网络和数据卷"
    read -p "确认继续？(y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        log_info "🧹 清理所有资源..."
        
        # 停止并删除容器
        docker stop ${FRONTEND_CONTAINER} ${BACKEND_CONTAINER} 2>/dev/null || true
        docker rm ${FRONTEND_CONTAINER} ${BACKEND_CONTAINER} 2>/dev/null || true
        
        # 删除网络
        docker network rm ${NETWORK_NAME} 2>/dev/null || true
        
        # 删除数据卷
        docker volume rm joinai-mongodb-data joinai-backend-logs 2>/dev/null || true
        
        log_success "清理完成"
    else
        log_info "取消清理操作"
    fi
}

# 构建镜像
build_image() {
    log_info "🏗️  构建多架构离线部署镜像..."

    if [ ! -f "docker/Dockerfile.offline" ]; then
        log_error "未找到Dockerfile.offline"
        exit 1
    fi

    # 检查是否需要多架构构建
    if [ "${2:-}" = "multiarch" ]; then
        log_info "构建多架构镜像 (linux/amd64,linux/arm64)..."
        docker buildx build \
            --platform linux/amd64,linux/arm64 \
            -f docker/Dockerfile.offline \
            -t ${IMAGE_NAME}:${IMAGE_TAG} \
            --build-arg BUILD_DATE="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
            --push \
            .
        log_success "多架构镜像构建并推送完成: ${IMAGE_NAME}:${IMAGE_TAG}"
    else
        # 检测当前架构
        CURRENT_ARCH=$(uname -m)
        if [ "$CURRENT_ARCH" = "x86_64" ]; then
            PLATFORM="linux/amd64"
        elif [ "$CURRENT_ARCH" = "arm64" ] || [ "$CURRENT_ARCH" = "aarch64" ]; then
            PLATFORM="linux/arm64"
        else
            log_error "不支持的架构: $CURRENT_ARCH"
            exit 1
        fi

        log_info "构建本地架构镜像 ($PLATFORM)..."
        docker buildx build \
            --platform $PLATFORM \
            -f docker/Dockerfile.offline \
            -t ${IMAGE_NAME}:${IMAGE_TAG} \
            --build-arg BUILD_DATE="$(date -u +'%Y-%m-%dT%H:%M:%SZ')" \
            --load \
            .
        log_success "本地镜像构建完成: ${IMAGE_NAME}:${IMAGE_TAG} ($PLATFORM)"
    fi
}

# 主逻辑
case "${1:-help}" in
    "start")
        start_services
        ;;
    "stop")
        stop_services
        ;;
    "restart")
        restart_services
        ;;
    "status")
        show_status
        ;;
    "logs")
        show_logs
        ;;
    "clean")
        clean_all
        ;;
    "build")
        build_image
        ;;
    "help"|*)
        show_help
        ;;
esac
