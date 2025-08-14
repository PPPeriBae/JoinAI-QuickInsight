# URL前缀配置指南

## 🎯 概述

这个项目现在支持通过环境变量来统一管理前端和后端的URL前缀，无需修改代码即可更改路径配置。

## 🚀 快速开始

### 方法1：使用配置脚本（推荐）

```bash
# 运行配置脚本
./scripts/setup-url-config.sh
```

脚本会引导您选择：
1. 当前配置 (`/agentV2/general-agent/vibe-coding`)
2. 无前缀配置（根路径）
3. 自定义配置

### 方法2：手动创建配置文件

创建 `.env.local` 文件：

```bash
# URL前缀配置
NEXT_PUBLIC_FRONTEND_BASE_PATH=/agentV2/general-agent/vibe-coding
NEXT_PUBLIC_BACKEND_BASE_PATH=/agentV2/general-agent/vibe-coding/backend
NEXT_PUBLIC_API_BASE_URL=http://localhost:8000
NEXT_PUBLIC_FRONTEND_URL=http://localhost:3010
BACKEND_BASE_PATH=/agentV2/general-agent/vibe-coding/backend
```

## 📋 配置变量说明

### 前端配置（Next.js）

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `NEXT_PUBLIC_FRONTEND_BASE_PATH` | 前端页面路径前缀 | `/agentV2/general-agent/vibe-coding` |
| `NEXT_PUBLIC_BACKEND_BASE_PATH` | 后端API路径前缀 | `/agentV2/general-agent/vibe-coding/backend` |
| `NEXT_PUBLIC_API_BASE_URL` | 后端服务器地址 | `http://localhost:8000` |
| `NEXT_PUBLIC_FRONTEND_URL` | 前端服务器地址 | `http://localhost:3010` |

### 后端配置（Python）

| 变量名 | 说明 | 示例 |
|--------|------|------|
| `BACKEND_BASE_PATH` | 后端API路径前缀 | `/agentV2/general-agent/vibe-coding/backend` |

## 🔧 配置示例

### 无前缀配置（根路径）

```bash
NEXT_PUBLIC_FRONTEND_BASE_PATH=
NEXT_PUBLIC_BACKEND_BASE_PATH=
BACKEND_BASE_PATH=
```

**访问地址：**
- 前端: `http://localhost:3010/`
- 后端API: `http://localhost:8000/api/`

### 自定义前缀配置

```bash
NEXT_PUBLIC_FRONTEND_BASE_PATH=/my-app
NEXT_PUBLIC_BACKEND_BASE_PATH=/my-app/api
BACKEND_BASE_PATH=/my-app/api
```

**访问地址：**
- 前端: `http://localhost:3010/my-app/`
- 后端API: `http://localhost:8000/my-app/api/`

### 生产环境配置

```bash
NEXT_PUBLIC_FRONTEND_BASE_PATH=/prod/vibe-coding
NEXT_PUBLIC_BACKEND_BASE_PATH=/prod/vibe-coding/backend
NEXT_PUBLIC_API_BASE_URL=https://api.example.com
NEXT_PUBLIC_FRONTEND_URL=https://app.example.com
BACKEND_BASE_PATH=/prod/vibe-coding/backend
```

## 📁 系统架构

### 前端配置系统

```typescript
// lib/url-config.ts
export const URL_CONFIG = {
  FRONTEND_BASE_PATH: process.env.NEXT_PUBLIC_FRONTEND_BASE_PATH || '默认值',
  BACKEND_BASE_PATH: process.env.NEXT_PUBLIC_BACKEND_BASE_PATH || '默认值',
  // ...
};

// 工具函数
export const urlUtils = {
  buildApiUrl: (path: string) => string,
  buildPageUrl: (path: string) => string,
  buildAssetUrl: (path: string) => string,
  // ...
};

// 预定义路径
export const apiPaths = {
  askAi: () => string,
  projects: () => string,
  // ...
};
```

### 后端配置系统

```python
# backend/app/url_config.py
class URLConfig:
    def __init__(self):
        self.BACKEND_BASE_PATH = os.getenv('BACKEND_BASE_PATH', '默认值')
    
    def get_projects_prefix(self) -> str:
        return f"{self.BACKEND_BASE_PATH}/api/projects"
    # ...

url_config = URLConfig()
```

## 🔄 迁移指南

### 从硬编码到配置化

#### 前端迁移

**之前（硬编码）：**
```typescript
const response = await fetch('/api/ai/ask-ai');
<img src="/logo.png" />
<Link href="/projects">Projects</Link>
```

