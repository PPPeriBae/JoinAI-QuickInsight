#!/bin/bash

# 持久卷部署脚本
# 代码和容器分离的部署方式

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

echo -e "${GREEN}🚀 启动JoinAI持久卷部署环境...${NC}"

# 检查Docker是否运行
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker daemon未运行，请先启动Docker${NC}"
    exit 1
fi

# 停止并删除现有容器（如果存在）
if docker ps -a --format 'table {{.Names}}' | grep -q "joinai-persistent"; then
    echo -e "${YELLOW}🔄 停止现有持久卷容器...${NC}"
    docker stop joinai-persistent > /dev/null 2>&1 || true
    docker rm joinai-persistent > /dev/null 2>&1 || true
fi

# 创建必要的目录
echo -e "${BLUE}📁 创建目录结构...${NC}"
mkdir -p ./logs
mkdir -p ./persistent-data
chmod 755 ./logs ./persistent-data

# 构建持久卷镜像
echo -e "${YELLOW}🔨 构建持久卷镜像...${NC}"
docker build -f Dockerfile.persistent -t joinai-vibe-coding:persistent . || {
    echo -e "${RED}❌ 镜像构建失败${NC}"
    exit 1
}

# 获取当前目录的绝对路径
CURRENT_DIR=$(pwd)

echo -e "${GREEN}📁 挂载点配置:${NC}"
echo -e "  代码目录: ${CURRENT_DIR} -> /usr/src/app"
echo -e "  日志目录: ${CURRENT_DIR}/logs -> /usr/src/app/logs"
echo -e "  数据目录: ${CURRENT_DIR}/persistent-data -> /var/lib/app"

# 启动持久卷容器
echo -e "${BLUE}🚀 启动持久卷容器...${NC}"
docker run -d \
    --name joinai-persistent \
    -p 3010:3010 \
    -v "${CURRENT_DIR}:/usr/src/app" \
    -v "${CURRENT_DIR}/logs:/usr/src/app/logs" \
    -v "${CURRENT_DIR}/persistent-data:/var/lib/app" \
    -v /usr/src/app/node_modules \
    -e NODE_ENV=production \
    -e CUSTOM_BASE_URL=https://your-api-endpoint.com/v1 \
    -e CUSTOM_API_KEY=your-api-key-here \
    -e CUSTOM_MODEL_NAME=your-model-name \
    --restart=unless-stopped \
    --log-driver=json-file \
    --log-opt max-size=100m \
    --log-opt max-file=3 \
    --memory=2g \
    --cpus=2.0 \
    joinai-vibe-coding:persistent

# 等待容器启动
echo -e "${YELLOW}⏳ 等待容器启动...${NC}"
sleep 10

# 检查容器状态
if docker ps --format 'table {{.Names}}\t{{.Status}}' | grep -q "joinai-persistent.*Up"; then
    echo -e "${GREEN}✅ 持久卷部署成功！${NC}"
    echo -e "${GREEN}🌐 访问地址: http://localhost:3010${NC}"
    
    # 显示容器信息
    echo ""
    echo -e "${BLUE}📊 容器信息:${NC}"
    docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}' | grep joinai-persistent
    
    # 显示资源使用
    echo ""
    echo -e "${BLUE}💾 资源使用:${NC}"
    docker stats joinai-persistent --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}'
    
else
    echo -e "${RED}❌ 容器启动失败${NC}"
    echo -e "${YELLOW}查看错误日志:${NC}"
    docker logs joinai-persistent
    exit 1
fi

echo ""
echo -e "${GREEN}🔧 持久卷管理命令:${NC}"
echo -e "  进入容器: ${YELLOW}docker exec -it joinai-persistent sh${NC}"
echo -e "  查看容器内日志: ${YELLOW}docker exec -it joinai-persistent tail -f /usr/src/app/logs/app.log${NC}"
echo -e "  查看容器内日志目录: ${YELLOW}docker exec -it joinai-persistent ls -la /usr/src/app/logs/${NC}"
echo -e "  查看宿主机日志: ${YELLOW}ls -la ./logs/${NC}"
echo -e "  容器状态: ${YELLOW}docker ps | grep joinai-persistent${NC}"
echo -e "  资源监控: ${YELLOW}docker stats joinai-persistent${NC}"
echo -e "  健康检查: ${YELLOW}docker inspect --format='{{.State.Health.Status}}' joinai-persistent${NC}"

echo ""
echo -e "${PURPLE}📋 日志路径确认:${NC}"
echo -e "  容器内主日志目录: ${YELLOW}/usr/src/app/logs/${NC}"
echo -e "  容器内备用日志目录: ${YELLOW}/var/log/app/${NC}"
echo -e "  宿主机日志目录: ${YELLOW}$(pwd)/logs/${NC}"

echo ""
echo -e "${BLUE}🔍 验证日志配置:${NC}"
echo -e "  验证脚本: ${YELLOW}./scripts/verify-persistent-logs.sh${NC}"
echo -e "  实时监控: ${YELLOW}./scripts/monitor-persistent.sh${NC}"

# 创建快速日志查看脚本
cat > ./quick-persistent-logs.sh << 'EOF'
#!/bin/bash
# 持久卷快速日志查看脚本

CONTAINER_NAME="joinai-persistent"

case "$1" in
    "inside")
        echo "=== 容器内日志目录 ==="
        docker exec -it "$CONTAINER_NAME" ls -la /usr/src/app/logs/
        ;;
    "app")
        echo "=== 容器内应用日志 ==="
        docker exec -it "$CONTAINER_NAME" tail -f /usr/src/app/logs/app.log
        ;;
    "error")
        echo "=== 容器内错误日志 ==="
        docker exec -it "$CONTAINER_NAME" tail -f /usr/src/app/logs/error.log
        ;;
    "host")
        echo "=== 宿主机日志目录 ==="
        ls -la ./logs/
        ;;
    "test")
        echo "=== 测试日志写入 ==="
        docker exec "$CONTAINER_NAME" sh -c "echo 'Test log at $(date)' >> /usr/src/app/logs/test.log"
        echo "容器内写入完成，检查宿主机:"
        if [ -f "./logs/test.log" ]; then
            echo "✅ 宿主机可见: $(tail -1 ./logs/test.log)"
        else
            echo "❌ 宿主机不可见"
        fi
        ;;
    "enter")
        echo "=== 进入容器 ==="
        docker exec -it "$CONTAINER_NAME" sh
        ;;
    *)
        echo "用法: $0 {inside|app|error|host|test|enter}"
        echo ""
        echo "  inside - 查看容器内日志目录"
        echo "  app    - 查看容器内应用日志"
        echo "  error  - 查看容器内错误日志"
        echo "  host   - 查看宿主机日志目录"
        echo "  test   - 测试日志写入同步"
        echo "  enter  - 进入容器"
        ;;
esac
EOF

chmod +x ./quick-persistent-logs.sh

echo ""
echo -e "${GREEN}🎯 快速操作命令:${NC}"
echo -e "  ${YELLOW}./quick-persistent-logs.sh inside${NC}  - 查看容器内日志目录"
echo -e "  ${YELLOW}./quick-persistent-logs.sh app${NC}    - 查看应用日志"
echo -e "  ${YELLOW}./quick-persistent-logs.sh test${NC}   - 测试日志同步"
echo -e "  ${YELLOW}./quick-persistent-logs.sh enter${NC}  - 进入容器"

echo ""
echo -e "${GREEN}✨ 持久卷部署完成！代码和日志已完全分离。${NC}"
