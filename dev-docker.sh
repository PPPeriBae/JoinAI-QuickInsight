#!/bin/bash

# 开发环境Docker启动脚本
# 实现代码和环境分离

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${GREEN}🚀 启动JoinAI开发环境...${NC}"

# 检查Docker是否运行
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker daemon未运行，请先启动Docker${NC}"
    exit 1
fi

# 停止并删除现有容器（如果存在）
if docker ps -a --format 'table {{.Names}}' | grep -q "joinai-dev"; then
    echo -e "${YELLOW}🔄 停止现有开发容器...${NC}"
    docker stop joinai-dev > /dev/null 2>&1 || true
    docker rm joinai-dev > /dev/null 2>&1 || true
fi

# 确保开发镜像存在
if ! docker images --format 'table {{.Repository}}:{{.Tag}}' | grep -q "joinai-vibe-coding:dev"; then
    echo -e "${YELLOW}🔨 构建开发镜像...${NC}"
    docker build -f Dockerfile.dev -t joinai-vibe-coding:dev .
fi

# 获取当前目录的绝对路径
CURRENT_DIR=$(pwd)

echo -e "${GREEN}📁 挂载代码目录: ${CURRENT_DIR}${NC}"

# 启动开发容器
docker run -d \
    --name joinai-dev \
    -p 3010:3010 \
    -v "${CURRENT_DIR}:/usr/src/app" \
    -v /usr/src/app/node_modules \
    -e NODE_ENV=development \
    -e CUSTOM_BASE_URL=https://api.siliconflow.cn/v1 \
    -e CUSTOM_API_KEY=sk-adlggdsflxrcoaqzpclvowqrevpdwxidyiiiweuzhylxuaqq \
    -e CUSTOM_MODEL_NAME=deepseek-ai/DeepSeek-V3 \
    joinai-vibe-coding:dev

echo -e "${GREEN}✅ 开发环境启动成功！${NC}"
echo -e "${GREEN}🌐 访问地址: http://localhost:3010${NC}"
echo -e "${YELLOW}📝 代码修改将自动同步到容器${NC}"
echo ""
echo -e "${GREEN}常用命令:${NC}"
echo -e "  查看日志: ${YELLOW}docker logs -f joinai-dev${NC}"
echo -e "  停止容器: ${YELLOW}docker stop joinai-dev${NC}"
echo -e "  进入容器: ${YELLOW}docker exec -it joinai-dev sh${NC}"
echo -e "  重启容器: ${YELLOW}docker restart joinai-dev${NC}"
