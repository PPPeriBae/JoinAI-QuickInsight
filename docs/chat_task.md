# Chat Tasks 技术方案

## 范围

统一 `report` 与 `deepinsight` 任务的状态管理。  
引入 `chat_tasks` 作为任务运行时状态的**唯一事实来源**，而 `chat_sessions.messages` 仍作为用户可见对话历史的**唯一事实来源**。

---

## 集合设计

### 1) `chat_tasks`（新增）

**用途**：跟踪任务生命周期及恢复信号。一个任务对应一条助手消息。

#### Schema（MongoDB 文档）：

```json
{
  "_id": "ObjectId",
  "task_id": "uuid-string", // report 模式由后端生成，deepinsight 模式为 project_id
  "staff_code": "string",
  "project_id": "string", // 仅 deepinsight 使用
  "mode": "report" | "deepinsight",
  "status": "queued" | "running" | "completed" | "stopped" | "failed",
  "stop_requested": true | false,
  "stop_reason": "user" | "timeout" | "error" | "unknown",
  "user_message_id": "string",
  "assistant_message_id": "string",
  "model": "string",
  "created_at": "ISODate",
  "updated_at": "ISODate"
}
```

> **说明**：
> - 这是一个最小化的任务 Schema，支持生命周期管理和停止语义，但**不保留运行中的内容/步骤**。
> - 如果需要支持运行中恢复、或在多实例部署下持久化“当前内容”以处理停止操作，可添加可选的 `runtime` 子文档（见“可选运行时扩展”部分）。

#### 索引：

```javascript
db.chat_tasks.createIndex({ task_id: 1 }, { unique: true })
db.chat_tasks.createIndex({ staff_code: 1, created_at: -1 })
db.chat_tasks.createIndex({ staff_code: 1, mode: 1, status: 1 })
db.chat_tasks.createIndex({ assistant_message_id: 1 })
db.chat_tasks.createIndex({ user_message_id: 1 })
db.chat_tasks.createIndex({ project_id: 1 }) // 仅 deepinsight 使用
db.chat_tasks.createIndex({ updated_at: -1 })
```

#### 可选 TTL（用于自动清理旧任务）：

```javascript
db.chat_tasks.createIndex({ updated_at: 1 }, { expireAfterSeconds: 2592000 }) // 30 天
```

---

### 2) `chat_sessions.messages`

**用途**：为 UI 显示和检索提供稳定的对话历史。

#### Report 模式助手消息（`chat_sessions.messages`）：

```json
{
  "message_id": "assistant-1769256893963",
  "role": "assistant",
  "content": "TITLE: 智能体：自主决策的AI实体\n\n<div class=\"title-group\">\n  <span class=\"title-tag\">聚智快览 · ",
  "mode": "report",
  "model": "qwen3_coder",
  "task_id": "string",
  "status": "completed" | "stopped" | "failed",
  "stop_reason": "user" | "timeout" | "error" | "unknown",
  "timestamp": "2026-01-24T12:14:53.982000",
  "metadata": {
    "user_message_id": "1769258620487",
    "image_count": 2,
    "images":[],
    "steps": [
        {
          "id": "search",
          "title": "搜索资料",
          "status": "done", //pending | loading | done | error | stopped
          "description": "已完成资料搜索，找到 8 条结果",
          "started_at": "2026-01-24T12:00:01.000Z",
          "updated_at": "2026-01-24T12:00:05.000Z",
          "duration_ms": 4000,
        },
        {
          "id": "generate",
          "title": "生成内容",
          "status": "done",
          "description": "内容生成完成",
          "started_at": "2026-01-24T12:00:01.000Z",
          "updated_at": "2026-01-24T12:00:05.000Z",
          "duration_ms": 4000,
        }
    ],
    "search_results": {
      "message": "搜索完成，找到 8 条结果",
      "type": "search",
      "result_count": 8,
      "sources": [
        {
          "id": 1,
          "title": "智能体-数商云知识百科",
          "url": "https://www.shushangyun.com/baike-13916.html",
          "snippet": "智能体(Agent)是一种能够自主行动､感知环境､做出决策并与环境交互的计算机系统或实体｡随着人工智能技术的发展,智能体已经成为人工智能领域的重要研究方向之一｡ 一､智能体定义与特点 智能体是一种具有",
          "site_name": "www.shushangyun.com"
        },...
      ]
    }
  }
}
```

