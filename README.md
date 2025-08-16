# JoinAI Vibe Coding v5.0 - AI辅助代码生成平台

一个基于AI的智能代码生成平台，支持UI界面和PPT演示文稿的快速生成。采用前后端分离架构，支持多种AI模型，提供流式响应和实时预览功能。

## ✨ 主要特性

- 🤖 **多AI模型支持** - DeepSeek V3、Qwen3 Coder等主流模型
- 🎨 **双模式生成** - 支持UI界面和PPT演示文稿生成
- ⚡ **流式响应** - 实时显示AI生成过程
- 🔄 **增量编辑** - 支持对现有代码进行局部修改
- 📱 **响应式设计** - 适配各种屏幕尺寸
- 🐳 **容器化部署** - 一键Docker部署，支持离线运行
- 🔒 **无认证架构** - 基于会话管理，简化使用流程
- 🌐 **路径前缀支持** - 支持子路径部署，便于集成到现有系统

## 📋 目录

- [快速开始](#快速开始)
- [部署方式](#部署方式)
- [部署脚本详解](#部署脚本详解)
- [配置说明](#配置说明)
- [API文档](#api文档)
- [开发指南](#开发指南)
- [故障排除](#故障排除)

## 🚀 快速开始

### 前置要求
- Docker 和 Docker Compose
- 8GB+ 内存推荐
- 支持的操作系统：Linux、macOS、Windows

### 一键部署
```bash
# 1. 克隆项目
git clone https://github.com/oosk-hu/joinai-vibe-coding.git
cd joinai-vibe-coding

# 2. 配置CPU架构（重要！）
# 编辑 deploy-offline.sh 文件，根据您的机器架构选择：
# ARM64机器（Apple M1/M2/M3、ARM服务器）：IMAGE_TAG="arm64-v3"
# AMD64机器（Intel/AMD处理器）：IMAGE_TAG="amd64-v3"

# 3. 配置环境变量
# 根据部署环境修改 .env 文件，参考 doc/生产环境和本地环境差异.md
# 本地开发：NEXT_PUBLIC_API_URL=http://localhost:8079/agentV2/general-agent/vibe-coding/backend
# 生产部署：NEXT_PUBLIC_API_URL=/agentV2/general-agent/vibe-coding/backend

# 4. 启动服务
# 本地开发（推荐）：
./deploy-offline.sh dev

# 生产部署：
./deploy-offline.sh prod

# 5. 验证部署
./test_server_deployment.sh

# 6. 访问服务
# 前端：http://localhost:3010/agentV2/general-agent/vibe-coding
# 后端API：http://localhost:8079/agentV2/general-agent/vibe-coding/backend
```

## 🐳 部署方式

### Docker离线部署（推荐）

#### 🔧 CPU架构配置
**重要：首先根据您的机器架构修改 `deploy-offline.sh` 文件：**

```bash
# 编辑 deploy-offline.sh 文件，找到 IMAGE_TAG 行：

# ARM64机器（Apple M1/M2/M3、ARM服务器）
IMAGE_TAG="arm64-v3"

# AMD64机器（Intel/AMD处理器）
IMAGE_TAG="amd64-v3"
```

#### 🌍 环境配置
**根据部署环境修改 `.env` 文件（参考 `doc/生产环境和本地环境差异.md`）：**

```bash
# 本地开发环境
NEXT_PUBLIC_API_URL=http://localhost:8079/agentV2/general-agent/vibe-coding/backend
NODE_ENV=development
DEBUG=true

# 生产部署环境
NEXT_PUBLIC_API_URL=/agentV2/general-agent/vibe-coding/backend
NODE_ENV=production
DEBUG=false
```

#### 📦 构建和管理

**构建镜像：**
```bash
./deploy-offline.sh build
```

**启动服务：**
```bash
# 开发模式（推荐用于本地开发）
./deploy-offline.sh dev
# 特性：支持热重载，代码修改自动更新，详细日志

# 生产模式（推荐用于生产部署）
./deploy-offline.sh prod
# 特性：优化性能，完整监控，稳定运行

# 使用.env配置启动
./deploy-offline.sh start
```

**管理服务：**
```bash
# 查看状态
./deploy-offline.sh status

# 查看日志
./deploy-offline.sh logs

# 停止服务
./deploy-offline.sh stop

# 重启服务
./deploy-offline.sh restart

# 清理数据
./deploy-offline.sh clean

# 显示帮助
./deploy-offline.sh help
```

### 本地开发模式（不推荐）

如果您不想使用Docker，可以直接运行：

```bash
# 前端开发
npm install
npm run dev  # http://localhost:3010

# 后端开发
cd backend
pip install -r requirements.txt
python start.py  # http://localhost:8079
```

**注意：推荐使用 `./deploy-offline.sh dev` 进行本地开发，支持热重载且环境一致。**

## 📋 部署脚本详解

### `./deploy-offline.sh` 完整使用指南

#### 🎯 命令概览
```bash
./deploy-offline.sh <command>

# 主要命令：
start     - 启动服务（使用.env配置）
dev       - 启动开发模式（基于.env + 热重载覆盖）
prod      - 启动生产模式（基于.env + 生产配置覆盖）
stop      - 停止所有服务
restart   - 重启所有服务
status    - 查看服务状态
logs      - 查看服务日志
clean     - 清理所有容器和网络
build     - 构建多架构离线镜像
help      - 显示帮助信息
```

#### 🔧 部署前准备

**1. CPU架构配置（必须）**
```bash
# 编辑 deploy-offline.sh 文件，找到第45行左右：

# ARM64机器（Apple M1/M2/M3、ARM服务器）
IMAGE_TAG="arm64-v3"

# AMD64机器（Intel/AMD处理器）
IMAGE_TAG="amd64-v3"
```

**2. 环境变量配置（重要）**
```bash
# 根据 doc/生产环境和本地环境差异.md 修改 .env 文件

# 本地开发配置
NEXT_PUBLIC_API_URL=http://localhost:8079/agentV2/general-agent/vibe-coding/backend
NODE_ENV=development
DEBUG=true

# 生产部署配置
NEXT_PUBLIC_API_URL=/agentV2/general-agent/vibe-coding/backend
NODE_ENV=production
DEBUG=false
```

#### 🚀 使用场景

**本地开发（推荐）**
```bash
./deploy-offline.sh dev
```
- ✅ 前后端代码热重载
- ✅ 修改代码自动更新，无需重启容器
- ✅ 详细的开发日志输出
- ✅ 快速调试和测试

**生产部署**
```bash
./deploy-offline.sh prod
```
- ✅ 优化的生产环境配置
- ✅ 完整的服务监控
- ✅ 稳定的运行环境
- ✅ 安全的配置设置

**测试.env配置**
```bash
./deploy-offline.sh start
```
- ✅ 完全使用.env文件中的配置
- ✅ 验证配置文件的正确性
- ✅ 适合测试特定配置

#### 📊 配置继承关系

| 配置项 | start命令 | dev命令 | prod命令 |
|--------|-----------|---------|----------|
| **端口配置** | ✅ .env | ✅ .env | ✅ .env |
| **API地址** | ✅ .env | ✅ .env | ✅ .env |
| **AI配置** | ✅ .env | ✅ .env | ✅ .env |
| **NODE_ENV** | ✅ .env | 🔄 development | 🔄 production |
| **DEBUG** | ✅ .env | 🔄 true | 🔄 false |

#### 🔍 服务管理

**查看状态**
```bash
./deploy-offline.sh status
# 显示：容器状态、端口占用、资源使用
```

**查看日志**
```bash
./deploy-offline.sh logs
# 显示：前后端实时日志
```

**重启服务**
```bash
./deploy-offline.sh restart
# 等同于：stop + start
```

**清理环境**
```bash
./deploy-offline.sh clean
# 清理：容器、网络、数据卷（谨慎使用）
```

## ⚙️ 配置说明

### 环境变量配置
项目使用统一的 `.env` 文件管理配置：

```bash
# ================================
# 服务端口配置
# ================================
BACKEND_PORT=8079
FRONTEND_PORT=3010
MONGODB_PORT=27017

# ================================
# API地址配置（重要！）
# ================================
# 本地开发环境
NEXT_PUBLIC_API_URL=http://localhost:8079/agentV2/general-agent/vibe-coding/backend

# 生产部署环境（使用相对路径）
# NEXT_PUBLIC_API_URL=/agentV2/general-agent/vibe-coding/backend

# 前端basePath配置
NEXT_PUBLIC_BASE_PATH=/agentV2/general-agent/vibe-coding

# ================================
# 运行模式配置
# ================================
# 开发模式（支持热重载）
NODE_ENV=development
DEBUG=true

# 生产模式
# NODE_ENV=production
# DEBUG=false

# ================================
# AI模型配置
# ================================
CUSTOM_API_KEY=your-ai-api-key-here
CUSTOM_MODEL_NAME=deepseek-chat

# ================================
# 其他配置
# ================================
LOG_LEVEL=INFO
SESSION_EXPIRE_DAYS=7
NEXT_TELEMETRY_DISABLED=1
PUPPETEER_SKIP_DOWNLOAD=true
```

### 部署环境差异

**详细配置差异请参考：`doc/生产环境和本地环境差异.md`**

| 配置项 | 本地开发 | 生产部署 | 说明 |
|--------|----------|----------|------|
| **CPU架构** | 根据机器选择 | 根据服务器选择 | ARM64/AMD64 |
| **API_URL** | `http://localhost:8079/...` | `/agentV2/...` | 绝对路径vs相对路径 |
| **NODE_ENV** | `development` | `production` | 开发vs生产模式 |
| **DEBUG** | `true` | `false` | 调试信息开关 |

## 📚 API文档

### 主要接口
- **健康检查**: `GET /agentV2/general-agent/vibe-coding/backend/health`
- **AI生成**: `POST /agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai`
- **AI编辑**: `PUT /agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai`
- **项目管理**: `/agentV2/general-agent/vibe-coding/backend/api/projects/`

### 在线文档
访问 `http://localhost:8079/agentV2/general-agent/vibe-coding/backend/docs` 查看完整API文档。

## 🏗️ 开发指南

### 项目架构
- **前端**: Next.js (React) + TypeScript
- **后端**: FastAPI (Python) + MongoDB
- **部署**: Docker + 容器化

### 核心目录
```
joinai-vibe-coding/
├── app/                    # Next.js 页面
├── components/             # React 组件
├── backend/               # FastAPI 后端
├── lib/                   # 工具库
├── docker/                # Docker 配置
└── deploy-offline.sh      # 部署脚本
```

### 开发流程

#### 🔥 热重载开发（推荐）
```bash
# 启动开发模式
./deploy-offline.sh dev

# 开发体验：
# ✅ 前端：修改React组件立即生效
# ✅ 后端：修改Python代码自动重启
# ✅ 样式：CSS修改实时更新
# ✅ 配置：环境变量修改需重启容器
```

#### 🏭 生产部署
```bash
# 启动生产模式
./deploy-offline.sh prod

# 生产特性：
# ✅ 性能优化：代码压缩和优化
# ✅ 稳定运行：完整的错误处理
# ✅ 监控支持：详细的日志记录
# ✅ 安全配置：生产级别的安全设置
```

#### 📋 开发建议
1. **本地开发**：使用 `./deploy-offline.sh dev`
2. **测试部署**：使用 `./deploy-offline.sh prod` 验证生产配置
3. **代码修改**：开发模式下无需重启容器
4. **环境切换**：修改 `.env` 文件后重启容器

## 🔧 故障排除

### 常见问题

#### ❌ CPU架构不匹配
```bash
# 错误：镜像无法运行或性能差
# 解决：修改 deploy-offline.sh 中的 IMAGE_TAG

# ARM64机器（Apple M1/M2/M3）
IMAGE_TAG="arm64-v3"

# AMD64机器（Intel/AMD）
IMAGE_TAG="amd64-v3"
```

#### ❌ API路径错误
```bash
# 错误：前端无法连接后端
# 解决：检查 .env 文件中的 NEXT_PUBLIC_API_URL

# 本地开发
NEXT_PUBLIC_API_URL=http://localhost:8079/agentV2/general-agent/vibe-coding/backend

# 生产部署
NEXT_PUBLIC_API_URL=/agentV2/general-agent/vibe-coding/backend
```

#### ❌ 端口占用
```bash
# 检查端口占用
lsof -i :3010
lsof -i :8079

# 停止服务
./deploy-offline.sh stop
```

#### ❌ 容器问题
```bash
# 查看容器状态
docker ps

# 查看日志
docker logs joinai-v5-frontend-offline
docker logs joinai-v5-backend-offline

# 重建容器
./deploy-offline.sh clean
./deploy-offline.sh build
./deploy-offline.sh start
```

#### ❌ 热重载不工作
```bash
# 确保使用开发模式
./deploy-offline.sh dev

# 检查环境变量
echo $NODE_ENV  # 应该是 development
```

#### ✅ 测试部署
```bash
# 运行完整测试
./test_server_deployment.sh

# 手动验证
curl http://localhost:8079/agentV2/general-agent/vibe-coding/backend/health
```

## 📖 更多信息

### 相关文档
- [CHANGELOG.md](./CHANGELOG.md) - 版本更新记录
- [project-analysis.md](./project-analysis.md) - 项目架构分析
- [API文档](http://localhost:8079/agentV2/general-agent/vibe-coding/backend/docs) - 在线API文档

### 贡献指南
1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

### 许可证
本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。
