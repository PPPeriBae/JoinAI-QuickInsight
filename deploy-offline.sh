#!/bin/bash
# JoinAI Vibe Coding v5.0 - 离线部署管理脚本
# 纯bash脚本管理，不依赖docker-compose
# 新增Mobile前端服务支持

set -e

# 环境变量将由具体的启动函数负责加载

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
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

log_ppt() {
    echo -e "${PURPLE}[PPT]${NC} $1"
}

# 配置变量
IMAGE_NAME="joinai-offline"
# 默认使用 v5 版本，根据实际架构选择
# IMAGE_TAG="arm64-v5"
IMAGE_TAG="amd64-v5"
UI_FRONTEND_CONTAINER="joinai-ui-frontend-offline"
BACKEND_CONTAINER="joinai-v5-backend-offline"
PPT_FRONTEND_CONTAINER="joinai-ppt-frontend-offline"
REPORT_FRONTEND_CONTAINER="joinai-report-frontend-offline"

QUICKINSIGHT_IMAGE="joinai-quickinsight"
QUICKINSIGHT_TAG="amd64-v0118-static"
QUICKINSIGHT_DEV_IMAGE="joinai-quickinsight"
QUICKINSIGHT_DEV_TAG="amd64-v0109"
MOBILE_FRONTEND_CONTAINER="joinai-quickinsight-frontend"
MOBILE_FRONTEND_PLATFORM="linux/amd64"

NETWORK_NAME="joinai-v5-network-offline"

# 显示帮助信息
show_help() {
    echo "JoinAI Vibe Coding v5.0 - 离线部署管理脚本"
    echo ""
    echo "用法: $0 [命令] [选项]"
    echo ""
    echo "命令:"
    echo "  start     - 启动所有服务（主应用 + PPT助手）"
    echo "  dev       - 启动开发模式（基于.env + 热重载覆盖）"
    echo "  prod      - 启动生产模式（基于.env + 生产配置覆盖）"
    echo "  stop      - 停止所有服务"
    echo "  restart   - 重启所有服务"
    echo "  status    - 查看服务状态"
    echo "  logs      - 查看服务日志"
    echo "  clean     - 清理所有容器和网络"
    echo "  build     - 构建多架构离线镜像（本地加载）"
    echo ""
    echo "单独服务管理:"
    echo "  start-backend      - 仅启动后端服务（使用.env配置）"
    echo "  start-ui-front     - 仅启动UI前端服务（使用.env配置）"
    echo "  start-ppt-front    - 仅启动PPT前端服务（使用.env配置）"
    echo "  start-report-front - 仅启动Report前端服务（使用.env配置）"
    echo "  start-mobile-front - 仅启动Mobile前端服务（使用.env配置）"
    echo "  stop-backend       - 仅停止后端服务"
    echo "  stop-ui-front      - 仅停止UI前端服务"
    echo "  stop-ppt-front     - 仅停止PPT前端服务"
    echo "  stop-report-front  - 仅停止Report前端服务"
    echo "  stop-mobile-front  - 仅停止Mobile前端服务"
    echo "  logs-backend       - 查看后端日志"
    echo "  logs-ui-front      - 查看UI前端日志"
    echo "  logs-ppt-front     - 查看PPT前端日志"
    echo "  logs-report-front  - 查看Report前端日志"
    echo "  logs-mobile-front  - 查看Mobile前端日志"
    echo ""
    echo "开发模式单独启动:"
    echo "  dev-backend        - 以开发模式启动后端服务"
    echo "  dev-ui-front       - 以开发模式启动UI前端服务"
    echo "  dev-ppt-front      - 以开发模式启动PPT前端服务"
    echo "  dev-report-front   - 以开发模式启动Report前端服务"
    echo "  dev-mobile-front   - 以开发模式启动Mobile前端服务"
    echo ""
    echo "生产模式单独启动:"
    echo "  prod-backend       - 以生产模式启动后端服务"
    echo "  prod-ui-front      - 以生产模式启动UI前端服务"
    echo "  prod-ppt-front     - 以生产模式启动PPT前端服务"
    echo "  prod-report-front  - 以生产模式启动Report前端服务"
    echo "  prod-mobile-front  - 以生产模式启动Mobile前端服务"
    echo ""
    echo "仿真测试:"
    echo "  start-gateway      - 启动仿真网关 (模拟前置Nginx + APP入口)"
    echo ""
    echo "Log系统管理:"
    echo "  log-status       - 切换到状态模式（只记录基本信息，生产推荐）"
    echo "  log-full         - 切换到完整模式（记录所有内容，调试用）"
    echo "  log-show         - 显示当前log模式"
    echo ""
    echo "选项:"
    echo "  --no-ppt         - 不启动PPT助手（跳过PPT服务）"
    echo "  --no-mobile      - 不启动Mobile前端（跳过Mobile服务）"
    echo ""
    echo "示例:"
    echo "  $0 start                # 启动所有服务（默认包含PPT助手）"
    echo "  $0 start --no-ppt       # 仅启动主服务，不启动PPT助手"
    echo "  $0 dev                  # 开发模式启动所有服务"
    echo "  $0 prod                 # 生产模式启动所有服务"
    echo "  $0 prod-backend         # 以生产模式只启动后端"
    echo "  $0 prod-report-front    # 以生产模式只启动Report前端"
    echo "  $0 dev-ui-front         # 以开发模式只启动UI前端（支持热重载）"
    echo "  $0 start-ppt-front      # 使用.env配置启动PPT前端"
    echo "  $0 start-mobile-front   # 使用.env配置启动Mobile前端"
    echo "  $0 logs-ppt-front       # 查看PPT前端日志"
    echo "  $0 log-status           # 切换到状态log模式"
    echo "  $0 stop                 # 停止所有服务"
    echo ""
    echo "配置说明:"
    echo "  - start: 完全使用.env文件中的配置"
    echo "  - dev:   加载.env配置，然后覆盖NODE_ENV=development, DEBUG=true"
    echo "  - prod:  加载.env配置，然后覆盖NODE_ENV=production, DEBUG=false"
    echo ""
    echo "端口说明:"
    echo "  - UI前端: 默认8090端口"
    echo "  - 后端API: 默认8079端口"
    echo "  - PPT前端: 默认3011端口"
    echo "  - Report前端: 默认3012端口"
    echo "  - MongoDB: 默认27017端口"
    echo ""
    echo "环境变量控制:"
    echo "  ENABLE_PPT_SERVICE=true   # 启用PPT助手服务（默认）"
    echo "  ENABLE_PPT_SERVICE=false  # 禁用PPT助手服务"
    echo "  LOG_MODE=status           # 状态log模式（默认）"
    echo "  LOG_MODE=full             # 完整log模式"
}

