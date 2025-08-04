# JoinAI Vibe Coding v4.5.0

> 🚀 **无认证会话管理版本** - 专为集成到现有系统而设计的AI代码生成平台

## ✨ 版本亮点

### 🔄 v4.5.0 最新更新
- 🎯 **AI生成优化** - 添加max_tokens配置，支持更长更复杂的页面生成
- 🧹 **项目清理** - 归档废弃文件，优化项目结构，提升维护效率
- 📚 **文档完善** - 新增AI优化指南，完善技术文档体系
- 🔧 **代码优化** - 清理冗余代码，提升系统稳定性

### 🔄 v4.0.0 重大更新
- ❌ **移除JWT认证系统** - 简化部署和集成流程
- ✅ **会话管理机制** - 基于MongoDB的轻量级会话系统
- ✅ **多用户并发支持** - 通过会话ID实现数据隔离
- ✅ **自动数据清理** - 定时清理过期会话和孤立项目
- ✅ **管理员接口** - 完整的系统监控和数据管理功能

## 📋 目录
- [快速开始](#快速开始)
- [架构概览](#架构概览)
- [部署指南](#部署指南)
- [API文档](#api文档)
- [功能特性](#功能特性)
- [集成指南](#集成指南)

## 🚀 快速开始

### 环境要求
- Node.js 18+
- Docker & Docker Compose
- MongoDB 7.0+
- Python 3.11+ (后端开发)

### 技术栈
- **前端**: Next.js 15, React 18, TypeScript, Tailwind CSS
- **后端**: FastAPI, Python 3.11, MongoDB
- **AI服务**: SiliconFlow API, DeepSeek V3
- **部署**: Docker, Docker Compose

### 一键启动
```bash
# 克隆项目
git clone <repository-url>
cd joinai-vibe-coding

# 配置环境变量
cp backend/.env.example backend/.env
# 编辑 backend/.env 填写AI API密钥

# 启动开发环境
./dev-existing.sh
```

### 访问地址
- **前端应用**: http://localhost:3010
- **后端API**: http://localhost:8000
- **API文档**: http://localhost:8000/docs


## 🏗️ 架构概览

### 系统架构
```
┌─────────────────┐    ┌─────────────────┐    ┌─────────────────┐
│   前端应用      │    │   后端API       │    │   MongoDB       │
│   Next.js       │◄──►│   FastAPI       │◄──►│   数据存储      │
│   Port: 3010    │    │   Port: 8000    │    │   Port: 27017   │
└─────────────────┘    └─────────────────┘    └─────────────────┘
                              │
                              ▼
                       ┌─────────────────┐
                       │   AI服务        │
                       │   SiliconFlow   │
                       │   DeepSeek等    │
                       └─────────────────┘
```

### 核心组件

#### 后端服务 (`./backend/`)
```
backend/
├── app/
│   ├── main.py              # FastAPI应用入口
│   ├── config.py            # 配置管理
│   ├── database.py          # MongoDB连接
│   ├── session.py           # 会话管理
│   ├── scheduler.py         # 定时清理任务
│   ├── models.py            # 数据模型
│   └── routers/
│       ├── projects.py      # 项目管理API
│       ├── ai.py           # AI生成API
│       └── admin.py        # 管理员API
├── requirements.txt         # Python依赖
└── .env                    # 环境配置
```

#### 前端应用 (`./`)
```
├── app/                    # Next.js应用目录
│   ├── projects/          # 项目管理页面
│   ├── components/        # React组件
│   └── api/              # 前端API路由
├── components/            # 共享组件
│   ├── editor/           # 代码编辑器
│   └── preview/          # 预览组件
├── lib/                  # 工具库
│   └── prompts.ts        # AI提示词模板
└── public/               # 静态资源
```

### 数据模型

#### 会话模型 (Session)
```javascript
{
  session_id: "uuid",           // 唯一会话标识
  created_at: "2025-01-31T...", // 创建时间
  last_accessed: "2025-01-31T...", // 最后访问时间
  expires_at: "2025-02-07T...", // 过期时间
  user_preferences: {}          // 用户偏好设置
}
```

#### 项目模型 (Project)
```javascript
{
  id: "ObjectId",              // 项目ID
  session_id: "uuid",          // 关联会话ID
  name: "项目名称",            // 项目名称
  description: "项目描述",      // 项目描述
  content: "<html>...</html>", // 生成的代码内容
  prompts: ["提示词1", "..."], // 提示词历史
  project_type: "ui|ppt",      // 项目类型
  created_at: "2025-01-31T...", // 创建时间
  updated_at: "2025-01-31T..."  // 更新时间
}
```

## 功能

### UI 助手

- **一键生成**：
    在对话框中描述需求，即可一键生成页面。  
  - 生成过程实时渲染，支持随时预览页面效果    
    ![一键生成-1](./readme-images/一键生成-1.png)
    ![一键生成-2](./readme-images/一键生成-2.png)

- **编辑模式**：若生成效果不满意，可开启编辑模式，轻松修改页面内容。  
  - 只需点击需修改的元素并描述修改意见，AI 将自动完成调整  
    ![编辑模式-1](./readme-images/编辑模式-1.png)
    ![编辑模式-2](./readme-images/编辑模式-2.png)
    ![编辑模式-3](./readme-images/编辑模式-3.png)
  - **局部修改模式**：勾选后，仅对局部区域生成代码，避免全量覆盖，使修改更精准高效
    ![局部修改-1](./readme-images/局部修改-1.png)
    ![局部修改-2](./readme-images/局部修改-2.png)

- **检查点回溯**：每次修改均自动记录为一个检查点，支持随时回溯至任意历史版本

    ![检查点](./readme-images/检查点.png)

- **多端预览**：点击上方“预览模式”可进入全屏浏览页面，右上角支持切换小屏/大屏显示效果
    ![预览-1](./readme-images/预览-1.png)
    ![预览-2](./readme-images/预览-2.png)


---

### PPT 助手

- **一键生成**  ：输入 PPT 参考文档
    ![PPT生成](./readme-images/PPT生成.png)
  - （即将上线）支持上传文件作为参考文档

- **编辑模式**：支持对生成的PPT进行内容编辑、文本样式修改
    ![PPT修改-1](./readme-images/PPT修改-1.png)
    ![PPT修改-2](./readme-images/PPT修改-2.png)

