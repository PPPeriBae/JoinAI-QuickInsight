# 用户与会话管理功能设计

本文档补充了 `storage-design-optimized.md` 中未详细描述的用户管理和会话管理功能模块，包括前端组件规划和后端 RESTful API 接口定义。

## 1. 功能概述

为了提供完整的聊天应用体验，需要增加以下核心功能：

1.  **用户身份与状态**：
    *   持久化用户登录状态。
    *   显示用户信息（头像、昵称、剩余额度）。
    *   用户偏好设置（深色模式、默认模型配置）。

2.  **多会话管理 (Sidebar)**：
    *   左侧侧边栏展示历史会话列表。
    *   支持新建会话、切换会话。
    *   支持会话重命名、删除。
    *   支持会话内的历史消息分页加载。

---

## 2. 后端 API 接口设计

### 2.1 用户管理 (User Management)

#### 获取当前用户信息
*   **接口**: `GET /api/v1/users/me`
*   **描述**: 获取当前已登录用户的基本信息、额度和配置。
*   **响应**:
    ```json
    {
      "id": 1001,
      "name": "张三",
      "email": "zhangsan@example.com",
      "avatar_url": "https://...",
      "quota": {
        "daily_limit": 100,
        "remaining": 85
      },
      "settings": {
        "theme": "dark",
        "default_model": "qwen-max"
      }
    }
    ```

#### 更新用户设置
*   **接口**: `PATCH /api/v1/users/me/settings`
*   **请求**:
    ```json
    {
      "settings": {
        "default_model": "deepseek-v3"
      }
    }
    ```

### 2.2 会话管理 (Session Management)

#### 获取会话列表
*   **接口**: `GET /api/v1/sessions`
*   **参数**:
    *   `page`: 页码 (默认 1)
    *   `page_size`: 每页数量 (默认 20)
    *   `keyword`: (可选) 搜索标题
*   **响应**:
    ```json
    {
      "total": 45,
      "items": [
        {
          "id": 2048,
          "title": "DeepSeek 最新进展搜索",
          "summary": "关于 DeepSeek 最新模型的搜索结果摘要...",
          "mode": "report",
          "model": "qwen-max",
          "updated_at": "2023-12-14T10:00:00Z"
        },
        // ...
      ]
    }
    ```

#### 创建新会话
*   **接口**: `POST /api/v1/sessions`
*   **描述**: 手动创建一个新会话（通常在用户点击“新对话”时调用，或者在首条消息发送时自动创建）。
*   **请求**:
    ```json
    {
      "title": "新对话", // 可选，默认为 "New Chat" 或首条消息截断
      "mode": "chat"
    }
    ```
*   **响应**: `{ "id": 2049, ... }`

#### 获取会话详情 (加载消息)
*   **接口**: `GET /api/v1/sessions/{id}/messages`
*   **参数**:
    *   `cursor`: 上一页最后一条消息ID (用于游标分页)
    *   `limit`: 加载数量 (默认 20)
*   **响应**:
    ```json
    {
      "has_more": true,
      "next_cursor": 4980,
      "items": [
        // Message 对象列表 (按时间倒序或正序，视前端实现而定)
      ]
    }
    ```

#### 更新会话信息
*   **接口**: `PATCH /api/v1/sessions/{id}`
*   **请求**:
    ```json
    {
      "title": "重命名后的标题"
    }
    ```

#### 删除会话
*   **接口**: `DELETE /api/v1/sessions/{id}`
*   **描述**: 软删除会话。

---

## 3. 前端组件与架构规划

### 3.1 新增组件

1.  **`Sidebar` (侧边栏)**
    *   **位置**: 页面左侧，移动端可抽屉式呼出。
    *   **内容**:
        *   顶部: "新建对话" 按钮。
        *   中间: `SessionList` (滚动区域，支持无限加载)。
        *   底部: `UserProfile` (头像、昵称、设置入口)。

2.  **`SessionItem` (会话列表项)**
    *   显示标题、时间、摘要。
    *   Hover 显示操作菜单 (重命名、删除)。
    *   根据 URL 判断 active 状态。

3.  **`SessionManager` (逻辑层)**
    *   负责获取列表数据、处理切换逻辑。

### 3.2 状态管理 (Store)

建议引入简单的全局状态管理 (推荐 Zustand)，避免 props drilling。

```typescript
interface AppState {
  user: User | null;
  sessions: Session[];
  currentSessionId: string | null;
  
  // Actions
  fetchSessions: () => Promise<void>;
  createSession: () => Promise<string>;
  deleteSession: (id: string) => Promise<void>;
  setCurrentSession: (id: string) => void;
}
```

### 3.3 路由规划 (React Router)

*   `/`: 首页 (新建会话状态)
*   `/chat/:sessionId`: 特定会话页
*   `/login`: 登录/授权页

### 3.4 交互流程

1.  **初始化**:
    *   App 启动 -> 调用 `verifyTicket` -> 成功后调用 `GET /users/me` -> 获取用户信息并存入 Store。
    *   同时调用 `GET /sessions` -> 加载最近会话列表。

2.  **切换会话**:
    *   点击 Sidebar item -> 更新 URL `/chat/:id` -> `Chat` 组件检测到 ID 变化 -> 调用 `GET /sessions/:id/messages` -> 替换当前 `messages` 状态。
    *   滚动到顶部 -> 触发加载更多历史消息。

3.  **新建会话**:
    *   点击“新建” -> 更新 URL 为 `/` -> 清空 `messages` 状态。
    *   发送第一条消息 -> 调用 `POST /chat` (不带 session_id) -> 后端创建 Session 并返回 ID -> 前端更新 URL 为 `/chat/:newId` -> 刷新左侧列表。

---

## 4. 数据库字段补充建议

为了支持上述功能，建议在 `users` 表中补充：
*   `avatar_url`: 头像链接。
*   `settings`: 既然已经是 JSONB，确保前端配套的类型定义。

在 `sessions` 表中补充：
*   `is_pinned`: BOOLEAN (是否置顶)。
*   `usage_tokens`: INT (该会话消耗的总 token，可选)。
