#!/bin/bash

# JoinAI Vibe Coding 前后端分离部署脚本

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

# 配置
COMPOSE_FILE="docker-compose.yml"
ENV_FILE=".env"

echo -e "${GREEN}🚀 JoinAI Vibe Coding 前后端分离部署${NC}"
echo -e "${BLUE}版本: v3.0.0${NC}"
echo ""

# 检查Docker和Docker Compose
check_dependencies() {
    echo -e "${YELLOW}🔍 检查依赖...${NC}"
    
    if ! command -v docker &> /dev/null; then
        echo -e "${RED}❌ Docker未安装，请先安装Docker${NC}"
        exit 1
    fi
    
    if ! command -v docker-compose &> /dev/null && ! docker compose version &> /dev/null; then
        echo -e "${RED}❌ Docker Compose未安装，请先安装Docker Compose${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ 依赖检查通过${NC}"
}

# 检查环境变量
check_env() {
    echo -e "${YELLOW}🔧 检查环境变量...${NC}"
    
    if [ ! -f "$ENV_FILE" ]; then
        echo -e "${YELLOW}⚠️  .env文件不存在，创建默认配置...${NC}"
        cat > "$ENV_FILE" << EOF
# AI模型配置 (必须配置)
CUSTOM_API_KEY=your-ai-api-key-here
CUSTOM_BASE_URL=https://api.deepseek.com/v1
CUSTOM_MODEL_NAME=deepseek-chat

# JWT密钥 (生产环境请修改)
JWT_SECRET_KEY=$(openssl rand -base64 32)

# MongoDB配置 (可选，使用默认值)
MONGO_ROOT_USERNAME=admin
MONGO_ROOT_PASSWORD=password123
EOF
        echo -e "${YELLOW}请编辑 .env 文件配置必要的环境变量${NC}"
        echo -e "${YELLOW}特别是 CUSTOM_API_KEY 必须配置正确的AI模型API密钥${NC}"
        read -p "按回车键继续..."
    fi
    
    # 检查关键环境变量
    source "$ENV_FILE"
    if [ -z "$CUSTOM_API_KEY" ] || [ "$CUSTOM_API_KEY" = "your-ai-api-key-here" ]; then
        echo -e "${RED}❌ 请在 .env 文件中配置正确的 CUSTOM_API_KEY${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ 环境变量检查通过${NC}"
}

# 构建和启动服务
deploy_services() {
    echo -e "${YELLOW}🏗️  构建和启动服务...${NC}"
    
    # 停止现有服务
    echo -e "${BLUE}停止现有服务...${NC}"
    docker-compose -f "$COMPOSE_FILE" down --remove-orphans
    
    # 构建镜像
    echo -e "${BLUE}构建Docker镜像...${NC}"
    docker-compose -f "$COMPOSE_FILE" build --no-cache
    
    # 启动服务
    echo -e "${BLUE}启动服务...${NC}"
    docker-compose -f "$COMPOSE_FILE" up -d
    
    echo -e "${GREEN}✅ 服务启动完成${NC}"
}

# 等待服务就绪
wait_for_services() {
    echo -e "${YELLOW}⏳ 等待服务就绪...${NC}"
    
    # 等待MongoDB
    echo -e "${BLUE}等待MongoDB启动...${NC}"
    timeout=60
    while [ $timeout -gt 0 ]; do
        if docker-compose -f "$COMPOSE_FILE" exec -T mongodb mongosh --eval "db.adminCommand('ping')" &>/dev/null; then
            echo -e "${GREEN}✅ MongoDB就绪${NC}"
            break
        fi
        sleep 2
        timeout=$((timeout-2))
    done
    
    if [ $timeout -le 0 ]; then
        echo -e "${RED}❌ MongoDB启动超时${NC}"
        exit 1
    fi
    
    # 等待后端
    echo -e "${BLUE}等待后端API启动...${NC}"
    timeout=60
    while [ $timeout -gt 0 ]; do
        if curl -f http://localhost:8000/health &>/dev/null; then
            echo -e "${GREEN}✅ 后端API就绪${NC}"
            break
        fi
        sleep 2
        timeout=$((timeout-2))
    done
    
    if [ $timeout -le 0 ]; then
        echo -e "${RED}❌ 后端API启动超时${NC}"
        exit 1
    fi
    
    # 等待前端
    echo -e "${BLUE}等待前端应用启动...${NC}"
    timeout=60
    while [ $timeout -gt 0 ]; do
        if curl -f http://localhost:3010 &>/dev/null; then
            echo -e "${GREEN}✅ 前端应用就绪${NC}"
            break
        fi
        sleep 2
        timeout=$((timeout-2))
    done
    
    if [ $timeout -le 0 ]; then
        echo -e "${RED}❌ 前端应用启动超时${NC}"
        exit 1
    fi
}

# 显示部署信息
show_info() {
    echo ""
    echo -e "${GREEN}🎉 部署完成！${NC}"
    echo ""
    echo -e "${PURPLE}📋 服务信息:${NC}"
    echo -e "  前端应用: ${YELLOW}http://localhost:3010${NC}"
    echo -e "  后端API: ${YELLOW}http://localhost:8000${NC}"
    echo -e "  API文档: ${YELLOW}http://localhost:8000/docs${NC}"
    echo -e "  MongoDB: ${YELLOW}mongodb://localhost:27017${NC}"
    echo ""
    echo -e "${PURPLE}🔧 管理命令:${NC}"
    echo -e "  查看日志: ${YELLOW}docker-compose logs -f${NC}"
    echo -e "  停止服务: ${YELLOW}docker-compose down${NC}"
    echo -e "  重启服务: ${YELLOW}docker-compose restart${NC}"
    echo -e "  查看状态: ${YELLOW}docker-compose ps${NC}"
    echo ""
    echo -e "${PURPLE}📊 服务状态:${NC}"
    docker-compose -f "$COMPOSE_FILE" ps
}

# 主函数
main() {
    check_dependencies
    check_env
    deploy_services
    wait_for_services
    show_info
}

# 处理命令行参数
case "${1:-deploy}" in
    "deploy")
        main
        ;;
    "stop")
        echo -e "${YELLOW}🛑 停止所有服务...${NC}"
        docker-compose -f "$COMPOSE_FILE" down
        echo -e "${GREEN}✅ 服务已停止${NC}"
        ;;
    "restart")
        echo -e "${YELLOW}🔄 重启所有服务...${NC}"
        docker-compose -f "$COMPOSE_FILE" restart
        echo -e "${GREEN}✅ 服务已重启${NC}"
        ;;
    "logs")
        docker-compose -f "$COMPOSE_FILE" logs -f
        ;;
    "status")
        docker-compose -f "$COMPOSE_FILE" ps
        ;;
    *)
        echo "用法: $0 {deploy|stop|restart|logs|status}"
        echo ""
        echo "  deploy  - 部署所有服务 (默认)"
        echo "  stop    - 停止所有服务"
        echo "  restart - 重启所有服务"
        echo "  logs    - 查看服务日志"
        echo "  status  - 查看服务状态"
        exit 1
        ;;
esac
