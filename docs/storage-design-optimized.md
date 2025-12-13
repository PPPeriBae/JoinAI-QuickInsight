# 优化后的数据库设计与 API 接口定义

本文档基于 V1 设计进行优化，集成了 BFF 架构思想，重点增强了 **Rich Content结构化**、**上下文控制** 和 **步骤(Steps)状态管理**。

## 1. 数据库表设计 (Schema Design)

### 1.1 users (用户表)
| 字段名 | 类型 | 约束/默认值 | 说明 |
|:-------|:-----|:------------|:-----|
| id | BIGSERIAL | PK | 用户ID |
| external_id | VARCHAR(128) | UNIQUE, NOT NULL | 外部系统ID (SSO/工号) |
| name | VARCHAR(255) | NOT NULL | 显示名称 |
| email | VARCHAR(255) | UNIQUE | 邮箱 |
| role | VARCHAR(20) | CHECK('user','admin') | 角色 |
| status | VARCHAR(20) | CHECK('active','banned') | 状态 |
| settings | JSONB | DEFAULT '{}' | 用户偏好设置 (主题, 默认模型等) |
| quota_daily | INT | DEFAULT 100 | 日额度 |
| created_at | TIMESTAMPTZ | DEFAULT now() | 创建时间 |
| updated_at | TIMESTAMPTZ | DEFAULT now() | 更新时间 |

### 1.2 sessions (会话表)
| 字段名 | 类型 | 约束/默认值 | 说明 |
|:-------|:-----|:------------|:-----|
| id | BIGSERIAL | PK | 会话ID |
| user_id | BIGINT | FK users(id) | 所属用户 |
| title | VARCHAR(255) | | 会话标题 (自动生成或手动修改) |
| summary | TEXT | | **[新增]** 会话短摘要，用于列表预览 |
| mode | VARCHAR(20) | CHECK('ui','ppt','chat') | 会话模式 |
| status | VARCHAR(20) | CHECK('active','archived','deleted') | 状态 |
| primary_backend | VARCHAR(32) | DEFAULT 'message' | 默认后端路由 |
| allowed_backends | TEXT[] | NULL | 允许切换的后端白名单 |
| last_message_at | TIMESTAMPTZ | | 最后一条消息时间 (用于排序) |
| context_settings | JSONB | DEFAULT '{}' | **[新增]** 上下文设置 (如携带几轮历史) |
| created_at | TIMESTAMPTZ | DEFAULT now() | 创建时间 |
| updated_at | TIMESTAMPTZ | DEFAULT now() | 更新时间 (索引字段) |

### 1.3 messages (消息表)
| 字段名 | 类型 | 约束/默认值 | 说明 |
|:-------|:-----|:------------|:-----|
| id | BIGSERIAL | PK | 消息ID |
| session_id | BIGINT | FK sessions(id) | 所属会话 |
| user_id | BIGINT | FK users(id) | 发送者ID (AI消息也记录触发用户) |
| role | VARCHAR(10) | CHECK('user','assistant','system') | 角色 |
| backend | VARCHAR(32) | NOT NULL | 实际处理的后端 (message/search) |
| content | TEXT | | 最终展示的文本内容 (Markdown) |
| rich_content | JSONB | DEFAULT '{}' | **[核心]** 结构化内容 (步骤, 引用, 图表配置) |
| is_context_excluded | BOOLEAN | DEFAULT false | **[新增]** 是否从上下文排除 (如搜索中间态) |
| status | VARCHAR(20) | CHECK('pending','streaming','done','failed') | 消息状态 |
| error_code | VARCHAR(64) | | **[新增]** 错误码 (用于前端展示重试提示) |
| trace_id | VARCHAR(128) | INDEX | 链路追踪ID |
| parent_id | BIGINT | NULL | 引用/父消息ID |
| created_at | TIMESTAMPTZ | DEFAULT now() | 创建时间 |

### 1.4 message_files (消息附件关联表)
| 字段名 | 类型 | 约束/默认值 | 说明 |
|:-------|:-----|:------------|:-----|
| id | BIGSERIAL | PK | 主键 |
| message_id | BIGINT | FK messages(id) | 关联消息 |
| file_id | VARCHAR(255) | NOT NULL | SeaweedFS File ID |
| file_name | VARCHAR(255) | | 原始文件名 |
| file_type | VARCHAR(50) | | MIME Type |
| file_size | BIGINT | | 文件大小 (字节) |
| created_at | TIMESTAMPTZ | DEFAULT now() | 上传时间 |

### 1.5 model_usage_logs (用量统计表)
| 字段名 | 类型 | 约束/默认值 | 说明 |
|:-------|:-----|:------------|:-----|
| id | BIGSERIAL | PK | 主键 |
| trace_id | VARCHAR(128) | UNIQUE | 链路追踪ID |
| user_id | BIGINT | | 冗余用户ID (方便查询) |
| model | VARCHAR(100) | | 实际调用的模型 (gpt-4, claude-3) |
| provider | VARCHAR(50) | | 供应商 (openai, azure) |
| input_tokens | INT | | 输入Token数 |
| output_tokens | INT | | 输出Token数 |
| latency_ms | INT | | 总耗时 (毫秒) |
| status | VARCHAR(20) | | 调用结果 |
| created_at | TIMESTAMPTZ | DEFAULT now() | 记录时间 |