# 显示当前log模式
show_log_mode() {
    if [ -f .env ]; then
        if grep -q "LOG_MODE=full" .env; then
            log_info "📊 当前log模式: 完整模式 (记录所有内容)"
            log_info "   - 记录请求/响应的详细内容"
            log_info "   - 包括LLM完整对话、流式响应等"
            log_info "   - 适合调试和问题排查"
        else
            log_info "📊 当前log模式: 状态模式 (只记录状态信息)"
            log_info "   - 只记录请求/响应的基本状态信息"
            log_info "   - 磁盘占用小，性能影响最小"
            log_info "   - 适合生产环境使用"
        fi
    else
        log_warning ".env文件不存在，使用默认状态模式"
    fi
}

# 切换到状态log模式
switch_to_status_log() {
    log_info "🔄 切换到状态log模式..."

    if [ ! -f .env ]; then
        log_error ".env文件不存在"
        exit 1
    fi

    # 修改.env文件
    sed -i.bak 's/LOG_MODE=full/LOG_MODE=status/g' .env

    log_success "✅ 已切换到状态log模式"
    log_info "📊 状态模式特点:"
    log_info "   - 只记录请求/响应的基本状态信息"
    log_info "   - 磁盘占用小，性能影响最小"
    log_info "   - 适合生产环境使用"
    log_warning "⚠️  需要重启服务才能生效: $0 restart"
}

