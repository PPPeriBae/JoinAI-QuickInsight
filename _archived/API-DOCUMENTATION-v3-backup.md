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

## 🔐 认证相关接口

### 1. 用户注册

**接口**: `POST /api/auth/register`

**描述**: 创建新用户账户

**请求参数**:
```json
{
  "username": "string",     // 用户名，3-20字符，必填
  "email": "string",        // 邮箱地址，可选
  "password": "string"      // 密码，6-50字符，必填
}
```

**响应示例**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "testuser",
    "email": "test@example.com",
    "created_at": "2025-01-30T12:00:00Z"
  }
}
```

**curl示例**:
```bash
curl -X POST http://localhost:8000/api/auth/register \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "email": "test@example.com",
    "password": "password123"
  }'
```

### 2. 用户登录

**接口**: `POST /api/auth/login`

**描述**: 用户登录获取访问令牌

**请求参数**:
```json
{
  "username": "string",     // 用户名，必填
  "password": "string"      // 密码，必填
}
```

**响应示例**:
```json
{
  "access_token": "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9...",
  "token_type": "bearer",
  "expires_in": 1800,
  "user": {
    "id": "507f1f77bcf86cd799439011",
    "username": "testuser",
    "email": "test@example.com",
    "created_at": "2025-01-30T12:00:00Z"
  }
}
```

**curl示例**:
```bash
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{
    "username": "testuser",
    "password": "password123"
  }'
```

### 3. 获取当前用户信息

**接口**: `GET /api/auth/me`

**描述**: 获取当前登录用户的详细信息

**认证**: 需要Bearer Token

**响应示例**:
```json
{
  "id": "507f1f77bcf86cd799439011",
  "username": "testuser",
  "email": "test@example.com",
  "created_at": "2025-01-30T12:00:00Z",
  "last_login": "2025-01-30T12:30:00Z"
}
```

**curl示例**:
```bash
curl -X GET http://localhost:8000/api/auth/me \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 📁 项目管理接口

### 1. 创建项目

**接口**: `POST /api/projects`

**描述**: 创建新的项目

**认证**: 需要Bearer Token

**请求参数**:
```json
{
  "name": "string",           // 项目名称，必填
  "description": "string",    // 项目描述，可选
  "project_type": "string"    // 项目类型：ui/component/page，默认ui
}
```

**响应示例**:
```json
{
  "id": "507f1f77bcf86cd799439012",
  "name": "我的测试项目",
  "description": "这是一个测试项目",
  "project_type": "ui",
  "content": "",
  "prompts": [],
  "user_id": "507f1f77bcf86cd799439011",
  "created_at": "2025-01-30T12:00:00Z",
  "updated_at": "2025-01-30T12:00:00Z"
}
```

**curl示例**:
```bash
curl -X POST http://localhost:8000/api/projects \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "我的测试项目",
    "description": "这是一个测试项目",
    "project_type": "ui"
  }'
```

### 2. 获取项目列表

**接口**: `GET /api/projects`

**描述**: 获取当前用户的所有项目

**认证**: 需要Bearer Token

**查询参数**:
- `limit` (可选): 返回数量限制，默认50
- `offset` (可选): 偏移量，默认0
- `project_type` (可选): 按项目类型筛选

**响应示例**:
```json
[
  {
    "id": "507f1f77bcf86cd799439012",
    "name": "我的测试项目",
    "description": "这是一个测试项目",
    "project_type": "ui",
    "content": "<h1>Hello World</h1>",
    "prompts": ["创建一个简单的HTML页面"],
    "user_id": "507f1f77bcf86cd799439011",
    "created_at": "2025-01-30T12:00:00Z",
    "updated_at": "2025-01-30T12:30:00Z"
  }
]
```

**curl示例**:
```bash
curl -X GET "http://localhost:8000/api/projects?limit=10&offset=0" \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 3. 获取单个项目

**接口**: `GET /api/projects/{id}`

**描述**: 获取指定项目的详细信息

**认证**: 需要Bearer Token

**路径参数**:
- `id`: 项目ID

**响应示例**:
```json
{
  "id": "507f1f77bcf86cd799439012",
  "name": "我的测试项目",
  "description": "这是一个测试项目",
  "project_type": "ui",
  "content": "<h1>Hello World</h1><p>这是项目内容</p>",
  "prompts": [
    "创建一个简单的HTML页面",
    "添加一个段落"
  ],
  "user_id": "507f1f77bcf86cd799439011",
  "created_at": "2025-01-30T12:00:00Z",
  "updated_at": "2025-01-30T12:30:00Z"
}
```

**curl示例**:
```bash
curl -X GET http://localhost:8000/api/projects/507f1f77bcf86cd799439012 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

