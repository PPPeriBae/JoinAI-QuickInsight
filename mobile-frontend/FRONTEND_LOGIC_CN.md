# 聚智快览 (JuZhi QuickView) 前端逻辑设计文档

本文档详细描述了聚智快览前端核心业务逻辑的实现方案，包括身份认证、消息交互处理流程、UI 展示逻辑等。

## 1. 核心架构概述

前端应用基于 **React (Vite)** 构建，主要采用 **单页应用 (SPA)** 模式。核心交互逻辑集中在根组件 (`App.tsx`) 中，通过 Service 层封装与后端的 API 通信，Component 层负责 UI 渲染。

主要状态管理：
- **Messages**: 维护当前会话的消息列表。
- **Mode**: 当前对话模式 (`chat` - 聚智快览 / `research` - 深度研究)。
- **Auth**: 用户凭证票据 (Ticket) 管理。

## 2. 身份认证与 Ticket 管理

应用不维护复杂的用户登录状态，而是通过 URL 参数携带的 `ticket` 进行鉴权。

### 逻辑流程
1.  **获取 Ticket**: 应用启动 (`App.tsx` 挂载) 时，通过 `URLSearchParams` 从浏览器地址栏读取 `ticket` 参数。
2.  **存储**: 读取到的 `ticket` 会被存储在 React 的 `useRef` (`ticketRef`) 中，以便在后续的 API 请求中随时调用，同时用于一次性验证请求。
3.  **验证**: 调用 `services/authService.ts` 中的 `verifyTicket` 接口验证票据有效性。
    -   若验证 **成功** (`success: true`)：设置 `isAuthorized` 为 `true`，渲染主界面。
    -   若验证 **失败**：设置 `isAuthorized` 为 `false`，渲染 "Access Denied" 错误页。
4.  **请求携带**: 在所有后续与后端交互的请求（如发送消息）中，Ticket 会作为 Bearer Token 放入 `Authorization` 请求头中。

## 3. 消息处理流程

消息处理逻辑主要由 `handleSendMessage` 函数控制，根据当前 `mode` 分为两种不同的处理路径。

### 3.1 用户发送消息
- 用户在输入框 (`InputArea`) 输入文本或上传文件。
- 点击发送后，前端生成一个临时的 `UserMessage` 对象，立即更新到 `messages` 状态中以实现"乐观更新" (Optimistic UI)。
- 同时生成一个占位符 `ModelMessage` (Role: `model`)，状态设为 `isStreaming: true`，用于展示随后的 AI 响应。

### 3.2 普通模式 (Chat / Report)
采用 **Server-Sent Events (SSE)** 流式通信，实现实时响应。

1.  **服务调用**: 调用 `services/reportService.ts` 的 `generateReport` 方法。
    -   **API 路径**: `/agentV2/general-agent/chat`
    -   **Method**: `POST`
    -   **Params**: `FormData` (包含 `query`, `mode='report'`, `model`, `ticket` 等)。
2.  **SSE 事件监听**: 前端监听以下关键事件并更新消息状态：
    -   `init`: 获取后端生成的 `message_id`，存入 `meta.backendId`。
    -   `search_start` / `search_done`: 更新搜索步骤状态。`search_done` 事件中包含搜索源数据 (`result`)，前端将其映射为 `meta.searchResults` 以供展示。
    -   `generate_start`: 标记生成步骤开始。
    -   `content`: 接收 AI 生成的文本增量，实时拼接到消息 `content` 中。
    -   `done`: 标记生成结束，计算耗时，将 `isStreaming` 置为 `false`。
    -   `error`: 处理错误情况。

### 3.3 深度研究模式 (Deep Research)
采用 **Polling (轮询)** 拉取状态，展示复杂的任务执行图。

1.  **服务调用**: 调用 `services/deepResearchService.ts` 的 `startProject` 方法初始化任务。
2.  **初始化消息**: 占位符消息的 `meta` 中会初始化 `researchState` 对象，用于存储研究任务的完整状态树。
3.  **轮询更新**:
    -   `startProject` 成功后，前端进入 `while` 循环。
    -   每隔一定时间 (如 2秒) 调用 `fetchProjectData` 获取最新的任务快照。
    -   更新当前 Model 消息的 `meta.researchState`。
    -   检查 `project.status`，直到状态变为 `completed` 或 `failed` 停止轮询。

## 4. 消息展示逻辑

消息列表 (`messages.map`) 根据消息角色的不同渲染不同组件。

### 4.1 用户消息 (`UserMessage`)
- 展示用户头像、发送的文本内容。
- 如果有附件 (File)，展示文件卡片。

### 4.2 AI 消息 (`ModelMessage`)
用于普通模式的展示，组件路径：`components/Chat/ModelMessage.tsx`。

-   **文本内容**: 使用 Markdown 渲染器展示流式生成的 `content`。
-   **执行步骤**: 通过 `StepsIndicator` 组件展示 `meta.steps` (如 "正在搜索...", "正在生成...")，支持实时计时。
-   **参考资料**: 底部展示 `meta.searchResults` (搜索来源卡片)。
-   **生成图片**: 如果 `meta.images` 存在，会在文本中对应的占位符位置渲染图片或在底部展示概览。

### 4.3 深度研究视图 (`ResearchView`)
用于深度研究模式的展示，组件路径：`components/DeepResearch/ResearchView.tsx`。

-   **触发条件**: 当消息对象的 `meta.researchState` 不为空时渲染此组件。
-   **展示内容**:
    -   **Master Plan**: 展示根节点的规划目标。
    -   **Execution Stream**: 展示众多子 Agent 的执行流（NodeList），每个节点 (`NodeCard`) 可以展开查看具体的 Input/Output、思考过程 (`THINK`)、搜索动作 (`SEARCH`) 和 引用源。
    -   **Final Report**: 任务完成后，在底部渲染最终生成的综合报告。

## 5. 请求参数示例

**普通对话接口**:
```json
// POST /agentV2/general-agent/chat
FormData {
    "query": "用户输入",
    "mode": "report",
    "model": "qwen-max",
    "ticket": "ticket_value",
    "message_id": "client_generated_id",
    "file": (Binary), // 可选
    "metadata": {
        "goal": "用户输入的研究目标",
        "max_steps": 30,
        "config": { ... }
    }
}
```

**深度研究接口 (Mock)**:
```json
// 调用 startProject
{
    "goal": "用户输入的研究目标",
    "max_steps": 30,
    "config": { ... }
}
```

## 6. 数据结构 (Types)

关键的 TypeScript 接口定义位于 `types.ts`：

-   **Message**: 统一的消息实体，包含 `meta` 字段用于扩展不同模式所需的数据 (如 `steps`, `searchResults`, `researchState`)。
-   **Step**: 定义执行步骤的状态 (`loading`, `done` 等) 和耗时。
-   **ApiResponse / ProjectState**: 定义深度研究模式下复杂的项目状态树结构。