# 切换到完整log模式
switch_to_full_log() {
    log_info "🔄 切换到完整log模式..."

    if [ ! -f .env ]; then
        log_error ".env文件不存在"
        exit 1
    fi

    # 修改.env文件
    sed -i.bak 's/LOG_MODE=status/LOG_MODE=full/g' .env

    log_success "✅ 已切换到完整log模式"
    log_info "📊 完整模式特点:"
    log_info "   - 记录所有请求/响应的详细内容"
    log_info "   - 包括LLM完整对话、流式响应等"
    log_info "   - 适合调试和问题排查"
    log_warning "⚠️  磁盘占用较大，建议调试完成后切回状态模式"
    log_warning "⚠️  需要重启服务才能生效: $0 restart"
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

# 检查PPT前端目录
check_ppt_frontend() {
    if [ ! -d "ppt-front" ]; then
        log_error "未找到ppt-front目录"
        log_info "请确保PPT助手前端代码位于ppt-front目录中"
        return 1
    fi
    return 0
}

# 检查Report前端目录
check_report_frontend() {
    if [ ! -d "report-front" ]; then
        log_error "未找到report-front目录"
        log_info "请确保Report前端代码位于report-front目录中"
        return 1
    fi
    return 0
}

# 检查Mobile前端目录
check_mobile_frontend() {
    if [ ! -d "mobile-frontend" ]; then
        log_error "未找到mobile-frontend目录"
        log_info "请确保Mobile前端代码位于mobile-frontend目录中"
        return 1
    fi
    return 0
}

# 构建Mobile前端镜像
build_mobile_frontend_image() {
    log_info "🏗️  构建Mobile前端镜像: ${QUICKINSIGHT_IMAGE}:${QUICKINSIGHT_TAG} ..."

    local platform="${MOBILE_FRONTEND_PLATFORM:-}"
    if [ -z "$platform" ]; then
        local arch
        arch=$(uname -m)
        if [ "$arch" = "x86_64" ]; then
            platform="linux/amd64"
        elif [ "$arch" = "arm64" ] || [ "$arch" = "aarch64" ]; then
            platform="linux/arm64"
        else
            log_error "不支持的架构: $arch"
            exit 1
        fi
        log_info "   -> 自动检测到架构: $arch (目标平台: $platform)"
    else
        log_info "   -> 使用指定平台: $platform"
    fi

    docker build \
        --platform "$platform" \
        -t ${QUICKINSIGHT_IMAGE}:${QUICKINSIGHT_TAG} \
        mobile-frontend

    log_success "✅ Mobile前端镜像构建完成"
}

# 构建Mobile前端开发镜像（热重载）
build_mobile_frontend_dev_image() {
    log_info "🏗️  构建Mobile前端开发镜像: ${QUICKINSIGHT_DEV_IMAGE}:${QUICKINSIGHT_DEV_TAG} ..."

    local platform="${MOBILE_FRONTEND_PLATFORM:-}"
    if [ -z "$platform" ]; then
        local arch
        arch=$(uname -m)
        if [ "$arch" = "x86_64" ]; then
            platform="linux/amd64"
        elif [ "$arch" = "arm64" ] || [ "$arch" = "aarch64" ]; then
            platform="linux/arm64"
        else
            log_error "不支持的架构: $arch"
            exit 1
        fi
        log_info "   -> 自动检测到架构: $arch (目标平台: $platform)"
    else
        log_info "   -> 使用指定平台: $platform"
    fi

    docker build \
        --platform "$platform" \
        -f mobile-frontend/Dockerfile.dev \
        -t ${QUICKINSIGHT_DEV_IMAGE}:${QUICKINSIGHT_DEV_TAG} \
        mobile-frontend

    log_success "✅ Mobile前端开发镜像构建完成"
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
        -p ${BACKEND_PORT}:${BACKEND_PORT} \
        -p ${MONGODB_PORT}:${MONGODB_PORT} \
        --env-file .env \
        -e SERVICE_MODE=backend \
        -e NODE_ENV=${NODE_ENV:-development} \
        -e PORT=${BACKEND_PORT} \
        -v $(pwd)/backend:/app/backend \
        -v $(pwd)/data/db:/data/db \
        -v $(pwd)/data/logs:/app/logs \
        --restart unless-stopped \
        ${IMAGE_NAME}:${IMAGE_TAG}
    
    log_success "后端服务启动完成 - 端口: ${BACKEND_PORT}"
}

# 启动UI前端服务
start_ui_frontend() {
    log_info "🚀 启动UI前端服务..."
    
    # 停止现有容器（如果存在）
    docker stop ${UI_FRONTEND_CONTAINER} 2>/dev/null || true
    docker rm ${UI_FRONTEND_CONTAINER} 2>/dev/null || true

    # 启动UI前端容器
    docker run -d \
        --name ${UI_FRONTEND_CONTAINER} \
        --network ${NETWORK_NAME} \
        -p ${FRONTEND_PORT}:${FRONTEND_PORT} \
        --env-file .env \
        -e SERVICE_MODE=frontend \
        -e NODE_ENV=${NODE_ENV:-production} \
        -e PORT=${FRONTEND_PORT} \
        -v $(pwd)/ui-front:/app \
        -v $(pwd)/shared/public:/app/public:ro \
        -v $(pwd)/shared/types:/app/types:ro \
        -v $(pwd)/.env:/app/.env:ro \
        -v /app/node_modules \
        -v joinai-frontend-cache:/app/.next \
        --restart unless-stopped \
        ${IMAGE_NAME}:${IMAGE_TAG}
    
    log_success "UI前端服务启动完成 - 端口: ${FRONTEND_PORT}"
}

# 启动PPT助手前端服务
start_ppt_frontend() {
    log_ppt "🎨 启动PPT助手前端服务..."

    # 检查PPT前端目录
    if ! check_ppt_frontend; then
        log_warning "跳过PPT助手启动"
        return 1
    fi

    # 停止现有容器（如果存在）
    docker stop ${PPT_FRONTEND_CONTAINER} 2>/dev/null || true
    docker rm ${PPT_FRONTEND_CONTAINER} 2>/dev/null || true

    # 启动PPT前端容器（使用volume保护node_modules）
    docker run -d \
        --name ${PPT_FRONTEND_CONTAINER} \
        --network ${NETWORK_NAME} \
        -p ${PPT_FRONTEND_PORT:-3011}:${PPT_FRONTEND_PORT:-3011} \
        --env-file .env \
        -e SERVICE_MODE=ppt-frontend \
        -e NODE_ENV=${NODE_ENV:-production} \
        -e PORT=${PPT_FRONTEND_PORT:-3011} \
        -v $(pwd)/ppt-front:/app \
        -v /app/node_modules \
        -v $(pwd)/shared/public:/app/public:ro \
        -v $(pwd)/shared/types:/app/types:ro \
        -v $(pwd)/.env:/app/.env:ro \
        -v $(pwd)/docker/scripts-offline/start-ppt-frontend.sh:/usr/local/bin/joinai/start-ppt-frontend.sh:ro \
        -v joinai-ppt-frontend-cache:/app/.next \
        --restart unless-stopped \
        ${IMAGE_NAME}:${IMAGE_TAG}

    # 修复挂载脚本的执行权限
    sleep 2
    docker exec ${PPT_FRONTEND_CONTAINER} chmod +x /usr/local/bin/joinai/start-ppt-frontend.sh 2>/dev/null || true

    log_success "PPT助手前端服务启动完成 - 端口: ${PPT_FRONTEND_PORT:-3011}"
    return 0
}

# 启动Report前端服务
start_report_frontend() {
    log_ppt "📊 启动Report前端服务..."

    # 检查Report前端目录
    if ! check_report_frontend; then
        log_warning "跳过Report服务启动"
        return 1
    fi

    # 停止现有容器（如果存在）
    docker stop ${REPORT_FRONTEND_CONTAINER} 2>/dev/null || true
    docker rm ${REPORT_FRONTEND_CONTAINER} 2>/dev/null || true

    # 启动Report前端容器（使用volume保护node_modules）
    docker run -d \
        --name ${REPORT_FRONTEND_CONTAINER} \
        --network ${NETWORK_NAME} \
        -p ${REPORT_FRONTEND_PORT:-3012}:${REPORT_FRONTEND_PORT:-3012} \
        --env-file .env \
        -e SERVICE_MODE=report-frontend \
        -e NODE_ENV=${NODE_ENV:-production} \
        -e PORT=${REPORT_FRONTEND_PORT:-3012} \
        -v $(pwd)/report-front:/app \
        -v /app/node_modules \
        -v $(pwd)/shared/public:/app/public:ro \
        -v $(pwd)/shared/types:/app/types:ro \
        -v $(pwd)/.env:/app/.env:ro \
        -v $(pwd)/docker/scripts-offline/start.sh:/usr/local/bin/joinai/start.sh:ro \
        -v $(pwd)/docker/scripts-offline/start-report-frontend.sh:/usr/local/bin/joinai/start-report-frontend.sh:ro \
        -v joinai-report-frontend-cache:/app/.next \
        --restart unless-stopped \
        ${IMAGE_NAME}:${IMAGE_TAG}

    # 修复挂载脚本的执行权限
    sleep 2
    docker exec ${REPORT_FRONTEND_CONTAINER} chmod +x /usr/local/bin/joinai/start.sh 2>/dev/null || true
    docker exec ${REPORT_FRONTEND_CONTAINER} chmod +x /usr/local/bin/joinai/start-report-frontend.sh 2>/dev/null || true

    log_success "Report前端服务启动完成 - 端口: ${REPORT_FRONTEND_PORT:-3012}"
    return 0
}

# 启动Mobile前端服务
start_mobile_frontend() {
    log_info "📱 启动Mobile前端服务..."

    # 检查Mobile前端目录
    if ! check_mobile_frontend; then
        log_warning "跳过Mobile服务启动"
        return 1
    fi

    # 停止现有容器（如果存在）
    docker stop ${MOBILE_FRONTEND_CONTAINER} 2>/dev/null || true
    docker rm ${MOBILE_FRONTEND_CONTAINER} 2>/dev/null || true
    
    local port=${MOBILE_FRONTEND_PORT:-8090} # 默认为 8090，如果 env 中设置了 MOBILE_FRONTEND_PORT 则使用它（通常建议统一）
    
    log_info "   -> 端口映射: ${port}:8090"

    if [ "${NODE_ENV:-development}" = "development" ]; then
        log_info "   -> 开发模式：启用热重载"

        if ! docker image inspect "${QUICKINSIGHT_DEV_IMAGE}:${QUICKINSIGHT_DEV_TAG}" >/dev/null 2>&1; then
            log_warning "未找到Mobile前端开发镜像，开始构建..."
            build_mobile_frontend_dev_image
        fi

        local dev_env_mount_args=()
        if [ -f .env ]; then
            dev_env_mount_args=(-v "$(pwd)/.env:/app/.env:ro")
        fi

        docker run -d \
            --name ${MOBILE_FRONTEND_CONTAINER} \
            --network ${NETWORK_NAME} \
            -p ${port}:8090 \
            --env-file .env \
            -e SERVICE_MODE=mobile-frontend \
            -e NODE_ENV=development \
            -e BACKEND_API_URL=http://joinai-v5-backend-offline:8079 \
            -e CHOKIDAR_USEPOLLING=true \
            -e CHOKIDAR_INTERVAL=100 \
            -v "$(pwd)/mobile-frontend:/app" \
            -v /app/node_modules \
            "${dev_env_mount_args[@]}" \
            --restart unless-stopped \
            ${QUICKINSIGHT_DEV_IMAGE}:${QUICKINSIGHT_DEV_TAG}
    else
        if ! docker image inspect "${QUICKINSIGHT_IMAGE}:${QUICKINSIGHT_TAG}" >/dev/null 2>&1; then
            log_warning "未找到Mobile前端镜像，开始构建..."
            build_mobile_frontend_image
        fi

        docker run -d \
            --name ${MOBILE_FRONTEND_CONTAINER} \
            --network ${NETWORK_NAME} \
            -p ${port}:8090 \
            --env-file .env \
            -e SERVICE_MODE=mobile-frontend \
            -e NODE_ENV=production \
            -e VITE_ENV=${VITE_ENV:-test} \
            -e VITE_SSO_CLIENT_ID=${VITE_SSO_CLIENT_ID:-} \
            -e VITE_SSO_APP_ID=${VITE_SSO_APP_ID:-} \
            -e VITE_SSO_URL_TEST=${VITE_SSO_URL_TEST:-} \
            -e VITE_SSO_URL_PROD=${VITE_SSO_URL_PROD:-} \
            -e VITE_TOKEN_URL_TEST=${VITE_TOKEN_URL_TEST:-} \
            -e VITE_TOKEN_URL_PROD=${VITE_TOKEN_URL_PROD:-} \
            -e VITE_SSO_CLIENT_SECRET_TEST=${VITE_SSO_CLIENT_SECRET_TEST:-} \
            -e VITE_SSO_CLIENT_SECRET_PROD=${VITE_SSO_CLIENT_SECRET_PROD:-} \
            -e VITE_SSO_APP_KEY_TEST=${VITE_SSO_APP_KEY_TEST:-} \
            -e VITE_SSO_APP_KEY_PROD=${VITE_SSO_APP_KEY_PROD:-} \
            -e VITE_API_PREFIX=${VITE_API_PREFIX:-} \
            -e BACKEND_API_URL=${BACKEND_API_URL:-http://joinai-v5-backend-offline:8079} \
            -e SSO_API_URL=${SSO_API_URL:-http://10.255.82.77:8080} \
            -e MOA_BRIDGE=${MOA_BRIDGE:-https://tj.moazq.chinamobile.com} \
            --restart unless-stopped \
            ${QUICKINSIGHT_IMAGE}:${QUICKINSIGHT_TAG}
    fi

    if [ $? -eq 0 ]; then
        log_success "Mobile前端服务启动完成 -🌐 访问地址: http://localhost:${port}/joinai/vibe-coding/quick-insight"
        return 0
    else
        log_error "Mobile前端服务启动失败"
        return 1
    fi
}

# 启动仿真网关
start_single_gateway() {
    log_info "🌐 启动仿真网关 (Machine B Nginx Simulator)..."
    
    local container_name="joinai-gateway-simulation-offline"
    
    # 检查nginx镜像
    if ! docker image inspect nginx:alpine >/dev/null 2>&1; then
        log_info "拉取 nginx:alpine 镜像..."
        docker pull nginx:alpine
    fi

    docker stop $container_name 2>/dev/null || true
    docker rm $container_name 2>/dev/null || true
    
    docker run -d \
        --name $container_name \
        --network ${NETWORK_NAME} \
        -p 9000:80 \
        -v $(pwd)/docker/simulation/nginx.conf:/etc/nginx/nginx.conf:ro \
        -v $(pwd)/docker/simulation/html:/usr/share/nginx/html/mock-app:ro \
        --restart unless-stopped \
        nginx:alpine
        
    if [ $? -eq 0 ]; then
        log_success "✅ 仿真网关已启动"
        log_info "   📱 模拟APP入口: http://localhost:9000/mock-app"
        log_info "   🔗 H5直连地址: http://localhost:9000/joinai/vibe-coding/quick-insight/"
    else
        log_error "仿真网关启动失败"
    fi
}

# 检查是否应该启动PPT服务
should_start_ppt() {
    # 检查命令行参数是否有 --no-ppt
    for arg in "$@"; do
        if [ "$arg" = "--no-ppt" ]; then
            return 1  # 不启动PPT服务
        fi
    done
    
    # 检查环境变量 ENABLE_PPT_SERVICE
    if [ "${ENABLE_PPT_SERVICE:-true}" = "false" ]; then
        return 1  # 不启动PPT服务
    fi
    
    # 检查ppt-front目录是否存在
    if [ ! -d "ppt-front" ]; then
        log_warning "⚠️  未找到ppt-front目录，跳过PPT助手启动"
        return 1  # 不启动PPT服务
    fi
    
    return 0  # 启动PPT服务
}

# 启动所有服务（不加载.env，由调用方负责）
start_services() {
    log_info "🚀 启动JoinAI Vibe Coding v5.0 离线部署..."

    check_docker
    check_image
    create_network

    start_backend
    sleep 10  # 等待后端启动
    start_ui_frontend

    # 检查是否应该启动PPT助手（默认启动）
    if should_start_ppt "$@"; then
        sleep 5  # 等待主前端启动
        start_ppt_frontend
        local ppt_started=$?
    else
        local ppt_started=1
        log_info "⏭️  跳过PPT助手启动"
    fi

    # 启动Report前端服务（默认启动）
    if [ -d "report-front" ]; then
        sleep 3  # 等待前面的服务启动
        start_report_frontend
        local report_started=$?
    else
        local report_started=1
        log_info "⏭️  未找到report-front目录，跳过Report服务启动"
    fi

    # 启动Mobile前端服务（默认启动，除非 --no-mobile）
    should_start_mobile=true
    for arg in "$@"; do
        if [ "$arg" = "--no-mobile" ]; then
            should_start_mobile=false
            break
        fi
    done
    
    if [ "$should_start_mobile" = "true" ]; then
        sleep 3
        start_mobile_frontend
        local mobile_started=$?
    else
        local mobile_started=1
        log_info "⏭️  跳过Mobile前端启动"
    fi

    log_success "🎉 服务启动完成！"
    log_info "📋 服务信息："
    log_info "   - 主前端: http://localhost:${FRONTEND_PORT}"
    log_info "   - 后端API: http://localhost:${BACKEND_PORT}"
    log_info "   - API文档: http://localhost:${BACKEND_PORT}/docs"
    log_info "   - MongoDB: localhost:${MONGODB_PORT}"
    
    if [ "$ppt_started" -eq 0 ]; then
        log_ppt "   - PPT助手: http://localhost:${PPT_FRONTEND_PORT:-3011}"
    fi
    
    if [ "$report_started" -eq 0 ]; then
        log_ppt "   - Report服务: http://localhost:${REPORT_FRONTEND_PORT:-3012}"
    fi

    if [ "$mobile_started" -eq 0 ]; then
        log_info "   - Mobile前端: http://localhost:${MOBILE_FRONTEND_PORT:-8090}/joinai/vibe-coding/quick-insight"
    fi

    # 显示当前模式
    if [ "${NODE_ENV}" = "development" ]; then
        log_success "🔥 开发模式已启用 - 支持热重载"
        log_info "💡 修改代码后将自动更新，无需重启容器"
    else
        log_info "🏭 生产模式运行中"
    fi
}

# 启动所有服务（包括PPT助手）
start_all_services() {
    if [ -f .env ]; then
        export $(grep -v '^#' .env | xargs)
        log_info "✅ 已加载 .env 配置文件"
    else
        log_warning "⚠️  未找到 .env 文件，使用默认配置"
        set_default_env
    fi
    start_services "$@"
}

# 设置默认环境变量
set_default_env() {
    export BACKEND_PORT=${BACKEND_PORT:-8079}
    export FRONTEND_PORT=${FRONTEND_PORT:-8090}
    export PPT_FRONTEND_PORT=${PPT_FRONTEND_PORT:-3011}
    export REPORT_FRONTEND_PORT=${REPORT_FRONTEND_PORT:-3012}
    export MOBILE_FRONTEND_PORT=${MOBILE_FRONTEND_PORT:-8090} # Update default to 8090 as requested
    export MONGODB_PORT=${MONGODB_PORT:-27017}
    export ENABLE_PPT_SERVICE=${ENABLE_PPT_SERVICE:-true}
    export BACKEND_API_URL=${BACKEND_API_URL:-http://joinai-v5-backend-offline:8079}
    export SSO_API_URL=${SSO_API_URL:-http://10.255.82.77:8080}
    export MOA_BRIDGE=${MOA_BRIDGE:-https://tj.moazq.chinamobile.com}
}

# 启动服务（使用.env配置）
start_services_with_env() {
    log_info "🚀 启动JoinAI Vibe Coding v5.0 离线部署..."

    # 加载.env配置
    if [ -f .env ]; then
        export $(grep -v '^#' .env | xargs)
        log_info "✅ 已加载 .env 配置文件"
    else
        log_warning "⚠️  未找到 .env 文件，使用默认配置"
        set_default_env
    fi

    start_services "$@"
}

# 启动开发模式
start_dev_mode() {
    log_info "🔥 启动开发模式（热重载）..."

    # 先加载.env配置，然后覆盖开发模式相关变量
    if [ -f .env ]; then
        export $(grep -v '^#' .env | xargs)
        log_info "✅ 已加载 .env 配置文件"
    else
        set_default_env
    fi

    # 覆盖开发模式相关环境变量
    export NODE_ENV=development
    export DEBUG=true

    log_info "🔧 开发模式配置覆盖："
    log_info "   - NODE_ENV=development"
    log_info "   - DEBUG=true"

    start_services "$@"
}

# 启动生产模式
start_prod_mode() {
    log_info "🏭 启动生产模式..."

    # 先加载.env配置，然后覆盖生产模式相关变量
    if [ -f .env ]; then
        export $(grep -v '^#' .env | xargs)
        log_info "✅ 已加载 .env 配置文件"
    else
        set_default_env
    fi

    # 覆盖生产模式相关环境变量
    export NODE_ENV=production
    export DEBUG=false

    log_info "🔧 生产模式配置覆盖："
    log_info "   - NODE_ENV=production"
    log_info "   - DEBUG=false"

    start_services "$@"
}

# 通用单服务启动函数（带模式）
start_single_service_with_mode() {
    local service=$1
    local mode=$2

    # 加载.env配置
    if [ -f .env ]; then
        export $(grep -v '^#' .env | xargs)
        log_info "✅ 已加载 .env 配置文件"
    else
        set_default_env
    fi

    # 根据模式覆盖环境变量
    if [ "$mode" = "dev" ]; then
        export NODE_ENV=development
        export DEBUG=true
        log_info "🔥 开发模式配置："
        log_info "   - NODE_ENV=development"
        log_info "   - DEBUG=true"
    elif [ "$mode" = "prod" ]; then
        export NODE_ENV=production
        export DEBUG=false
        log_info "🏭 生产模式配置："
        log_info "   - NODE_ENV=production"
        log_info "   - DEBUG=false"
    fi

    # 检查Docker和镜像
    check_docker
    check_image
    create_network

    # 启动对应的服务
    case "$service" in
        "backend")
            start_backend
            ;;
        "ui-front")
            start_ui_frontend
            ;;
        "ppt-front")
            start_ppt_frontend
            ;;
        "report-front")
            start_report_frontend
            ;;
        "mobile-front")
            start_mobile_frontend
            ;;
        "gateway")
            start_single_gateway
            ;;
        *)
            log_error "未知的服务: $service"
            exit 1
            ;;
    esac
}

