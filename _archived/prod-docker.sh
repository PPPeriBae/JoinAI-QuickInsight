#!/bin/bash

# 生产环境Docker启动脚本
# 优化的日志管理和监控

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 启动JoinAI生产环境...${NC}"

# 检查Docker是否运行
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker daemon未运行，请先启动Docker${NC}"
    exit 1
fi

# 停止并删除现有容器（如果存在）
if docker ps -a --format 'table {{.Names}}' | grep -q "joinai-prod"; then
    echo -e "${YELLOW}🔄 停止现有生产容器...${NC}"
    docker stop joinai-prod > /dev/null 2>&1 || true
    docker rm joinai-prod > /dev/null 2>&1 || true
fi

# 创建日志目录
echo -e "${BLUE}📁 创建日志目录...${NC}"
mkdir -p ./logs
chmod 755 ./logs

# 构建生产镜像
echo -e "${YELLOW}🔨 构建生产镜像...${NC}"
docker build -f Dockerfile.prod -t joinai-vibe-coding:prod . || {
    echo -e "${RED}❌ 镜像构建失败${NC}"
    exit 1
}

# 获取当前目录的绝对路径
CURRENT_DIR=$(pwd)

echo -e "${GREEN}📁 日志目录: ${CURRENT_DIR}/logs${NC}"

# 启动生产容器
echo -e "${BLUE}🚀 启动生产容器...${NC}"
docker run -d \
    --name joinai-prod \
    -p 3010:3010 \
    -v "${CURRENT_DIR}/logs:/usr/src/app/logs" \
    -v "${CURRENT_DIR}/logs:/var/log/app" \
    -e NODE_ENV=production \
    -e CUSTOM_BASE_URL=https://your-api-endpoint.com/v1 \
    -e CUSTOM_API_KEY=your-api-key-here \
    -e CUSTOM_MODEL_NAME=your-model-name \
    --restart=unless-stopped \
    --log-driver=json-file \
    --log-opt max-size=100m \
    --log-opt max-file=3 \
    --memory=1g \
    --cpus=1.0 \
    joinai-vibe-coding:prod

# 等待容器启动
echo -e "${YELLOW}⏳ 等待容器启动...${NC}"
sleep 5

# 检查容器状态
if docker ps --format 'table {{.Names}}\t{{.Status}}' | grep -q "joinai-prod.*Up"; then
    echo -e "${GREEN}✅ 生产环境启动成功！${NC}"
    echo -e "${GREEN}🌐 访问地址: http://localhost:3010${NC}"
    
    # 显示容器信息
    echo ""
    echo -e "${BLUE}📊 容器信息:${NC}"
    docker ps --format 'table {{.Names}}\t{{.Status}}\t{{.Ports}}' | grep joinai-prod
    
    # 显示资源使用
    echo ""
    echo -e "${BLUE}💾 资源使用:${NC}"
    docker stats joinai-prod --no-stream --format 'table {{.Name}}\t{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}'
    
else
    echo -e "${RED}❌ 容器启动失败${NC}"
    echo -e "${YELLOW}查看错误日志:${NC}"
    docker logs joinai-prod
    exit 1
fi

echo ""
echo -e "${GREEN}🔧 生产环境管理命令:${NC}"
echo -e "  查看Docker日志: ${YELLOW}docker logs -f joinai-prod${NC}"
echo -e "  查看应用日志: ${YELLOW}tail -f ./logs/app.log${NC}"
echo -e "  查看错误日志: ${YELLOW}tail -f ./logs/error.log${NC}"
echo -e "  进入容器: ${YELLOW}docker exec -it joinai-prod sh${NC}"
echo -e "  容器状态: ${YELLOW}docker ps | grep joinai-prod${NC}"
echo -e "  资源监控: ${YELLOW}docker stats joinai-prod${NC}"
echo -e "  健康检查: ${YELLOW}docker inspect --format='{{.State.Health.Status}}' joinai-prod${NC}"
echo -e "  停止容器: ${YELLOW}docker stop joinai-prod${NC}"
echo -e "  重启容器: ${YELLOW}docker restart joinai-prod${NC}"

echo ""
echo -e "${GREEN}📋 日志管理:${NC}"
echo -e "  实时日志: ${YELLOW}./scripts/monitor-logs.sh${NC}"
echo -e "  日志分析: ${YELLOW}./scripts/analyze-logs.sh${NC}"
echo -e "  日志清理: ${YELLOW}./scripts/cleanup-logs.sh${NC}"

echo ""
echo -e "${BLUE}🔍 容器内部日志路径:${NC}"
echo -e "  应用日志: ${YELLOW}/usr/src/app/logs/app.log${NC}"
echo -e "  错误日志: ${YELLOW}/usr/src/app/logs/error.log${NC}"
echo -e "  进程输出: ${YELLOW}/proc/1/fd/1${NC} (stdout)"
echo -e "  进程错误: ${YELLOW}/proc/1/fd/2${NC} (stderr)"

# 创建快速访问脚本
cat > ./quick-logs.sh << 'EOF'
#!/bin/bash
# 快速查看日志脚本

case "$1" in
    "docker")
        echo "=== Docker日志 ==="
        docker logs -f --tail=50 joinai-prod
        ;;
    "app")
        echo "=== 应用日志 ==="
        tail -f ./logs/app.log
        ;;
    "error")
        echo "=== 错误日志 ==="
        tail -f ./logs/error.log
        ;;
    "inside")
        echo "=== 容器内部日志 ==="
        docker exec -it joinai-prod sh -c "tail -f /proc/1/fd/1"
        ;;
    "health")
        echo "=== 健康检查 ==="
        docker inspect --format='{{.State.Health.Status}}' joinai-prod
        curl -f http://localhost:3010/api/health || echo "健康检查失败"
        ;;
    "stats")
        echo "=== 资源统计 ==="
        docker stats joinai-prod --no-stream
        ;;
    *)
        echo "用法: $0 {docker|app|error|inside|health|stats}"
        echo ""
        echo "  docker  - 查看Docker管理的日志"
        echo "  app     - 查看应用日志文件"
        echo "  error   - 查看错误日志文件"
        echo "  inside  - 查看容器内部进程输出"
        echo "  health  - 检查应用健康状态"
        echo "  stats   - 查看容器资源使用"
        ;;
esac
EOF

chmod +x ./quick-logs.sh

echo ""
echo -e "${GREEN}🎯 快速日志查看:${NC}"
echo -e "  ${YELLOW}./quick-logs.sh docker${NC}  - Docker日志"
echo -e "  ${YELLOW}./quick-logs.sh app${NC}    - 应用日志"
echo -e "  ${YELLOW}./quick-logs.sh error${NC}  - 错误日志"
echo -e "  ${YELLOW}./quick-logs.sh inside${NC} - 容器内部日志"
echo -e "  ${YELLOW}./quick-logs.sh health${NC} - 健康检查"
echo -e "  ${YELLOW}./quick-logs.sh stats${NC}  - 资源统计"
