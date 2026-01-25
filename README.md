# JoinAI Vibe Coding - QuickInsight

JoinAI QuickInsight 是一个集成了多种 AI 能力的高级洞察与协作平台。本项目包含后端服务以及多个针对不同场景的前端应用（聚智快览手机端，聚智快览网页端, UI生成助手, PPT生成助手）。

## 📁 项目结构

*   **`backend/`**: 核心后端服务
    *   基于 FastAPI (Python) 开发
    *   集成 MongoDB 数据库
    *   提供 LLM 对话、搜索聚合 (BoCha)、Session 管理等 API
*   **`mobile-frontend/`**: 移动端前端应用
    *   基于 React + Vite + TypeScript
    *   提供聊天、语音输入、深度研究 (DeepResearch) 可视化等功能
*   **`deploy-offline.sh`**: 离线部署管理脚本
    *   统一管理所有服务的 Docker 部署、启动、停止和日志查看

## 🚀 快速开始 (离线部署)

本项目使用 `deploy-offline.sh` 脚本进行一键式部署管理，无需手动编写 docker-compose 文件。

### 前置条件
*   Docker & Docker Compose (虽然脚本主要使用 `docker run`，但建议安装完整 Docker 环境)
*   Unix-like 环境 (macOS, Linux)

### 常用命令

```bash
# 1. 启动所有服务 (后端 + 所有前端)
./deploy-offline.sh dev

# 2. 开发模式启动 (支持热重载)
./deploy-offline.sh dev-backend        - 以开发模式启动后端服务
./deploy-offline.sh dev-ui-front       - 以开发模式启动UI前端服务
./deploy-offline.sh dev-ppt-front      - 以开发模式启动PPT前端服务
./deploy-offline.sh dev-report-front   - 以开发模式启动Report前端服务
./deploy-offline.sh dev-mobile-front   - 以开发模式启动Mobile前端服务

# 3.生产模式启动
./deploy-offline.sh prod-backend       - 以生产模式启动后端服务
./deploy-offline.sh prod-ui-front      - 以生产模式启动UI前端服务
./deploy-offline.sh prod-ppt-front     - 以生产模式启动PPT前端服务
./deploy-offline.sh prod-report-front  - 以生产模式启动Report前端服务
./deploy-offline.sh prod-mobile-front  - 以生产模式启动Mobile前端服务

# 4. 查看日志
./deploy-offline.sh logs              # 查看所有日志
./deploy-offline.sh logs-backend      # 后端日志
./deploy-offline.sh logs-mobile-front # 移动端日志

# 5. 停止服务
./deploy-offline.sh stop              # 停止所有
./deploy-offline.sh stop-mobile-front # 停止移动端
```

## ⚙️ 配置说明

项目根目录下的 `.env` 文件用于配置全局环境变量（端口、密钥等）。

**默认端口配置:**
*   **Backend API**: 8079
*   **Mobile Frontend**: 8090 (容器内/外映射)
*   **UI Frontend**: 3010 
*   **PPT Frontend**: 3011
*   **Report Frontend**: 3012
*   **MongoDB**: 27017

## 🛠️ 开发指南

### Mobile Frontend 开发
详情请参见 [mobile-frontend/README.md](./mobile-frontend/README.md)

### Backend 开发
后端服务位于 `backend/` 目录，支持 Python 虚拟环境运行或通过 `./deploy-offline.sh dev-backend` 启动 Docker 开发环境。

---
*JoinAI Team - 2025*
