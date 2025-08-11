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

# 2. 配置环境变量（可选）
cp .env.example .env
# 编辑 .env 文件，配置AI API密钥

# 3. 启动服务
./deploy-offline.sh start

# 4. 验证部署
./test_server_deployment.sh

# 5. 访问服务
# 前端：http://localhost:3010/agentV2/general-agent/vibe-coding
# 后端API：http://localhost:8079/agentV2/general-agent/vibe-coding/backend
```

## 🐳 部署方式

### Docker离线部署（推荐）

**构建镜像：**
```bash
./deploy-offline.sh build
```

**管理服务：**
```bash
# 启动服务
./deploy-offline.sh start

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
```

### 本地开发模式

```bash
# 前端开发
npm install
npm run dev  # http://localhost:3010

# 后端开发
cd backend
pip install -r requirements.txt
python start.py  # http://localhost:8079
```

## ⚙️ 配置说明

### 环境变量配置
项目使用统一的 `.env` 文件管理配置：

```bash
# 服务端口配置
BACKEND_PORT=8079
FRONTEND_PORT=3010

# API地址配置
NEXT_PUBLIC_API_URL=http://localhost:8079/agentV2/general-agent/vibe-coding/backend

# AI模型配置
CUSTOM_API_KEY=your-ai-api-key-here
CUSTOM_MODEL_NAME=deepseek-chat
```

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
1. 修改代码后，容器会自动重载
2. 前端支持热更新
3. 后端修改需重启容器

## 🔧 故障排除

### 常见问题

**端口占用**
```bash
# 检查端口占用
lsof -i :3010
lsof -i :8079

# 停止服务
./deploy-offline.sh stop
```

**容器问题**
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

**测试部署**
```bash
# 运行完整测试
./test_server_deployment.sh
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
