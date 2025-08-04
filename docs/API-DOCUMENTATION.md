# JoinAI Vibe Coding v4.0.0 API接口文档

## 📋 API概览

### 基础信息
- **API版本**: v4.0.0
- **基础URL**: `http://localhost:8000`
- **认证方式**: 无认证（会话管理）
- **响应格式**: JSON
- **字符编码**: UTF-8

### 🔄 会话管理机制
v4.0.0版本移除了JWT认证，采用简化的会话管理系统：

#### 会话ID传递
通过HTTP头部传递会话ID（可选）：
```http
X-Session-ID: your-session-id
```

#### 会话自动创建
- 如果不提供`X-Session-ID`，系统会自动创建新会话
- 会话ID在响应中返回，前端可保存用于后续请求
- 会话默认有效期为7天

#### 数据隔离
- 不同会话的数据完全隔离
- 项目、AI生成历史等都按会话ID分组
- 支持多用户并发使用

### 响应格式
#### 成功响应
```json
{
  "data": {...},
  "message": "操作成功",
  "timestamp": "2025-01-31T12:00:00Z"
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
  "timestamp": "2025-01-31T12:00:00Z"
}
```

### 常见HTTP状态码
- `200` - 请求成功
- `201` - 创建成功
- `400` - 请求参数错误
- `404` - 资源不存在
- `422` - 数据验证失败
- `500` - 服务器内部错误

---

## 🔄 会话管理

### 会话生命周期
1. **自动创建**: 首次API调用时自动创建会话
2. **会话保持**: 通过`X-Session-ID`头部维持会话
3. **自动过期**: 会话默认7天后过期
4. **数据隔离**: 不同会话的数据完全隔离

### 会话使用示例
```bash
# 首次调用（不提供会话ID）
curl -X POST http://localhost:8000/api/projects/ \
  -H "Content-Type: application/json" \
  -d '{"name": "测试项目", "project_type": "ui"}'

# 后续调用（使用会话ID）
curl -X GET http://localhost:8000/api/projects/ \
  -H "X-Session-ID: your-session-id-here"
```

---

## 📁 项目管理接口

### 1. 创建项目

**接口**: `POST /api/projects/`

**描述**: 创建新的项目

**请求头**:
- `X-Session-ID` (可选): 会话ID，不提供会自动创建

**请求参数**:
```json
{
  "name": "string",           // 项目名称，必填
  "description": "string",    // 项目描述，可选
  "project_type": "string"    // 项目类型，"ui" 或 "ppt"，默认"ui"
}
```

**响应示例**:
```json
{
  "id": "507f1f77bcf86cd799439012",
  "session_id": "uuid-session-id",
  "name": "我的测试项目",
  "description": "这是一个测试项目",
  "content": "",
  "prompts": [],
  "project_type": "ui",
  "created_at": "2025-01-31T12:00:00Z",
  "updated_at": "2025-01-31T12:00:00Z"
}
```

**curl示例**:
```bash
curl -X POST http://localhost:8000/api/projects/ \
  -H "Content-Type: application/json" \
  -H "X-Session-ID: your-session-id" \
  -d '{
    "name": "我的测试项目",
    "description": "这是一个测试项目",
    "project_type": "ui"
  }'
```

### 2. 获取项目列表

**接口**: `GET /api/projects/`

**描述**: 获取当前会话的所有项目

**请求头**:
- `X-Session-ID` (可选): 会话ID，不提供会自动创建

**响应示例**:
```json
[
  {
    "id": "507f1f77bcf86cd799439012",
    "session_id": "uuid-session-id",
    "name": "项目1",
    "description": "项目描述",
    "content": "<h1>Hello World</h1>",
    "prompts": ["创建一个简单的HTML页面"],
    "project_type": "ui",
    "created_at": "2025-01-31T12:00:00Z",
    "updated_at": "2025-01-31T12:30:00Z"
  }
]
```

**curl示例**:
```bash
curl -X GET http://localhost:8000/api/projects/ \
  -H "X-Session-ID: your-session-id"
```

### 3. 获取单个项目

**接口**: `GET /api/projects/{id}`

**描述**: 获取指定项目的详细信息

**请求头**:
- `X-Session-ID` (可选): 会话ID

**路径参数**:
- `id`: 项目ID

**响应示例**:
```json
{
  "id": "507f1f77bcf86cd799439012",
  "session_id": "uuid-session-id",
  "name": "项目名称",
  "description": "项目描述",
  "content": "<h1>项目内容</h1>",
  "prompts": ["提示词1", "提示词2"],
  "project_type": "ui",
  "created_at": "2025-01-31T12:00:00Z",
  "updated_at": "2025-01-31T12:30:00Z"
}
```