**现在（配置化）：**
```typescript
import { apiPaths, assetPaths, pagePaths } from '@/lib/url-config';

const response = await fetch(apiPaths.askAi());
<img src={assetPaths.logo()} />
<Link href={pagePaths.projects()}>Projects</Link>
```

#### 后端迁移

**之前（硬编码）：**
```python
app.include_router(ai.router, prefix="/api/ai", tags=["AI生成"])
```

**现在（配置化）：**
```python
from app.url_config import url_config

app.include_router(ai.router, prefix=url_config.get_ai_prefix(), tags=["AI生成"])
```

## 🧪 测试和验证

### 启动应用

```bash
# 前端
npm run dev

# 后端
cd backend
python start.py
```

### 验证URL

根据您的配置，访问相应的URL：

**当前配置示例：**
- 前端主页: `http://localhost:3010/agentV2/general-agent/vibe-coding/`
- AI API: `http://localhost:8000/agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai`
- 静态资源: `http://localhost:3010/agentV2/general-agent/vibe-coding/logo.png`

### 验证脚本

```bash
# 检查前端配置
curl -I http://localhost:3010${NEXT_PUBLIC_FRONTEND_BASE_PATH}/

# 检查后端API
curl -I http://localhost:8000${NEXT_PUBLIC_BACKEND_BASE_PATH}/health

# 检查静态资源
curl -I http://localhost:3010${NEXT_PUBLIC_FRONTEND_BASE_PATH}/logo.png
```

## 🚀 部署配置

### Docker部署

在Docker环境中，可以通过环境变量传递配置：

```yaml
# docker-compose.yml
version: '3'
services:
  frontend:
    environment:
      - NEXT_PUBLIC_FRONTEND_BASE_PATH=/agentV2/general-agent/vibe-coding
      - NEXT_PUBLIC_BACKEND_BASE_PATH=/agentV2/general-agent/vibe-coding/backend
  
  backend:
    environment:
      - BACKEND_BASE_PATH=/agentV2/general-agent/vibe-coding/backend
```

### Nginx配置示例

```nginx
# nginx.conf
location /agentV2/general-agent/vibe-coding/ {
    proxy_pass http://frontend:3010/agentV2/general-agent/vibe-coding/;
}

location /agentV2/general-agent/vibe-coding/backend/ {
    proxy_pass http://backend:8000/agentV2/general-agent/vibe-coding/backend/;
}
```

## 🔍 故障排查

### 常见问题

1. **404错误**
   - 检查环境变量是否正确设置
   - 确认前后端都使用了相同的前缀配置

2. **静态资源加载失败**
   - 检查 `NEXT_PUBLIC_FRONTEND_BASE_PATH` 配置
   - 确认静态资源路径使用了 `assetPaths` 工具函数

3. **API调用失败**
   - 检查 `NEXT_PUBLIC_BACKEND_BASE_PATH` 配置
   - 确认API调用使用了 `apiPaths` 工具函数

### 调试工具

```bash
# 查看当前配置
cat .env.local

# 检查环境变量
echo $NEXT_PUBLIC_FRONTEND_BASE_PATH
echo $NEXT_PUBLIC_BACKEND_BASE_PATH

# 测试API连通性
curl -v http://localhost:8000${NEXT_PUBLIC_BACKEND_BASE_PATH}/health
```

## 📚 API参考

### urlUtils

- `buildApiUrl(path)` - 构建后端API URL
- `buildPageUrl(path)` - 构建前端页面URL  
- `buildAssetUrl(path)` - 构建静态资源URL
- `buildFullFrontendUrl(path)` - 构建完整前端URL

### 预定义路径

#### apiPaths
- `askAi()` - AI对话API
- `projects()` - 项目列表API
- `projectById(id)` - 项目详情API
- `health()` - 健康检查API

#### pagePaths
- `home()` - 主页
- `projects()` - 项目列表页
- `newProject()` - 新建项目页
- `projectDetail(namespace, repoId)` - 项目详情页

#### assetPaths
- `logo()` - Logo图片
- `ui()` - UI示例图片
- `ppt()` - PPT示例图片
- `chart()` - 图表示例图片

## ✅ 优势

1. **统一管理** - 所有URL前缀集中管理
2. **环境隔离** - 不同环境使用不同配置
3. **零代码修改** - 修改前缀无需改代码
4. **类型安全** - TypeScript提供类型检查
5. **向后兼容** - 支持现有代码逐步迁移