# 更新日志 (Changelog)

本文档记录了JoinAI Vibe Coding项目的重要变更和版本演进历史。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

---

## [Unreleased] - 2026-01-22

### ✨ **新增多环境配置系统**

**功能描述**：
- 新增 `APP_ENV` 环境变量，支持 dev（办公环境）、test（测试环境）、prod（生产环境）三种运行环境
- 实现后端服务根据环境变量自动切换 API 端点和配置
- 移除硬编码的注释切换方式，提升配置管理的灵活性和可维护性

**修改文件**：
- [.env](.env)：
  - 新增 `APP_ENV=test` 环境变量
  - 更新博查搜索配置说明：`dev=办公环境, prod=生产环境, test=测试环境, public=公网环境`
  - 新增 `BOCHA_PANZHI_URL_TEST` 和 `BOCHA_PANZHI_URL_PROD` 配置项
  - 原 `BOCHA_PANZHI_URL` 改为办公环境（本地）使用

- [backend/app/config.py](backend/app/config.py)：
  - 新增 `app_env` 配置项，默认值为 "dev"
  - 新增 `bocha_panzhi_url_test` 和 `bocha_panzhi_url_prod` 配置项

**效果**：
- ✅ 支持通过环境变量快速切换运行环境
- ✅ 避免手动修改代码注释来切换环境
- ✅ 提升部署效率和配置安全性

---

### 🔧 **优化后端路由环境切换机制**

**功能描述**：
- 后端路由模块根据 `APP_ENV` 环境变量动态导入对应环境的 LLM API 客户端
- 移除硬编码的注释切换方式（`# 本地`、`# 生产`、`# 测试`）
- 增加环境切换日志，便于调试和问题排查

**修改文件**：
- [backend/app/routers/ai.py](backend/app/routers/ai.py:25-44)：
  - 移除硬编码的 import 注释
  - 新增基于 `settings.app_env` 的动态 import 逻辑
  - dev 环境使用 `juzhi_llm_api`
  - test 环境使用 `juzhi_llm_api_ceshi`
  - prod 环境使用 `juzhi_llm_api_shengchan`

- [backend/app/routers/ppt.py](backend/app/routers/ppt.py:31-52)：
  - 同 ai.py，实现动态环境切换

- [backend/app/routers/report_router_v2.py](backend/app/routers/report_router_v2.py:53-67)：
  - 同 ai.py，实现动态环境切换

- [backend/app/routers/PPT/juzhi_html2pptx_new.py](backend/app/routers/PPT/juzhi_html2pptx_new.py:17-32)：
  - 根据 `settings.app_env` 动态设置 `BASE_URL`
  - dev: `http://172.16.251.142:9050/html2pptx/test/upload`
  - test: `http://10.250.142.4:9050/html2pptx/test/upload`
  - prod: `http://10.246.162.200:9050/html2pptx/test/upload`

**效果**：
- ✅ 代码更简洁，无需手动注释/取消注释
- ✅ 环境切换更安全，减少人为错误
- ✅ 日志记录清晰，便于问题定位

---

### 🔧 **优化博查搜索服务多环境支持**

**功能描述**：
- 博查搜索服务支持 dev/test/prod 三个环境的 URL 配置
- 优化环境判断逻辑，将公网环境标识从 "dev" 改为 "public"
- 增强环境配置的语义化和可读性

**修改文件**：
- [backend/app/services/bocha_search.py](backend/app/services/bocha_search.py:232-248)：
  - 修改环境判断：`if self._env == "dev" or self._env == "test" or self._env == "prod"`
  - 配置不完整时回退到 "public" 环境（原为 "dev"）
  - 在 `get_bocha_search_service()` 中根据环境选择对应的 URL

- [backend/app/services/bocha_image_search.py](backend/app/services/bocha_image_search.py:40-76)：
  - 新增 test 环境支持（使用 `settings.bocha_panzhi_url_test`）
  - 新增 dev 环境支持（使用 `settings.bocha_panzhi_url`）
  - prod 环境使用 `settings.bocha_panzhi_url_prod`
  - 公网环境标识改为 "public"

**效果**：
- ✅ 博查搜索支持完整的三环境配置
- ✅ 环境标识更清晰（public vs dev）
- ✅ 配置回退机制更合理

---

### 🎨 **前端模型配置调整**

**功能描述**：
- 临时注释掉 SiliconFlow 提供的 DeepSeek V3.2 和 V3.1 Terminus 模型
- 保留模型配置代码，便于后续恢复

**修改文件**：
- [ppt-front/lib/providers.ts](ppt-front/lib/providers.ts:46-58)：注释 DeepSeek V3.2 和 V3.1 Terminus
- [report-front/lib/providers.ts](report-front/lib/providers.ts:46-58)：注释 DeepSeek V3.2 和 V3.1 Terminus
- [ui-front/lib/providers.ts](ui-front/lib/providers.ts:46-58)：注释 DeepSeek V3.2 和 V3.1 Terminus

**效果**：
- ✅ 前端模型选择列表更简洁
- ✅ 保留代码便于后续恢复

---

## [Unreleased] - 2025-12-23

### 🐛 **修复聚智快览引用链接无法跳转的问题**

**问题描述**：
- 点击生成结果中的引用标签内的 URL 链接无法跳转
- 显示"主页面已生成完毕..."提示，而不是在新标签页打开链接
- 左侧搜索结果的链接可以正常跳转

**问题根源**：
- iframe 内的链接拦截器拦截了所有 `<a>` 标签的点击事件
- 包括引用标签弹窗内设置了 `target="_blank"` 的外部链接
- 这个拦截器原本是为 UI 助手设计的，用于防止点击空按钮出错

**修改文件**：
- `report-front/components/editor/preview/index.tsx`：
  - 第 644-657 行：在 `handleLinkClick` 中添加判断
  - 排除 `target="_blank"` 的链接，允许在新标签页打开
  - 保留对其他链接的拦截（如果有的话）

**效果**：
- ✅ 引用链接可以在新标签页正常打开
- ✅ 不影响其他功能
- ✅ 更符合用户预期行为

---

### ✨ **优化聚智快览按钮状态管理**

**功能优化**：
- 首次进入或显示欢迎页面时，隐藏"保存长图"和主题切换按钮
- AI 生成中，按钮显示但置灰禁用，Tooltip 提示"AI 生成中，请稍候..."
- 生成完成后，按钮恢复可用状态

**修改文件**：
- `report-front/components/editor/preview/index.tsx`：
  - 第 1-9 行：导入 `defaultHTML` 用于判断是否为欢迎页面
  - 第 784-845 行：添加按钮状态判断逻辑
    - `hasRealContent = html !== defaultHTML`：判断是否有真实内容
    - `isButtonEnabled = hasRealContent && !isAiWorking`：判断按钮是否可用
    - 欢迎页面时隐藏按钮，生成中置灰禁用，完成后可用

**效果**：
- ✅ 首次进入：按钮隐藏，避免误操作
- ✅ AI 生成中：按钮置灰，提示等待
- ✅ 生成完成：按钮可用，功能正常

---

### 🐛 **修复首次进入时右侧预览空白的问题**

**问题描述**：
- 首次进入聚智快览或重置后，左侧显示默认欢迎页面 HTML，但右侧 iframe 空白

**问题根源**：
- iframe 的 `srcDoc` 从 `EMPTY_IFRAME_CONTENT` 变为 `undefined` 时会触发 iframe 重新加载
- 重新加载会清空之前通过 `document.write()` 写入的内容
- 导致首次加载时右侧 iframe 显示空白

**修改文件**：
- `report-front/components/editor/preview/index.tsx`：
  - 第 87 行：`prevHtml.current` 初始值从 `html` 改为 `''`（空字符串）
  - 第 384-394 行：移除 `isReportIframeInitializedRef.current` 条件判断
  - 第 570-584 行：在 `handleIframeLoad` 中添加首次加载检测，直接写入 HTML
  - 第 735-740 行：**关键修复**：`finalSrcDoc` 始终返回 `undefined`，避免 srcDoc 变化导致 iframe 重新加载

**效果**：
- ✅ 首次进入时，右侧正常显示欢迎页面
- ✅ 重置后，右侧正常显示欢迎页面
- ✅ 不影响 AI 生成、检查点切换等其他场景

---

### 🎨 **优化 Report 模式对话框布局**

**优化内容**：
- 移除"编辑模式"按钮（Report 模式不需要此功能）
- "文件上传"按钮左移到第一个位置

**修改文件**：
- `report-front/components/editor/ask-ai/index.tsx`：删除编辑模式按钮及其 Tooltip（-29 行）

**效果**：
- ✅ 对话框布局更简洁
- ✅ 文件上传按钮位置更显眼

---

### 🐛 **修复检查点切换不更新预览的问题**

**问题描述**：
- 点击检查点"选择"按钮后，左侧 HTML 代码更新，但右侧预览内容不变

**问题根源**：
- Preview 组件在 Report 模式下使用流式渲染（`document.write()`），不使用 `srcDoc`
- `srcDoc` 永远是 `undefined`，不会响应 `html` prop 的变化
- 只有 AI 生成时才通过 `writeFullHtmlToIframe()` 更新 iframe

**修改文件**：
- `report-front/components/editor/preview/index.tsx`：添加 `useEffect` 监听 `html` 变化，非 AI 生成时调用 `writeFullHtmlToIframe()`

**效果**：
- ✅ 检查点切换后，右侧预览立即更新
- ✅ 手动编辑 HTML 后，右侧预览同步更新
- ✅ 不影响 AI 生成时的流式渲染

---

### 🐛 **修复生成进度时间累加问题**

**问题描述**：
- 未刷新页面连续生成多次快览时，"搜索资料"和"生成快览"的耗时会累加
- 例如：第一次 5s，第二次显示 10s（实际只用了 5s）

**问题根源**：
- `DEFAULT_TASKS` 是常量对象，使用 `[...DEFAULT_TASKS]` 只是浅拷贝
- 第一次生成后 `task.startTime` 被修改，第二次仍然使用旧的时间戳

**修改文件**：
- `report-front/components/editor/ask-ai/index.tsx`：使用深拷贝 `DEFAULT_TASKS.map(task => ({ ...task }))`

**效果**：
- ✅ 每次生成都会重置任务时间，耗时计算正确

---

### 🎨 **隐藏图片"拉黑"按钮**

**原因**：
- 后端已实现自动检测防盗链并加入黑名单（`detect_and_blacklist()`）
- 图片搜索失败时直接移除占位符，不显示破损图片
- 手动拉黑场景很少，按钮影响视觉效果

**修改文件**：
- `shared/public/libs/css/report-components.css`：`.blacklist-btn` 添加 `display: none`
- `report-front/components/editor/preview/index.tsx`：隐藏按钮样式并移除相关脚本

**注意**：代码保留，如需恢复只需移除 `display: none`

---

### 🎨 **优化报告 HTML 模板结构**

**优化内容**：
- 将内联的 `.blacklist-btn` 样式迁移到 `report-components.css`
- 生成的 HTML `<head>` 部分更加干净简洁

**修改文件**：
- `shared/public/libs/css/report-components.css`：新增图片黑名单按钮样式（`.blacklist-btn`、`.image-wrapper-blacklist`）
- `report-front/components/editor/ask-ai/index.tsx`：移除内联 `<style>` 标签

**效果**：
- ✅ 生成的 HTML 文件更简洁（`<head>` 减少约 35 行）
- ✅ 样式统一管理在 CSS 文件中，便于维护

---

### 🐛 **修复聚智快览调用量统计失效问题**

**问题背景**：
- 数据看板中聚智快览调用量一直显示为 10，长期使用后仍不增长
- 部分前端页面仍显示旧名称"报告助手"

**问题原因**：
1. **统计记录参数错误**：`report_router_v2.py` 中调用 `record_ai_call("report_v2")`，但 `stats_service` 只接受 `"ui"`, `"ppt"`, `"report"` 三种 mode，导致 `"report_v2"` 被识别为未知模式，统计记录直接失败
2. **文案遗漏**：部分页面在之前的产品名称更新中被遗漏，仍显示"报告助手"

**修复内容**：

1. **修复统计记录参数**
   - 🔧 `backend/app/routers/report_router_v2.py` 第 116 行
   - `"report_v2"` → `"report"`
   - 修复后每次调用聚智快览都会正确记录统计

2. **统一产品名称文案**
   - 🔧 `report-front/components/editor/header/dashboard-info.tsx` 第 283 行
     - `"报告助手"` → `"聚智快览"`
   - 🔧 `ui-front/components/editor/index.tsx` 第 103、108 行
     - 跳转确认提示：`"报告助手"` → `"聚智快览"`
   - 🔧 `report-front/components/editor/ask-ai/index.tsx` 第 1085、1136 行
     - 输入框 placeholder：`"报告主题"` → `"快览主题"`
     - 进度提示：`"报告生成中"` → `"快览生成中"`

**修改文件**：
- `backend/app/routers/report_router_v2.py`
- `report-front/components/editor/header/dashboard-info.tsx`
- `ui-front/components/editor/index.tsx`
- `report-front/components/editor/ask-ai/index.tsx`

**效果**：
- ✅ 聚智快览调用量统计正常记录
- ✅ 所有前端页面统一显示"聚智快览"
- ✅ 数据看板显示正确的产品名称

---

## [2025-12-19]

### 🔄 **博查搜索接口环境切换功能**

**需求背景**：
- 需要支持公网和内网（盘智）两种博查搜索接口
- 通过环境变量一键切换，无需修改代码
- 内网接口使用自定义 Header 认证，公网使用 Bearer Token

**实现方案**：

1. **环境变量设计**
   - `BOCHA_ENV`: 环境切换（`dev`=公网, `prod`=内网，默认 `prod`）
   - 公网配置：`BOCHA_API_KEY`, `BOCHA_AI_SEARCH_URL`, `BOCHA_WEB_SEARCH_URL`
   - 内网配置：`BOCHA_PANZHI_APP_KEY`, `BOCHA_PANZHI_APP_ID`, `BOCHA_PANZHI_URL`

2. **新增文件**
   - 🆕 `backend/app/services/bocha_internal_search.py` - 内网搜索客户端
     - 实现自定义 Header 认证（X-Server-Param, X-CurTime, X-CheckSum）
     - 返回格式与公网 AI Search 完全一致
   - 🆕 `backend/app/services/bocha_unified_client.py` - 统一客户端
     - 根据 `BOCHA_ENV` 自动选择公网/内网客户端
     - 提供单例模式和清理函数

3. **修改文件**
   - 🔧 `backend/app/config.py` - 添加博查环境配置变量
   - 🔧 `backend/app/services/bocha_search.py` - 集成环境切换逻辑
     - `BochaSearchService` 支持 `env` 参数
     - `is_internal` 属性判断当前环境
     - `search()` 和 `stream_search()` 自动选择接口
   - 🔧 `backend/app/services/bocha_image_search.py` - 支持环境切换
     - `BochaImageSearcher` 自动根据环境选择接口
     - 内网模式使用自定义 Header 认证
   - 🔧 `.env` - 添加博查搜索配置

4. **认证方式对比**
   | 环境 | 认证方式 | Header |
   |------|---------|--------|
   | 公网 (dev) | Bearer Token | `Authorization: Bearer {api_key}` |
   | 内网 (prod) | 自定义签名 | `X-Server-Param`, `X-CurTime`, `X-CheckSum` |

5. **使用方式**
   ```bash
   # 切换到内网（默认）
   BOCHA_ENV=prod

   # 切换到公网
   BOCHA_ENV=dev
   ```

**测试验证**：
- ✅ 内网接口连通性测试通过
- ✅ 返回格式与公网完全一致（包含 `summary` 字段）
- ✅ 图片搜索功能正常

---

## [2025-12-18]

### ✨ **报告引用功能优化**

#### **实时显示引用标记**

**问题背景**：
- 之前引用标记只在报告生成完成后才显示
- 生成过程中无法看到内容来源标注
- 用户体验不够流畅

**优化方案**：
1. **后端修改**
   - 🔧 修改 `backend/app/routers/report/prompt/prompt_v3.py`
   - 引用标记格式从隐藏改为可见：
     - 旧格式：`<span class="cite-ref" data-refs="1,2" style="display:none"></span>`
     - 新格式：`<span class="cite-ref" data-refs="1,2">[1,2]</span>`
   - LLM 直接生成可见的引用编号

2. **前端 CSS 优化**
   - 🔧 修改 `report-front/lib/iframe-citation.ts`
   - `.cite-ref` 样式从隐藏改为可见
   - 应用蓝色上标样式，支持悬停效果
   - 添加 `user-select: none` 防止选中

3. **前端 JS 简化**
   - 🔧 修改 `report-front/lib/iframe-citation.ts`
   - 移除 `processCitations()` 函数（不再需要创建新元素）
   - 新增 `attachClickEvents()` 函数（只添加点击事件）
   - 保留 MutationObserver 监听新添加的引用标记
   - 使用 `data-click-attached` 防止重复绑定事件

4. **注入时机优化**
   - 🔧 修改 `report-front/components/editor/ask-ai/index.tsx`
   - 在 `generate_start` 事件时注入引用代码
   - 流式生成过程中，新出现的引用标记自动添加点击事件

**优化效果**：
- ✅ 生成过程中实时显示引用标记 `[1]` `[1,2]`
- ✅ 引用标记是 HTML 的一部分，不受 innerHTML 替换影响
- ✅ 点击引用标记显示来源详情弹窗
- ✅ 代码更简洁，性能更好
- ✅ 无竞态条件，更可靠

#### **引用标记样式统一**

**优化内容**：
- 🔧 修改 `report-front/lib/iframe-citation.ts`
- 引用标记颜色使用 CSS 变量 `var(--accent)`：
  - 浅色模式：`#4A90E5`
  - 深色模式：`#0085d0`
- 引用弹窗样式使用 CSS 变量：
  - `--bg-primary`、`--bg-secondary`（背景色）
  - `--text-primary`、`--text-muted`、`--text-strong`（文字颜色）
  - `--border`（边框颜色）
  - `--accent`（强调色）
- 移除 `@media (prefers-color-scheme: dark)` 硬编码
- 支持与报告内容一键切换主题

**优化效果**：
- ✅ 引用标记颜色与报告主题一致
- ✅ 支持浅色/深色模式一键切换
- ✅ 视觉风格统一，用户体验更好

---

### 🎨 **前端错误样式优化**

#### **统一错误提示样式**

**问题背景**：
- 前端所有错误都使用同样的红色 Toast，无法区分严重程度
- 只显示错误消息，没有利用后端返回的错误码和阶段信息
- 缺少用户友好的操作建议（重试、查看详情等）
- 用户无法判断错误是否可以恢复

**优化内容**：

1. **创建错误配置映射**
   - ✅ 新建 `report-front/lib/error-config.ts`（145行）
   - **功能**：定义13种错误码的视觉样式、图标、持续时间、操作按钮
   - **分类**：
     - 🔴 **CRITICAL**（严重错误）：SEARCH_FAILED, LLM_FAILED, LLM_TIMEOUT
     - 🟠 **ERROR**（错误）：FILE_INVALID_TYPE, FILE_PARSE_FAILED, LLM_CONTENT_INVALID
     - 🟡 **WARNING**（警告）：IMAGE_SEARCH_FAILED, IMAGE_PROXY_FAILED, STATS_RECORD_FAILED
     - 🔵 **INFO**（信息）：SEARCH_NO_RESULTS

2. **创建错误处理工具**
   - ✅ 新建 `report-front/lib/error-handler.ts`（165行）
   - **功能**：
     - `showReportError()` - 统一的错误显示函数
     - `showErrorDetails()` - 显示详细错误信息
     - `showSearchError()` - 快捷方法：搜索错误
     - `showGenerateError()` - 快捷方法：生成错误
     - `showImageWarning()` - 快捷方法：图片警告
   - **特性**：
     - 根据错误码自动选择图标和颜色
     - 显示错误发生的阶段（搜索、生成、图片等）
     - 支持重试和查看详情操作
     - 自动记录错误到控制台

3. **更新错误处理逻辑**
   - 🔧 修改 `report-front/components/editor/ask-ai/index.tsx`
   - **位置1**：第1行，新增导入
     ```typescript
     import { showReportError, showErrorDetails } from "@/lib/error-handler";
     ```
   - **位置2**：第864-890行，SSE 错误事件处理
     - 使用 `showReportError()` 替代 `toast.error()`
     - 添加重试回调（调用 `callAi()`）
     - 添加查看详情回调（调用 `showErrorDetails()`）
   - **位置3**：第894-927行，catch 块错误处理
     - 使用 `showReportError()` 替代 `toast.error()`
     - 添加重试和查看详情功能

4. **优化 Toast 样式**
   - 🔧 修改 `report-front/components/ui/sonner.tsx`
   - **新增样式**：
     - 错误（error）：红色边框 + 红色背景
     - 警告（warning）：黄色边框 + 黄色背景
     - 信息（info）：蓝色边框 + 蓝色背景
     - 成功（success）：绿色边框 + 绿色背景
   - **支持暗色模式**：自动适配深色主题
   - **描述文本**：支持多行显示（`whitespace-pre-line`）

**视觉效果**：

| 错误类型 | 颜色 | 图标 | 持续时间 | 操作 |
|---------|------|------|---------|------|
| CRITICAL | 🔴 红色 | AlertCircle / Search / Zap | 8秒 | 重试 + 查看详情 |
| ERROR | 🟠 橙色 | XCircle / FileX | 6秒 | 重新上传 / 重试 |
| WARNING | 🟡 黄色 | AlertTriangle / Image | 4秒 | 继续 |
| INFO | 🔵 蓝色 | Info | 3秒 | 无 |

**用户体验提升**：
- ✅ 用户能立即识别错误的严重程度（颜色 + 图标）
- ✅ 用户知道错误发生在哪个阶段（搜索、生成、图片等）
- ✅ 用户可以快速采取行动（重试、查看详情、继续）
- ✅ 警告级别的错误不会打断用户流程
- ✅ 错误消息更加友好和具体

**开发体验提升**：
- ✅ 统一的错误处理逻辑，易于维护
- ✅ 配置化的错误信息，易于扩展
- ✅ 类型安全的错误处理（TypeScript）
- ✅ 详细的错误日志，便于调试

**文件变更**：
- 新增：`report-front/lib/error-config.ts`（145行）
- 新增：`report-front/lib/error-handler.ts`（165行）
- 修改：`report-front/components/editor/ask-ai/index.tsx`（+44行）
- 修改：`report-front/components/ui/sonner.tsx`（+13行）
- 修改：`report-front/components/task-card/types.ts`（+3行，添加错误字段）

**类型修复**：
- ✅ 在 `SSEPayload` 接口中添加 `code` 和 `details` 字段
- **原因**：支持后端统一错误格式（包含错误码和详细信息）
- **影响**：修复 TypeScript 编译错误，确保类型安全

---

### 🧹 **代码质量优化**

#### **清理冗余代码和死代码**

**问题背景**：
- 代码经过多次开发改造，积累了一些冗余和死代码
- 存在引用不存在文件的代码，可能导致运行时错误
- `__pycache__` 中有大量过期缓存文件

**清理内容**：

1. **删除死代码文件**
   - ❌ 删除 `backend/app/routers/report/prompt_utils.py`
   - **原因**：该文件第5行引用不存在的 `prompt.py` 文件，无法正常工作
   - **影响**：无，该文件在 V3 版本中已不再使用

2. **修复危险代码**
   - ❌ 删除 `backend/app/routers/report/prompt/prompt_v3.py` 第190-197行的兼容函数
   - **原因**：该函数引用不存在的 `prompt.py` 模块，如果被调用会导致 `ModuleNotFoundError`
   - **影响**：无，V3 版本不需要该兼容函数

3. **清理过期缓存**
   - 🧹 清理所有 `__pycache__` 目录
   - **原因**：缓存中包含已删除源文件的 `.pyc` 文件（如 `content_filler_prompt.cpython-311.pyc`、`outline_prompt.cpython-311.pyc` 等）
   - **影响**：避免 Python 加载过期缓存，减少磁盘占用

4. **添加文档说明**
   - ✅ 创建 `backend/app/routers/report/prompt/backup/README.md`
   - **内容**：说明备份文件的用途、备份时间、是否可删除
   - **目的**：帮助开发者理解备份文件的作用，避免误删

**清理结果**：
- 删除 1 个死代码文件（`prompt_utils.py`，31行）
- 删除 1 个危险函数（`get_prompt`，8行）
- 清理所有过期的 Python 缓存文件
- 新增 1 个文档文件（`backup/README.md`，35行）

---

#### **统一错误处理机制**

**问题背景**：
- 错误处理方式混乱：5种不同的错误处理方式
- 错误信息格式不统一：4种不同的错误格式
- 错误日志级别混乱：没有统一标准
- 缺少错误恢复机制：搜索失败直接终止，不尝试降级

**解决方案**：

1. **创建统一错误处理模块**
   - ✅ 新建 `backend/app/routers/report/error_handler.py`（214行）
   - **功能**：
     - 定义统一的错误码枚举（`ReportErrorCode`）：13种错误类型
     - 定义错误严重程度（`ReportErrorSeverity`）：CRITICAL、ERROR、WARNING、INFO
     - 提供统一的错误格式化函数（`format_sse_error`）
     - 提供统一的错误日志记录函数（`log_error`）
     - 提供错误恢复策略配置（`ERROR_RECOVERY_CONFIG`）

2. **错误码分类**
   - **搜索相关**：`SEARCH_FAILED`、`SEARCH_TIMEOUT`、`SEARCH_NO_RESULTS`
   - **文件相关**：`FILE_INVALID_TYPE`、`FILE_PARSE_FAILED`、`FILE_TOO_LARGE`
   - **生成相关**：`LLM_FAILED`、`LLM_TIMEOUT`、`LLM_CONTENT_INVALID`
   - **图片相关**：`IMAGE_SEARCH_FAILED`、`IMAGE_PROXY_FAILED`
   - **系统相关**：`STATS_RECORD_FAILED`、`UNKNOWN_ERROR`

3. **统一错误格式**
   ```json
   {
     "code": "SEARCH_FAILED",
     "message": "搜索服务暂时不可用，请稍后重试",
     "stage": "search",
     "details": {}
   }
   ```

4. **错误恢复策略**
   - **CRITICAL**：严重错误，必须终止流程（如文件类型不支持）
   - **ERROR**：错误，但可以尝试恢复（如 LLM 超时可重试）
   - **WARNING**：警告，不影响主流程（如图片搜索失败使用占位符）
   - **INFO**：信息，仅记录（如统计记录失败）

5. **日志级别规范**
   - **CRITICAL/ERROR**：使用 `logger.error()` + `exc_info=True`（记录堆栈）
   - **WARNING**：使用 `logger.warning()`（不记录堆栈）
   - **INFO**：使用 `logger.info()`（仅记录信息）

**后续计划**：
- [x] 重构 `report_router_v2.py` 使用统一错误处理 ✅
- [ ] 添加错误恢复机制（重试、降级、忽略）
- [ ] 前端统一错误提示样式

---

#### **重构 report_router_v2.py 错误处理**

**问题背景**：
- 原代码中存在5种不同的错误处理方式，缺乏统一标准
- 错误信息格式不统一，前端难以处理
- 错误日志级别混乱，难以过滤和监控

**重构内容**：

1. **统一错误处理方式**
   - ✅ 所有错误处理都使用 `ReportError` 类的统一方法
   - ✅ 使用 `get_error_config()` 获取错误配置（严重程度、用户消息、恢复策略）
   - ✅ 使用 `ReportError.log_error()` 记录日志（自动选择日志级别）
   - ✅ 使用 `ReportError.format_sse_error()` 格式化SSE错误事件

2. **重构的错误处理位置**（共8处）
   - ✅ **统计记录错误**（第111-126行）：使用 `STATS_RECORD_FAILED`，WARNING级别
   - ✅ **搜索失败错误**（第222-237行）：使用 `SEARCH_FAILED`，CRITICAL级别
   - ✅ **LLM生成错误**（第507-520行）：使用 `LLM_FAILED`，CRITICAL级别
   - ✅ **图片搜索错误**（3处）：使用 `IMAGE_SEARCH_FAILED`，WARNING级别
     - 第317-331行：单张图片搜索异常
     - 第376-385行：图片搜索任务异常（流式阶段）
     - 第419-428行：图片搜索任务异常（补发阶段）
   - ✅ **图片代理错误**（第1658-1693行）：使用 `IMAGE_PROXY_FAILED`，WARNING级别
   - ✅ **兜底错误处理**（第438-452行）：使用 `UNKNOWN_ERROR`，ERROR级别

3. **统一的错误格式**
   ```json
   {
     "code": "SEARCH_FAILED",
     "message": "搜索服务暂时不可用，请稍后重试",
     "stage": "search",
     "details": {}
   }
   ```

4. **统一的日志格式**
   ```
   [REPORT][SID:xxx][ERROR_CODE] 错误消息 | Extra: {...}
   ```

5. **错误严重程度自动映射**
   - **CRITICAL** → `logger.error()` + `exc_info=True` + 终止流程
   - **ERROR** → `logger.error()` + `exc_info=True` + 可恢复
   - **WARNING** → `logger.warning()` + 不影响主流程
   - **INFO** → `logger.info()` + 仅记录

**重构效果**：
- 代码更简洁：每个错误处理从3-5行减少到统一的模式
- 日志更规范：统一的格式，便于搜索和分析
- 前端更友好：统一的错误格式，便于处理和展示
- 可维护性更高：修改错误配置只需修改 `error_handler.py`

**代码变更统计**：
- 修改文件：`backend/app/routers/report_router_v2.py`
- 新增导入：4行（ReportError、ReportErrorCode、ReportErrorSeverity、get_error_config）
- 重构错误处理：8处，共约60行代码
- 代码行数变化：+35行（增加了详细的错误处理逻辑）

---

## [Previous] - 2025-12-17

### 🚀 **重大功能**

#### **优化图片代理机制：在生成时就使用代理 URL，彻底解决防盗链问题**

**问题背景**：
- 用户测试发现，保存长图后两张图片都没有显示
- 前端日志显示：`GET https://img-rs.huanqiucdn.cn/... 403 (Forbidden)`
- 确认是**防盗链**问题：图片服务器检测到 Referer 不匹配，拒绝访问

**问题分析**：

1. **为什么 iframe 中可以显示图片？**
   - 浏览器允许 `<img>` 标签显示跨域图片（不检查 CORS）
   - 所以前端报告中图片正常显示

2. **为什么保存长图时图片无法显示？**
   - html2canvas 需要读取图片的像素数据（用于绘制到 canvas）
   - 浏览器会检查图片是否有 CORS 头
   - 如果图片服务器返回 403，html2canvas 无法读取像素数据

3. **为什么后端代理也返回 403？**
   - 后端代理没有设置 `Referer` 头
   - 图片服务器检测到没有 Referer（或 Referer 不匹配），返回 403
   - 后端代理也无法绕过防盗链

**解决方案**：

**核心思路**：在报告生成时就使用代理 URL，而不是只在保存长图时使用

1. **后端代理接口优化**（`/api/report/proxy-image`）：
   - 添加 `Referer` 头：从 URL 中提取域名，设置为 Referer（绕过防盗链）
   - 添加 `User-Agent` 头：伪装成浏览器
   - 修改缓存策略：从 `no-store` 改为 `public, max-age=3600`（浏览器缓存 1 小时）
   - 用途：报告生成和保存长图

2. **后端图片搜索函数优化**（`_search_single_image_v3`）：
   - 搜索到图片后，直接返回代理 URL（而不是原始 URL）
   - 格式：`/agentV2/general-agent/vibe-coding/backend/api/report/proxy-image?url={原始URL}`
   - 保留原始 URL（用于日志和调试）

3. **前端保存长图代码简化**（`saveAsLongImage`）：
   - 删除 URL 替换逻辑（因为已经是代理 URL 了）
   - 流程简化为：
     - 步骤 1：临时移除 `.image-container` 容器
     - 步骤 2：等待所有图片加载完成
     - 步骤 3：html2canvas 捕获
     - 步骤 4：恢复原始状态
     - 步骤 5：下载长图

**技术细节**：
- 后端使用 `httpx.AsyncClient` 实时下载图片
- 伪造 `Referer` 头绕过防盗链检测
- 浏览器缓存 1 小时，减少后端负载
- 前端代码更简洁，不需要在保存长图时替换 URL

**修改文件**：
- 修改: `backend/app/routers/report_router_v2.py`（代理接口 + 图片搜索函数）
- 修改: `report-front/components/editor/preview/index.tsx`（简化保存长图代码）

**效果**：
- ✅ 用户在生成时就能看到图片（不会看到 403 错误）
- ✅ 保存长图时也能正常工作
- ✅ 100% 解决防盗链问题
- ✅ 前端代码更简洁
- ✅ 性能可接受（浏览器缓存 1 小时）

**后续修复（2025-12-17）**：
- **问题**：本地开发环境中，后端返回的相对路径在前端无法正确解析（404 错误）
- **原因**：前端运行在 `localhost:3012`，后端运行在 `localhost:8079`，没有 Nginx 代理
- **解决**：后端使用 `.env` 中的 `NEXT_PUBLIC_API_URL` 环境变量，返回完整的代理 URL
  - 本地开发：`NEXT_PUBLIC_API_URL=http://localhost:8079/agentV2/general-agent/vibe-coding/backend`
  - 生产环境：通过 `.env` 配置（例如：`NEXT_PUBLIC_API_URL=http://10.246.162.139:8079/agentV2/general-agent/vibe-coding/backend`）
  - 与前端配置保持一致，统一管理

---

## 2025-12-17：修复图片去重逻辑失效问题

**问题背景**：
- 用户发现生成的报告中，两张图片内容完全相同
- 之前有"尽量两张图不一样"的去重逻辑，但失效了

**问题分析**：
- 去重逻辑确实存在（第 238 行创建 `used_urls`，第 1377 行过滤 `exclude_urls`）
- 但在添加代理 URL 功能时，第 273 行存储的是**代理 URL**，而第 1377 行检查的是**原始 URL**
- 两者不匹配，导致去重逻辑完全失效

**问题根源**：
```python
# 错误做法（第 273 行）
url = result.get("url")  # 代理 URL
used_urls.add(url)  # 存储代理 URL

# 过滤逻辑（第 1377 行）
if url not in exclude_urls:  # 检查原始 URL
```

**解决方案**：
- 修改第 273 行，使用 `original_url` 而不是 `url`
- 确保 `used_urls` 中存储的是原始 URL，与过滤逻辑一致

**正确逻辑**：
1. 搜索阶段：博查 API 返回原始 URL
2. 去重阶段：基于原始 URL 去重（`used_urls.add(original_url)`）
3. 代理阶段：将原始 URL 包装成代理 URL
4. 返回阶段：返回代理 URL 给前端显示

**修改文件**：
- 修改: `backend/app/routers/report_router_v2.py`（第 268-286 行）

**效果**：
- ✅ 报告中的多张图片内容不同
- ✅ 去重逻辑正常工作
- ✅ 代理功能不影响去重

---

## 2025-12-17：黑名单与代理方案测试

**测试背景**：
- 用户提出：既然有了代理方案，黑名单是否还需要？
- 代理方案能否 100% 解决防盗链问题？

**测试方法**：
- 创建测试脚本 `test_blacklist_direct.py`
- 直接测试黑名单域名的已知图片 URL
- 使用代理方案（添加 Referer 和 User-Agent 头）尝试获取图片
- 统计成功率，生成建议

**测试结果**：
- 总计测试: 8 个域名
- 建议移除黑名单: 1 个（csdnimg.cn，成功率 100%）
- 建议保留黑名单: 7 个（成功率 0-50%）

**详细结果**：
| 域名 | 成功率 | 建议 |
|------|--------|------|
| huaban.com | 50% | ⚠️ 建议保留黑名单（代理方案部分有效） |
| zcool.cn | 0% | ❌ 建议保留黑名单（代理方案无效） |
| tuchong.com | 0% | ❌ 建议保留黑名单（代理方案无效） |
| nipic.com | 0% | ❌ 建议保留黑名单（代理方案无效） |
| qiantucdn.com | 0% | ❌ 建议保留黑名单（代理方案无效） |
| csdnimg.cn | 100% | ✅ 建议移除黑名单（代理方案可绕过） |
| img-rs.huanqiucdn.cn | 0% | ❌ 建议保留黑名单（代理方案无效） |
| att.rongmei.hebnews.cn | 0% | ❌ 建议保留黑名单（代理方案无效） |

**结论**：
1. **代理方案不能 100% 解决防盗链问题**
   - 简单防盗链（只检查 Referer）：代理可以绕过 ✅
   - 复杂防盗链（IP、Cookie、签名等）：代理无法绕过 ❌

2. **黑名单仍然需要保留**
   - 在搜索阶段就过滤掉无法绕过的域名
   - 提升搜索效率，减少无效请求
   - 提升用户体验，不会选中无法显示的图片

3. **可以移除的域名**：
   - `csdnimg.cn`：代理方案可以 100% 绕过

4. **建议**：
   - 保留黑名单机制
   - 定期测试黑名单域名，动态调整
   - 代理方案作为第一道防线，黑名单作为兜底机制

**修改文件**：
- 新增: `backend/test_blacklist_direct.py`（测试脚本）
- 新增: `backend/blacklist_direct_test_report_20251217_173740.txt`（测试报告）

---

## 2025-12-17：从黑名单移除 csdnimg.cn

**背景**：
- 测试表明代理方案可以 100% 绕过 CSDN 图床的防盗链
- `csdnimg.cn` 成功率 100%，建议移除黑名单

**修改内容**：
1. **从默认黑名单中移除**：
   - 文件：`backend/app/services/blacklist_manager.py`
   - 第 38 行：注释掉 `csdnimg.cn` 的黑名单记录
   - 添加注释：`# 已移除：代理方案可以 100% 绕过`

2. **从 MongoDB 中删除**：
   - 创建脚本：`backend/remove_csdnimg_from_blacklist.py`
   - 运行脚本，成功删除 MongoDB 中的 `csdnimg.cn` 记录

**效果**：
- ✅ `csdnimg.cn` 不再被黑名单过滤
- ✅ 代理方案可以正常获取 CSDN 图床的图片
- ✅ 扩大了可用图片来源，提升搜索效果

**验证方法**：
- 生成一个包含技术内容的报告（例如："介绍一下 Python 编程"）
- 检查是否会选中 `csdnimg.cn` 域名的图片
- 检查图片是否正常显示

---

#### **修复保存长图功能的图片显示问题**（已被上述方案替代）

**问题背景**：
- 用户反馈保存长图后，图片显示异常：
  - 第一张图：比例不对（被压缩或拉伸）
  - 第二张图：没有正常显示（CORS 错误）
- 前端显示正常，但保存的长图中图片异常

**问题分析**：

1. **第一张图比例问题**：
   - `.image-container` 容器使用 `max-height: 400px` 和 `object-fit: contain`
   - html2canvas 不完全支持 `object-fit` 属性
   - 导致图片在长图中显示比例异常

2. **第二张图 CORS 问题**：
   - 图片服务器（`image.tech.china.cn`）没有配置 `Access-Control-Allow-Origin` 头
   - 浏览器允许 `<img>` 标签显示跨域图片，但禁止 canvas 读取跨域图片的像素数据
   - html2canvas 无法捕获跨域图片，导致图片显示为空白

**解决方案**：

1. **后端添加图片代理接口**（`/api/report/proxy-image`）：
   - 实时代理图片，不缓存
   - 后端下载图片并添加 CORS 头，绕过浏览器的 CORS 限制
   - 只在保存长图时临时使用，用完即丢弃

2. **前端优化 `saveAsLongImage` 函数**：
   - **步骤 1**：临时移除 `.image-container` 容器（解决 `object-fit` 导致的比例问题）
   - **步骤 2**：将所有图片 URL 替换为代理 URL（解决 CORS 问题）
   - **步骤 3**：等待所有图片加载完成（确保图片完整）
   - **步骤 4**：html2canvas 捕获
   - **步骤 5**：恢复原始状态（URL 和容器）
   - **步骤 6**：下载长图

**技术细节**：
- 后端使用 `httpx.AsyncClient` 实时下载图片
- 设置 `Cache-Control: no-store` 禁止缓存
- 前端使用 `Promise.all` 等待所有图片加载完成
- 设置 5 秒超时，避免无限等待
- 捕获完成后自动恢复原始 DOM 结构

**修改文件**：
- `backend/app/routers/report_router_v2.py`：添加 `/proxy-image` 接口
- `report-front/components/editor/preview/index.tsx`：优化 `saveAsLongImage` 函数

**效果**：
- ✅ 解决第一张图的比例问题
- ✅ 解决第二张图的 CORS 问题
- ✅ 所有图片都能正常显示在长图中
- ✅ 不引入缓存，临时使用，用完即丢弃

---

#### **产品名称更新：报告助手 → 聚智快览**

**功能背景**：
- 产品正式命名为"聚智快览"
- 需要统一更新所有前端显示文案

**实现内容**：

1. **顶部切换按钮更新**
   - `ui-front/components/editor/header/index.tsx`："报告助手" → "聚智快览"
   - `ppt-front/components/editor/header/index.tsx`："报告助手" → "聚智快览"
   - `report-front/components/editor/header/index.tsx`："报告助手" → "聚智快览"

2. **任务卡片文案更新**
   - `report-front/components/task-card/index.tsx`：
     - "报告生成中..." → "聚智快览生成中..."
   - `report-front/components/task-card/types.ts`：
     - 任务标题："生成报告" → "生成快览"
     - 进度消息："正在生成报告..." → "正在生成快览..."
     - 完成消息："报告生成完成" → "快览生成完成"

3. **Dashboard 统计显示更新**
   - `ui-front/components/editor/header/dashboard-info.tsx`："报告助手" → "聚智快览"

**技术细节**：
- 统一产品命名，提升品牌识别度
- 保持代码逻辑不变，仅修改显示文案
- 涉及 6 个文件的文案更新

**修改文件**：
- `ui-front/components/editor/header/index.tsx`
- `ppt-front/components/editor/header/index.tsx`
- `report-front/components/editor/header/index.tsx`
- `report-front/components/task-card/index.tsx`
- `report-front/components/task-card/types.ts`
- `ui-front/components/editor/header/dashboard-info.tsx`

---

#### **Report 助手 - 一键保存为长图**

**功能背景**：
- 用户希望将生成的报告保存为长图（JPG 格式）
- 需要根据电脑端和手机端自动保存对应的样式
- 文件名使用用户的查询内容命名

**实现内容**：

1. **前端修改**
   - 在 `ask-ai/index.tsx` 中添加 `currentQuery` state 保存当前的查询内容
   - 在 `generateReportV2` 函数中更新 `currentQuery`，并通过 `onQueryChange` 回调通知父组件
   - 在 `editor/index.tsx` 中添加 `currentQuery` state，并传递给 `Preview` 组件
   - 在 `preview/index.tsx` 中添加 `query` prop 接收查询内容
   - 添加 `saveAsLongImage()` 函数，使用 `html2canvas` 捕获 iframe 内容
   - 在右下角添加"保存长图"按钮，放在"深色"按钮旁边

2. **技术实现**
   - 使用 `html2canvas` 库捕获 iframe 内部的完整内容（包括滚动内容）
   - 自动根据 iframe 的实际宽度捕获对应样式：
     - 电脑端：约 1000px 宽（宽屏样式）
     - 手机端：约 448px 宽（窄屏样式）
   - 设置参数：
     - `scrollY: 0` - 从顶部开始
     - `windowHeight: body.scrollHeight` - 捕获完整高度（长图）
     - `windowWidth: body.scrollWidth` - 使用实际渲染宽度
     - `useCORS: true` - 允许跨域图片
     - `scale: 2` - 2倍分辨率，提高清晰度
     - `backgroundColor` - 根据当前主题设置背景色
   - 转换为 JPG 格式（质量 95%）
   - 文件名：`{query}.jpg`（清理特殊字符）

3. **用户体验**
   - 点击"保存长图"按钮，显示 loading 提示
   - 生成完成后自动下载，显示成功提示
   - 自动适配电脑端和手机端的样式，无需手动选择
   - 高清晰度（2倍分辨率）

**修改文件**：
- 修改: `report-front/components/editor/ask-ai/index.tsx`
- 修改: `report-front/components/editor/index.tsx`
- 修改: `report-front/components/editor/preview/index.tsx`

---

#### **Report 助手 - 图片搜索失败自动移除占位符**

**功能背景**：
- 当图片搜索失败时（所有降级级别都失败），占位符 `IMAGE_PLACEHOLDER_X` 保持不变
- 前端尝试加载占位符时报 404 错误，影响用户体验
- 需要在搜索失败时自动移除占位符及其描述

**实现内容**：

1. **后端修改**
   - 修改 `_search_single_image_task()` 函数，搜索失败时返回失败标记 `{"placeholder_id": X, "failed": True}`
   - 添加 `IMAGE_FAILED` SSE 事件类型
   - 在流式生成过程中，检测到失败时发送 `image_failed` 事件给前端
   - 日志记录：`[REPORT-V3][SID:xxx] 图片搜索失败通知: id=X`

2. **前端修改**
   - 在 `ask-ai/index.tsx` 中添加 `image_failed` 事件处理逻辑
   - 调用 `reportIframeHandle.removeImagePlaceholder(placeholderId)` 移除占位符
   - 同时从 `receivedContent` 中移除占位符及其描述（用于最终导出）
   - 在 `preview/index.tsx` 中添加 `removeImagePlaceholder()` 函数
   - 移除 `<img>` 标签（包含 `data-placeholder-id` 或 `src="IMAGE_PLACEHOLDER_X"`）
   - 移除紧邻的 `<p class="img-caption">` 标签

3. **用户体验改进**
   - 搜索失败时，前端实时移除占位符，避免 404 错误
   - 不会出现闪烁（先显示 loading 图，再移除）
   - 逻辑清晰，后端通知前端，前端处理

**修改文件**：
- 修改: `backend/app/routers/report_router_v2.py`
- 修改: `backend/app/routers/report/models.py`
- 修改: `report-front/components/editor/ask-ai/index.tsx`
- 修改: `report-front/components/editor/preview/index.tsx`

---

#### **Report 助手 - 黑名单热更新 + 自动检测防盗链（Phase 1 & 2）**

**功能背景**：
- 当前黑名单是硬编码在代码中的，每次修改需要重启后端
- 防盗链问题是被动发现的（用户反馈后才添加）
- 需要一个自动检测防盗链并动态更新黑名单的机制

**Phase 1 实现内容**：

1. **黑名单管理器（BlacklistManager）**
   - 从 MongoDB 加载黑名单到内存（O(1) 查询）
   - 支持添加/删除黑名单
   - 支持热更新（不重启后端）
   - 定期刷新（每 5 分钟）

2. **防盗链检测器（AntiHotlinkDetector）**
   - 检测单个 URL 是否有防盗链
   - 支持 3 种检测方法：
     - Referer 对比法 + 403 错误（置信度 0.9）
     - 302 重定向到防盗链提示图（置信度 0.8）
     - 响应头包含防盗链标识（置信度 0.7）
   - 记录检测日志到 MongoDB

3. **黑名单管理 API**
   - `GET /api/blacklist` - 获取黑名单列表
   - `POST /api/blacklist` - 添加黑名单
   - `DELETE /api/blacklist/{domain}` - 删除黑名单
   - `POST /api/blacklist/refresh` - 手动刷新黑名单
   - `POST /api/report-image` - 用户手动上报图片

4. **数据迁移**
   - 将现有 25 个黑名单域名迁移到 MongoDB
   - 创建索引（domain, status, type）

**修改文件**：
- 新增: `backend/app/services/blacklist_manager.py`
- 新增: `backend/app/services/anti_hotlink_detector.py`
- 新增: `backend/app/routers/blacklist_router.py`
- 新增: `backend/scripts/migrate_blacklist.py`
- 修改: `backend/app/main.py` - 初始化黑名单管理器
- 修改: `backend/app/routers/report_router_v2.py` - 使用 BlacklistManager

**数据库集合**：
- `image_blacklist` - 黑名单集合
- `detection_logs` - 检测日志集合

**效果**：
- ✅ 黑名单支持热更新（不重启后端）
- ✅ 提供 API 接口管理黑名单
- ✅ 为后续自动检测打下基础

**Phase 2 实现内容**：

5. **自动检测防盗链**
   - 在图片选中后异步检测防盗链
   - 置信度 = 1.0 自动加入黑名单，置信度 = 0.0 不加入
   - 不阻塞主流程（用户无感知）
   - 下次搜索时自动过滤

6. **异步检测任务**
   - 使用 `asyncio.create_task()` 启动异步任务
   - 检测完成后自动加入黑名单
   - 记录检测日志到 MongoDB

7. **四种检测方法**
   - `referer_403`：不带 Referer 返回 200，带 Referer 返回 403（置信度 1.0）
   - `double_403`：不带 Referer 和带 Referer 都返回 403（置信度 1.0）- **新增**
   - `redirect_302`：302 重定向到防盗链提示图（置信度 1.0）
   - `header_check`：响应头包含防盗链标识（置信度 1.0）

8. **黑名单自动初始化**（2025-12-16）
   - 在 `BlacklistManager` 中添加默认黑名单数据（25 个域名）
   - 后端启动时自动检查数据库是否为空
   - 如果为空，自动导入默认黑名单
   - 确保新用户拉取代码后开箱即用
   - 数据持久化到 MongoDB，重启不丢失

**修改文件**：
- 修改: `backend/app/services/anti_hotlink_detector.py` - 添加 `detect_and_blacklist()` 方法和 `double_403` 检测
- 修改: `backend/app/services/blacklist_manager.py` - 添加默认黑名单和自动初始化逻辑
- 修改: `backend/app/routers/report_router_v2.py` - 在图片选中后启动异步检测

**效果**：
- ✅ 自动检测防盗链（置信度 = 1.0）
- ✅ 自动加入黑名单（status=active）
- ✅ 不阻塞主流程（异步执行）
- ✅ 下次搜索时自动过滤
- ✅ 支持严格防盗链检测（双403）
- ✅ 黑名单数据持久化（MongoDB）
- ✅ 新用户开箱即用（自动初始化）

**Phase 3 实现内容**：

7. **前端"拉黑"按钮**
   - 在每张图片旁边添加"拉黑"按钮（hover 显示）
   - 用户点击后自动上报到后端
   - 后端自动检测并加入黑名单
   - 立即刷新黑名单缓存

8. **iframe 内部实现（文件上传路径）**
   - 在 `initializeReportIframe` 中注入样式和脚本
   - 修改 `replaceImagePlaceholder`，将图片包裹在容器中
   - 添加"拉黑"按钮，默认隐藏，hover 显示
   - 按钮点击后通过 `postMessage` 发送消息到父窗口

9. **assembleFullHtml 实现（用户 query 搜索路径）**
   - 在 `assembleFullHtml` 的 `imageScript` 中添加"拉黑"按钮逻辑
   - 为所有图片添加"拉黑"按钮（无论是否需要放大功能）
   - 在 `image-container` 中添加按钮（有放大功能的图片）
   - 在 `image-wrapper-blacklist` 中添加按钮（无放大功能的图片）
   - 按钮点击后通过 `postMessage` 发送消息到父窗口

10. **父窗口监听**
   - 在 `ask-ai/index.tsx` 中添加 `postMessage` 监听器
   - 接收 iframe 发送的"拉黑"消息
   - 调用后端 `/api/report-image` API
   - 显示成功/失败提示

**修改文件**：
- 修改: `report-front/components/editor/preview/index.tsx` - 注入样式和脚本，修改 `replaceImagePlaceholder`（文件上传路径）
- 修改: `report-front/components/editor/ask-ai/index.tsx` - 修改 `assembleFullHtml`，添加 `postMessage` 监听器（用户 query 搜索路径）

**效果**：
- ✅ 每张图片旁边有"拉黑"按钮（hover 显示）
- ✅ 用户点击后自动上报
- ✅ 后端自动检测并加入黑名单
- ✅ 立即生效，下次搜索时过滤
- ✅ 支持两种路径：文件上传路径 + 用户 query 搜索路径
- ✅ "拉黑"按钮位于右下角，不遮挡右上角的放大图标
- ✅ 按钮文字："慎点！仅用于添加防盗链黑名单"（点击后变为"已添加到黑名单"）
- ✅ 修复小图片不居中的问题（`.image-wrapper-blacklist` 改为 `display: block`）
- ✅ 优化判断逻辑：基于原始尺寸判断是否需要缩放（宽度 > 720px 或 高度 > 400px）
- ✅ 小图片（不需要缩放）：只显示"拉黑"按钮，不显示放大图标
- ✅ 大图片（需要缩放）：显示"拉黑"按钮 + 放大图标，可点击展开查看原图

---

## [Unreleased] - 2025-12-15

### 🚀 **重大优化**

#### **Report 助手 - 新增 CSDN 图床防盗链过滤**

**问题背景**：
- 用户上传 DeepSeek-R1 PDF 文件生成报告
- 报告中两张图片无法显示（浏览器控制台显示 403 Forbidden）
- 图片来源：CSDN 图床（`i-blog.csdnimg.cn`）

**问题分析**：

**图片 1**：
- URL: `https://i-blog.csdnimg.cn/direct/9086574fc35e40859e106f16950564ac.png#pic_center`
- 后端验证: HTTP 200 OK ✅（后端请求不带 Referer）
- 前端加载: HTTP 403 Forbidden ❌（浏览器请求带 Referer: http://localhost:3012/）
- 原因: CSDN 图床检测到 Referer 不是 CSDN 域名，拒绝访问

**图片 2**：
- URL: `https://i-blog.csdnimg.cn/img_convert/19d1f0381b80ee7e886bdd46e157b442.png`
- 后端验证: HTTP 200 OK ✅
- 前端加载: HTTP 403 Forbidden ❌
- 原因: 同上

**防盗链验证**：
```bash
# 不带 Referer 或带 CSDN Referer → 200 OK
curl -I "https://i-blog.csdnimg.cn/img_convert/19d1f0381b80ee7e886bdd46e157b442.png"
curl -I -H "Referer: https://blog.csdn.net/" "https://i-blog.csdnimg.cn/img_convert/19d1f0381b80ee7e886bdd46e157b442.png"

# 带非 CSDN Referer → 403 Forbidden
curl -I -H "Referer: http://localhost:3012/" "https://i-blog.csdnimg.cn/img_convert/19d1f0381b80ee7e886bdd46e157b442.png"
```

**解决方案**：
- 将 `csdnimg.cn` 加入域名黑名单
- 后端在图片搜索时自动过滤 CSDN 图床
- 避免选中无法在前端显示的图片

**修改内容**：
- 文件: `backend/app/routers/report_router_v2.py`
- 位置: `IMAGE_DOMAIN_BLACKLIST` 列表
- 新增: `"csdnimg.cn"  # CSDN 图床，有防盗链（403 Forbidden，只允许从 CSDN 域名访问）`

**效果对比**：
| 维度 | 优化前 | 优化后 |
|------|--------|--------|
| 黑名单域名数 | 24 个 | 25 个 (+1) |
| CSDN 图床过滤 | ❌ | ✅ |
| 前端 403 错误 | ✅ 存在 | ❌ 已解决 |

---

#### **Report 助手 - 过滤低质量图片（广告图、二维码、文档封面）**

**问题背景**：
- 用户反馈生成的报告中出现广告图（建筑标准文档封面）
- 出现二维码图片（招聘信息中的二维码）
- 这些图片虽然 hostPage 匹配度高，但不是真实的内容图片

**案例分析**：

**案例 1：建筑标准文档封面**
- 域名: `jianbiaoku.com`（建标库）
- 图片: 255x280，82KB
- hostPage: "建筑物移动通信基础设施工程技术标准 [附条文说明] GB51"
- 评分: +25 分（因为包含"通信基础设施"关键词）
- 问题: 是文档封面，不是真实建筑照片

**案例 2：招聘信息二维码**
- 域名: `xsjyc.chd.edu.cn`（长安大学就业网）
- 图片: 407x335，122KB
- hostPage: "中移动信息技术有限公司"
- 评分: +30 分（因为包含"信息技术"关键词）
- 问题: 是招聘信息中的二维码，不是数据中心照片

**解决方案**：

**1. 扩展域名黑名单（+2 个域名）**

```python
# 低质量内容网站（文档封面、招聘二维码等）
"jianbiaoku.com",  # 建标库，图片多为建筑标准文档封面
"chd.edu.cn",      # 长安大学，图片多为招聘信息中的二维码
```

**2. 扩展 hostPage 关键词黑名单（+12 个关键词）**

```python
# 招标投标相关（文档封面、标书等）
"招标", "投标", "中标", "标书", "招标公告",
"标准", "规范", "GB", "国标", "行业标准",

# 招聘就业相关（二维码、招聘海报等）
"招聘", "就业", "应聘", "求职", "校园招聘",
"二维码", "扫码", "扫一扫", "关注公众号",
```

**3. 优化图片大小评分（降低小图片分数）**

```python
# 原评分规则
- 30-50KB（可接受）：+1分

# 新评分规则
- 30-50KB（可接受）：+1分
- 10-30KB（太小）：-3分  # 新增：可能是图标/二维码/文档封面
```

**效果对比**：

| 维度 | 优化前 | 优化后 |
|------|--------|--------|
| 黑名单域名数 | 22 个 | 24 个 (+2) |
| hostPage 黑名单关键词 | 20 个 | 32 个 (+12) |
| 小图片评分 | +1 分 | -3 分 |
| 过滤文档封面 | ❌ | ✅ |
| 过滤二维码 | ❌ | ✅ |

---

#### **Report 助手 - 持续优化防盗链过滤（+1 域名）**

**新增黑名单域名**：
- `dtstatic.com`（凤凰网 CDN）- 有防盗链（403 Forbidden，x-error-info: RefererWhite）

**测试结果**：
```bash
# 无 Referer：HTTP 200 OK
curl -I "https://a-ssl.dtstatic.com/..."
# HTTP/2 200

# 有 localhost Referer：HTTP 403 Forbidden
curl -I -H "Referer: http://localhost:3012/" "https://a-ssl.dtstatic.com/..."
# HTTP/2 403
# x-error-info: RefererWhite
```

**黑名单总数**：21 → 22 个域名

---

#### **Report 助手 - 图片来源系统性测试与黑白名单优化**

**测试规模**：
- 测试关键词：100 个（覆盖科技、商业、文化、自然、人物、社会、历史 7 大类）
- 测试图片：929 张
- 测试域名：49 个
- 可访问性检测：83 张（每 10 张检测一次）

**关键发现**：
1. **博查 API 严重偏好素材网站**
   - Top 5 域名占总图片数的 73%
   - 前 4 名都是素材网站（699pic.com、wotucdn.com、cfp.cn、tukuppt.com）
   - 平均质量分都是负数（-0.72 到 -1.80）

2. **防盗链问题**
   - 检测到 1 个防盗链域名：qiantucdn.com（千图网）
   - cfp.cn（视觉中国）未检测到防盗链（可能是特殊 URL）

3. **低质量域名**
   - 14 个域名质量分 < -1.0
   - 4 个域名质量分 < -1.5（sucai999.com、ibaotu.com、tusij.com、616pic.com）

4. **高质量域名**
   - 6 个域名质量分 = 0.00（中性）
   - 主要是新闻网站：126.net（网易）、toutiaoimg.com（今日头条）、sohucs.com（搜狐）

**优化措施**：

**1. 扩展黑名单（新增 7 个域名）**

```python
IMAGE_DOMAIN_BLACKLIST = [
    # ... 原有域名 ...

    # 新增：防盗链域名
    "qiantucdn.com",  # 千图网，有防盗链
    "nximg.cn",       # 宁夏图片网，有防盗链（302 重定向到防盗链提示图）
    "dtstatic.com",   # 凤凰网 CDN，有防盗链（403 Forbidden）

    # 新增：低质量素材网站（基于系统测试结果）
    "sucai999.com",   # 质量分 -2.25
    "ibaotu.com",     # 质量分 -1.69（包图网）
    "tusij.com",      # 质量分 -1.57（图司机）
    "616pic.com",     # 质量分 -1.50（图精灵）
]
```

**2. 新增白名单机制（优先选择高质量来源）**

```python
IMAGE_DOMAIN_WHITELIST = [
    "126.net",         # 网易，68 张图片，质量分 0.00
    "toutiaoimg.com",  # 今日头条，5 张图片，质量分 0.00
    "sohucs.com",      # 搜狐，3 张图片，质量分 0.00
]
```

**3. 评分逻辑优化**

```python
# 白名单域名加分（新增）
for whitelist_domain in IMAGE_DOMAIN_WHITELIST:
    if whitelist_domain in url_lower:
        score += 10  # 白名单域名优先选择
        break
```

**效果对比**：

| 维度 | 优化前 | 优化后 |
|------|--------|--------|
| 黑名单域名数 | 15 个 | 24 个 (+9) |
| 白名单域名数 | 0 个 | 3 个 (+3) |
| 素材网站过滤 | 部分过滤 | 全面过滤 |
| 新闻网站优先 | 无优先 | +10 分优先 |
| 防盗链过滤 | 11 个 | 14 个 (+3) |
| hostPage 黑名单关键词 | 20 个 | 32 个 (+12) |

**测试数据**：
- 详细报告：`backend/scripts/results/analysis_report.md`
- 域名统计：`backend/scripts/results/domain_stats.json`
- 原始数据：`backend/scripts/results/raw_data.json`

---

#### **Report 助手 - 图片质量三重过滤机制（关键修复）**

**问题背景**：
- 用户反馈生成的报告中出现广告图片（如搜狐号的广告）
- 视觉中国等素材网站的图片因防盗链无法显示
- hostPage 关键词匹配不生效，导致评分不准确

**解决方案**：实施三重过滤机制

---

**方案1：扩展域名黑名单**

新增 15 个黑名单域名，过滤防盗链和广告内容：

```python
IMAGE_DOMAIN_BLACKLIST = [
    # 防盗链域名（新增）
    "vcg.cn", "vcg.com", "cfp.cn",      # 视觉中国，严格防盗链
    "quanjing.com", "tuchong.com",       # 全景网、图虫
    "redocn.com", "51yuansu.com",        # 红动中国、觅元素
    "588ku.com", "90sheji.com",          # 千库网、90设计
    "ooopic.com", "nipic.com",           # 我图网、昵图网

    # 广告内容多的域名（新增）
    "itc.cn",                            # 搜狐号（q1.itc.cn, q7.itc.cn 等）

    # 原有域名
    "cri.cn", "huaban.com", "zcool.cn",
]
```

**效果**：
- ✅ 过滤视觉中国等 10+ 个素材网站（防盗链问题）
- ✅ 过滤搜狐号域名（广告内容多）
- ✅ 在 URL 验证阶段直接拦截，无需网络请求

---

**方案2：添加 hostPage 关键词黑名单**

新增 `HOSTPAGE_BLACKLIST_KEYWORDS` 列表，过滤素材网站、广告、版权保护页面：

```python
HOSTPAGE_BLACKLIST_KEYWORDS = [
    # 素材网站关键词
    "素材", "模板", "图库", "下载", "免费下载", "高清下载",
    "正版图片下载", "图片下载", "原创图片下载",

    # 广告相关
    "广告", "推广", "赞助", "营销", "宣传",

    # 版权保护
    "VCG.COM", "视觉中国", "全景网", "图虫", "昵图网",
    "红动中国", "我图网", "千库网", "90设计", "觅元素",
    "摄图网", "包图网", "花瓣网", "站酷",

    # 其他不良标识
    "水印", "版权所有", "未经授权", "禁止转载",
]
```

**实现**：
- 新增 `_is_hostpage_blacklisted()` 函数
- 在 `_search_single_word()` 中应用过滤
- 日志记录：`[IMAGE-FILTER] hostPage 包含黑名单关键词 'XXX'`

**效果**：
- ✅ 过滤素材网站（如 "ai人工智能高科技图片-ai人工智能高科技素材"）
- ✅ 过滤广告页面（如包含 "广告"、"推广" 等关键词）
- ✅ 过滤版权保护页面（如 "正版高清图片下载-视觉中国VCG.COM"）

---

**方案3：修复 hostPage 关键词匹配逻辑**

**问题分析**：
- LLM 生成的关键词是长词（如 "人工智能发展历程"）
- hostPage 标题中可能只包含部分词（如 "人工智能" 或 "发展"）
- 原逻辑只做完整匹配，导致长词无法匹配

**修复方案**：
```python
# 修复前：只做完整匹配
if word_lower in hostpage_lower:
    score += 20
    matched_words.append(word)

# 修复后：完整匹配 + 分词匹配
if word_lower in hostpage_lower:
    match_score += 20  # 完整匹配
    matched_words.append(word)
elif len(word_lower) > 4:
    # 对长词进行分词（每2-3个字）
    sub_words = [word_lower[i:i+2] for i in range(0, len(word_lower), 2)]
    matched_sub = [sw for sw in sub_words if sw in hostpage_lower]

    # 如果至少一半的子词匹配，给予部分分数
    if len(matched_sub) >= len(sub_words) // 2:
        match_score += 10  # 部分匹配，给一半分数
        matched_words.append(f"{word}(部分)")
```

**示例**：
- 关键词：`人工智能发展历程`（8字）
- hostPage：`人工智能百年演进:从梦想成真到应用创新`
- 分词：`["人工", "智能", "发展", "历程"]`
- 匹配：`["人工", "智能"]` 匹配成功（2/4 >= 50%）
- 评分：+10分（部分匹配）

**效果**：
- ✅ 长词也能参与评分（之前完全不匹配）
- ✅ 评分更准确（完整匹配 +20分，部分匹配 +10分）
- ✅ 日志更详细（显示匹配词和分数）

---

**综合效果对比**：

| 维度 | 修复前 | 修复后 |
|------|--------|--------|
| **广告图片** | ❌ 搜狐号广告图被选中 | ✅ 域名黑名单过滤 |
| **防盗链图片** | ❌ 视觉中国图片无法显示 | ✅ 域名黑名单过滤 |
| **素材网站** | ❌ 包含 "素材"、"下载" 的图片被选中 | ✅ hostPage 关键词过滤 |
| **关键词匹配** | ❌ 长词无法匹配（评分全是 +5） | ✅ 分词匹配（+10 或 +20分） |
| **图片质量** | ❌ 低质量图片被选中 | ✅ 三重过滤，质量提升 |

---

#### **Report 助手 - 优化图片描述策略（最终方案）**

**问题分析**：
- 博查 AI Search API 返回的图片数据中，`image_name`、`image_description`、`image_alt` 字段**全部为空**
- `hostpage_name` 有内容，但包含 SEO 关键词、下载信息、网站名称等，不适合直接作为图片描述
  - 示例：`原创AI大数据中心未来科技图片下载 - 觅知网`
  - 示例：`【AI数字艺术】深色背景下未来科技感的数据中心正版高清图片下载-视觉中国VCG.COM`
- 用 hostpage_name 替换描述后，描述变得啰嗦、不自然

**最终方案**：
- ✅ **描述**：保留 LLM 原始描述（简洁、自然、符合 prompt 要求）
- ✅ **评分**：使用 hostpage_name 进行关键词匹配（+20分/词）
- ✅ **筛选**：基于 hostpage_name 评分，选出最相关的图片

**修改内容**（`report_router_v2.py` - V3 流程）：

```python
# 修改前：用 hostpage_name 替换描述
optimized_alt = alt_text
if hostpage_name:
    optimized_alt = hostpage_name[:30]  # 截取前30字符
    logger.info(f"图片{placeholder_id}描述优化: '{alt_text}' → '{optimized_alt}'")

return {
    "alt": optimized_alt  # 使用优化后的描述
}

# 修改后：保留 LLM 原始描述
logger.info(f"图片{placeholder_id}选中: LLM描述='{alt_text}', hostPage='{hostpage_name[:30]}...' (用于评分)")

return {
    "alt": alt_text  # 直接使用 LLM 原始描述
}
```

**效果对比**：

| 维度 | 修改前 | 修改后 |
|------|--------|--------|
| **描述来源** | hostpage_name（截取前30字符） | LLM 原始描述 |
| **描述示例** | `原创AI大数据中心未来科技图片下载 - 觅知网` | `人工智能数据中心` |
| **描述质量** | ❌ 啰嗦、包含下载信息 | ✅ 简洁、自然 |
| **图片选择** | ✅ 基于 hostpage_name 评分 | ✅ 基于 hostpage_name 评分 |
| **一致性** | ❌ 可能不一致 | ✅ 与 LLM 主题一致 |

---

#### **Report 助手 - 修复 hostPage 信息丢失问题（关键修复）**

**问题**：
- `bocha_image_search.py` 成功提取了 hostPage 信息（6/10 张图片匹配成功）
- 但 `_search_single_word()` 在构建候选列表时，**丢弃了 `hostpage_name` 和 `hostpage_summary` 字段**
- 导致评分时无法使用 hostPage 信息，全部降级到 image_title 评分
- 最终导致描述无法优化

**修复内容**（`report_router_v2.py` - `_search_single_word()`）：

```python
# 修复前：只保留 url, image_title, source_word
candidates.append({
    "url": url,
    "image_title": image_title,
    "source_word": word
})

# 修复后：同时保留 hostpage_name 和 hostpage_summary
candidates.append({
    "url": url,
    "image_title": image_title,
    "source_word": word,
    "hostpage_name": item.get("hostpage_name", ""),      # 新增
    "hostpage_summary": item.get("hostpage_summary", ""), # 新增
})
```

**效果**：
- ✅ hostPage 信息不再丢失
- ✅ 评分时可以使用 hostPage 相关性（+20分/词）
- ✅ 描述可以用 hostPage name 优化
- ✅ 避免降级到 image_title 评分

---

#### **Report 助手 - 修复图片描述未更新问题**

**问题**：
- 后端已实现描述优化逻辑（用 hostPage name 优化 alt）
- 但前端 `receivedContent` 更新不完整，只替换了 `src`，没有替换 `alt` 和 `img-caption`
- 导致最终导出的 HTML 仍然是 LLM 原始描述

**优化内容**（`ask-ai/index.tsx`）：

1. **完善 receivedContent 更新逻辑**：
   - 替换 `<img src="...">`（已有）
   - 新增：替换 `<img alt="...">`
   - 新增：替换 `<p class="img-caption">...</p>`

2. **使用正则表达式精确匹配**：
   ```typescript
   // 替换 alt 属性
   const imgTagPattern = new RegExp(
     `(<img[^>]*src=["']${realUrl}["'][^>]*alt=["'])([^"']*)["']`,
     'gi'
   );
   receivedContent = receivedContent.replace(imgTagPattern, `$1${alt}"`);

   // 替换 img-caption
   const captionPattern = new RegExp(
     `(<img[^>]*src=["']${realUrl}["'][^>]*>\\s*<p class=["']img-caption["']>)[^<]*(</p>)`,
     'gi'
   );
   receivedContent = receivedContent.replace(captionPattern, `$1${alt}$2`);
   ```

**效果**：
- ✅ iframe 中的描述实时更新（已有）
- ✅ 最终导出的 HTML 描述也更新（新增）
- ✅ `alt` 和 `img-caption` 保持一致

---

#### **Report 助手 - 修复重复计分问题**

**问题**：
- 切换到 AI Search 后，`image_title` 和 `hostpage_name` 是同一个值
- 同一个关键词被计算 3 次：
  - Query 相关性（基于 `image_title`）：+15分/词
  - 内容匹配（基于 `image_title`）：+10分/词
  - hostPage 相关性（基于 `hostpage_name`）：+20分/词
  - **总计：+45分/词**（严重虚高）
- 导致评分不准确，可能选错图片

**优化内容**：

1. **移除重复评分维度**（`_score_image()`）：
   - ❌ 移除：Query 相关性（基于 `image_title`）
   - ❌ 移除：内容匹配（基于 `image_title`）
   - ✅ 保留：hostPage 相关性（基于 `hostpage_name`）：+20分/词
   - ✅ 新增：降级逻辑（如果 `hostpage_name` 为空，降级到 `image_title` 评分）

2. **扩展权威域名列表**：
   - 新增中国专业图库：vcg.com（视觉中国）、veer.com、quanjing.com（全景网）
   - 这些是 AI Search 常返回的高质量图库

**优化后的评分规则**：
```
1. hostPage 相关性：+20分/词（主要）
2. 图片大小：-5 ~ +5分
3. 时间新鲜度：+5/+2分
4. 权威域名：+2分
5. 负面词：-5分
```

**效果**：
- ✅ 避免重复计分，评分更准确
- ✅ 每个关键词只计算一次（+20分/词）
- ✅ 逻辑更清晰，易于维护
- ✅ 支持降级兜底（如果 hostpage_name 为空）

**示例**：
```
优化前（重复计分）：
  关键词"黑人"匹配 3 次 → +45分（虚高）

优化后（单次计分）：
  关键词"黑人"匹配 1 次 → +20分（准确）
```

---

#### **Report 助手 - AI Search + 图片内容验证与描述优化**

**问题**：
- 当前流程：LLM 生成图片描述 → 搜图 → 只返回 URL，无法验证图片内容是否匹配
- Web Search API 只返回图片 URL，无法二次校验图片内容
- 图片描述可能不准确（如"黑人灵歌演唱"太抽象）
- 无法优化显示标题，用户看到的描述可能不准确

**优化内容**：

1. **切换到 AI Search API**（`bocha_image_search.py`）：
   - 从 `https://api.bocha.cn/v1/web-search` 切换到 `https://api.bocha.cn/v1/ai-search`
   - 解析 `messages` 结构，提取图片和网页信息
   - 通过 `hostPageUrl` 关联图片和网页，获取 `hostpage_name` 和 `hostpage_summary`
   - 自动过滤音频/音乐相关内容

2. **新增 hostPage 内容相关性评分**（`_score_image()`）：
   - 新增参数：`hostpage_name`, `hostpage_summary`, `all_words`
   - 新增评分维度：hostPage 内容相关性（+20分/词）
   - 如果 hostPage 标题包含 LLM 生成的关键词，说明图片内容高度相关

3. **返回 hostPage 信息**（`_search_with_multiple_words()`）：
   - 修改返回值，包含 `hostpage_name` 和 `hostpage_summary` 字段
   - 在日志中显示 hostPage 标题，便于调试

4. **优化图片描述**（`_search_single_image_task()`）：
   - 搜图后，用 hostPage `name` 优化 `alt` 描述
   - 优先使用 hostPage name（更准确），降级到 LLM 描述
   - 返回优化后的描述给前端

5. **前端同步更新**（`preview/index.tsx`）：
   - 同时更新 `<img alt="">` 和 `<p class="img-caption">` 的内容
   - 保持两者一致性（符合 Prompt 要求）

**效果**：
- ✅ 图片搜索成功率更高（不受域名白名单限制）
- ✅ 自动过滤音频内容（AI Search 自动过滤）
- ✅ 图片内容验证（通过 hostPage 标题匹配 LLM 关键词）
- ✅ 描述更准确（用 hostPage name 优化显示）
- ✅ 用户体验更好（看到的描述与图片内容一致）

**示例**：
```
优化前：
  LLM 描述: "黑人灵歌演唱"
  搜到图片: pixabay.com/music/... (音频页面)
  显示标题: "黑人灵歌演唱"
  结果: ❌ 图片不匹配

优化后：
  LLM 描述: "黑人灵歌演唱"
  搜到图片: vcg.com/creative/...
  hostPage: "年轻的黑人男性音乐歌手在录音棚激情歌唱"
  显示标题: "年轻的黑人男性音乐歌手在录音棚激情歌唱"
  结果: ✅ 图片匹配，描述准确
```

**评分示例**：
```
旧评分：
  Query 相关性: +15分 (匹配"黑人")
  内容匹配: +10分 (匹配"音乐")
  总分: +25分

新评分：
  Query 相关性: +15分 (匹配"黑人")
  内容匹配: +10分 (匹配"音乐")
  hostPage 相关性: +60分 (匹配"黑人"+"音乐"+"歌唱")
  总分: +85分 ← 更高的准确性
```

---

#### **Report 助手 - 过滤音频相关 URL**

**问题**：
- BoCha API 搜索"黑人音乐"等关键词时，返回的主要是 Pixabay 的音乐页面，而不是图片页面
- 这些音乐页面的"图片"实际上是：
  - 网站前端资源（`pixabay.com/static/frontend/...png`）→ HTTP 403 错误
  - 音频文件封面（`cdn.pixabay.com/audio/...jpg`）→ 小图标
- 导致图片搜索失败，即使降级机制也无法找到有效图片

**优化内容**：
- 在 `_check_image_url_valid()` 函数中添加音频 URL 过滤
- 过滤关键词：`/music/`, `/audio/`, `/sound-effects/`, `/sound-effect/`, `/sounds/`
- 在 HTTP 请求前就过滤掉音频相关 URL，避免无效请求

**效果**：
- ✅ 避免搜索到音频页面的封面图
- ✅ 减少 HTTP 403 错误
- ✅ 提高图片搜索成功率
- ✅ 配合降级机制，确保找到真实的照片

**示例**：
```
❌ 过滤前：https://pixabay.com/music/rock-black-lightning-199028/
❌ 过滤前：https://cdn.pixabay.com/audio/2024/03/29/18-02-42-236_200x200.png
✅ 过滤后：只保留真实图片 URL
```

---

#### **Report 助手 - 图片搜索词降级机制**

**问题**：
- 搜索词过于具体/专业时（如"黑人灵歌演唱"），BoCha API 返回的图片质量差或无结果
- 导致图片搜索失败，影响报告质量

**优化内容**：
- 新增 `_degrade_search_word()` 函数：生成搜索词的降级版本
- 修改 `_search_with_multiple_words()` 函数：添加降级循环逻辑
- 降级策略：
  - **Level 1**：原词（如"黑人灵歌演唱"）
  - **Level 2**：去掉最后一个字（如"黑人灵歌"）
  - **Level 3**：只保留前半部分（如"黑人"）
  - **Level 4**：使用用户查询主体（如"黑人音乐"）

**效果**：
- ✅ 提高图片搜索成功率
- ✅ 自动从具体到通用逐级尝试
- ✅ 最终退回到用户查询主体，确保有图可用
- ✅ 详细的降级日志，便于调试

**示例**：
```
原始搜索词: "黑人灵歌演唱"
Level 1: "黑人灵歌演唱" → 失败（无有效图片）
Level 2: "黑人灵歌" → 失败（无有效图片）
Level 3: "黑人" → 成功！找到图片
```

---

#### **Report 助手 - 图片搜索超时优化**

**问题**：
- 图片搜索超时时间为5秒，部分搜索请求响应较慢导致超时
- 第一张图片经常搜索失败（超时）

**优化内容**：
- 将图片搜索超时时间从 **5秒** 增加到 **10秒**
- 涉及函数：
  - `_search_single_word()` - 单词搜索超时
  - `_search_and_score_images()` - 综合搜索超时
  - `_process_image_placeholders()` - 占位符处理超时

**效果**：
- ✅ 减少图片搜索超时失败
- ✅ 提高图片搜索成功率
- ✅ 对用户体验影响小（并行搜索）

---

#### **Report 助手 - 图片大小智能打分**

**核心优化**：
- **去掉500KB硬性限制**：大图不再被过滤，改为打分机制
- **新增图片大小评分**：50-300KB最佳(+5分)，>2MB降分(-5分)
- **优先选择适中大小**：清晰度和加载速度平衡

**打分规则**：
- 50-300KB（最佳）：+5分 - 清晰度好，加载快
- 300-500KB（良好）：+3分 - 清晰度好，加载稍慢
- 30-50KB（可接受）：+1分 - 清晰度一般
- 500KB-1MB（较大）：0分 - 不加分不减分
- 1-2MB（很大）：-3分 - 加载慢
- >2MB（超大）：-5分 - 加载很慢
- <30KB（太小）：仍然过滤（可能是图标/二维码）

**综合评分体系**（从高到低）：
1. Query 相关性：+15分/词（最高优先）
2. 内容匹配：+10分/词（核心）
3. **图片大小：-5 ~ +5分（新增）**
4. 时间新鲜度：+5/+2分
5. 权威域名：+2分
6. 负面词：-5分

**效果**：
- ✅ 解决图片搜索失败问题（之前大图被过滤）
- ✅ 优先选择大小适中的图片
- ✅ 大图可用但排序靠后

---

#### **Report 助手 - 图片实时替换优化**

**问题**：
- 虽然图片搜索在HTML生成过程中并行执行（提前启动）
- 但图片URL的发送是在HTML生成完成后才开始
- 导致用户感觉不到并行效果，图片总是在最后才出现

**优化内容**：

**实时发送图片URL** (`report_router_v2.py`)
- 在HTML流式生成的每个chunk发送后，立即检查是否有图片搜索任务完成
- 如果完成，立即通过SSE发送图片URL给前端
- 前端收到后立即替换占位图
- 使用 `sent_image_ids` 集合避免重复发送

**核心改动**：
```python
# 在HTML流式生成循环中
async for chunk in _generate_html_stream_v3(...):
    yield _format_sse(SSEEventType.CONTENT, {"content": chunk})

    # 实时检查并发送已完成的图片URL
    for task in pending_search_tasks:
        if task.done() and result not in sent_image_ids:
            yield _format_sse(SSEEventType.IMAGE_READY, result)
            sent_image_ids.add(result['placeholder_id'])
```

**效果对比**：

| 项目 | 优化前 | 优化后 | 提升 |
|------|--------|--------|------|
| **图片1出现时间** | 33秒（HTML完成后） | **5秒**（搜索完成后） | ⚡ **提前28秒** |
| **图片2出现时间** | 33秒（HTML完成后） | **29秒**（搜索完成后） | ⚡ **提前4秒** |
| **用户体验** | 感觉不到并行 | **明显感觉到并行** | ✅ 大幅提升 |

**时间线对比**：
```
优化前：
0s ──────────────────────────────────> 33s
│                                      │
├─ 5s: 图片1搜索完成（但不发送）      │
├─ 29s: 图片2搜索完成（但不发送）     │
└─ 33s: HTML完成 → 发送所有图片       │

优化后：
0s ──────────────────────────────────> 33s
│                                      │
├─ 5s: 图片1搜索完成 → 立即发送 ✅    │
├─ 29s: 图片2搜索完成 → 立即发送 ✅   │
└─ 33s: HTML完成                      │
```

**代码清理**：
- 删除死代码 `_search_images_parallel()` 函数（约80行）
  - 旧的批量图片搜索实现，已被新的流式搜索实现替代
- 删除死代码 `_generate_markdown_summary()` 函数（约77行）
  - 旧的Markdown生成实现，V3已改为直接生成HTML
- 删除死代码 `_generate_html_stream()` 函数（约75行）
  - 旧的Markdown转HTML实现，V3已改为直接生成HTML
- **共删除约232行死代码**，提高代码可维护性

**提示词使用**：
- ✅ 当前只使用 `prompt_v3.py`（一步式HTML生成）
- ❌ 旧的 `prompt.py`（Markdown转HTML）已不再使用

---

### ⚡ **性能优化**

#### **Report 助手 - 图片大小限制优化**

**问题**：
- 部分图片文件过大（几MB），在移动网络下加载慢
- 没有最大图片大小限制，可能选中超大原图

**优化内容**：

**设置最大图片大小限制** (`report_router_v2.py`)
- 新增 `MAX_IMAGE_SIZE = 500KB`（手机端友好，桌面端可设为1MB）
- 在 `_check_image_url_valid()` 中过滤超过500KB的图片
- 避免选中超大原图（几MB）

**效果**：
- 过滤掉超过500KB的大图
- 在500KB限制内选择最优质的图片
- 4G网络加载时间 < 1秒
- 3G网络加载时间 < 3秒

**设计考虑**：
- ❌ 不使用URL替换方案（如 `_1280.jpg` → `_640.jpg`）
  * 原因：无法保证替换后的URL存在，可能导致404错误
  * 安全第一：宁可加载稍大的图片，也不能出现404
- ✅ 只通过文件大小过滤，简单可靠

---

### 🐛 **Bug修复**

#### **Report 助手 - 图片搜索质量优化**

**问题**：
1. 部分图片URL设置为强制下载（`content-disposition: attachment`），导致浏览器下载而非显示
2. 图片搜索词过于宽泛（如"红墙黄瓦"），导致搜索结果不相关

**修复内容**：

1. **过滤强制下载的图片** (`report_router_v2.py`)
   - 在 `_check_image_url_valid()` 中添加 `content-disposition` 检查
   - 如果响应头包含 `attachment`，则跳过该图片
   - 避免选中无法在浏览器中显示的图片

2. **优化图片搜索词生成** (`prompt_v3.py`)
   - 更新 prompt 指导 LLM 生成更具体的 alt 文本
   - 要求包含专有名词和地理位置信息
   - 示例：
     * 改进前：`故宫太和殿 红墙黄瓦|建筑`
     * 改进后：`故宫太和殿 北京|建筑`
   - 避免使用过于宽泛的形容词（如"现代化"、"智能化"）

**效果**：
- 减少无效图片URL（强制下载类型）
- 提高图片搜索结果的相关性和准确性

---

## [Unreleased] - 2025-12-11

### ⚡ **性能优化**

#### **Report 助手 - 两步合一优化（V3）**

**重构背景**：
- 原流程：搜索 → LLM生成Markdown（非流式）→ 图片搜索 → LLM转HTML（流式）
- 总时间：20-43秒（两次LLM调用）
- 用户体验：需要等待较长时间才能看到内容

**核心改进**：

1. **合并两次LLM调用为一次**
   - 删除中间的Markdown生成步骤
   - 直接从搜索结果生成HTML
   - 新提示词：`prompt_v3.py`（合并内容整合+格式转换）

2. **提前并行图片搜索（滑动缓冲区检测）**
   - 使用滑动缓冲区（300字符）在流式输出过程中实时检测占位符
   - 一旦检测到完整的占位符，立即启动异步搜索任务（不阻塞流式输出）
   - 流式完成后补充检测遗漏的占位符
   - 每张图片搜索完成后立即发送 `image_ready` SSE事件
   - 图片搜索可提前5-15秒开始

3. **占位图优化（骨架屏效果）**
   - 前端预处理：将 `IMAGE_PLACEHOLDER_X` 替换为 base64 骨架屏占位图
   - 骨架屏效果：灰色背景 + 图片图标 + 微光动画
   - 避免404错误和裂图显示
   - 通过 `data-placeholder-id` 属性精确替换

4. **任务卡片简化**
   - 从三步改为两步：搜索资料 → 生成报告
   - 删除"整理内容"步骤

**新增/修改文件**：

| 文件 | 变更 |
|------|------|
| `backend/app/routers/report/prompt/prompt_v3.py` | 新增：合并提示词 |
| `backend/app/routers/report/models.py` | 新增：`IMAGE_READY` SSE事件类型 |
| `backend/app/routers/report_router_v2.py` | 重构：滑动缓冲区检测 + 异步图片搜索 |
| `report-front/components/task-card/types.ts` | 修改：两步任务 + `image_ready`事件 |
| `report-front/components/editor/ask-ai/index.tsx` | 修改：占位图预处理 + `image_ready`处理 |
| `report-front/components/editor/preview/index.tsx` | 修改：支持 `data-placeholder-id` 替换 |

**备份文件**：
- `backend/app/routers/report/prompt/backup/prompt_step1_backup.py` - 原Markdown生成提示词
- `backend/app/routers/report/prompt/backup/prompt_step2_backup.py` - 原HTML转换提示词

**预期效果**：
- 总时间：13-23秒（节省约30-40%）
- 全程流式输出，用户更早看到内容
- 图片异步加载，且可在HTML生成过程中提前搜索
- 占位图美观，无裂图显示

---

## [Previous] - 2025-12-10

### ✨ **新功能**

#### **简化图片 Prompt 规则**

**重构背景**：
- 之前的 Prompt 规则太复杂（`名词1 名词2|领域` 格式 + 大量约束），LLM 难以严格遵守
- 复杂约束导致 LLM 生成的图片描述质量不稳定，搜索效果反而变差
- 需要回归简单有效的思路：让 LLM 用自然语言描述图片内容

**核心改进**：

1. **Prompt 简化**（`prompt.py`）
   - 删除复杂格式要求（`名词1 名词2|领域`）
   - 只保留3个核心约束：简洁具体（3-10字）、主题相关、两图差异
   - 规则从 ~40 行精简到 ~15 行
   - LLM 可以用自然语言描述：`兔朱迪和狐尼克`、`动物城全景`

2. **后端兼容**（`report_router_v2.py`）
   - `_parse_image_title()` 支持自然语言描述，同时向后兼容旧格式
   - 保留所有图片质量过滤能力（404检测、大小检测、QRcode过滤、域名黑名单）

**保留的后端能力**：
| 能力 | 说明 |
|------|------|
| 404链接过滤 | `_check_image_url_valid()` - HTTP 200 检查 |
| 小图片过滤 | `MIN_IMAGE_SIZE = 10KB` |
| QRcode/Logo过滤 | `IMAGE_URL_BLACKLIST_KEYWORDS`（含 `zxcode` 新华网二维码格式） |
| 防盗链域名过滤 | `IMAGE_DOMAIN_BLACKLIST` |
| 时间新鲜度评分 | `_score_image_time()` - ≥2024年+5 |
| Query相关性评分 | `_score_image()` - +15/词 |

#### **补充 zxcode 二维码过滤**
- 新华网等媒体使用 `zxcode` 命名二维码图片（如 `zxcode_20241120...jpg`）
- 黑名单新增：`zxcode`, `zx_code`, `code_`

#### **修复缩略图过滤漏洞**

**问题**：
- 部分服务器不返回 `Content-Length` 响应头，导致大小检查被跳过
- 新华网等媒体使用 `_11n`, `_22n` 等后缀标识缩略图，但未被过滤

**修复**：
1. **URL黑名单扩充**：新增缩略图标识
   - 新华网格式：`_11n`, `_22n`, `_33n`
   - 通用格式：`_thumb`, `_small`, `_mini`, `_s.`
   - 固定尺寸：`_120x120`, `_150x150`, `_200x200`

2. **强制GET检查**：当HEAD请求没有Content-Length时
   - 发起GET请求下载完整图片
   - 检查实际内容大小
   - 小于10KB则过滤

**效果**：
```
❌ 之前：http://xinhuanet.com/.../10445767344898117578_11n.jpg（通过）
✅ 现在：URL包含 '_11n' → 直接过滤
✅ 备用：没有Content-Length → GET检查实际大小 → 过滤
```

---

#### **图片搜索 Query 相关性评分**（历史记录）

**评分规则**：
| 规则 | 分数 | 说明 |
|------|------|------|
| Query 相关性 | +15/词 | 图片标题包含用户 Query 关键词 |
| 内容匹配 | +10/词 | 图片标题包含搜索词 |
| 时间新鲜度 | +5/+2 | ≥2024年+5，2022-2023年+2 |
| 权威域名 | +2 | chinadaily, xinhuanet, pixabay 等 |
| 负面词 | -5 | 二维码、logo、icon 等 |

**效果示例**：
```
用户 Query: "介绍一下苹果公司"
图片标题: "苹果公司创始人乔布斯精彩瞬间"
图片 URL: pixabay.com/2024/01/15/...

旧评分: +12 (乔布斯 +10, 权威域名 +2)
新评分: +32 (苹果公司 +15, 乔布斯 +10, 2024年 +5, 权威域名 +2)
```

4. **时间新鲜度评分**（`report_router_v2.py`）
   - 新增 `_extract_year_from_url()` - 从 URL 中提取年份
   - 新增 `_score_image_time()` - 根据年份计算时间分数
   - 支持多种 URL 时间格式：`/2024/07/21/`、`/20240721/`、`_2024_07` 等
   - ≥2024年 +5分，2022-2023年 +2分，更早不加分

5. **强化两图差异化规则**（`prompt.py`）
   - 禁止"换词同义"：如 "蒸汽石锅鱼" vs "云南石锅鱼" 视为主题重复
   - 明确差异化思路：成品vs原料、人物vs产品、整体vs细节
   - 更新美食类、音乐类示例，展示正确的差异化方式

6. **图片必须和章节内容相关**（`prompt.py`）
   - 新增 **章节内容相关要求**：图片标题必须和所在章节的具体内容直接相关
   - 新增 **必须包含主体**：图片标题必须包含 Query 的核心主体词
   - 禁止泛泛词汇：`办公环境`、`团队合作`、`研发团队`、`程序员` 等
   - 正确格式：**主体词 + 章节具体内容**，如 `字节跳动 豆包|科技`、`特斯拉 FSD|汽车`

---

#### **图片搜索并行多词搜索优化**

**重构背景**：
- 原有单次搜索（如 "乔布斯 iPhone 发布会"）候选图片有限
- 显示标题过长（显示全部搜索词）
- 两张图片可能主题重复

**核心改进**：

1. **并行多词搜索**（`report_router_v2.py`）
   - 将 `名词1 名词2|领域` 拆分为多个搜索词
   - 每个名词分别搜索（并行执行），各返回 5 张候选图
   - 合并去重后统一打分排序
   - 示例：`乔布斯 iPhone|科技` → 搜索 "乔布斯 科技" + "iPhone 科技"

2. **来源词追踪**
   - 每张候选图片标记 `source_word`（来源词）
   - 最终显示标题使用最高分图片的来源词
   - 示例：如果 "iPhone" 搜到的图片得分最高，显示 `![iPhone](url)` 而非 `![乔布斯 iPhone](url)`

3. **两图差异化 Prompt**（`prompt.py`）
   - 要求 LLM 生成两张图时主题必须不同
   - ❌ 错误：图1"乔布斯 iPhone|科技"、图2"乔布斯 苹果|科技"（主题重复）
   - ✅ 正确：图1"乔布斯 iPhone|科技"、图2"苹果总部 硅谷|建筑"（主题差异化）

4. **简化名词数量**
   - 从 3-4 个名词改为 2 个名词
   - 更精准的搜索词，更好的匹配效果

**新增/修改函数**：
- `_parse_image_title()` - 返回 `search_words`, `all_words`, `domain`
- `_search_single_word()` - 搜索单个词，标记来源词
- `_search_with_multiple_words()` - 并行搜索，合并去重，统一打分

**效果对比**：
| 案例 | 旧方式 | 新方式 |
|------|--------|--------|
| 乔布斯 iPhone | 1次搜索，5张候选 | 2次并行搜索，~10张候选 |
| 显示标题 | "乔布斯 iPhone" | "iPhone"（来源词） |
| 两图主题 | 可能重复 | 强制差异化 |

---

#### **图片搜索评分系统优化（简化版 - 内容匹配优先）**

**重构背景**：
- 原有的中文/外网区分逻辑过于复杂，维护成本高
- 博查 API 返回的 `images` 数组 `name` 字段为空，导致内容匹配失效
- 发现 `webPages` 数组有完整的标题信息

**核心改进**：

1. **修改 `bocha_image_search.py` - 关联 webPages 标题到 images**
   - 构建 `hostPageUrl → webPages.name` 映射
   - 图片标题从 "图片" 变成真实标题（如 "苹果公司创始人乔布斯精彩瞬间"）
   - 内容匹配评分现在真正生效了

2. **简化 `_score_image()` 评分规则**
   ```
   旧规则（复杂）:
   - 内容匹配：+10分/词
   - 中国主体 + 中文域名：+5分
   - 中国主体 + 国际图库：-3分
   - 外国主体 + 国际图库：+3分
   - 未知主体 + 中文域名：+2分

   新规则（简洁）:
   - 内容匹配：+10分/词（核心）
   - 权威域名：+2分（中文媒体或国际图库）
   - 负面词：-5分
   ```

3. **删除冗余代码**
   - ❌ 删除 `FOREIGN_SUBJECT_KEYWORDS` 列表
   - ❌ 删除 `CHINESE_SUBJECT_KEYWORDS` 列表
   - ❌ 删除 `_extract_markdown_title()` 函数
   - ❌ 删除 `_extract_subject_from_title()` 函数
   - ❌ 删除 `_detect_subject_origin()` 函数
   - ❌ 删除 `_is_chinese_trusted_domain()` 函数
   - ❌ 删除 `_is_international_stock()` 函数
   - ✅ 新增 `_is_trusted_domain()` 函数（合并上述两个）
   - ❌ 删除 `subject_origin` 参数传递链

**效果对比**：
| 搜索词 | 修改前 | 修改后 |
|--------|--------|--------|
| 乔布斯 | +2(中文) | +12 (+10内容 +2权威) |
| 中国移动 5G | +5(中文) | +12 (+10内容 +2权威) |
| 特斯拉 Model Y | +2(中文) | +22 (+20内容 +2权威) |

**核心思路**：内容匹配才是最重要的，域名只是锦上添花

#### **优化图片标题 Prompt - 名词组合格式**

**问题**：原有的 `主体|领域` 格式（如 `乔布斯|苹果`）搜索词太短，内容匹配命中率低

**改进**：采用 `名词1 名词2 名词3|领域` 格式，多个名词用**空格**分隔

```
旧格式: 乔布斯|苹果        → 搜索 "乔布斯 苹果"
新格式: 乔布斯 iPhone 发布会|科技 → 搜索 "乔布斯 iPhone 发布会 科技"
```

**Prompt 修改**（`prompt.py`）：
- 强调使用**名词组合**，而非动词短语
- 示例：`乔布斯 iPhone 发布会|科技`、`五月天 演唱会 现场|音乐`、`水煮鱼 川菜|美食`

**效果对比**：
| 案例 | 旧分数 | 新分数 | 改善原因 |
|------|-------|-------|---------|
| 乔布斯 | +12 | **+22** | 匹配到 `iPhone` + `发布会` |
| 中国移动 | +12 | **+22** | 匹配到 `中国移动` + `5G` |
| 特斯拉 | +12 | **+22** | 匹配到 `特斯拉` + `Model` |

---

## [Previous] - 2025-12-09

### ✨ **新功能**

#### **Report 后端 - 集成图片搜索功能**
- ✅ **修改 `report/models.py`**
  - 新增 SSE 事件类型：`IMAGE_SEARCH_START`、`IMAGE_SEARCH_DONE`
- ✅ **修改 `report_router_v2.py`**
  - 新增图片搜索相关函数：
    - `_get_image_searcher()` - 获取博查图片搜索器
    - `_extract_image_titles()` - 从 Markdown 提取图片占位符标题
    - `_replace_image_placeholders()` - 替换占位符为真实图片 URL
    - `_search_single_image()` - 单张图片搜索（带超时保护）
    - `_process_image_placeholders()` - 并行处理图片占位符
  - 在阶段2和阶段3之间新增"阶段2.5"图片处理流程

**实现方式：**
- 阶段2 生成的 Markdown 中可包含图片占位符：`![标题](IMAGE_PLACEHOLDER_1)`
- 系统自动提取占位符中的标题作为搜索关键词
- 并行调用博查图片搜索 API（最多2张，超时3秒）
- 将占位符替换为真实图片 URL 后再进入阶段3

**性能影响：**
- 并行搜索，仅增加 0.5-2 秒（占总时长约 5-10%）
- 超时保护：单次搜索超过3秒自动跳过
- 失败处理：搜索失败时清理占位符，不影响报告生成

### 🐛 **Bug 修复**

#### **修复 PR #85 引入的图片丢失问题**
- ✅ **修改 `services/prompt.py`**
  - 原因：PR #85 修改了图片规范，加入逃逸条件"若无图片资源可跳过"
  - 问题：博查搜索结果无直接图片 URL → LLM 跳过图片插入 → 报告无图片
  - 修复：去掉逃逸条件，改为"**必须**插入1-2个图片占位符"

#### **修复图片搜索结果解析问题**
- ✅ **修改 `report_router_v2.py` 中的 `_search_single_image` 函数**
  - 原因：博查图片搜索返回的字段是 `url` 而非 `imageUrl`
  - 问题：代码查找 `imageUrl` 字段，导致无法提取图片 URL
  - 修复：改为查找 `url` 或 `thumbnail_url` 字段

#### **修复图片 403 防盗链问题**
- ✅ **修改 `services/bocha_image_search.py` 中的图片源白名单**
  - 原因：`zcool.com.cn`（站酷）和 `huaban.com`（花瓣网）有防盗链机制
  - 问题：前端加载图片时返回 403 Forbidden
  - 修复：移除有防盗链的网站，保留 unsplash、pexels、chinadaily 等无防盗链的图片源

#### **修复图片 404 失效问题**
- ✅ **新增 `_check_image_url_valid` 函数校验图片有效性**
  - 原因：博查搜索返回的部分图片 URL 已过期/失效（404）
  - 问题：第一张图显示不出来，因为链接已失效
  - 修复：在替换占位符前用 HEAD 请求校验图片 URL，跳过无效的，自动尝试下一个

#### **修复 LLM 占位符拼写错误问题**
- ✅ **修改正则表达式，兼容常见拼写错误**
  - 原因：LLM 有时会生成 `IMAGE_PACEHOLDER_2`（少了 L）等拼写错误
  - 问题：正则匹配不到错误拼写，占位符未被替换
  - 修复：使用宽松正则 `IMAGE_P[LA]*CE?H?O?L?DER_\d+` 兼容多种拼写变体

#### **修复多张图片重复问题**
- ✅ **新增图片 URL 去重逻辑**
  - 原因：不同搜索词在白名单限制下可能返回相同的图片
  - 问题：报告中两张图显示同一张图片
  - 修复：改为串行搜索，后一张图排除已使用的 URL，确保图片不重复

#### **新增垃圾图片过滤机制**
- ✅ **URL 黑名单关键词过滤**
  - 过滤包含 qrcode/twocode/logo/icon/avatar/wechat 等关键词的图片
- ✅ **最小文件大小过滤**
  - 过滤 Content-Length < 10KB 的小图片（二维码、图标等通常很小）
- ✅ **域名黑名单过滤**
  - 过滤有防盗链问题的域名：cri.cn、huaban.com、zcool.cn

#### **优化图片搜索数量和占位符清理**
- ✅ **搜索图片数量从 2 张增加到 3 张**
  - 增加找到有效图片的概率
- ✅ **自动清理未替换的占位符**
  - 如果只找到 2 张有效图片，第 3 个占位符会被自动清理，避免显示原始占位符文本

#### **优化图片搜索关键词匹配度**
- ✅ **新增 `主体|领域` 分离格式**
  - prompt 要求 LLM 使用 `主体|领域` 格式，如 `库里|篮球`
  - 搜索时用 "库里 篮球"（更精准），显示时只用 "库里"（更简洁）
  - 避免歧义（如 "库里" 会搜到咖喱，"库里 篮球" 不会）
- ✅ **新增 `_parse_image_title()` 函数**
  - 解析 `主体|领域` 格式，分离搜索词和显示标题
- ✅ **修复 `_replace_image_placeholders()` 函数**
  - 同时替换 alt 文本和 URL，避免显示标题包含分隔符
- ✅ **新增搜索词简化函数 `_simplify_search_title()`**
  - 自动去除修饰词：瞬间、场景、精彩、改变 等
  - 作为兜底逻辑，进一步提高搜索匹配度

#### **新增图片综合评分排序（内容匹配 + URL特征）**
- ✅ **新增 `_score_image()` 综合评分函数**
  - 结合图片标题（内容匹配度）和 URL 特征进行综合评分
- ✅ **内容匹配度评分（最高优先）**
  - 图片标题包含搜索关键词：每命中一个 **+10分**
  - 例如：搜索"中国移动 通信"，标题含"中国移动5G通信基站" → +20分
- ✅ **URL 负面关键词降权（-5分）**
  - sports, game, fashion, food, travel, music, movie, cartoon 等
- ✅ **权威域名加分（+3分）**
  - xinhuanet, chinadaily, gov.cn, sina.com.cn, qq.com 等
- ✅ **国际图库降权（-2分）**
  - pixabay.com, unsplash.com, pexels.com 等（中文搜索匹配度低）
- ✅ **效果示例**（搜索"中国移动 通信"）：
  - 第1名：+23分 "中国移动5G通信基站建设"（内容匹配+20，权威域名+3）
  - 第2名：+13分 "5G网络通信设备机房"（内容匹配+10，权威域名+3）
  - 第3名：+5分 "中国移动赞助CBA篮球赛"（内容匹配+10，sports-5）
  - 第4名：-2分 "Burj Al Arab Hotel Dubai"（无匹配，国际图库-2）

---

## [Previous] - 2025-12-08

### 🧹 **代码清理**

#### **Report 前端 - 清理调试日志**
- ✅ **修改 `preview/index.tsx`**（从505行减少到496行）
  - 删除 7 条 `[Report-Iframe]` 调试日志（`console.log`）
  - 保留 6 条警告日志（`console.warn`）用于异常情况排查

#### **Report 后端 - 修复注释不一致**
- ✅ **修改 `report_router_v2.py`**
  - 函数注释从"两阶段"改为"三阶段"
  - 补充流程说明：搜索资料/分析文件 → 整理内容 → 生成报告

#### **Report 后端 - 优化临时目录管理 & 删除旧版 API**
- ✅ **修改 `report_router_v2.py`**
  - 博查搜索模式：不再创建临时目录（完全内存操作）
  - 文件上传模式：使用 `tempfile.TemporaryDirectory()` 自动清理
  - 删除硬编码的 `report/test/output` 路径
- ✅ **修改 `main.py`**
  - 移除旧版 `report_router` 路由注册
- ✅ **删除文件**
  - `report_router.py`（旧版 API，已废弃）
  - `report/html_validator.py`（仅旧版 API 使用）
  - `report/test/` 目录（约 80 个测试会话数据）

**优化效果：**
- 博查搜索模式：零磁盘写入
- 文件上传模式：临时文件自动清理，不留痕迹
- 代码精简：删除约 400 行废弃代码

### 🏗️ **组件架构优化**

#### **Report 前端 - TaskCard 支持文件上传模式**
- ✅ **修改 `task-card/types.ts`**
  - `updateTasksByEvent` 函数：根据 `payload.type` 动态切换第一步显示
    - `type: "search"` → 显示"搜索资料"（Search 图标）
    - `type: "file"` → 显示"分析文件"（FileText 图标）
  - `updateTask` 函数：新增 `options` 参数，支持更新 `title` 和 `icon`

**优化效果：**
- 文件上传模式下，TaskCard 第一步显示"分析文件"而非"搜索资料"
- 两种模式（纯 query / 上传文件）都能正确显示进度

### 🐛 **Bug 修复**

#### **Report 后端 - 修复文件上传 "read of closed file" 错误**
- ✅ **修改 `report_router_v2.py`**
  - 问题：在 `generate_stream()` 生成器内部读取 `UploadFile`，此时请求上下文可能已关闭
  - 解决：在返回 `StreamingResponse` 之前先读取文件内容到 `file_content_bytes`
  - 参考 PPT 助手 `ppt.py` 的正确做法

**修复效果：**
- 文件上传后能正常解析并生成报告
- 三阶段流程（分析文件 → 整理内容 → 生成报告）完整可用

#### **Report 前端 - 重构 TaskCard 组件为受控模式**
- ✅ **重构 `task-card/index.tsx`**（从187行减少到132行）
  - 删除内部状态管理（`useState` 的 `TaskCardState`）
  - 改为接收 props：`tasks`、`isGenerating`、`error`
  - 删除 `window.__taskCard` 全局对象通信（死代码）
  - 删除 `handleSSEEvent`、`resetState` 等内部方法
  - 添加 JSDoc 注释说明组件用途

- ✅ **更新 `ask-ai/index.tsx`**
  - 传入 `tasks={reportTasks}` 和 `isGenerating={isAiWorking}` props
  - 修复注释：两阶段 → 三阶段

**优化效果：**
- 消除重复状态（之前父组件和子组件各维护一份任务状态）
- 符合 React 单向数据流最佳实践
- 代码更简洁，减少约55行

#### **Report 前端 - 提取公共错误处理逻辑**
- ✅ **新增 `lib/api-client.ts` 中的 `parseHttpError` 函数**
  - 统一解析 HTTP 错误响应（支持 JSON 和纯文本）
  - 自动识别 HTML 错误页面并提取有用信息
  - 添加 JSDoc 注释说明用途

- ✅ **优化 `ask-ai/index.tsx`**（从1264行减少到1225行）
  - `generateReportV2` 函数：22行错误处理 → 4行
  - `generateReportFromFile` 函数：24行错误处理 → 4行

**优化效果：**
- 消除约40行重复的错误处理代码
- 统一错误信息格式
- 便于后续维护和扩展

#### **Report 前端 - 删除冗余的 generateReportFromFile 函数**
- ✅ **删除 `ask-ai/index.tsx` 中的 `generateReportFromFile` 函数**（约333行）
  - 该函数使用旧版 `/api/report/upload_and_generate` API
  - `generateReportV2` 已完整支持文件上传功能
  - 统一使用三阶段流程（搜索 → 整理 → 生成）

- ✅ **修改 `handleFileUpload` 函数**
  - 改为调用 `generateReportV2(undefined, file)`
  - 文件上传按钮和发送按钮现在走同一个函数

**优化效果：**
- 文件从 1226 行减少到 893 行（减少 333 行）
- 统一前端所有报告生成的入口
- 消除 SSE 解析逻辑的重复（两套不同的协议变成一套）
- 文件上传也能享受 TaskCard 三阶段进度展示

---

### 🔧 **API配置优化**

#### **Report 前端 - 统一API路径配置**
- ✅ **修改 `lib/api-client.ts`**
  - 导出 `API_BASE_URL` 常量，供其他模块使用
  - 添加注释说明开发/生产环境配置方式

- ✅ **优化 `ask-ai/index.tsx`**（从1276行减少到1261行）
  - 删除3处重复的 API_BASE_URL 定义（原有 localhost:8079 硬编码）
  - 统一从 `@/lib/api-client` 导入 `API_BASE_URL`
  - 开发环境：通过 `.env.local` 设置 `NEXT_PUBLIC_API_URL`
  - 生产环境：使用相对路径 `/agentV2/general-agent/vibe-coding/backend`，由 Nginx 代理

---

### 🧹 **代码清理与架构优化**

#### **Report 前端 - 彻底清理 PPT 相关死代码**
- ✅ **清理 `ask-ai/index.tsx`**（从约1600行减少到1276行）
  - 删除 SKELETON_HTML 中的 postMessage 脚本（不再需要）
  - 删除所有调试用 console.log（`[HTML-CLEAN]`、`[OUTLINE-PARSE]`、`[Report-Stream]` 系列）
  - 删除 PPT 相关的 import、props、state、函数
  - 简化为纯 Report 模式

- ✅ **清理 `preview/index.tsx`**（从约1890行减少到504行）
  - 删除 PPT 相关的 CSS_CONTENT（约330行）
  - 删除 PPT 相关的 props（`mode`、`sessionDir`、`pptStatus`）
  - 删除 PPT 编辑模式的事件处理和内容保存逻辑
  - 删除未使用的工具函数（`obfuscateCSS`、`obfuscateHTML`、`processHtmlForIframe`、`handleRefreshIframe`）
  - 删除所有调试用 console.log（`[Report-Iframe]` 系列）
  - 简化 `finalSrcDoc` 和 `handleIframeLoad` 为 Report 专用

- ✅ **清理 `history/index.tsx`**
  - 删除 PPT 相关的 props 和恢复逻辑
  - 简化组件接口

- ✅ **清理 `index.tsx`（主编辑器组件）**
  - 删除传递给 Preview 的 PPT 相关 props（`isEditableModeEnabled`、`onClickElement`、`mode`、`onHtmlChange`）
  - 删除传递给 AskAI 的 PPT 相关 props（`mode`、`setOutline`、`setSessionDir`、`setPptStatus`、`sessionDir`、`currentOutline`、`triggerPPTGeneration`、`setUserEditedOutline`）
  - 删除 `mode` 变化时的 `useUpdateEffect`（因为 mode 始终是 "report"）
  - 简化 `resetLayout` 函数（删除 PPT 模式的特殊布局逻辑）

- ✅ **总计清理约 1700 行死代码**，代码更简洁、可维护性更高

#### **Report 助手 - 清理死代码和修复CDN依赖**
- ✅ **删除9个废弃文件**（共约1500行死代码）
  - `report_router_twostep.py` - 废弃的两步式路由
  - `report/prompt_utils_twostep.py` - 废弃的两步式工具
  - `report/prompt/skeleton_generator.py` - 废弃的骨架生成器
  - `report/prompt/outline_prompt.py` - 废弃的大纲提示词
  - `report/prompt/content_filler_prompt.py` - 废弃的内容填充提示词
  - `report/prompt/prompt_twostep.py` - 废弃的两步式提示词
  - `report/prompt/prompt_浅色.py` - 废弃的浅色主题提示词
  - `report/prompt/prompt.backup.py` - 备份文件
  - `report/prompt/css_components.css` - 废弃的CSS（已迁移到shared）

- ✅ **修复CDN依赖问题，支持离线模式**
  - **问题现象**：报告中引用外部CDN `https://unpkg.com/lucide@latest`，离线环境无法加载图标
  - **解决方案**：将3处CDN引用改为本地路径 `libs/js/lucide.min.js`
  - **修改文件**：
    - `report-front/components/editor/ask-ai/index.tsx` (第34、140行)
    - `report-front/components/editor/preview/index.tsx` (第579行)

---

### ✨ **功能优化**

#### **Report 助手 - 流式 HTML 渲染架构重构（灵光方案 v2.2）**
- ✅ **彻底移除 Report 模式对 `srcDoc` 的依赖**
  - **问题现象**：即使使用直接 DOM 操作，React 的 `srcDoc` 状态变化仍会导致 iframe 被重置，覆盖 `document.write()` 写入的内容
  - **根本原因**：`srcDoc` 属性和直接 DOM 操作存在冲突，当 `srcDoc` 从有值变为 `undefined` 时，浏览器会重置 iframe
  - **解决方案**：Report 模式完全不使用 `srcDoc`，所有内容通过 `document.write()` 直接操作 DOM

- ✅ **修复 iframe 状态判断的闭包问题**
  - **问题现象**：`isIframeReady()` 始终返回 false，导致所有 content chunk 被缓存而不是写入 iframe
  - **根本原因**：`isReportIframeInitialized` 使用 `useState` 管理，异步更新 + 闭包捕获旧值
  - **解决方案**：改用 `useRef` 存储初始化状态，同步更新，避免闭包问题
  - **技术改动**：
    - `useState(false)` → `useRef(false)`
    - `setIsReportIframeInitialized(true)` → `isReportIframeInitializedRef.current = true`
    - `isIframeReady()` 直接读取 `ref.current`（同步值）

- ✅ **修复 CSS 资源 404 问题**
  - **问题现象**：CSS 路径被解析为 `/report/projects/libs/css/...`，多了 `/projects/`
  - **根本原因**：`assembleFullHtml` 生成的 HTML 没有 `<base>` 标签，浏览器用当前页面 URL 解析相对路径
  - **解决方案**：在 `assembleFullHtml` 中添加 `<base href="${baseUrl}">` 标签
  - **新增函数**：`getReportBaseUrl()` - 获取 Report 资源的基础 URL

- ✅ **修复流式 HTML 片段解析错误问题**
  - **问题现象**：右侧 iframe 显示内容时，HTML 标签开头部分（如 `<div `）被丢失，后续内容被当作纯文本显示
  - **根本原因**：`insertAdjacentHTML` 处理不完整 HTML 片段时会静默忽略（如 `<div ` 缺少 `>`），后续片段被当作文本
  - **解决方案**：改用 `innerHTML` 设置累积的完整内容，而不是 `insertAdjacentHTML` 逐个追加片段
  - **技术改动**：
    - `appendContentToIframe(chunk)` → `updateIframeContent(accumulatedContent)`
    - 每次收到 chunk 时，用累积的完整内容重新设置 `innerHTML`
    - 简化了流式处理逻辑，不再需要 `pendingChunksRef` 缓存机制

- ✅ **修复 Monaco 编辑器流式生成时不自动滚动问题**
  - **问题现象**：流式生成过程中，左侧 Monaco 编辑器一直停留在顶部，无法看到正在生成的内容
  - **根本原因**：Report 模式的 `content` 事件处理中没有调用 `onScrollToBottom()`（PPT/UI 模式有调用）
  - **解决方案**：在 `setHtml()` 后添加 `onScrollToBottom()` 调用，使编辑器自动滚动到底部

- ✅ **修复报告正文图片不居中问题 & 统一 CSS 文件**
  - **问题现象**：报告中的图片没有居中显示
  - **根本原因**：存在两个 `report-components.css` 文件（`backend/static/` 和 `shared/public/`），最近的修改只改了 backend 版本，但前端实际使用的是 shared 版本
  - **解决方案**：
    - 统一使用 `shared/public/libs/css/` 目录，删除 `backend/static/` 目录
    - 将图片居中样式添加到 `shared/public/libs/css/report-components.css`
    - 将 `skeleton.css` 移动到 `shared/public/libs/css/`
    - 修改 `skeleton_generator.py` 读取 CSS 的路径
    - 删除 `main.py` 中无用的静态资源挂载

- ✅ **图片自适应容器 & 点击放大功能**
  - **问题现象**：宽图/长图在手机端显示不完整或占据太多空间
  - **解决方案**：
    - 宽图：默认 `max-width: min(720px, 100%)` 自适应屏幕宽度
    - 长图：默认 `max-height: 400px` 等比缩放显示
    - 被压缩的图片自动包裹在 `.image-container` 容器中
    - 右上角显示放大图标，点击可展开查看原图
    - 再次点击收回到缩放状态
    - 支持流式渲染场景（MutationObserver 监听动态添加的图片）

- **修改文件**：
  - `report-front/components/editor/preview/index.tsx` - 新增 `updateIframeContent` 方法，使用 `innerHTML` 设置累积内容
  - `report-front/components/editor/ask-ai/index.tsx` - 使用累积内容更新 iframe，简化流式处理逻辑，添加 Monaco 自动滚动，添加图片自适应脚本
  - `shared/public/libs/css/report-components.css` - 添加图片居中样式、图片容器样式、放大/缩小图标
  - `shared/public/libs/css/skeleton.css` - 从 backend 移动过来
  - `backend/app/routers/report/prompt/skeleton_generator.py` - 修改 CSS 路径指向 shared
  - `backend/app/main.py` - 删除无用的静态资源挂载
  - `backend/static/` - 删除整个目录

---

## [Previous] - 2025-12-06

### ✨ **功能优化**

#### **Report 助手 - 流式 HTML 渲染优化（灵光方案 v1）**
- ✅ 采用直接 DOM 操作方案，实现无闪烁流式渲染
  - **问题现象**：原 postMessage 方案存在时序问题，iframe 未加载完成时消息丢失，导致显示原始 HTML 字符串
  - **解决方案**：参考灵光 AI 的实现，使用 `contentDocument` 直接操作 iframe DOM
  - **技术方案**：
    - 使用 `document.write` 初始化骨架 HTML（只执行一次）
    - 通过 `insertAdjacentHTML('beforeend', chunk)` 流式追加内容
    - CSS 通过 `<link>` 标签预加载，浏览器自动缓存
    - 添加 `pendingChunksRef` 缓存 iframe 未就绪时收到的 chunks
  - **核心改动**：
    - `preview/index.tsx`：新增 `ReportIframeHandle` 接口，暴露 `initializeReportIframe`、`appendContentToIframe`、`setIframeTitle`、`isIframeReady` 方法
    - `editor/index.tsx`：传递 `reportIframeHandle` 给 AskAI 组件
    - `ask-ai/index.tsx`：移除 postMessage 方式，改用直接 DOM 操作
- **修改文件**：
  - `report-front/components/editor/preview/index.tsx` - 添加 iframe 操作接口
  - `report-front/components/editor/index.tsx` - 传递 reportIframeHandle
  - `report-front/components/editor/ask-ai/index.tsx` - 使用直接 DOM 操作

---

### 🐛 **Bug 修复**

#### **Report 助手 - 修复 HTML 标签转义和 iframe 闪烁问题**
- ✅ 修复 LLM 输出内容中 HTML 标签被转义的问题
  - **问题现象**：LLM 输出 `&lt;p&gt;` 而不是 `<p>`，导致 HTML 无法正确渲染
  - **解决方案**：强化 `content_filler_prompt.py` 的格式要求，参考 `prompt.py` 的严格规范
  - **核心改动**：
    - 添加"不要转义"、"不要用 Markdown"、"不要包裹代码块"等明确规则
    - 提供完整的 HTML 元素输出示例
- ✅ 修复报告生成时 iframe 闪烁的问题
  - **问题现象**：每次调用 `setHtml()` 更新内容时，iframe 完全重载导致闪烁
  - **解决方案**：采用 `postMessage` + iframe 内部 DOM 操作，避免整体重载
  - **核心改动**：
    - 骨架 HTML 中注入 `message` 事件监听脚本
    - 前端通过 `postMessage` 发送内容更新，iframe 内部直接操作 DOM
    - 保留 `receivedHtml` 变量用于最终导出和保存
- **修改文件**：
  - `backend/app/routers/report/prompt/content_filler_prompt.py` - 强化 HTML 输出格式要求
  - `backend/app/routers/report/prompt/skeleton_generator.py` - 注入 postMessage 监听脚本
  - `report-front/components/editor/ask-ai/index.tsx` - 使用 postMessage 代替 setHtml

---

### 🧪 **测试验证**

#### **Report 助手 - 两阶段生成 API 测试通过**
- ✅ 使用公网 SiliconFlow API 测试成功
  - **测试模型**：`Pro/deepseek-ai/DeepSeek-V3.2-Exp`
  - **测试场景**：纯搜索模式（无文件上传）
  - **测试查询**：`简述人工智能`
- **验证结果**：
  - ✅ 搜索流程：博查搜索正常，找到 8 条结果
  - ✅ 大纲生成：成功生成 5 个主章节 + 7 个子章节的报告大纲
  - ✅ 骨架 HTML：生成 8362 字符的骨架页面
  - ✅ 内容流式生成：逐章节流式输出 HTML 内容
  - ✅ SSE 事件流：所有事件类型正常（search_start, search_done, outline, skeleton, content_chunk, content_done）
- **修改文件**：
  - `backend/app/routers/report_router_v2.py` - 默认使用公网 SiliconFlow API 模型

---

## [Unreleased] - 2025-12-05

### ✨ **新功能**

#### **Report 助手 - 深色/浅色主题切换功能**
- ✅ 支持报告预览页面的深色/浅色主题一键切换
  - **功能描述**：在 Report 预览区域右下角添加主题切换按钮，点击可在深色/浅色主题之间切换
  - **实现方式**：使用 CSS 变量定义颜色，通过切换 `<html>` 的 `class="light"` 实现主题切换
  - **深色主题**：黑色背景 `#000` + 绿色强调色 `#a3e635`
  - **浅色主题**：浅灰背景 `#f8fafc` + 蓝色强调色 `#3b82f6`
- **修改文件**：
  - `shared/public/libs/css/report-components.css` - 添加 CSS 变量和浅色主题样式
  - `shared/public/libs/css/skeleton.css` - 骨架加载样式支持主题切换
  - `report-front/components/editor/preview/index.tsx` - 添加主题切换按钮和逻辑

#### **Report 助手 - 静态 CSS 资源部署**
- ✅ 后端挂载静态 CSS 文件，支持报告组件样式和骨架加载动画
  - **访问路径**：`/agentV2/general-agent/vibe-coding/backend/libs/css/`
  - **包含文件**：
    - `report-components.css` - 报告组件样式（支持深色/浅色主题）
    - `skeleton.css` - 骨架加载动画样式
- **修改文件**：
  - `backend/app/main.py` - 添加静态文件挂载配置
  - `backend/static/libs/css/` - 新增 CSS 文件目录（Docker 兼容）

#### **Report 助手 - 两阶段生成提示词模板**
- ✅ 创建两阶段报告生成所需的提示词模板和工具类
  - **outline_prompt.py** - 大纲生成提示词，输出 JSON 格式大纲
  - **skeleton_generator.py** - 骨架 HTML 生成器，根据大纲生成带加载动画的骨架
  - **content_filler_prompt.py** - 内容填充提示词，逐章节生成 HTML 内容
  - **models.py** - 请求模型定义（GenerateV2Request、SSEEventType 等）
- **新增文件**：
  - `backend/app/routers/report/prompt/outline_prompt.py`
  - `backend/app/routers/report/prompt/skeleton_generator.py`
  - `backend/app/routers/report/prompt/content_filler_prompt.py`
  - `backend/app/routers/report/models.py`

#### **Report 助手 - 两阶段生成 API 实现**
- ✅ 实现 `/api/report/generate_v2` 端点，支持两阶段报告生成
  - **搜索流程**：集成博查搜索服务，支持 AI/Web 搜索模式
  - **文件解析流程**：复用现有文件解析逻辑（PDF/DOCX/TXT/MD）
  - **大纲生成**：调用大模型生成 JSON 格式大纲
  - **骨架 HTML 生成**：根据大纲生成带加载动画的骨架页面
  - **内容流式填充**：按章节流式生成 HTML 内容
  - **SSE 事件类型**：search_start, search_done, outline, skeleton, content_chunk, content_done, done, error
- **新增文件**：
  - `backend/app/routers/report_router_v2.py`
- **修改文件**：
  - `backend/app/main.py` - 注册 report_v2 路由

#### **Report 助手 - 前端任务卡片组件**
- ✅ 创建类似 Perplexity/Kimi 的任务进度卡片组件
  - **types.ts**：定义任务状态类型（TaskItem, TaskStatus, SSEEventType 等）
  - **task-item.tsx**：单个任务项组件，支持状态图标、耗时显示、消息提示
  - **index.tsx**：TaskCard 容器组件，展示任务列表和整体进度
- **功能特点**：
  - 时间线布局，展示任务执行进度
  - 支持折叠/展开
  - 根据 SSE 事件自动更新任务状态
  - 计算并显示各任务耗时
- **新增文件**：
  - `report-front/components/task-card/types.ts`
  - `report-front/components/task-card/task-item.tsx`
  - `report-front/components/task-card/index.tsx`

#### **Report 助手 - 前端主逻辑改造**
- ✅ 修改文件上传为可选，支持纯搜索模式生成报告
- ✅ 新增任务状态管理（showTaskCard, reportTasks, reportOutline）
- ✅ 实现 `generateReportV2()` 函数
  - 调用新接口 `/api/report/generate_v2`
  - 处理两阶段生成流程：搜索 → 大纲 → 骨架 → 内容填充
  - 支持 SSE 事件流处理
- ✅ 更新 SSE 消息处理
  - 处理新事件类型：search_start, outline, skeleton, content_chunk 等
  - 实现 DOM 替换逻辑：收到 content_chunk 后定位章节 ID 并替换内容
- ✅ 调整 UI 布局
  - 添加任务卡片区域
  - 修改发送按钮 disabled 逻辑，报告模式下支持纯文本发送
- **修改文件**：
  - `report-front/components/editor/ask-ai/index.tsx`

---

## [历史版本] - 2025-12-03

### 🐛 **Bug修复**

#### **Report 助手 - 修复流式生成时 Monaco 和 iframe 显示问题**
- ✅ 修复流式生成时右侧 iframe 无法正常显示的问题
  - **问题原因**：LLM 流式返回不完整的 HTML，缺少结尾标签导致 iframe 无法渲染
  - **解决方案**：在流式更新时自动补全 `</head>`, `</body>`, `</html>` 结尾标签
- ✅ 修复流式生成时 Monaco 编辑器不会自动滚动到底部的问题
  - **问题原因**：`onScrollToBottom` 回调是空函数
  - **解决方案**：实现 `editorRef.current?.revealLine()` 滚动逻辑
- **修改文件**：
  - `report-front/components/editor/index.tsx` - 实现 `onScrollToBottom` 回调
  - `report-front/components/editor/ask-ai/index.tsx` - 添加 HTML 补全和滚动逻辑

#### **UI/PPT 助手 - 添加"报告助手"按钮**
- ✅ 在 UI 助手和 PPT 助手的 Header 中添加"报告助手"按钮
  - **问题原因**：Report 助手界面有三个模式切换按钮，但 UI/PPT 助手只有两个
  - **解决方案**：
    1. 更新 `mode` 类型为 `"ui" | "ppt" | "report"`
    2. 添加"报告助手"按钮，样式与其他按钮保持一致
    3. 在 `handleModeChange` 中添加跳转到报告助手的逻辑
    4. 更新 `AskAI` 和 `Preview` 组件的 `mode` props 类型（修复编译错误）
- **修改文件**：
  - `ui-front/components/editor/header/index.tsx` - 添加报告助手按钮
  - `ui-front/components/editor/index.tsx` - 添加 report 跳转逻辑
  - `ui-front/components/editor/ask-ai/index.tsx` - 更新 mode 类型
  - `ui-front/components/editor/preview/index.tsx` - 更新 mode 类型
  - `ppt-front/components/editor/header/index.tsx` - 添加报告助手按钮
  - `ppt-front/components/editor/index.tsx` - 添加 report 跳转逻辑
  - **效果**：三个助手之间可以相互跳转
- **修改文件**：
  - `ui-front/components/editor/header/index.tsx` - 添加按钮
  - `ui-front/components/editor/index.tsx` - 添加跳转逻辑

#### **Report 助手 - 启用调用量统计看板**
- ✅ 修复 Report 助手右上角缺少调用量统计看板的问题
  - **问题原因**：`DashboardInfo` 组件中有 `return null` 直接禁用了组件
  - **解决方案**：移除 `return null` 语句
  - **效果**：Report 助手右上角显示调用量统计看板按钮
- **修改文件**：`report-front/components/editor/header/dashboard-info.tsx`

#### **修复 Report 前端 Dashboard CORS 错误**
- ✅ 修复 Report 前端访问 Dashboard API 时的 CORS 错误
  - **问题原因**：`.env` 文件中 `ALLOWED_ORIGINS` 缺少 `http://localhost:3012`
  - **解决方案**：在 `ALLOWED_ORIGINS` 中添加 `http://localhost:3012`
- **修改文件**：`.env`

#### **修复 Report 助手初始化时 Monaco 滚动到底部的问题**
- ✅ 修复进入或刷新 Report 助手时，Monaco 编辑器自动滚动到底部的问题
  - **问题原因**：`onMount` 回调中有自动滚动到最后一行的代码
  - **解决方案**：移除 `onMount` 中的滚动逻辑，与 UI 助手保持一致
- **修改文件**：`report-front/components/editor/index.tsx`

#### **优化 Report 助手 iframe 滚动逻辑**
- ✅ 修复 Report 助手生成报告时，右侧 iframe 不会自动滚动到底部的问题
- ✅ 新增编辑代码后 iframe 恢复到编辑前位置的功能
  - **改造方案**：参考 PPT 助手的单一入口滚动策略
  - **移除**：useEffect 中的滚动逻辑
  - **改为**：在 `handleIframeLoad` 中统一处理所有滚动场景
  - **场景覆盖**：
    1. AI 生成时 → 滚动到底部
    2. 手动刷新 → 恢复到刷新前位置
    3. 编辑代码后 → 恢复到编辑前位置
    4. 页面初始化 → 保持顶部
  - **滚动位置记录**：添加 iframe 滚动事件监听，实时记录 `lastScrollTop`
- **修改文件**：`report-front/components/editor/preview/index.tsx`

#### **新增 Report 调用量统计功能**
- ✅ 在调用量统计看板中新增 Report 助手的调用次数统计
  - **后端数据模型**：
    - `DailyStats` 新增 `report_calls` 字段
    - `GlobalStats` 新增 `report_total_calls` 字段
  - **后端统计服务**：
    - `record_ai_call()` 支持 `mode="report"`
    - `get_dashboard_data()` 返回 report 统计数据
  - **前端显示**：
    - Dashboard 从 2 列改为 3 列布局
    - 新增"报告助手"统计卡片（绿色主题）
- **修改文件**：
  - `backend/app/models.py` - 数据模型新增 report 字段
  - `backend/app/services/stats_service.py` - 统计服务支持 report 模式
  - `backend/app/routers/stats.py` - 手动记录 API 支持 report
  - `ui-front/components/editor/header/dashboard-info.tsx` - UI显示
  - `ppt-front/components/editor/header/dashboard-info.tsx` - UI显示
  - `report-front/components/editor/header/dashboard-info.tsx` - UI显示

#### **Report 助手 - 修复 Monaco Editor 流式生成时不自动滚动问题**
- ✅ 修复 Report 助手流式生成时左侧 Monaco Editor 不自动滚动到底部的问题
  - **问题原因**：`onScrollToBottom()` 被错误地放在节流判断（1.5s）里面，导致滚动频率太低
  - **解决方案**：将 `onScrollToBottom()` 移到节流判断外面，与 UI 助手保持一致
  - **效果**：流式生成时，Monaco Editor 会持续自动滚动到最新内容
- **修改文件**：`report-front/components/editor/ask-ai/index.tsx`

#### **Report 助手 - CSS 外链优化（加速流式渲染）**
- ✅ 将 CSS 从内嵌改为外链引用，大幅加速流式渲染
  - **问题原因**：每次生成都要在 `<head>` 中输出 488 行 CSS 代码，导致流式渲染时需要等待 CSS 输出完才能显示内容
  - **解决方案**：
    1. 将 `css_components.css` 复制到 `shared/public/libs/css/report-components.css`
    2. 修改提示词，使用外链方式引用 CSS：`<link rel="stylesheet" href="libs/css/report-components.css">`
    3. 移除 `get_prompt()` 函数中的 CSS 内嵌逻辑
  - **效果**：
    - `<head>` 从 ~500 行减少到 ~10 行
    - Token 消耗大幅降低
    - 流式渲染速度显著提升（秒过 head，立即开始渲染 body）
    - CSS 由浏览器并行加载，不影响内容渲染
- **修改文件**：
  - `shared/public/libs/css/report-components.css` - 新增 CSS 外链文件
  - `backend/app/routers/report/prompt/prompt.py` - 移除 CSS 内嵌，改用外链

#### **UI/Report 助手 - 修复流式生成时不完整闭合标签问题**
- ✅ 修复 LLM 流式输出时偶尔出现的不完整闭合标签问题（如 `</div` 缺少 `>`）
  - **问题原因**：LLM 在流式输出时，偶尔会在闭合标签处断开，导致 `</div>` 变成 `</div`，后续内容被当成标签属性
  - **解决方案**：添加正则修复逻辑 `partialDoc.replace(/<\/([a-z][a-z0-9]*)\s*$/i, '</$1>')`
  - **效果**：自动补全字符串末尾不完整的闭合标签，避免 HTML 解析错误
- **修改文件**：
  - `ui-front/components/editor/ask-ai/index.tsx` - 添加不完整闭合标签修复
  - `report-front/components/editor/ask-ai/index.tsx` - 添加不完整闭合标签修复

#### **Report 助手 - 添加 flush buffer 逻辑**
- ✅ 修复流结束时 buffer 中残留数据未处理的问题
  - **问题原因**：Report 助手在流结束时没有处理 buffer 中可能残留的 SSE 消息，导致最后一条消息可能被丢弃
  - **解决方案**：参考 UI 助手实现，在流结束时 flush buffer，处理残留的 `data:` 消息
  - **效果**：确保所有 SSE 消息都被正确处理，避免数据丢失
- **修改文件**：`report-front/components/editor/ask-ai/index.tsx`

#### **Report 助手 - Lucide 图标流式显示优化**
- ✅ 实现流式生成时图标提前显示
  - **问题原因**：`lucide.createIcons()` 写在 HTML 末尾，图标只能在生成完成后才显示
  - **解决方案**：
    1. 自动补全未闭合的 `</script>` 标签（统计开闭标签数量）
    2. 检测到 `data-lucide` 属性时，自动注入 `lucide.createIcons()` 初始化脚本
  - **效果**：流式生成过程中，图标可以提前显示，不用等到最后
- ✅ 在提示词中强调 `</script>` 闭合标签的重要性
- **修改文件**：
  - `report-front/components/editor/ask-ai/index.tsx` - 添加 script 标签补全和 Lucide 初始化注入逻辑
  - `backend/app/routers/report/prompt/prompt.py` - 强调 `</script>` 闭合标签

#### **Report 助手 - 扩充 Lucide 图标列表**
- ✅ 扩充提示词中的 Lucide 图标列表，从 30 个增加到 55+ 个
  - **新增图标**：`cpu`, `brain`, `radio`, `wifi`, `signal`, `globe`, `rocket`, `compass`, `telescope`, `sprout`, `sunrise`, `activity`, `info`, `x-circle`, `history`, `settings`, `download`, `upload`, `link`, `external-link`, `plus`, `minus`, `check`, `x`, `users`, `arrow-up-circle`, `bar-chart` 等
  - **覆盖场景**：科技/AI、通信/网络、商业/营销、数据/分析、未来/展望、启发/洞察、成长/发展
- **修改文件**：`backend/app/routers/report/prompt/prompt.py`

#### **Report 助手 - 修复 Lucide 图标显示问题**
- ✅ 修复 Report 生成的 HTML 中 Lucide 图标经常显示不出来的问题
  - **问题原因**：一步式提示词中缺少完整的 Lucide 图标使用规范
  - **解决方案**：在提示词中添加独立的"图标使用规范"章节
  - **新增内容**：
    - 明确要求"**必须使用 Lucide Icons**"
    - 提供 40+ 个常用图标名称列表
    - 添加使用示例：`<i data-lucide="sparkles" class="w-5 h-5"></i>`
    - 强调初始化方式：`<script>lucide.createIcons();</script>`
    - 添加约束："禁止使用不存在的图标名"
  - **修改文件**：
    - `backend/app/routers/report/prompt/prompt.py` - 新增图标使用规范章节

---

## [Unreleased] - 2025-12-02

### ✨ **新功能**

#### **Report 助手 - 一步式流程重构**
- ✅ 将原有的两步流程（内容精简 + UI渲染）改为一步式直接生成 HTML
  - **原流程**：原文 → 内容精简 → Markdown → UI渲染 → HTML（两次 LLM 调用）
  - **新流程**：原文 → 直接转换 → HTML（一次 LLM 调用）
  - **优势**：
    - 减少一次 LLM 调用，降低延迟和成本
    - 简化代码逻辑，便于维护
    - 更快的响应速度
  - **技术实现**：
    - 新增 `prompt/templates/css_components.css` 独立 CSS 样式文件
    - 提示词在运行时动态注入 CSS 样式
    - 支持用户额外提示词
  - **修改文件**：
    - `backend/app/routers/report/prompt/prompt.py` - 新的一步式提示词
    - `backend/app/routers/report/prompt_utils.py` - 简化为一个 `get_report_prompt()` 函数
    - `backend/app/routers/report_router.py` - 删除内容精简步骤
    - `report-front/components/editor/ask-ai/index.tsx` - 更新进度显示逻辑
  - **备份文件**：
    - `prompt_utils_twostep.py` - 原两步流程的 prompt_utils
    - `report_router_twostep.py` - 原两步流程的 router
    - `prompt_lq.py` - 原两步流程的提示词

#### **公网 LLM API 支持 - SiliconFlow 集成**
- ✅ 新增 SiliconFlow 公网 API 支持，方便本地开发测试
  - **可用模型**：
    - DeepSeek V3.2（SiliconFlow）- `Pro/deepseek-ai/DeepSeek-V3.2-Exp`
    - DeepSeek V3.1 Terminus（SiliconFlow）- `Pro/deepseek-ai/DeepSeek-V3.1-Terminus`
  - **使用方式**：
    - 在前端模型选择器中选择对应的 SiliconFlow 模型
    - 后端自动使用 SiliconFlow API 进行调用
  - **配置方式**：
    - 在 `.env` 文件中配置 `SILICONFLOW_BASE_URL` 和 `SILICONFLOW_API_KEY`
    - 默认 Base URL: `https://api.siliconflow.cn/v1`
    - 默认模型: `deepseek-ai/DeepSeek-V3.2-Exp`
  - **技术实现**：
    - 公网 API 使用简单的 Bearer Token 鉴权（区别于内网 HMAC 签名）
    - 在 `juzhi_llm_api.py` 中通过 `provider` 字段区分公网/内网 API
    - 无需修改 `ai.py`，统一使用 `create_openai_client()` 函数
  - **修改文件**：
    - `backend/app/routers/juzhi_llm_api.py` - 添加 SiliconFlow 模型配置和公网 API 处理逻辑
    - `ui-front/lib/providers.ts` - 添加 SiliconFlow 模型选项
    - `ppt-front/lib/providers.ts` - 添加 SiliconFlow 模型选项
    - `report-front/lib/providers.ts` - 添加 SiliconFlow 模型选项
    - `.env` - 添加 SiliconFlow 配置项
  - **扩展性**：
    - 可通过相同方式添加其他公网 API（如 DeepSeek 官方、OpenAI 等）
    - 只需在 `get_provider_config()` 的 `models` 字典中添加配置即可

#### **Report 助手 - 灵光风格 UI 升级 (v2.0)**
- ✅ 全新的现代化卡片式 UI 设计，参考阿里灵光 APP 风格
  - **改造目标**：
    - 提升生成 HTML 的视觉效果和样式一致性
    - 从传统文档风格升级为现代卡片式布局
  - **主要变更**：
    - **主题风格**：浅色背景 → 深色渐变背景 (`#0f172a` → `#1e1b4b`)
    - **标题系统**：普通蓝色 → 渐变色标题 (橙→粉→紫)
    - **页面结构**：移除侧边导航，采用纯内容流布局
    - **内容组织**：传统文档 → 卡片式 + 步骤编号
    - **交互元素**：新增可折叠区块组件
    - **头部设计**：添加 AI 生成标识
    - **底部设计**：添加 AI 声明提示
  - **新增预定义 CSS 组件**：
    - `.report-container` / `.content-wrapper` - 基础容器
    - `.title-main` / `.title-section` / `.title-sub` - 标题系统
    - `.card` / `.card-highlight` / `.card-scenario` - 卡片组件
    - `.step-item` / `.step-number` / `.step-content` - 步骤组件
    - `.collapsible` / `.collapsible-header` / `.collapsible-content` - 可折叠区块
    - `.badge-purple` / `.badge-blue` / `.badge-green` - 徽章标签
    - `.data-grid` / `.data-item` / `.data-value` - 数据展示
    - `.list-styled` / `.quote-block` - 列表和引用
  - **技术优化**：
    - 采用 CSS 模板 + 提示词引导的混合方案
    - LLM 只需引用预定义类名，减少 Token 消耗
    - 提升生成速度和样式一致性
  - **修改文件**：
    - `backend/app/routers/report/prompt/prompt.py` (UI_CUSTOMIZATION_PROMPT 重构)
    - `backend/app/routers/report/prompt/prompt.backup.py` (原版本备份)
  - **备份说明**：
    - 原版提示词已备份至 `prompt.backup.py`，可随时回滚

---

## [Unreleased] - 2025-01-29

### ✨ **新功能**

#### **图标库升级 - 引入 Lucide Icons 替代 Heroicons**
- ✅ 引入 Lucide Icons 图标库（1500+ 图标）替代原有 Heroicons（40 图标）
  - **问题描述**：
    - 原有 `heroicons.js` 仅包含 40 个图标
    - LLM 生成的 HTML 经常引用不存在的图标
    - 控制台频繁报错：`图标 "xxx" 不存在`
  - **解决方案**：
    - 下载 `lucide.min.js` (v0.555.0, 373KB) 到 `shared/public/libs/js/`
    - 更新 UI 前端提示词和 Report 前端提示词
    - 使用 Lucide 语法：`<i data-lucide="icon-name"></i>` + `lucide.createIcons()`
    - 保留 Heroicons 旧规范作为注释备用，方便切换
  - **修改文件**：
    - `shared/public/libs/js/lucide.min.js`（新增）
    - `backend/app/prompts.py`
    - `backend/app/routers/report/prompt/prompt.py`
  - **Lucide Icons 优势**：
    - 1500+ 图标，覆盖更多使用场景
    - kebab-case 命名（如 `bar-chart-3`），LLM 更容易记忆
    - 与 Heroicons 风格兼容，视觉一致性好
  - **使用示例**：
    ```html
    <i data-lucide="file-text" class="w-6 h-6 text-blue-600"></i>
    <script>lucide.createIcons();</script>
    ```
  - **提交**：`0bc1401`

### 🐛 **Bug修复**

#### **共享资源 - local-fonts.css 字体路径修复**
- ✅ 修复 `local-fonts.css` 中字体文件路径错误导致的 404 问题
  - **问题描述**：
    - 控制台报错：`GET .../libs/css/fonts/NotoSansSC-Bold.ttf 404`
    - CSS 相对路径 `url('fonts/xxx')` 相对于 CSS 文件位置解析
    - `libs/css/` + `fonts/xxx` = `libs/css/fonts/xxx`（错误路径）
    - 实际字体文件在根目录的 `fonts/` 下
  - **解决方案**：
    - 将 `url('fonts/xxx')` 改为 `url('../../fonts/xxx')`
    - 正确路径：`libs/css/` + `../../fonts/xxx` = `fonts/xxx`
  - **修改文件**：
    - `shared/public/libs/css/local-fonts.css`
  - **提交**：`8700891`

#### **Report前端 - Tailwind离线模式改造**
- ✅ 改造 Report 前端 Tailwind 为离线模式（与 UI 前端一致）
  - **问题描述**：
    - Report 前端生成的 HTML 使用 CDN 引入 Tailwind CSS
    - 离线环境下无法正常显示样式
    - 使用 Font Awesome CDN 图标，离线不可用
  - **解决方案**：
    - 更新 `UI_CUSTOMIZATION_PROMPT`，禁止使用任何 CDN
    - 强制使用本地 Tailwind：`<script src="libs/js/tailwindcss.min.js"></script>`
    - 使用本地 Heroicons 替代 Font Awesome CDN
    - 添加完整的本地资源引用规范（字体、动画、图标等）
  - **修改文件**：
    - `backend/app/routers/report/prompt/prompt.py`
    - `backend/app/routers/report/html_validator.py`
  - **提交**：`30a1762`

#### **Report前端 - API路径和CORS配置问题**
- ✅ 修复 Report 前端请求 API 返回 404 错误
  - **问题描述**：
    - 上传文件生成报告时返回 404 错误
    - 请求路径错误：`/agentV2/general-agent/report/backend`（应为 `vibe-coding/backend`）
    - CORS 配置缺少 `localhost:3012`
  - **根本原因**：
    - `deploy-offline.sh` 中 Report 前端硬编码了错误的环境变量
    - 与 UI、PPT 前端使用 `.env` 文件的方式不一致
  - **解决方案**：
    1. 删除 `deploy-offline.sh` 中 Report 前端的硬编码环境变量（`NEXT_PUBLIC_BASE_PATH`、`NEXT_PUBLIC_API_URL`）
    2. 改为统一从 `.env` 文件读取（与 UI、PPT 前端一致）
    3. 添加 `http://localhost:3012` 到后端 CORS 配置
  - **修改文件**：
    - `deploy-offline.sh`
    - `backend/app/config.py`
  - **提交**：`a6d97f3`

#### **三个前端 - BASE_PATH环境变量统一**
- ✅ 统一三个前端使用各自专属的 BASE_PATH 环境变量
  - **问题描述**：
    - Report 前端 Monaco Editor 加载返回 404 错误
    - 三个前端都使用同一个 `NEXT_PUBLIC_BASE_PATH` 环境变量
    - `.env` 中该变量值为 UI 前端路径，导致 PPT 和 Report 前端路径错误
  - **解决方案**：
    - UI 前端：继续使用 `NEXT_PUBLIC_BASE_PATH`
    - PPT 前端：改用 `NEXT_PUBLIC_PPT_BASE_PATH`
    - Report 前端：改用 `NEXT_PUBLIC_REPORT_BASE_PATH`
  - **修改文件**：
    - `ppt-front/lib/monaco-config.ts`
    - `report-front/lib/monaco-config.ts`
    - `report-front/components/editor/preview/index.tsx`
    - `report-front/lib/api-client.ts`
  - **提交**：`9f0c82f`

#### **Report前端 - 流式输出闪烁问题**
- ✅ 修复 Monaco Editor 和 iframe 闪烁问题
  - **问题描述**：
    - Monaco Editor 代码更新太频繁，每收到几个字就跳动一次
    - 右侧 iframe 刷新太快，一直有闪烁问题
    - 与 UI 前端的体验不一致
  - **解决方案**：
    1. 添加 `lastRenderTime` 变量记录上次渲染时间
    2. 使用时间节流，每 1.5 秒更新一次 `setHtml`（与UI前端一致）
    3. 流结束后确保最终内容被显示
  - **技术原理**：
    - 减少 `setHtml` 调用频率，从每次收到数据变为每1.5秒一次
    - iframe 刷新频率同步降低，消除闪烁
    - 1.5秒间隔与UI前端保持一致，用户体验统一
  - **修改文件**：`report-front/components/editor/ask-ai/index.tsx`
  - **提交**：`d9db123`

#### **Report前端 - 对话框遮挡问题**
- ✅ 修复对话框被浏览器控制台遮挡的问题
  - **问题描述**：当打开浏览器控制台并停留在底部时，上下拉动控制台会遮挡对话框
  - **解决方案**：
    1. 编辑器容器添加 `gap-2 pb-3`（底部内边距12px）
    2. Monaco Editor 改为绝对定位（`absolute left-0 top-0`）
    3. 移除 AskAI 外层的单独 div，让其直接在文档流中
  - **技术原理**：
    - Editor 绝对定位脱离文档流，占据整个容器
    - AskAI 在文档流中，自然跟随容器高度变化
    - 当视口高度减小时，AskAI 自动上移，不会被遮挡
  - **对齐 UI 前端**：确保 Report 前端与 UI 前端的布局方式一致
  - **修改文件**：`report-front/components/editor/index.tsx`
  - **提交**：`6078c5c`

---

## [5.0.0] - 2025-01-28 - 安全漏洞修复版本 🔒

### 🔒 **安全更新**

#### **修复30个安全漏洞**

本次更新修复了生产平台漏洞扫描发现的30个安全漏洞，涉及Python和Node.js依赖包。

**Python包升级**：
- ✅ `fastapi`: 0.104.1 → 0.109.1 (修复CVE-2024-24762)
- ✅ `python-multipart`: 0.0.6 → 0.0.18 (修复CVE-2024-53981)
- ✅ `cryptography`: 3.4.8 → 42.0.0 (修复11个CVE漏洞)
- ✅ `setuptools`: 59.6.0 → 70.0.0 (修复CVE-2024-6345, CVE-2022-40897)
- ✅ `wheel`: 0.37.1 → 0.38.1 (修复CVE-2022-40898)
- ✅ `pip`: 22.0.2 → 23.3 (修复CVE-2023-5752)
- ✅ `PyJWT`: 2.3.0 → 2.4.0 (修复CVE-2022-29217)
- ✅ `oauthlib`: 3.2.0 → 3.2.1 (修复CVE-2022-36087)
- ✅ `zipp`: 1.0.0 → 3.19.1 (修复CVE-2024-5569)

**Node.js包升级**：
- ✅ `npm`: 升级到最新版本 (修复cross-spawn CVE-2024-21538)
- ✅ `path-to-regexp`: 强制升级到 8.0.0 (修复CVE-2024-45296)
- ✅ `resolve`: 强制升级到 1.22.8 (修复jquery测试依赖漏洞)

**清理优化**：
- ✅ 删除node_modules中的测试文件 (修复jquery CVE-2019-5428, CVE-2019-11358)
- ✅ 减少镜像体积和潜在漏洞面

#### **修复的CVE列表**

| CVE编号 | 包名 | 严重程度 | 修复版本 |
|---------|------|---------|---------|
| CVE-2023-50782 | cryptography | 高 | 42.0.0 |
| CVE-2022-3996 | cryptography | 高 | 39.0.1 |
| CVE-2023-38325 | cryptography | 中 | 41.0.2 |
| CVE-2023-0401 | cryptography | 高 | 39.0.1 |
| CVE-2023-0286 | cryptography | 高 | 39.0.1 |
| CVE-2023-4807 | cryptography | 中 | 41.0.4 |
| CVE-2023-0215 | cryptography | 中 | 39.0.1 |
| CVE-2023-49083 | cryptography | 高 | 41.0.6 |
| CVE-2023-5363 | cryptography | 中 | 41.0.5 |
| CVE-2024-6345 | setuptools | 高 | 70.0.0 |
| CVE-2022-40897 | setuptools | 中 | 65.5.1 |
| CVE-2022-40898 | wheel | 中 | 0.38.1 |
| CVE-2022-29217 | PyJWT | 高 | 2.4.0 |
| CVE-2024-45296 | path-to-regexp | 高 | 8.0.0 |
| CVE-2024-53981 | python-multipart | 高 | 0.0.18 |
| CVE-2024-24762 | fastapi | 中 | 0.109.1 |
| CVE-2019-5428 | jquery | 中 | 3.4.0 |
| CVE-2019-11358 | jquery | 中 | 3.4.0 |
| CVE-2022-36087 | oauthlib | 中 | 3.2.1 |
| CVE-2024-5569 | zipp | 中 | 3.19.1 |
| CVE-2023-5752 | pip | 中 | 23.3 |
| CVE-2024-21538 | cross-spawn | 高 | 7.0.5 |

#### **技术实现**

**1. Dockerfile优化**
```dockerfile
# 升级npm到最新版本
RUN npm install -g npm@latest

# 在虚拟环境中覆盖系统Python包
RUN /app/venv/bin/pip install --upgrade \
    pip==23.3 \
    setuptools==70.0.0 \
    wheel==0.38.1 \
    cryptography==42.0.0 \
    PyJWT==2.4.0 \
    oauthlib==3.2.1 \
    zipp==3.19.1

# 清理测试文件
RUN find /app/node_modules -type d -name "test" -prune -exec rm -rf {} +
```

**2. package.json添加overrides**
```json
{
  "overrides": {
    "path-to-regexp": "^8.0.0",
    "resolve": "^1.22.8"
  }
}
```

**3. requirements.txt更新**
- 更新所有有漏洞的包到安全版本
- 添加明确的版本号，避免使用有漏洞的版本

#### **影响范围**

- ✅ 修复所有已知安全漏洞
- ✅ 保持API兼容性
- ✅ 不影响现有功能
- ✅ 镜像大小略微减少（删除测试文件）

#### **升级建议**

**必须升级**：
- 🔴 生产环境强烈建议立即升级
- 🔴 涉及多个高危漏洞修复
- 🔴 符合企业安全合规要求

**升级步骤**：
1. 重新构建Docker镜像（标签：v5）
2. 测试主要功能是否正常
3. 部署到生产环境

---

## [1.2.22] - 2025-01-17 - PPT编辑模式添加"取消"按钮功能 ✨

### ✨ **新增功能**

#### **功能描述**

在PPT编辑模式中添加了"取消"按钮，用户可以在编辑过程中取消修改并恢复到编辑前的状态。

**用户需求**：
- ✅ 进入编辑模式后，可以点击"取消"按钮直接退出，无需保存
- ✅ 如果没有修改，点击"保存"按钮会提示"未检测到修改"，停留在编辑模式
- ✅ 只有在有修改时点击"保存"，才会保存检查点并退出编辑模式
- ✅ 点击"取消"按钮，会恢复到编辑前的状态，不保存检查点

#### **实现方案**

**方案演进**：
1. **方案A（快照方案）**：使用 `useRef` + DOM操作保存快照
   - ❌ 存在时序问题和可靠性问题
   - ❌ 用户测试发现"取消"按钮有概率不能恢复

2. **方案B（检查点方案）**：使用预编辑检查点
   - ❌ 会增加检查点数量
   - ❌ 用户体验不符合预期

3. **方案C（改进的快照方案）**：使用 `useRef` 直接保存 `html` prop
   - ✅ 不使用DOM操作，可靠性高
   - ✅ 不保存到 `htmlHistory`，不增加检查点数量
   - ✅ 检测修改后才保存检查点
   - ❌ 用户测试发现：没有修改时点击保存，还是会新增检查点

4. **方案C改进（从iframe提取HTML）**：✅ **最终方案**
   - ✅ 进入编辑模式时，从 iframe DOM 提取HTML
   - ✅ 点击保存时，从 iframe DOM 提取HTML
   - ✅ 使用相同的提取逻辑，格式完全一致
   - ✅ 准确检测是否有修改

#### **核心改进**

**1. 添加"取消"按钮**

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/preview/index.tsx" mode="EXCERPT">
````tsx
// 编辑模式下的按钮组（第1686-1710行）
{mode === "ppt" && isEditMode && (
  <div className="absolute bottom-4 left-1/2 transform -translate-x-1/2 z-50 flex gap-2">
    <button
      className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-md text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 transition-all duration-100 cursor-pointer"
      onClick={handleSave}
    >
      <TbDownload />
      保存
    </button>
    <button
      className="bg-secondary border-border hover:bg-secondary/80 text-secondary-foreground shadow-md text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border transition-all duration-100 cursor-pointer"
      onClick={handleCancel}
    >
      <TbX />
      取消
    </button>
  </div>
)}
````
</augment_code_snippet>

**2. 使用相同的HTML提取逻辑**

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/preview/index.tsx" mode="EXCERPT">
````tsx
// 进入编辑模式时（第754-783行）
const toggleEditMode = () => {
  if (isEditMode) return;

  // ✅ 从iframe DOM中提取HTML（与handleSave使用相同的逻辑）
  if (iframeRef?.current?.contentDocument) {
    const pptContainer = iframeRef.current.contentDocument.querySelector('.ppt-container');
    if (pptContainer) {
      const containerClone = pptContainer.cloneNode(true) as Element;
      cleanEditableAttributes(containerClone);
      const slides = containerClone.querySelectorAll('.slide');
      const cleanedContent = Array.from(slides).map(slide => slide.outerHTML).join('');
      const extractedTitle = extractTitleFromHtml(html);
      const preEditHtml = `<!DOCTYPE html>...${cleanedContent}...</html>`;
      preEditHtmlRef.current = preEditHtml;
    }
  }

  setIsEditMode(true);
};
````
</augment_code_snippet>

**3. 添加修改检测**

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/preview/index.tsx" mode="EXCERPT">
````tsx
// 保存时检测修改（第785-823行）
const handleSave = async () => {
  // 获取当前编辑后的HTML
  const currentHtml = `<!DOCTYPE html>...`;

  // ✅ 比较当前HTML和预编辑HTML
  if (currentHtml === preEditHtmlRef.current) {
    toast.info('未检测到修改');
    return; // 停留在编辑模式
  }

  // ✅ 有修改，执行保存逻辑
  // ...
};
````
</augment_code_snippet>

**4. 实现取消功能**

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/preview/index.tsx" mode="EXCERPT">
````tsx
// 取消编辑（第888-901行）
const handleCancel = () => {
  // ✅ 恢复预编辑HTML
  if (preEditHtmlRef.current && onHtmlChange) {
    onHtmlChange(preEditHtmlRef.current);
    toast.info('已取消编辑');
  }

  // 清空预编辑HTML
  preEditHtmlRef.current = '';

  // 退出编辑模式
  setIsEditMode(false);
  setSelectedElement(null);
};
````
</augment_code_snippet>

#### **用户体验改进**

**场景1：进入编辑模式 → 不修改 → 点击取消**
- ✅ 直接退出编辑模式
- ✅ 检查点无任何变化

**场景2：进入编辑模式 → 不修改 → 点击保存**
- ✅ 提示"未检测到修改"
- ✅ 停留在编辑模式，等待用户继续编辑或取消
- ✅ 检查点无任何变化

**场景3：进入编辑模式 → 修改 → 点击保存**
- ✅ 保存到后端
- ✅ 更新父组件状态
- ✅ 保存检查点
- ✅ 退出编辑模式

**场景4：进入编辑模式 → 修改 → 点击取消**
- ✅ 恢复到编辑前的状态
- ✅ 退出编辑模式
- ✅ 修改被丢弃，检查点无任何变化

### 🔧 **技术实现**

#### **修改的文件**

1. **`ppt-front/components/editor/preview/index.tsx`**
   - 添加 `preEditHtmlRef` 用于保存预编辑HTML
   - 重构 `toggleEditMode` 函数：从iframe DOM提取HTML
   - 重构 `handleSave` 函数：添加修改检测，只有在有修改时才保存
   - 添加 `handleCancel` 函数：恢复预编辑HTML并退出编辑模式
   - 添加"取消"按钮UI

2. **`ppt-front/components/editor/index.tsx`**
   - 简化 `saveCheckpoint` 函数：移除 `'pre-edit'` 类型
   - 移除传递给 Preview 的多余 props

3. **`ppt-front/components/editor/history/index.tsx`**
   - 移除预编辑检查点的过滤逻辑（因为不再有预编辑检查点）

#### **代码统计**

| 文件 | 新增行数 | 删除行数 | 净变化 |
|------|---------|---------|--------|
| `preview/index.tsx` | +56 | -33 | +23 |
| `index.tsx` | +0 | -20 | -20 |
| `history/index.tsx` | +0 | -3 | -3 |
| **总计** | **+56** | **-56** | **0** |

### 🎯 **测试验证**

用户测试后确认所有功能正常：
- ✅ 取消按钮可以正常点击
- ✅ 没有修改时点击保存，提示"未检测到修改"，停留在编辑模式
- ✅ 有修改时点击保存，保存成功并退出编辑模式
- ✅ 点击取消，恢复原始内容并退出编辑模式
- ✅ 检查点数量符合预期，不会无故增加

---

## [1.2.21] - 2025-01-17 - 修复删除文件后状态残留问题 🐛

### 🐛 **问题修复**

#### **问题描述**

用户完成一次完整的PPT生成流程后，点击文件名后面的叉号按钮删除文件，然后再次上传新文件时，出现以下问题：

1. ❌ **对话框显示旧文件名**：例如 "为文件'旧文件.docx'生成PPT演示文稿"
2. ❌ **大纲显示旧内容**：左侧大纲区域显示的是上一次生成的大纲
3. ❌ **右侧iframe显示旧PPT**：预览区域显示的是上一次生成的PPT
4. ❌ **点击生成按钮后，新大纲覆盖旧大纲**：导致用户困惑

**用户期望**：
- ✅ 删除文件后，应该像重置按钮一样重置整个页面
- ✅ 界面完全清空，用户可以重新开始
- ✅ 如果需要查看之前的内容，可以从检查点恢复

#### **问题根源**

**1. handleRemoveFile 的原实现不完整**

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/ask-ai/index.tsx" mode="EXCERPT">
````tsx
// 原实现（第298-307行）
const handleRemoveFile = () => {
  setUploadedFile(null);
  setPptStage('upload');
  setOutlineData([]);
  setOriginalOutlineJSON(null);
  setRawOutlineText('');
  setPptHtml('');
  setCurrentSession(null);
  // ❌ 没有清空 prompt
  // ❌ 没有清理父组件状态
};
````
</augment_code_snippet>

**问题**：
- ✅ 清理了 AskAI 组件内部的部分状态
- ❌ **没有清空 prompt**：导致对话框显示旧文件名
- ❌ **没有清理 Editor 组件（父组件）的状态**：
  - `outline`（大纲）
  - `html`（右侧iframe显示的HTML）
  - `sessionDir`（会话目录）
  - `pptStatus`（PPT状态）
  - `userEditedOutline`（用户编辑的大纲）

**2. prompt 的自动生成逻辑**

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/ask-ai/index.tsx" mode="EXCERPT">
````tsx
// 第291行：文件上传时自动生成 prompt
const handleFileUpload = (file: File) => {
  setUploadedFile(file);
  setPrompt(prev => prev || `为文件 "${file.name}" 生成PPT演示文稿`);  // ✅ 自动生成
  setPptStage('upload');
  toast.success(`文件 "${file.name}" 上传成功`);
};
````
</augment_code_snippet>

**逻辑**：
- 如果 `prev` 为空，则自动生成新的 prompt
- 如果 `prev` 不为空（用户已经输入了内容），则保留用户的输入

**问题**：
- 删除文件后，`prompt` 没有被清空
- 再次上传新文件时，`prev` 不为空（仍然是旧文件名）
- 导致不会生成新的 prompt

**3. 状态分布导致的问题**

| 状态 | 位置 | handleRemoveFile 是否清理 | 导致的问题 |
|------|------|--------------------------|-----------|
| `uploadedFile` | AskAI | ✅ 清理 | - |
| `prompt` | AskAI | ❌ **未清理** | 对话框显示旧文件名 |
| `outlineData` | AskAI | ✅ 清理 | - |
| `pptHtml` | AskAI | ✅ 清理 | - |
| `currentSession` | AskAI | ✅ 清理 | - |
| **`outline`** | **Editor** | ❌ **未清理** | **大纲显示旧内容** |
| **`html`** | **Editor** | ❌ **未清理** | **右侧iframe显示旧PPT** |
| **`sessionDir`** | **Editor** | ❌ **未清理** | 可能影响后续操作 |
| **`pptStatus`** | **Editor** | ❌ **未清理** | 可能影响状态判断 |
| **`userEditedOutline`** | **Editor** | ❌ **未清理** | 可能影响大纲恢复 |

#### **解决方案**

**核心思路**：让 `handleRemoveFile` 和重置按钮一样，完整重置整个页面

**实现步骤**：

**1. 在 Editor 组件中添加 resetPPTState 函数**（`ppt-front/components/editor/index.tsx` 第101-122行）

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/index.tsx" mode="EXCERPT">
````tsx
// ✅ 重置PPT相关状态的函数，供AskAI组件调用（用于删除文件时重置）
const resetPPTState = useCallback(() => {
  // 清理父组件的PPT相关状态
  const initialOutline = htmlToOutline(defaultHTML);
  setOutline(initialOutline);
  setHtml(defaultHTML);
  setSessionDir(undefined);
  setPptStatus('idle');
  setUserEditedOutline(initialOutline);
  setPptHtml('');
  setOutlineData([]);
  setRawOutlineText('');
  setOriginalOutlineJSON(null);
  setPptStage('upload');
  setPptProgress({ stage: '', progress: 0 });
  setUploadedFile(null);
  setCurrentSession(null);
  setIsPPTGenerating(false);
  setIsDownloading(false);
  setSelectedElement(null);
  setIsEditableModeEnabled(false);
}, [setHtml]);
````
</augment_code_snippet>

**2. 通过 props 传递给 AskAI 组件**（`ppt-front/components/editor/index.tsx` 第711行）

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/index.tsx" mode="EXCERPT">
````tsx
<AskAI
  // ... 其他props
  onResetPPTState={resetPPTState}  // ✅ 传递重置PPT状态的函数
/>
````
</augment_code_snippet>

**3. 修改 handleRemoveFile 函数**（`ppt-front/components/editor/ask-ai/index.tsx` 第298-309行）

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/ask-ai/index.tsx" mode="EXCERPT">
````tsx
const handleRemoveFile = () => {
  // ✅ 添加确认提示
  if (!confirm('删除文件后将重置页面并清空所有内容，确定继续吗？')) {
    return;
  }

  // ✅ 调用完整的重置逻辑
  resetAll();  // 清理 AskAI 内部状态（包括 prompt）
  onResetPPTState?.();  // 清理父组件状态（大纲、HTML、sessionDir等）

  toast.info('文件已移除，页面已重置');
};
````
</augment_code_snippet>

#### **修改内容总结**

**1. 添加确认提示**：
- ✅ 使用 `confirm()` 弹出确认对话框
- ✅ 提示文本："删除文件后将重置页面并清空所有内容，确定继续吗？"
- ✅ 用户点击"取消"时，不执行删除操作

**2. 调用完整的重置逻辑**：
- ✅ `resetAll()`：清理 AskAI 内部状态
  - 清空 `prompt`（解决对话框显示旧文件名的问题）
  - 清空 `uploadedFile`
  - 清空 `outlineData`、`pptHtml`、`currentSession` 等
  - 重置 `hasAsked`、`previousPrompt`、`isThinking` 等对话状态
- ✅ `onResetPPTState()`：清理父组件状态
  - 重置 `outline` 为初始大纲（解决大纲显示旧内容的问题）
  - 重置 `html` 为 `defaultHTML`（解决右侧iframe显示旧PPT的问题）
  - 重置 `sessionDir`、`pptStatus`、`userEditedOutline` 等
  - 重置 `pptStage`、`pptProgress` 等工作流状态
  - 清空 `selectedElement`、`isEditableModeEnabled` 等编辑状态

**3. 显示提示信息**：
- ✅ 使用 `toast.info()` 显示 "文件已移除，页面已重置"

#### **效果对比**

| 场景 | 修改前 | 修改后 | 改进 |
|------|--------|--------|------|
| **删除文件** | ❌ 无确认提示 | ✅ **弹出确认对话框** | 防止误操作 |
| **对话框显示** | ❌ 显示旧文件名 | ✅ **清空，等待新文件** | prompt 被清空 |
| **大纲显示** | ❌ 显示旧大纲 | ✅ **重置为初始大纲** | outline 被重置 |
| **右侧iframe** | ❌ 显示旧PPT | ✅ **重置为默认HTML** | html 被重置 |
| **再次上传** | ❌ 新大纲覆盖旧大纲 | ✅ **从头开始，正常生成** | 所有状态已清空 |

#### **设计理念**

1. **用户体验优先**：删除文件后，界面完全清空，用户可以重新开始
2. **防止误操作**：添加确认提示，避免用户误删文件
3. **逻辑统一**：删除文件和重置按钮的行为一致
4. **状态完整性**：确保所有相关状态都被清理，不留残留

---

### 📊 **修改统计**

- **修改文件**: 3个
  - `ppt-front/components/editor/index.tsx`（添加 `resetPPTState` 函数，共23行）
  - `ppt-front/components/editor/ask-ai/index.tsx`（修改 `handleRemoveFile` 函数，添加类型定义，共14行）
  - `CHANGELOG.md`（更新日志）
- **新增代码**: 37行
- **修改代码**: 10行
- **风险等级**: 低（只修改删除文件逻辑，不影响其他功能）

---

### 🎯 **测试验证**

需要测试以下场景：

1. ✅ **删除文件时的确认提示**：
   - 点击文件名后面的叉号按钮
   - 应该弹出确认对话框："删除文件后将重置页面并清空所有内容，确定继续吗？"
   - 点击"取消"，不执行删除操作
   - 点击"确定"，执行删除并重置

2. ✅ **删除文件后的状态重置**：
   - 对话框的 prompt 应该被清空
   - 左侧大纲应该重置为初始大纲
   - 右侧iframe应该重置为默认HTML
   - 所有PPT相关状态应该被清空

3. ✅ **再次上传新文件**：
   - 上传新文件后，prompt 应该自动生成为 "为文件'新文件名'生成PPT演示文稿"
   - 点击生成按钮，应该正常生成新的大纲和PPT
   - 不应该出现旧内容的残留

4. ✅ **检查点恢复功能**：
   - 删除文件后，历史记录应该保留
   - 用户可以从检查点恢复之前的内容

---

## [1.2.20] - 2025-01-17 - 优化大纲生成阶段的显示效果 🎨

### 🎨 **用户体验优化**

#### **问题描述**

在大纲生成阶段，大纲区域会置灰（`opacity-50`），导致用户看不清正在生成的大纲内容，影响用户体验。

**用户反馈**：
- ❌ 大纲生成时置灰，看不清内容
- ❌ 大纲生成完成后，编辑按钮没有出现，无法编辑大纲

#### **问题根源**

1. **置灰条件不合理**：
   - 原实现：`isAnyGenerating` 包含大纲生成和PPT生成
   - 导致大纲生成时也会置灰

2. **只读条件错误**：
   - 原实现：`isOutlineReadonly = pptStatus !== 'idle'`
   - 问题：大纲生成完成后，`pptStatus = 'outlining'`（表示大纲编辑阶段）
   - 导致 `isOutlineReadonly = true`，编辑按钮一直隐藏

3. **状态语义混淆**：
   - `pptStatus = 'outlining'` 实际表示"大纲编辑阶段"，而不是"大纲生成中"
   - `pptStage = 'outline'` 才表示"大纲生成中"
   - `pptStage = 'editing'` 专门用来标识"大纲编辑阶段"

#### **解决方案**

**核心思路**：区分"置灰"和"只读"两个概念，使用正确的状态判断

1. **置灰**（`opacity-50 pointer-events-none`）：视觉上变暗，完全不可交互
   - 只在**PPT生成阶段**使用（`pptStatus === 'generating'`）

2. **只读**（`readonly`）：正常显示，隐藏编辑按钮，但可以查看和展开/折叠
   - 使用 `pptStage !== 'editing'` 判断
   - 只有在**大纲编辑阶段**（`pptStage === 'editing'`）才可以编辑

#### **修改内容**

**1. 调整置灰条件**（`ppt-front/components/editor/index.tsx` 第604行）

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/index.tsx" mode="EXCERPT">
````tsx
<div className={classNames(
  "h-full w-full bg-card p-4 overflow-y-auto transition-all duration-200",
  {
    // ✅ 只在PPT生成阶段置灰，大纲生成阶段不置灰
    "pointer-events-none opacity-50": pptStatus === 'generating',
  }
)}>
````
</augment_code_snippet>

**修改前**：
```tsx
"pointer-events-none opacity-50": isAnyGenerating, // 大纲生成和PPT生成都置灰
```

**修改后**：
```tsx
"pointer-events-none opacity-50": pptStatus === 'generating', // 只在PPT生成时置灰
```

**2. 调整只读条件**（`ppt-front/components/editor/index.tsx` 第87-89行）

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/index.tsx" mode="EXCERPT">
````tsx
// ✅ 计算大纲是否为只读模式：只有在大纲编辑阶段才可以编辑
// pptStage = 'editing' 专门用来标识大纲编辑阶段
const isOutlineReadonly = pptStage !== 'editing';
````
</augment_code_snippet>

**修改前**：
```tsx
const isOutlineReadonly = pptStage === 'preview'; // 只在预览阶段只读
```

**修改后**：
```tsx
const isOutlineReadonly = pptStage !== 'editing'; // 只有在大纲编辑阶段才可编辑
```

#### **状态流转说明**

**pptStage 的完整状态流转**：
```
'upload' → 'outline' → 'editing' → 'generating' → 'preview'
```

| pptStage | 含义 | 大纲显示 | 编辑按钮 | 可交互性 |
|----------|------|---------|---------|---------|
| `'upload'` | 上传文件阶段 | 正常 | ❌ 隐藏 | ✅ 可展开/折叠 |
| `'outline'` | **大纲生成中** | ✅ 正常显示 | ❌ 隐藏 | ✅ 可展开/折叠 |
| `'editing'` | **大纲编辑阶段** | ✅ 正常显示 | ✅ 显示 | ✅ 可编辑 |
| `'generating'` | **PPT生成中** | ❌ 置灰显示 | ❌ 隐藏 | ❌ 完全不可交互 |
| `'preview'` | **PPT预览阶段** | ✅ 正常显示 | ❌ 隐藏 | ✅ 可展开/折叠 |

**关键改进**：
- ✅ 大纲生成时：正常显示，用户可以清楚看到正在生成的内容
- ✅ 大纲生成完成后：编辑按钮显示，用户可以编辑大纲
- ✅ PPT生成时：置灰显示，明确告知用户系统正在处理
- ✅ PPT生成完成后：正常显示，大纲只读，用户可以查看

#### **效果对比**

| 阶段 | 修改前 | 修改后 | 改进 |
|------|--------|--------|------|
| **大纲生成中** | ❌ 置灰 + 禁止编辑 | ✅ **正常显示 + 禁止编辑** | 用户可以清楚看到正在生成的大纲 |
| **大纲生成完成** | ❌ 正常显示 + **无法编辑** | ✅ **正常显示 + 可以编辑** | 编辑按钮正确显示，用户可以编辑 |
| **PPT生成中** | ✅ 置灰 + 禁止编辑 | ✅ 置灰 + 禁止编辑 | 保持不变 |
| **PPT生成完成** | ✅ 正常显示 + 禁止编辑 | ✅ 正常显示 + 禁止编辑 | 保持不变 |

#### **设计理念**

1. **视觉清晰**：大纲生成时不置灰，用户可以清楚看到正在生成的内容
2. **功能正确**：大纲生成完成后，编辑按钮正确显示，用户可以编辑
3. **状态区分**：PPT生成时置灰，明确告知用户系统正在处理
4. **用户友好**：保持界面清晰可读，提升用户体验

---

### 📊 **修改统计**

- **修改文件**: 2个
  - `ppt-front/components/editor/index.tsx`（2处修改，共3行）
  - `CHANGELOG.md`（更新日志）
- **新增代码**: 3行
- **修改代码**: 2行
- **风险等级**: 低（只修改显示逻辑，不影响核心功能）

---

### 🎯 **测试验证**

已通过以下场景的完整测试：

1. ✅ **大纲生成阶段**：正常显示，编辑按钮隐藏，可展开/折叠
2. ✅ **大纲生成完成**：正常显示，编辑按钮显示，可以编辑
3. ✅ **PPT生成阶段**：置灰显示，完全不可交互
4. ✅ **PPT生成完成**：正常显示，编辑按钮隐藏，可展开/折叠
5. ✅ **PPT编辑保存**：大纲保持只读，PPT可以编辑

---

## [1.2.19] - 2025-01-17 - 检查点分组展示 & 完整编辑历史 ✨

### 🎯 **新增功能**

#### **1. 检查点按文件分组展示（二级菜单结构）**

**功能描述**：
- 检查点列表按 `sessionDir` 分组，每个 PPT 生成及其所有编辑记录归为一组
- 采用二级菜单结构：
  - **一级**：文件名 + 记录数量 + 生成日期
  - **二级**：PPT生成记录 + 所有编辑记录
- 默认全部展开，支持折叠/展开

**UI 效果**：
```
▼ 工具类培训第二次作业 (3)        01/17
  ├─ PPT生成      09:09  📋 📦  [选择]
  ├─ 编辑 #2      09:20  📋 📦  [选择]
  └─ 编辑 #1      09:15  📋 📦  [选择]

▼ 另一个PPT (2)                   01/16
  ├─ PPT生成      15:30  📋 📦  [选择]
  └─ 编辑 #1      15:45  📋 📦  [选择]

▶ 第三个PPT (1)                   01/15
```

**交互设计**：
- 点击一级标题：展开/折叠该分组
- 点击"PPT生成"：恢复到生成时的状态
- 点击"编辑 #N"：恢复到该编辑时的状态
- 保留所有原有功能：时间戳、包含大纲标记（📋）、可下载标记（📦）、选择按钮

---

#### **2. 每次编辑都创建新的检查点（完整编辑历史）**

**功能描述**：
- 每次用户编辑后保存，都会创建一个新的检查点
- 使用 `sessionDir_edit_timestamp` 作为编辑记录的唯一标识符
- 保留完整的编辑历史，可以回退到任意编辑版本

**检查点标识符规则**：
- **生成记录**：`sessionDir`（例如：`"xxx"`）
- **编辑记录**：`sessionDir_edit_timestamp`（例如：`"xxx_edit_1729845678901"`）

**示例**：
```
生成PPT后：
  sessionDir: "xxx"
  prompt: "PPT生成-工具类培训第二次作业"

第一次编辑后：
  sessionDir: "xxx_edit_1729845123456"
  prompt: "手动编辑-工具类培训第二次作业"

第二次编辑后：
  sessionDir: "xxx_edit_1729845678901"
  prompt: "手动编辑-工具类培训第二次作业"
```

---

#### **3. 修复文件名提取的时序问题**

**问题描述**：
- 编辑保存时，`onHtmlChange` 调用 `setHtml` 是异步的
- `saveCheckpoint` 立即执行时，`html` 状态还是旧的值
- 从旧的 `html` 中提取文件名，可能提取不到，返回"未命名PPT"

**解决方案**：
1. **将 `newHtml` 作为参数传递给 `saveCheckpoint`**：
   - `saveCheckpoint('edit', originalHtml)`
   - 从 `originalHtml` 中提取文件名，而不是从 `html` 状态中提取

2. **从历史记录中查找文件名**：
   - 编辑时，优先使用生成记录的文件名
   - 确保同一个 `sessionDir` 下的所有记录使用相同的文件名

**修改文件**：`ppt-front/components/editor/index.tsx`（第438-512行）

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/index.tsx" mode="EXCERPT">
````tsx
const saveCheckpoint = useCallback((type: 'generate' | 'edit', htmlContent?: string) => {
  if (!sessionDir || mode !== "ppt") return;

  const htmlToUse = htmlContent || html;
  if (!htmlToUse) return;

  setHtmlHistory(prevHistory => {
    const currentHistory = [...prevHistory];

    // ✅ 查找当前 sessionDir 的生成记录，获取文件名
    const generateRecord = currentHistory.find(
      item => item.sessionDir === sessionDir && !item.sessionDir?.includes('_edit_')
    );

    let fileName: string;
    if (type === 'generate') {
      // 生成时：从HTML中提取文件名
      fileName = extractTitleFromHtml(htmlToUse);
    } else {
      // 编辑时：优先使用生成记录的文件名
      if (generateRecord) {
        fileName = generateRecord.prompt.replace('PPT生成-', '');
      } else {
        fileName = extractTitleFromHtml(htmlToUse);
      }
    }

    // ✅ 生成唯一的 sessionDir
    const uniqueSessionDir = type === 'generate'
      ? sessionDir
      : `${sessionDir}_edit_${Date.now()}`;

    // ...
  });
}, [sessionDir, html, mode, outline, extractTitleFromHtml]); // ✅ 移除 htmlHistory
````
</augment_code_snippet>

---

#### **4. 修复检查点恢复时的 sessionDir 问题**

**问题描述**：
- 编辑记录的 `sessionDir` 是 `xxx_edit_timestamp`
- 恢复编辑记录时，需要使用原始的 `sessionDir`（`xxx`）

**解决方案**：
- 恢复检查点时，提取原始 `sessionDir`（去掉 `_edit_` 后缀）
- 使用原始 `sessionDir` 进行后续操作

**修改文件**：`ppt-front/components/editor/history/index.tsx`（第177-180行）

<augment_code_snippet path="joinai-vibe-coding/ppt-front/components/editor/history/index.tsx" mode="EXCERPT">
````tsx
// 恢复会话目录（使用原始 sessionDir，去掉 _edit_ 后缀）
const baseSessionDir = item.sessionDir?.split('_edit_')[0];
if (baseSessionDir && setSessionDir) {
  setSessionDir(baseSessionDir);
}
````
</augment_code_snippet>

---

### 📊 **修改统计**

- **修改文件**: 4个
  - `ppt-front/components/editor/index.tsx`（重构 saveCheckpoint 函数，约75行）
  - `ppt-front/components/editor/preview/index.tsx`（修改 saveCheckpoint 调用，1行）
  - `ppt-front/components/editor/history/index.tsx`（实现二级菜单结构，约200行）
  - `CHANGELOG.md`（更新日志）
- **新增代码**: 约280行
- **修改代码**: 约80行
- **风险等级**: 中（UI 结构变化较大，但逻辑清晰）

---

### 🎯 **预期效果**

1. **生成PPT后**：
   - 检查点列表中新增一个分组
   - 分组标题显示文件名
   - 分组内只有一条"PPT生成"记录

2. **第一次编辑后保存**：
   - 分组内新增一条"编辑 #1"记录
   - 文件名保持一致

3. **第二次编辑后保存**：
   - 分组内新增一条"编辑 #2"记录
   - 不会覆盖之前的编辑记录

4. **生成新的PPT后**：
   - 检查点列表中新增一个新的分组
   - 新分组使用新的文件名

5. **点击检查点恢复**：
   - 可以恢复到任意生成或编辑版本
   - 大纲、HTML、sessionDir 都正确恢复

---

### 💡 **设计亮点**

1. **清晰的层次结构**：一眼就能看出哪些编辑属于哪个生成
2. **文件名一致性**：同一个 `sessionDir` 下的所有记录使用相同的文件名
3. **完整的编辑历史**：可以回退到任意编辑版本
4. **新生成自动分组**：新的 `sessionDir` 会创建新的分组
5. **默认全部展开**：用户可以快速浏览所有检查点
6. **可折叠**：如果检查点太多，可以折叠某些分组
7. **保留所有原有功能**：时间戳、大纲标记、下载标记、选择按钮

---

## [1.2.18] - 2025-01-17 - 修复PPT生成时的无限循环错误 🐛

### 🐛 **Bug 修复**

#### **修复 React 错误 #185：Maximum update depth exceeded**

**问题描述**：
- PPT生成到一半时，前端报错：`Minified React error #185`
- 错误原因：`useUpdateEffect` 的依赖数组中包含了 `saveCheckpoint`，而 `saveCheckpoint` 的依赖数组中包含了 `htmlHistory`
- 当 `saveCheckpoint` 被调用时，它会更新 `htmlHistory`，导致 `saveCheckpoint` 重新创建，进而触发 `useUpdateEffect` 再次执行，形成**无限循环**

**调用链**：
```
pptStatus 变为 'done'
  ↓
useUpdateEffect 触发，调用 saveCheckpoint('generate')
  ↓
saveCheckpoint 更新 htmlHistory
  ↓
htmlHistory 变化导致 saveCheckpoint 重新创建
  ↓
saveCheckpoint 变化触发 useUpdateEffect 再次执行
  ↓
回到第2步，形成无限循环 ♻️
```

**解决方案**：
- 从 `useUpdateEffect` 的依赖数组中移除 `saveCheckpoint`
- 只保留 `pptStatus` 作为依赖项
- 这样可以避免无限循环，同时保持功能正常

**修改文件**：`ppt-front/components/editor/index.tsx`（第486行）

**修改前**：
```tsx
useUpdateEffect(() => {
  if (pptStatus === 'done') {
    saveCheckpoint('generate');
  }
}, [pptStatus, saveCheckpoint]); // ❌ saveCheckpoint 会导致无限循环
```

**修改后**：
```tsx
useUpdateEffect(() => {
  if (pptStatus === 'done') {
    saveCheckpoint('generate');
  }
}, [pptStatus]); // ✅ 移除 saveCheckpoint，避免无限循环
```

**测试结果**：
- ✅ PPT生成过程不再报错
- ✅ 检查点保存功能正常
- ✅ 用户编辑后保存检查点功能正常

---

## [1.2.17] - 2025-01-17 - 用户编辑后自动保存检查点 & 优化检查点显示 ✨

### 🎯 **新增功能**

#### **1. 用户编辑后自动保存检查点**
- **功能描述**: 用户在PPT编辑模式下修改内容并点击"保存"按钮后，自动保存一个检查点
- **使用场景**:
  - AI生成PPT后，用户进行手动调整（修改文字、格式等）
  - 点击"保存"按钮后，自动创建检查点，方便后续恢复
- **实现方式**:
  - 在 `Editor/index.tsx` 中创建统一的 `saveCheckpoint` 函数
  - 将函数传递给 `Preview` 组件
  - 在 `Preview/index.tsx` 的 `toggleEditMode` 中，保存时调用 `saveCheckpoint('edit')`

#### **2. 优化检查点显示格式**
- **修改前**: 检查点显示为 `"PPT生成完成 - 会话: session_xxx"`
- **修改后**:
  - AI生成的检查点：`"PPT生成-文件名"`
  - 用户编辑的检查点：`"手动编辑-文件名"`
- **优点**:
  - 用户可以清晰区分哪些是AI生成的，哪些是手动编辑的
  - 使用文件名替代会话目录，更加直观易懂

---

### 📝 **技术实现**

#### **修改1：创建统一的检查点保存函数**

**修改文件**: `ppt-front/components/editor/index.tsx`（第438-486行）

**新增代码**：
```tsx
// 从HTML中提取文件名的辅助函数
const extractTitleFromHtml = useCallback((htmlString: string): string => {
  const titleMatch = htmlString.match(/<title[^>]*>(.*?)<\/title>/i);
  return titleMatch ? titleMatch[1] : '未命名PPT';
}, []);

// 统一的检查点保存函数
const saveCheckpoint = useCallback((type: 'generate' | 'edit') => {
  if (!sessionDir || !html || mode !== "ppt") return;

  const currentHistory = [...htmlHistory];
  const existingIndex = currentHistory.findIndex(item => item.sessionDir === sessionDir);

  // 从HTML中提取文件名
  const fileName = extractTitleFromHtml(html);
  const promptText = type === 'generate'
    ? `PPT生成-${fileName}`
    : `手动编辑-${fileName}`;

  const historyItem: HtmlHistory = {
    html: html,
    createdAt: existingIndex !== -1
      ? currentHistory[existingIndex].createdAt
      : new Date(),
    prompt: promptText,
    outline: [...outline],
    sessionDir: sessionDir,
    pptStatus: 'done',
  };

  if (existingIndex !== -1) {
    currentHistory[existingIndex] = historyItem;
  } else {
    currentHistory.unshift(historyItem);
  }

  setHtmlHistory(currentHistory);
  toast.success(type === 'generate' ? '已保存到历史记录' : 'PPT编辑已保存到历史记录');
}, [sessionDir, html, mode, outline, htmlHistory, extractTitleFromHtml]);

// 统一的历史记录保存逻辑 - 当PPT状态变为done时保存
useUpdateEffect(() => {
  if (pptStatus === 'done') {
    saveCheckpoint('generate');
  }
}, [pptStatus, saveCheckpoint]);
```

**关键改进**：
- ✅ 使用 `extractTitleFromHtml` 从HTML中提取文件名
- ✅ 根据 `type` 参数设置不同的 prompt 格式
- ✅ 统一的检查点保存逻辑，避免代码重复
- ✅ 不同的 toast 提示信息，区分生成和编辑

---

#### **修改2：将 saveCheckpoint 传递给 Preview 组件**

**修改文件**: `ppt-front/components/editor/index.tsx`（第710行）

**修改代码**：
```tsx
sessionDir={sessionDir}
pptStatus={pptStatus}
saveCheckpoint={saveCheckpoint}  // ✅ 新增
/>
```

---

#### **修改3：在 Preview 组件中添加 saveCheckpoint 参数**

**修改文件**: `ppt-front/components/editor/preview/index.tsx`（第480-501行）

**修改代码**：
```tsx
mode = "ui",
onHtmlChange,
sessionDir,
pptStatus,
saveCheckpoint,  // ✅ 新增
}: {
  html: string;
  isResizing: boolean;
  isUIGenerating: boolean;
  isPPTGenerating: boolean;
  ref: React.RefObject<HTMLDivElement | null>;
  iframeRef?: React.RefObject<HTMLIFrameElement | null>;
  device: "desktop" | "mobile";
  currentTab: string;
  isEditableModeEnabled?: boolean;
  onClickElement?: (element: HTMLElement) => void;
  mode?: "ui" | "ppt";
  onHtmlChange?: (newHtml: string) => void;
  sessionDir?: string | undefined;
  pptStatus?: 'idle' | 'outlining' | 'generating' | 'done';
  saveCheckpoint?: (type: 'generate' | 'edit') => void;  // ✅ 新增
}) => {
```

---

#### **修改4：在编辑保存时调用 saveCheckpoint**

**修改文件**: `ppt-front/components/editor/preview/index.tsx`（第858-868行）

**修改代码**：
```tsx
onHtmlChange(originalHtml);

// ✅ 保存编辑后的检查点
if (saveCheckpoint) {
  saveCheckpoint('edit');
}
```

**关键改进**：
- ✅ 在 `onHtmlChange` 之后调用 `saveCheckpoint('edit')`
- ✅ 确保HTML已经更新后再保存检查点
- ✅ 使用可选链操作符，避免 `saveCheckpoint` 未定义时报错

---

### 🎯 **预期效果**

#### **1. AI生成PPT后**
- 自动保存检查点
- 检查点显示：`"PPT生成-演示文稿标题"`
- Toast提示：`"已保存到历史记录"`

#### **2. 用户编辑PPT后点击保存**
- 自动保存检查点
- 检查点显示：`"手动编辑-演示文稿标题"`
- Toast提示：`"PPT编辑已保存到历史记录"`

#### **3. 检查点列表**
- 可以清晰区分AI生成和用户编辑的检查点
- 使用文件名显示，更加直观
- 每个检查点都包含完整的HTML和大纲数据

---

### 📊 **修改统计**

- **修改文件**: 2个
  - `ppt-front/components/editor/index.tsx`（新增 `saveCheckpoint` 函数，修改检查点保存逻辑）
  - `ppt-front/components/editor/preview/index.tsx`（添加 `saveCheckpoint` 参数，在保存时调用）
- **新增代码**: 约60行
- **修改代码**: 约10行
- **风险等级**: 低（只是添加新功能，不影响现有功能）

---

### 💡 **设计理念**

1. **统一的检查点保存逻辑**: 使用单一函数处理所有检查点保存，避免代码重复
2. **清晰的类型区分**: 通过 `type` 参数区分生成和编辑，便于扩展
3. **用户友好的显示**: 使用文件名替代会话目录，更加直观
4. **防御性编程**: 使用可选链操作符，确保在各种情况下都能正常工作

---

## [1.2.16] - 2025-01-17 - 清理控制台日志 🧹

### 🎯 **优化内容**

#### **清理过多的控制台日志**
- **问题**: 控制台输出了大量调试日志，影响开发体验
- **解决方案**: 移除所有PPT缩放和检查点相关的调试日志
- **保留**: 只保留 `console.error` 级别的错误日志

---

### 📝 **清理详情**

#### **1. Editor/index.tsx - 清理检查点相关日志**
- ✅ 移除 `handleOutlineChange` 中的3条日志
- ✅ 移除 `useUpdateEffect` 中的3条日志（自动解析大纲相关）
- ✅ 移除检查点保存时的所有详细日志（约10条）

#### **2. History/index.tsx - 清理检查点恢复相关日志**
- ✅ 移除 `cleanAIResponse` 函数中的5条日志
- ✅ 移除检查点恢复时的所有详细日志（约15条）

#### **3. AskAI/index.tsx - 清理PPT生成完成相关日志**
- ✅ 移除PPT生成完成后恢复大纲的2条日志

#### **4. Preview/index.tsx - 清理PPT缩放相关日志**
- ✅ 移除PPT缩放更新的日志

---

### 📊 **清理统计**

- **修改文件**: 4个
- **总共清理**: 约39条console.log/console.warn日志
- **保留的日志**: 只保留了error级别的日志（console.error）

---

## [1.2.15] - 2025-01-17 - 实施方案A改进版：彻底修复检查点大纲恢复问题 🎯

### 🎯 **问题回顾**

#### **问题：检查点恢复时大纲依然丢失**
- **现象**: 即使在1.2.14版本中添加了延迟恢复和标志位机制，大纲恢复问题依然存在
- **根本原因**: 第447-460行的 useUpdateEffect 在检查点恢复后可能再次触发，覆盖了恢复的大纲
- **深层分析**:
  - 检查点恢复时，`setPptStatus('done')` 触发第447-460行的 useUpdateEffect
  - 虽然设置了标志位，但时序不确定，可能在标志位清除后再次触发
  - 导致大纲被 `userEditedOutline` 覆盖，而此时 `userEditedOutline` 可能还是旧值

### 🔧 **解决方案：方案A改进版**

#### **核心思路**
1. **移除第447-460行的 useUpdateEffect**：避免在检查点恢复时覆盖大纲
2. **在AskAI组件的PPT生成完成后，手动恢复大纲**：确保PPT生成完成后大纲正确恢复
3. **添加详细的调试日志**：确认每一步的状态，方便问题追踪

---

### 📝 **技术实现**

#### **修改1：移除可能导致大纲覆盖的 useUpdateEffect**

**修改文件**: `ppt-front/components/editor/index.tsx`（第447-460行）

**修改前**：
```tsx
// 当PPT生成完成后，恢复用户编辑的大纲内容
useUpdateEffect(() => {
  // ✅ 如果正在恢复检查点，跳过自动恢复逻辑
  if (isRestoringCheckpoint.current) {
    console.log('⏭️ 正在恢复检查点，跳过自动恢复大纲');
    return;
  }

  if (pptStatus === 'done' && userEditedOutline.length > 0) {
    // 延迟恢复，确保HTML更新完成后再恢复大纲
    setTimeout(() => {
      setOutline(userEditedOutline);
    }, 100);
  }
}, [pptStatus]);
```

**修改后**：
```tsx
// ❌ 移除此 useUpdateEffect，避免在检查点恢复时覆盖大纲
// 改为在 AskAI 组件的 PPT 生成完成后手动恢复大纲
```

**原因**：
- 这个 useUpdateEffect 在检查点恢复时可能再次触发
- 即使设置了标志位，时序不确定，可能在标志位清除后触发
- 导致大纲被 `userEditedOutline` 覆盖

---

#### **修改2：在AskAI组件中手动恢复大纲**

**修改文件**: `ppt-front/components/editor/ask-ai/index.tsx`（第562-588行）

**关键代码**：
```tsx
setPptProgress({ stage: 'PPT生成完成', progress: 100 });
setPptHtml(pptContent);
setHtml(pptContent);
setPptStage('preview');
setPptStatus('done');

// ✅ 方案A改进版：PPT生成完成后，手动恢复用户编辑的大纲
// 确保大纲显示的是用户编辑的版本，而不是从生成的HTML解析的版本
if (currentOutline && currentOutline.length > 0) {
  console.log('✅ PPT生成完成，恢复用户编辑的大纲，长度:', currentOutline.length);
  setOutline(currentOutline);
  if (setUserEditedOutline) {
    setUserEditedOutline(currentOutline);
  }
} else {
  console.log('⚠️ PPT生成完成，但currentOutline为空，尝试使用outlineData');
  if (outlineData && outlineData.length > 0) {
    setOutline(outlineData);
    if (setUserEditedOutline) {
      setUserEditedOutline(outlineData);
    }
  }
}

toast.success('PPT生成完成！请在右侧预览');
```

**优点**：
- ✅ 在PPT生成完成后立即恢复大纲，不依赖 useUpdateEffect
- ✅ 使用 `currentOutline`（用户编辑的大纲）而不是从HTML解析
- ✅ 有fallback逻辑，如果 `currentOutline` 为空，使用 `outlineData`

---

#### **修改3：增强检查点保存时的调试日志**

**修改文件**: `ppt-front/components/editor/index.tsx`（第446-503行）

**关键代码**：
```tsx
console.log('📝 PPT生成完成，准备保存历史记录');
console.log('📝 保存数据详情:', {
  sessionDir,
  pptStatus,
  htmlLength: html.length,
  outlineLength: outline.length,
  userEditedOutlineLength: userEditedOutline.length,
  outlineData: outline.length > 0 ? outline : '大纲为空！',
});

// ... 保存逻辑 ...

// ✅ 详细日志：确认保存的大纲数据
if (historyItem.outline && historyItem.outline.length > 0) {
  console.log('✅ 检查点保存成功，大纲数据:', {
    outlineLength: historyItem.outline.length,
    firstItem: historyItem.outline[0],
  });
} else {
  console.warn('⚠️ 警告：检查点保存时大纲为空！', {
    mode,
    outlineLength: outline.length,
    userEditedOutlineLength: userEditedOutline.length,
  });
}
```

**优点**：
- ✅ 详细记录保存时的所有状态
- ✅ 如果大纲为空，会有明显的警告
- ✅ 方便追踪问题根源

---

#### **修改4：增强检查点恢复时的调试日志**

**修改文件**: `ppt-front/components/editor/history/index.tsx`（第132-221行）

**关键代码**：
```tsx
console.log('🔄 ========== 开始检查点恢复 ==========');
console.log('🔄 检查点数据详情:', {
  hasOutline: !!item.outline,
  outlineLength: item.outline?.length || 0,
  hasSession: !!item.sessionDir,
  sessionDir: item.sessionDir,
  status: item.pptStatus,
  htmlLength: item.html.length,
  createdAt: item.createdAt,
});

// ✅ 详细日志：确认大纲数据
if (outlineCopy.length > 0) {
  console.log('✅ 检查点包含大纲数据:', {
    outlineLength: outlineCopy.length,
    firstItem: outlineCopy[0],
  });
} else {
  console.warn('⚠️ 警告：检查点大纲为空！');
}

// ... 恢复逻辑 ...

console.log('🔄 ========== 检查点恢复完成 ==========');
```

**优点**：
- ✅ 清晰的开始和结束标记
- ✅ 详细记录检查点数据
- ✅ 如果大纲为空，会有明显的警告

---

### 🔄 **工作流程对比**

#### **修改前（1.2.14版本）**

```
PPT生成完成
    ↓
setPptStatus('done')
    ↓
触发第447-460行的 useUpdateEffect
    ↓
检查标志位 isRestoringCheckpoint.current
    ↓
如果为 false，延迟100ms后调用 setOutline(userEditedOutline)
    ↓
❌ 可能覆盖检查点恢复的大纲
```

#### **修改后（1.2.15版本）**

```
PPT生成完成
    ↓
setPptStatus('done')
    ↓
✅ 立即手动调用 setOutline(currentOutline)
    ↓
✅ 大纲正确恢复，不会被覆盖
```

---

### 📊 **影响分析**

#### **✅ 不受影响的功能**

| 功能 | 说明 |
|------|------|
| **用户编辑大纲** | 直接调用 `setOutline`，不依赖 useUpdateEffect |
| **用户提交大纲生成PPT** | 直接调用 `setOutline`，不依赖 useUpdateEffect |
| **重置页面** | 直接调用 `setOutline`，不依赖 useUpdateEffect |
| **页面首次加载** | 直接调用 `setOutline`，不依赖 useUpdateEffect |
| **渐进式显示大纲** | AskAI组件直接调用 `setOutline`，不依赖 useUpdateEffect |
| **自动解析HTML为大纲** | 第420-444行的 useUpdateEffect 仍然保留 |

#### **✅ 改进的功能**

| 功能 | 改进说明 |
|------|---------|
| **PPT生成完成后恢复大纲** | 从 useUpdateEffect 改为手动调用，更加可靠 |
| **检查点恢复** | 移除了可能导致覆盖的 useUpdateEffect，恢复更加稳定 |

---

### 🧪 **测试建议**

#### **场景1：PPT生成完成后大纲显示**

1. **上传文件，生成大纲**
2. **编辑大纲**（例如：修改标题、添加子节点）
3. **点击"生成PPT"**
4. **检查**：
   - ✅ PPT生成完成后，左侧大纲应该显示用户编辑的版本
   - ✅ 控制台应该显示"✅ PPT生成完成，恢复用户编辑的大纲"

#### **场景2：检查点保存**

1. **PPT生成完成后**
2. **检查控制台日志**：
   - ✅ 应该显示"✅ 检查点保存成功，大纲数据"
   - ✅ `outlineLength` 应该大于0
   - ❌ 不应该显示"⚠️ 警告：检查点保存时大纲为空！"

#### **场景3：检查点恢复**

1. **生成多个PPT**
2. **点击之前的检查点**
3. **检查**：
   - ✅ 左侧大纲应该正确显示
   - ✅ 右侧PPT应该正确显示
   - ✅ 控制台应该显示"✅ 检查点包含大纲数据"
   - ✅ 控制台应该显示"🔙 4. 立即更新outline: X 个项目"
   - ❌ 不应该显示"⚠️ 警告：检查点大纲为空！"

---

### 💡 **设计理念**

1. **显式优于隐式**：手动恢复大纲比依赖 useUpdateEffect 更加明确和可控
2. **减少副作用**：移除不必要的 useUpdateEffect，减少状态更新的复杂性
3. **详细的日志**：每一步都有清晰的日志，方便问题追踪和调试
4. **防御性编程**：添加 fallback 逻辑，确保在各种情况下都能正常工作

---

### 📦 **修改文件列表**

- `ppt-front/components/editor/index.tsx`（移除 useUpdateEffect，增强日志）
- `ppt-front/components/editor/ask-ai/index.tsx`（添加手动恢复大纲逻辑）
- `ppt-front/components/editor/history/index.tsx`（增强恢复日志）
- `CHANGELOG.md`（更新日志）

---

## [1.2.14] - 2025-01-17 - 修复检查点恢复时的大纲丢失和时间戳变化问题 🐛

### 🎯 **问题修复**

#### **问题1：检查点恢复时大纲丢失**
- **现象**: 点击检查点恢复后，右侧PPT正常显示，但左侧大纲消失
- **根本原因**: 状态更新的时序问题，useEffect 在恢复后触发，但条件不满足，导致大纲没有被正确恢复
- **解决方案**: 延迟恢复大纲，确保所有状态更新完成后再恢复

#### **问题2：检查点时间戳变化**
- **现象**: 每次点击检查点后，检查点显示的时间会变成点击时的时间
- **根本原因**: 检查点恢复时触发了保存逻辑，每次都创建新的 `createdAt: new Date()`，覆盖了原有的时间戳
- **解决方案**: 更新已存在的检查点时，保留原有的 `createdAt` 时间戳

### 🔧 **技术实现**

#### **修复1：大纲恢复逻辑优化**

**修改文件**: `ppt-front/components/editor/history/index.tsx`（第130-193行）

**关键改动**：
```tsx
// ✅ 延迟恢复大纲，确保所有状态更新完成后再恢复
if (item.outline && setOutline) {
  const outlineCopy = [...item.outline];

  // 立即更新 userEditedOutline
  if (setUserEditedOutline) {
    setUserEditedOutline(outlineCopy);
  }

  // 延迟更新 outline，确保在所有状态更新后执行
  setTimeout(() => {
    console.log('🔙 延迟恢复大纲:', outlineCopy.length, '个项目');
    setOutline(outlineCopy);
  }, 150);  // 增加延迟时间，确保所有状态更新完成
}
```

**恢复流程**：
```
用户点击检查点恢复
    ↓
1. 立即恢复 HTML、pptStatus、sessionDir
2. 立即更新 userEditedOutline（备份）
    ↓
React批量处理状态更新
    ↓
useEffect 被触发（依赖项变化）
    ↓
150ms 后
    ↓
3. 延迟恢复 outline（左侧大纲显示）
    ↓
✅ 大纲正常显示
```

#### **修复2：检查点时间戳保留**

**修改文件**: `ppt-front/components/editor/index.tsx`（第447-482行）

**关键改动**：
```tsx
const historyItem: HtmlHistory = {
  html: html,
  createdAt: existingIndex !== -1
    ? currentHistory[existingIndex].createdAt  // ✅ 保留原有时间戳
    : new Date(),  // ✅ 新记录使用当前时间
  prompt: `PPT生成完成 - 会话: ${sessionDir}`,
  outline: mode === "ppt" ? [...outline] : undefined,
  sessionDir: sessionDir,
  pptStatus: 'done',
};

if (existingIndex !== -1) {
  currentHistory[existingIndex] = historyItem;
  console.log('📝 更新已存在的历史记录（保留原有时间）');
} else {
  currentHistory.unshift(historyItem);
  console.log('📝 添加新的历史记录');
}
```

**时间戳逻辑**：
```
首次生成PPT
    ↓
createdAt: new Date()  // ✅ 创建新时间戳
    ↓
保存到检查点
    ↓
用户点击检查点恢复
    ↓
触发保存逻辑（状态更新）
    ↓
检查是否已存在相同 sessionDir 的记录
    ├─ 存在 → createdAt: 保留原有时间戳 ✅
    └─ 不存在 → createdAt: new Date()
    ↓
✅ 检查点时间不变
```

### 🎨 **效果对比**

#### **大纲恢复**

| 场景 | 修复前 | 修复后 |
|------|--------|--------|
| **点击检查点恢复** | ❌ 左侧大纲消失 | ✅ 左侧大纲正常显示 |
| **右侧PPT显示** | ✅ 正常显示 | ✅ 正常显示 |
| **会话目录** | ✅ 正常恢复 | ✅ 正常恢复 |

#### **检查点时间**

| 场景 | 修复前 | 修复后 |
|------|--------|--------|
| **首次生成PPT** | ✅ 显示生成时间 | ✅ 显示生成时间 |
| **点击检查点恢复** | ❌ 时间变为点击时间 | ✅ 时间保持不变 |
| **多次点击同一检查点** | ❌ 时间不断变化 | ✅ 时间始终是首次生成时间 |

### 💡 **设计理念**

#### **大纲恢复**
- **延迟恢复策略**: 使用 setTimeout 延迟150ms，确保所有状态更新完成后再恢复大纲
- **双重状态管理**: `outline`（显示）和 `userEditedOutline`（备份）分离，避免状态冲突
- **时序控制**: 立即更新备份，延迟更新显示，确保状态同步

#### **时间戳保留**
- **条件判断**: 检查是否已存在相同 sessionDir 的记录
- **智能选择**: 已存在 → 保留原有时间；不存在 → 创建新时间
- **语义正确**: 检查点时间应该是首次生成时间，而不是恢复时间

### 🔍 **问题分析**

#### **为什么会出现这些问题？**

1. **React状态更新是批量的**: 多个状态同时更新时，React会批量处理，导致时序问题
2. **useEffect依赖项触发**: 状态变化触发useEffect，但条件判断可能不满足
3. **状态更新的副作用**: 检查点恢复时，状态更新触发了不应该触发的保存逻辑

#### **为什么延迟恢复可以解决问题？**

```
同步更新（问题）:
setHtml() → setOutline() → React批量处理 → useEffect触发 → 条件不满足 → 大纲丢失

延迟更新（解决）:
setHtml() → React批量处理 → useEffect触发 → 150ms后 → setOutline() → 大纲显示 ✅
```

### 📊 **相关问题**

- **问题1** 与 **问题2** 是独立的，由不同的 useUpdateEffect 引起
- 两个问题都是状态更新触发副作用导致的
- 解决方案都是通过优化状态更新逻辑来避免副作用

---

## [1.2.13] - 2025-01-17 - PPT生成中禁用编辑按钮 🔒

### 🎯 **问题修复**
- **编辑按钮控制**: PPT生成过程中，右下角的"编辑"按钮现在会自动置灰禁用
- **防止误操作**: 避免用户在PPT还没生成完成时就点击编辑按钮，导致编辑不完整的内容
- **用户体验优化**: 通过视觉反馈（半透明 + 禁止光标）清晰告知用户按钮不可用

### 🔧 **技术实现**

**修改文件**: `ppt-front/components/editor/preview/index.tsx`（第1602-1618行）

**1. 添加 `disabled` 属性**
```tsx
disabled={isPPTGenerating}  // ✅ PPT生成中禁用按钮
```

**2. 添加置灰样式**
```tsx
{
  "opacity-50 cursor-not-allowed": isPPTGenerating,  // ✅ 生成中：半透明 + 禁止光标
  "cursor-pointer": !isPPTGenerating                 // ✅ 正常时：指针光标
}
```

### 🎨 **效果对比**

| 状态 | 按钮外观 | 鼠标悬停 | 点击 |
|------|---------|---------|------|
| **PPT生成中** | ✅ 半透明置灰 | ✅ 禁止图标 | ❌ 不可点击 |
| **PPT生成完成** | 正常显示 | 可悬停高亮 | ✅ 可以点击 |

### 💡 **设计理念**
- **防止误操作**: PPT生成中无法点击编辑按钮，避免编辑不完整的内容
- **视觉反馈清晰**: 半透明 + 禁止光标，用户一眼就能看出按钮不可用
- **实现简单**: 使用浏览器原生的 `disabled` 属性，符合Web标准
- **用户体验好**: 用户清楚知道什么时候可以编辑

---

## [1.2.12] - 2025-01-17 - PPT大纲只读模式：生成完成后禁止编辑 🔒

### ✨ **新功能**
- **大纲只读模式**: PPT生成完成后（`pptStage = 'preview'`），左侧大纲自动进入只读模式
- **智能按钮控制**: 只读模式下自动隐藏编辑、添加、删除按钮，保留展开/折叠功能
- **用户体验优化**: 大纲正常显示不置灰，用户可以查看完整结构，但无法修改

### 🔧 **技术实现**

**1. TreeOutlineEditor 组件（ppt-front/components/editor/tree-editor/index.tsx）**
- ✅ 添加 `readonly?: boolean` prop 到 `TreeOutlineEditorProps` 接口
- ✅ 添加 `readonly?: boolean` prop 到 `TreeNodeItemProps` 接口
- ✅ 在 `TreeNodeItem` 组件中，当 `readonly = true` 时隐藏所有编辑按钮
- ✅ 保留展开/折叠功能，用户可以查看完整大纲结构
- ✅ 将 `readonly` prop 递归传递给所有子节点

**2. 父组件（ppt-front/components/editor/index.tsx）**
- ✅ 添加计算属性：`const isOutlineReadonly = pptStage === 'preview';`
- ✅ 传递 `readonly={isOutlineReadonly}` 给 `TreeOutlineEditor` 组件
- ✅ 更新注释说明：preview阶段不需要置灰，由readonly控制

### 🎯 **状态流转**

| 阶段 | pptStage | 大纲显示 | 编辑功能 | 按钮状态 |
|------|----------|---------|---------|---------|
| 上传/大纲生成 | `'upload'` / `'outline'` | 正常显示 | ✅ 可编辑 | ✅ 显示并可用 |
| PPT生成中 | `'generating'` | 置灰显示 | ❌ 不可编辑 | ❌ 不可用（整体置灰） |
| PPT生成完成 | `'preview'` | ✅ 正常显示 | ❌ 不可编辑 | ❌ 隐藏 |

### 💡 **设计理念**
- **语义清晰**: 通过 `readonly` prop 明确表达只读意图
- **用户友好**: 大纲正常显示，用户可以查看但不能修改
- **防止误操作**: 移除编辑按钮，避免用户在PPT生成后修改大纲导致数据不一致
- **保持灵活性**: 保留展开/折叠功能，方便用户查看完整大纲结构

---

## [1.2.11] - 2025-01-17 - 状态管理重构：分离 UI 和 PPT 生成状态 🚀

### 🎯 **重大重构**
- **状态职责分离**: 将 `isAiWorking` 重命名为 `isUIGenerating`（UI模式专用），将 `isGeneratingPPT` 重命名为 `isPPTGenerating`（PPT模式专用）
- **明确职责边界**: 每个状态只负责一个模式，避免状态混乱
- **通用判断优化**: 添加计算属性 `isAnyGenerating = isUIGenerating || isPPTGenerating` 用于通用判断

### 🐛 **问题修复**
- **PPT AI生成滚动问题**: 修复PPT AI生成时没有自动滚动到底部的问题
- **根本原因**: `isAiWorking` 被设计为"通用"状态，但实际只在 UI 模式下使用，PPT 模式使用 `isGeneratingPPT`，导致 Preview 组件只检查 `isAiWorking` 时无法触发 PPT 生成时的滚动

### 🔧 **技术实现**

**1. 父组件（ppt-front/components/editor/index.tsx）**
- ✅ 重命名状态变量：`isAiWorking` → `isUIGenerating`，`isGeneratingPPT` → `isPPTGenerating`
- ✅ 添加计算属性：`const isAnyGenerating = isUIGenerating || isPPTGenerating;`
- ✅ 修改所有使用 `isAiWorking` 的地方为 `isAnyGenerating`
- ✅ 修改传递给子组件的 props

**2. AskAI 组件（ppt-front/components/editor/ask-ai/index.tsx）**
- ✅ 修改 props 定义和类型
- ✅ 添加计算属性 `isAnyGenerating`
- ✅ 修改 `callAi` 函数：UI 模式使用 `setIsUIGenerating`
- ✅ 修改 `generatePPTFromOutline` 函数：PPT 模式使用 `setIsPPTGenerating`
- ✅ 修改 UI 显示和按钮禁用逻辑：使用 `isAnyGenerating`

**3. Preview 组件（ppt-front/components/editor/preview/index.tsx）**
- ✅ 修改 props 定义：新增 `isPPTGenerating` prop
- ✅ 添加计算属性 `isAnyGenerating`
- ✅ 修改 handleIframeLoad：PPT 模式检查 `isPPTGenerating`，UI 模式检查 `isUIGenerating`
- ✅ 修改点击拦截：使用 `isAnyGenerating`

### 📁 **影响文件**
- `ppt-front/components/editor/index.tsx` - 重命名状态变量，添加计算属性
- `ppt-front/components/editor/ask-ai/index.tsx` - 修改 props 和函数逻辑
- `ppt-front/components/editor/preview/index.tsx` - 修改 props 和滚动逻辑

### ✅ **重构优势**
- ✅ **代码可读性提升**: 看到 `isUIGenerating` 就知道是 UI 模式，看到 `isPPTGenerating` 就知道是 PPT 模式
- ✅ **bug 减少**: 不会再出现"PPT 生成时 isAiWorking 为 false"的问题
- ✅ **维护成本降低**: 每个模式的状态管理独立，不会相互干扰
- ✅ **扩展性增强**: 未来添加新模式（如 video、audio）只需添加新状态

### 🧪 **测试场景**
1. ✅ **PPT-AI生成**: 生成每一页后自动滚动到底部
2. ✅ **PPT-编辑保存**: 保存后停留在当前编辑页
3. ✅ **PPT-手动刷新**: 刷新后回到顶部
4. ✅ **UI-AI生成**: 生成时滚动到底部
5. ✅ **UI-手动刷新**: 刷新后回到顶部

---

## [1.2.10] - 2025-01-17 - 重构滚动机制，实现单一滚动入口 🎯

### 🎯 **重大重构**
- **单一滚动机制**: 移除双重滚动逻辑，只保留 handleIframeLoad 中的单一滚动入口
- **状态管理简化**: 移除冗余的 `lastScrollTop` 和 `isManualRefresh` 状态变量
- **逻辑清晰化**: 明确区分不同场景的滚动行为，易于理解和维护

### ✨ **功能优化**
- **PPT-AI生成**: 自动滚动到最新页（底部）
- **PPT-编辑保存**: 停留在当前编辑页（使用按页标记恢复）
- **PPT-手动刷新**: 回到顶部（浏览器默认行为）
- **UI-AI生成**: 滚动到底部
- **UI-手动刷新**: 回到顶部（浏览器默认行为）

### 🔧 **技术实现**
- **移除 useEffect 滚动逻辑**: 删除冗余的 useEffect 滚动机制
- **简化 handleRefreshIframe**: 移除状态保存逻辑，直接重新加载 iframe
- **重构 handleIframeLoad**: 清晰的场景判断和优先级处理
- **保留按页标记机制**: 仅用于 PPT 编辑保存场景
- **调试日志优化**: 为每个场景添加清晰的日志输出

### 📊 **改造对比**
- **改造前**: 5个状态变量 + 2个滚动入口 + 复杂的状态管理
- **改造后**: 2个状态变量 + 1个滚动入口 + 简单的场景判断

### 📁 **影响文件**
- `ppt-front/components/editor/preview/index.tsx` - 重构滚动机制

### ✅ **改造效果**
- ✅ PPT-AI生成：每生成一页自动滚动到底部
- ✅ PPT-编辑保存：停留在当前编辑页
- ✅ PPT-手动刷新：回到顶部
- ✅ UI-AI生成：滚动到底部
- ✅ UI-手动刷新：回到顶部
- ✅ 逻辑清晰，易于维护

---

## [1.2.9] - 2025-01-17 - 修复PPT编辑模式保存后页面跳转问题 🎯

### 🐛 **问题修复**
- **编辑模式保存跳转**: 修复PPT编辑模式保存后页面自动跳转到最后一页的问题
- **用户体验优化**: 编辑模式保存后页面停留在当前用户编辑的位置
- **滚动逻辑优化**: 精确控制自动滚动时机，只在AI生成过程中滚动到底部
- **字体颜色优化**: 将编辑模式中红色字体从亮红色(255,0,0)调整为深红色(192,0,0)

### 🔧 **技术实现**
- **条件判断优化**: 在useEffect中添加 `!isEditMode` 条件判断
- **依赖数组更新**: 添加 `isEditMode` 到依赖数组，确保状态变化时正确响应
- **滚动逻辑简化**: 简化PPT助手的handleIframeLoad函数，只在AI生成时滚动到底部
- **按页标记机制**: 为PPT助手实现按页标记的滚动恢复机制，替代像素位置恢复
- **双重滚动策略**: UI助手使用像素位置恢复，PPT助手使用页面标记恢复
- **状态管理修复**: 统一管理 `isManualRefresh.current` 状态，确保PPT和UI模式都能正确重置
- **多重备用方案**: 编辑保存时使用多重备用方案确保页面索引正确保存
- **调试日志增强**: 添加详细的调试日志，便于排查滚动问题
- **编辑保存优化**: 编辑模式保存时记录当前编辑页面，恢复时滚动到对应页面
- **手动刷新优化**: PPT助手手动刷新时保存当前页面索引，恢复时定位到相同页面
- **颜色值调整**: 修改红色按钮的颜色值和显示效果，提升视觉体验

### 📁 **影响文件**
- `ppt-front/components/editor/preview/index.tsx` - 修复自动滚动条件判断和红色字体颜色

### ✅ **修复效果**
- ✅ AI生成过程中每生成一页自动滚动到底部（保持原有功能）
- ✅ 编辑模式保存后页面停留在当前编辑位置（新修复）
- ✅ 用户编辑体验更加流畅，不会被意外跳转打断
- ✅ 红色字体颜色更加柔和，视觉效果更佳

---

## [1.2.8] - 2025-01-17 - 重构PPT状态管理：解决模式切换状态丢失问题 🚀

### 🎯 **重大问题修复**
- **状态丢失问题**: 修复PPT助手在Agent/预览模式切换时状态重置的严重问题
- **完整工作流保护**: 确保大纲生成、PPT生成全流程在模式切换时状态不丢失
- **用户体验重大改善**: 用户可以在任何阶段自由切换预览模式而不中断工作流程

### 🏗️ **架构重构**
- **状态提升**: 将PPT相关状态从AskAI组件提升到父组件(editor/index.tsx)
- **Props传递**: 通过props管理PPT工作流状态和数据状态
- **组件解耦**: AskAI组件不再维护内部PPT状态，提高组件复用性

### 🔧 **技术实现**
- **工作流状态管理**: `pptStage`, `isGeneratingPPT`, `pptProgress`
- **数据状态管理**: `uploadedFile`, `currentSession`, `pptHtml`, `outlineData`等
- **状态重置优化**: 完善的重置逻辑，确保状态一致性
- **Props接口扩展**: 新增20+个PPT相关props，完整覆盖状态管理需求

### 📁 **影响文件**
- `ppt-front/components/editor/index.tsx` - 添加完整PPT状态管理
- `ppt-front/components/editor/ask-ai/index.tsx` - 重构为props驱动的状态管理

### ✅ **修复效果**
- ✅ 大纲生成过程中切换模式，提示信息保持显示
- ✅ PPT生成过程中切换模式，进度信息不丢失
- ✅ 生成完成后切换模式，下载按钮正常显示
- ✅ 完整的PPT工作流在模式切换时无缝继续

---

## [1.2.7] - 2025-01-17 - 统一对话框底部间距样式 🎨

### 🎨 **界面样式统一**
- **问题修复**: 修复PPT助手左下角用户对话框与底部页面边缘重合的问题
- **样式统一**: 将PPT助手的编辑器容器样式与UI助手保持一致，添加底部内边距
- **用户体验改善**: 现在两个助手的对话框都与底部保持适当距离，界面更加美观

### 🔧 **技术实现**
- **样式修复**: 为PPT前端编辑器容器添加 `gap-2 pb-3` 类
- **一致性保证**: 确保UI助手和PPT助手使用相同的布局间距规范

### 📁 **影响文件**
- `ppt-front/components/editor/index.tsx` - 添加底部内边距样式

---

## [1.2.6] - 2025-01-16 - 统一重置按钮提示文本 📝

### 🔧 **用户体验优化**
- **统一提示文本**: 将UI助手的重置按钮提示文本统一为与PPT助手相同的内容
- **提示内容变更**: 从"切换模式后将重置页面，确定继续吗？"改为"重置页面后会清空所有内容，确定继续吗？"

### 📁 **影响文件**
- `ui-front/components/editor/index.tsx` - 修改重置按钮提示文本

---

## [1.2.5] - 2025-01-16 - 重构悬停高亮机制：iframe内部覆盖层渲染 🚀

### 🚀 **重大架构改进**
- **iframe内部覆盖层渲染**: 彻底重构悬停高亮机制，将蓝色覆盖层直接在iframe内部渲染，根本性解决坐标转换问题
- **架构优化**: 从复杂的坐标转换方案转向简洁的iframe内部DOM操作方案

### 🎯 **问题描述**
在UI助手中使用编辑模式时，如果切换到手机版前端视图，鼠标悬停时显示的蓝色高亮区域与实际元素位置不匹配。桌面版正常，但手机版"蓝色区域全部靠左"，视觉上对不上。

### 💡 **解决方案**
采用全新的架构设计：**直接在iframe内部渲染覆盖层**，而不是在主页面中进行复杂的坐标转换。这种方案从根本上避免了坐标系统转换的复杂性。

### 🔧 **技术实现**
- **iframe内部DOM操作**: 在 `handleMouseOver` 事件中直接在iframe的DOM中创建覆盖层元素
- **精确坐标系统**: 使用 `getBoundingClientRect()` 获取相对于iframe视口的精确位置，解决嵌套元素定位问题
- **坐标系统修复**: 从 `offsetTop/offsetLeft`（相对于offsetParent）改为 `getBoundingClientRect()`（相对于视口），确保所有元素位置准确
- **动态覆盖层管理**: 实现覆盖层的创建、更新和清理机制
- **样式隔离**: 使用 `!important` 确保覆盖层样式不被iframe内容影响
- **内联标签转换**: 在iframe内部实现HTML标签名到友好名称的转换
- **生命周期管理**: 在HTML内容变化时自动清理旧覆盖层

### ✨ **架构优势**
- **根本性解决**: 完全避免主页面与iframe之间的坐标转换问题
- **通用兼容**: 桌面版和手机版使用同一套逻辑，自动适配所有视图模式
- **代码简化**: 移除复杂的坐标计算逻辑，代码更清晰易维护
- **性能提升**: 减少坐标计算开销，避免频繁的React重渲染
- **自动适应**: 覆盖层自动跟随iframe的滚动、缩放等变化

### 📁 **影响文件**
- `ui-front/components/editor/preview/index.tsx` - 修正UI模式元素选择指示器的坐标计算逻辑
- `CHANGELOG.md` - 记录本次问题修复

---

## [1.2.4] - 2025-01-16 - 优化编辑模式交互逻辑 ✨

### ✨ **功能优化**
- **自动退出编辑模式**: AI执行完成后自动退出编辑模式，优化用户操作流程
- **编辑模式状态管理**: 编辑模式下禁用检查点选择，避免状态冲突
- **用户体验提升**: 添加禁用状态提示，界面交互更清晰

### 🔧 **产品逻辑改进**
- **方案1 - 自动退出**: AI生成完成后自动调用 `setIsEditableModeEnabled(false)`
- **方案2 - 状态隔离**: 编辑模式下检查点按钮置灰，防止用户误操作
- **双重保险**: 按钮禁用 + 点击事件保护，确保状态一致性

### 🎯 **交互优化**
- **检查点按钮**: 编辑模式下显示"请先退出编辑模式"提示
- **选择按钮**: 编辑模式下禁用并显示操作提示
- **操作流程**: 编辑 → AI执行 → 自动退出编辑模式 → 可选择检查点

### 📁 **影响文件**
- `ui-front/components/editor/index.tsx` - 添加自动退出编辑模式逻辑
- `ui-front/components/editor/ask-ai/index.tsx` - 传递编辑模式状态
- `ui-front/components/editor/history/index.tsx` - 添加编辑模式状态支持和按钮禁用
- `CHANGELOG.md` - 记录本次功能优化

---

## [1.2.3] - 2025-01-16 - 修复编辑模式悬停失效问题 🐛

### 🐛 **Bug修复**
- **编辑模式悬停失效**: 修复在编辑模式下选择检查点后，鼠标悬停变蓝色功能失效的问题
- **事件监听器重新绑定**: 在HTML内容变化时自动重新绑定iframe事件监听器
- **用户体验改善**: 无需手动退出再进入编辑模式，悬停功能始终正常工作

### 🔧 **技术实现**
- **根因分析**: iframe重新渲染时事件监听器丢失，但编辑模式状态未变化导致不会重新绑定
- **解决方案**: 在 `useUpdateEffect` 依赖数组中添加 `html` 监听
- **触发机制**: HTML变化时自动清理并重新绑定mouseover、mouseout、click事件监听器
- **性能优化**: 使用cleanupListeners确保旧监听器正确清理，避免内存泄漏

### 📋 **问题场景**
- **问题复现**: 编辑模式 → 局部修改 → 新增检查点 → 选择任意检查点 → 悬停失效
- **影响范围**: UI助手前端的编辑模式交互体验
- **修复效果**: 选择检查点后悬停变蓝功能立即恢复正常

### 📁 **影响文件**
- `ui-front/components/editor/preview/index.tsx` - 添加html依赖监听
- `CHANGELOG.md` - 记录本次Bug修复

---

## [1.2.2] - 2025-01-16 - 原仓库更新同步 🔄

### 🔄 **上游项目同步**
- **合并原项目最新更新**: 同步来自 `oosk-hu/joinai-vibe-coding` 的2个新提交
- **版本同步**: 本地代码、Fork仓库与原项目仓库完全同步
- **无冲突合并**: 成功合并所有更新，保持代码完整性

### 🆕 **测试环境API支持**
- **新增测试环境模型调用API**: `backend/app/routers/juzhi_llm_api_ceshi.py` (232行)
  - 支持讯飞测试环境的AI模型调用
  - 集成HMAC-SHA256签名认证机制
  - 支持DeepSeek-V3、DeepSeek-R1、Qwen3 Coder等多个模型
  - 完整的错误处理和日志记录

### 🔧 **API集成增强**
- **AI路由扩展**: `backend/app/routers/ai.py` (+5行)
  - 集成测试环境API支持
  - 扩展模型选择功能

- **PPT路由优化**: `backend/app/routers/ppt.py` (+2行)
  - 添加测试环境支持
  - 优化模型调用逻辑

- **HTML2PPT服务更新**: `backend/app/routers/PPT/juzhi_html2pptx_new.py` (+7行)
  - 改进PPT转换服务
  - 增强错误处理机制

### 🌐 **测试环境配置**
- **内网API地址**: `http://10.255.131.60:9062/openapi/flames/api/v1/openai/chat`
- **支持模型**:
  - DeepSeek-V3 (c1eab462-b433-4dcf-87eb-83fea974743b)
  - DeepSeek-R1 (eafbff3b-b65d-4909-bab9-59f3dee1102e)
  - Qwen3 Coder (95fbc1f8-fc4a-44ec-a591-3a2149de8942)
  - Qwen3 235B (fbd95b0d-a225-4228-955b-abb58140091b)

### 🔐 **安全认证机制**
- **HMAC签名认证**: 基于API密钥和密钥的双重认证
- **时间戳验证**: GMT时间戳防重放攻击
- **Base64编码**: 安全的认证信息传输
- **完整的请求签名**: host、date、request-line三重签名

### 📊 **更新统计**
- **提交数**: 2个新提交 (8293086, 843490a)
- **文件变更**: 4个文件
- **新增行数**: 242行
- **新增文件**: 1个 (juzhi_llm_api_ceshi.py)

### 🎯 **影响范围**
- **测试环境支持**: 新增完整的测试环境AI模型调用能力
- **API扩展**: 扩展了现有AI和PPT功能的模型选择
- **安全增强**: 引入企业级的API认证机制
- **向后兼容**: 不影响现有功能，纯增量更新

---

## [1.2.1] - 2025-01-16 - 项目分析文档创建 📋

### 📋 **文档完善**
- **项目分析报告**: 创建完整的 `project-analysis.md` 项目分析文档
- **技术架构详解**: 详细分析双前端+统一后端架构设计
- **功能模块梳理**: 完整梳理UI生成、PPT制作、项目管理、流式响应四大核心模块
- **技术栈总结**: 全面总结前端、后端、部署三层技术栈

### 🎯 **分析内容**
- **整体架构**: 双前端(UI+PPT) + 统一后端 + MongoDB数据库的完整架构图
- **目录结构**: 详细的项目文件组织和模块划分说明
- **核心功能**: 四大功能模块的技术实现和特性分析
- **部署方案**: Docker化部署架构和服务管理机制
- **技术特色**: 离线化设计、双前端架构、流式响应、企业级特性

### 🔧 **技术亮点总结**
- **创新架构**: UI生成和PPT制作功能完全分离的双前端设计
- **离线化**: Monaco Editor、Tailwind JIT、字体文件完全本地化
- **流式体验**: 实时显示AI生成过程，支持中断和错误恢复
- **企业级**: 无认证架构、完整日志系统、统计分析功能
- **一键部署**: Docker单镜像多服务，支持ARM64/AMD64双架构

### 📊 **项目规模**
- **代码文件**: 约500+个文件，包含前端、后端、配置等
- **功能模块**: 4大核心模块，涵盖AI生成、文档处理、项目管理等
- **技术栈**: Next.js + FastAPI + MongoDB + Docker的现代化技术栈
- **应用场景**: 企业内网、开发团队、教育培训等多种场景

### 📁 **影响文件**
- `project-analysis.md` - 新增完整的项目分析报告文档
- `CHANGELOG.md` - 记录本次文档创建

---

## [1.2.0] - 2025-01-10 - Tailwind CSS离线化支持（JIT模式）🎨

### 🎯 **核心改进：Tailwind完全离线可用**
- **Tailwind JIT模式**: 从CDN加载改为本地JIT引擎
- **纯离线环境支持**: 浏览器完全断网也能正常使用Tailwind
- **消除CDN警告**: 不再显示"cdn.tailwindcss.com should not be used in production"警告
- **功能完整性**: 支持所有Tailwind特性，包括任意值（如`w-[137px]`）

### 📦 **技术实现**
- **JIT引擎本地化**: 使用`shared/public/libs/js/tailwindcss.min.js` (398KB)
  - 完整的Tailwind JIT编译器
  - 浏览器内实时编译CSS
  - 支持所有Tailwind类和变体
  - 支持自定义配置

- **提示词优化**: 修改`backend/app/prompts.py`
  - 第79行: 从CDN改为本地JIT引擎
  - 第128行: HTML模板示例更新为本地JIT
  - 移除静态CSS文件引用（JIT模式不需要）

### 🎨 **工作原理**
```
浏览器加载HTML
    ↓
加载 tailwindcss.min.js (398KB)
    ↓
JIT引擎扫描HTML中的Tailwind类名
    ↓
实时编译生成对应的CSS
    ↓
注入<style>标签到页面
    ↓
完全不需要网络连接 ✅
```

### ✅ **功能支持**
- ✅ 所有标准Tailwind类（100%支持）
- ✅ 所有响应式变体（sm:, md:, lg:, xl:, 2xl:）
- ✅ 所有伪类/伪元素（hover:, focus:, active:, before:, after:等）
- ✅ 任意值支持（`w-[137px]`, `bg-[#1da1f2]`等）
- ✅ 自定义配置支持
- ✅ 暗色模式支持

### 📊 **性能对比**
| 模式 | 文件大小 | 首次加载 | 功能支持 | 离线支持 |
|------|---------|---------|---------|---------|
| CDN | ~3MB | 快 | 100% | ❌ |
| 完整CSS | 11MB | 慢 | 100% | ✅ |
| **JIT（新）** | **398KB** | **中等** | **100%** | **✅** |

### 🔧 **修改的文件**
- `backend/app/prompts.py`:
  - 第79行: 资源说明从CDN改为本地JIT
  - 第128行: HTML模板示例更新

### 🎯 **使用场景**
- ✅ 企业内网环境（浏览器无外网，大模型内网部署）
- ✅ 政府/军事环境（严格网络隔离）
- ✅ 教育/培训环境（限制外网访问）
- ✅ 开发/测试环境（模拟离线场景）

### 📝 **测试验证**
- ✅ 联网环境：无CDN警告，样式正常显示
- ✅ 离线环境：完全断网，样式正常显示
- ✅ 功能测试：基础样式、响应式、交互效果、复杂布局全部正常
- ✅ 性能测试：首次加载<2秒，后续加载<1秒

### 🎊 **用户体验提升**
- ✅ 消除浏览器控制台警告
- ✅ 离线环境完全可用
- ✅ AI生成的页面样式完整
- ✅ 加载速度提升（398KB vs 3MB CDN）

---

## [1.1.0] - 2025-01-10 - Monaco Editor离线化支持 🔌

### 🎯 **核心改进：完全离线可用**
- **Monaco Editor本地化**: 将Monaco Editor从CDN加载改为本地文件加载
- **离线环境支持**: 无需网络连接即可使用代码编辑器
- **零依赖外部资源**: 所有Monaco资源文件本地化存储

### 📦 **Monaco Editor文件管理**
- **统一存储位置**: `shared/public/monaco-editor/vs/` (13MB)
  - 包含完整的Monaco Editor核心文件
  - 支持HTML、CSS、JavaScript、TypeScript等语言
  - 包含语法高亮、自动完成等完整功能

- **自动化复制脚本**: `scripts/copy-monaco.sh`
  - 从node_modules自动复制Monaco文件
  - 支持从UI前端或PPT前端复制
  - 完整的错误检查和状态反馈
  - 可执行权限和颜色输出

- **版本管理**:
  - 当前版本: Monaco Editor 0.52.2
  - Monaco文件已提交到git仓库
  - 升级时手动执行copy-monaco.sh脚本

### ⚙️ **配置模块**
- **UI前端配置**: `ui-front/lib/monaco-config.ts`
  - 配置loader使用本地路径
  - 设置Worker文件路径
  - 支持basePath动态配置
  - 避免重复配置的保护机制

- **PPT前端配置**: `ppt-front/lib/monaco-config.ts`
  - 独立的basePath配置
  - 与UI前端相同的配置逻辑
  - 完整的日志追踪

- **路径配置**:
  - UI前端: `/agentV2/general-agent/vibe-coding/monaco-editor/vs`
  - PPT前端: `/agentV2/general-agent/ppt/monaco-editor/vs`
  - Worker文件: `/base/worker/workerMain.js`

### 🔧 **代码集成**
- **UI前端Editor组件**: `ui-front/components/editor/index.tsx`
  - 导入monaco-config模块
  - 在组件加载前配置Monaco
  - 无缝集成，不影响现有功能

- **PPT前端Editor组件**: `ppt-front/components/editor/index.tsx`
  - 同样的集成方式
  - 独立的配置实例
  - 保持功能完整性

- **Package.json更新**:
  - 移除postinstall脚本（Monaco文件已在git中，无需每次安装时复制）
  - 脚本仅在升级Monaco或文件损坏时手动执行

### 🐳 **Docker部署优化**
- **无需重建镜像**: 利用现有的代码与环境分离架构
- **Volume挂载**: Monaco文件通过shared目录自动挂载
- **即时生效**: 重启容器即可应用更改
- **部署简单**: 无需修改Dockerfile

### 🎨 **技术特点**
- **Monaco Editor 0.52.2适配**:
  - 使用统一的workerMain.js
  - 简化Worker配置
  - 提升加载性能

- **完整的日志追踪**:
  - 配置过程日志
  - Worker加载日志
  - 便于调试和问题排查

- **防重复配置**:
  - isConfigured标志位
  - 避免多次配置冲突
  - 提升稳定性

### ✅ **验证测试**
- ✅ Monaco Editor文件成功复制（13MB）
- ✅ HTTP访问验证通过（200状态码）
- ✅ loader.js可正常访问
- ✅ workerMain.js可正常访问
- ✅ UI前端和PPT前端均配置完成
- ✅ Docker容器重启成功

### 📊 **文件变更统计**
- **新增文件**: 3个
  - `scripts/copy-monaco.sh` - 自动化复制脚本
  - `ui-front/lib/monaco-config.ts` - UI前端配置
  - `ppt-front/lib/monaco-config.ts` - PPT前端配置

- **修改文件**: 4个
  - `ui-front/components/editor/index.tsx` - 集成配置
  - `ppt-front/components/editor/index.tsx` - 集成配置
  - `ui-front/package.json` - 添加postinstall
  - `ppt-front/package.json` - 添加postinstall

- **新增资源**: 1个目录
  - `shared/public/monaco-editor/vs/` - Monaco文件（13MB）

### 🎯 **影响范围**
- **离线部署**: 完全支持无网络环境
- **用户体验**: 无需等待CDN加载
- **系统稳定性**: 不受CDN可用性影响
- **加载速度**: 本地文件加载更快
- **企业部署**: 满足内网部署需求

### 💡 **使用说明**
1. **首次部署**: Monaco文件已包含在git仓库中，clone后即可使用
2. **日常开发**: 无需执行任何额外操作，Monaco文件已就绪
3. **升级Monaco**: 仅在升级Monaco Editor版本时运行 `bash scripts/copy-monaco.sh`
4. **文件修复**: 如Monaco文件损坏或删除，运行 `bash scripts/copy-monaco.sh` 恢复
5. **验证安装**: 访问编辑器页面，检查浏览器控制台无404错误
6. **离线测试**: 断网后仍可正常使用编辑器

### 🔄 **后续维护**
- **升级Monaco Editor**:
  ```bash
  # 1. 升级npm包
  cd ui-front && npm install monaco-editor@latest @monaco-editor/react@latest

  # 2. 手动复制新版本文件
  cd .. && bash scripts/copy-monaco.sh

  # 3. 提交更新
  git add shared/public/monaco-editor/
  git commit -m "chore: 升级Monaco Editor到最新版本"
  ```
- **清理旧文件**:
  ```bash
  rm -rf shared/public/monaco-editor/
  bash scripts/copy-monaco.sh
  ```
- **重要提示**: Monaco文件已在git中，无需每次npm install时复制

---

## [1.0.9] - 2025-01-10 - 同步原项目最新更新 🔄

### 🔄 **上游项目同步**
- **合并原项目最新更新**: 同步来自 `oosk-hu/joinai-vibe-coding` 的19个新提交
- **版本同步**: 本地代码、Fork仓库与原项目仓库完全同步
- **无冲突合并**: Fast-forward快进合并，所有更新平滑集成

### 🖼️ **PPT图片自动插入功能**
- **新增HTML解析器**: `backend/app/routers/PPT/html_parser.py` (238行)
  - 智能处理HTML中的图片路径
  - 将本地路径替换为前端可访问的服务路径
  - 支持多种图片路径格式（相对路径、绝对路径）
  - 完整的图片路径追踪和日志记录

- **新版HTML转PPT服务**: `backend/app/routers/PPT/juzhi_html2pptx_new.py` (108行)
  - 集成聚智HTML2PPT转换服务
  - 支持图片嵌入和处理
  - 完善的错误处理和重试机制

- **图片显示修复**: 修复编辑后下载PPT图片无法显示的问题
  - 优化图片路径处理逻辑
  - 确保图片在编辑和下载后正确显示
  - 支持静态文件服务访问PPT图片

### ✏️ **PPT编辑模式增强**
- **编辑后保存功能**: 支持在前端编辑PPT后保存HTML内容
  - 新增保存API接口
  - 前端编辑器与后端数据同步
  - 保持编辑历史和版本管理

- **预览组件大幅增强**: `ppt-front/components/editor/preview/index.tsx` (+321行)
  - 增强编辑模式交互体验
  - 优化预览渲染性能
  - 改进编辑状态管理
  - 支持实时预览更新

- **API接口扩展**: `ppt-front/lib/ppt-api.ts` (+26行)
  - 新增编辑内容保存接口
  - 完善API错误处理
  - 优化请求响应流程

### 🎨 **提示词和样式优化**
- **大纲生成提示词更新**: `backend/app/routers/PPT/prompts/outline.yaml`
  - 优化大纲结构生成逻辑
  - 改进内容组织方式
  - 提升大纲质量和准确性

- **PPT生成提示词重构**: `backend/app/routers/PPT/prompts/ppt.yaml` (+124行)
  - 大幅优化PPT内容生成提示词
  - 增强布局选择和内容控制
  - 改进图片插入指导
  - 提升生成质量和稳定性

- **图片插入提示词增强**: `backend/app/routers/PPT/prompts/images.yaml` (+48行)
  - 详细的图片插入指导
  - 优化图片描述生成
  - 改进图片位置和大小控制

- **CSS样式优化**: `backend/app/routers/PPT/prompts/style.css` (+32行)
  - 新增图片插入样式
  - 优化布局选项
  - 改进视觉效果
  - 增强响应式设计

- **示例HTML更新**: `backend/app/routers/PPT/prompts/example.html` (+27行)
  - 添加图片插入示例
  - 更新布局示例
  - 改进代码注释和说明

### ⚙️ **后端功能增强**
- **静态文件服务**: `backend/app/main.py` (+10行)
  - 新增PPT图片静态文件服务
  - 支持前端访问生成的图片
  - 配置正确的MIME类型

- **CORS设置优化**: `backend/app/config.py`
  - 扩展允许的来源列表
  - 支持更多前端访问场景
  - 改进跨域请求处理

- **HTML验证增强**: `backend/app/routers/PPT/html_validator.py` (+47行)
  - 优化HTML内容验证逻辑
  - 聚焦关键标签验证
  - 改进错误提示和日志

- **PPT路由重构**: `backend/app/routers/ppt.py` (+300行重构)
  - 集成图片描述生成功能
  - 优化PPT生成流程
  - 增强错误处理和日志追踪
  - 改进流式响应处理

### 📋 **版本信息和UI优化**
- **版本信息组件更新**: `ppt-front/components/editor/header/version-info.tsx`
  - 更新版本号显示
  - 优化版本信息布局
  - 改进用户界面

- **前端提示优化**: `ppt-front/components/editor/ask-ai/index.tsx`
  - 调整大纲生成开始提示
  - 优化用户交互反馈
  - 改进状态显示

- **样式文件同步**:
  - `ppt-front/app/style.css` (+34行)
  - `ppt-front/assets/style.css` (+47行)
  - `shared/public/style.css` (+34行)
  - 统一样式规范，支持新功能

### 🔧 **技术改进**
- **代码质量提升**:
  - 更清晰的代码结构
  - 完善的错误处理
  - 详细的日志记录
  - 优化的性能表现

- **功能完整性**:
  - 图片插入完整工作流
  - 编辑保存完整链路
  - 提示词系统化管理
  - 样式统一规范

### 📊 **更新统计**
- **提交数**: 19个新提交
- **文件变更**: 20个文件
- **新增行数**: 1236行
- **删除行数**: 240行
- **新增文件**: 2个（html_parser.py, juzhi_html2pptx_new.py）

### 🎯 **影响范围**
- **PPT生成功能**: 大幅增强，支持图片自动插入
- **编辑功能**: 完善编辑后保存流程
- **用户体验**: 提升生成质量和交互体验
- **系统稳定性**: 改进错误处理和日志追踪

---

## [1.0.8] - 2025-09-13 - 前端异常检测逻辑优化修复 🐛

### 🐛 **关键Bug修复**
- **修复误判问题**: 解决前端异常检测逻辑对正常JSON结构的误判
  - 旧逻辑：简单计算`{"title"`出现次数，导致正常的多页面大纲被误判为异常
  - 新逻辑：精确检测`}\s*{`模式，只在真正的JSON对象重复时触发
  - 影响：消除了大量的误报警告，提升了用户体验

### 🎯 **检测逻辑改进**
- **精确异常检测**: 使用`/\}\s*\{/g`正则表达式检测完整JSON后的新JSON开始
- **内容长度保护**: 添加50KB内容长度阈值，防止异常的内容累积
- **括号平衡优化**: 将阈值从5调整到10，减少流式传输时的误判
- **详细日志记录**: 为每种异常类型添加具体的警告信息

### 📊 **测试验证**
- **正常多title内容**: 不再误判为异常 ✅
- **真正的JSON重复**: 能够准确检测 ✅
- **内容长度异常**: 能够有效防护 ✅
- **括号严重不平衡**: 能够正确识别 ✅

### 🔧 **技术细节**
- 移除了有问题的`{"title"`计数检测
- 保留了多层次的异常检测机制
- 优化了检测算法的性能和准确性
- 增强了错误日志的可读性

---

## [1.0.7] - 2025-09-13 - PPT大纲生成流式中断智能重试系统 🔄

### 🔄 **流式中断处理机制**
- **后端重试通知**: 大模型流式中断时主动通知前端，避免状态混乱
  - 重试时清空累积内容，防止新旧内容混合
  - 发送特殊SSE消息通知前端重置状态
  - 最多重试3次，失败后给出明确提示

- **前端智能检测**: 多层次的异常内容检测机制
  - 检测JSON结构突然中断（括号不平衡）
  - 检测重复的JSON开始标记
  - 自动识别流式中断导致的内容异常

- **状态完整重置**: 重试时彻底清理前端状态
  - 清空已解析的大纲数据和显示内容
  - 重置渐进式解析的计数器
  - 清理相关的toast提示消息

### 🎯 **用户体验优化**
- **友好的重试提示**: "大模型出错：流式中断。正在尝试重新生成大纲（第X次尝试）"
- **进度状态同步**: 重试时更新进度条和状态显示
- **错误分类处理**: 区分不同类型的错误，提供针对性的用户提示
- **Toast消息管理**: 自动清理过期的提示消息，避免界面混乱

### 🛠️ **技术改进**
- **混合检测方案**: 结合后端主动通知和前端智能检测
- **异步错误处理**: 优化异常情况下的finish_reason记录
- **状态管理增强**: 新增retry、attempt、resetState等状态字段
- **日志追踪完善**: 详细记录重试过程和异常情况

### 📊 **预期效果**
- 显著提升大纲生成的成功率和用户体验
- 优雅处理网络不稳定导致的流式中断
- 减少用户因为生成失败而需要重新上传文件的情况
- 提供清晰的错误反馈和重试进度提示

---

## [1.0.6] - 2025-09-12 - PPT内容溢出问题优化 🎯

### 🎯 **AI提示词优化**
- **术语重新定义**: 将技术术语转换为直观的业务语言
  - item-title → "要点标题"
  - text-gray → "要点说明"
  - 明确"要点"概念，每个要点包含标题+说明

- **约束优先级强化**: 明确页面限制优先于内容丰富度
  - 添加"页面美观和完整显示优先于内容丰富度"原则
  - 强调"宁可内容精简，也绝不能超出页面范围"
  - 明确页面高度限制：720px总高度，470px内容区域

- **数量限制具体化**: 为不同布局设置明确的内容限制
  - 双栏布局：每栏最多3个要点（推荐2个），每栏≤150字
  - 三栏布局：每栏最多2个要点（推荐1-2个），每栏≤120字
  - 四栏布局：每栏仅1个要点，每栏≤100字

### 🔧 **内容控制增强**
- **特殊元素使用规范**: 明确表格、强调框、图片的空间占用
- **内容平衡机制**: 使用特殊元素时自动减少文字内容
- **生成前检查清单**: 为AI提供内容控制的检查要点

### 📊 **预期效果**
- 减少PPT页面内容溢出问题
- 提升AI对布局限制的理解和执行
- 改善PPT生成的视觉效果和用户体验

---

## [1.0.5] - 2025-09-12 - PPT生成重复首页问题修复 🐛

### 🐛 **问题修复**
- **PPT重复首页问题**: 修复PPT生成时可能出现两个首页的问题
  - 问题原因：AI生成大纲时可能包含"封面页"、"首页"等页面，导致与系统自动生成的首页重复
  - 解决方案：在PPT生成过程中添加大纲过滤逻辑，自动识别并跳过疑似首页的页面
  - 过滤关键词：封面、首页、标题页、目录、cover、title page、封面页、目录页、导言、前言
  - 日志增强：添加详细的过滤日志，便于监控和调试

### 🔧 **技术改进**
- **智能页面识别**: 基于页面标题关键词自动识别首页类型页面
- **日志完善**: 增加过滤过程的详细日志记录，提升问题排查效率
- **代码健壮性**: 提升PPT生成流程的稳定性和可靠性

---

## [1.0.4] - 2025-09-09 - 技术文档时序图完善 📋

### 📋 **文档完善**
- **UI助手时序图详细化**: 参考PPT助手时序图风格，将UI助手流程分解为7个详细步骤
  - 输入需求描述
  - AI代码生成(流式响应)
  - 实时预览渲染
  - 增量编辑
  - 项目保存
  - 历史记录管理
  - 整体UI助手流程
- **PPT助手时序图标准化**: 将原有的PPT生成时序图整合到技术文档中
  - 上传文件
  - 生成大纲
  - 修改大纲
  - 生成PPT
  - 下载PPT
  - 整体PPT助手流程

### 🔧 **技术改进**
- **时序图规范化**: 统一使用Mermaid sequenceDiagram格式
- **流程细节化**: 详细描述前端、后端、AI模型、数据库之间的交互
- **SSE流式响应**: 重点突出流式响应的实现细节和用户体验
- **错误处理**: 添加AbortController和中断机制的说明

### 📁 **影响文件**
- `技术文档.md` - 完善UI助手和PPT助手的详细时序图
- `CHANGELOG.md` - 记录本次文档改进

### 🎯 **文档价值**
- **开发指导**: 为前后端开发提供详细的交互流程参考
- **架构理解**: 帮助团队成员理解系统各组件间的协作关系
- **问题排查**: 详细的时序图有助于定位和解决系统问题
- **新人培训**: 为新加入团队的开发者提供完整的技术文档

---

## [1.0.3] - 2025-09-08 - 上游项目更新合并 🔄

### 🔄 **上游项目同步**
- **合并原项目最新更新**: 同步来自 `oosk-hu/joinai-vibe-coding` 的最新功能改进
- **PPT历史回溯bug修复**: 修复PPT历史记录回溯功能的相关问题
- **UI组件优化**: 隐藏未开发完成的功能组件，提升用户体验
- **提示词优化**: 将大纲编辑器相关提示词改为内容编辑器，更准确描述功能

### 🆕 **新增功能**
- **获取大纲接口**: 新增PPT大纲获取API接口，支持更灵活的大纲管理
- **PPT前端组件增强**: 优化PPT前端的文件上传、编辑器和预览组件

### 🔧 **技术改进**
- **后端API扩展**: `backend/app/routers/ppt.py` 新增大纲获取相关接口
- **前端组件重构**: 优化PPT前端多个核心组件的代码结构
- **API客户端完善**: `ppt-front/lib/ppt-api.ts` 增强API调用功能

### 📁 **影响文件**
- `backend/app/routers/ppt.py` - 新增获取大纲接口
- `ppt-front/components/editor/ask-ai/file-upload.tsx` - 文件上传组件优化
- `ppt-front/components/editor/ask-ai/index.tsx` - AI交互组件重构
- `ppt-front/components/editor/index.tsx` - 主编辑器组件改进
- `ppt-front/components/editor/preview/index.tsx` - 预览组件优化
- `ppt-front/lib/ppt-api.ts` - API客户端功能扩展

### 🎯 **合并信息**
- **上游提交**: 3个新提交 (3f99943, 3c57e5c, df10bdc)
- **合并方式**: Fast-forward 快进合并，无冲突
- **同步状态**: 本地和fork仓库已同步到最新版本

---

## [1.0.2] - 2025-09-04 - Docker脚本文件补充上传 📦

### 📦 **Docker部署文件完善**
- **修复.gitignore配置**: 添加 `!docker/scripts-offline/*.sh` 规则，允许Docker脚本文件被Git跟踪
- **补充缺失的脚本文件**: 将之前被忽略的Docker部署脚本文件添加到仓库
  - ✅ `docker/scripts-offline/log-cleanup.sh` - 日志清理脚本，定期清理过期日志文件
  - ✅ `docker/scripts-offline/start-backend.sh` - 后端服务启动脚本，包含FastAPI和MongoDB启动逻辑
  - ✅ `docker/scripts-offline/start-frontend.sh` - UI前端启动脚本，启动Next.js应用
  - ✅ `docker/scripts-offline/start.sh` - 主启动脚本，协调所有服务的启动顺序

### 🔧 **问题修复**
- **Git忽略规则优化**: 之前的 `*.sh` 规则过于宽泛，导致重要的Docker脚本被忽略
- **部署完整性保证**: 确保Docker离线部署所需的所有脚本文件都能正确上传到GitHub
- **文件权限保持**: 脚本文件保持可执行权限（755）

### 🎯 **影响范围**
- **Docker部署**: 现在可以完整地从GitHub克隆项目并进行Docker部署
- **离线环境**: 所有离线部署所需的脚本文件都已包含在仓库中
- **CI/CD**: 自动化部署流程可以正确访问所有必需的脚本文件

### 📁 **影响文件**
- `.gitignore` - 添加Docker脚本文件的例外规则
- `docker/scripts-offline/log-cleanup.sh` - 新增日志清理脚本
- `docker/scripts-offline/start-backend.sh` - 新增后端启动脚本
- `docker/scripts-offline/start-frontend.sh` - 新增前端启动脚本
- `docker/scripts-offline/start.sh` - 新增主启动脚本

---

## [1.0.1] - 2025-09-01 - test_models.py PPT生成测试增强 🔧

### 🔧 **测试脚本重构**
- **直接LLM测试功能**: 新增 `test_model_with_direct_llm()` 函数，直接调用LLM API进行PPT生成测试
- **提示词一致性**: 使用与 `ppt.py` 完全相同的提示词模板和生成逻辑
  - ✅ 导入 `get_prompt("outline")` 和 `get_prompt("ppt")` 获取标准提示词
  - ✅ 使用 `Template().render()` 进行提示词渲染
  - ✅ 采用相同的系统提示词和用户提示词结构
- **异步调用架构**: 完全采用与 `ppt.py` 相同的异步调用方式
  - ✅ 使用 `create_openai_client()` 创建客户端
  - ✅ 采用 `await client.chat.completions.create()` 异步流式调用
  - ✅ 实现相同的重试机制（最多3次）
- **异常响应记录**: 集成完整的日志记录系统
  - ✅ 导入 `log_llm_request` 和 `log_llm_response` 函数
  - ✅ 记录每个LLM请求的详细信息（模型、消息、会话ID、请求ID等）
  - ✅ 记录每个LLM响应的持续时间和内容长度
  - ✅ 异步记录异常响应，不阻塞主流程

### 🧪 **测试功能增强**
- **双重测试模式**: 同时进行HTTP API测试和直接LLM测试
  - 📡 **HTTP API测试**: 原有的通过后端API接口进行的测试
  - 🔧 **直接LLM测试**: 新增的直接调用LLM API的测试，绕过HTTP层
- **详细错误分析**: 提供更精确的问题定位
  - ✅ 区分HTTP API层面问题和LLM调用层面问题
  - ✅ 对比两种测试方式的成功率，快速定位问题根源
  - ✅ 详细的页面级别成功率统计（如 `SUCCESS_model_3_5` 表示5页中3页成功）

### 🔧 **技术实现细节**
- **模块导入**: 正确导入后端模块
  - `from app.routers.juzhi_llm_api import create_openai_client`
  - `from app.routers.PPT.prompt_utils import get_prompt`
  - `from app.utils.logger import log_llm_request, log_llm_response`
- **异步函数结构**:
  - `test_model_with_direct_llm()` - 主测试函数
  - `test_outline_generation()` - 大纲生成测试
  - `test_ppt_generation()` - PPT生成测试
  - `main_async()` - 异步主函数
- **日志追踪**: 使用UUID生成唯一的请求ID和会话ID，便于日志追踪和问题排查

### 🎯 **使用场景**
- **问题定位**: 当PPT生成出现问题时，可以通过对比两种测试方式快速定位是HTTP API问题还是LLM调用问题
- **性能分析**: 直接LLM测试可以排除网络和HTTP处理的影响，更准确地测试LLM性能
- **调试支持**: 详细的日志记录帮助开发者分析每个步骤的执行情况

### 📁 **影响文件**
- `test_models.py` - 完全重构，新增直接LLM测试功能，保持与ppt.py的一致性

---

## [1.0.0] - 2025-08-27 - JoinAI Stable 稳定版本发布 🎉

### 🎯 **稳定版本里程碑**
- **版本名称**: JoinAI Stable v1.0.0
- **基于版本**: v5.9.8 (包含所有重要修复)
- **发布目标**: 提供一个经过充分测试、稳定可靠的生产环境部署版本

### ✅ **稳定版本特性**
- **完整功能**: UI界面生成 + PPT智能制作双模式
- **离线部署**: 支持完全离线环境，无网络依赖
- **环境变量**: 可靠的.env文件加载机制
- **权限修复**: 自动处理容器权限问题
- **多架构**: 支持ARM64和AMD64架构
- **一键部署**: 简化的Docker离线部署方案

### 🔧 **核心修复集成**
- ✅ 环境变量加载修复 (--env-file .env)
- ✅ Google Fonts网络依赖移除
- ✅ 容器权限问题自动修复
- ✅ PPT前端启动脚本权限修复
- ✅ 配置管理优化和统一

### 🚀 **生产环境就绪**
- **部署成功率**: 显著提升，消除常见部署失败原因
- **网络要求**: 最小化，支持内网环境
- **配置管理**: 统一的.env文件管理
- **错误处理**: 完善的错误处理和自动修复机制

### 📋 **推荐使用场景**
- 🏢 **企业内网部署**: 无需外网访问，完全离线运行
- 🔒 **安全环境**: 对网络访问有严格限制的环境
- 📦 **生产环境**: 需要稳定可靠的正式部署
- 🎯 **长期维护**: 需要长期稳定运行的项目

---

## [5.9.7] - 2025-08-27 - PPT前端启动脚本权限修复 🐛

### 🐛 **权限问题修复**
- **问题**: PPT前端容器启动时报错 `Permission denied: /usr/local/bin/joinai/start-ppt-frontend.sh`
- **原因**: Docker volume挂载覆盖了容器内脚本文件的执行权限
- **解决**: 在容器启动后自动修复挂载脚本的执行权限

### 🔧 **技术实现**
- 在PPT前端容器启动后添加权限修复命令
- 使用 `docker exec` 设置正确的执行权限
- 添加错误处理，避免权限设置失败时中断部署流程

### ✅ **修复效果**
- 彻底解决PPT前端启动时的权限被拒绝错误
- 确保PPT前端服务能在所有环境中正常启动
- 提高部署脚本的健壮性和兼容性

### 🔧 **环境变量加载修复**
- **问题**: 容器启动时.env文件没有被正确加载到环境变量中
- **现象**: 容器内外都有.env文件，但环境变量为空，导致API请求仍指向localhost
- **解决**: 在所有Docker启动命令中添加 `--env-file .env` 参数

### 🔧 **技术实现**
- **后端容器**: 添加 `--env-file .env` 确保数据库连接等配置正确加载
- **UI前端容器**: 添加 `--env-file .env` 确保 `NEXT_PUBLIC_*` 变量正确加载
- **PPT前端容器**: 添加 `--env-file .env` 确保所有前端配置正确加载

### ✅ **修复效果**
- 彻底解决环境变量加载问题，容器启动时自动加载.env文件
- 消除API请求指向localhost的问题，正确使用配置的API地址
- 提高配置管理的可靠性，确保.env文件修改立即生效
- 符合Docker最佳实践，使用标准的环境变量加载方式

---

## [5.9.6] - 2025-08-27 - 环境变量配置优化 🔧

### 🔧 **环境变量合并优化**
- **问题**：UI和PPT服务的URL配置分离为两个环境变量，代码中每次都需要拼接使用
  - ❌ `NEXT_PUBLIC_UI_SERVICE_URL` + `NEXT_PUBLIC_UI_BASE_PATH` 需要拼接
  - ❌ `NEXT_PUBLIC_PPT_SERVICE_URL` + `NEXT_PUBLIC_PPT_BASE_PATH` 需要拼接
  - ❌ 代码中多处重复拼接逻辑，容易出错
- **优化**：合并为单个完整URL环境变量
  - ✅ `NEXT_PUBLIC_UI_SERVICE_URL=http://localhost:3010/agentV2/general-agent/vibe-coding`
  - ✅ `NEXT_PUBLIC_PPT_SERVICE_URL=http://localhost:3011/agentV2/general-agent/ppt`
  - ✅ 简化代码逻辑，直接使用完整URL

### 🔧 **代码修改范围**
- **环境变量文件**: `.env` - 合并URL和BASE_PATH为完整URL
- **UI前端组件**: `ui-front/components/editor/index.tsx` - 简化跳转逻辑
- **PPT前端组件**: `ppt-front/components/editor/index.tsx` - 简化跳转逻辑
- **部署脚本**: `deploy-offline.sh` - 更新Docker容器环境变量传递

### ✅ **优化效果**
- **代码简化**: 移除了多处URL拼接逻辑，代码更简洁
- **维护性提升**: 环境变量配置更直观，减少配置错误
- **一致性改进**: 统一了URL配置方式，提高代码一致性
- **向后兼容**: 保持了原有功能不变，只是简化了实现方式

### 🔧 **Docker启动命令简化**
- **问题**: Docker启动命令中包含大量重复的环境变量设置，与.env文件重复
- **优化**: 简化Docker启动命令，统一使用.env文件管理配置
  - ✅ 移除Docker命令中的大部分 `-e` 参数
  - ✅ 只保留真正需要动态设置的变量：`SERVICE_MODE`, `NODE_ENV`, `PORT`
  - ✅ 所有 `NEXT_PUBLIC_*` 变量统一在.env文件中管理
  - ✅ 启动脚本保留备用设置，确保向后兼容

### ✅ **简化后的优势**
- **配置集中**: 所有环境变量在.env文件中统一管理
- **减少重复**: 避免Docker命令和.env文件的重复配置
- **易于维护**: 修改配置只需编辑.env文件
- **清晰明了**: Docker命令更简洁，专注于服务启动逻辑

### 🗂️ **.env文件重构优化**
- **问题**: 环境变量配置混乱，分类不清晰，存在重复配置
- **优化**: 按功能模块重新组织.env文件结构
  - 🔧 **后端服务配置**: 端口、数据库、CORS、会话等
  - 🎨 **UI前端服务配置**: 端口、路径、服务URL等
  - 📊 **PPT前端服务配置**: 端口、路径、服务控制等
  - 🌐 **通用前端配置**: API地址、Next.js配置等
  - 📝 **日志系统配置**: 前后端日志配置统一管理
  - 🤖 **AI模型配置**: 各种AI模型的API配置

### 🧹 **配置清理优化**
- **移除重复**: 删除重复的 `NEXT_TELEMETRY_DISABLED` 配置
- **移除无用**: 清理不再使用的环境变量
- **路径统一**: 所有 `NEXT_PUBLIC_*_BASE_PATH` 变量统一在.env中管理
- **注释优化**: 添加清晰的分类标识和使用说明

### ✅ **最终效果**
- **Docker命令极简**: UI前端只需3个 `-e` 参数，PPT前端只需3个 `-e` 参数
- **配置一目了然**: .env文件按功能分类，易于理解和维护
- **零重复配置**: 彻底消除Docker命令和.env文件的重复
- **向前兼容**: 保持所有功能正常，只是配置更简洁

---

## [5.9.5] - 2025-08-27 - 后端日志文件结构优化 📁

### 🔧 **MongoDB日志文件组织优化**
- **问题**：MongoDB日志文件混乱，分散在根目录
  - ❌ 多个重复的MongoDB日志文件：`mongodb.log`和`mongodb.log.xxx`
  - ❌ 日志文件没有统一的目录结构
- **修复**：创建专门的MongoDB日志目录
  - ✅ 创建`./data/logs/mongodb/`子目录
  - ✅ 所有MongoDB日志统一放在mongodb目录下
  - ✅ 包括：`mongodb.log`, `mongodb-stdout.log`, `mongodb-stderr.log`
  - ✅ 清理根目录下的重复日志文件

### 🔧 **FastAPI和Supervisord日志记录修复**
- **问题**：FastAPI和Supervisord日志文件为空
  - ❌ `fastapi.log`和`supervisord.log`都是空文件
  - ❌ 生产模式没有正确使用supervisor管理服务
  - ❌ `deploy-offline.sh`中缺少`NODE_ENV`环境变量传递
- **修复**：完善生产模式日志记录
  - ✅ 修复`deploy-offline.sh`中`NODE_ENV`环境变量传递问题
  - ✅ 生产模式现在正确使用supervisor管理MongoDB和FastAPI服务
  - ✅ 更新supervisor配置文件，日志输出到正确的目录
  - ✅ FastAPI日志记录到`backend/fastapi.log`（包含应用启动、MongoDB连接等信息）
  - ✅ Supervisord日志记录到`backend/supervisord.log`（包含服务管理信息）

### 🔧 **Dockerfile配置修复**
- **问题1**：容器内supervisor配置文件使用旧路径，需要重新构建镜像
  - ❌ 镜像构建时复制的配置文件路径不正确
  - ❌ 每次启动容器都需要手动修改配置文件
- **修复1**：在Dockerfile中直接修复supervisor配置
  - ✅ 在镜像构建时使用`sed`命令修复所有日志路径
  - ✅ 在镜像构建时创建完整的日志目录结构
  - ✅ 创建`rebuild-image.sh`脚本，方便重新构建镜像

- **问题2**：后端启动时遇到`crontab: command not found`错误
  - ❌ Ubuntu 22.04基础镜像中没有安装cron服务
  - ❌ 定时任务设置失败，影响日志管理
- **修复2**：在Dockerfile中安装cron服务并优化错误处理
  - ✅ 在系统依赖中添加`cron`包
  - ✅ 优化启动脚本中的crontab错误处理
  - ✅ 添加crontab可用性检查和友好的错误提示

### ✅ **优化结果**
- **日志结构清晰**：按服务类型组织，MongoDB和Backend分别有独立目录
- **文件命名规范**：只保留带时间戳的MongoDB日志文件，去除重复文件
- **内容记录完整**：所有日志文件都有正确的内容记录，不再是空文件
- **生产模式正常**：supervisor正确管理服务，日志输出到指定位置
- **镜像配置正确**：重新构建后的镜像包含正确的supervisor配置

---

## [5.9.4] - 2025-08-27 - 统一日志架构完整修复 ✅

### 🔧 **UI前端响应内容日志修复**
- **问题**：UI前端只记录请求内容日志，缺少响应内容日志
  - ❌ 流式响应使用`fetch()`绕过了axios响应拦截器
  - ❌ `logResponseContent()`没有被调用
- **修复**：在流式响应处理完成后手动记录响应内容
  - ✅ 修改`generateAI()`返回`{stream, requestId, sessionId}`
  - ✅ 添加`logStreamResponseContent()`方法
  - ✅ 在AI响应完成后调用响应内容日志记录

### 🔧 **PPT后端LLM调用日志修复**
- **问题1**：PPT大纲生成的LLM调用没有日志记录
  - ❌ 缺少`log_llm_request()`和`log_llm_response()`调用
- **修复1**：为PPT大纲生成添加LLM日志记录
  - ✅ 添加LLM请求日志记录（异步，不阻塞）
  - ✅ 添加LLM响应日志记录（异步，不阻塞）
  - ✅ 添加错误情况下的LLM响应日志记录
  - ✅ 导入必要模块（`asyncio`, `log_llm_request`, `log_llm_response`）

- **问题2**：PPT生成过程的LLM调用没有日志记录
  - ❌ PPT生成时每个页面的LLM调用都没有记录
  - ❌ 只有前端日志，缺少后端LLM日志
- **修复2**：为PPT生成的每个页面添加LLM日志记录
  - ✅ 为每个PPT页面生成独立的请求ID和会话ID
  - ✅ 记录每个页面的LLM请求和响应（异步，不阻塞）
  - ✅ 记录页面级别的错误响应和持续时间
  - ✅ 支持多页面PPT的完整日志追踪

### 🔧 **后续修复**
- **后端导入错误**：修正PPT后端的`log_llm_request`导入路径
  - ❌ 错误路径：`from app.services.log_service import`
  - ✅ 正确路径：`from app.utils.logger import`
- **UI前端TypeScript错误**：修复`generateAI`返回类型变更导致的编译错误
  - ❌ 类型不匹配：`{stream, requestId, sessionId}` vs `ReadableStream`
  - ✅ 正确解构：从返回对象中提取`stream`传递给`handleAIStream`

### ✅ **修复结果**
- **UI前端日志完整**：现在包含请求状态、请求内容、响应状态、响应内容四种日志
- **PPT后端LLM日志完整**：
  - ✅ PPT大纲生成的LLM调用完整记录
  - ✅ PPT生成过程中每个页面的LLM调用完整记录
  - ✅ 支持多页面PPT的独立日志追踪
- **架构统一**：所有前端和后端都使用统一的日志记录机制
- **性能优化**：LLM日志记录使用异步方式，不阻塞主流程
- **编译成功**：所有服务都正常启动并运行

---

## [5.9.3] - 2025-08-27 - PPT前端logger重复函数修复 🔧

### 🔧 **PPT前端编译错误修复**
- **问题**：PPT前端logger.ts中存在重复的函数定义，导致TypeScript编译失败
  - ❌ 重复的`logOutlineResponse`函数（第115行和第182行）
  - ❌ 重复的`logResponseContent`函数（第182行和第229行）
- **修复**：清理重复函数定义，保留原有功能
  - ✅ 保留第115行的`logOutlineResponse`函数（用于记录大纲JSON响应）
  - ✅ 保留第229行的`logResponseContent`函数（用于记录一般响应内容）
  - ✅ 删除第182行的重复函数定义

### ✅ **修复结果**
- **编译成功**：PPT前端成功构建并启动
- **服务正常**：所有三个服务（后端、UI前端、PPT前端）都正常运行
- **功能完整**：保留了所有原有的日志记录功能
- **架构统一**：PPT前端现在完全兼容统一日志架构

---

## [5.9.2] - 2025-08-27 - 统一日志架构完全修复 ✅

### 🎯 **统一日志根目录架构**
- **架构重构成功**：实现了统一的日志根目录架构，彻底解决了日志路径混乱问题
  - ✅ **统一容器映射**：只有后端容器映射日志目录 `data/logs:/app/logs`
  - ✅ **移除多余映射**：移除了UI前端和PPT前端容器的日志映射
  - ✅ **路径生成修复**：修复了前端和后端日志路径生成逻辑
  - ✅ **启动脚本优化**：简化前端启动脚本，统一由后端管理日志目录

### 🏗️ **架构原理**
- **日志写入统一化**：所有日志文件都由后端容器写入
  - 前端日志：通过API发送到后端 → 后端写入文件
  - 后端日志：后端直接写入文件
  - MongoDB日志：在后端容器中写入文件

### 📊 **完全正确的日志结构**
```
data/logs/
├── backend/                    # 后端服务日志
│   ├── status/                # API状态日志
│   └── content/               # API内容日志
├── ui-frontend/               # UI前端日志（由后端写入）
│   ├── status/                # 请求/响应状态
│   └── content/               # 请求/响应内容
├── ppt-frontend/              # PPT前端日志（由后端写入）
│   ├── status/
│   └── content/
└── mongodb/                   # MongoDB日志
```

### ✅ **验证成功**
- **功能测试**：AI请求完全正常，生成蓝色按钮HTML代码
- **日志生成**：所有日志文件正确生成在目标位置
- **网络请求**：3个前端日志API调用全部成功（状态+内容+响应）
- **时间同步**：所有日志文件时间戳一致，证明架构工作正常

---

## [5.9.1] - 2025-08-27 - 日志系统路径修复 🔧

### 🔧 **路径修复**
- **前端日志路径修复**：解决了前端日志写入错误位置的问题
  - ✅ **修复前端日志路径**：从错误的 `backend/ui-frontend/` 修正为正确的 `ui-frontend/`
  - ✅ **添加容器卷映射**：为后端容器添加 `logs-root` 映射，解决跨容器日志写入问题
  - ✅ **修复启动脚本**：后端、UI前端、PPT前端启动时自动创建完整目录结构
  - ✅ **修复API客户端**：UI前端和PPT前端正确集成logger，发送日志到后端API

### 📊 **修复成果**
- **新的正确日志结构**：
  - ✅ `data/logs/ui-frontend/status/requests-2025-08-27.log` - UI前端请求状态
  - ✅ `data/logs/ui-frontend/status/responses-2025-08-27.log` - UI前端响应状态
  - ✅ `data/logs/ui-frontend/content/requests-2025-08-27.log` - UI前端请求内容
  - ⚠️ 响应内容日志仍需修复

### ⚠️ **待修复问题**
- **后端日志路径重复**：`backend/backend/` 需要修复
- **PPT前端路径重复**：`ppt-frontend/ppt-frontend/` 需要修复
- **响应内容日志缺失**：前端API客户端响应拦截器需要完善
- **MongoDB日志位置**：应该在独立的 `mongodb/` 目录下

---

## [5.9.0] - 2025-08-27 - 日志架构清理与优化 🧹

### 🧹 **架构清理**
- **移除旧日志架构**：完全清理了旧的日志架构代码和文件
  - ✅ **后端清理**：移除了logger.py中的旧架构支持代码
    - 删除了 `get_legacy_file_path()` 方法
    - 删除了 `_write_to_legacy_file()` 方法
    - 简化了 `_flush_buffer()` 方法，只保留新架构写入逻辑
  - ✅ **前端清理**：移除了前端logger中的向后兼容代码
    - 清理了UI前端和PPT前端logger的旧环境变量兼容逻辑
    - 简化了logger构造函数，只保留新的LOG_MODE配置
  - ✅ **中间件清理**：完全移除了旧的LoggingMiddleware
    - 从main.py中移除了LoggingMiddleware的导入和使用
    - 删除了middleware.py中创建旧日志文件的代码
    - 避免了api-status.log和api-content.log等旧文件的创建

### 📁 **日志文件结构优化**
- **纯净的新架构**：只生成必要的结构化日志文件
  - ✅ **后端日志**：
    - `data/logs/backend/status/llm-requests-2025-08-27.log`
    - `data/logs/backend/status/llm-responses-2025-08-27.log`
    - `data/logs/backend/content/llm-requests-2025-08-27.log`
    - `data/logs/backend/content/llm-responses-2025-08-27.log`
  - ✅ **前端日志**：
    - `data/logs/backend/ui-frontend/status/requests-2025-08-27.log`
    - `data/logs/backend/ui-frontend/status/responses-2025-08-27.log`
    - `data/logs/backend/ui-frontend/content/requests-2025-08-27.log`
  - ❌ **不再生成旧文件**：
    - 不再生成 `api-status.log`、`llm-status.log`、`ui-frontend/status.log` 等旧架构文件

### 🔧 **功能验证**
- **完整测试通过**：清理后的日志系统功能完全正常
  - ✅ **前端日志功能**：浏览器控制台正确显示日志，网络请求成功发送
  - ✅ **后端日志接收**：后端正确接收并处理所有前端日志请求
  - ✅ **文件生成正确**：只生成新架构的结构化日志文件
  - ✅ **内容记录完整**：日志内容包含所有必要的状态和内容信息

### 🏗️ **技术改进**
- **代码简化**：移除了大量冗余的向后兼容代码，提高了代码可维护性
- **性能优化**：减少了重复的文件写入操作，提高了日志记录效率
- **架构统一**：统一使用新的结构化日志架构，消除了架构不一致的问题

## [5.8.0] - 2025-08-27 - 前端日志系统修复 🔧

### 🔧 **修复**
- **前端日志系统完全修复**：解决了UI前端日志功能无法正常工作的问题
  - ✅ **环境变量配置修复**：在部署脚本中添加了缺失的前端日志环境变量
    - `NEXT_PUBLIC_LOG_MODE=full`
    - `NEXT_PUBLIC_LOG_LEVEL=2`
    - `NEXT_PUBLIC_ENABLE_CONTENT_LOG=true`
    - `NEXT_PUBLIC_LOG_ENABLED=true`
  - ✅ **API客户端重构**：修复了fetch方法绕过axios拦截器的问题
    - 重构了 `generateAI()` 和 `editAI()` 方法，确保所有AI请求都经过日志记录
    - 添加了完整的请求状态、响应状态和请求内容日志记录
  - ✅ **日志功能验证**：验证了前端日志系统的完整功能
    - 浏览器控制台正确显示 `[UI-FRONTEND-STATUS]` 和 `[UI-FRONTEND-CONTENT]` 日志
    - 网络请求正确发送到 `/api/logs/frontend` 端点
    - 后端正确接收并处理前端日志请求

### 📁 **日志文件生成**
- **新架构日志文件**：
  - `data/logs/backend/ui-frontend/status/requests-2025-08-27.log`
  - `data/logs/backend/ui-frontend/status/responses-2025-08-27.log`
  - `data/logs/backend/ui-frontend/content/requests-2025-08-27.log`
- **旧架构日志文件**（向后兼容）：
  - `data/logs/backend/ui-frontend/status.log`
  - `data/logs/backend/ui-frontend/content.log`

### 🏗️ **技术改进**
- **部署脚本优化**：为UI前端和PPT前端容器添加了完整的日志环境变量配置
- **日志架构验证**：确认了结构化日志架构的正确性和向后兼容性
- **错误排查流程**：建立了完整的前端日志问题排查和修复流程

## [5.7.0] - 2025-08-27 - 后端日志架构重构v2.0 🎉

### 🎯 **重大功能**
- **结构化日志系统完全实现**：按类型、日期、请求/响应分离的完整日志架构
- **内容日志功能上线**：记录完整的LLM通信内容，支持详细的调试和分析
- **环境变量优化**：支持 `LOG_MODE=full` 一键切换日志模式

### ✅ **已完成功能**
- **新的日志架构**：
  - ✅ **按类型分类**：`status/`（状态日志）和 `content/`（内容日志）目录
  - ✅ **按日期组织**：文件名包含日期，如 `llm-requests-2025-08-27.log`
  - ✅ **请求/响应分离**：LLM请求和响应分别记录在不同文件中
- **状态日志功能**：记录模型、参数、耗时、响应长度等关键信息
- **内容日志功能**：记录完整的messages数组、参数和响应数据
- **向后兼容**：保持现有API不变，继续写入旧的日志文件
- **容器文件挂载**：宿主机和容器内文件完全同步

### 🔧 **技术实现**
- **LogEntry类扩展**：添加 `content_type` 和日期处理逻辑
- **AsyncLogger重构**：支持新旧架构并行写入，确保平滑迁移
- **环境变量支持**：`LOG_MODE` 配置模式，向后兼容旧的环境变量
- **文件路径优化**：结构化的文件路径生成和目录管理

### 📁 **当前日志架构**
```
/data/logs/backend/
├── status/
│   ├── llm-requests-2025-08-27.log    # LLM请求状态
│   └── llm-responses-2025-08-27.log   # LLM响应状态
├── content/
│   ├── llm-requests-2025-08-27.log    # LLM请求内容
│   └── llm-responses-2025-08-27.log   # LLM响应内容
├── api-status.log                     # 旧架构兼容
├── llm-status.log                     # 旧架构兼容
└── mongodb.log.*                      # MongoDB日志
```

### 🚀 **下一阶段计划**
- **阶段2**：前端日志系统实现
- **阶段3**：服务日志整合
- **阶段4**：MongoDB日志独立
- **阶段5**：最终验证和优化

---

## [5.6.0] - 2025-08-27 - Log系统v5.0重大修复 🔧

### 🎯 **重大修复**
- **API状态log功能完全修复**：解决了AI请求卡顿问题，恢复正常的流式响应
- **智能中间件升级**：新增流式响应识别、UUID请求追踪、同步文件写入
- **AI功能完全恢复**：修复了流式响应处理，AI生成功能完全正常

### ✅ **已完成功能**
- **API状态log**：完全正常工作，支持请求/响应记录、流式响应识别、UUID追踪
- **中间件优化**：使用同步文件写入确保log记录的可靠性，不阻塞流式响应
- **错误处理增强**：添加详细的错误处理和调试日志

### 🔧 **技术改进**
- **修复中间件阻塞问题**：解决了异步文件写入导致的AI请求卡顿
- **优化log写入机制**：使用同步写入确保log记录的及时性和可靠性
- **增强流式响应处理**：正确识别和处理流式响应，添加`is_streaming`标识

### ⚠️ **待完善功能**
- **LLM通信log**：代码已添加，需要进一步调试验证
- **前端log功能**：架构已建立，需要解决环境变量传递问题

### 📊 **修复统计**
- **核心问题解决**: AI请求卡顿完全修复
- **log功能恢复**: API状态log完全正常工作
- **代码质量提升**: 增强错误处理和调试能力

## [5.5.0] - 2025-08-26 - 原项目重大更新合并 🚀

### 🎉 **重要更新**
- **合并原项目最新功能**: 包含大量PPT后端功能增强和前端优化
- **版本信息面板**: 新增字段显示更详细的版本信息
- **PPT功能完善**: 后端接口文档、测试脚本、日志记录等全面优化

### 📁 **新增文件**
- `README_PPT.md` - 完整的PPT接口文档(273行)
- `backend/ppt_test_api.py` - PPT API测试脚本(338行)
- 更新`.gitignore`和`requirements.txt`

### 🔧 **功能改进**
- **PPT生成提示信息格式优化**: 取消前端调用时输入完整大纲
- **增强PPT日志记录**: 更好的调试和监控支持
- **首页生成问题修复**: 针对生成两次问题修改提示词
- **新增Qwen2.5 VL 72B模型**: 支持更强大的视觉语言模型
- **版本信息面板字段扩展**: 显示更多系统信息

### 📊 **技术改进**
- 完善PPT下载接口的html2pptx功能
- 优化PPT生成相关功能
- 增强错误处理和日志记录
- 改进模型配置和管理

### 📈 **合并统计**
- **提交数**: 15个新提交
- **文件变更**: 11个文件
- **新增行数**: 658行
- **删除行数**: 36行

## [5.4.0] - 2025-08-26 - PPT前端TypeScript类型系统修复 🔧

### 🐛 **TypeScript编译错误修复**
- **修复前端跳转功能**: 解决PPT前端跳转到UI前端时的环境变量引用错误
- **创建本地types文件**: 在ppt-front/types/index.ts中重新导出shared/types
- **统一sessionDir类型**: 将所有sessionDir相关类型从string|null改为string|undefined
- **修复类型导入路径**: 统一使用@/types导入，避免相对路径问题

### ✅ **解决的问题**
- **生产模式编译失败**: 修复"Cannot find module shared/types"错误
- **类型不匹配错误**: 修复"Type 'null' is not assignable to type 'string | undefined'"
- **前端跳转失败**: 修复PPT前端跳转到UI前端时的URL拼接错误
- **Docker健康检查**: 移除导致404错误的健康检查配置

### 🔧 **技术改进**
- **类型系统一致性**: 统一所有sessionDir相关接口使用string|undefined
- **路径映射优化**: 通过本地types文件解决tsconfig.json路径映射限制
- **最佳实践**: 使用undefined而不是null，符合TypeScript可选属性规范
- **代码质量**: 消除所有TypeScript编译警告和错误

### 📁 **修改的文件**
- `ppt-front/types/index.ts` (新建)
- `ppt-front/components/editor/index.tsx`
- `ppt-front/components/editor/history/index.tsx`
- `ppt-front/components/editor/ask-ai/index.tsx`
- `ppt-front/components/editor/preview/index.tsx`
- `ppt-front/lib/ppt-api.ts`
- `ui-front/components/editor/index.tsx`
- `docker/Dockerfile.offline`

### 🧪 **测试验证**
- ✅ PPT前端生产模式构建成功
- ✅ UI前端与PPT前端双向跳转正常
- ✅ 所有TypeScript类型检查通过
- ✅ Docker镜像构建成功

---

## [5.3.9] - 2025-08-25 - 项目配置结构重构 🏗️

### 🏗️ **配置结构重构**
- **移动docker配置**: 将config/docker/内容移动到项目根目录/docker/
- **移动环境配置**: 将config/.env移动到项目根目录/.env
- **删除config目录**: 完全移除config/目录，简化项目结构
- **修复部署脚本**: 解决deploy-offline.sh符号链接问题，使用真实文件

### 🔧 **路径更新**
- **deploy-offline.sh**: 更新所有config/路径引用为根目录路径
- **Dockerfile.offline**: 修正COPY路径引用
- **批量替换**: 使用脚本批量修复所有路径引用

### 📁 **新目录结构**
```
joinai-vibe-coding/
├── .env                    # 环境变量配置（从config/.env移动）
├── docker/                 # Docker配置目录（从config/docker/移动）
│   ├── Dockerfile.offline  # 镜像构建文件
│   ├── scripts-offline/    # 启动脚本
│   └── supervisor/         # supervisor配置
└── deploy-offline.sh       # 部署脚本（真实文件）
```

### ✅ **验证结果**
- **部署脚本**: 可正常运行，权限正确
- **服务状态**: 检查功能正常
- **配置引用**: 所有路径引用正确更新

### 📁 **影响文件**
- `config/` - 完全删除目录
- `.env` - 移动到根目录
- `docker/` - 从config/docker/移动到根目录
- `deploy-offline.sh` - 符号链接改为真实文件，更新所有路径引用

---

## [5.3.8] - 2025-08-25 - 统一docker配置目录 🔧

### 🔧 **配置统一**
- **修复路径引用**: 修正deploy-offline.sh中的docker脚本路径引用
- **删除重复目录**: 移除项目根目录下的docker/目录
- **统一配置管理**: 所有docker相关配置现在统一在config/docker/目录
- **路径修正**: PPT前端启动脚本路径从docker/改为config/docker/

### 🗂️ **目录结构优化**
- **删除**: `docker/scripts-offline/` - 重复的脚本目录
- **保留**: `config/docker/` - 统一的docker配置目录
- **修复**: `deploy-offline.sh` - 使用正确的配置文件路径

### 📁 **影响文件**
- `deploy-offline.sh` - 修正PPT前端脚本路径引用
- `docker/` - 完全移除重复的docker目录

---

## [5.3.7] - 2025-08-25 - 清理测试文件 🧹

### 🧹 **代码库清理**
- **移除test_result目录**: 删除不必要的测试结果文件
- **文件清理**: 移除test_result_1.html和接口说明文档
- **gitignore完善**: test_result/目录已在.gitignore中正确忽略
- **保持整洁**: 避免提交测试临时文件，保持代码库整洁

### 📁 **影响文件**
- `test_result/` - 完全移除测试结果目录
- `.gitignore` - 已包含test_result/忽略规则

---

## [5.3.6] - 2025-08-25 - README文档重构优化 📚

### 📚 **文档重构**
- **内容精简**: 重构README.md，聚焦核心功能和使用方法
- **结构优化**: 重新组织文档结构，突出双前端架构特色
- **信息更新**: 更新最新的架构图、技术栈和目录结构
- **使用指南**: 简化部署步骤，突出一键启动体验

### 🎯 **重点内容**
- **双前端架构**: 详细介绍UI前端(3010) + PPT前端(3011) + 后端(8079)架构
- **技术栈展示**: 完整的前端、后端、部署技术栈说明
- **核心功能**: 突出PPT智能制作等最新功能特性
- **部署脚本**: 简化部署脚本使用说明，聚焦常用命令

### 🔧 **文档优化**
- **架构图更新**: 展示最新的双前端+统一后端架构
- **目录结构**: 反映当前的ui-front、ppt-front、backend分离结构
- **版本信息**: 更新镜像版本为arm64-v4/amd64-v4
- **访问地址**: 明确UI前端和PPT前端的不同访问路径

### 📁 **影响文件**
- `README.md` - 完全重构，内容精简至210行，聚焦核心功能

---

## [5.3.5] - 2025-08-24 - PPT前端环境统一优化 🎨

### 🎨 **PPT前端环境统一**
- **依赖统一**: 将PPT前端的package-lock.json与UI前端保持完全一致
- **镜像优化**: 在构建时预安装统一的前端依赖到/app/node_modules
- **启动方式**: UI前端和PPT前端使用相同的镜像和依赖，只挂载不同的代码目录
- **问题识别**: 发现挂载覆盖预安装依赖的问题，需要进一步优化挂载策略

### 🔧 **技术实现**
- **Dockerfile简化**: 只预安装一套前端依赖，UI和PPT共用
- **启动脚本统一**: 两个前端使用相同的依赖检查逻辑
- **构建成功**: 新镜像 `joinai-offline:arm64-v4` 构建完成
- **部分成功**: UI前端正常启动，PPT前端需要解决挂载覆盖问题

### 🔧 **Volume挂载保护方案**
- **方案A实现**: 使用 `-v /app/node_modules` 匿名volume保护预安装依赖
- **挂载策略**: 代码目录挂载到/app，但node_modules使用独立volume
- **技术原理**: Docker volume优先级高于bind mount，保护镜像中的依赖

### 📊 **最终状态**
- ✅ **UI前端**: 正常运行 (端口3010) - 使用统一依赖
- ✅ **PPT前端**: 正常运行 (端口3011) - 使用统一依赖
- ✅ **后端**: 正常运行 (端口8079)
- ✅ **统一镜像**: `joinai-offline:arm64-v4` 成功支持两个前端

### 🎉 **问题完全解决！**
- **根本原因**: 特定的basePath路径 `/agentV2/general-agent/vibe-coding-ppt` 触发了Next.js webpack模块解析bug
- **解决方案**: 将basePath改为更简短的路径 `/agentV2/general-agent/ppt`
- **已修复问题**:
  - ✅ layout.tsx中的data变量未定义问题
  - ✅ API配置统一使用NEXT_PUBLIC_API_URL
  - ✅ Pages Router与App Router冲突问题（删除pages目录）
  - ✅ puppeteer依赖清理（从两个前端的package.json中移除）
  - ✅ **webpack模块加载错误完全解决**
  - ✅ **basePath路径优化**: 从长路径改为短路径避免webpack bug
- **当前状态**: PPT前端完全正常工作，所有功能可用
- **技术发现**: 通过深度对比分析发现，问题不在basePath机制本身，而是特定的长路径触发了Next.js内部bug
- **配置更新**: 更新了所有相关文件中的路径引用，包括组件、API客户端、常量文件等
- **静态资源路径修复**: 修复了globals.css中所有字体路径和背景图片路径的basePath前缀问题
- **PPT背景图片修复**: 修复了4个CSS文件中slide_background.png的路径问题

### 🎯 **目标达成**
- ✅ **一个镜像**: 所有服务使用同一个镜像 `joinai-offline:arm64-v4`
- ✅ **统一依赖**: UI和PPT前端使用完全相同的node_modules
- ✅ **分别启动**: 两个前端容器独立运行，挂载各自的代码目录
- ✅ **热重载**: 开发模式支持代码修改自动更新
- 🔄 **PPT前端**: 需要解决webpack模块加载问题

---

## [5.3.4] - 2025-08-24 - React Hydration Mismatch修复 🐛

### 🐛 **Hydration Mismatch修复**
- **问题根因**: Preview组件中的`getBaseUrl()`函数在服务端和客户端返回不同值
- **服务端渲染**: `<base href="">` (空字符串)
- **客户端渲染**: `<base href="http://localhost:3010/agentV2/general-agent/vibe-coding/">` (完整URL)
- **React错误**: "A tree hydrated but some attributes of the server rendered HTML didn't match"

### 🔧 **修复方案（彻底解决）**
- **客户端延迟渲染**: 使用`useState`和`useEffect`确保baseUrl只在客户端设置
- **避免服务端差异**: 服务端渲染时`srcDoc={undefined}`，客户端hydration后才设置内容
- **状态管理**: `const [isClient, setIsClient] = useState(false)` 控制渲染时机
- **条件渲染**: `!isClient ? undefined : ...` 确保服务端和客户端HTML一致
- **函数参数化**: 将`processHtmlForIframe`改为接受baseUrl参数，避免重复调用
- **保持功能完整**: 不影响iframe资源加载和路径解析，只是延迟到客户端执行

### 📝 **具体修改**
- **UI前端**: `ui-front/components/editor/preview/index.tsx`
- **PPT前端**: `ppt-front/components/editor/preview/index.tsx`
- **关键优化**:
  1. **客户端状态**: `const [isClient, setIsClient] = useState(false);`
  2. **延迟设置**: `useEffect(() => { setIsClient(true); setBaseUrl(getBaseUrl()); }, []);`
  3. **条件渲染**: `srcDoc={!isClient ? undefined : ...}`
  4. **PPT模式优化**: `const pptSrcDoc = useMemo(() => {...}, [mode, html, baseUrl, isClient]);`
  5. **函数参数化**: `processHtmlForIframe(html, baseUrl)`
- **修复逻辑**:
  ```typescript
  const getBaseUrl = () => {
    const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/agentV2/general-agent/vibe-coding';

    if (typeof window === 'undefined') {
      // 服务端：使用环境变量
      const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3010';
      const origin = baseUrl.replace(/\/agentV2\/.*$/, '') || 'http://localhost:3010';
      return `${origin}${basePath}/`;
    }

    // 客户端：使用window.location
    return `${window.location.origin}${basePath}/`;
  };
  ```

### ✅ **修复效果**
- **消除hydration错误**: 服务端和客户端生成相同的HTML
- **保持功能正常**: iframe资源加载和预览功能不受影响
- **提升用户体验**: 消除浏览器控制台错误警告

---

## [5.3.3] - 2025-08-24 - 环境变量路径修复 🔧

### 🔧 **路径修复**
- **修复.env文件路径**: 所有引用从 `.env` 更新为 `config/.env`
- **后端启动修复**: `--env-file .env` → `--env-file config/.env`
- **配置加载修复**: 所有 `if [ -f .env ]` → `if [ -f config/.env ]`
- **日志信息更新**: 显示正确的配置文件路径

### 🎯 **修复范围**
- **主要启动函数**: `start_all_services()`, `start_dev_mode()`, `start_prod_mode()`
- **单独服务管理**: `start-backend`, `start-ui-front`, `start-ppt-front`
- **向后兼容命令**: 所有旧命令的.env路径
- **Docker启动参数**: 后端服务的环境变量文件路径

### 🐛 **问题解决**
- **彻底解决**: `docker: open .env: no such file or directory` 错误
- **配置加载正常**: 所有模式都能正确加载环境变量
- **开发模式修复**: `./deploy-offline.sh dev` 正常工作

---

## [5.3.2] - 2025-08-24 - 容器命名统一优化 🏷️

### 🏷️ **容器命名重构**
- **UI前端容器**: `joinai-v5-frontend-offline` → `joinai-ui-frontend-offline`
- **变量重命名**: `FRONTEND_CONTAINER` → `UI_FRONTEND_CONTAINER`
- **函数重命名**:
  - `start_frontend()` → `start_ui_frontend()`
  - `stop_frontend()` → `stop_ui_frontend()`
  - `show_frontend_logs()` → `show_ui_frontend_logs()`

### 🔧 **内部一致性优化**
- **统一命名规范**: 所有UI前端相关的变量、函数、容器名都使用 `ui_frontend` 或 `ui-frontend`
- **显示文本更新**: "主前端服务" → "UI前端服务"
- **日志标题更新**: "主前端日志" → "UI前端日志"

### 📊 **命名对比**
| 组件 | 旧名称 | 新名称 |
|------|--------|--------|
| UI前端容器 | `joinai-v5-frontend-offline` | `joinai-ui-frontend-offline` |
| PPT前端容器 | `joinai-ppt-frontend-offline` | `joinai-ppt-frontend-offline` (保持) |
| 后端容器 | `joinai-v5-backend-offline` | `joinai-v5-backend-offline` (保持) |

### 🔄 **向后兼容性**
- **命令兼容**: 所有旧命令仍然可用，会显示迁移提示
- **平滑迁移**: 用户需要停止旧容器并重新启动以使用新的容器名称

---

## [5.3.1] - 2025-08-24 - 启动脚本命名优化 🔧

### 🔧 **命令重命名**
- **统一命名规范**: 将所有frontend相关命令改为ui-front，与ppt-front并列
- **新命令**:
  - `start-ui-front` (原 `start-frontend`)
  - `stop-ui-front` (原 `stop-frontend`)
  - `logs-ui-front` (原 `logs-frontend`)
  - `start-ppt-front` (原 `start-ppt`)
  - `stop-ppt-front` (原 `stop-ppt`)
  - `logs-ppt-front` (原 `logs-ppt`)

### 🔄 **向后兼容性**
- **保留旧命令**: 所有旧命令仍然可用，会显示迁移提示
- **渐进式迁移**: 用户可以逐步迁移到新命令，无需立即更改脚本
- **清晰提示**: 使用旧命令时会显示新命令建议

### 📖 **帮助文档更新**
- **端口说明**: "主前端" → "UI前端"
- **示例更新**: 所有示例使用新的命令格式
- **日志提示**: 统一使用新的命令格式

---

## [5.3.0] - 2025-08-24 - 项目架构重构 🏗️

### 🏗️ **重大架构重构**
- **目录结构重构**: 将UI前端和PPT前端完全分离为独立的平级目录
- **共享资源统一**: 创建shared目录统一管理public、types等共享资源
- **配置集中管理**: 所有配置文件移至config目录，便于统一管理
- **Docker挂载优化**: 使用只读挂载共享资源，避免重复和冲突

### 🔧 **新目录结构**
```
joinai-vibe-coding/
├── ui-front/            # UI前端（独立）
├── ppt-front/           # PPT前端（独立）
├── shared/              # 共享资源
│   ├── public/          # 共享静态资源
│   └── types/           # 共享类型定义
├── config/              # 配置文件
│   ├── .env             # 环境变量
│   └── docker/          # Docker配置
└── backend/             # 后端
```

### 🐛 **问题解决**
- **彻底解决依赖冲突**: 两个前端使用相同的预安装依赖，避免版本冲突
- **统一启动逻辑**: PPT前端和UI前端使用完全相同的启动架构
- **环境变量修正**: 确保两个前端都能获得正确的API配置
- **共享资源去重**: 消除重复的public和types目录

### 🚀 **部署优化**
- **Docker挂载优化**: 使用只读挂载共享资源，提高安全性
- **构建优化**: 修复Puppeteer下载问题，加快镜像构建速度
- **启动脚本统一**: 两个前端使用相同的启动脚本架构

---

## [5.2.2] - 2025-08-23 - 环境变量架构重构 🏗️

### 🏗️ **架构优化**
- **统一绝对路径**: 所有前端服务统一使用完整的绝对路径，确保跨端口访问正确
- **一步到位配置**: 在Docker启动时直接传入正确的环境变量，移除多层修正逻辑
- **简化启动流程**: 消除UI前端和PPT前端启动方式的不一致性
- **多端口架构适配**: 针对前端(3010/3011)和后端(8079)不同端口的架构优化

### 🔧 **具体改动**
- **deploy-offline.sh**: 统一两个前端的环境变量配置，使用完整的API路径
- **start-frontend.sh**: 移除环境变量修正逻辑，改为备用设置
- **.env文件**: 更新为绝对路径配置，添加多端口架构说明

### 🐛 **问题修复**
- **修复相对路径解析错误**: 解决前端使用自身端口解析API路径的问题
- **统一启动逻辑**: UI前端和PPT前端使用一致的环境变量传递方式
- **确保跨端口访问**: 前端正确访问后端8079端口的API服务

### 🔧 **PPT前端启动架构统一**
- **统一启动逻辑**: PPT前端和UI前端使用完全相同的启动架构
- **新增SERVICE_MODE**: 支持 `ppt-frontend` 服务模式，与 `frontend` 和 `backend` 并列
- **专门启动脚本**: `start-ppt-frontend.sh` 提供完整的环境变量修正层
- **主启动脚本更新**: `start.sh` 支持三种服务模式的自动路由
- **环境变量修正**: 确保PPT前端获得正确的API配置

---

## [5.2.1] - 2025-08-23 - PPT API客户端优化 🔧

### 🔧 **PPT前端优化**
- **API客户端重构**: 参考主UI前端模式，使用静态常量定义PPT_API_BASE_URL
- **环境变量处理优化**: 修复重启后baseUrl构建错误的问题
- **调试信息增强**: 添加详细的API配置调试日志，便于问题排查
- **运行时验证**: 增加baseUrl格式验证，确保API路径正确
- **代码简化**: 移除PPTApiConfig接口，简化客户端创建流程

### 🐛 **问题修复**
- **修复API路径错误**: 解决重启后出现`POST http://localhost:8079/upload`路径错误的问题
- **统一API模式**: 与主UI前端保持一致的API客户端架构

---

## [5.2.0] - 2025-08-22 - PPT生成功能集成 🎯

### 🎯 **重大功能更新**
- **PPT助手前端**: 新增独立的PPT生成前端应用（端口3011）
- **双前端架构**: 实现UI前端和PPT前端分离，后端统一的架构
- **完整PPT工作流**: 文件上传 → 大纲生成 → 大纲编辑 → PPT生成 → 文件下载

### 🎨 **PPT前端功能**
- **文件上传支持**: 支持PDF、DOCX、TXT文件上传和解析
- **AI大纲生成**: 基于上传文件内容智能生成PPT大纲
- **可视化大纲编辑**: 支持大纲的可视化编辑和调整
- **流式PPT生成**: 实时显示PPT生成进度和状态
- **HTML转PPT**: 集成专业的HTML2PPT转换服务

### 🔧 **后端API扩展**
- **POST /api/ppt/upload** - 文件上传和文本提取
- **POST /api/ppt/generate_outline** - AI大纲生成（流式响应）
- **POST /api/ppt/modify_outline** - 大纲修改和优化
- **POST /api/ppt/generate_ppt** - PPT生成（流式响应）
- **GET /api/ppt/download/{filename}** - PPT文件下载

### 🗄️ **PPT处理模块**
- **文档解析工具**: 支持PDF、DOCX、TXT文件内容提取
- **提示词管理**: 专门的PPT生成提示词模板系统
- **HTML2PPT转换**: 集成聚智HTML2PPT转换服务
- **文件管理**: 完整的上传文件和生成结果管理

### ⚙️ **部署架构升级**
- **三容器部署**: 主前端(3010) + PPT前端(3011) + 后端(8079)
- **灵活服务控制**: 支持选择性启动PPT服务（--no-ppt参数）
- **统一配置管理**: 扩展.env配置支持PPT服务配置
- **向后兼容**: 不影响现有UI生成功能

### 📁 **新增文件结构**
```
ppt-front/                    # PPT前端应用
├── components/ppt-file-upload/  # PPT文件上传组件
├── lib/ppt-api.ts              # PPT API客户端
├── lib/outline-converter.ts     # 大纲转换工具
└── ...

backend/app/routers/
├── ppt.py                      # PPT路由
└── PPT/                        # PPT处理模块
    ├── file_utils.py           # 文件处理工具
    ├── juzhi_html2pptx.py     # HTML转PPT服务
    └── prompts/               # 提示词模板
```

### 🔄 **技术架构**
- **前端分离**: UI生成和PPT生成功能完全独立
- **后端统一**: 共享API服务、数据库和AI模型
- **代码复用**: 最大化利用现有组件和工具
- **模块化设计**: PPT功能独立，不影响主应用

### 💡 **用户体验**
- **专业PPT工具**: 专门的PPT制作界面和工作流
- **实时进度显示**: 流式响应显示生成进度
- **文件格式支持**: 多种文档格式的智能解析
- **一键生成**: 从文档到PPT的完整自动化流程

---

## [5.1.0] - 2025-08-20 - 数据统计与看板功能 📊

### 📊 新增功能
- **AI调用量统计**: 支持UI模式和PPT模式独立记录调用次数
- **数据看板组件**: 实时显示总调用量和近7天趋势图表
- **版本信息显示**: 新增版本信息组件，便于版本管理
- **实时数据更新**: 支持数据看板的实时刷新和更新

### 🔧 后端API接口
- **GET /api/stats/dashboard** - 获取看板统计数据
- **GET /api/stats/usage-summary** - 获取详细使用统计
- **POST /api/stats/manual-record** - 手动记录调用数据（测试用）

### 🗄️ 数据库模型
- **DailyStats模型**: 每日统计数据存储（日期、UI调用量、PPT调用量）
- **GlobalStats模型**: 全局统计数据存储（总调用量、更新时间）
- **MongoDB集合**: 新增 `daily_stats` 和 `global_stats` 集合

### 🎨 前端组件
- **DashboardInfo组件**: 数据看板显示组件，包含调用量统计和趋势图
- **VersionInfo组件**: 版本信息显示组件
- **Header组件优化**: 集成新的统计和版本信息组件

### 📁 影响文件
- `backend/app/routers/stats.py` - 新增统计API路由
- `backend/app/services/stats_service.py` - 新增统计服务逻辑
- `backend/app/models.py` - 新增统计数据模型
- `backend/app/database.py` - 优化数据库连接处理
- `backend/app/main.py` - 注册stats路由
- `backend/app/routers/ai.py` - 集成调用统计记录
- `backend/gen_mock_stats.py` - 模拟数据生成脚本
- `components/editor/header/dashboard-info.tsx` - 数据看板组件
- `components/editor/header/version-info.tsx` - 版本信息组件
- `components/editor/header/index.tsx` - 头部组件集成

### 🧹 优化改进
- **缓存文件清理**: 移除Python __pycache__ 文件，保持代码库整洁
- **数据库连接优化**: 完善MongoDB连接处理和错误处理
- **代码结构优化**: 遵循项目现有架构模式，保持代码一致性

### 💡 技术说明
- 统计数据按模式（UI/PPT）独立记录，便于分析不同功能的使用情况
- 支持日统计和总统计，为产品优化提供数据支持
- 前端组件支持实时数据更新，提升用户体验
- 数据库设计考虑了扩展性，便于后续功能增强

---

## [5.0.25] - 2025-08-16 - 完善.gitignore跨平台兼容性 🔧

### 🍎 macOS兼容性修复
- **macOS系统文件忽略**: 新增完整的macOS系统文件忽略规则
- **资源分叉文件**: 忽略 `._*` 文件，解决Linux部署时的UTF-8编码错误
- **系统元数据**: 忽略 `.AppleDouble`、`.LSOverride`、`.Spotlight-V100` 等
- **垃圾箱文件**: 忽略 `.Trashes`、`.TemporaryItems` 等临时文件

### 📁 测试目录优化
- **测试文件统一**: 将 `test/` 目录移至testing分类下
- **重复条目清理**: 移除重复的test目录忽略规则
- **结构优化**: 更清晰的.gitignore文件组织结构

### 🎯 解决的问题
- **Linux部署错误**: 修复 `._health.js` 导致的 "stream did not contain valid UTF-8" 错误
- **跨平台兼容**: 防止macOS系统文件被提交到版本控制
- **文件污染**: 避免不必要的系统文件影响项目部署

### 📁 影响文件
- `.gitignore` - 新增macOS系统文件忽略规则，优化测试目录配置

### 💡 技术说明
- macOS会为每个文件创建 `._` 开头的资源分叉文件存储元数据
- 这些文件在Linux系统中会导致Next.js编译错误
- 通过.gitignore规则可以防止这些文件被提交和传播

---

## [5.0.24] - 2025-08-15 - 完善README部署文档 📚

### 📚 文档完善
- **部署脚本详解**: 新增完整的./deploy-offline.sh使用指南
- **CPU架构配置**: 详细说明ARM64和AMD64机器的配置差异
- **环境配置指南**: 明确本地开发和生产部署的环境变量差异
- **使用场景说明**: 详细介绍dev/prod/start三种模式的适用场景

### 🎯 新增章节
- **部署脚本详解**: 完整的命令使用说明和配置指南
- **CPU架构配置**: ARM64/AMD64机器的IMAGE_TAG配置说明
- **环境差异对比**: 本地开发vs生产部署的配置对比表
- **故障排除增强**: 新增CPU架构、API路径、热重载等常见问题解决方案

### 🔧 配置说明优化
- **环境变量详解**: 完整的.env文件配置示例和说明
- **部署前准备**: 明确的部署前检查清单
- **配置继承关系**: 三种启动模式的配置继承关系表
- **开发流程优化**: 热重载开发和生产部署的最佳实践

### 📁 影响文件
- `README.md` - 大幅完善部署文档和使用指南

### 💡 文档亮点
- 清晰的CPU架构配置说明，避免镜像不匹配问题
- 详细的环境变量配置对比，参考生产环境差异文档
- 完整的部署脚本使用指南，涵盖所有使用场景
- 实用的故障排除指南，快速解决常见问题

---

## [5.0.23] - 2025-08-15 - 修复静态资源路径问题 🔧

### 🔧 路径修复
- **字体文件路径**: 修复CSS中字体文件的绝对路径，添加正确的basePath前缀
- **健康检查API**: 修复前端健康检查API路径，使用环境变量配置的basePath
- **静态资源访问**: 解决开发模式下字体和API资源404错误
- **环境变量优化**: 新增NEXT_PUBLIC_BASE_PATH环境变量，提供更灵活的路径配置

### 🎯 具体修复
- **Inter字体**: `/fonts/inter-latin.woff2` → `/agentV2/general-agent/vibe-coding/fonts/inter-latin.woff2`
- **PT Sans字体**: `/fonts/PTSans-*.ttf` → `/agentV2/general-agent/vibe-coding/fonts/PTSans-*.ttf`
- **Noto Sans SC字体**: `/fonts/NotoSansSC-*.ttf` → `/agentV2/general-agent/vibe-coding/fonts/NotoSansSC-*.ttf`
- **健康检查API**: `/health` → `${NEXT_PUBLIC_BASE_PATH}/api/health`

### 📁 影响文件
- `public/libs/css/local-fonts.css` - 修复所有字体文件路径
- `lib/api-client.ts` - 修复健康检查API路径，使用环境变量配置
- `.env` - 新增NEXT_PUBLIC_BASE_PATH环境变量
- `docker/scripts-offline/start-frontend.sh` - 添加NEXT_PUBLIC_BASE_PATH环境变量导出

### 💡 技术说明
- CSS文件中的url()引用不会被Next.js的basePath自动处理，需要手动添加前缀
- 前端健康检查应该调用Next.js API路由，而不是后端API
- Docker容器启动时需要正确导出NEXT_PUBLIC_BASE_PATH环境变量

---

## [5.0.22] - 2025-08-15 - 修复AI错误处理逻辑 🐛

### 🐛 错误处理修复
- **错误状态管理**: 添加hasError标志，防止错误后仍显示"生成完成"
- **错误透传优化**: 确保大模型异常信息正确透传到前端显示
- **成功提示控制**: 只有真正成功时才显示"生成完成"提示
- **用户体验改善**: 避免错误信息被成功提示覆盖

### 🔧 技术改进
- **流式响应错误处理**: 在SSE数据流中正确标记错误状态
- **JSON响应错误处理**: 在非流式响应中正确标记错误状态
- **外层异常捕获**: 在catch块中正确标记错误状态
- **状态一致性**: 确保错误状态在整个请求生命周期中保持一致

### 📁 影响文件
- `components/editor/ask-ai/index.tsx` - 完善错误状态管理和成功提示控制

---

## [5.0.21] - 2025-08-15 - 开发模式热重载支持 🔥

### 🔥 热重载功能
- **前端热重载**: 开发模式下支持代码修改自动更新，无需重启容器
- **后端热重载**: 开发模式下使用uvicorn --reload，代码变更自动重启服务
- **智能模式切换**: 根据NODE_ENV自动选择开发或生产模式启动方式
- **环境变量优化**: 默认启用开发模式，便于本地开发调试

### 🚀 部署脚本增强
- **新增命令**: `./deploy-offline.sh dev` - 启动开发模式（基于.env + 热重载覆盖）
- **新增命令**: `./deploy-offline.sh prod` - 启动生产模式（基于.env + 生产配置覆盖）
- **配置继承**: dev/prod命令继承.env配置，只覆盖模式相关变量
- **模式提示**: 启动时显示当前运行模式和配置覆盖情况
- **环境隔离**: 三种启动方式支持不同的配置策略

### 🔧 技术实现
- **前端**: Next.js开发服务器 (`next dev`) 支持热重载
- **后端**: uvicorn reload模式监听代码变更
- **数据库**: MongoDB独立启动，支持两种模式
- **容器挂载**: 代码目录正确挂载，支持实时同步

### 📁 影响文件
- `.env` - 默认启用开发模式配置
- `docker/scripts-offline/start-backend.sh` - 增加开发模式热重载支持
- `docker/scripts-offline/start-frontend.sh` - 优化开发模式提示
- `deploy-offline.sh` - 新增dev/prod命令和模式管理

---

## [5.0.20] - 2025-08-15 - 修复UI模式刷新白屏问题 🐛

### 🐛 Bug修复
- **iframe刷新机制**: 修复UI模式下点击刷新按钮导致iframe变白的问题
- **双重内容机制**: 解决UI模式使用blob URL与PPT模式使用srcDoc的刷新逻辑冲突
- **滚动位置保持**: 优化刷新后滚动位置的恢复机制

### 🔧 技术改进
- **UI模式刷新**: 重新创建blob URL并更新iframe src属性
- **PPT模式刷新**: 保持原有的srcDoc刷新逻辑
- **模式识别**: 根据不同模式采用对应的刷新策略
- **内存管理**: 正确清理旧的blob URL，避免内存泄漏

### 📁 影响文件
- `components/editor/preview/index.tsx` - 增强handleRefreshIframe函数，支持UI和PPT双模式
- `components/editor/index.tsx` - 优化主编辑器的刷新逻辑

---

## [5.0.19] - 2025-08-15 - 原始项目同步更新 🔄

### 🔄 同步更新
- **提示词防护**: 同步原项目新增的SAFE_PROMPT提示词防护策略，增强AI安全性
- **主题优化**: 默认主题改为浅色模式，提升用户体验
- **功能增强**: 编辑器新增自动滚动到底部功能
- **Bug修复**: 修复预览组件中的超链接嵌套问题
- **UI优化**: 首页图表助手替换为报告生成助手
- **代码清理**: 移除无关的测试文件和文档文件

### 🛠️ 冲突解决
- **prompts.py**: 保持本地CDN链接描述措辞，与新增防护策略成功合并
- **部署配置**: 保持本地的AMD64架构配置

### 📁 同步文件
- `backend/app/prompts.py` - 新增提示词防护策略
- `components/contexts/theme-context.tsx` - 默认浅色主题
- `components/editor/index.tsx` - 自动滚动功能
- `components/editor/preview/index.tsx` - 超链接修复和功能增强
- `lib/consts.ts` - 常量配置更新
- `public/report.jpg` - 新增报告助手图片

---

## [5.0.18] - 2025-08-15 - 环境变量配置简化和硬编码修复 🔧

### 🔧 配置优化
- **环境变量简化**: 移除冗余的 `NEXT_PUBLIC_API_BASE_URL`，统一使用 `NEXT_PUBLIC_API_URL`
- **硬编码修复**: 移除所有硬编码的API地址，统一使用配置化的API客户端
- **API客户端增强**: 新增 `editAI` 方法支持PUT请求，完善AbortSignal支持
- **代码清理**: 更新所有相关配置文件，包括 `.env`、部署脚本和文档
- **配置一致性**: 统一API地址配置逻辑，减少配置复杂性

### 🚀 功能改进
- **统一API调用**: `components/editor/ask-ai/index.tsx` 中的硬编码fetch调用已替换为配置化的apiClient调用
- **环境适配**: `lib/api.ts` 中的axios配置现在支持环境变量配置
- **类型安全**: 改进API方法的参数类型，支持更灵活的请求结构

### 🐛 Bug修复
- **流式响应类型**: 修复 `generateAI` 方法返回类型，确保与 `handleAIStream` 兼容
- **Response对象处理**: 修复 `editAI` 方法的Response对象检查逻辑
- **AbortSignal支持**: 完善请求取消机制，支持用户中断AI生成

### 📁 影响文件
- `lib/api-client.ts` - 简化API基础URL配置逻辑，新增editAI方法，修复返回类型
- `lib/api.ts` - 修复硬编码的baseURL，使用环境变量配置
- `components/editor/ask-ai/index.tsx` - 替换硬编码fetch为apiClient调用，修复Response处理
- `hooks/useAI.ts` - 兼容新的API客户端接口
- `.env` - 移除重复的环境变量
- `deploy-offline.sh` - 更新部署脚本配置
- `docker/scripts-offline/start-frontend.sh` - 简化Docker启动脚本
- 相关文档文件 - 同步更新配置说明

---

## [5.0.17] - 2025-08-11 - 文档重构和测试脚本优化 📚

### 📚 文档重构
- **README.md**: 完全重写，现代化布局，简洁明了的快速开始指南
- **CHANGELOG.md**: 大幅简化，压缩历史版本记录，保留重要变更
- **project-analysis.md**: 重新组织架构分析，突出技术特色和核心功能

### 🧪 测试脚本优化
- **test_server_deployment.sh**: 修复macOS兼容性问题
- **AI API测试增强**: 支持流式响应检测和内容验证
- **跨平台兼容**: 使用curl --max-time替代timeout命令
- **详细错误诊断**: 显示具体的API响应内容和错误信息

### ✅ 文档改进
- 统一文档风格和格式
- 更新所有URL路径前缀引用
- 添加完整的API文档链接
- 优化部署和故障排除指南

### 🔧 配置优化
- 环境变量配置说明更新
- 部署脚本使用指南完善
- 测试验证流程标准化

---

## [5.0.16] - 2025-08-11 - 端口配置重构和URL路径前缀支持 🌐

### 🔧 重构端口配置
- **统一端口配置**: 消除硬编码，统一使用8079端口
- **环境变量管理**: 创建`.env`文件统一管理所有配置
- **部署脚本优化**: 更新Docker配置和启动脚本

### 🌐 URL路径前缀支持
- **前端路径**: `/agentV2/general-agent/vibe-coding`
- **后端API路径**: `/agentV2/general-agent/vibe-coding/backend`
- **静态资源路径**: 自动添加前缀支持

### ✅ 主要修改
- `backend/app/main.py`: 添加API路由前缀
- `next.config.ts`: 配置basePath和assetPrefix
- `lib/api-client.ts`: 更新API基础URL配置
- `components/editor/ask-ai/index.tsx`: 修复硬编码API调用
- `.env`: 新增统一环境变量配置文件
- `deploy-offline.sh`: 更新部署脚本支持环境变量

### 🚀 部署改进
- Docker端口映射优化
- 启动脚本环境变量支持
- 配置文件统一管理
- 数据目录从git跟踪中移除

### 🧪 测试验证
- 创建完整的部署测试脚本 `test_server_deployment.sh`
- 支持无图形界面服务器部署验证
- 包含AI API、项目管理、静态资源等全面测试

---

## [5.0.15] - 2025-08-09 - 离线部署架构优化 🚀

### 🔧 离线部署重构
- **代码与环境分离**: 镜像只包含运行环境，代码通过volume挂载
- **动态依赖管理**: 启动时自动检测并安装依赖
- **多服务集成**: 单镜像包含前端、后端、数据库环境

### 📦 技术栈升级
- **基础镜像**: Ubuntu 22.04
- **Node.js**: v20.19.4
- **Python**: 3.11
- **MongoDB**: 7.0
- **进程管理**: Supervisor

### 🛠️ 部署脚本优化
- 完善的 `deploy-offline.sh` 管理脚本
- 支持构建、启动、停止、重启、清理等操作
- 自动创建Docker网络和数据卷
- 支持代码热更新

---

## [5.0.14] - 2025-08-07 - 前后端分离架构清理 🧹

### 🏗️ 架构清理
- **删除Next.js API路由**: 恢复纯前后端分离架构
- **移除冗余文件**: 清理过时的服务端组件
- **依赖优化**: 修复TypeScript类型冲突

### 🔧 代码重构
- 统一API客户端配置
- 优化组件引用关系
- 清理无用的导入和依赖

---

## [5.0.13] - 2025-08-06 - 项目结构优化 📁

### 📁 文件结构清理
- **归档过时文件**: 移动历史版本文件到archive目录
- **优化开发环境**: 清理冗余配置文件
- **文档整理**: 更新项目文档和说明

### 🔄 版本管理
- 建立清晰的版本管理流程
- 优化git忽略规则
- 统一代码格式规范

---

## [5.0.12] - 2025-08-05 - UI组件和样式优化 🎨

### 🎨 前端优化
- **UI组件完善**: 优化基础组件库
- **主题切换**: 完善深色/浅色主题支持
- **响应式设计**: 改进移动端适配

### 🔧 功能增强
- 编辑器功能优化
- 预览模式改进
- 用户体验提升

---

## [5.0.11] - 2025-08-04 - Fork仓库同步 🔄

### 🔄 仓库同步
- **上游合并**: 与原仓库同步最新功能
- **冲突解决**: 处理合并冲突
- **功能集成**: 整合新增功能

---

## [5.0.10] - 2025-08-03 - 基础功能完善 ⚡

### ⚡ 功能完善
- AI代码生成功能优化
- 项目管理功能完善
- 用户界面改进

---

## [历史版本] - 2025-07 及之前 📚

### 主要里程碑
- **v5.0.x**: 前后端分离架构建立
- **v4.x**: AI功能集成和优化
- **v3.x**: 基础框架搭建
- **v2.x**: 原型开发和验证
- **v1.x**: 项目初始化

### 核心功能建立
- ✅ AI代码生成 (UI/PPT双模式)
- ✅ 流式响应处理
- ✅ 项目管理系统
- ✅ 实时预览功能
- ✅ 多AI模型支持
- ✅ 容器化部署
- ✅ 无认证架构

### 技术演进
- **前端**: 从原生HTML到React再到Next.js
- **后端**: 从Node.js到FastAPI
- **数据库**: 从文件存储到MongoDB
- **部署**: 从本地开发到Docker容器化
- **AI集成**: 从单一模型到多模型支持

---

## 版本规划 🚀

### 即将发布 (v5.1.x)
- [ ] 用户认证系统可选支持
- [ ] 项目模板库
- [ ] 代码导出功能增强
- [ ] 性能监控和分析

### 长期规划 (v6.x)
- [ ] 插件系统
- [ ] 协作功能
- [ ] 云端部署支持
- [ ] 移动端应用

---

## 贡献指南 🤝

### 版本发布流程
1. 功能开发完成
2. 更新CHANGELOG.md
3. 更新版本号
4. 创建发布标签
5. 部署测试验证

### 变更记录规范
- **Added**: 新增功能
- **Changed**: 功能变更
- **Deprecated**: 即将废弃的功能
- **Removed**: 已移除的功能
- **Fixed**: 问题修复
- **Security**: 安全相关更新
