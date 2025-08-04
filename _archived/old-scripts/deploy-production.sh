#!/bin/bash

# JoinAI Vibe Coding - 生产环境部署脚本
# 支持前后端分离部署

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

# 显示帮助信息
show_help() {
    echo -e "${GREEN}JoinAI Vibe Coding 生产环境部署脚本${NC}"
    echo -e "${BLUE}无认证会话管理版本 v4.0.0${NC}"
    echo ""
    echo "用法: $0 [COMMAND] [OPTIONS]"
    echo ""
    echo "命令:"
    echo "  backend     - 部署后端+数据库 (在后端服务器上运行)"
    echo "  frontend    - 部署前端 (在前端服务器上运行)"
    echo "  stop        - 停止服务"
    echo "  status      - 查看服务状态"
    echo "  logs        - 查看日志"
    echo ""
    echo "选项:"
    echo "  --with-nginx    - 包含Nginx反向代理"
    echo "  --env-file FILE - 指定环境变量文件 (默认: .env.prod)"
    echo ""
    echo "示例:"
    echo "  $0 backend --with-nginx              # 部署后端+数据库+Nginx"
    echo "  $0 frontend --env-file .env.prod     # 部署前端"
    echo "  $0 stop backend                      # 停止后端服务"
}

# 检查Docker环境
check_docker() {
    echo -e "${YELLOW}🔍 检查Docker环境...${NC}"
    
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}❌ Docker未安装，请先安装Docker${NC}"
        exit 1
    fi
    
    if ! docker info > /dev/null 2>&1; then
        echo -e "${RED}❌ Docker daemon未运行，请先启动Docker${NC}"
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        echo -e "${RED}❌ Docker Compose未安装，请先安装Docker Compose${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ Docker环境检查通过${NC}"
}

# 检查环境变量文件
check_env_file() {
    local env_file=${1:-.env.prod}
    
    echo -e "${YELLOW}🔍 检查环境变量文件: $env_file${NC}"
    
    if [ ! -f "$env_file" ]; then
        echo -e "${YELLOW}⚠️  环境变量文件不存在，创建示例文件...${NC}"
        create_env_template "$env_file"
        echo -e "${RED}❌ 请编辑 $env_file 文件并重新运行${NC}"
        exit 1
    fi
    
    # 加载环境变量
    export $(grep -v '^#' "$env_file" | xargs)
    echo -e "${GREEN}✅ 环境变量加载完成${NC}"
}

# 创建环境变量模板
create_env_template() {
    local env_file=$1
    cat > "$env_file" << 'EOF'
# JoinAI Vibe Coding 生产环境配置

# MongoDB配置
MONGO_USERNAME=admin
MONGO_PASSWORD=your-secure-password-here

# AI模型配置
CUSTOM_API_KEY=your-ai-api-key-here
CUSTOM_BASE_URL=https://api.deepseek.com/v1
CUSTOM_MODEL_NAME=deepseek-chat

# 会话配置
SESSION_EXPIRE_DAYS=7

# 跨域配置
FRONTEND_DOMAIN=your-frontend-domain.com
BACKEND_API_URL=http://your-backend-server.com:8000

# SSL证书路径 (如果使用HTTPS)
SSL_CERT_PATH=/path/to/cert.pem
SSL_KEY_PATH=/path/to/key.pem
EOF
    echo -e "${BLUE}已创建环境变量模板: $env_file${NC}"
}

# 部署后端服务
deploy_backend() {
    local with_nginx=$1
    
    echo -e "${GREEN}🚀 部署后端+数据库服务...${NC}"
    
    # 创建日志目录
    mkdir -p logs/{backend,mongodb,nginx}
    
    # 停止现有服务
    echo -e "${BLUE}停止现有后端服务...${NC}"
    docker-compose -f docker-compose.prod-backend.yml down --remove-orphans 2>/dev/null || true
    
    # 构建和启动服务
    echo -e "${BLUE}构建和启动后端服务...${NC}"
    if [ "$with_nginx" = "true" ]; then
        docker-compose -f docker-compose.prod-backend.yml --profile with-nginx up -d --build
    else
        docker-compose -f docker-compose.prod-backend.yml up -d --build
    fi
    
    # 等待服务就绪
    wait_for_backend
    
    echo -e "${GREEN}✅ 后端服务部署完成${NC}"
    show_backend_info
}

# 部署前端服务
deploy_frontend() {
    local with_nginx=$1
    
    echo -e "${GREEN}🚀 部署前端服务...${NC}"
    
    # 创建日志目录
    mkdir -p logs/{frontend,nginx}
    
    # 停止现有服务
    echo -e "${BLUE}停止现有前端服务...${NC}"
    docker-compose -f docker-compose.prod-frontend.yml down --remove-orphans 2>/dev/null || true
    
    # 构建和启动服务
    echo -e "${BLUE}构建和启动前端服务...${NC}"
    if [ "$with_nginx" = "true" ]; then
        docker-compose -f docker-compose.prod-frontend.yml --profile with-nginx up -d --build
    else
        docker-compose -f docker-compose.prod-frontend.yml up -d --build
    fi
    
    # 等待服务就绪
    wait_for_frontend
    
    echo -e "${GREEN}✅ 前端服务部署完成${NC}"
    show_frontend_info
}

# 等待后端服务就绪
wait_for_backend() {
    echo -e "${YELLOW}⏳ 等待后端服务就绪...${NC}"
    
    timeout=120
    while [ $timeout -gt 0 ]; do
        if curl -f http://localhost:8000/health &>/dev/null; then
            echo -e "${GREEN}✅ 后端服务就绪${NC}"
            return 0
        fi
        sleep 3
        timeout=$((timeout-3))
    done
    
    echo -e "${RED}❌ 后端服务启动超时${NC}"
    exit 1
}

