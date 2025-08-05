# JoinAI Vibe Coding v5.0.0

> 🏗️ **完全前后端分离架构** - 提示词隔离 + 统一镜像部署的AI代码生成平台

## ✨ 版本亮点

### 🚀 v5.0.0 重大架构升级
- 🏗️ **完全前后端分离** - 前端纯静态化，后端包含所有业务逻辑
- 🔒 **提示词完全隔离** - 前端代码不包含任何AI提示词内容
- 🐳 **统一镜像部署** - 2容器架构，简化部署和维护
- ⚡ **热更新支持** - 提示词修改无需重启前端服务
- 🛠️ **开发体验优化** - 保持热重载，支持快速开发迭代

### 🔄 v4.5.0 功能优化
- 🎯 **AI生成优化** - 添加max_tokens配置，支持更长更复杂的页面生成
- 🧹 **项目清理** - 归档废弃文件，优化项目结构，提升维护效率
- 📚 **文档完善** - 新增AI优化指南，完善技术文档体系

### 🔄 v4.0.0 基础架构
- ❌ **移除JWT认证系统** - 简化部署和集成流程
- ✅ **会话管理机制** - 基于MongoDB的轻量级会话系统
- ✅ **多用户并发支持** - 通过会话ID实现数据隔离
- ✅ **自动数据清理** - 定时清理过期会话和孤立项目

