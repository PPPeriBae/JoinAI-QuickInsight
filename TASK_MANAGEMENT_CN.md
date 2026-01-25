# 研究模式任务管理技术方案（初稿）

## 1. 背景与问题
研究模式（Deep Research / deepinsight）单次生成可持续 30 分钟以上，当前前端仅用轮询展示任务状态。用户希望：
- 任务执行过程中可以新发起对话；
- 可以中断当前任务；
- 退出后返回仍能看到该对话与任务进度/结果。

这要求任务在用户离开页面后仍可持续运行并可恢复，且可进行统一管理。

## 2. 结论（任务管理放在后端）
任务管理**必须由后端作为权威来源**（source of truth），前端负责展示与交互控制。

原因：
- **持久性**：前端无法保证 30 分钟持续在线与可靠存储。
- **可恢复性**：后端可在进程重启后基于数据库恢复任务状态。
- **并发与资源控制**：需要后端统一限流、并发策略、队列调度。
- **一致性**：任务状态、输出、取消结果需全局一致，避免多端冲突。

前端职责：
- 任务列表与对话列表的 UI 呈现；
- 轮询/SSE 订阅状态；
- 发起、取消、恢复与查看操作。

## 3. 目标与范围
**目标**：
- 研究任务可视为独立“任务”实体；
- 支持任务异步执行、取消、失败重试（可选）；
- 用户可同时开启新对话；
- 页面退出后再进入可恢复到任务列表与对话内容。

**不包含**：
- 大规模多租户调度；
- 复杂的工作流编排器（可在后续演进）。

## 4. 总体架构
```
Frontend (Mobile Web)
  ├── Task List / Conversation List
  ├── Task Detail (Research View)
  └── Polling or SSE

Backend
  ├── Task API (create/query/cancel)
  ├── Task Runner (async worker)
  ├── Conversation Store
  └── Task Store (MongoDB)
```

## 5. 核心数据模型

### 5.1 Task（研究任务）
字段建议：
- `task_id`: string（全局唯一）
- `staff_code`: string（对应现有 Authorization 票据）
- `status`: `queued | running | completed | failed | canceled`
- `created_at` / `updated_at`
- `started_at` / `ended_at`
- `progress`: number（0-100，可选）
- `meta`: 任务配置、模型、超时等
- `last_event`: string（最后一次状态描述）
- `result_ref`: string（结果存储定位，可是消息 ID 或对象存储 key）

### 5.2 Conversation（用户级单会话）
仅保留用户级别会话（一个用户只有一个会话）：
- `staff_code`
- `created_at` / `updated_at`
- `messages`: 复用现有消息结构
- `active_task_id`: 关联研究任务（可为空）

## 6. 后端能力设计

### 6.1 Task API
建议新增任务接口（示例路径）：
- `POST /agentV2/tasks`  
  创建研究任务（body 含 goal/config 等），返回 `task_id`
- `GET /agentV2/tasks?status=running`  
  获取当前用户任务列表（分页）
- `GET /agentV2/tasks/{task_id}`  
  获取任务详情与最新状态
- `POST /agentV2/tasks/{task_id}/cancel`  
  取消任务（软中断）
- `GET /agentV2/conversations/current`  
  获取当前用户会话历史，用于“退出后返回继续显示”

### 6.2 任务执行与状态更新
- 将研究任务持久化后立即返回 `task_id`；
- 启动后台异步执行器（async worker / task queue）；
- 定期写入任务状态与阶段输出；
- 发生取消时，向执行器下发中断信号，标记状态为 `canceled`，保留已有输出。

### 6.3 持久化与恢复
任务状态与对话消息写入 MongoDB；
服务重启后：
- 读取 `running` 状态任务；
- 如果无心跳或超时，标记 `failed` 或 `canceled`；
- 允许用户查看历史输出。

## 7. 前端交互设计

### 7.1 任务列表入口
- 展示用户所有任务（状态、进度、最后更新时间）。
- 支持“继续查看 / 取消 / 删除（可选）”。

### 7.2 对话与任务绑定
- 用户级单会话，不再创建新对话；
- 研究模式创建任务后，在同一会话中追加消息并渲染 `ResearchView`；
- 用户发起新问题时仍写入同一会话，任务与消息以 `task_id` 进行关联。

### 7.3 退出与恢复
- 退出时仅销毁本地状态；
- 再进入时通过 API 拉取任务列表与当前会话详情；
- 若任务仍 `running`，继续轮询或 SSE 订阅。

## 8. 状态流转与取消语义

状态流转：
```
queued -> running -> completed
                  -> failed
                  -> canceled
```

取消语义：
- 前端发起取消时，后端应立刻标记 `canceled` 并通知执行器；
- 执行器应在安全点停止并保存已有输出；
- 取消后对话保留，用户可查看部分结果或重新发起任务。

## 9. 与现有体系的对接建议

当前 `deepinsight` 模式使用 `startProject` + 轮询。
建议调整为：
- `startProject` 改为创建任务并返回 `task_id`；
- `fetchProjectData` 增加 `task_id` 查询；
- 研究流程输出写入用户级 `Conversation.messages` 与 `Task` 状态。

## 10. 风险与注意事项
- **长时任务泄漏**：需要超时与心跳策略。
- **并发资源耗尽**：统一限流与并发节点数配置。
- **一致性**：任务状态与消息写入需原子或幂等更新。
- **权限隔离**：所有查询必须基于 `user_id` 过滤。

## 11. 开放问题
- 是否需要“暂停/恢复”功能，还是只支持“取消/新开”？
- 任务结果存储位置：仅消息表，还是独立结果表？
- 是否需要 WebSocket/SSE 推送，还是保持轮询？

---
如需，我可以补充接口细节、数据库 schema、以及前后端改动清单。