# 停止单个服务
stop_backend() {
    log_info "🛑 停止后端服务..."
    docker stop ${BACKEND_CONTAINER} 2>/dev/null || true
    log_success "后端服务已停止"
}

stop_ui_frontend() {
    log_info "🛑 停止UI前端服务..."
    docker stop ${UI_FRONTEND_CONTAINER} 2>/dev/null || true
    log_success "UI前端服务已停止"
}

stop_ppt_frontend() {
    log_ppt "🛑 停止PPT助手前端服务..."
    docker stop ${PPT_FRONTEND_CONTAINER} 2>/dev/null || true
    log_success "PPT助手前端服务已停止"
}

stop_mobile_frontend() {
    log_info "🛑 停止Mobile前端服务..."
    docker stop ${MOBILE_FRONTEND_CONTAINER} 2>/dev/null || true
    docker rm ${MOBILE_FRONTEND_CONTAINER} 2>/dev/null || true
    log_success "Mobile前端服务已停止"
}

# 停止所有服务
stop_services() {
    log_info "🛑 停止所有服务..."
    
    docker stop ${REPORT_FRONTEND_CONTAINER} 2>/dev/null || true
    docker stop ${PPT_FRONTEND_CONTAINER} 2>/dev/null || true
    # stop mobile frontend using its script if possible or force stop
    stop_mobile_frontend
    docker stop ${UI_FRONTEND_CONTAINER} 2>/dev/null || true
    docker stop ${UI_FRONTEND_CONTAINER} 2>/dev/null || true
    docker stop ${BACKEND_CONTAINER} 2>/dev/null || true
    
    log_success "所有服务已停止"
}