#### DeepInsight 模式助手消息（`chat_sessions.messages`）：

```json
{
  "message_id": "assistant_1768962113089-0-qkntrcs4k",
  "role": "assistant",
  "content": "",
  "mode": "deepinsight",
  "model": "qwen3_coder",
  "task_id": "string",
  "status": "completed" | "stopped" | "failed",
  "stop_reason": "user" | "timeout" | "error" | "unknown",
  "timestamp": "2026-01-21T02:13:28.975000",
  "metadata": {
    "user_message_id": "1768962113089-0-qkntrcs4k",
    "project_id": "850dfab8-2546-454c-b9ef-9093f2b382fb",
    "project_data": {
      "project": {
        "completion_percentage": 0,
        "completion_status": "running",
        "created_at": "2026-01-21T02:13:28.970427",
        "description": "智能体",
        "error": null,
        "goal": "智能体",
        "has_saved_results": true,
        "id": "850dfab8-2546-454c-b9ef-9093f2b382fb",
        "last_saved": "2026-01-21T02:15:17.155177",
        "max_steps": 100,
        "node_count": 1,
        "status": "running",
        "title": "智能体",
        "updated_at": "2026-01-21T02:15:17.154377"
      },
      "state": {}
    },
    "updated_at": "2026-01-21T02:15:17.441534"
  }
}
```

---

## 同步策略（`chat_tasks` → `chat_sessions.messages`）

### 唯一事实来源

- **任务生命周期**：`chat_tasks`
- **最终展示状态**：`chat_sessions.messages`

### 同步触发时机

| 事件 | 操作 |
|------|------|
| 任务完成 | 将最终内容 + `metadata` 写入 messages |
| 任务被停止 | 将当前内容 + `"灵犀已停止思考"` + `metadata` 写入 messages |
| 任务失败 | 向 messages 写入友好的错误提示 + `metadata` |

### 同步保证

- 使用 `assistant_message_id` 作为幂等键（执行 upsert 或数组更新）
- **仅在终端状态**（`completed` / `stopped` / `failed`）写入 messages

---

## 序列图（文本描述）

### A) Report 模式（正常完成）

```
Client                API                Task Runner             MongoDB
  | POST /chat          |                     |                      |
  |-------------------->| create chat_task     |                      |
  |                     |-------------------->| start task           |
  |                     |                     | write running state  |
  | SSE connect         |                     |--------------------->|
  |-------------------->| subscribe task      |                      |
  |  events (steps/...) |<--------------------| stream via queue      |
  |                     |                     | generate content     |
  |                     |                     | update chat_tasks    |
  |                     |                     |--------------------->|
  |                     |                     | completed            |
  |                     |                     | write messages       |
  |                     |                     |--------------------->|
  |  SSE done           |<--------------------|                      |
```

### B) Report 模式（用户主动停止）

```
Client                API                Task Runner             MongoDB
  | POST /chat          |                     |                      |
  |-------------------->| create chat_task     |                      |
  |                     |-------------------->| start task           |
  | Stop button         |                     |                      |
  | POST /chat/stop     |                     |                      |
  |-------------------->| set stop_requested  |                      |
  |                     |-------------------->|                      |
  |                     |                     | detect stop flag     |
  |                     |                     | finalize content     |
  |                     |                     | update chat_tasks    |
  |                     |                     |--------------------->|
  |                     |                     | write messages       |
  |                     |                     |--------------------->|
```

### C) Report 模式（SSE 连接断开）

```
Client                API                Task Runner             MongoDB
  | POST /chat          |                     |                      |
  |-------------------->| create chat_task     |                      |
  | SSE connect         |                     |                      |
  |-------------------->| subscribe task      |                      |
  |  disconnect         |                     |                      |
  |-------------------->| close stream        |                      |
  |                     |                     | keep running         |
  |                     |                     | update chat_tasks    |
  |                     |                     | write messages       |
  |                     |                     |--------------------->|
```

### D) DeepInsight 模式（轮询）

```
Client                API                DeepInsight             MongoDB
  | POST /chat          |                     |                      |
  |-------------------->| create chat_task     |                      |
  |                     | create project       |                      |
  |                     |-------------------->|                      |
  |                     | save project_id      |                      |
  |                     |--------------------->| update chat_tasks    |
  | poll /query         |                      |                      |
  |-------------------->| query project        |                      |
  |                     |-------------------->|                      |
  |                     | update project_data  |                      |
  |                     |--------------------->| update chat_tasks    |
  |                     | terminal -> messages |                      |
  |                     |--------------------->|                      |
```

