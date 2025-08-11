# URL前缀修改文档

本文档记录了为前端和后端添加URL前缀所需的所有修改内容。

## 📋 修改概述

### 目标
- **前端页面URL前缀**: `/agentV2/general-agent/vibe-coding`
- **后端API URL前缀**: `/agentV2/general-agent/vibe-coding/backend`

### 修改前后对比
```
原前端: http://localhost:3000/
新前端: http://localhost:3000/agentV2/general-agent/vibe-coding/

原后端: http://localhost:8000/api/ai/ask-ai
新后端: http://localhost:8000/agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai
```

---

## 🔧 后端修改

### 1. `backend/app/main.py`
**作用**: FastAPI主应用路由注册
**修改内容**: 更新所有路由前缀

```python
# 修改前
app.include_router(projects.router, prefix="/api/projects", tags=["项目"])
app.include_router(ai.router, prefix="/api/ai", tags=["AI生成"])
app.include_router(admin.router, prefix="/api/admin", tags=["管理员"])

# 修改后
app.include_router(projects.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/projects", tags=["项目"])
app.include_router(ai.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/ai", tags=["AI生成"])
app.include_router(admin.router, prefix="/agentV2/general-agent/vibe-coding/backend/api/admin", tags=["管理员"])
```

**解释**: 为所有后端API路由添加统一前缀，确保后端服务在指定路径下可访问。

---

## 🌐 前端配置修改

### 2. `next.config.ts`
**作用**: Next.js应用配置
**修改内容**: 添加basePath和assetPrefix配置

```typescript
// 修改前
const nextConfig: NextConfig = {
  eslint: {
    ignoreDuringBuilds: true,
  },
  devIndicators: {
    buildActivity: false,
    buildActivityPosition: 'bottom-right',
  },
  output: 'standalone',
  // ...
};

// 修改后
const nextConfig: NextConfig = {
  basePath: '/agentV2/general-agent/vibe-coding',
  assetPrefix: '/agentV2/general-agent/vibe-coding',
  eslint: {
    ignoreDuringBuilds: true,
  },
  devIndicators: {
    position: 'bottom-right',
  },
  output: 'standalone',
  // ...
};
```

**解释**: 
- `basePath`: 为所有页面路由添加前缀
- `assetPrefix`: 为静态资源添加前缀
- 修复了已弃用的配置项

---

## 📡 前端API调用修改

### 3. `lib/api-client.ts`
**作用**: API客户端，处理与后端的通信
**修改内容**: 更新所有API端点路径

#### 3.1 项目相关API
```typescript
// 修改前
const response = await this.client.get<Project[]>('/api/projects');
const response = await this.client.post<Project>('/api/projects', projectData);
const response = await this.client.get<Project>(`/api/projects/${id}`);
const response = await this.client.put<Project>(`/api/projects/${id}`, updateData);
await this.client.delete(`/api/projects/${id}`);

// 修改后
const response = await this.client.get<Project[]>('/agentV2/general-agent/vibe-coding/backend/api/projects');
const response = await this.client.post<Project>('/agentV2/general-agent/vibe-coding/backend/api/projects', projectData);
const response = await this.client.get<Project>(`/agentV2/general-agent/vibe-coding/backend/api/projects/${id}`);
const response = await this.client.put<Project>(`/agentV2/general-agent/vibe-coding/backend/api/projects/${id}`, updateData);
await this.client.delete(`/agentV2/general-agent/vibe-coding/backend/api/projects/${id}`);
```

#### 3.2 AI生成API
```typescript
// 修改前
const response = await fetch(`${API_BASE_URL}/api/ai/ask-ai`, {

// 修改后
const response = await fetch(`${API_BASE_URL}/agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai`, {
```

#### 3.3 健康检查API
```typescript
// 修改前
const response = await this.client.get('/health');

// 修改后
const response = await this.client.get('/agentV2/general-agent/vibe-coding/backend/health');
```

**解释**: 更新所有axios客户端和fetch调用，确保前端能正确访问新的后端API路径。

### 4. `components/editor/ask-ai/index.tsx`
**作用**: AI对话组件，包含直接的API调用
**修改内容**: 更新硬编码的API URL

#### 4.1 PUT请求（局部修改）
```typescript
// 修改前
const request = await fetch("http://localhost:8000/api/ai/ask-ai", {
  method: "PUT",
  // ...
});

// 修改后
const request = await fetch("http://localhost:8000/agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai", {
  method: "PUT",
  // ...
});
```

#### 4.2 POST请求（首次生成）
```typescript
// 修改前
const request = await fetch("http://localhost:8000/api/ai/ask-ai", {
  method: "POST",
  // ...
});

// 修改后
const request = await fetch("http://localhost:8000/agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai", {
  method: "POST",
  // ...
});
```

