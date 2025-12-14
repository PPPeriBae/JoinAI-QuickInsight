# 前后端交互与数据一致性指南

本文档详细说明在聊天应用中，前端与后端如何协同工作以保证数据一致性，特别是针对会话创建、消息 ID 同步和中断生成的边界情况。

## 1. 会话创建策略 (Session Creation)

### 策略：Lazy Creation (懒创建)
**原则**：前端的 "New Chat" 操作仅在本地重置 UI 状态，真正的数据库会话记录在**发送第一条消息**时创建。

### 交互时序
1.  **用户点击 "New Chat"**:
    *   前端：`useChatStore.setCurrentSessionId(null)`。
    *   前端：`setMessages([])` (清空屏幕)。
    *   **后端：无请求**。

2.  **用户发送第一条消息**:
    *   前端：调用 `POST /chat`，Payload 中 `session_id` 为 `null`。
    *   后端：收到 `session_id=null`，创建新 `Session` 记录，入库。
    *   后端：创建并关联 `Message` 记录。
    *   后端：在响应中返回新的 `session_id`。
    *   前端：接收响应，更新本地 `useChatStore.setCurrentSessionId(new_id)`。

## 2. 消息 ID 同步 (Message ID Consistency)

### 问题
前端需要立即上屏消息（Optimistic UI），此时只能生成临时 ID（如 UUID 或 Timestamp）。后端入库后会生成正式 ID（如数据库自增 ID）。

### 解决方案
通过 SSE 或响应包回传正式 ID，前端进行静默替换。

### 交互时序
1.  **发送时**:
    *   前端生成临时 ID `tmp_123`。
    *   上屏显示 `UserMessage (id=tmp_123, status=pending)`。

2.  **建立连接**:
    *   后端接受请求，入库生成 `UserMessage (id=5001)` 和 `ModelMessage (id=5002)`。
    *   流式响应的第一帧 (Event: `init` 或 `meta`) 携带真实 ID。

    ```json
    event: init
    data: {
      "request_id": "req_xyz",
      "session_id": "sess_100",
      "user_message_id": "5001",  // 对应前端发的这条
      "model_message_id": "5002"  // 对应即将生成的这条
    }
    ```

3.  **前端修正**:
    *   前端收到 `init` 事件。
    *   查找本地 ID 为 `tmp_123` 的消息，将其 ID 更新为 `5001`。
    *   创建/更新 ID 为 `5002` 的 Model 消息用于接收流。

## 3. 停止生成处理 (Stop Generation)

### 问题
用户点击停止时，如何保证后端数据库存储的内容与前端展示的内容一致？

### 处理逻辑

####前端侧
1.  **动作**：用户点击停止按钮。
2.  **网络**：调用 `AbortController.abort()` 立即中断 HTTP/SSE 连接。
3.  **数据**：
    *   保留当前已接收到的 `content`。
    *   (可选) 在内容末尾追加 `[已停止]` 标记。
    *   更新消息状态为 `stopped` (不再接收后续流)。

#### 后端侧
1.  **检测**：网络层捕获 `Client Disconnect` 事件。
2.  **中断**：立即发送信号给 LLM Service 停止推理。
3.  **持久化 (关键)**：
    *   将**缓冲区中已成功发送给前端的文本**（或者目前生成的所有文本）写入数据库 `messages.content`。
    *   将 `messages.status` 更新为 `done` 或 `stopped`。
    *   **注意**：不要回滚（Rollback）已生成的内容，否则用户刷新页面后发现刚看了一半的内容全没了。

## 4. 接口参数规范

为了支持上述逻辑，标准 Chat 接口应包含：

```typescript
// Request Body
{
  "content": "Hello",
  "session_id": "sess_100", // 若为 null，触发 Lazy Creation
  "model": "gpt-4",         // 指定模型
  "mode": "chat",           // 指定模式
  "files": ["file_id_1"]    // 附件
}
```

```typescript
// Response (SSE Events)
// 1. 初始化事件 (同步ID)
event: init
data: { "session_id": "sess_100", "model_msg_id": "msg_200" }

// 2. 增量内容
event: content
data: { "content": "Hello world" }

// 3. 结束事件
event: done
data: { "status": "finished", "usage": { "tokens": 50 } }
```