---

## 一致性与补偿策略

### 不变性原则

- `chat_tasks.status` 是任务生命周期的唯一真相。
- `chat_sessions.messages` 仅存储终端输出。
- `assistant_message_id` 在每个任务中是稳定且唯一的。

### 一致性规则

- 若 `chat_tasks.status` 为 `running`，则 messages 可能不存在。
- 若 `chat_tasks.status` 为 `completed`/`stopped`/`failed`，则 messages **必须**反映最终状态。
- 当两者都存在时，messages 必须与任务状态的最终投影一致。

### 写入策略（幂等更新）

- 查询条件：`staff_code` + `messages.message_id == assistant_message_id`
- 若未找到，追加新的助手消息
- 若已存在，仅更新 `content` 和 `metadata` 中的终端字段

### 对账任务（后台定时任务）

**频率**：每 5–10 分钟

1) 查找处于终端状态但 messages 缺失或不一致的任务：
```javascript
db.chat_tasks.find({
  status: { $in: ["completed", "stopped", "failed"] },
  updated_at: { $lt: now - 30s }
})
```

2) 对每个任务：
- 检查是否存在 `assistant_message_id` 对应的消息
- 若缺失，则插入消息
- 若存在但 `status` 不匹配，则更新消息

3) （可选）在 `chat_tasks.reconcile_count` 中记录对账尝试次数

### 不一致场景及处理方式

| 场景 | 处理方式 |
|------|----------|
| 任务已终端但消息缺失 | 从任务数据插入消息 |
| 消息存在但状态为 `running` | 更新消息为终端状态 |
| 任务状态为 `running` 但消息已是终端状态 | 保留消息终端状态，将任务标记为 `failed_inconsistent`，或仅在明确允许时重启任务 |

---

## 字段映射（`chat_tasks` → `chat_sessions.messages`）

### Report 模式

| Message 字段 | 来源 |
|--------------|------|
| `content` | 最终 HTML（若为 stopped 状态则为 partial + `"灵犀已停止思考"`） |
| `status` | `task.status` |
| `metadata.steps` | 最终 steps |
| `metadata.search_results` | 最终搜索结果载荷 |
| `metadata.images` | 最终图片搜索结果 |

### DeepInsight 模式

| Message 字段 | 来源 |
|--------------|------|
| `content` | 从 `project_data` 派生（运行中可为空） |
| `metadata.project_data` | `project_data` |
| `status` | `task.status` |

---

## 可选运行时扩展

如果需要持久化运行中状态（例如支持流式恢复、多实例下的停止处理），可在 `chat_tasks` 中添加 `runtime` 子文档：

```json
"runtime": {
  "content_partial": "string",
  "steps": [ ... ],
  "search_results": [ ... ],
  "images": [ ... ],
  "last_event_id": "string"
}
```

> **此扩展为可选**，在以下情况可省略：
> - 仅需最终持久化；
> - 停止处理可依赖进程内内存（单实例部署）。

---

## 注意事项

- **Report 模式**：**不要**在 `messages` 中存储 partial 内容，以避免频繁重写历史记录。
- **DeepInsight 模式**：`project_data` 可能较大；若文档尺寸成为问题，仅存储必要字段。
- **多实例部署**：应避免使用内存任务队列，改用 **Redis Streams** 或 **消息中间件**（如 Celery、RQ、Kafka 等）。

---

## 生产架构（多进程 / 多实例）【后续规划】

**目标**：任务生成与 SSE 推送必须与 HTTP 生命周期解耦。

### 核心组件

- **API 服务**：接收请求，创建任务，发布到队列，通过 Redis Stream 提供 SSE。
- **Worker 池**（Celery/RQ/自研）：消费任务，执行 LLM 生成，将事件写入 Redis Stream，更新 MongoDB。
- **Redis Streams**：作为事件总线，使用 `XADD` / `XREAD` 支持恢复。

### 数据流