# 重启所有服务
restart_services() {
    log_info "🔄 重启所有服务..."
    stop_services
    sleep 5
    start_services_with_env "$@"
}

# 查看服务状态
show_status() {
    log_info "📊 服务状态："
    echo ""
    
    # 检查容器状态
    if docker ps | grep -q ${BACKEND_CONTAINER}; then
        echo -e "${GREEN}✓${NC} 后端服务: 运行中 (${BACKEND_PORT:-8079})"
    else
        echo -e "${RED}✗${NC} 后端服务: 未运行"
    fi
    
    if docker ps | grep -q ${UI_FRONTEND_CONTAINER}; then
        echo -e "${GREEN}✓${NC} UI前端服务: 运行中 (${FRONTEND_PORT:-3010})"
    else
        echo -e "${RED}✗${NC} UI前端服务: 未运行"
    fi
    
    if docker ps | grep -q ${PPT_FRONTEND_CONTAINER}; then
        echo -e "${PURPLE}✓${NC} PPT助手前端: 运行中 (${PPT_FRONTEND_PORT:-3011})"
    else
        if [ "${ENABLE_PPT_SERVICE:-true}" = "false" ]; then
            echo -e "${CYAN}○${NC} PPT助手前端: 已禁用"
        elif [ ! -d "ppt-front" ]; then
            echo -e "${YELLOW}○${NC} PPT助手前端: 未配置 (缺少ppt-front目录)"
        else
            echo -e "${RED}✗${NC} PPT助手前端: 未运行"
        fi
    fi
    
    if docker ps | grep -q ${REPORT_FRONTEND_CONTAINER}; then
        echo -e "${PURPLE}✓${NC} Report前端: 运行中 (${REPORT_FRONTEND_PORT:-3012})"
    else
        if [ ! -d "report-front" ]; then
            echo -e "${YELLOW}○${NC} Report前端: 未配置 (缺少report-front目录)"
        else
            echo -e "${RED}✗${NC} Report前端: 未运行"
        fi
    fi

    if docker ps | grep -q ${MOBILE_FRONTEND_CONTAINER}; then
        echo -e "${GREEN}✓${NC} Mobile前端: 运行中 (${MOBILE_FRONTEND_PORT:-8090})"
    else
        if [ ! -d "mobile-frontend" ]; then
            echo -e "${YELLOW}○${NC} Mobile前端: 未配置 (缺少mobile-frontend目录)"
        else
            echo -e "${RED}✗${NC} Mobile前端: 未运行"
        fi
    fi
    
    echo ""
    log_info "容器详情："
    docker ps -a --filter name=joinai --format "table {{.Names}}\t{{.Status}}\t{{.Ports}}"
    
    echo ""
    log_info "网络信息："
    docker network ls --filter name=${NETWORK_NAME} --format "table {{.Name}}\t{{.Driver}}\t{{.Scope}}"
    
    echo ""
    log_info "服务配置："
    echo -e "   PPT助手服务: ${ENABLE_PPT_SERVICE:-true} (ENABLE_PPT_SERVICE)"
    echo -e "   PPT目录存在: $([ -d "ppt-front" ] && echo "是" || echo "否")"
}