## 📋 目录
- [快速开始](#快速开始)
- [架构概览](#架构概览)
- [API接口概览](#api接口概览)
- [功能特性](#功能特性)
- [部署管理](#部署管理)
- [开发指南](#开发指南)

## 🚀 快速开始

### 环境要求
- **Docker**: 20.10+ (推荐最新版本)
- **Docker Compose**: 2.0+ (推荐最新版本)
- **操作系统**: Linux/macOS/Windows (支持Docker)
- **内存**: 最少4GB，推荐8GB+
- **磁盘空间**: 最少2GB可用空间

> **注意**: 无需安装Node.js、Python或MongoDB，所有依赖都通过Docker容器提供

### 技术栈
- **前端**: Next.js 15, React 18, TypeScript, Tailwind CSS
- **后端**: FastAPI, Python 3.11, MongoDB
- **AI服务**: SiliconFlow API, DeepSeek V3
- **部署**: Docker, Docker Compose, Supervisor

### 🎯 一键部署 (推荐)

#### 第一步：克隆项目
```bash
git clone <repository-url>
cd joinai-vibe-coding
```

#### 第二步：配置API密钥
```bash
# 创建环境配置文件
cat > .env << 'EOF'
# JoinAI Vibe Coding v5.0 环境配置
CUSTOM_API_KEY=your-siliconflow-api-key
DEEPSEEK_API_KEY=your-deepseek-api-key
QWEN_CODER_API_KEY=your-qwen-api-key
EOF

# 编辑.env文件，填入真实的API密钥
nano .env  # 或使用其他编辑器
```

#### 第三步：一键部署
```bash
# 给部署脚本执行权限
chmod +x deploy-v5.sh

# 执行一键部署
./deploy-v5.sh
```

#### 第四步：验证部署
部署完成后，脚本会自动进行健康检查。您也可以手动验证：

```bash
# 检查服务状态
docker-compose -f docker-compose.unified.yml ps

# 检查后端健康
curl http://localhost:8000/health

# 检查前端访问
curl http://localhost:3010
```

### 🌐 服务访问地址
部署成功后，您可以通过以下地址访问各项服务：

| 服务 | 地址 | 说明 |
|------|------|------|
| **前端应用** | http://localhost:3010 | 主要用户界面 |
| **后端API** | http://localhost:8000 | RESTful API服务 |
| **API文档** | http://localhost:8000/docs | Swagger UI交互式文档 |
| **管理接口** | http://localhost:8000/api/admin/stats | 系统统计信息 |
| **健康检查** | http://localhost:8000/health | 服务健康状态 |

### v5.0 架构特性
- ✅ **完全前后端分离** - 前端纯静态，后端包含所有业务逻辑
- ✅ **提示词隔离** - 前端代码不包含任何AI提示词
- ✅ **统一镜像部署** - 2容器架构，简化运维
- ✅ **热更新支持** - 代码修改实时生效

### 🔧 常见问题解答

#### Q1: MongoDB权限问题
**问题**: 容器启动时出现MongoDB权限错误
```
MongoDB: Permission denied
```

**解决方案**:
```bash
# 修复数据目录权限
sudo chown -R 999:999 ./data/db
# 或者删除数据目录重新创建
rm -rf ./data && mkdir -p ./data/db
```

#### Q2: 端口占用问题
**问题**: 端口3010或8000已被占用

**解决方案**:
```bash
# 查看端口占用
lsof -i :3010
lsof -i :8000

# 停止占用端口的进程，或修改docker-compose.unified.yml中的端口映射
```

#### Q3: API密钥配置问题
**问题**: AI生成功能不工作，提示API密钥错误

**解决方案**:
1. 确保.env文件中的API密钥正确
2. 重启服务使配置生效：
```bash
docker-compose -f docker-compose.unified.yml restart
```

#### Q4: 服务启动缓慢
**问题**: 首次启动需要很长时间

**解决方案**:
- 首次启动需要下载Docker镜像，请耐心等待
- 可以预先拉取基础镜像：
```bash
docker pull ubuntu:22.04
```

### 🛠️ 管理命令

```bash
# 查看服务状态
docker-compose -f docker-compose.unified.yml ps

# 查看实时日志
docker-compose -f docker-compose.unified.yml logs -f

# 重启服务
docker-compose -f docker-compose.unified.yml restart

# 停止服务
docker-compose -f docker-compose.unified.yml down

# 完全清理（包括数据）
docker-compose -f docker-compose.unified.yml down -v
docker system prune -f
```

### 📊 功能测试

部署完成后，建议运行功能测试脚本验证系统：

```bash
# 运行自动化测试
./test-v5.sh

# 查看测试结果
# 正常情况下应该有80%以上的通过率
```

### 🔄 开发调试
```bash
# 查看服务状态
docker-compose -f docker-compose.unified.yml ps

# 查看实时日志
docker-compose -f docker-compose.unified.yml logs -f

# 重启特定服务
docker-compose -f docker-compose.unified.yml restart frontend
docker-compose -f docker-compose.unified.yml restart backend
```

## 🏗️ v5.0 架构概览

### 新架构设计
```
v5.0 架构 (2容器):
┌─────────────────────────┐  ┌─────────────┐
│     Backend Container   │  │  Frontend   │
│  ┌─────────┐ ┌────────┐ │  │  Container  │
│  │MongoDB  │ │FastAPI │ │  │             │
│  │Service  │ │+提示词 │ │◄─┤  Next.js    │
│  └─────────┘ └────────┘ │  │  纯静态     │
└─────────────────────────┘  └─────────────┘
              │
              ▼
       ┌─────────────────┐
       │   AI服务        │
       │   SiliconFlow   │
       │   DeepSeek V3   │
       └─────────────────┘
```

### 部署模式对比
| 特性 | v4.x (3容器) | v5.0 (2容器) |
|------|-------------|-------------|
| 容器数量 | 3个 | 2个 |
| 提示词位置 | 前后端都有 | 仅后端 |
| 部署复杂度 | 中等 | 简化 |
| 安全性 | 一般 | 高 |
| 维护成本 | 中等 | 低 |

### v5.0 核心组件

#### 统一镜像 (`docker/`)
```
docker/
├── Dockerfile.unified       # 统一基础镜像
├── scripts/
│   ├── start.sh            # 主启动脚本
│   ├── start-frontend.sh   # 前端启动脚本
│   └── start-backend.sh    # 后端启动脚本
└── supervisor/
    └── backend.conf        # 后端服务管理
```

#### 后端服务 (`./backend/`) - 包含所有业务逻辑
```
backend/
├── app/
│   ├── main.py              # FastAPI应用入口
│   ├── config.py            # 配置管理
│   ├── database.py          # MongoDB连接
│   ├── session.py           # 会话管理
│   ├── models.py            # 数据模型
│   ├── prompts.py           # AI提示词管理 ⭐
│   └── routers/
│       ├── projects.py      # 项目管理API
│       ├── ai.py           # AI生成API
│       └── admin.py        # 管理员API
├── requirements.txt         # Python依赖
└── .env                    # 环境配置
```

#### 前端应用 (`./`) - 纯静态UI
```
├── app/                    # Next.js应用目录
│   ├── projects/          # 项目管理页面
│   └── layout.tsx         # 根布局
├── components/            # 共享组件
│   ├── editor/           # 代码编辑器
│   └── preview/          # 预览组件
├── lib/                  # 工具库
│   ├── api-client.ts     # API客户端
│   └── utils.ts          # 工具函数
└── public/               # 静态资源
```

#### 部署配置
```
├── docker-compose.unified.yml  # v5.0部署配置
├── docker-compose.existing.yml # v4.x兼容配置
├── build-unified.sh           # 镜像构建脚本
├── deploy-v5.sh              # v5.0部署脚本
└── verify-v5.sh              # 系统验证脚本
```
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

## 🔌 API接口概览

### 前后端通信架构
v5.0采用完全前后端分离架构：
- **前端**: 纯静态Next.js应用，负责UI展示和用户交互
- **后端**: FastAPI服务，包含所有业务逻辑和AI提示词
- **通信**: RESTful API + Server-Sent Events (流式响应)
- **会话管理**: 基于HTTP Header的轻量级会话系统

### 核心API端点

#### 🤖 AI生成接口
```bash
# 首次生成 (流式响应)
POST /api/ai/ask-ai
Content-Type: application/json
Accept: text/event-stream

{
  "prompt": "创建一个登录页面",
  "mode": "ui",
  "model": "deepseek-chat"
}

# 局部修改 (JSON响应)
PUT /api/ai/ask-ai
Content-Type: application/json

{
  "prompt": "把按钮改成绿色",
  "html": "<button>登录</button>",
  "selectedElementHtml": "<button>登录</button>",
  "mode": "ui",
  "model": "deepseek-chat"
}
```

#### 📁 项目管理接口
```bash
# 获取项目列表
GET /api/projects
X-Session-ID: your-session-id

# 创建项目
POST /api/projects
Content-Type: application/json
X-Session-ID: your-session-id

{
  "name": "我的项目",
  "description": "项目描述",
  "project_type": "ui"
}

# 更新项目
PUT /api/projects/{project_id}
Content-Type: application/json
X-Session-ID: your-session-id

{
  "name": "更新的项目名",
  "content": "<html>...</html>"
}
```

#### 🛠️ 管理员接口
```bash
# 系统统计
GET /api/admin/stats

# 清理过期会话
POST /api/admin/cleanup/sessions
```

#### 🏥 系统接口
```bash
# 健康检查
GET /health

# API文档
GET /docs
```

### 请求/响应格式

#### 成功响应
```json
{
  "data": {...},
  "message": "操作成功",
  "timestamp": "2025-08-06T12:00:00Z"
}
```

#### 错误响应
```json
{
  "detail": "错误描述",
  "error": {
    "code": "ERROR_CODE",
    "message": "详细错误信息"
  },
  "timestamp": "2025-08-06T12:00:00Z"
}
```

#### 流式响应 (AI生成)
```
data: {"type": "content", "content": "<html>"}

data: {"type": "content", "content": "<head>"}

data: {"type": "done"}
```

### 会话管理
- **会话ID传递**: 通过`X-Session-ID`头部传递
- **自动创建**: 如不提供会话ID，系统自动创建
- **数据隔离**: 不同会话的数据完全隔离
- **有效期**: 默认7天，支持自动清理

### 📚 完整API文档
访问 http://localhost:8000/docs 查看完整的交互式API文档，包括：
- 所有API端点的详细说明
- 请求参数和响应格式
- 在线测试功能
- 数据模型定义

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

