# 对话类应用存储方案（PostgreSQL + SeaweedFS）

## 1. 目标与范围
- 支持用户、会话、消息全量存档与回放。
- 支持文件/图片上传、预览、生命周期管理。
- 支持模型调用与用量统计，便于成本核算与审计。
- 支持失败与重试记录，保证可追踪性与补偿。

## 2. 组件选型
- 关系库：PostgreSQL（JSONB、索引灵活，满足事务与检索）。
- 对象存储：SeaweedFS（存放文件/图片实际数据，返回 file_id 或 URL）。
- 缓存/限流（可选）：Redis（会话热数据、配额节流、幂等键）。
- 日志/监控（可选）：OpenTelemetry + Loki/ELK（与 `trace_id` 对齐）。

## 3. 数据流与职责（主会话 + 消息级路由）
1) 会话设定默认后端：`sessions.primary_backend`（如 message），可配置 `allowed_backends`。  
2) 前端按操作选择后端：搜索类消息写 `messages.backend=search`，对话消息写 `backend=message`，UI 标注来源。  
3) 模型上下文仅选择主后端（或同模型）消息；搜索结果以引用/摘要注入，不混入上下文原文。  
4) 消息落库（status=pending/streaming/done/failed），写 `trace_id`，调用对应后端，流式回写。  
5) 文件/图片先上传 SeaweedFS，元数据写 `session_files`，消息引用 `file_id`。  
6) 用量与模型调用记录写 `model_calls`，可按 `backend/provider` 维度统计，汇总到 `api_usage_stats`。  
7) 失败不删记录，保留 `trace_id`、`error_code`，用户可重试生成新消息。

## 4. 表设计（PostgreSQL）

> 公共字段默认：`created_at TIMESTAMPTZ DEFAULT now()`, `updated_at TIMESTAMPTZ DEFAULT now()`；软删除可按需加 `deleted_at`.

### 4.1 users
- `id BIGSERIAL PK`
- `external_id VARCHAR(128) UNIQUE`  // SSO/工号
- `name VARCHAR(255)`
- `email VARCHAR(255) UNIQUE`
- `role VARCHAR(20) CHECK('user','admin')`
- `status VARCHAR(20) CHECK('active','banned')`
- `quota_daily INT`, `quota_monthly INT`

### 4.2 sessions
- `id BIGSERIAL PK`
- `user_id BIGINT FK users(id)`
- `title VARCHAR(255)`
- `description TEXT`
- `mode VARCHAR(20) CHECK('ui','ppt','chat')`
- `status VARCHAR(20) CHECK('active','archived','deleted')`
- `system_prompt TEXT`
- `primary_backend VARCHAR(32)` DEFAULT 'message'   // 会话默认后端
- `allowed_backends TEXT[]` NULL                    // 可用后端白名单
- `files JSONB`                                    // 轻量缓存文件列表（冗余，可选）
- `message_count INT DEFAULT 0`
- `total_tokens BIGINT DEFAULT 0`
- `last_message_at TIMESTAMPTZ`
- `expires_at TIMESTAMPTZ`
- 索引：`(user_id, updated_at DESC)`, `(status)`, `(mode)`, `(primary_backend)`

### 4.3 messages
- `id BIGSERIAL PK`
- `session_id BIGINT FK sessions(id)`
- `user_id BIGINT FK users(id)`
- `role VARCHAR(10) CHECK('user','assistant','system','tool')`
- `backend VARCHAR(32)`             // 实际调用的后端（message/search/other）
- `provider VARCHAR(50)`            // 细粒度标记（teamA-search, teamB-llm）
- `content TEXT`                    // 文本/Markdown
- `rich_content JSONB`              // steps、图片占位、结构化块
- `attachment JSONB`                // {file_id, name, mime, size} —— SeaweedFS 返回的 file_id
- `search_context JSONB`            // 检索引用摘要
- `request_tokens INT`, `response_tokens INT`
- `status VARCHAR(20) CHECK('pending','streaming','done','failed','cancelled')`
- `trace_id VARCHAR(128)`           // 关联模型调用
- `parent_message_id BIGINT NULL`   // 线程/引用
- 索引：`(session_id, created_at)`, `(trace_id)`, `(user_id, created_at)`, `(backend)`

### 4.4 checkpoints（版本回溯/PPT/页面草稿）
- `id BIGSERIAL PK`
- `session_id BIGINT FK`
- `checkpoint_type VARCHAR(50)`
- `checkpoint_index INT`
- `title VARCHAR(255)`
- `prompt TEXT`
- `html TEXT`
- `outline JSONB`
- `model VARCHAR(100)`
- `tokens_used BIGINT`
- `UNIQUE(session_id, checkpoint_index)`
- 索引：`(session_id, created_at)`