1. API 收到 `/chat` 请求，创建 `chat_tasks` 记录（状态=`queued`）。
2. API 将任务推入队列（Redis list / Celery broker）。
3. Worker 获取任务，更新状态为 `running`，开始生成。
4. Worker 将增量事件流式写入 Redis Stream（`XADD`）。
5. SSE 端点读取 Stream（`XREAD`），支持 `Last-Event-ID` 恢复。
6. Worker 完成后：将 `content_final` 和终端状态写入 MongoDB，并更新 `chat_sessions.messages`。

### Redis 键命名规范

- Stream 键：`chat:stream:{task_id}`
- 消费者组（可选）：`chat:sse`
- 任务队列：`chat:queue` 或 Celery 队列名

### 事件结构（Redis Stream 字段）

```json
{
  "event": "search_start" | "search_done" | "generate_start" | "content" | "image_ready" | "done" | "error",
  "data": "{json-string}",
  "message_id": "assistant_message_id",
  "created_at": "ISO8601"
}
```

### SSE 恢复机制

- 客户端发送 `Last-Event-ID`
- API 使用 `XREAD` 从该 ID 开始读取
- 若 Stream 已被截断，API 回退到 MongoDB 中的最新快照

---

## 多实例部署实现方案（共享队列/Stream + Worker）【后续规划】

目标：在多实例 API 与多 Worker 并行的情况下，保证任务执行、SSE 推送与入库的一致性。

### 组件与职责

- **API 实例（无状态）**
  - 负责创建任务、入队、SSE 读取 Redis Stream
  - 不保存任何运行时状态到内存（避免实例漂移）
- **Worker 实例（可横向扩容）**
  - 从队列中消费任务
  - 将生成事件写入 Redis Stream
  - 终态时写入 MongoDB（`chat_tasks` + `chat_sessions.messages`）
- **Redis（共享）**
  - 任务队列：分发任务到 Worker
  - Stream：承载 SSE 事件，支持断线续读

### 关键一致性措施

- **单任务单 Worker**：同一个 `task_id` 只允许一个 Worker 处理
  - 使用队列天然“至多一次”消费
  - 或在 `chat_tasks` 上加分布式锁（可选）
- **幂等入库**：`assistant_message_id` 作为消息幂等键
  - 终态写入采用 upsert / array update
- **停止语义一致**：`stop_requested` 存在 MongoDB 中
  - Worker 轮询该字段并安全停止
- **断线续读一致**：SSE 只读 Redis Stream
  - `Last-Event-ID` + `XREAD` 保证事件顺序与补发

### 典型请求流（多实例）

1) 任意 API 实例接收 `/chat` 请求，写 `chat_tasks`（queued）
2) API 将任务投递到 Redis 队列
3) 任意 Worker 实例消费任务并开始生成
4) Worker 持续 `XADD` 到 Redis Stream（`chat:stream:{task_id}`）
5) 任意 API 实例可为该任务提供 SSE（无状态读取）
6) Worker 终态写入 MongoDB（messages + tasks）

### 部署注意事项

- **负载均衡**：SSE 请求可不做粘性会话，依赖 Stream 续读
- **Stream 裁剪**：按容量/时间 `XTRIM`，需配合回退到 MongoDB
- **超时处理**：Worker watchdog 处理超时任务并标记 `failed`

---

## API 设计（生产环境）

### 1) 创建任务

`POST /chat`  
- **输入**：query, mode, model, message_id, use_search, search_type, metadata, file  
- **输出**：
```json
{
  "task_id": "string",
  "assistant_message_id": "string"
}
```
- **行为**：创建 `chat_tasks`（状态=`queued`），入队到 Worker，返回任务 ID，若使用 SSE POST 则在同一请求中启动 SSE。

### 2) SSE 流

`GET /chat/stream?task_id=...`  
- **Header**：`Last-Event-ID`（可选）  
- **输出**：`text/event-stream`  
- **行为**：读取任务对应的 Redis Stream，推送 SSE 事件，终端状态时关闭连接。

### 3) 停止任务

`POST /chat/stop`  
- **输入**：task_id  
- **输出**：`{ "status": "ok" }`  
- **行为**：设置 `stop_requested=true`，Worker 检测后安全停止。

### 4) 任务状态 / 快照查询

`GET /chat/task?task_id=...`  
- **输出**：
```json
{
  "task": {
    "task_id": "string",
    "status": "running",
    "mode": "report",
    "updated_at": "ISO8601"
  },
  "message": { ...助手消息快照... }
}
```

---

## 状态机

### 状态

