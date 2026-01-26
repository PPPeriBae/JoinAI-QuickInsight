# Chat Tasks Technical Plan

## Scope

Unify report and deepinsight task state management. Introduce `chat_tasks` as the source of truth for task runtime state, while `chat_sessions.messages` remains the source of truth for user-visible conversation history.

## Collections

### 1) chat_tasks (new)

Purpose: track task lifecycle and recovery signals. One task maps to one assistant message.

Schema (MongoDB document):

```
{
  _id: ObjectId,
  task_id: "uuid-string", // report: backend generated, deepinsight: project_id
  staff_code: "string",
  project_id: "string", // deepinsight only
  mode: "report" | "deepinsight",
  status: "queued" | "running" | "completed" | "stopped" | "failed",
  stop_requested: true | false,
  stop_reason: "user" | "timeout" | "error" | "unknown",
  user_message_id: "string",
  assistant_message_id: "string",
  model: "string",
  created_at: ISODate,
  updated_at: ISODate
}
```

Notes:
- This is a minimal task schema. It supports lifecycle management and stop semantics, but does not preserve mid-run content/steps.
- If you need mid-run resume or durable "current content" for stop handling in multi-instance deployments, add an optional `runtime` subdocument (see "Optional runtime extension").

Indexes:

```
db.chat_tasks.createIndex({ task_id: 1 }, { unique: true })
db.chat_tasks.createIndex({ staff_code: 1, created_at: -1 })
db.chat_tasks.createIndex({ staff_code: 1, mode: 1, status: 1 })
db.chat_tasks.createIndex({ assistant_message_id: 1 })
db.chat_tasks.createIndex({ user_message_id: 1 })
db.chat_tasks.createIndex({ project_id: 1 }) // deepinsight only
db.chat_tasks.createIndex({ updated_at: -1 })
```

Optional TTL for old tasks:

```
db.chat_tasks.createIndex({ updated_at: 1 }, { expireAfterSeconds: 2592000 })
```

### 2) chat_sessions.messages (existing, extended metadata)

Purpose: stable history for UI display and retrieval.

Extend `messages.metadata`:

```
{
  task_id: "string",
  status: "completed" | "stopped" | "failed",
  stop_reason: "user" | "timeout" | "error" | "unknown",
  steps: [ ... ],
  search_results: { ... }, // report mode: store final search payload
  images: { ... },
  updated_at: "ISO8601 string"
}
```

Note: `messages.content` stores final report HTML or derived deepinsight output. Do not store partial content in messages.

### JSON 示例（收录）

Report 模式 assistant 消息（chat_sessions.messages）：

```json
{
  "message_id": "assistant-1769256893963",
  "role": "assistant",
  "content": "TITLE: 智能体：自主决策的AI实体\n\n<div class=\"title-group\">\n  <span class=\"title-tag\">聚智快览 · ",
  "mode": "report",
  "model": "qwen3_coder",
  "task_id": "string",
  "timestamp": "2026-01-24T12:14:53.982000",
  "metadata": {
    "user_message_id": "1769258620487",
    "image_count": 2,
    "steps": [],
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
        }
      ]
    }
  }
}
```

DeepInsight 模式 assistant 消息（chat_sessions.messages）：

