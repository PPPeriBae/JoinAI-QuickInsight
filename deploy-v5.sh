#!/bin/bash
# JoinAI Vibe Coding v5.0 - 部署脚本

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

# 检测Docker Compose版本并设置命令
detect_docker_compose() {
    # 优先检查新版 docker compose (Docker Compose V2)
    if docker compose version >/dev/null 2>&1; then
        DOCKER_COMPOSE_CMD="docker compose"
        log_info "使用新版 Docker Compose (V2)"
        return 0
    fi
    
    # 检查旧版 docker-compose (Docker Compose V1)
    if command -v docker-compose >/dev/null 2>&1; then
        DOCKER_COMPOSE_CMD="docker-compose"
        log_info "使用旧版 Docker Compose (V1)"
        return 0
    fi
    
    return 1
}

# 显示部署信息
log_info "🚀 JoinAI Vibe Coding v5.0 - 部署脚本"
log_info "部署时间: $(date)"

# 检查Docker
if ! command -v docker &> /dev/null; then
    log_error "Docker未安装或不可用"
    exit 1
fi

# 检测Docker Compose版本
if ! detect_docker_compose; then
    log_error "Docker Compose未安装或不可用"
    log_error "请安装Docker Compose V1 (docker-compose) 或 V2 (docker compose)"
    exit 1
fi

# 检查配置文件
if [ ! -f "docker-compose.unified.yml" ]; then
    log_error "缺少docker-compose.unified.yml配置文件"
    exit 1
fi

# 检查环境变量文件
if [ ! -f ".env" ]; then
    log_warning "未找到.env文件，将使用默认配置"
    log_info "创建示例.env文件..."
    cat > .env << 'EOF'
# JoinAI Vibe Coding v5.0 环境配置
CUSTOM_API_KEY=your-api-key-here
DEEPSEEK_API_KEY=your-deepseek-key
QWEN_CODER_API_KEY=your-qwen-key
EOF
    log_info "请编辑.env文件设置正确的API密钥"
fi

# 停止旧版本服务
log_info "🛑 停止现有服务..."
$DOCKER_COMPOSE_CMD -f docker-compose.existing.yml down 2>/dev/null || true
$DOCKER_COMPOSE_CMD -f docker-compose.unified.yml down 2>/dev/null || true

# 清理旧容器
log_info "🧹 清理旧容器..."
docker container prune -f

# 检查镜像是否存在
if ! docker images | grep -q "joinai-unified"; then
    log_warning "未找到joinai-unified镜像，开始构建..."
    chmod +x build-unified.sh
    ./build-unified.sh
fi

# 启动新服务
log_info "🚀 启动v5.0服务..."
$DOCKER_COMPOSE_CMD -f docker-compose.unified.yml up -d

# 等待服务启动
log_info "⏳ 等待服务启动..."
sleep 30

# 检查服务状态
log_info "🔍 检查服务状态..."
$DOCKER_COMPOSE_CMD -f docker-compose.unified.yml ps

# 健康检查
log_info "🏥 执行健康检查..."

# 检查后端服务
if curl -f http://localhost:8000/health >/dev/null 2>&1; then
    log_success "后端服务健康检查通过"
else
    log_warning "后端服务健康检查失败"
fi

# 检查前端服务
if curl -f http://localhost:3010/api/health >/dev/null 2>&1; then
    log_success "前端服务健康检查通过"
else
    log_warning "前端服务健康检查失败"
fi

# 显示服务信息
log_success "🎉 JoinAI Vibe Coding v5.0 部署完成！"
log_info "📋 服务信息："
log_info "   - 前端地址: http://localhost:3010"
log_info "   - 后端API: http://localhost:8000"
log_info "   - API文档: http://localhost:8000/docs"
log_info "   - MongoDB: localhost:27017"

log_info "📖 管理命令："
log_info "   查看日志: $DOCKER_COMPOSE_CMD -f docker-compose.unified.yml logs -f"
log_info "   停止服务: $DOCKER_COMPOSE_CMD -f docker-compose.unified.yml down"
log_info "   重启服务: $DOCKER_COMPOSE_CMD -f docker-compose.unified.yml restart"

log_info "🔧 调试命令："
log_info "   进入前端容器: docker exec -it joinai-v5-frontend bash"
log_info "   进入后端容器: docker exec -it joinai-v5-backend bash"
log_info "   查看后端日志: docker exec joinai-v5-backend tail -f /app/logs/fastapi.log"
