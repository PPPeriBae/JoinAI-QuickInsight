#!/bin/bash

# 停止开发环境Docker容器脚本

set -e

# 颜色输出
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m' # No Color

echo -e "${YELLOW}🛑 停止JoinAI开发环境...${NC}"

# 停止并删除开发容器
if docker ps -a --format 'table {{.Names}}' | grep -q "joinai-dev"; then
    echo -e "${YELLOW}🔄 停止开发容器...${NC}"
    docker stop joinai-dev > /dev/null 2>&1 || true
    docker rm joinai-dev > /dev/null 2>&1 || true
    echo -e "${GREEN}✅ 开发环境已停止${NC}"
else
    echo -e "${YELLOW}ℹ️  没有运行的开发容器${NC}"
fi

# 清理Docker Compose资源（如果存在）
if docker-compose -f docker-compose.dev.yml ps -q > /dev/null 2>&1; then
    echo -e "${YELLOW}🧹 清理Docker Compose资源...${NC}"
    docker-compose -f docker-compose.dev.yml down > /dev/null 2>&1 || true
fi

echo -e "${GREEN}🎉 清理完成！${NC}"
