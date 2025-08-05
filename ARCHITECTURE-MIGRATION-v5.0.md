# JoinAI Vibe Coding v5.0 架构迁移方案

## 📋 项目概述

**版本**: v5.0.0  
**迁移类型**: 完全前后端分离架构  
**目标**: 提示词隔离 + 2容器部署 + 统一镜像管理  
**日期**: 2025-01-31

## 🎯 改造目标

### 核心需求
1. **提示词完全隔离**: 前端代码中完全不包含AI提示词内容
2. **完全前后端分离**: 前端纯静态化，后端包含所有业务逻辑
3. **容器化简化**: 从3容器架构改为2容器架构
4. **统一镜像部署**: 1个Docker镜像 + 2个启动脚本 + 代码挂载

### 技术要求
- 前端与AI提示词服务完全解耦
- 支持提示词的热更新（无需重启前端服务）
- 保持当前的流式AI响应功能
- 兼容现有的项目管理和会话管理功能

## 🏗️ 架构设计

### 当前架构 vs 目标架构

```
当前架构 (3容器):
┌─────────────┐  ┌─────────────┐  ┌─────────────┐
│  MongoDB    │  │  FastAPI    │  │  Next.js    │
│  Container  │  │  Backend    │  │  Frontend   │
└─────────────┘  └─────────────┘  └─────────────┘

目标架构 (2容器):
┌─────────────────────────┐  ┌─────────────┐
│     Backend Container   │  │  Frontend   │
│  ┌─────────┐ ┌────────┐ │  │  Container  │
│  │MongoDB  │ │FastAPI │ │  │             │
│  │Service  │ │Service │ │  │  Next.js    │
│  └─────────┘ └────────┘ │  │  Static     │
└─────────────────────────┘  └─────────────┘
```

### 数据流设计
```
用户操作 → Next.js Frontend → HTTP请求 → FastAPI Backend → MongoDB → AI模型
                                     ↓
                              流式响应返回 → 前端实时显示
```

## 📁 项目结构改造

### 需要删除的文件
```
joinai-vibe-coding/lib/prompts.ts                    # ❌ 提示词定义
joinai-vibe-coding/pages/api/health.js               # ❌ API Routes
joinai-vibe-coding/components/login-modal/           # ❌ 认证组件
```

### 需要创建的文件
```
joinai-vibe-coding/docker/
├── Dockerfile.unified                               # 统一基础镜像
├── docker-compose.unified.yml                      # 新的部署配置
├── supervisor/
│   └── backend.conf                                # Supervisor配置
└── scripts/
    ├── start.sh                                    # 主启动脚本
    ├── start-frontend.sh                           # 前端启动脚本
    └── start-backend.sh                            # 后端启动脚本
```

## 🐳 Docker配置

### 统一基础镜像 (Dockerfile.unified)
```dockerfile
FROM ubuntu:22.04

ENV DEBIAN_FRONTEND=noninteractive
ENV NODE_VERSION=20.x
ENV PYTHON_VERSION=3.11
ENV MONGODB_VERSION=7.0

# 安装系统依赖
RUN apt-get update && apt-get install -y \
    curl wget gnupg supervisor \
    python3.11 python3.11-pip python3.11-venv \
    && rm -rf /var/lib/apt/lists/*

# 安装Node.js
RUN curl -fsSL https://deb.nodesource.com/setup_${NODE_VERSION} | bash - \
    && apt-get install -y nodejs

# 安装MongoDB
RUN wget -qO - https://www.mongodb.org/static/pgp/server-${MONGODB_VERSION}.asc | apt-key add - \
    && echo "deb [ arch=amd64,arm64 ] https://repo.mongodb.org/apt/ubuntu jammy/mongodb-org/${MONGODB_VERSION} multiverse" | tee /etc/apt/sources.list.d/mongodb-org-${MONGODB_VERSION}.list \
    && apt-get update && apt-get install -y mongodb-org \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app
RUN mkdir -p /data/db /app/logs /app/config

COPY docker/supervisor/ /etc/supervisor/conf.d/
COPY docker/scripts/ /app/scripts/
RUN chmod +x /app/scripts/*.sh

EXPOSE 3010 8000 27017
CMD ["/app/scripts/start.sh"]
```

### Docker Compose配置
```yaml
version: '3.8'
services:
  frontend:
    image: joinai-unified:latest
    container_name: joinai-frontend
    environment:
      - SERVICE_MODE=frontend
      - NODE_ENV=development
      - PORT=3010
      - NEXT_PUBLIC_API_URL=http://backend:8000
    ports:
      - "3010:3010"
    volumes:
      - .:/app
      - /app/backend
      - /app/node_modules
      - /app/.next
    depends_on:
      - backend

  backend:
    image: joinai-unified:latest
    container_name: joinai-backend
    environment:
      - SERVICE_MODE=backend
      - MONGODB_URI=mongodb://localhost:27017/joinai-vibe-coding
      - CUSTOM_API_KEY=${CUSTOM_API_KEY}
    ports:
      - "8000:8000"
    volumes:
      - ./backend:/app/backend
      - mongodb_data:/data/db
      - backend_logs:/app/logs

volumes:
  mongodb_data:
  backend_logs:
```

