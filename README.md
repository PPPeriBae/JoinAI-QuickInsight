# JoinAI Vibe Coding v5.0 - AI辅助代码生成平台

基于AI的智能代码生成平台，支持**UI界面生成**和**PPT演示文稿制作**双模式。采用独立双前端+统一后端架构，提供流式响应和实时预览功能。

## ✨ 主要特性

- 🎨 **双前端架构** - UI生成前端 + PPT制作前端，功能独立
- 🤖 **多AI模型支持** - DeepSeek V3、Qwen3 Coder等主流模型
- ⚡ **流式响应** - 实时显示AI生成过程
- 📄 **PPT智能制作** - 文档上传→大纲生成→PPT制作一站式流程
- 🔄 **增量编辑** - 支持对现有代码进行局部修改
-  **一键部署** - Docker离线部署，支持ARM64/AMD64架构
- 🔒 **无认证架构** - 基于会话管理，简化使用流程

## 📋 目录

- [快速启动](#快速启动)
- [双前端架构](#双前端架构)
- [核心功能模块](#核心功能模块)
- [部署脚本使用](#部署脚本使用)

## 🚀 快速启动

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
# ARM64机器（Apple M1/M2/M3、ARM服务器）：IMAGE_TAG="arm64-v4"
# AMD64机器（Intel/AMD处理器）：IMAGE_TAG="amd64-v4"

# 3. 启动服务
# 开发模式（推荐）：
./deploy-offline.sh dev

# 生产模式：
./deploy-offline.sh prod

# 4. 访问服务
# UI生成前端：http://localhost:3010/agentV2/general-agent/vibe-coding
# PPT制作前端：http://localhost:3011/agentV2/general-agent/ppt
# 后端API：http://localhost:8079/agentV2/general-agent/vibe-coding/backend
```

## 🏗️ 双前端架构

### 架构图
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  UI前端(3010)   │ ←→ │  后端(8079)     │ ←→ │ MongoDB(27017)  │
│  PPT前端(3011)  │    │  FastAPI        │    │ 数据存储        │
└─────────────────┘    └─────────────────┘    └─────────────────┘
         ↓                       ↓                       ↓
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   React组件     │    │   AI API集成    │    │   项目数据存储   │
│   Monaco Editor │    │   流式响应处理   │    │   会话管理      │
│   实时预览      │    │   多模型支持     │    │   历史记录      │
└─────────────────┘    └─────────────────┘    └─────────────────┘
```

### 技术栈
**前端技术栈**
- **框架**: Next.js 15.3.3 (App Router)
- **语言**: TypeScript 5
- **UI库**: Tailwind CSS + Shadcn/ui
- **编辑器**: Monaco Editor
- **状态管理**: React Context + TanStack Query

**后端技术栈**
- **框架**: FastAPI 0.104.1
- **语言**: Python 3.11
- **数据库**: MongoDB 7.0
- **AI集成**: OpenAI SDK + 自定义适配器
- **异步处理**: asyncio + uvicorn

**部署技术栈**
- **容器化**: Docker + 单镜像多服务
- **进程管理**: Supervisor
- **数据持久化**: Docker Volumes

### 目录结构
```
joinai-vibe-coding/
├── ui-front/              # UI界面生成前端
│   ├── app/              # Next.js App Router
│   ├── components/       # React组件
│   └── lib/              # 工具库
├── ppt-front/            # PPT制作前端
│   ├── app/              # Next.js App Router
│   ├── components/       # PPT专用组件
│   └── lib/              # PPT工具库
├── backend/              # FastAPI后端
│   ├── app/              # 应用代码
│   ├── routers/          # API路由
│   └── services/         # 业务逻辑
├── shared/               # 共享资源
│   ├── public/           # 静态资源
│   └── types/            # 类型定义
├── config/               # 配置文件
│   └── .env              # 环境变量
└── deploy-offline.sh     # 部署脚本
```

## ⚙️ 核心功能模块

### 1. UI界面生成模块
- **AI代码生成**: 基于自然语言描述生成React组件代码
- **实时预览**: Monaco Editor + 即时渲染，所见即所得
- **增量编辑**: 支持对现有代码进行局部修改和优化
- **多模型支持**: DeepSeek V3、Qwen3 Coder等AI模型切换

### 2. PPT智能制作模块 🆕
- **文档解析**: 支持PDF、DOCX、TXT文件上传和内容提取
- **AI大纲生成**: 智能分析文档内容，生成结构化PPT大纲
- **可视化编辑**: 大纲的可视化编辑、调整和优化
- **一键生成**: HTML转PPT专业转换，支持文件下载

### 3. 项目管理模块
- **会话管理**: 基于浏览器会话的无认证架构
- **项目CRUD**: 完整的项目创建、读取、更新、删除功能
- **历史记录**: 项目版本管理和历史追踪
- **数据统计**: AI调用量统计和使用趋势分析

### 4. 流式响应系统
- **实时显示**: AI生成过程实时展示，提升用户体验
- **中断支持**: 支持用户中断生成过程
- **错误处理**: 完善的错误处理和状态管理
- **进度追踪**: 详细的生成进度和状态反馈

## 🛠️ 部署脚本使用

### 主要命令
```bash
./deploy-offline.sh <command>

# 核心命令：
build     - 构建多架构离线镜像
dev       - 启动开发模式（热重载）
prod      - 启动生产模式（优化性能）
start     - 启动服务（使用.env配置）
stop      - 停止所有服务
restart   - 重启所有服务
status    - 查看服务状态
logs      - 查看服务日志
clean     - 清理所有容器和网络
help      - 显示帮助信息
```

### CPU架构配置
**重要：根据机器架构修改 `deploy-offline.sh` 文件：**
```bash
# ARM64机器（Apple M1/M2/M3、ARM服务器）
IMAGE_TAG="arm64-v4"

# AMD64机器（Intel/AMD处理器）
IMAGE_TAG="amd64-v4"
```

### 使用场景
**开发模式（推荐）**
```bash
./deploy-offline.sh dev
```
- ✅ 前后端代码热重载
- ✅ 修改代码自动更新，无需重启容器
- ✅ 详细的开发日志输出

**生产模式**
```bash
./deploy-offline.sh prod
```
- ✅ 优化的生产环境配置
- ✅ 完整的服务监控
- ✅ 稳定的运行环境

### 服务管理
```bash
# 查看状态
./deploy-offline.sh status

# 查看日志
./deploy-offline.sh logs

# 重启服务
./deploy-offline.sh restart

# 清理环境（谨慎使用）
./deploy-offline.sh clean
```

---

## 📖 更多信息

### 相关文档
- [CHANGELOG.md](./CHANGELOG.md) - 版本更新记录
- [project-analysis.md](./project-analysis.md) - 项目架构分析

### 最新更新
- **v5.2.0**: 新增PPT智能制作功能，支持文档上传→大纲生成→PPT制作完整流程
- **v5.3.0**: 重构为独立双前端+统一后端架构，UI生成和PPT制作功能完全分离
- **v5.3.5**: PPT前端环境统一优化，实现一个镜像支持两个前端的架构
