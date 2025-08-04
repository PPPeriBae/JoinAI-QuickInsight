#!/bin/bash

# JoinAI Vibe Coding - 使用现有镜像的开发环境启动脚本
# 基于你已经构建好的镜像

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

echo -e "${GREEN}🚀 启动JoinAI Vibe Coding (使用现有镜像)${NC}"
echo -e "${BLUE}无认证会话管理版本 v4.0.0 - 现有镜像架构${NC}"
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
    
    echo -e "${GREEN}✅ Docker环境检查通过${NC}"
}

# 检查现有镜像
check_images() {
    echo -e "${YELLOW}🔍 检查现有镜像...${NC}"
    
    if ! docker image inspect joinai-vibe-coding:ubuntu &>/dev/null; then
        echo -e "${RED}❌ 后端镜像 joinai-vibe-coding:ubuntu 不存在${NC}"
        echo -e "${YELLOW}请先构建后端镜像或使用其他启动脚本${NC}"
        exit 1
    fi
    
    if ! docker image inspect joinai-vibe-coding:ubuntu-x86 &>/dev/null; then
        echo -e "${RED}❌ 前端镜像 joinai-vibe-coding:ubuntu-x86 不存在${NC}"
        echo -e "${YELLOW}请先构建前端镜像或使用其他启动脚本${NC}"
        exit 1
    fi
    
    if ! docker image inspect mongo:7.0 &>/dev/null; then
        echo -e "${RED}❌ MongoDB镜像 mongo:7.0 不存在${NC}"
        echo -e "${YELLOW}请先拉取MongoDB镜像${NC}"
        exit 1
    fi
    
    echo -e "${GREEN}✅ 所有必需镜像都存在${NC}"
}

# 检查环境变量
check_env() {
    echo -e "${YELLOW}🔍 检查环境变量...${NC}"
    
    if [ ! -f "backend/.env" ]; then
        echo -e "${YELLOW}⚠️  backend/.env文件不存在，将使用默认配置${NC}"
    else
        echo -e "${GREEN}✅ 发现backend/.env配置文件${NC}"
    fi
    
    echo -e "${GREEN}✅ 环境变量检查完成${NC}"
}

# 启动服务
start_services() {
    echo -e "${YELLOW}🏗️  启动现有镜像开发环境...${NC}"
    
    # 停止现有服务
    echo -e "${BLUE}停止现有服务...${NC}"
    docker-compose -f docker-compose.existing.yml down --remove-orphans 2>/dev/null || true
    
    # 启动服务
    echo -e "${BLUE}启动服务...${NC}"
    docker-compose -f docker-compose.existing.yml up -d
    
    echo -e "${GREEN}✅ 服务启动完成${NC}"
}

# 等待服务就绪
wait_for_services() {
    echo -e "${YELLOW}⏳ 等待服务就绪...${NC}"
    
    # 等待MongoDB
    echo -e "${CYAN}等待MongoDB启动...${NC}"
    timeout=60
    while [ $timeout -gt 0 ]; do
        if docker-compose -f docker-compose.existing.yml exec -T mongodb mongosh --eval "db.adminCommand('ping')" &>/dev/null; then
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
    
    # 等待后端API
    echo -e "${CYAN}等待后端API启动...${NC}"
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
    
    # 等待前端应用
    echo -e "${CYAN}等待前端应用启动...${NC}"
    timeout=90
    while [ $timeout -gt 0 ]; do
        if curl -f http://localhost:3010 &>/dev/null; then
            echo -e "${GREEN}✅ 前端应用就绪${NC}"
            break
        fi
        sleep 3
        timeout=$((timeout-3))
    done
    
    if [ $timeout -le 0 ]; then
        echo -e "${YELLOW}⚠️  前端应用启动可能需要更多时间${NC}"
    fi
}

# 显示服务状态
show_status() {
    echo ""
    echo -e "${GREEN}📊 服务状态:${NC}"
    docker-compose -f docker-compose.existing.yml ps
}