# 查看单个服务日志
show_backend_logs() {
    log_info "📋 后端服务日志："
    docker logs --tail 50 -f ${BACKEND_CONTAINER} 2>/dev/null || echo "后端容器未运行"
}

show_ui_frontend_logs() {
    log_info "📋 UI前端服务日志："
    docker logs --tail 50 -f ${UI_FRONTEND_CONTAINER} 2>/dev/null || echo "UI前端容器未运行"
}

show_ppt_logs() {
    log_ppt "📋 PPT助手前端日志："
    docker logs --tail 50 -f ${PPT_FRONTEND_CONTAINER} 2>/dev/null || echo "PPT助手容器未运行"
}

show_report_logs() {
    log_ppt "📋 Report前端日志："
    docker logs --tail 50 -f ${REPORT_FRONTEND_CONTAINER} 2>/dev/null || echo "Report容器未运行"
}

show_mobile_logs() {
    log_info "📋 Mobile前端日志："
    docker logs --tail 50 -f ${MOBILE_FRONTEND_CONTAINER} 2>/dev/null || echo "Mobile容器未运行"
}

# 查看所有日志
show_logs() {
    log_info "📋 服务日志："
    echo ""
    echo "=== 后端日志 ==="
    docker logs --tail 20 ${BACKEND_CONTAINER} 2>/dev/null || echo "后端容器未运行"
    echo ""
    echo "=== UI前端日志 ==="
    docker logs --tail 20 ${UI_FRONTEND_CONTAINER} 2>/dev/null || echo "UI前端容器未运行"
    echo ""
    echo "=== PPT助手前端日志 ==="
    docker logs --tail 20 ${PPT_FRONTEND_CONTAINER} 2>/dev/null || echo "PPT助手容器未运行"
    echo ""
    echo "=== Report前端日志 ==="
    docker logs --tail 20 ${REPORT_FRONTEND_CONTAINER} 2>/dev/null || echo "Report容器未运行"
    echo ""
    echo "=== Mobile前端日志 ==="
    docker logs --tail 20 ${MOBILE_FRONTEND_CONTAINER} 2>/dev/null || echo "Mobile容器未运行"
    echo ""
    log_info "💡 使用以下命令查看实时日志："
    log_info "   - 后端: $0 logs-backend"
    log_info "   - UI前端: $0 logs-ui-front"
    log_info "   - PPT前端: $0 logs-ppt-front"
    log_info "   - Report前端: $0 logs-report-front"
    log_info "   - Mobile前端: $0 logs-mobile-front"
}