**curl示例**:
```bash
curl -X GET http://localhost:8000/api/projects/507f1f77bcf86cd799439012 \
  -H "X-Session-ID: your-session-id"
```

### 4. 更新项目

**接口**: `PUT /api/projects/{id}`

**描述**: 更新指定项目的信息

**请求头**:
- `X-Session-ID` (可选): 会话ID

**路径参数**:
- `id`: 项目ID

**请求参数**:
```json
{
  "name": "string",           // 项目名称，可选
  "description": "string",    // 项目描述，可选
  "content": "string",        // 项目内容，可选
  "prompts": ["string"]       // 提示词列表，可选
}
```

**响应示例**:
```json
{
  "id": "507f1f77bcf86cd799439012",
  "session_id": "uuid-session-id",
  "name": "更新后的项目名称",
  "description": "更新后的描述",
  "content": "<h1>更新后的内容</h1>",
  "prompts": ["提示词1", "提示词2"],
  "project_type": "ui",
  "created_at": "2025-01-31T12:00:00Z",
  "updated_at": "2025-01-31T13:00:00Z"
}
```

**curl示例**:
```bash
curl -X PUT http://localhost:8000/api/projects/507f1f77bcf86cd799439012 \
  -H "Content-Type: application/json" \
  -H "X-Session-ID: your-session-id" \
  -d '{
    "name": "更新后的项目名称",
    "content": "<h1>更新后的内容</h1>"
  }'
```

### 5. 删除项目

**接口**: `DELETE /api/projects/{id}`

**描述**: 删除指定项目

**请求头**:
- `X-Session-ID` (可选): 会话ID

**路径参数**:
- `id`: 项目ID

**响应示例**:
```json
{
  "message": "项目删除成功"
}
```

**curl示例**:
```bash
curl -X DELETE http://localhost:8000/api/projects/507f1f77bcf86cd799439012 \
  -H "X-Session-ID: your-session-id"
```

---

## 🤖 AI生成接口

### 1. AI代码生成

**接口**: `POST /api/ai/generate`

**描述**: 使用AI生成代码，支持流式响应

**请求头**:
- `X-Session-ID` (可选): 会话ID
- `Accept: text/event-stream` (可选): 启用流式响应

**请求参数**:
```json
{
  "prompt": "string",         // AI生成提示词，必填
  "project_type": "string",   // 项目类型，"ui" 或 "ppt"，默认"ui"
  "project_id": "string",     // 项目ID，可选，用于更新项目提示词历史
  "existing_content": "string" // 现有内容，可选，用于增量生成
}
```

**流式响应**: 
返回Server-Sent Events格式的流式数据

**curl示例**:
```bash
curl -X POST http://localhost:8000/api/ai/generate \
  -H "Content-Type: application/json" \
  -H "X-Session-ID: your-session-id" \
  -H "Accept: text/event-stream" \
  -d '{
    "prompt": "创建一个简单的HTML页面，包含标题和段落",
    "project_type": "ui"
  }'
```

**JavaScript示例**:
```javascript
async function generateCode(prompt, sessionId) {
  const response = await fetch('/api/ai/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'X-Session-ID': sessionId,
      'Accept': 'text/event-stream'
    },
    body: JSON.stringify({
      prompt: prompt,
      project_type: 'ui'
    })
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    const chunk = decoder.decode(value);
    console.log('Generated:', chunk);
  }
}
```

---

## 🛠️ 管理员接口

### 1. 系统统计

**接口**: `GET /api/admin/stats`

**描述**: 获取系统统计信息

**响应示例**:
```json
{
  "sessions": {
    "total_sessions": 150,
    "active_sessions": 45,
    "expired_sessions": 105
  },
  "projects": {
    "total_projects": 320,
    "ui_projects": 280,
    "ppt_projects": 40,
    "recent_projects": 25
  },
  "timestamp": "2025-01-31T12:00:00Z"
}
```

**curl示例**:
```bash
curl -X GET http://localhost:8000/api/admin/stats
```

### 2. 清理过期会话

**接口**: `POST /api/admin/cleanup/sessions`

**描述**: 清理所有过期的会话数据

**响应示例**:
```json
{
  "message": "过期会话清理完成",
  "deleted_sessions": 25,
  "timestamp": "2025-01-31T12:00:00Z"
}
```