### 4. 更新项目

**接口**: `PUT /api/projects/{id}`

**描述**: 更新指定项目的信息

**认证**: 需要Bearer Token

**路径参数**:
- `id`: 项目ID

**请求参数**:
```json
{
  "name": "string",        // 项目名称，可选
  "description": "string", // 项目描述，可选
  "content": "string",     // 项目内容，可选
  "prompts": ["string"]    // 提示词列表，可选
}
```

**响应示例**:
```json
{
  "id": "507f1f77bcf86cd799439012",
  "name": "更新后的项目名称",
  "description": "更新后的项目描述",
  "project_type": "ui",
  "content": "<h1>更新后的内容</h1>",
  "prompts": [
    "创建一个简单的HTML页面",
    "添加一个段落",
    "更新项目内容"
  ],
  "user_id": "507f1f77bcf86cd799439011",
  "created_at": "2025-01-30T12:00:00Z",
  "updated_at": "2025-01-30T13:00:00Z"
}
```

**curl示例**:
```bash
curl -X PUT http://localhost:8000/api/projects/507f1f77bcf86cd799439012 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -d '{
    "name": "更新后的项目名称",
    "content": "<h1>更新后的内容</h1>",
    "prompts": ["创建一个简单的HTML页面", "更新项目内容"]
  }'
```

### 5. 删除项目

**接口**: `DELETE /api/projects/{id}`

**描述**: 删除指定项目

**认证**: 需要Bearer Token

**路径参数**:
- `id`: 项目ID

**响应示例**:
```json
{
  "message": "项目删除成功",
  "deleted_id": "507f1f77bcf86cd799439012"
}
```

**curl示例**:
```bash
curl -X DELETE http://localhost:8000/api/projects/507f1f77bcf86cd799439012 \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

---

## 🤖 AI生成接口

### AI代码生成

**接口**: `POST /api/ai/generate`

**描述**: 使用AI生成代码，支持流式响应

**认证**: 需要Bearer Token

**请求参数**:
```json
{
  "prompt": "string",         // AI生成提示词，必填
  "project_type": "string",   // 项目类型：ui/component/page，默认ui
  "context": "string"         // 上下文信息，可选
}
```

**响应格式**: Server-Sent Events (SSE)

**Content-Type**: `text/event-stream`

**流式响应示例**:
```
data: {"content": "<h1>", "done": false}

data: {"content": "Hello", "done": false}

data: {"content": " World", "done": false}

data: {"content": "</h1>", "done": false}

data: {"content": "", "done": true}
```

**完整响应数据结构**:
```json
{
  "content": "string",    // 生成的内容片段
  "done": boolean,        // 是否生成完成
  "error": "string"       // 错误信息（如果有）
}
```

**curl示例**:
```bash
curl -X POST http://localhost:8000/api/ai/generate \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..." \
  -H "Content-Type: application/json" \
  -H "Accept: text/event-stream" \
  -d '{
    "prompt": "创建一个简单的HTML页面，包含标题和段落",
    "project_type": "ui"
  }'
```

**JavaScript流式处理示例**:
```javascript
async function generateCode(prompt) {
  const response = await fetch('/api/ai/generate', {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json',
      'Authorization': `Bearer ${token}`,
      'Accept': 'text/event-stream'
    },
    body: JSON.stringify({
      prompt: prompt,
      project_type: 'ui'
    })
  });

  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  let fullContent = '';

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const chunk = decoder.decode(value);
    const lines = chunk.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.content) {
            fullContent += data.content;
            // 实时更新UI
            updateContent(data.content);
          }
          if (data.done) {
            // 生成完成
            onGenerationComplete(fullContent);
            return;
          }
          if (data.error) {
            throw new Error(data.error);
          }
        } catch (e) {
          console.warn('Failed to parse SSE data:', line);
        }
      }
    }
  }
}
```

---

## 💻 前端集成示例

### 1. API客户端封装

```javascript
class APIClient {
  constructor(baseURL = 'http://localhost:8000') {
    this.baseURL = baseURL;
    this.token = localStorage.getItem('auth_token');
  }

  // 设置认证token
  setToken(token) {
    this.token = token;
    localStorage.setItem('auth_token', token);
  }

