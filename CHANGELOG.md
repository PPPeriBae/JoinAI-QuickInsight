# 更新日志 (Changelog)

本文档记录了JoinAI QuickInsight 项目的重要变更和版本演进历史。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

---

## - 2026-01-26

### [修复] 移动端滚动冲突与用户体验优化

**问题产生原因**：
- 历史加载滚动 Effect 与消息更新滚动 Effect 存在时序冲突
  - 历史加载完成后滚动到 `historyEndRef`（居中显示分隔线）
  - 若此时有消息更新，会立即滚动到 `messagesEndRef`（页面底部）
  - 两个滚动操作在相近时间触发，造成明显的页面抖动
- 消息流式生成时强制滚动到底部
  - 每次 `messages` 状态更新都触发滚动到底部
  - 用户无法在流式生成期间向上查看历史消息
  - 缺少用户滚动状态追踪，无法判断用户意图

**修复内容**：
- 添加用户滚动状态追踪机制
  - 新增 `isUserScrolling` 状态变量
  - 距离底部 < 100px 时标记为在底部（`isUserScrolling = false`）
  - 距离底部 ≥ 100px 时标记为查看历史（`isUserScrolling = true`）
- 优化 `handleScroll` 函数
  - 实时追踪用户滚动位置
  - 根据滚动位置更新 `isUserScrolling` 状态
- 改进消息更新滚动逻辑
  - 只有在 `!isUserScrolling` 时才自动滚动到底部
  - 保持 DeepInsight 模式不自动滚动的现有逻辑
  - 用户可在流式生成时自由查看历史消息
- 协调历史加载滚动时机
  - 只有在 `!isLoading` 时才滚动到历史末尾
  - 避免与消息流式生成的滚动冲突
  - 防止页面抖动

**修改文件**：
- mobile-frontend/App.tsx

**效果**：
- ✅ 历史加载后发送新消息不再出现页面抖动
- ✅ 流式生成时用户可以向上查看历史消息，不会被强制拉回底部
- ✅ 用户滚动到底部时自动滚动恢复，体验流畅
- ✅ DeepInsight 模式保持原有滚动逻辑不变


---


## - 2026-01-25

### [新增] 任务态管理与流式恢复 

**功能描述**：
- 报告模式生成与SSE解耦，断线后后台继续生成并入库
- 新增任务状态与运行时快照接口，支持恢复步骤与内容
- DeepInsight任务状态同步到任务表与消息顶层字段
- 前端支持恢复运行中任务、重建SSE与停止回答
- 前端历史去重与DeepInsight停止/失败展示优化

**数据表变更**：
- `chat_tasks` 新增字段：`runtime`（含 `content_partial/steps/search_results/images`）、`user_query`、`use_search`、`search_type`、`file_name`
- `chat_sessions.messages` 新增顶层字段：`task_id`、`status`、`stop_reason`
- `chat_sessions.messages.metadata` 增强：`steps`、`search_results`、`images`

**接口新增/调整**：
- `GET /chat/tasks`：任务列表（支持 status/mode 过滤）
- `GET /chat/task`：任务快照（可选运行时字段）
- `POST /chat/stop`：停止任务

**修改文件**：
- backend/app/routers/chat_router.py
- backend/app/routers/deepinsight_helper.py
- backend/app/services/chat_task_service.py
- backend/app/services/chat_task_runtime.py
- backend/app/services/chat_session_service.py
- mobile-frontend/App.tsx
- mobile-frontend/services/chatServices.ts
- mobile-frontend/types.ts
- docs/chat_task.md
- docs/chat_tasks_plan.md

**效果**：
- ✅ 运行中任务可恢复并持续更新
- ✅ 停止回答后入库当前内容与停止状态
- ✅ 深度洞察任务状态统一管理

---
