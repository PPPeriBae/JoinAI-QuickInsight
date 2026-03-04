# VibeDesign - AI驱动的智能设计平台

VibeDesign 是一个基于 AI 的智能设计平台，提供三大核心功能：**UI助手**、**PPT助手**和**聚智快览**。通过自然语言交互，快速生成专业的网页界面、演示文稿和智能报告。

## ✨ 核心功能

### 🎨 UI助手
AI驱动的网页界面生成工具，让设计和开发更高效。

**主要特性**：
- **自然语言生成**：用文字描述需求，AI 自动生成 React 组件代码
- **实时预览**：Monaco 编辑器 + 即时渲染，所见即所得
- **增量编辑**：支持对现有代码进行局部修改和优化
- **多模型支持**：DeepSeek V3、Qwen3 Coder 等主流 AI 模型
- **组件库集成**：内置 Tailwind CSS、Shadcn/ui 等现代化组件库

**适用场景**：
- 快速原型设计
- 营销落地页制作
- 管理后台界面开发
- 移动端 H5 页面

### 📊 PPT助手
智能 PPT 制作工具，从文档到演示文稿一站式完成。

**主要特性**：
- **文档智能解析**：支持 PDF、DOCX、TXT 等格式上传
- **AI 大纲生成**：自动分析文档内容，生成结构化 PPT 大纲
- **可视化编辑**：大纲的拖拽调整、内容编辑和优化
- **专业模板**：多种精美模板，支持自定义样式
- **一键导出**：HTML 转 PPTX 专业转换，支持本地下载

**适用场景**：
- 商业汇报演示
- 教学课件制作
- 产品发布会
- 项目总结报告

### 📝 聚智快览
智能报告生成工具，结合搜索和文档分析，生成深度报告和交互式应用。

**主要特性**：
- **多源信息整合**：支持网络搜索 + 文档上传双模式
- **深度内容生成**：AI 分析整合信息，生成结构化报告
- **交互式应用**：自动识别数据特征，生成可视化图表和计算工具（闪应用）
- **本地资源优化**：使用本地 Chart.js、ECharts 等库，加载快速稳定
- **实时预览**：报告生成过程实时展示，支持编辑和导出

**适用场景**：
- 行业研究报告
- 竞品分析文档
- 数据可视化展示
- 交互式数据工具

## 🚀 快速启动

### 前置要求
- Docker 和 Docker Compose
- 8GB+ 内存推荐
- 支持的操作系统：Linux、macOS、Windows

### 镜像下载
本项目使用镜像+代码挂载的方式启动，镜像中包含完整的运行环境，方便在不同机器和环境下一键部署。