**解释**: 修复组件中硬编码的API URL，确保AI功能正常工作。

---

## 🖼️ 静态资源路径修改

### 5. `lib/consts.ts`
**作用**: 默认HTML模板，包含静态资源引用
**修改内容**: 更新硬编码的静态资源路径

```html
<!-- 修改前 -->
<img class="logo" src="/logo.png" alt="聚智 Logo">
<img src="/ui.png" alt="UI 设计示例">
<img src="/ppt.png" alt="PPT 设计示例">
<img src="/chart.png" alt="数据可视化示例">

<!-- 修改后 -->
<img class="logo" src="/agentV2/general-agent/vibe-coding/logo.png" alt="聚智 Logo">
<img src="/agentV2/general-agent/vibe-coding/ui.png" alt="UI 设计示例">
<img src="/agentV2/general-agent/vibe-coding/ppt.png" alt="PPT 设计示例">
<img src="/agentV2/general-agent/vibe-coding/chart.png" alt="数据可视化示例">
```

**解释**: 更新默认HTML模板中的静态资源路径，确保轮播图等元素能正确显示。

---

## 🔍 其他需要注意的文件

### 6. 音频文件路径（待修复）
**文件**: `components/editor/ask-ai/index.tsx`
**问题**: 音频文件路径需要更新

```typescript
// 当前（有问题）
<source src="/success.mp3" type="audio/mpeg" />

// 需要修改为
<source src="/agentV2/general-agent/vibe-coding/success.mp3" type="audio/mpeg" />
```

### 7. Metadata图标路径（可选修复）
**文件**: `app/layout.tsx`
**问题**: OpenGraph图片和图标路径

```typescript
// 当前
openGraph: {
  images: [{ url: "/logo.png" }],
},
icons: {
  icon: "/logo.png",
}

// 建议修改为（可选）
openGraph: {
  images: [{ url: "/agentV2/general-agent/vibe-coding/logo.png" }],
},
icons: {
  icon: "/agentV2/general-agent/vibe-coding/logo.png",
}
```

---

## ✅ 验证清单

### 前端验证
- [ ] 主页访问: `http://localhost:3010/agentV2/general-agent/vibe-coding/`
- [ ] 项目页面: `http://localhost:3010/agentV2/general-agent/vibe-coding/projects/new`
- [ ] 静态资源: `http://localhost:3010/agentV2/general-agent/vibe-coding/logo.png`

### 后端验证
- [ ] AI API: `http://localhost:8000/agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai`
- [ ] 项目API: `http://localhost:8000/agentV2/general-agent/vibe-coding/backend/api/projects`
- [ ] 健康检查: `http://localhost:8000/agentV2/general-agent/vibe-coding/backend/health`

### 功能验证
- [ ] 页面路由正常跳转
- [ ] AI对话功能正常
- [ ] 项目保存和加载功能正常
- [ ] 静态资源（图片、字体等）正常加载

---

## 🚀 启动说明

### 前端启动
```bash
cd /Users/apple/Desktop/joinAI-vibe-coding
npm run dev
# 访问: http://localhost:3010/agentV2/general-agent/vibe-coding/
```

### 后端启动
```bash
cd /Users/apple/Desktop/joinAI-vibe-coding/backend
python start.py
# API基础路径: http://localhost:8000/agentV2/general-agent/vibe-coding/backend/
```

---

## 📝 注意事项

1. **自动处理**: Next.js的`basePath`会自动处理大部分内部路由和Link组件
2. **硬编码路径**: 需要手动更新所有硬编码的静态资源路径
3. **API调用**: 需要更新所有直接的fetch调用和axios配置
4. **开发环境**: 在开发环境中，端口可能是3010而不是3000
5. **构建验证**: 修改后建议运行`npm run build`验证配置正确性

---

## 🔗 URL映射总结

| 类型 | 修改前 | 修改后 |
|------|--------|--------|
| 前端主页 | `http://localhost:3000/` | `http://localhost:3000/agentV2/general-agent/vibe-coding/` |
| 前端项目页 | `http://localhost:3000/projects/new` | `http://localhost:3000/agentV2/general-agent/vibe-coding/projects/new` |
| AI API | `http://localhost:8000/api/ai/ask-ai` | `http://localhost:8000/agentV2/general-agent/vibe-coding/backend/api/ai/ask-ai` |
| 项目API | `http://localhost:8000/api/projects` | `http://localhost:8000/agentV2/general-agent/vibe-coding/backend/api/projects` |
| 静态资源 | `http://localhost:3000/logo.png` | `http://localhost:3000/agentV2/general-agent/vibe-coding/logo.png` |

该文档涵盖了所有必要的修改，确保应用在新的URL结构下正常运行。