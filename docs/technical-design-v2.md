# 技术架构与数据库设计方案 V2

## 1. 核心架构建议：统一网关 (BFF)

针对"前端同时给两个后端使用"的场景，**强烈建议采用 BFF (Backend for Frontend) / API 网关模式**，即前端**只与你的后端交互**。

### 为什么不建议前端直连两个后端？
1.  **状态割裂**：如果前端直连搜索后端，搜索记录和上下文无法自动同步到你的会话历史中，导致刷新页面后检索记录丢失。
2.  **鉴权复杂**：前端需要同时维护两套 Token 或鉴权机制。
3.  **安全性**：直接暴露内部或第三方后端接口给前端存在安全隐患。
4.  **业务逻辑耦合**：前端需要处理"什么时候调哪个后端"的复杂逻辑，代码难以维护。

### 推荐架构：路由分发模式
前端仅调用统一的 `/v1/chat/completions` 接口。你的后端作为 **BFF 层**，根据请求参数（如 `mode` 或 `tool_choice`）进行路由分发。

```mermaid
sequenceDiagram
    participant User as 用户 (Frontend)
    participant Bed as 您的后端 (BFF/Gateway)
    participant DB as PostgreSQL
    participant Search as 搜索队后端 (Search API)
    participant Model as 大模型服务 (LLM)

    User->>Bed: 发送消息 POST /chat (content, mode="search")
    Note right of User: 前端无需关心具体路由
    
    Bed->>DB: 1. 创建 User Message (status=pending)
    Bed->>DB: 2. 创建 Model Message (status=pending)
    
    alt 模式 = 搜索 (Search Mode)
        Bed->>Search: 3a. 调用搜索后端接口
        Search-->>Bed: 返回搜索结果 + 摘要
        Bed->>DB: 更新 Model Message (content=摘要, sources=结果)
    else 模式 = 对话 (Chat Mode)
        Bed->>DB: 获取历史上下文 (Context)
        Bed->>Model: 3b. 调用 LLM (Streaming)
        loop 流式响应
            Model-->>Bed: chunk
            Bed-->>User: chunk (SSE)
        end
        Bed->>DB: 更新 Model Message (status=done)
    end
    
    Bed-->>User: 响应完成 (最终内容 + Meta信息)
```

## 2. 数据库设计优化建议

您提供的 `docs/storage-design.md` 设计非常专业，覆盖了大多数核心场景。基于实战经验，我有以下优化建议：

### 2.1 会话与上下文管理
目前 `messages` 表设计良好，但建议增强 **Context Window** 的管理。

- **问题**：当对话很长时，如何选择哪些消息作为上下文发给 Search 后端或 LLM？
- **建议**：在 `messages` 表增加 `is_context_excluded` 布尔字段。
  - 用户可以手动"忽略"某条消息不带入上下文。
  - 搜索结果产生的中间步骤消息（如"正在搜索..."）默认不应带入下一轮对话的 Prompt。

### 2.2 消息内容的结构化 (Rich Content)
您设计了 `rich_content JSONB`，这非常好。建议规范化该字段的结构，以便前端统一渲染。

**建议结构**：
```json
{
  "full_reasoning": "...", // 思考过程（如 Claude thinking）
  "steps": [               // 进度条渲染源
    {"title": "搜索", "status": "done", "duration": 3.5, "logs": [...]},
    {"title": "生成", "status": "loading"}
  ],
  "citations": [           // 引用标注
    {"id": 1, "offset_start": 10, "offset_end": 15, "source_id": "doc_123"}
  ],
  "charts": [...]          // 生成的图表配置
}
```

### 2.3 错误处理与回滚
您提到"错误怎么处理，如何回滚"。
后端报错（如 LLM 超时、Search 报错）时，数据库状态非常关键。

- **方案**：
  1. **不要回滚（物理删除）**：保留错误记录是调试的关键。
  2. **状态标记**：
     - `messages.status` 设为 `failed`。
     - `messages.error_verdict` (新增字段)：记录错误摘要，如 "SearchTimeout"。
  3. **前端表现**：
     - 前端看到 `status=failed`，显示"重试"按钮。
     - 点击重试时，后端**新建**一条 Model Message（role=assistant），而不是修改旧的。这样保留了"第一次失败，第二次成功"的历史记录。

### 2.4 具体字段调整建议

**`sessions` 表**
- ✅ `primary_backend`: 极好的设计，支持不同会话走不同模型路由。
- ➕ 建议添加 `summary` 字段：自动生成的会话短摘要（不同于 title），用于列表页快速预览内容。

**`messages` 表**
- ➕ 建议添加 `token_billing_id`: 关联到 `api_usage_stats` 的具体扣费记录 ID，方便对账。
- 🔧 `content`: 建议允许存储为空（`NULL`），当 `rich_content` 有内容（如仅返回了图片或图表）时。

## 3. 详细调用流程 (Process Flow)

以用户点击"发送"为例，后端的处理流水线：

### A. 接收请求
1. **鉴权**：验证 User Token。
2. **限流**：Redis 检查 `user_id` 当前并发数/今日额度。
3. **入库**：
   - 插入 `User Message`: content="如何做红烧肉?", role="user"
   - 插入 `Model Message`: content="", status="pending", role="assistant"
   - 返回两条消息 ID 给前端（此时前端显示 User 消息和 loading 状态的 AI 消息）。

### B. 路由与执行 (Async Worker)
建议使用消息队列或异步任务处理，避免 HTTP 连接超时。

**分支 1：Search 模式**
1. 读取会话最近 N 条消息构建 Query。
2. 调用 `Search Backend`。
3. **关键点**：Search Backend 可能返回流式日志（"正在连接... 正在爬取..."）。
   - 你的后端将这些日志转换为 SSE 事件推给前端。
   - 前端更新进度条步进。
4. 获取最终结果，组装 Markdown。
5. 更新 DB: `messages.content = 结果`, `status = done`。

**分支 2：Message 模式**
1. 构建 Prompt (System Prompt + History)。
2. 调用 LLM (OpenAI/Claude 等)。
3. 接收 Stream Chunk。
   - 实时写入 Redis 缓存（用于防丢失）。
   - 实时 SSE 推送前端。
4. 完成后，一次性更新 DB `messages.content`。

## 4. 总结

1. **坚持单后端入口**：你的后端是唯一真理源 (Single Source of Truth)，负责分发和记录。
2. **PostgreSQL + JSONB**：对于这种半结构化（消息内容多变）的场景是最佳选择。
3. **Steps 状态驱动**：前端进度条完全依赖后端 SSE 推送的事件来更新，不需要前端自己瞎猜。

您的现有设计 `docs/storage-design.md` 已经有 90% 的完成度，只需在 **API 网关聚合** 和 **Rich Content 规范化** 上做最后打磨即可。