  // 清除认证token
  clearToken() {
    this.token = null;
    localStorage.removeItem('auth_token');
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

    // 添加认证头
    if (this.token) {
      config.headers.Authorization = `Bearer ${this.token}`;
    }

    try {
      const response = await fetch(url, config);

      // 处理认证失败
      if (response.status === 401) {
        this.clearToken();
        throw new Error('认证失败，请重新登录');
      }

      // 处理其他错误
      if (!response.ok) {
        const errorData = await response.json();
        throw new Error(errorData.detail || `HTTP ${response.status}`);
      }

      return await response.json();
    } catch (error) {
      console.error('API请求失败:', error);
      throw error;
    }
  }

  // 认证相关方法
  async register(userData) {
    const response = await this.request('/api/auth/register', {
      method: 'POST',
      body: JSON.stringify(userData)
    });
    this.setToken(response.access_token);
    return response;
  }

  async login(credentials) {
    const response = await this.request('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify(credentials)
    });
    this.setToken(response.access_token);
    return response;
  }

  async getMe() {
    return await this.request('/api/auth/me');
  }

  // 项目管理方法
  async getProjects() {
    return await this.request('/api/projects');
  }

  async createProject(projectData) {
    return await this.request('/api/projects', {
      method: 'POST',
      body: JSON.stringify(projectData)
    });
  }

  async updateProject(id, projectData) {
    return await this.request(`/api/projects/${id}`, {
      method: 'PUT',
      body: JSON.stringify(projectData)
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
        'Authorization': `Bearer ${this.token}`,
        'Accept': 'text/event-stream'
      },
      body: JSON.stringify({
        prompt: prompt,
        project_type: projectType
      })
    });

    if (!response.ok) {
      throw new Error(`HTTP ${response.status}`);
    }

    return response.body;
  }
}

// 使用示例
const api = new APIClient();

// 用户登录
try {
  await api.login({
    username: 'testuser',
    password: 'password123'
  });
  console.log('登录成功');
} catch (error) {
  console.error('登录失败:', error.message);
}

// 创建项目
try {
  const project = await api.createProject({
    name: '我的新项目',
    description: '项目描述',
    project_type: 'ui'
  });
  console.log('项目创建成功:', project);
} catch (error) {
  console.error('项目创建失败:', error.message);
}
```

### 2. React Hook示例

```javascript
import { useState, useEffect } from 'react';

// 认证Hook
export function useAuth() {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const initAuth = async () => {
      try {
        if (api.token) {
          const userData = await api.getMe();
          setUser(userData);
        }
      } catch (error) {
        console.error('认证初始化失败:', error);
      } finally {
        setLoading(false);
      }
    };

    initAuth();
  }, []);

  const login = async (credentials) => {
    const response = await api.login(credentials);
    setUser(response.user);
  };

  const logout = () => {
    api.clearToken();
    setUser(null);
  };

  return { user, loading, login, logout };
}

// 项目管理Hook
export function useProjects() {
  const [projects, setProjects] = useState([]);
  const [loading, setLoading] = useState(false);

  const fetchProjects = async () => {
    setLoading(true);
    try {
      const projectList = await api.getProjects();
      setProjects(projectList);
    } catch (error) {
      console.error('获取项目失败:', error);
    } finally {
      setLoading(false);
    }
  };

  const createProject = async (projectData) => {
    const newProject = await api.createProject(projectData);
    setProjects(prev => [newProject, ...prev]);
    return newProject;
  };

  return { projects, loading, fetchProjects, createProject };
}

// AI生成Hook
export function useAI() {
  const [isGenerating, setIsGenerating] = useState(false);

  const generateCode = async (prompt, callbacks) => {
    setIsGenerating(true);
    try {
      const stream = await api.generateAI(prompt);
      const reader = stream.getReader();
      const decoder = new TextDecoder();
      let fullContent = '';

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        const chunk = decoder.decode(value);
        const lines = chunk.split('\n');

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            try {
              const data = JSON.parse(line.slice(6));
              if (data.content) {
                fullContent += data.content;
                callbacks.onContent?.(data.content);
              }
              if (data.done) {
                callbacks.onComplete?.(fullContent);
                return;
              }
              if (data.error) {
                throw new Error(data.error);
              }
            } catch (e) {
              console.warn('解析SSE数据失败:', line);
            }
          }
        }
      }
    } catch (error) {
      callbacks.onError?.(error.message);
    } finally {
      setIsGenerating(false);
    }
  };

  return { isGenerating, generateCode };
}
```

### 3. 错误处理最佳实践

```javascript
// 统一错误处理
class APIError extends Error {
  constructor(message, status, code) {
    super(message);
    this.name = 'APIError';
    this.status = status;
    this.code = code;
  }
}

