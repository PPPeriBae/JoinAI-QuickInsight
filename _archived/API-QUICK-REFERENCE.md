# JoinAI Vibe Coding API 快速参考

## 🚀 基础信息
- **Base URL**: `http://localhost:8000`
- **认证**: `Authorization: Bearer <token>`
- **格式**: JSON

## 🔐 认证接口

### 用户注册
```bash
POST /api/auth/register
{
  "username": "testuser",
  "email": "test@example.com",
  "password": "password123"
}
```

### 用户登录
```bash
POST /api/auth/login
{
  "username": "testuser",
  "password": "password123"
}
```

### 获取用户信息
```bash
GET /api/auth/me
Authorization: Bearer <token>
```

## 📁 项目管理

### 创建项目
```bash
POST /api/projects
Authorization: Bearer <token>
{
  "name": "项目名称",
  "description": "项目描述",
  "project_type": "ui"
}
```

### 获取项目列表
```bash
GET /api/projects
Authorization: Bearer <token>
```

### 获取单个项目
```bash
GET /api/projects/{id}
Authorization: Bearer <token>
```

### 更新项目
```bash
PUT /api/projects/{id}
Authorization: Bearer <token>
{
  "name": "新名称",
  "content": "<h1>内容</h1>",
  "prompts": ["提示词"]
}
```

### 删除项目
```bash
DELETE /api/projects/{id}
Authorization: Bearer <token>
```

## 🤖 AI生成

### AI代码生成 (流式)
```bash
POST /api/ai/generate
Authorization: Bearer <token>
Accept: text/event-stream
{
  "prompt": "创建一个HTML页面",
  "project_type": "ui"
}
```

## 📊 状态码
- `200` - 成功
- `201` - 创建成功
- `400` - 请求错误
- `401` - 未认证
- `404` - 不存在
- `422` - 验证失败
- `500` - 服务器错误

## 🔧 快速测试

### 完整流程测试
```bash
# 1. 用户注册
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{"username": "test", "password": "123456"}'

# 2. 用户登录 (获取token)
TOKEN=$(curl -s -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "test", "password": "123456"}' | jq -r '.access_token')

# 3. 创建项目
curl -X POST http://localhost:8000/api/projects \
  -H "Authorization: Bearer $TOKEN" \
  -H "Content-Type: application/json" \
  -d '{"name": "测试项目", "project_type": "ui"}'

# 4. 获取项目列表
curl -X GET http://localhost:8000/api/projects \
  -H "Authorization: Bearer $TOKEN"
```

## 🌐 前端集成

### JavaScript示例
```javascript
// 登录
const response = await fetch('/api/auth/login', {
  method: 'POST',
  headers: { 'Content-Type': 'application/json' },
  body: JSON.stringify({ username: 'test', password: '123456' })
});
const { access_token } = await response.json();

// 使用token调用API
const projects = await fetch('/api/projects', {
  headers: { 'Authorization': `Bearer ${access_token}` }
}).then(r => r.json());
```

### 流式响应处理
```javascript
const response = await fetch('/api/ai/generate', {
  method: 'POST',
  headers: {
    'Authorization': `Bearer ${token}`,
    'Content-Type': 'application/json',
    'Accept': 'text/event-stream'
  },
  body: JSON.stringify({ prompt: '创建HTML页面' })
});

const reader = response.body.getReader();
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  
  const chunk = decoder.decode(value);
  const lines = chunk.split('\n');
  
  for (const line of lines) {
    if (line.startsWith('data: ')) {
      const data = JSON.parse(line.slice(6));
      if (data.content) {
        console.log('生成内容:', data.content);
      }
    }
  }
}
```

## 🔗 相关链接
- **完整文档**: [API-DOCUMENTATION.md](./API-DOCUMENTATION.md)
- **Swagger UI**: http://localhost:8000/docs
- **健康检查**: http://localhost:8000/health