---

## 2. API 接口设计 (前后端契约)

### 2.1 发送消息 API

**Endpoint**: `POST /api/v1/chat/completions`

**Request Headers**:
- `Authorization`: Bearer <token>
- `X-Session-ID`: <session_id> (可选，不传则创建新会话)

**Request Body**:
```json
{
  "content": "帮我搜索一下 DeepSeek 的最新进展",
  "mode": "search",              // 指定模式: search | chat | ppt
  "files": ["fid_123", "fid_456"], //关联的附件ID
  "parent_message_id": 1024      // 可选，指定回复哪条消息
}
```

**Response (Non-Streaming)**:
HTTP 200 OK
```json
{
  "session_id": 2048,
  "user_message_id": 5001,      // 刚创建的用户消息ID
  "model_message_id": 5002,     // 刚创建的AI消息ID (占位)
  "stream_url": "/api/v1/chat/events?msg_id=5002" // SSE 连接地址
}
```

### 2.2 SSE 事件流协议 (核心)

前端通过 EventSource 连接 `stream_url`，接收实时进度和内容更新。

**Event Types**:

#### 1. 步骤更新 (`step_update`)
用于驱动 `StepsIndicator` 组件。

**Payload**:
```json
{
  "step_index": 0,           // 步骤索引 (0: 搜索, 1: 生成)
  "step_type": "search",     // 类型标识
  "status": "loading",       // 状态: pending | loading | done | error
  "title": "搜索资料",        // 步骤标题
  "description": "正在爬取 TechCrunch...", // [动态] 当前详细描述/日志
  "start_time": 1702451200000, // 开始时间戳
  "end_time": null             // 结束时间戳
}
```

#### 2. 步骤完成 (`step_done`)
步骤结束时发送，携带结构化结果（如搜索源）。

**Payload**:
```json
{
  "step_index": 0,
  "status": "done",
  "description": "已找到 5 篇相关文档 (耗时 3.2s)",
  "end_time": 1702451203200,
  "sources": [                  // [新增] 供前端渲染引用弹窗
    {
      "title": "DeepSeek Refuses...",
      "url": "https://techcrunch.com/...",
      "snippet": "China's DeepSeek has introduced..."
    }
  ]
}
```

#### 3. 内容增量 (`content_delta`)
用于流式输出 Markdown 内容。

**Payload**:
```json
{
  "content": "DeepSeek 最近发布了...",  // 增量文本
  "thinking": "用户询问的是最新进展..."   // [可选] 思考过程文本
}
```

#### 4. 错误事件 (`error`)
后端发生异常。

**Payload**:
```json
{
  "code": "SEARCH_TIMEOUT",
  "message": "搜索服务暂时不可用，请稍后重试。",
  "step_index": 0 // 指示哪个步骤报错
}
```

---

## 3. 前端数据结构映射

前端需要根据后端返回的 `rich_content` 字段来渲染历史消息。

### messages.rich_content 结构定义

数据库中 `rich_content` 字段的 JSON 结构，对应前端 `Message` 对象的 `meta`。

```json
{
  "steps": [
    {
      "title": "搜索资料",
      "status": "done",
      "description": "已完成搜索 (耗时 2s)",
      "timestamp": 1702451203200,
      "sources": [...] // StepSource[]
    },
    {
      "title": "生成回答",
      "status": "done",
      "description": "生成完毕",
      "timestamp": 1702451205000
    }
  ],
  "images": {
    "placeholder_1": "https://seaweed-url/..."
  },
  "search_engine": "google", // 标识使用的搜索引擎
  "error_metadata": {        // 如果失败，记录详情
     "retry_count": 2,
     "failed_reason": "network"
  }
}
```

## 4. 总结：前端需展示的参数

### 1. 进度条 (StepsIndicator)
- **`title`**: 步骤名称 (后端固定或动态返回)
- **`status`**: 当前状态 (pending/loading/done/error)
- **`description`**: 实时日志或最终耗时说明
- **`sources`**: 引用来源列表 (title, url, snippet)
- **计时器**: 前端根据 `status=loading` 自动计时，或使用后端返回的 `start_time` - 当前时间。

### 2. 消息内容
- **`content`**: Markdown 文本
- **`thinking`**: (可选) 模型思考过程，可折叠显示

### 3. 错误提示
- **`error_message`**: 友好的错误提示
- **`retry_action`**: 允许用户点击重试 (前端调用重试接口)

### 4. 附件/文件
- **`file_name`**, **`file_size`**, **`file_preview_url`**: 用于展示用户上传或生成的文件卡片。