- `queued`
- `running`
- `completed`
- `stopped`
- `failed`

### 状态转换

- `queued` → `running`（Worker 启动）
- `running` → `completed`（正常完成）
- `running` → `stopped`（检测到 `stop_requested`）
- `running` → `failed`（异常 / 超时）

### 转换守卫

- `stop_requested` 仅影响 `running` 状态的任务。
- `completed` / `stopped` / `failed` 为终端状态。

### 超时处理

- Worker 守护进程将状态设为 `failed`，`stop_reason=timeout`
- 根据策略决定是否保留 partial 内容并最终化

---

## 现有方案与后续改造路线

### 现有方案（单实例）

- 任务执行：后端使用 `asyncio.create_task` 创建后台协程
- 事件推送：`ChatTaskRuntimeManager` + `asyncio.Queue` 在进程内转发 SSE
- 状态存储：MongoDB（`chat_tasks` / `chat_sessions`）

限制：
- 多实例会丢事件（内存队列不共享）
- SSE 必须命中同一实例

### 后续改造（多实例）

核心目标：任务执行与 SSE 事件从进程内迁移到共享队列/Stream。

改造步骤：
1) 引入共享队列（优先 Redis）
2) 将生成任务投递到队列，由 Worker 消费执行
3) Worker 将事件写入 Redis Stream
4) SSE 接口读取 Redis Stream（支持断线续读）
5) 任务状态与结果仍入库到 MongoDB/PG

### Worker 怎么实现

可选方式：
- **自研轻量 Worker**（推荐起步）
  - 独立进程运行 `asyncio` 循环
  - 从 Redis 列表/Stream 拉任务，执行生成逻辑
  - 用 `XADD` 写事件到 Stream
- **Celery/RQ**
  - 接入更成熟的任务调度与重试机制
  - 增加配置复杂度

### 只增加 Redis 够吗？

多数场景够用：
- Redis 既可作为任务队列，也可作为 SSE 事件 Stream
- 单一组件即可满足“多实例 + 断线续读”

### 是否需要 Kafka？

通常不需要，除非：
- 任务量极大，需要高吞吐/持久化消息
- 需要跨系统消费、严格事件回放
- 需要多业务方订阅同一事件流

若仅是多实例与可靠 SSE，Redis Streams 已足够。

---

## 多实例 + PostgreSQL 迁移影响（后续规划）

如果未来需要多实例部署并将 MongoDB 替换为 PostgreSQL，需进行以下调整：

### 1) 存储层重构

- `chat_tasks` 与 `chat_sessions.messages` 需要拆分为关系型表：
  - `chat_tasks` 表（任务状态）
  - `chat_messages` 表（消息记录）
  - `chat_message_metadata`（或 JSONB 字段存 metadata）
- `messages` 由数组变为单表行，不再使用 arrayFilters
- 需要增加外键关系：`chat_tasks.task_id` ↔ `chat_messages.task_id`

### 2) 查询与更新逻辑调整

- MongoDB `update_one` + `array_filters` 需改为 SQL `UPDATE` 语句
- 历史拉取改为：
  - `SELECT * FROM chat_messages WHERE staff_code = ? ORDER BY timestamp`
- 任务查询改为：
  - `SELECT * FROM chat_tasks WHERE staff_code = ? AND status = 'running'`

### 3) 事务与一致性

- 对终态写入（任务状态 + 消息更新）建议使用事务包裹
- 对运行中状态写入（runtime）可用单独事务或降级为异步写

### 4) JSONB 设计建议

- `chat_tasks.runtime`、`chat_messages.metadata` 推荐使用 JSONB 字段
- 常用字段（`status`, `stop_reason`, `updated_at`）建议拆到列，便于索引

### 5) 索引与性能

- `chat_tasks(task_id)` 唯一索引
- `chat_tasks(staff_code, status, updated_at)`
- `chat_messages(staff_code, timestamp)`
- JSONB 索引可选（GIN）

### 6) 多实例运行时

- 内存队列替换为共享队列/Stream（Redis/Kafka）
- SSE 必须从共享 Stream 读取，避免实例切换丢事件

### 7) 代码层修改范围

- 数据库访问层（`ChatSessionService`, `ChatTaskService`）重写
- 查询接口 `/chat`, `/chat/tasks`, `/chat/task` SQL 化
- deepinsight 的 message 更新逻辑改为 SQL
