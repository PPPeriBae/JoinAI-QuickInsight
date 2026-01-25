# 聊天接口 API 文档

## 概述

聊天接口提供统一的聊天功能，支持多种模式（报告生成、UI生成、PPT生成、深度洞察），并提供会话管理和历史消息查询功能。

## 基础信息

- **Base URL**: `/api/v1`
- **认证方式**: Bearer Token (Authorization Header)
- **内容类型**: `application/json`, `multipart/form-data`
- **响应格式**: JSON 或 Server-Sent Events (SSE)

## 认证

所有接口都需要在请求头中包含认证信息：

```
Authorization: Bearer <staff_code>
```

或者通过查询参数传递 `staff_code`。

## 接口列表

### 1. 统一聊天接口

**POST** `/chat`

统一聊天接口，根据 `mode` 参数路由到不同的功能模块。

#### 请求参数

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| query | string | 是 | 用户查询文本 |
| mode | string | 是 | 模式选择：`report` \| `ui` \| `ppt` \| `deepinsight` |
| model | string | 否 | 使用的模型名称，默认 `qwen-max` |
| message_id | string | 是 | 前端生成的消息ID（时间戳） |
| use_search | boolean | 否 | 是否使用博查搜索，默认 `true` |
| search_type | string | 否 | 搜索类型：`ai` \| `web`，默认 `ai` |
| metadata | string | 否 | deepinsight模式的配置（JSON字符串） |
| file | File | 否 | 上传的文件（可选） |

#### 响应格式

流式响应（Server-Sent Events），事件类型包括：

- `search_start`: 搜索开始
- `search_done`: 搜索完成
- `generate_start`: 生成开始
- `content`: 内容块
- `image_ready`: 图片准备就绪
- `done`: 完成
- `error`: 错误

#### 示例请求

```bash
curl -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer your_staff_code" \
  -F "query=生成一份关于人工智能的报告" \
  -F "mode=report" \
  -F "message_id=1234567890" \
  -F "model=qwen-max" \
  -F "use_search=true" \
  -F "search_type=ai"
```

#### 模式说明

##### report 模式
生成HTML格式的报告，支持：
- 文件上传解析（支持多种格式）
- 博查搜索集成
- 图片自动搜索和替换
- 流式生成

##### deepinsight 模式
深度洞察分析，支持：
- 复杂问题分解
- 多步骤分析
- 可配置分析参数

##### ui 模式
UI生成功能（待实现）

##### ppt 模式
PPT生成功能（待实现）

### 2. 获取聊天历史

**GET** `/chat`

获取用户的聊天历史记录。

#### 请求参数

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| staff_code | string | 是 | 用户staffCode |
| limit | integer | 否 | 限制返回的消息数量 |
| mode | string | 否 | 按模式过滤 |

#### 响应格式

```json
{
  "code": "0",
  "message": "success",
  "data": [
    {
      "message_id": "1234567890",
      "role": "user",
      "content": "用户消息内容",
      "mode": "report",
      "model": "qwen-max",
      "file_name": "example.pdf",
      "metadata": {
        "session_id": "uuid",
        "use_search": true,
        "search_type": "ai"
      },
      "created_at": "2024-01-01T12:00:00Z"
    }
  ]
}
```

#### 示例请求

```bash
curl -X GET "http://localhost:8000/api/v1/chat?staff_code=your_staff_code&limit=10&mode=report" \
  -H "Authorization: Bearer your_staff_code"
```

### 3. 清空聊天历史

**DELETE** `/chat`

清空用户的聊天历史记录。

#### 请求参数

| 参数名 | 类型 | 必填 | 说明 |
|--------|------|------|------|
| staff_code | string | 是 | 用户staffCode |

#### 响应格式

```json
{
  "code": "0",
  "message": "success",
  "data": null
}
```

#### 示例请求

```bash
curl -X DELETE "http://localhost:8000/api/v1/chat?staff_code=your_staff_code" \
  -H "Authorization: Bearer your_staff_code"
```

## 错误处理

### 错误响应格式

```json
{
  "code": "错误代码",
  "message": "错误描述",
  "data": null
}
```

### 错误代码说明

| 错误代码 | HTTP状态码 | 说明 |
|----------|------------|------|
| 400 | 400 | 请求参数错误 |
| 401 | 401 | 缺少有效的Authorization头 |
| 404 | 404 | 资源未找到 |
| 500 | 500 | 服务器内部错误 |

### 具体错误场景

#### 认证失败
```json
{
  "code": "401",
  "message": "缺少有效的Authorization头",
  "data": null
}
```

#### 不支持的mode参数
```json
{
  "code": "400",
  "message": "不支持的mode: xxx，支持的模式: report, ui, ppt, deepinsight",
  "data": null
}
```

#### 文件类型不支持
```json
{
  "code": "400",
  "message": "不支持的文件类型",
  "data": null
}
```

#### 数据库连接失败
```json
{
  "code": "500",
  "message": "数据库连接失败",
  "data": null
}
```

## 文件支持

### 支持的文件格式

- **文档**: `.pdf`, `.doc`, `.docx`, `.txt`, `.md`
- **表格**: `.xls`, `.xlsx`, `.csv`
- **演示文稿**: `.ppt`, `.pptx`
- **图片**: `.jpg`, `.jpeg`, `.png`, `.gif`, `.bmp`

### 文件上传示例

```bash
curl -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer your_staff_code" \
  -F "query=分析这份文档" \
  -F "mode=report" \
  -F "message_id=1234567890" \
  -F "file=@document.pdf"
```

## 搜索集成

### 博查搜索类型

- **AI搜索** (`ai`): 使用AI优化的搜索结果
- **网页搜索** (`web`): 传统的网页搜索结果

### 搜索配置

```json
{
  "use_search": true,
  "search_type": "ai",
  "top_k": 8,
  "answer": true,
  "summary": true
}
```

## 会话管理

### 会话ID生成

每个聊天请求都会生成唯一的会话ID（UUID格式），用于：
- 跟踪请求处理流程
- 日志记录
- 错误排查

### 消息ID规范

- **用户消息**: 前端生成的时间戳
- **助手消息**: `assistant_<用户消息ID>`

## 性能考虑

### 流式响应

- 使用Server-Sent Events实现实时流式响应
- 支持大文件处理和内容分块传输
- 图片搜索与内容生成并行处理

### 并发处理

- 支持多个图片搜索任务并发执行
- 异步处理文件解析和内容生成
- 实时状态更新和进度反馈

## 日志和监控

### 日志格式

所有请求都会记录详细的日志，包括：
- 会话ID
- 用户标识（脱敏处理）
- 请求参数
- 处理状态
- 错误信息

### 统计信息

- 自动记录API调用统计
- 按模式分类统计
- 支持性能监控和分析

## 安全考虑

### 输入验证

- 文件类型和大小验证
- 参数格式和范围检查
- SQL注入防护

### 数据保护

- 用户标识脱敏处理
- 敏感信息不记录到日志
- 会话数据隔离

## 版本信息

- **当前版本**: v1
- **API版本**: `/api/v1`
- **支持的模式**: report, ui, ppt, deepinsight

## 更新日志

### v1.0.0 (当前)
- 统一聊天接口实现
- 报告生成功能
- 深度洞察模式（模拟）
- 历史消息管理
- 文件上传支持
- 博查搜索集成