# 清理所有资源
clean_all() {
    log_warning "⚠️  这将删除所有容器、网络和数据卷"
    read -p "确认继续？(y/N): " -n 1 -r
    echo
    if [[ $REPLY =~ ^[Yy]$ ]]; then
        log_info "🧹 清理所有资源..."
        
        # 停止并删除容器
        docker stop ${REPORT_FRONTEND_CONTAINER} ${PPT_FRONTEND_CONTAINER} ${UI_FRONTEND_CONTAINER} ${BACKEND_CONTAINER} ${MOBILE_FRONTEND_CONTAINER} 2>/dev/null || true
        docker rm ${REPORT_FRONTEND_CONTAINER} ${PPT_FRONTEND_CONTAINER} ${UI_FRONTEND_CONTAINER} ${BACKEND_CONTAINER} ${MOBILE_FRONTEND_CONTAINER} 2>/dev/null || true
        
        # 删除网络
        docker network rm ${NETWORK_NAME} 2>/dev/null || true
        
        # 删除数据卷
        docker volume rm joinai-mongodb-data joinai-backend-logs joinai-frontend-cache joinai-ppt-frontend-cache joinai-report-frontend-cache 2>/dev/null || true
        
        log_success "清理完成"
    else
        log_info "取消清理操作"
    fi
}