## 📜 启动脚本设计

### 主启动脚本 (start.sh)
```bash
#!/bin/bash
set -e

case "${SERVICE_MODE}" in
    "frontend")
        exec /app/scripts/start-frontend.sh
        ;;
    "backend")
        exec /app/scripts/start-backend.sh
        ;;
    *)
        echo "❌ 错误：未指定SERVICE_MODE环境变量"
        exit 1
        ;;
esac
```

### 前端启动脚本 (start-frontend.sh)
```bash
#!/bin/bash
set -e

echo "📦 准备前端环境..."

if [ ! -f "/app/package.json" ]; then
    echo "❌ 错误：前端代码未正确挂载"
    exit 1
fi

if [ ! -d "/app/node_modules" ] || [ "/app/package.json" -nt "/app/node_modules" ]; then
    echo "📥 安装前端依赖..."
    npm install
fi

export NODE_ENV=${NODE_ENV:-development}
export PORT=${PORT:-3010}
export NEXT_PUBLIC_API_URL=${NEXT_PUBLIC_API_URL:-http://localhost:8000}

echo "🌐 启动Next.js前端服务..."
if [ "${NODE_ENV}" = "production" ]; then
    npm run build && npm start
else
    npm run dev
fi
```

### 后端启动脚本 (start-backend.sh)
```bash
#!/bin/bash
set -e

echo "🐍 准备后端环境..."

if [ ! -f "/app/backend/requirements.txt" ]; then
    echo "❌ 错误：后端代码未正确挂载"
    exit 1
fi

if [ ! -d "/app/venv" ]; then
    python3.11 -m venv /app/venv
fi

source /app/venv/bin/activate
pip install -r /app/backend/requirements.txt

mkdir -p /data/db
chown -R mongodb:mongodb /data/db

echo "🚀 启动后端服务..."
exec /usr/bin/supervisord -c /etc/supervisor/conf.d/backend.conf
```

## ⚙️ Supervisor配置

### 后端服务配置 (backend.conf)
```ini
[supervisord]
nodaemon=true
user=root
logfile=/app/logs/supervisord.log

[program:mongodb]
command=/usr/bin/mongod --dbpath /data/db --bind_ip_all --port 27017
autostart=true
autorestart=true
user=mongodb
stdout_logfile=/app/logs/mongodb.log
priority=100

[program:fastapi]
command=/app/venv/bin/python -m uvicorn app.main:app --host 0.0.0.0 --port 8000 --reload
directory=/app/backend
autostart=true
autorestart=true
stdout_logfile=/app/logs/fastapi.log
priority=200
depends_on=mongodb

[group:backend-services]
programs=mongodb,fastapi
```

## 🔄 迁移步骤

### 阶段1：代码清理 (1-2天)
1. 删除前端提示词文件
2. 清理认证相关代码
3. 清理API Routes
4. 更新前端API调用

### 阶段2：Docker配置 (2-3天)
1. 创建统一基础镜像
2. 开发启动脚本
3. 配置Supervisor
4. 测试容器启动

### 阶段3：集成测试 (2-3天)
1. 功能测试
2. 性能测试
3. 稳定性测试

## ⚠️ 风险评估

### 技术风险
- **单容器多服务**: 使用Supervisor管理，设置资源限制
- **数据持久化**: 使用Docker volumes，实现备份机制

### 性能风险
- **单容器瓶颈**: 监控资源使用，考虑水平扩展
- **网络延迟**: 使用Docker内部网络优化

### 运维风险
- **调试复杂度**: 实现结构化日志，提供监控工具

## 📊 验证标准

### 功能验证
- ✅ AI代码生成功能正常
- ✅ 项目管理功能完整
- ✅ 会话管理正常工作
- ✅ 前端不包含提示词内容

### 性能验证
- ✅ 容器启动时间 < 60秒
- ✅ API响应时间 < 2秒
- ✅ 内存使用 < 2GB

### 安全验证
- ✅ 前端代码不包含敏感信息
- ✅ 容器间通信安全
- ✅ 数据持久化正常

## 🎯 预期收益

1. **安全性提升**: 前端代码完全不包含提示词
2. **维护简化**: 统一镜像管理，减少部署复杂度
3. **开发效率**: 保持热重载，支持快速开发
4. **扩展性**: 为未来微服务架构奠定基础

---

**注意**: 本文档将在实施过程中持续更新，记录实际遇到的问题和解决方案。
