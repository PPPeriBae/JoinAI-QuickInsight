#!/bin/bash

# 启动MongoDB和FastAPI后端的脚本

set -e

echo "🚀 启动MongoDB和FastAPI后端服务..."

# 创建日志目录
mkdir -p /var/log/mongodb /var/log/supervisor

# 启动MongoDB
echo "📊 启动MongoDB..."
mongod --dbpath /data/db --logpath /var/log/mongodb/mongod.log --noauth --fork --bind_ip_all

# 等待MongoDB启动
echo "⏳ 等待MongoDB启动..."
sleep 8

# 初始化数据库
echo "🔧 初始化数据库..."
mongosh --eval "
db = db.getSiblingDB('joinai-vibe-coding');
db.createCollection('sessions');
db.createCollection('projects');
print('数据库初始化完成');
" || echo "数据库初始化跳过（可能已存在）"

# 设置环境变量
export MONGODB_URI="mongodb://localhost:27017/joinai-vibe-coding"
export SESSION_EXPIRE_DAYS="7"
export CUSTOM_BASE_URL="https://api.siliconflow.cn/v1"
export CUSTOM_API_KEY="sk-adlggdsflxrcoaqzpclvowqrevpdwxidyiiiweuzhylxuaqq"
export CUSTOM_MODEL_NAME="deepseek-ai/DeepSeek-V3"
export HOST="0.0.0.0"
export PORT="8000"
export DEBUG="true"
export ALLOWED_ORIGINS="http://localhost:3010,http://localhost:3000"

# 启动FastAPI后端
echo "🌐 启动FastAPI后端..."
cd /app
exec python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
