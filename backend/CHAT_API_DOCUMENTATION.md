# 统一聊天接口 API 文档

## 概述

统一聊天接口提供了一个通用的入口，根据 `mode` 参数路由到不同的AI功能模块（报告生成、UI生成、PPT生成、深度洞察等）。接口支持会话管理、历史消息查询和SSE流式响应。

**基础路径**: `/agentV2/general-agent`

**版本**: v2.0.0

---

## 🔐 认证

所有接口都需要在请求头中包含用户的 `Authorization` 标识：

```
Authorization: Bearer <用户staffCode>
```

用户staffCode将作为会话标识，用于管理用户的聊天历史。

---

## 📡 接口列表

### 1. 发送消息（统一聊天接口）

**功能**: 发送用户消息，根据mode参数路由到不同的AI功能模块。

**请求方法**: `POST`

**请求路径**: `/agentV2/general-agent/chat`

**Content-Type**: `multipart/form-data`

**请求头**:

| 字段名 | 类型 | 必填 | 说明 |
|:------|:-----|:-----|:-----|
| Authorization | string | 是 | Bearer <用户staffCode> |

**请求参数**:

| 参数名 | 类型 | 必填 | 默认值 | 说明 |
|:------|:-----|:-----|:-------|:-----|
| query | string | 是 | - | 用户查询文本 |
| mode | string | 是 | - | 功能模式：`report`（报告生成）、`ui`（UI生成）、`ppt`（PPT生成）、`deepinsight`（深度洞察） |
| model | string | 否 | qwen-max | 使用的AI模型名称 |
| message_id | string | 是 | - | 前端根据时间戳生成的消息ID，用于追踪 |
| use_search | boolean | 否 | true | 是否使用博查搜索获取资料（仅report模式有效） |
| search_type | string | 否 | ai | 搜索类型：`ai`（AI智能搜索）或 `web`（网页搜索）（仅report模式有效） |
| metadata | string | 否 | - | deepinsight模式的配置（JSON字符串） |
| file | File | 否 | - | 上传的文件（支持PDF、DOCX、TXT、MD等格式） |

**metadata 字段格式（mode=deepinsight时）**:

```json
{
  "goal": "低代码",
  "max_steps": 250,
  "config": {
    "llm": {
      "provider": "openai",
      "model": "c75441a972d34ff893bf859f86c8f96a",
      "temperature": 0.7,
      "timeout": 30,
      "max_retries": 3
    },
    "execution": {
      "max_concurrent_nodes": 6,
      "max_execution_steps": 250,
      "max_recursion_depth": 2,
      "task_timeout_seconds": 300
    },
    "cache": {
      "enabled": true,
      "ttl_seconds": 3600,
      "max_size": 1000,
      "cache_type": "memory"
    },
    "project": {
      "goal": "低代码",
      "max_steps": 250
    }
  }
}
```

**支持的模型**:
- `Pro/deepseek-ai/DeepSeek-V3.2-Exp`（默认）
- `Pro/deepseek-ai/DeepSeek-V3.1-Terminus`
- `DeepSeek-V3`
- `DeepSeek-R1`
- `qwen3_coder`
- `Qwen3-235B_sort1`

**响应格式**: SSE (Server-Sent Events) 流式响应

**SSE事件类型**:

#### 报告生成模式（mode=report）的事件流：

1. **search_start** - 开始搜索/文件解析
```json
{
  "event": "search_start",
  "data": {
    "message": "正在搜索相关资料...",
    "type": "search",
    "query": "用户查询文本",
    "message_id": "前端生成的消息ID"
  }
}
```

2. **search_done** - 搜索/文件解析完成
```json
{
  "event": "search_done",
  "data": {
    "message": "搜索完成，找到 8 条结果",
    "type": "search",
    "result_count": 8,
    "message_id": "前端生成的消息ID"
  }
}
```

3. **generate_start** - 开始生成报告
```json
{
  "event": "generate_start",
  "data": {
    "message": "正在生成报告...",
    "message_id": "assistant_<原消息ID>"
  }
}
```

