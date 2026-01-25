# JoinAI QuickInsight - Mobile Frontend

这是 JoinAI QuickInsight 的移动端前端项目，基于现代 Web 技术栈构建，旨在提供流畅的移动端 AI 交互体验。

## ✨ 特性

*   **智能对话**: 支持与 LLM 进行流式对话，渲染 Markdown 内容。
*   **语音交互**: 内置语音录制与识别功能 (`VoiceRecorder`)。
*   **深度研究 (DeepResearch)**: 可视化展示 AI 的深度思考与搜索过程。
*   **响应式设计**: 专为移动端优化的 UI/UX。

## 🛠 技术栈

*   **框架**: React 19
*   **构建工具**: Vite
*   **语言**: TypeScript
*   **路由**: React Router (如果使用了的话，根据目录结构推测)
*   **样式**: CSS (Vanilla / Modules)
*   **图标**: Lucide React

## 🚀 开发指南

### 1. 安装依赖

```bash
npm install
```

### 2. 启动开发服务器

```bash
npm run dev
```
默认运行在 `http://localhost:5173` (或者 Vite 配置的端口，如 8090)。

### 3. 构建生产版本

```bash
npm run build
```
构建产物将输出到 `dist/` 目录。

## 🐳 Docker 部署

该项目包含完整的 Docker 支持，既可以独立部署，也可以通过根目录的 `deploy-offline.sh` 统一部署。

### 独立 Docker 部署
使用目录下的 `deploy-docker.sh` 脚本：

```bash
# 构建并启动
./deploy-docker.sh start

# 查看日志
./deploy-docker.sh logs
```

### Nginx 配置
项目内含 `nginx.conf`，在 Docker 容器中作为反向代理服务器：
*   静态资源服务
*   API 请求代理 (`/agentV2` -> 后端服务)

## 📂 目录结构

```
mobile-frontend/
├── components/         # React 组件
│   ├── Chat/          # 聊天相关组件 (Input, Message, etc.)
│   ├── DeepResearch/  # 深度研究可视化组件
│   └── UI/            # 通用 UI 组件 (Icons, StepsIndicator)
├── services/          # 业务逻辑与 API 服务
├── App.tsx            # 应用入口组件
├── index.html         # HTML 模板
├── vite.config.ts     # Vite 配置文件
└── deploy-docker.sh   # 独立部署脚本
```
