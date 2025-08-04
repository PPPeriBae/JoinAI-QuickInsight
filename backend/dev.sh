#!/bin/bash

# FastAPI后端开发启动脚本

set -e

# 颜色定义
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo -e "${GREEN}🚀 启动JoinAI FastAPI后端开发环境...${NC}"

# 检查Python环境
if ! command -v python3 &> /dev/null; then
    echo -e "${YELLOW}⚠️  Python3未安装，请先安装Python3${NC}"
    exit 1
fi

# 检查是否存在虚拟环境
if [ ! -d "venv" ]; then
    echo -e "${YELLOW}📦 创建Python虚拟环境...${NC}"
    python3 -m venv venv
fi

# 激活虚拟环境
echo -e "${YELLOW}🔧 激活虚拟环境...${NC}"
source venv/bin/activate

# 安装依赖
echo -e "${YELLOW}📥 安装依赖...${NC}"
pip install -r requirements.txt

# 检查环境变量文件
if [ ! -f ".env" ]; then
    echo -e "${YELLOW}📝 创建环境变量文件...${NC}"
    cp .env.example .env
    echo -e "${YELLOW}请编辑 .env 文件配置必要的环境变量${NC}"
fi

# 启动开发服务器
echo -e "${GREEN}✅ 启动开发服务器...${NC}"
echo -e "${GREEN}🌐 API地址: http://localhost:8000${NC}"
echo -e "${GREEN}📚 API文档: http://localhost:8000/docs${NC}"

python start.py
