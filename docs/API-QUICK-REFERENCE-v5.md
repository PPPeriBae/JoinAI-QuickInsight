# JoinAI Vibe Coding v5.0 API 快速参考

## 🚀 基础信息
- **Base URL**: `http://localhost:8000`
- **前端地址**: `http://localhost:3010`
- **API文档**: `http://localhost:8000/docs`
- **认证方式**: 会话管理 (`X-Session-ID` header)
- **响应格式**: JSON + Server-Sent Events

## 🤖 AI生成接口

### 首次生成 (流式)
```bash
POST /api/ai/ask-ai
Content-Type: application/json
Accept: text/event-stream

{
  "prompt": "创建一个登录页面",
  "mode": "ui",
  "model": "deepseek-chat"
}
```

### 局部修改 (JSON)
```bash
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

## 📁 项目管理接口

### 获取项目列表
```bash
GET /api/projects
X-Session-ID: your-session-id
```

### 创建项目
```bash
POST /api/projects
Content-Type: application/json
X-Session-ID: your-session-id

{
  "name": "我的项目",
  "description": "项目描述",
  "project_type": "ui"
}
```

### 获取项目详情
```bash
GET /api/projects/{project_id}
X-Session-ID: your-session-id
```

### 更新项目
```bash
PUT /api/projects/{project_id}
Content-Type: application/json
X-Session-ID: your-session-id

{
  "name": "更新的项目名",
  "content": "<html>...</html>"
}
```

### 删除项目
```bash
DELETE /api/projects/{project_id}
X-Session-ID: your-session-id
```

## 🛠️ 管理员接口

### 系统统计
```bash
GET /api/admin/stats
```

### 清理过期会话
```bash
POST /api/admin/cleanup/sessions
```

### 清理孤立项目
```bash
POST /api/admin/cleanup/projects
```

## 🏥 系统接口

### 健康检查
```bash
GET /health
```

### API文档
```bash
GET /docs          # Swagger UI
GET /redoc         # ReDoc
GET /openapi.json  # OpenAPI规范
```

## 📝 响应格式

### 成功响应
```json
{
  "data": {...},
  "message": "操作成功",
  "timestamp": "2025-08-06T12:00:00Z"
}
```

### 错误响应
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

### 流式响应 (AI生成)
```
data: {"type": "content", "content": "<html>"}

data: {"type": "content", "content": "<head>"}

data: {"type": "done"}
```

## 🔧 快速测试命令

### 测试后端健康
```bash
curl http://localhost:8000/health
```

### 测试AI生成
```bash
curl -X POST http://localhost:8000/api/ai/ask-ai \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -d '{"prompt": "创建一个简单的HTML页面", "mode": "ui", "model": "deepseek-chat"}'
```

### 测试项目创建
```bash
curl -X POST http://localhost:8000/api/projects \
  -H "Content-Type: application/json" \
  -H "X-Session-ID: test-session" \
  -d '{"name": "测试项目", "description": "API测试", "project_type": "ui"}'
```

### 测试系统统计
```bash
curl http://localhost:8000/api/admin/stats
```

## 🚀 部署命令

### 一键部署
```bash
./deploy-v5.sh
```

### 查看服务状态
```bash
docker-compose -f docker-compose.unified.yml ps
```

### 查看日志
```bash
docker-compose -f docker-compose.unified.yml logs -f
```

### 重启服务
```bash
docker-compose -f docker-compose.unified.yml restart
```

### 停止服务
```bash
docker-compose -f docker-compose.unified.yml down
```

## 📚 更多信息

- **完整API文档**: http://localhost:8000/docs
- **项目文档**: README.md
- **更新日志**: CHANGELOG.md
- **架构说明**: ARCHITECTURE-MIGRATION-v5.0.md