**下载地址**：[移动云盘下载链接](https://yun.139.com/shareweb/#/w/i/2tyaor7YtG6rf)
**提取码**：`snbh`

> 💡 提示：下载后务必使用 `docker load` 命令导入镜像

### 一键部署
```bash
# 1. 克隆项目
git clone https://github.com/oosk-hu/joinai-vibe-coding.git
cd joinai-vibe-coding

# 2. 配置 CPU 架构（重要！）
# 编辑 deploy-offline.sh 文件，根据您的机器架构选择：
# ARM64 机器（Apple M1/M2/M3、ARM 服务器）：IMAGE_TAG="arm64-v5"
# AMD64 机器（Intel/AMD 处理器）：IMAGE_TAG="amd64-v5"

# 3. 启动服务
# 开发模式（推荐，支持热重载）：
./deploy-offline.sh dev

# 生产模式：
./deploy-offline.sh prod

# 4. 访问服务
# UI助手：http://localhost:3010/agentV2/general-agent/vibe-coding
# PPT助手：http://localhost:3011/agentV2/general-agent/ppt
# 聚智快览：http://localhost:3012/agentV2/general-agent/report
# 后端 API：http://localhost:8079/agentV2/general-agent/vibe-coding/backend
```

### 环境配置
在项目根目录创建 `.env` 文件，配置 AI 模型 API：

```bash
# AI 模型配置
DEEPSEEK_API_KEY=your_api_key_here
DEEPSEEK_BASE_URL=https://api.deepseek.com

# SiliconFlow 公网 API（可选）
SILICONFLOW_API_KEY=your_siliconflow_key
SILICONFLOW_BASE_URL=https://api.siliconflow.cn/v1

# 数据库配置
MONGODB_URL=mongodb://mongodb:27017/vibe_coding
```

## 🏗️ 架构设计

### 系统架构
VibeDesign 采用**三前端 + 统一后端**的微服务架构，各功能模块独立部署，共享后端服务。

```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│  UI助手(3010)   │    │  PPT助手(3011)  │    │ 聚智快览(3012)  │
│  Next.js        │    │  Next.js        │    │  Next.js        │
└────────┬────────┘    └────────┬────────┘    └────────┬────────┘
         │                      │                       │
         └──────────────────────┼───────────────────────┘
                                ↓
                    ┌─────────────────────┐
                    │   统一后端(8079)    │
                    │   FastAPI           │
                    └──────────┬──────────┘
                               ↓
                    ┌─────────────────────┐
                    │   MongoDB(27017)    │
                    │   数据存储          │
                    └─────────────────────┘
```

### 技术栈

**前端技术栈**
- **框架**：Next.js 15.3.3 (App Router)
- **语言**：TypeScript 5
- **UI 库**：Tailwind CSS + Shadcn/ui
- **编辑器**：Monaco Editor
- **状态管理**：React Context + TanStack Query
- **图表库**：Chart.js、ECharts（本地资源）

**后端技术栈**
- **框架**：FastAPI 0.104.1
- **语言**：Python 3.11
- **数据库**：MongoDB 7.0
- **AI 集成**：OpenAI SDK + 自定义适配器
- **异步处理**：asyncio + uvicorn
- **搜索集成**：Tavily Search API

**部署技术栈**
- **容器化**：Docker + 单镜像多服务
- **进程管理**：Supervisor
- **数据持久化**：Docker Volumes
- **架构支持**：ARM64 / AMD64

### 目录结构
```
joinai-vibe-coding/
├── ui-front/              # UI助手前端
│   ├── app/              # Next.js App Router
│   ├── components/       # React 组件
│   └── lib/              # 工具库
├── ppt-front/            # PPT助手前端
│   ├── app/              # Next.js App Router
│   ├── components/       # PPT 专用组件
│   └── lib/              # PPT 工具库
├── report-front/         # 聚智快览前端
│   ├── app/              # Next.js App Router
│   ├── components/       # 报告组件
│   └── lib/              # 报告工具库
├── backend/              # FastAPI 后端
│   ├── app/              # 应用代码
│   │   ├── routers/      # API 路由
│   │   │   ├── ai.py           # UI助手路由
│   │   │   ├── ppt.py          # PPT助手路由
│   │   │   └── report_router_v2.py  # 聚智快览路由
│   │   ├── main.py       # 应用入口
│   │   └── config.py     # 配置管理
│   └── requirements.txt  # Python 依赖
├── shared/               # 共享资源
│   ├── public/           # 静态资源
│   │   └── libs/         # 本地库（Chart.js、ECharts等）
│   └── types/            # TypeScript 类型定义
├── docker/               # Docker 配置
├── .env                  # 环境变量
└── deploy-offline.sh     # 部署脚本
```

## 🛠️ 部署脚本使用

### 主要命令
```bash
./deploy-offline.sh <command>

# 核心命令：
build     - 构建多架构离线镜像
dev       - 启动开发模式（热重载）
prod      - 启动生产模式（优化性能）
start     - 启动服务（使用 .env 配置）
stop      - 停止所有服务
restart   - 重启所有服务
status    - 查看服务状态
logs      - 查看服务日志
clean     - 清理所有容器和网络
help      - 显示帮助信息
```

### CPU 架构配置
**重要：根据机器架构修改 `deploy-offline.sh` 文件：**
```bash
# ARM64 机器（Apple M1/M2/M3、ARM 服务器）
IMAGE_TAG="arm64-v5"

# AMD64 机器（Intel/AMD 处理器）
IMAGE_TAG="amd64-v5"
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

## 📖 更多信息

### 相关文档
- [CHANGELOG.md](./CHANGELOG.md) - 版本更新记录
- [REPORT_DEPLOYMENT_GUIDE.md](./REPORT_DEPLOYMENT_GUIDE.md) - 聚智快览部署指南
- [project-analysis.md](./project-analysis.md) - 项目架构分析

### 功能特性

**流式响应系统**
- 实时显示 AI 生成过程，提升用户体验
- 支持用户中断生成过程
- 完善的错误处理和状态管理
- 详细的生成进度和状态反馈

**项目管理**
- 基于浏览器会话的无认证架构
- 完整的项目 CRUD 功能
- 项目版本管理和历史追踪
- AI 调用量统计和使用趋势分析

**多模型支持**
- DeepSeek V3 / V3.1 / R1
- Qwen3 Coder / Qwen3-235B
- SiliconFlow 公网 API 支持
- 灵活的模型切换和配置

### 最新更新
- **v5.5.0**: 新增聚智快览功能，支持智能报告生成和交互式应用
- **v5.4.0**: 闪应用本地资源优化，修复 CDN 加载问题
- **v5.3.0**: 重构为三前端 + 统一后端架构
- **v5.2.0**: 新增 PPT 智能制作功能

### 贡献指南
欢迎提交 Issue 和 Pull Request 来帮助改进 VibeDesign！

### 许可证
本项目采用 MIT 许可证。

---

**VibeDesign** - 让 AI 成为你的设计伙伴 🚀