# 等待前端服务就绪
wait_for_frontend() {
    echo -e "${YELLOW}⏳ 等待前端服务就绪...${NC}"
    
    timeout=120
    while [ $timeout -gt 0 ]; do
        if curl -f http://localhost:3010 &>/dev/null; then
            echo -e "${GREEN}✅ 前端服务就绪${NC}"
            return 0
        fi
        sleep 3
        timeout=$((timeout-3))
    done
    
    echo -e "${RED}❌ 前端服务启动超时${NC}"
    exit 1
}

# 显示后端服务信息
show_backend_info() {
    echo ""
    echo -e "${PURPLE}📋 后端服务信息:${NC}"
    echo -e "  后端API: ${YELLOW}http://localhost:8000${NC}"
    echo -e "  API文档: ${YELLOW}http://localhost:8000/docs${NC}"
    echo -e "  MongoDB: ${YELLOW}mongodb://localhost:27017${NC}"
    echo -e "  健康检查: ${YELLOW}http://localhost:8000/health${NC}"
    echo ""
    echo -e "${PURPLE}🐳 容器状态:${NC}"
    docker-compose -f docker-compose.prod-backend.yml ps
}

# 显示前端服务信息
show_frontend_info() {
    echo ""
    echo -e "${PURPLE}📋 前端服务信息:${NC}"
    echo -e "  前端应用: ${YELLOW}http://localhost:3010${NC}"
    echo -e "  后端API: ${YELLOW}${BACKEND_API_URL:-http://your-backend-server.com:8000}${NC}"
    echo ""
    echo -e "${PURPLE}🐳 容器状态:${NC}"
    docker-compose -f docker-compose.prod-frontend.yml ps
}

# 停止服务
stop_services() {
    local service_type=$1
    
    case $service_type in
        "backend")
            echo -e "${YELLOW}🛑 停止后端服务...${NC}"
            docker-compose -f docker-compose.prod-backend.yml down
            ;;
        "frontend")
            echo -e "${YELLOW}🛑 停止前端服务...${NC}"
            docker-compose -f docker-compose.prod-frontend.yml down
            ;;
        *)
            echo -e "${YELLOW}🛑 停止所有服务...${NC}"
            docker-compose -f docker-compose.prod-backend.yml down 2>/dev/null || true
            docker-compose -f docker-compose.prod-frontend.yml down 2>/dev/null || true
            ;;
    esac
    
    echo -e "${GREEN}✅ 服务已停止${NC}"
}

# 查看服务状态
show_status() {
    local service_type=$1
    
    echo -e "${BLUE}📊 服务状态:${NC}"
    
    case $service_type in
        "backend")
            docker-compose -f docker-compose.prod-backend.yml ps
            ;;
        "frontend")
            docker-compose -f docker-compose.prod-frontend.yml ps
            ;;
        *)
            echo -e "${CYAN}后端服务:${NC}"
            docker-compose -f docker-compose.prod-backend.yml ps 2>/dev/null || echo "后端服务未运行"
            echo ""
            echo -e "${CYAN}前端服务:${NC}"
            docker-compose -f docker-compose.prod-frontend.yml ps 2>/dev/null || echo "前端服务未运行"
            ;;
    esac
}

# 查看日志
show_logs() {
    local service_type=$1
    local service_name=$2
    
    case $service_type in
        "backend")
            if [ -n "$service_name" ]; then
                docker-compose -f docker-compose.prod-backend.yml logs -f "$service_name"
            else
                docker-compose -f docker-compose.prod-backend.yml logs -f
            fi
            ;;
        "frontend")
            if [ -n "$service_name" ]; then
                docker-compose -f docker-compose.prod-frontend.yml logs -f "$service_name"
            else
                docker-compose -f docker-compose.prod-frontend.yml logs -f
            fi
            ;;
        *)
            echo -e "${RED}❌ 请指定服务类型: backend 或 frontend${NC}"
            exit 1
            ;;
    esac
}

# 解析命令行参数
parse_args() {
    COMMAND=""
    WITH_NGINX=false
    ENV_FILE=".env.prod"
    
    while [[ $# -gt 0 ]]; do
        case $1 in
            backend|frontend|stop|status|logs)
                COMMAND=$1
                shift
                ;;
            --with-nginx)
                WITH_NGINX=true
                shift
                ;;
            --env-file)
                ENV_FILE="$2"
                shift 2
                ;;
            -h|--help)
                show_help
                exit 0
                ;;
            *)
                echo -e "${RED}❌ 未知参数: $1${NC}"
                show_help
                exit 1
                ;;
        esac
    done
    
    if [ -z "$COMMAND" ]; then
        show_help
        exit 1
    fi
}

# 主函数
main() {
    parse_args "$@"
    
    check_docker
    
    case $COMMAND in
        "backend")
            check_env_file "$ENV_FILE"
            deploy_backend "$WITH_NGINX"
            ;;
        "frontend")
            check_env_file "$ENV_FILE"
            deploy_frontend "$WITH_NGINX"
            ;;
        "stop")
            stop_services "${2:-}"
            ;;
        "status")
            show_status "${2:-}"
            ;;
        "logs")
            show_logs "${2:-}" "${3:-}"
            ;;
        *)
            echo -e "${RED}❌ 未知命令: $COMMAND${NC}"
            show_help
            exit 1
            ;;
    esac
}

# 运行主函数
main "$@"