**curl示例**:
```bash
curl -X POST http://localhost:8000/api/admin/cleanup/sessions
```

### 3. 清理孤立项目

**接口**: `POST /api/admin/cleanup/projects`

**描述**: 清理没有对应活跃会话的项目

**查询参数**:
- `days_threshold` (可选): 天数阈值，默认30天

**响应示例**:
```json
{
  "message": "孤立项目清理完成",
  "deleted_projects": 12,
  "days_threshold": 30,
  "timestamp": "2025-01-31T12:00:00Z"
}
```

**curl示例**:
```bash
curl -X POST "http://localhost:8000/api/admin/cleanup/projects?days_threshold=7"
```

### 4. 清理所有数据

**接口**: `POST /api/admin/cleanup/all`

**描述**: 清理所有数据（危险操作）

**查询参数**:
- `confirm`: 必须设置为`true`确认操作

**响应示例**:
```json
{
  "message": "所有数据清理完成",
  "deleted_sessions": 150,
  "deleted_projects": 320,
  "timestamp": "2025-01-31T12:00:00Z",
  "warning": "所有用户数据已被删除"
}
```

**curl示例**:
```bash
curl -X POST "http://localhost:8000/api/admin/cleanup/all?confirm=true"
```

### 5. 管理员健康检查

**接口**: `GET /api/admin/health`

**描述**: 管理员服务健康检查

**响应示例**:
```json
{
  "status": "healthy",
  "service": "admin",
  "timestamp": "2025-01-31T12:00:00Z"
}
```

**curl示例**:
```bash
curl -X GET http://localhost:8000/api/admin/health
```

---

## 🔧 系统接口

### 健康检查

**接口**: `GET /health`

**描述**: 系统健康检查

**响应示例**:
```json
{
  "status": "healthy",
  "version": "4.0.0",
  "timestamp": "2025-01-31T12:00:00Z"
}
```

**curl示例**:
```bash
curl -X GET http://localhost:8000/health
```

---

## 💻 SDK和示例代码

### JavaScript/TypeScript SDK

```javascript
class JoinAIClient {
  constructor(baseURL = 'http://localhost:8000') {
    this.baseURL = baseURL;
    this.sessionId = localStorage.getItem('joinai_session_id');
  }

  // 设置会话ID
  setSessionId(sessionId) {
    this.sessionId = sessionId;
    localStorage.setItem('joinai_session_id', sessionId);
  }

  // 通用请求方法
  async request(endpoint, options = {}) {
    const url = `${this.baseURL}${endpoint}`;
    const config = {
      headers: {
        'Content-Type': 'application/json',
        ...options.headers
      },
      ...options
    };

    // 添加会话ID头部
    if (this.sessionId) {
      config.headers['X-Session-ID'] = this.sessionId;
    }

    try {
      const response = await fetch(url, config);

      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || '请求失败');
      }

      return await response.json();
    } catch (error) {
      console.error('API请求失败:', error);
      throw error;
    }
  }

  // 项目管理方法
  async getProjects() {
    return await this.request('/api/projects/');
  }

  async createProject(projectData) {
    return await this.request('/api/projects/', {
      method: 'POST',
      body: JSON.stringify(projectData)
    });
  }

  async getProject(id) {
    return await this.request(`/api/projects/${id}`);
  }

  async updateProject(id, updateData) {
    return await this.request(`/api/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updateData)
    });
  }

  async deleteProject(id) {
    return await this.request(`/api/projects/${id}`, {
      method: 'DELETE'
    });
  }

  // AI生成方法（流式）
  async generateAI(prompt, projectType = 'ui') {
    const response = await fetch(`${this.baseURL}/api/ai/generate`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Session-ID': this.sessionId,
        'Accept': 'text/event-stream'
      },
      body: JSON.stringify({
        prompt: prompt,
        project_type: projectType
      })
    });

    return response.body.getReader();
  }

  // 管理员方法
  async getStats() {
    return await this.request('/api/admin/stats');
  }

  async cleanupSessions() {
    return await this.request('/api/admin/cleanup/sessions', {
      method: 'POST'
    });
  }
}

// 使用示例
const client = new JoinAIClient();

// 创建项目
const project = await client.createProject({
  name: '我的项目',
  description: '项目描述',
  project_type: 'ui'
});

// AI生成
const reader = await client.generateAI('创建一个按钮');
const decoder = new TextDecoder();

while (true) {
  const { done, value } = await reader.read();
  if (done) break;

  const chunk = decoder.decode(value);
  console.log('Generated:', chunk);
}
```
