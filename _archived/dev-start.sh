#!/bin/bash

# JoinAI Vibe Coding 开发环境启动脚本

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${GREEN}🚀 启动JoinAI Vibe Coding开发环境${NC}"
echo -e "${BLUE}无认证会话管理版本 v4.0.0${NC}"
echo ""

# 检查依赖
check_dependencies() {
    echo -e "${YELLOW}🔍 检查依赖...${NC}"
    
    # 检查Node.js
    if ! command -v node &> /dev/null; then
        echo -e "${RED}❌ Node.js未安装，请先安装Node.js${NC}"
        exit 1
    fi
    
    # 检查Python
    if ! command -v python3 &> /dev/null; then
        echo -e "${RED}❌ Python3未安装，请先安装Python3${NC}"
        exit 1
    fi
    
    # 检查MongoDB (可选)
    if ! command -v mongod &> /dev/null; then
        echo -e "${YELLOW}⚠️  MongoDB未安装，将使用Docker MongoDB${NC}"
    fi
    
    echo -e "${GREEN}✅ 依赖检查通过${NC}"
}

# 启动MongoDB (Docker)
start_mongodb() {
    echo -e "${YELLOW}🗄️  启动MongoDB...${NC}"
    
    # 检查是否已有MongoDB容器运行
    if docker ps --format '{{.Names}}' | grep -q "joinai-mongodb"; then
        echo -e "${GREEN}✅ MongoDB已在运行${NC}"
    else
        # 启动MongoDB容器
        docker run -d \
            --name joinai-mongodb \
            -p 27017:27017 \
            -e MONGO_INITDB_ROOT_USERNAME=admin \
            -e MONGO_INITDB_ROOT_PASSWORD=password123 \
            -e MONGO_INITDB_DATABASE=joinai-vibe-coding \
            -v joinai_mongodb_data:/data/db \
            mongo:7.0
        
        echo -e "${GREEN}✅ MongoDB启动成功${NC}"
        
        # 等待MongoDB就绪
        echo -e "${YELLOW}⏳ 等待MongoDB就绪...${NC}"
        sleep 10
    fi
}

# 启动后端
start_backend() {
    echo -e "${YELLOW}🔧 启动FastAPI后端...${NC}"
    
    cd backend
    
    # 检查虚拟环境
    if [ ! -d "venv" ]; then
        echo -e "${YELLOW}📦 创建Python虚拟环境...${NC}"
        python3 -m venv venv
    fi
    
    # 激活虚拟环境并安装依赖
    source venv/bin/activate
    pip install -r requirements.txt
    
    # 检查环境变量
    if [ ! -f ".env" ]; then
        echo -e "${YELLOW}📝 创建后端环境变量文件...${NC}"
        cp .env.example .env
        echo -e "${YELLOW}请编辑 backend/.env 文件配置AI API密钥${NC}"
    fi
    
    # 后台启动后端
    echo -e "${BLUE}启动后端服务...${NC}"
    nohup python start.py > ../logs/backend.log 2>&1 &
    BACKEND_PID=$!
    echo $BACKEND_PID > ../logs/backend.pid
    
    cd ..
    
    # 等待后端启动
    echo -e "${YELLOW}⏳ 等待后端API就绪...${NC}"
    timeout=30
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
}

# 启动前端
start_frontend() {
    echo -e "${YELLOW}🎨 启动Next.js前端...${NC}"
    
    # 安装依赖
    if [ ! -d "node_modules" ]; then
        echo -e "${YELLOW}📦 安装前端依赖...${NC}"
        npm install
    fi
    
    # 检查环境变量
    if [ ! -f ".env.local" ]; then
        echo -e "${YELLOW}📝 创建前端环境变量文件...${NC}"
        echo "NEXT_PUBLIC_API_URL=http://localhost:8000" > .env.local
    fi
    
    # 启动前端开发服务器
    echo -e "${BLUE}启动前端开发服务器...${NC}"
    npm run dev &
    FRONTEND_PID=$!
    echo $FRONTEND_PID > logs/frontend.pid
    
    # 等待前端启动
    echo -e "${YELLOW}⏳ 等待前端应用就绪...${NC}"
    timeout=30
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

# 显示信息
show_info() {
    echo ""
    echo -e "${GREEN}🎉 开发环境启动完成！${NC}"
    echo ""
    echo -e "${BLUE}📋 服务地址:${NC}"
    echo -e "  前端应用: ${YELLOW}http://localhost:3010${NC}"
    echo -e "  后端API: ${YELLOW}http://localhost:8000${NC}"
    echo -e "  API文档: ${YELLOW}http://localhost:8000/docs${NC}"
    echo -e "  MongoDB: ${YELLOW}mongodb://admin:password123@localhost:27017${NC}"
    echo ""
    echo -e "${BLUE}🔧 管理命令:${NC}"
    echo -e "  停止服务: ${YELLOW}./dev-start.sh stop${NC}"
    echo -e "  查看日志: ${YELLOW}tail -f logs/backend.log${NC}"
    echo -e "  重启后端: ${YELLOW}./dev-start.sh restart-backend${NC}"
    echo ""
    echo -e "${GREEN}开发环境已就绪，可以开始开发！${NC}"
}

# 停止服务
stop_services() {
    echo -e "${YELLOW}🛑 停止开发服务...${NC}"
    
    # 停止前端
    if [ -f "logs/frontend.pid" ]; then
        FRONTEND_PID=$(cat logs/frontend.pid)
        if kill -0 $FRONTEND_PID 2>/dev/null; then
            kill $FRONTEND_PID
            echo -e "${GREEN}✅ 前端服务已停止${NC}"
        fi
        rm -f logs/frontend.pid
    fi
    
    # 停止后端
    if [ -f "logs/backend.pid" ]; then
        BACKEND_PID=$(cat logs/backend.pid)
        if kill -0 $BACKEND_PID 2>/dev/null; then
            kill $BACKEND_PID
            echo -e "${GREEN}✅ 后端服务已停止${NC}"
        fi
        rm -f logs/backend.pid
    fi
    
    # 停止MongoDB容器
    if docker ps --format '{{.Names}}' | grep -q "joinai-mongodb"; then
        docker stop joinai-mongodb
        docker rm joinai-mongodb
        echo -e "${GREEN}✅ MongoDB已停止${NC}"
    fi
}

# 创建日志目录
mkdir -p logs

# 主函数
main() {
    check_dependencies
    start_mongodb
    start_backend
    start_frontend
    show_info
}

# 处理命令行参数
case "${1:-start}" in
    "start")
        main
        ;;
    "stop")
        stop_services
        ;;
    "restart-backend")
        echo -e "${YELLOW}🔄 重启后端服务...${NC}"
        if [ -f "logs/backend.pid" ]; then
            BACKEND_PID=$(cat logs/backend.pid)
            if kill -0 $BACKEND_PID 2>/dev/null; then
                kill $BACKEND_PID
            fi
            rm -f logs/backend.pid
        fi
        start_backend
        echo -e "${GREEN}✅ 后端服务已重启${NC}"
        ;;
    *)
        echo "用法: $0 {start|stop|restart-backend}"
        echo ""
        echo "  start           - 启动开发环境 (默认)"
        echo "  stop            - 停止所有服务"
        echo "  restart-backend - 重启后端服务"
        exit 1
        ;;
esac