4. **content** - 内容片段（多次）
```json
{
  "event": "content",
  "data": {
    "content": "内容片段...",
    "message_id": "assistant_<原消息ID>"
  }
}
```

5. **image_ready** - 图片搜索完成（异步，多次）
```json
{
  "event": "image_ready",
  "data": {
    "placeholder_id": 1,
    "url": "https://example.com/image.jpg",
    "alt": "图片描述",
    "message_id": "assistant_<原消息ID>"
  }
}
```

6. **done** - 生成完成
```json
{
  "event": "done",
  "data": {
    "message": "生成完成",
    "session_id": "会话ID",
    "message_id": "assistant_<原消息ID>"
  }
}
```

7. **error** - 错误事件
```json
{
  "event": "error",
  "data": {
    "message": "错误描述",
    "stage": "search",
    "message_id": "消息ID"
  }
}
```

**请求示例**:

```bash
curl -X POST "https://your-domain/agentV2/general-agent/chat" \
  -H "Authorization: Bearer staff001" \
  -F "query=帮我搜索一下 DeepSeek 的最新进展" \
  -F "mode=report" \
  -F "model=qwen-max" \
  -F "message_id=1734567890123" \
  -F "use_search=true" \
  -F "search_type=ai"
```

**带metadata的deepinsight模式示例**:

```bash
curl -X POST "https://your-domain/agentV2/general-agent/chat" \
  -H "Authorization: Bearer staff001" \
  -F "query=分析低代码平台发展趋势" \
  -F "mode=deepinsight" \
  -F "model=qwen-max" \
  -F "message_id=1734567890124" \
  -F 'metadata={"goal":"低代码","max_steps":250}'
```

---

### 2. 获取聊天历史

**功能**: 根据用户staffCode查询用户的所有历史消息。

**请求方法**: `POST`

**请求路径**: `/agentV2/general-agent/chat/history?staffCode=<用户staffCode>`

**请求头**:

| 字段名 | 类型 | 必填 | 说明 |
|:------|:-----|:-----|:-----|
| Authorization | string | 否 | Bearer <用户staffCode>（可选，优先使用查询参数中的staffCode） |

**查询参数**:

| 参数名 | 类型 | 必填 | 说明 |
|:------|:-----|:-----|:-----|
| staffCode | string | 是 | 用户staffCode标识 |
| limit | integer | 否 | 限制返回的消息数量（返回最新的N条） |
| mode | string | 否 | 按模式过滤：`report`、`ui`、`ppt`、`deepinsight` |

**响应格式**: JSON

**响应示例**:

```json
{
  "code": "0",
  "message": "success",
  "data": [
    {
      "message_id": "1734567890123",
      "role": "user",
      "content": "帮我搜索一下 DeepSeek 的最新进展",
      "mode": "report",
      "model": "qwen-max",
      "timestamp": "2024-12-17T10:30:00.000Z",
      "file_name": null,
      "metadata": {
        "session_id": "abc-123-def",
        "use_search": true,
        "search_type": "ai"
      }
    },
    {
      "message_id": "assistant_1734567890123",
      "role": "assistant",
      "content": "<html>生成的报告HTML内容...</html>",
      "mode": "report",
      "model": "qwen-max",
      "timestamp": "2024-12-17T10:30:45.000Z",
      "metadata": {
        "session_id": "abc-123-def",
        "user_message_id": "1734567890123",
        "image_count": 3
      }
    }
  ]
}
```

**请求示例**:

```bash
# 获取所有历史消息
curl -X POST "https://your-domain/agentV2/general-agent/chat/history?staffCode=staff001"

# 获取最新10条消息
curl -X POST "https://your-domain/agentV2/general-agent/chat/history?staffCode=staff001&limit=10"

# 只获取report模式的消息
curl -X POST "https://your-domain/agentV2/general-agent/chat/history?staffCode=staff001&mode=report"
```

---

### 3. 清空聊天历史

**功能**: 清空用户的所有聊天历史记录。