```json
{
  "message_id": "assistant_1768962113089-0-qkntrcs4k",
  "role": "assistant",
  "content": "",
  "mode": "deepinsight",
  "model": "qwen3_coder",
  "task_id": "string",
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

## Sync Strategy (task -> messages)

Source of truth:
- Task lifecycle: `chat_tasks`
- Final display state: `chat_sessions.messages`

Sync triggers:
- On task completion: write final content + `metadata` to messages
- On task stop: write current content + "灵犀已停止思考" + `metadata` to messages
- On task failure: write friendly error message to messages + `metadata`

Sync guarantees:
- Use `assistant_message_id` as idempotent key (upsert or array update)
- Only write messages on terminal states (completed/stopped/failed)

## Sequence Diagrams (text)

### A) Report Mode (normal completion)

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

### B) Report Mode (user stop)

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

### C) Report Mode (SSE disconnect)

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

### D) DeepInsight Mode (polling)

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

## Consistency and Compensation Strategy

### Invariants
- `chat_tasks.status` is the lifecycle truth.
- `chat_sessions.messages` stores terminal output only.
- `assistant_message_id` is stable and unique per task.

### Consistency Rules
- If `chat_tasks.status` is running, messages may not exist.
- If `chat_tasks.status` is completed/stopped/failed, messages must reflect the final state.
- When both exist, messages must match the final projection of task state.

### Write Strategy
- Use idempotent updates for messages:
  - Filter by `staff_code` + `messages.message_id == assistant_message_id`
  - If not found, append new assistant message
  - If found, update only `content` and `metadata` terminal fields

### Reconciliation Job (background)
Run on a schedule (e.g., every 5-10 minutes):

1) Find tasks in terminal state where `messages` is missing or inconsistent:
```
db.chat_tasks.find({
  status: { $in: ["completed", "stopped", "failed"] },
  updated_at: { $lt: now - 30s }
})
```

2) For each task:
- Check if message exists by `assistant_message_id`
- If missing, insert message
- If present but metadata.status mismatch, update message

3) Optional: record reconciliation attempts in `chat_tasks.metadata.reconcile_count`

### Mismatch Scenarios and Handling
- Task terminal but message missing: insert message from task data.
- Message exists but status is running: update message to terminal status.
- Task status running but message is terminal: keep message as terminal and mark task as failed_inconsistent, or re-open task only if explicitly allowed.

## Field Mapping (task -> message)

Report:
- message.content = final HTML (or partial + "灵犀已停止思考" when stopped)
- message.metadata.status = task.status
- message.metadata.steps = final steps
- message.metadata.search_results = final search payload
- message.metadata.images = final image mapping

DeepInsight:
- message.content = derived from project_data (or empty for running)
- message.metadata.project_data = project_data
- message.metadata.status = task.status

## Optional runtime extension

If you need durable mid-run state (resume streaming, multi-instance stop handling), add a `runtime` subdocument to `chat_tasks`:

```
runtime: {
  content_partial: "string",
  steps: [ ... ],
  search_results: [ ... ],
  images: { ... },
  last_event_id: "string"
}
```

This is optional and can be skipped if:
- You only require final persistence.
- Stop handling can rely on in-process memory (single-instance deployment).

## Notes

- For report: do not store partial content in messages to avoid frequent history rewrites.
- For deepinsight: `project_data` can be large; store only necessary fields if size becomes a concern.
- If multi-instance deployment is expected, avoid in-memory task queues and use Redis Streams or a message broker.

## Production Architecture (multi-process / multi-instance)

Goal: task generation and SSE delivery must be decoupled from HTTP lifecycle.

Core components:
- API service: receives requests, creates task, publishes to queue, serves SSE from Redis Stream.
- Worker pool (Celery/RQ/自研): consumes tasks, runs LLM generation, writes events to Redis Stream, updates MongoDB.
- Redis Streams: event bus with `XADD`, `XREAD` for resume.

Data flow:
1) API receives `/chat` request, creates `chat_tasks` record (status=queued).
2) API pushes task to queue (Redis list / Celery broker).
3) Worker picks task, updates status=running, starts generation.
4) Worker streams incremental events to Redis Stream (`XADD`).
5) SSE endpoint reads stream (`XREAD`), supports `Last-Event-ID` for resume.
6) Worker completes: writes `content_final` and terminal status to MongoDB, updates `chat_sessions.messages`.

Redis key convention:
- Stream key: `chat:stream:{task_id}`
- Consumer group (optional): `chat:sse`
- Task queue: `chat:queue` or Celery broker queue name

Event envelope (Redis Stream fields):
```
{
  event: "search_start" | "search_done" | "generate_start" | "content" | "image_ready" | "done" | "error",
  data: "{json-string}",
  message_id: "assistant_message_id",
  created_at: "ISO8601"
}
```

SSE resume:
- Client sends `Last-Event-ID`.
- API uses `XREAD` from that ID.
- If stream trimmed, API falls back to latest snapshot from MongoDB.

## API Design (production)

### 1) Create task

`POST /chat`
- Input: query, mode, model, message_id, use_search, search_type, metadata, file
- Output:
```
{
  "task_id": "string",
  "assistant_message_id": "string"
}
```
- Behavior: create `chat_tasks` (queued), enqueue to worker, return task ids, start SSE on same request if using SSE POST.

### 2) SSE stream

`GET /chat/stream?task_id=...`
- Headers: `Last-Event-ID` (optional)
- Output: `text/event-stream`
- Behavior: read Redis Stream for task, yield SSE events, close on terminal.

### 3) Stop task

`POST /chat/stop`
- Input: task_id
- Output: `{ "status": "ok" }`
- Behavior: set `stop_requested=true`, worker checks and stops safely.

### 4) Task status / snapshot

`GET /chat/task?task_id=...`
- Output:
```
{
  "task": {
    "task_id": "string",
    "status": "running",
    "mode": "report",
    "updated_at": "ISO8601"
  },
  "message": { ...assistant message snapshot... }
}
```

## State Machine

States:
- queued
- running
- completed
- stopped
- failed

Transitions:
- queued -> running (worker start)
- running -> completed (normal finish)
- running -> stopped (stop_requested detected)
- running -> failed (exception / timeout)

Guards:
- stop_requested only affects running tasks.
- completed/stopped/failed are terminal states.

Timeout handling:
- worker watchdog sets status=failed, stop_reason=timeout.
- partial content may be finalized depending on policy.