# 构建镜像
build_image() {
    log_info "🏗️  构建多架构离线部署镜像..."

    if [ ! -f "docker/Dockerfile.offline" ]; then
        log_error "未找到docker/Dockerfile.offline"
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
        shift  # 移除第一个参数
        start_services_with_env "$@"
        ;;
    "dev")
        shift
        start_dev_mode "$@"
        ;;
    "prod")
        shift
        start_prod_mode "$@"
        ;;
    "stop")
        stop_services
        ;;
    "restart")
        shift
        restart_services "$@"
        ;;
    "status")
        show_status
        ;;
    "logs")
        show_logs
        ;;
    # 单独服务管理
    "start-backend")
        if [ -f .env ]; then
            export $(grep -v '^#' .env | xargs)
        else
            set_default_env
        fi
        check_docker
        check_image
        create_network
        start_backend
        ;;
    "start-ui-front")
        if [ -f .env ]; then
            export $(grep -v '^#' .env | xargs)
        else
            set_default_env
        fi
        check_docker
        check_image
        create_network
        start_ui_frontend
        ;;
    "start-ppt-front")
        if [ -f .env ]; then
            export $(grep -v '^#' .env | xargs)
        else
            set_default_env
        fi
        check_docker
        check_image
        create_network
        start_ppt_frontend
        ;;
    "start-report-front")
        if [ -f .env ]; then
            export $(grep -v '^#' .env | xargs)
        else
            set_default_env
        fi
        check_docker
        check_image
        create_network
        start_report_frontend
        ;;
    "start-mobile-front")
        if [ -f .env ]; then
            export $(grep -v '^#' .env | xargs)
        else
            set_default_env
        fi
        check_docker
        # Mobile front calls its own build if needed, but we check generic image anyway? 
        # Actually start_mobile_frontend calls sub-script which builds.
        # So we don't strictly need check_image for joinai-offline image here, 
        # but let's keep consistency or remove it if not needed.
        # existing start_mobile_frontend does NOT check_image.
        create_network
        start_mobile_frontend
        ;;
    "stop-backend")
        stop_backend
        ;;
    "stop-ui-front")
        stop_ui_frontend
        ;;
    "stop-ppt-front")
        stop_ppt_frontend
        ;;
    "stop-report-front")
        log_ppt "🛑 停止Report前端服务..."
        docker stop ${REPORT_FRONTEND_CONTAINER} 2>/dev/null || true
        log_success "Report前端服务已停止"
        ;;
    "stop-mobile-front")
        stop_mobile_frontend
        ;;
    "logs-backend")
        show_backend_logs
        ;;
    "logs-ui-front")
        show_ui_frontend_logs
        ;;
    "logs-ppt-front")
        show_ppt_logs
        ;;
    "logs-report-front")
        show_report_logs
        ;;
    "logs-mobile-front")
        show_mobile_logs
        ;;
    "start-gateway")
        start_single_gateway
        ;;
    "clean")
        clean_all
        ;;
    "build")
        build_image
        ;;
    # 向后兼容的旧命令别名
    "start-frontend")
        log_warning "命令 'start-frontend' 已更名为 'start-ui-front'，请使用新命令"
        if [ -f .env ]; then
            export $(grep -v '^#' .env | xargs)
        else
            set_default_env
        fi
        check_docker
        check_image
        create_network
        start_ui_frontend
        ;;
    "stop-frontend")
        log_warning "命令 'stop-frontend' 已更名为 'stop-ui-front'，请使用新命令"
        stop_ui_frontend
        ;;
    "logs-frontend")
        log_warning "命令 'logs-frontend' 已更名为 'logs-ui-front'，请使用新命令"
        show_ui_frontend_logs
        ;;
    "start-ppt")
        log_warning "命令 'start-ppt' 已更名为 'start-ppt-front'，请使用新命令"
        if [ -f .env ]; then
            export $(grep -v '^#' .env | xargs)
        else
            set_default_env
        fi
        check_docker
        check_image
        create_network
        start_ppt_frontend
        ;;
    "stop-ppt")
        log_warning "命令 'stop-ppt' 已更名为 'stop-ppt-front'，请使用新命令"
        stop_ppt_frontend
        ;;
    "logs-ppt")
        log_warning "命令 'logs-ppt' 已更名为 'logs-ppt-front'，请使用新命令"
        show_ppt_logs
        ;;
    "log-status")
        switch_to_status_log
        ;;
    "log-full")
        switch_to_full_log
        ;;
    "log-show")
        show_log_mode
        ;;
    # 开发模式单独启动
    "dev-backend")
        start_single_service_with_mode "backend" "dev"
        ;;
    "dev-ui-front")
        start_single_service_with_mode "ui-front" "dev"
        ;;
    "dev-ppt-front")
        start_single_service_with_mode "ppt-front" "dev"
        ;;
    "dev-report-front")
        start_single_service_with_mode "report-front" "dev"
        ;;
    "dev-mobile-front")
        start_single_service_with_mode "mobile-front" "dev"
        ;;
    # 生产模式单独启动
    "prod-backend")
        start_single_service_with_mode "backend" "prod"
        ;;
    "prod-ui-front")
        start_single_service_with_mode "ui-front" "prod"
        ;;
    "prod-ppt-front")
        start_single_service_with_mode "ppt-front" "prod"
        ;;
    "prod-report-front")
        start_single_service_with_mode "report-front" "prod"
        ;;
    "prod-mobile-front")
        start_single_service_with_mode "mobile-front" "prod"
        ;;
    "help"|*)
        show_help
        ;;
esac