// 错误处理中间件
function handleAPIError(error) {
  if (error instanceof APIError) {
    switch (error.status) {
      case 401:
        // 认证失败，跳转到登录页
        window.location.href = '/login';
        break;
      case 403:
        // 权限不足
        showNotification('权限不足', 'error');
        break;
      case 422:
        // 数据验证失败
        showValidationErrors(error.message);
        break;
      case 500:
        // 服务器错误
        showNotification('服务器错误，请稍后重试', 'error');
        break;
      default:
        showNotification(error.message, 'error');
    }
  } else {
    // 网络错误或其他错误
    showNotification('网络错误，请检查连接', 'error');
  }
}

// 使用示例
try {
  const projects = await api.getProjects();
} catch (error) {
  handleAPIError(error);
}
```

---

## 🧪 测试和调试

### 1. 使用浏览器开发者工具

#### 网络面板调试
1. 打开浏览器开发者工具 (F12)
2. 切换到 "Network" 面板
3. 执行API请求
4. 查看请求详情：
   - **Request Headers**: 检查认证头是否正确
   - **Request Payload**: 检查请求参数
   - **Response**: 查看响应数据和状态码

#### 控制台调试
```javascript
// 在浏览器控制台中测试API
const testAPI = async () => {
  try {
    // 测试登录
    const loginResponse = await fetch('http://localhost:8000/api/auth/login', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        username: 'testuser',
        password: 'password123'
      })
    });
    const loginData = await loginResponse.json();
    console.log('登录响应:', loginData);

    // 测试获取项目
    const projectsResponse = await fetch('http://localhost:8000/api/projects', {
      headers: { 'Authorization': `Bearer ${loginData.access_token}` }
    });
    const projects = await projectsResponse.json();
    console.log('项目列表:', projects);
  } catch (error) {
    console.error('测试失败:', error);
  }
};

testAPI();
```

### 2. 常见错误码和解决方案

#### 400 Bad Request
**原因**: 请求参数错误或格式不正确
**解决方案**:
- 检查请求参数是否完整
- 验证JSON格式是否正确
- 确认Content-Type头设置为application/json

```bash
# 错误示例
curl -X POST http://localhost:8000/api/auth/login \
  -d '{"username": "test"}'  # 缺少password字段

# 正确示例
curl -X POST http://localhost:8000/api/auth/login \
  -H "Content-Type: application/json" \
  -d '{"username": "test", "password": "123456"}'
```

#### 401 Unauthorized
**原因**: 未提供认证信息或认证信息无效
**解决方案**:
- 检查Authorization头是否正确设置
- 验证JWT token是否有效
- 确认token格式为 "Bearer <token>"

```bash
# 错误示例
curl -X GET http://localhost:8000/api/projects
# 或
curl -X GET http://localhost:8000/api/projects \
  -H "Authorization: invalid_token"

# 正确示例
curl -X GET http://localhost:8000/api/projects \
  -H "Authorization: Bearer eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9..."
```

#### 404 Not Found
**原因**: 请求的资源不存在
**解决方案**:
- 检查URL路径是否正确
- 验证资源ID是否存在
- 确认API端点是否正确

#### 422 Unprocessable Entity
**原因**: 数据验证失败
**解决方案**:
- 检查字段类型和格式
- 验证必填字段是否提供
- 确认字段长度限制

```json
// 错误响应示例
{
  "detail": [
    {
      "loc": ["body", "username"],
      "msg": "ensure this value has at least 3 characters",
      "type": "value_error.any_str.min_length",
      "ctx": {"limit_value": 3}
    }
  ]
}
```

#### 500 Internal Server Error
**原因**: 服务器内部错误
**解决方案**:
- 检查服务器日志
- 验证数据库连接
- 确认AI API配置

### 3. API调试技巧

#### 使用Postman测试
1. 创建新的Collection
2. 设置环境变量：
   ```json
   {
     "base_url": "http://localhost:8000",
     "auth_token": "{{token}}"
   }
   ```
3. 创建认证请求获取token
4. 在后续请求中使用token

#### 使用curl脚本
```bash
#!/bin/bash
# api-test.sh

BASE_URL="http://localhost:8000"
TOKEN=""