# 显示使用信息
show_usage() {
    echo ""
    echo -e "${GREEN}🎉 现有镜像开发环境启动完成！${NC}"
    echo ""
    echo -e "${PURPLE}📋 服务信息:${NC}"
    echo -e "  前端应用: ${YELLOW}http://localhost:3010${NC}"
    echo -e "  后端API: ${YELLOW}http://localhost:8000${NC}"
    echo -e "  API文档: ${YELLOW}http://localhost:8000/docs${NC}"
    echo -e "  MongoDB: ${YELLOW}mongodb://admin:password123@localhost:27017${NC}"
    echo ""
    echo -e "${PURPLE}🐳 容器信息:${NC}"
    echo -e "  MongoDB容器: ${CYAN}joinai-existing-mongodb${NC}"
    echo -e "  后端容器: ${CYAN}joinai-existing-backend${NC}"
    echo -e "  前端容器: ${CYAN}joinai-existing-frontend${NC}"
    echo ""
    echo -e "${PURPLE}🔧 开发特性:${NC}"
    echo -e "  ✅ 使用现有构建好的镜像，启动快"
    echo -e "  ✅ 前端代码热重载 (源代码挂载)"
    echo -e "  ✅ 后端代码热重载 (源代码挂载)"
    echo -e "  ✅ MongoDB数据持久化"
    echo -e "  ✅ 3容器独立架构"
    echo ""
    echo -e "${PURPLE}📊 管理命令:${NC}"
    echo -e "  查看日志: ${YELLOW}./dev-existing.sh logs [mongodb|backend|frontend]${NC}"
    echo -e "  查看状态: ${YELLOW}./dev-existing.sh status${NC}"
    echo -e "  停止服务: ${YELLOW}./dev-existing.sh stop${NC}"
    echo -e "  重启服务: ${YELLOW}./dev-existing.sh restart${NC}"
    echo -e "  进入容器: ${YELLOW}./dev-existing.sh shell [mongodb|backend|frontend]${NC}"
    echo ""
    echo -e "${GREEN}现有镜像开发环境已就绪，代码修改将自动重载！${NC}"
}

# 查看日志
show_logs() {
    local service=${1:-}
    if [ -n "$service" ]; then
        echo -e "${YELLOW}📋 查看${service}服务日志...${NC}"
        docker-compose -f docker-compose.existing.yml logs -f "$service"
    else
        echo -e "${YELLOW}📋 查看所有服务日志...${NC}"
        docker-compose -f docker-compose.existing.yml logs -f
    fi
}

# 进入容器shell
enter_shell() {
    local service=${1:-backend}
    case $service in
        "mongodb"|"mongo")
            echo -e "${YELLOW}🐚 进入MongoDB容器...${NC}"
            docker exec -it joinai-existing-mongodb mongosh -u admin -p password123 --authenticationDatabase admin
            ;;
        "backend"|"api")
            echo -e "${YELLOW}🐚 进入后端容器...${NC}"
            docker exec -it joinai-existing-backend bash
            ;;
        "frontend"|"web")
            echo -e "${YELLOW}🐚 进入前端容器...${NC}"
            docker exec -it joinai-existing-frontend bash
            ;;
        *)
            echo -e "${RED}❌ 未知服务: $service${NC}"
            echo -e "${BLUE}可用服务: mongodb, backend, frontend${NC}"
            exit 1
            ;;
    esac
}

# 停止服务
stop_services() {
    echo -e "${YELLOW}🛑 停止现有镜像开发环境...${NC}"
    docker-compose -f docker-compose.existing.yml down
    echo -e "${GREEN}✅ 服务已停止${NC}"
}

# 重启服务
restart_services() {
    echo -e "${YELLOW}🔄 重启现有镜像开发环境...${NC}"
    docker-compose -f docker-compose.existing.yml restart
    echo -e "${GREEN}✅ 服务已重启${NC}"
}

# 主函数
main() {
    check_docker
    check_images
    check_env
    start_services
    wait_for_services
    show_status
    show_usage
}

# 处理命令行参数
case "${1:-start}" in
    "start")
        main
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
        show_logs "${2:-}"
        ;;
    "shell")
        enter_shell "${2:-backend}"
        ;;
    *)
        echo "用法: $0 {start|stop|restart|status|logs|shell}"
        echo ""
        echo "  start           - 启动现有镜像开发环境 (默认)"
        echo "  stop            - 停止所有服务"
        echo "  restart         - 重启所有服务"
        echo "  status          - 查看服务状态"
        echo "  logs [service]  - 查看日志 (可选指定服务)"
        echo "  shell [service] - 进入容器shell (mongodb|backend|frontend)"
        echo ""
        echo "示例:"
        echo "  $0 start                    # 启动现有镜像开发环境"
        echo "  $0 logs backend             # 查看后端日志"
        echo "  $0 shell frontend           # 进入前端容器"
        exit 1
        ;;
esac
