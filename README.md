# 聚智氛围编程助手

## 目录

- [运行](#运行)
  - [方式一：Docker 离线部署（推荐）](#方式一docker-离线部署推荐)
  - [方式二：本地开发模式](#方式二本地开发模式)
- [代码结构](#代码结构)
  - [后端](#后端appapi)
  - [前端](#前端componentseditor)
  - [提示词模板](#提示词模板)
  - [静态文件](#静态文件public)
- [版本更新记录](#版本更新记录)
- [功能](#功能)
  - [UI 助手](#ui-助手)
  - [PPT 助手](#ppt-助手)

## 运行

### 方式一：Docker 离线部署（推荐）

#### 🚀 **快速启动**

```bash
# 1. 克隆项目
git clone <repository-url>
cd joinai-vibe-coding

# 2. 构建并启动服务
./deploy-offline.sh build
./deploy-offline.sh start

# 3. 访问服务
# 前端：http://localhost:3010
# 后端API：http://localhost:8079
```

#### 📋 **详细操作说明**

**构建镜像：**
```bash
./deploy-offline.sh build
```
- 构建包含前后端环境的Docker镜像
- 镜像名称：`joinai-offline:latest`
- 包含Node.js v20.19.4、Python 3.11、MongoDB 7.0等运行环境

**启动服务：**
```bash
./deploy-offline.sh start
```
- 启动前端服务（端口3010）和后端服务（端口8079）
- 自动创建Docker网络和数据卷
- 支持代码热更新（通过volume挂载）

**管理服务：**
```bash
# 查看服务状态
./deploy-offline.sh status

# 查看服务日志
./deploy-offline.sh logs

# 停止服务
./deploy-offline.sh stop

# 重启服务
./deploy-offline.sh restart

# 清理服务和数据
./deploy-offline.sh clean
```

#### 🔧 **配置说明**

**环境变量配置：**
- 统一配置文件：项目根目录的 `.env` 文件
- 端口配置：通过环境变量 `BACKEND_PORT`、`FRONTEND_PORT` 等设置
- 支持自定义API密钥和模型配置

**数据持久化：**
- MongoDB数据：`joinai-mongodb-data` volume
- 前端构建缓存：`joinai-frontend-cache` volume

#### 🎯 **架构特点**

- **前后端分离**：前端Next.js + 后端FastAPI
- **代码与环境分离**：镜像只包含运行环境，代码通过volume挂载
- **动态依赖安装**：启动时自动检测并安装前后端依赖
- **离线部署**：支持完全离线环境运行

---

### 方式二：本地开发模式

#### 📝 **环境准备**

参考 `.env.example` 创建  `.env`，填写大模型 API

#### 🚀 **启动前端**

```bash
npm install
npm run dev
```

默认端口：3010

#### 🐍 **启动后端**

```bash
cd backend
pip install -r requirements.txt
python start.py
```

默认端口：8079


## 代码结构

### 🏗️ **项目架构**

本项目采用**前后端分离架构**：
- **前端**：Next.js (React) - 负责用户界面和交互
- **后端**：FastAPI (Python) - 负责AI接口和数据处理
- **数据库**：MongoDB - 存储项目和用户数据

### 📁 **目录结构**

```
joinai-vibe-coding/
├── app/                    # Next.js 应用目录
│   ├── (public)/          # 公共页面
│   ├── projects/          # 项目相关页面
│   └── layout.tsx         # 根布局
├── components/            # React 组件
│   ├── editor/           # 编辑器组件
│   ├── ui/               # UI 基础组件
│   └── ...
├── hooks/                # React Hooks
├── lib/                  # 工具库和配置
├── backend/              # FastAPI 后端
│   ├── app/             # 后端应用代码
│   ├── requirements.txt # Python 依赖
│   └── start.py         # 启动脚本
├── docker/              # Docker 配置
│   ├── Dockerfile.offline    # 离线部署镜像
│   └── scripts-offline/      # 启动脚本
└── deploy-offline.sh    # 部署管理脚本
```

### 🔌 **后端API（`./backend/app`）**

**核心接口：**
- `POST /api/v1/ai/generate` - AI代码生成
- `PUT /api/v1/ai/modify` - AI代码修改
- `GET /api/v1/projects` - 获取项目列表
- `POST /api/v1/projects` - 创建新项目
- `GET /health` - 健康检查

**API文档：**
- Swagger UI: `http://localhost:8000/docs`
- ReDoc: `http://localhost:8000/redoc`

### 🎨 **前端组件（`./components`）**

**核心组件：**
- `editor/` - 代码编辑器和AI对话界面
- `preview/` - 实时预览组件
- `my-projects/` - 项目管理组件
- `ui/` - 基础UI组件库

### 📝 **配置和工具**

**前端配置：**
- `lib/api-client.ts` - API客户端封装
- `lib/offline-prompts.ts` - 离线提示词模板
- `hooks/useAI.ts` - AI功能Hook

**静态资源：**
- `public/` - 图标、字体、模板等静态文件

## 版本更新记录

### 🚀 **v5.0.13 (2025-08-07)**
- **项目文件结构全面清理** - 归档过时文件，优化开发环境
- **Docker架构优化** - 实现代码与环境分离，支持动态依赖安装
- **前端架构清理** - 恢复纯前后端分离架构，删除冗余服务端文件

### 🔄 **v5.0.12 (2025-08-07)**
- **前端架构清理** - 删除Next.js API路由，恢复前后端分离纯净性
- **依赖优化** - 修复TypeScript类型冲突，优化组件引用

### 🐛 **v5.0.11 (2025-08-07)**
- **Fork仓库同步** - 与上游仓库合并，集成最新功能

### 🎨 **v5.0.10 (2025-08-06)**
- **前端样式优化** - 完善UI组件和主题切换功能

### 📦 **历史版本**
- **2025/07/31** - 完善离线功能和修复字符编码问题 [详情](https://github.com/oosk-hu/joinai-vibe-coding/pull/1#issue-3277851637)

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

---

## 🔧 技术说明

### 🐳 **Docker 部署架构**

**镜像特点：**
- **环境与代码分离** - 镜像只包含运行环境，代码通过volume挂载
- **动态依赖安装** - 启动时自动检测并安装前后端依赖
- **多服务集成** - 单镜像包含前端、后端、数据库环境

**技术栈：**
- **基础镜像**: Ubuntu 22.04
- **Node.js**: v20.19.4
- **Python**: 3.11
- **MongoDB**: 7.0
- **进程管理**: Supervisor

### 🛠️ **故障排除**

**常见问题：**

1. **端口占用**
   ```bash
   # 检查端口占用
   lsof -i :3010
   lsof -i :8079

   # 停止服务后重新启动
   ./deploy-offline.sh stop
   ./deploy-offline.sh start
   ```

2. **Docker空间不足**
   ```bash
   # 清理Docker缓存
   docker system prune -f
   docker volume prune -f
   ```

3. **依赖安装失败**
   ```bash
   # 重新构建镜像
   ./deploy-offline.sh clean
   ./deploy-offline.sh build
   ```

4. **服务启动失败**
   ```bash
   # 查看详细日志
   ./deploy-offline.sh logs

   # 检查服务状态
   ./deploy-offline.sh status
   ```

### 📚 **相关文档**

- [CHANGELOG.md](./CHANGELOG.md) - 详细版本更新记录
- [docs/API-DOCUMENTATION.md](./docs/API-DOCUMENTATION.md) - API接口文档
- [OFFLINE-DEPLOYMENT.md](./OFFLINE-DEPLOYMENT.md) - 离线部署指南

### 🤝 **贡献指南**

1. Fork 项目
2. 创建功能分支 (`git checkout -b feature/AmazingFeature`)
3. 提交更改 (`git commit -m 'Add some AmazingFeature'`)
4. 推送到分支 (`git push origin feature/AmazingFeature`)
5. 打开 Pull Request

### 📄 **许可证**

本项目采用 MIT 许可证 - 查看 [LICENSE](LICENSE) 文件了解详情。
