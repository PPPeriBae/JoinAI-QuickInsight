# 更新日志 (Changelog)

本文档记录了JoinAI QuickInsight 项目的重要变更和版本演进历史。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

---


## [修复] Report 模式“保存为图片”标题蓝色遮挡 - 2026-01-27

**问题现象**：
- 仅在 Report 模式使用“保存为图片”时，大标题区域出现蓝色遮挡
- DeepInsight（research）模式不会出现该问题

**问题产生原因**：
- `index.html` 中存在全局样式 `.title-group-main`，使用了渐变文字实现：
  - `background: linear-gradient(...)`
  - `-webkit-background-clip: text`
  - `-webkit-text-fill-color: transparent`
- html2canvas 对“渐变文字 + background-clip: text”兼容性不稳定，导出时可能把渐变背景错误渲染为一块实心蓝色覆盖层
- Report 模式的 HTML 结构使用了 `.title-group-main`，因此会命中该全局样式；DeepInsight 模式通常不使用该类名，所以不会复现

**解决方案**：
- 在 Report 作用域样式中覆盖渐变文字相关属性，恢复为普通文字颜色渲染，避免 html2canvas 误渲染
- 具体做法是在 `.report-html-content .title-group-main` 中显式重置：
  - `background: none !important`
  - `background-clip: initial`
  - `-webkit-background-clip: initial`
  - `-webkit-text-fill-color: currentColor`

**修改文件**：
- `mobile-frontend/components/Chat/report.css`
  - 在 `.report-html-content .title-group-main` 中增加渐变文字的覆盖样式（用于导出兼容性修复）

**效果**：
- ✅ Report 模式导出图片时，大标题不再出现蓝色遮挡
- ✅ 不影响 DeepInsight 模式

---

## [优化] MOA Bridge 根据 VITE_ENV 动态加载 - 2026-01-27

**功能描述**：
- 实现 MOA Bridge 脚本根据 VITE_ENV 环境自动加载
- 复用现有的 `window.__RUNTIME_CONFIG__.VITE_ENV` 配置
- dev/test 环境自动使用天津（tj），prod 环境自动使用浙江（zj）

**解决问题**：
- 移除硬编码的多个 script 标签（避免重复加载）
- 统一使用项目现有的 VITE_ENV 配置，无需新增配置项
- 根据部署环境自动选择对应的 MOA Bridge URL

**修改文件**：
- `mobile-frontend/index.html`
  - 第24-48行：移除硬编码的 script 标签，添加动态加载逻辑
  - 读取 `window.__RUNTIME_CONFIG__.VITE_ENV` 判断环境
  - 根据环境自动选择对应的 URL（dev/test → tj, prod → zj）

**技术细节**：
- 环境映射规则：
  - `VITE_ENV === 'prod'` → https://zj.moazq.chinamobile.com/.../moaBridge.min.js（生产）
  - `VITE_ENV !== 'prod'` → https://tj.moazq.chinamobile.com/.../moaBridge.min.js（测试）
- 使用立即执行函数（IIFE）确保脚本加载逻辑独立执行
- 通过 `document.createElement('script')` 动态创建 script 标签
- 设置 `crossOrigin='anonymous'` 支持跨域加载
- 添加详细的控制台日志（VITE_ENV 值、加载 URL、加载状态）

**效果**：
- ✅ 统一使用 `window.__RUNTIME_CONFIG__`，符合项目规范
- ✅ 无需新增配置项，复用现有的 VITE_ENV
- ✅ 根据部署环境自动切换 MOA Bridge URL
- ✅ 控制台输出清晰的环境和加载状态信息

---

## [优化] 错误监控服务简化 - 2026-01-27

**功能描述**：
- 简化全局错误监控工具（errorMonitor）
- 移除 localStorage 存储功能
- 移除内存存储功能
- 只保留错误捕获和控制台输出

**解决问题**：
- 移除不必要的数据持久化功能
- 减少内存占用和存储空间使用
- 简化错误监控逻辑，提升性能

