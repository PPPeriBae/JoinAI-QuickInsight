#!/bin/bash

# JoinAI Vibe Coding 全栈开发环境启动脚本
# 使用Docker提供完整的Python + Node.js环境

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

echo -e "${GREEN}🚀 启动JoinAI Vibe Coding全栈开发环境${NC}"
echo -e "${BLUE}前后端分离版本 v3.0.0 - Docker全栈环境${NC}"
echo ""

# 检查Docker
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

# 构建和启动服务
start_services() {
    echo -e "${YELLOW}🏗️  构建和启动全栈开发环境...${NC}"
    
    # 停止现有服务
    echo -e "${BLUE}停止现有服务...${NC}"
    docker-compose -f docker-compose.fullstack.yml down --remove-orphans 2>/dev/null || true
    
    # 构建镜像
    echo -e "${BLUE}构建全栈开发镜像...${NC}"
    docker-compose -f docker-compose.fullstack.yml build --no-cache
    
    # 启动服务
    echo -e "${BLUE}启动服务...${NC}"
    docker-compose -f docker-compose.fullstack.yml up -d
    
    echo -e "${GREEN}✅ 服务启动完成${NC}"
}

# 等待服务就绪
wait_for_services() {
    echo -e "${YELLOW}⏳ 等待服务就绪...${NC}"
    
    # 等待MongoDB
    echo -e "${BLUE}等待MongoDB启动...${NC}"
    timeout=60
    while [ $timeout -gt 0 ]; do
        if docker-compose -f docker-compose.fullstack.yml exec -T mongodb mongosh --eval "db.adminCommand('ping')" &>/dev/null; then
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
    
    # 等待开发环境容器启动
    echo -e "${BLUE}等待开发环境容器启动...${NC}"
    sleep 5
    
    if docker ps --format '{{.Names}}' | grep -q "joinai-fullstack-dev"; then
        echo -e "${GREEN}✅ 开发环境容器就绪${NC}"
    else
        echo -e "${RED}❌ 开发环境容器启动失败${NC}"
        exit 1
    fi
}

# 显示使用信息
show_usage() {
    echo ""
    echo -e "${GREEN}🎉 全栈开发环境启动完成！${NC}"
    echo ""
    echo -e "${PURPLE}📋 环境信息:${NC}"
    echo -e "  开发容器: ${YELLOW}joinai-fullstack-dev${NC}"
    echo -e "  MongoDB: ${YELLOW}mongodb://admin:password123@localhost:27017${NC}"
    echo -e "  前端端口: ${YELLOW}3010${NC} (启动后可访问)"
    echo -e "  后端端口: ${YELLOW}8000${NC} (启动后可访问)"
    echo ""
    echo -e "${PURPLE}🔧 开发命令:${NC}"
    echo -e "  进入开发环境: ${YELLOW}docker exec -it joinai-fullstack-dev bash${NC}"
    echo -e "  启动前端: ${YELLOW}docker exec -it joinai-fullstack-dev npm run dev${NC}"
    echo -e "  启动后端: ${YELLOW}docker exec -it joinai-fullstack-dev bash -c 'cd backend && python start.py'${NC}"
    echo -e "  查看日志: ${YELLOW}docker-compose -f docker-compose.fullstack.yml logs -f${NC}"
    echo ""
    echo -e "${PURPLE}📊 管理命令:${NC}"
    echo -e "  停止服务: ${YELLOW}docker-compose -f docker-compose.fullstack.yml down${NC}"
    echo -e "  重启服务: ${YELLOW}docker-compose -f docker-compose.fullstack.yml restart${NC}"
    echo -e "  查看状态: ${YELLOW}docker-compose -f docker-compose.fullstack.yml ps${NC}"
    echo ""
    echo -e "${GREEN}现在你可以在容器中同时运行前端和后端服务！${NC}"
}

# 启动前端服务的便捷函数
start_frontend() {
    echo -e "${YELLOW}🎨 在容器中启动前端服务...${NC}"
    docker exec -d joinai-fullstack-dev bash -c "cd /usr/src/app && npm run dev"
    
    # 等待前端启动
    echo -e "${BLUE}等待前端服务启动...${NC}"
    timeout=30
    while [ $timeout -gt 0 ]; do
        if curl -f http://localhost:3010 &>/dev/null; then
            echo -e "${GREEN}✅ 前端服务启动成功: http://localhost:3010${NC}"
            break
        fi
        sleep 2
        timeout=$((timeout-2))
    done
    
    if [ $timeout -le 0 ]; then
        echo -e "${YELLOW}⚠️  前端服务启动可能需要更多时间，请稍后访问 http://localhost:3010${NC}"
    fi
}

# 启动后端服务的便捷函数
start_backend() {
    echo -e "${YELLOW}🔧 在容器中启动后端服务...${NC}"
    docker exec -d joinai-fullstack-dev bash -c "cd /usr/src/app/backend && python start.py"
    
    # 等待后端启动
    echo -e "${BLUE}等待后端服务启动...${NC}"
    timeout=30
    while [ $timeout -gt 0 ]; do
        if curl -f http://localhost:8000/health &>/dev/null; then
            echo -e "${GREEN}✅ 后端服务启动成功: http://localhost:8000${NC}"
            break
        fi
        sleep 2
        timeout=$((timeout-2))
    done
    
    if [ $timeout -le 0 ]; then
        echo -e "${YELLOW}⚠️  后端服务启动可能需要更多时间，请稍后访问 http://localhost:8000${NC}"
    fi
}

# 主函数
main() {
    check_docker
    start_services
    wait_for_services
    show_usage
}

# 处理命令行参数
case "${1:-start}" in
    "start")
        main
        ;;
    "frontend")
        start_frontend
        ;;
    "backend")
        start_backend
        ;;
    "both")
        start_backend
        sleep 5
        start_frontend
        echo -e "${GREEN}🎉 前后端服务都已启动！${NC}"
        echo -e "前端: ${YELLOW}http://localhost:3010${NC}"
        echo -e "后端: ${YELLOW}http://localhost:8000${NC}"
        ;;
    "stop")
        echo -e "${YELLOW}🛑 停止全栈开发环境...${NC}"
        docker-compose -f docker-compose.fullstack.yml down
        echo -e "${GREEN}✅ 服务已停止${NC}"
        ;;
    "logs")
        docker-compose -f docker-compose.fullstack.yml logs -f
        ;;
    "shell")
        echo -e "${YELLOW}🐚 进入开发环境...${NC}"
        docker exec -it joinai-fullstack-dev bash
        ;;
    *)
        echo "用法: $0 {start|frontend|backend|both|stop|logs|shell}"
        echo ""
        echo "  start    - 启动全栈开发环境 (默认)"
        echo "  frontend - 启动前端服务"
        echo "  backend  - 启动后端服务"
        echo "  both     - 启动前后端服务"
        echo "  stop     - 停止所有服务"
        echo "  logs     - 查看服务日志"
        echo "  shell    - 进入开发环境shell"
        exit 1
        ;;
esac
