#!/bin/bash
# JoinAI Quick Insight Frontend - 部署管理脚本
# 参考 deploy-offline.sh 风格编写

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

# -----------------------------------------------------------------------------
# 配置变量
# -----------------------------------------------------------------------------
IMAGE_NAME="joinai-quickinsight"
VERSION="arm64-v0.1"
CONTAINER_NAME="joinai-quickinsight-frontend"

# 宿主机映射端口 (HOST:CONTAINER)
HOST_PORT=${PORT:-8090}
CONTAINER_PORT=8090

# 平台配置 (可通过环境变量或命令行参数设置)
PLATFORM=${PLATFORM:-""}

# -----------------------------------------------------------------------------
# 帮助信息
# -----------------------------------------------------------------------------
show_help() {
    echo "JoinAI Quick Insight Frontend - 部署管理脚本"
    echo ""
    echo "用法: $0 [命令] [选项]"
    echo ""
    echo "命令:"
    echo "  build     - 构建 Docker 镜像 ($IMAGE_NAME:$VERSION)"
    echo "  start     - 启动服务"
    echo "  stop      - 停止并删除容器"
    echo "  restart   - 重启服务"
    echo "  logs      - 查看实时日志"
    echo "  status    - 查看服务状态"
    echo ""
    echo "选项:"
    echo "  --platform <平台>  - 设置目标平台 (如: linux/amd64, linux/arm64, linux/arm/v7)"
    echo ""
    echo "环境变量:"
    echo "  PLATFORM  - 设置目标平台 (如: linux/amd64, linux/arm64, linux/arm/v7)"
    echo "  PORT      - 设置宿主机端口 (默认: 8090)"
    echo ""
    echo "示例:"
    echo "  $0 build --platform linux/amd64    # 指定平台构建镜像"
    echo "  PLATFORM=linux/amd64 $0 build      # 使用环境变量指定平台"
    echo "  PORT=8080 $0 start                 # 使用自定义端口启动"
    echo "  $0 start                           # 构建并启动服务"
    echo "  $0 logs                            # 查看日志"
}

# -----------------------------------------------------------------------------
# 核心功能函数
# -----------------------------------------------------------------------------

# 1. 检查环境
check_docker() {
    if ! command -v docker &> /dev/null; then
        log_error "Docker 未安装或未在 PATH 中"
        exit 1
    fi
    
    if ! docker info &> /dev/null; then
        log_error "Docker 服务未运行，请先启动 Docker Desktop 或守护进程"
        exit 1
    fi
}

# 2. 构建镜像
build_image() {
    log_info "🏗️  开始构建镜像: ${IMAGE_NAME}:${VERSION} ..."
    
    # 如果未指定平台，则自动识别 (Mac M系列使用 linux/arm64, Intel使用 linux/amd64)
    if [[ -z "$PLATFORM" ]]; then
        ARCH=$(uname -m)
        PLATFORM="linux/amd64"
        if [[ "$ARCH" == "arm64" ]]; then
            PLATFORM="linux/arm64"
        fi
        log_info "   -> 自动检测到架构: $ARCH (目标平台: $PLATFORM)"
    else
        log_info "   -> 使用指定平台: $PLATFORM"
    fi

    docker build \
        --platform $PLATFORM \
        -t ${IMAGE_NAME}:${VERSION} \
        .

    if [ $? -eq 0 ]; then
        log_success "✅ 镜像构建成功!"
    else
        log_error "❌ 镜像构建失败"
        exit 1
    fi
}

# 3. 停止服务
stop_container() {
    if docker ps -a --format '{{.Names}}' | grep -Eq "^${CONTAINER_NAME}$"; then
        log_info "🛑 正在停止旧容器: ${CONTAINER_NAME} ..."
        docker rm -f ${CONTAINER_NAME} >/dev/null
        log_success "   已删除旧容器"
    else
        log_info "ℹ️  没有发现运行中的容器: ${CONTAINER_NAME}"
    fi
}

# 网络配置（必须与后端保持一致）
NETWORK_NAME="joinai-v5-network-offline"

# 4. 启动服务
ensure_network() {
    if ! docker network ls | grep -q "${NETWORK_NAME}"; then
        log_info "创建 Docker 网络: ${NETWORK_NAME} ..."
        docker network create ${NETWORK_NAME}
    fi
}

start_container() {
    stop_container
    ensure_network

    log_info "🚀 启动新容器..."
    log_info "   -> 网络: ${NETWORK_NAME}"
    log_info "   -> 端口映射: :${HOST_PORT} -> :${CONTAINER_PORT}"
    log_info "   -> 配置文件: $(pwd)/nginx.conf"

    # 运行容器
    docker run -d \
      --name ${CONTAINER_NAME} \
      --network ${NETWORK_NAME} \
      -p ${HOST_PORT}:${CONTAINER_PORT} \
      -v "$(pwd)/nginx.conf:/etc/nginx/nginx.conf" \
      --restart unless-stopped \
      ${IMAGE_NAME}:${VERSION}

    if [ $? -eq 0 ]; then
        log_success "✅ 容器启动成功!"
        echo ""
        log_info "🌐 访问地址: http://localhost:${HOST_PORT}/joinai/vibe-coding/quick-insight"
        echo ""
    else
        log_error "❌ 容器启动失败"
        exit 1
    fi
}

# 5. 查看日志
show_logs() {
    log_info "📋 正在获取日志 (Ctrl+C 退出)..."
    docker logs -f --tail 50 ${CONTAINER_NAME}
}

# 6. 查看状态
show_status() {
    log_info "📊 服务状态:"
    docker ps --filter "name=${CONTAINER_NAME}" --format "table {{.ID}}\t{{.Names}}\t{{.Status}}\t{{.Ports}}"
}

# -----------------------------------------------------------------------------
# 主控制逻辑
# -----------------------------------------------------------------------------

# 检查 Docker 状态
check_docker

# 处理命令行参数中的平台选项
while [[ $# -gt 0 ]]; do
    case "$1" in
        --platform=*)
            PLATFORM="${1#*=}"
            shift
            ;;
        --platform)
            if [[ -n "$2" && ! "$2" =~ ^- ]]; then
                PLATFORM="$2"
                shift 2
            else
                log_error "--platform 选项需要一个值"
                exit 1
            fi
            ;;
        *)
            break
            ;;
    esac
done

# 重新设置位置参数
case "$1" in
    "build")
        build_image
        ;;
    "start")
        start_container
        ;;
    "stop")
        stop_container
        ;;
    "restart")
        stop_container
        start_container # 注意：restart 这里不重新 build，直接用现有镜像启动（若需重新build请用 start）
        ;;
    "logs")
        show_logs
        ;;
    "status")
        show_status
        ;;
    *)
        show_help
        exit 0
        ;;
esac