**请求方法**: `DELETE`

**请求路径**: `/agentV2/general-agent/chat/history?staffCode=<用户staffCode>`

**请求头**:

| 字段名 | 类型 | 必填 | 说明 |
|:------|:-----|:-----|:-----|
| Authorization | string | 否 | Bearer <用户staffCode>（可选，优先使用查询参数中的staffCode） |

**查询参数**:

| 参数名 | 类型 | 必填 | 说明 |
|:------|:-----|:-----|:-----|
| staffCode | string | 是 | 用户staffCode标识 |

**响应格式**: JSON

**成功响应**:

```json
{
  "code": "0",
  "message": "success",
  "data": null
}
```

**请求示例**:

```bash
curl -X DELETE "https://your-domain/agentV2/general-agent/chat/history?staffCode=staff001" \
  -H "Authorization: Bearer staff001"
```

---

## 📊 数据模型

### ChatMessage

聊天消息对象：

```json
{
  "message_id": "string",
  "role": "user|assistant",
  "content": "string",
  "mode": "string",
  "model": "string",
  "timestamp": "string",
  "file_name": "string",
  "metadata": {}
}
```

---

## 🗄️ 会话管理

### 会话策略

- **一个用户（staffCode）对应一个会话**
- 所有消息按时间顺序存储在同一个会话中
- 支持按 `mode` 过滤查询不同功能的消息

### 数据持久化

- 会话数据存储在 MongoDB 的 `chat_sessions` 集合中
- 数据结构：
```json
{
  "_id": "ObjectId",
  "staff_code": "string",
  "messages": [
    {
      "message_id": "string",
      "role": "user|assistant",
      "content": "string",
      "mode": "string",
      "model": "string",
      "timestamp": "DateTime",
      "file_name": "string",
      "metadata": {}
    }
  ],
  "created_at": "DateTime",
  "updated_at": "DateTime"
}
```

### 索引

为提高查询性能，系统会自动创建以下索引：
- `staff_code` - 用户查询索引
- `messages.message_id` - 消息ID查询索引
- `updated_at` - 时间排序索引

---

## ⚠️ 错误代码

| 错误码 | HTTP状态码 | 说明 |
|:------|:-----------|:-----|
| 0 | 200 | 成功 |
| 400 | 400 | 请求参数错误（缺少必填参数、不支持的mode等） |
| 401 | 401 | 认证失败（缺少或无效的Authorization头） |
| 404 | 404 | 资源未找到（用户会话不存在） |
| 500 | 500 | 服务器内部错误 |
| 501 | 501 | 功能未实现（ui/ppt模式待实现） |

---

## 📝 注意事项

1. **认证**: 所有接口都需要在 `Authorization` 头中提供有效的用户staffCode
2. **消息ID**: 前端需要为每条消息生成唯一的 `message_id`（建议使用时间戳）
3. **流式响应**: 发送消息接口使用SSE流式响应，需要正确处理事件流
4. **文件大小**: 上传的文件大小有限制（建议不超过10MB）
5. **会话保留**: 用户会话数据会持久化保存，除非主动调用清空接口
6. **功能模式**: 
   - `report` 模式：完全实现
   - `deepinsight` 模式：模拟实现（实际功能待开发）
   - `ui/ppt` 模式：返回501错误（待实现）

---

## 🔄 版本历史

### v2.0.0 (2025-12-22)
- 🔄 将用户标识从ticket改为staffCode
- ✅ 添加metadata字段支持（deepinsight模式）
- ✅ 实现deepinsight模式（模拟版本）
- 🔄 历史查询接口改为POST方法，路径改为/chat/history
- 📝 更新API文档

### v1.0.0 (2025-12-17)
- ✅ 实现统一聊天接口
- ✅ 实现会话管理和历史查询
- ✅ 支持report模式（报告生成）
- ✅ 支持文件上传
- ✅ 支持博查搜索集成
- ✅ 支持SSE流式响应

---

## 📞 技术支持

如有问题或建议，请联系开发团队。