### 4.5 session_files（SeaweedFS 元数据）
- `id BIGSERIAL PK`
- `session_id BIGINT FK`
- `seaweed_file_id VARCHAR(255) NOT NULL`   // SeaweedFS 返回的 file_id / fid
- `storage_provider VARCHAR(50)` DEFAULT 'seaweed'
- `bucket VARCHAR(100)` NULL                 // 兼容未来多存储
- `object_key TEXT` NULL                     // 可存逻辑路径/别名
- `original_filename VARCHAR(255)`
- `mime_type VARCHAR(100)`
- `file_size BIGINT`
- `file_hash VARCHAR(128)`
- `expires_at TIMESTAMPTZ`
- 索引：`(session_id)`, `(seaweed_file_id)`

### 4.6 model_calls（每次模型/搜索调用日志）
- `id BIGSERIAL PK`
- `trace_id VARCHAR(128) UNIQUE`
- `session_id BIGINT FK`
- `message_id BIGINT FK`
- `model VARCHAR(100)`
- `provider VARCHAR(50)`          // gemini/openai/bocha...
- `request_payload JSONB`         // 过滤敏感字段
- `response_summary JSONB`        // 摘要/状态码/片段统计
- `latency_ms INT`
- `status VARCHAR(20) CHECK('success','error','timeout','cancelled')`
- `error_code VARCHAR(64)`
- `error_message TEXT`
- 索引：`(session_id)`, `(message_id)`, `(status)`, `(created_at DESC)`

### 4.7 api_usage_stats（按日聚合，可分区）
- `id BIGSERIAL PK`
- `user_id BIGINT FK NULL`
- `mode VARCHAR(20)`
- `model VARCHAR(50)`
- `date DATE`
- `success BOOLEAN`
- `request_tokens BIGINT`
- `response_tokens BIGINT`
- `call_count INT DEFAULT 1`
- `latency_p50 INT`, `latency_p95 INT` 可选
- 索引：分区按 `date`；`(user_id, date)`, `(model, date)`

### 4.8 audits / errors（可选但推荐）
- `id BIGSERIAL PK`
- `trace_id VARCHAR(128)`
- `user_id BIGINT`
- `session_id BIGINT`
- `type VARCHAR(50)`   // auth, rate_limit, llm_error, file_error...
- `level VARCHAR(10)`  // info/warn/error
- `message TEXT`
- `detail JSONB`
- 索引：`(trace_id)`, `(created_at DESC)`

### 4.9 conversation_settings（可选）
- `id BIGSERIAL PK`
- `session_id BIGINT UNIQUE`
- `model VARCHAR(100)`
- `temperature NUMERIC(3,2)`
- `top_p NUMERIC(3,2)`
- `max_tokens INT`
- `safety JSONB`

### 4.10 message_sources（可选，记录引用的检索结果）
- `id BIGSERIAL PK`
- `message_id BIGINT FK`
- `source_rank INT`
- `title TEXT`
- `url TEXT`
- `snippet TEXT`
- 索引：`(message_id)`

## 5. 事务与错误/回滚策略
- **消息写入事务**：创建消息（pending，含 backend/provider）+ 递增 `sessions.message_count/total_tokens` 在同一事务。
- **流式生成**：  
  - 开始：插入 message(pending, trace_id, backend=路由目标)，插入 model_calls(pending, provider)。  
  - 流中：追加 content 片段可缓存到内存/Redis，完成时一次性更新 message.content + status=done；或按片段增量落地（需行级锁或版本号防覆盖）。  
  - 失败：message.status=failed，model_calls.status=error，记录 error_code/message。  
- **上下文隔离**：组装上下文时仅选用主后端（或同模型）的对话消息；搜索类消息只作引用，不混入模型上下文。  
- **幂等**：前端传 `request_id/trace_id`，后端在 messages/model_calls 上加 UNIQUE/索引；重复请求返回已存在记录。
- **补偿**：失败不物理删除，重试新建消息并保留失败记录；文件上传失败不写 session_files，成功后再落库。
- **清理与归档**：历史消息可定期迁移到归档分表/对象存储（冷数据），sessions 保留轻量索引。

## 6. SeaweedFS 使用要点
- 上传返回的 file_id 写入 `session_files.seaweed_file_id`，消息附件引用该 id。  
- 访问/预览：通过反向代理加鉴权，或生成签名 URL（含过期时间）。  
- 大文件分片：使用 SeaweedFS 的卷特性；元数据仍在 `session_files` 记录。  
- 生命周期：`expires_at` 到期后可定期 GC，对应记录软删除或标记失效。

## 7. 落地建议与顺序
1) 先建核心表：`users`, `sessions`, `messages`, `session_files`, `model_calls`, `api_usage_stats`。  
2) 接入 SeaweedFS 上传/下载服务，打通 file_id 写库与访问鉴权。  
3) 接入生成服务：写入 `messages` + `model_calls`，SSE/流式更新状态。  
4) 补充统计与审计：定时汇总写 `api_usage_stats`，错误写 `audits`。  
5) 视需要增加 `checkpoints`（PPT/UI 场景）与 `message_sources`（检索可解释性）。