# 登录获取token
login() {
  echo "正在登录..."
  RESPONSE=$(curl -s -X POST "$BASE_URL/api/auth/login" \
    -H "Content-Type: application/json" \
    -d '{"username": "testuser", "password": "password123"}')

  TOKEN=$(echo $RESPONSE | jq -r '.access_token')
  echo "Token: $TOKEN"
}

# 测试项目API
test_projects() {
  echo "测试项目API..."

  # 获取项目列表
  curl -s -X GET "$BASE_URL/api/projects" \
    -H "Authorization: Bearer $TOKEN" | jq .

  # 创建项目
  curl -s -X POST "$BASE_URL/api/projects" \
    -H "Authorization: Bearer $TOKEN" \
    -H "Content-Type: application/json" \
    -d '{"name": "测试项目", "project_type": "ui"}' | jq .
}

# 执行测试
login
test_projects
```

#### 日志调试
```javascript
// 添加请求日志
const originalFetch = window.fetch;
window.fetch = function(...args) {
  console.log('API请求:', args[0], args[1]);
  return originalFetch.apply(this, args)
    .then(response => {
      console.log('API响应:', response.status, response.statusText);
      return response;
    });
};
```

### 4. 性能监控

```javascript
// API性能监控
class APIMonitor {
  static logRequest(url, startTime, endTime, status) {
    const duration = endTime - startTime;
    console.log(`API请求: ${url}, 耗时: ${duration}ms, 状态: ${status}`);

    // 发送到监控服务
    if (duration > 3000) {
      console.warn(`慢请求警告: ${url} 耗时 ${duration}ms`);
    }
  }
}

// 在API客户端中使用
async request(endpoint, options = {}) {
  const startTime = Date.now();
  try {
    const response = await fetch(url, config);
    const endTime = Date.now();
    APIMonitor.logRequest(url, startTime, endTime, response.status);
    return response;
  } catch (error) {
    const endTime = Date.now();
    APIMonitor.logRequest(url, startTime, endTime, 'ERROR');
    throw error;
  }
}
```

---

## 📚 附录

### JWT Token结构
```
Header.Payload.Signature

// Header
{
  "alg": "HS256",
  "typ": "JWT"
}

// Payload
{
  "sub": "507f1f77bcf86cd799439011",  // 用户ID
  "exp": 1706616000                   // 过期时间
}
```

### 数据模型

#### User模型
```json
{
  "id": "string",           // MongoDB ObjectId
  "username": "string",     // 用户名，唯一
  "email": "string",        // 邮箱，可选
  "created_at": "datetime", // 创建时间
  "last_login": "datetime"  // 最后登录时间
}
```

#### Project模型
```json
{
  "id": "string",           // MongoDB ObjectId
  "name": "string",         // 项目名称
  "description": "string",  // 项目描述
  "project_type": "string", // 项目类型：ui/component/page
  "content": "string",      // 项目内容（HTML/CSS/JS）
  "prompts": ["string"],    // 提示词历史
  "user_id": "string",      // 所属用户ID
  "created_at": "datetime", // 创建时间
  "updated_at": "datetime"  // 更新时间
}
```

### 环境配置

#### 后端环境变量
```bash
# MongoDB配置
MONGODB_URI=mongodb://admin:password123@localhost:27017/joinai-vibe-coding?authSource=admin

# JWT配置
JWT_SECRET_KEY=your-super-secret-jwt-key
JWT_ALGORITHM=HS256
JWT_ACCESS_TOKEN_EXPIRE_MINUTES=30

# AI模型配置
CUSTOM_BASE_URL=https://api.deepseek.com/v1
CUSTOM_API_KEY=your-ai-api-key
CUSTOM_MODEL_NAME=deepseek-chat

# 服务器配置
HOST=0.0.0.0
PORT=8000
DEBUG=false
ALLOWED_ORIGINS=http://localhost:3010,http://localhost:3000
```

#### 前端环境变量
```bash
# API配置
NEXT_PUBLIC_API_URL=http://localhost:8000
```

---

## 🔗 相关链接

- **API文档**: http://localhost:8000/docs (Swagger UI)
- **ReDoc文档**: http://localhost:8000/redoc
- **健康检查**: http://localhost:8000/health
- **前端应用**: http://localhost:3010
- **测试页面**: file:///path/to/test-frontend.html

---

**文档版本**: v3.0.0
**最后更新**: 2025-01-30
**维护者**: JoinAI Vibe Coding Team