**修改文件**：
- `mobile-frontend/src/utils/errorMonitor.ts`
  - 第20-21行：删除 `this.errors` 数组和 `maxErrors` 属性
  - 第86-90行：删除保存到内存的逻辑
  - 第92-101行：删除保存到 localStorage 的逻辑
  - 第99-115行：删除 `getErrors()`、`clearErrors()`、`exportErrors()` 方法

**技术细节**：
- 保留错误捕获功能（全局错误、Promise rejection、资源加载错误）
- 保留控制台输出功能（`console.error`）
- 保留 "Script error" 过滤功能
- 保留 `reportError` 方法接口（预留后端上报功能）

**效果**：
- ✅ 不再占用 localStorage 空间
- ✅ 不再占用内存存储错误日志
- ✅ 错误仍能正常捕获并输出到控制台
- ✅ 代码更简洁，性能更优
 
---

## [修复] 敏感词过滤服务优化与 DeepInsight 模式错误处理 - 2026-01-27

### 1. 敏感词过滤响应格式优化

**功能描述**：
- 后端根据不同 mode 返回相应的响应格式
- DeepInsight 模式返回标准 JSON 格式（便于前端解析）
- Report/UI/PPT 模式返回 SSE 流式格式（保持原有行为）

**解决问题**：
- 修复 DeepInsight 模式敏感词拦截时前端无法正确解析错误的问题
- 统一不同模式的错误处理机制

**修改文件**：
- `backend/app/routers/chat_router.py`
  - 第165-175行：DeepInsight 模式返回 JSONResponse（status_code: 200, code: 50010）
  - 第176-194行：Report/UI/PPT 模式返回 StreamingResponse（SSE 格式）

**技术细节**：
- DeepInsight 模式：`{ "code": 50010, "message": "敏感词提示", "data": null }`
- Report 模式：`event: error\ndata: {...}\n\n`（SSE 格式）
- 根据 `mode` 参数自动选择响应格式

**效果**：
- ✅ DeepInsight 模式能正确显示敏感词错误提示
- ✅ Report 模式保持原有流式错误处理
- ✅ 不同模式的错误处理机制统一且规范

---

### 2. 前端错误解析优化

**功能描述**：
- 优化前端错误响应解析逻辑
- 优先使用后端标准格式的 `message` 字段
- 兼容 FastAPI 默认格式的 `detail` 字段

**解决问题**：
- 修复前端只检查 `detail` 字段导致无法解析后端标准错误格式的问题
- 确保敏感词错误消息能正确传递给用户

**修改文件**：
- `mobile-frontend/services/deepResearchService.ts`
  - 第50-55行：`startProject` 函数错误解析优化
  - 第93-97行：`fetchProjectData` 函数错误解析优化

**技术细节**：
```typescript
// 优先使用 message 字段（后端标准格式）
if (errorData.message) {
    errorMsg = errorData.message;
} else if (errorData.detail) {
    errorMsg += `: ${errorData.detail}`;
}
```

**效果**：
- ✅ 正确解析后端返回的敏感词错误消息
- ✅ 兼容多种错误响应格式
- ✅ 错误消息完整传递给用户

---

### 3. DeepInsight 模式错误消息显示修复

**功能描述**：
- 修复 DeepInsight 模式错误消息不显示的问题
- 清空 `researchState` 确保错误消息能正确渲染

**解决问题**：
- 修复敏感词拦截后前端一直显示"灵犀在思考"的问题
- 修复错误消息被 ResearchView 组件忽略的问题

**修改文件**：
- `mobile-frontend/App.tsx`
  - 第943-951行：catch 块中清空 `researchState`，设置错误消息

**技术细节**：
- ResearchView 组件只显示 `researchState` 中的数据，不显示 `content` 字段
- 当错误发生时，将 `researchState` 设置为 `null`，强制使用 ModelMessage 显示错误
- 同时更新 `content` 和 `isStreaming` 状态

**效果**：
- ✅ 敏感词错误能正确显示在消息框中
- ✅ 停止"灵犀在思考"动画
- ✅ 用户能看到友好的错误提示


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
