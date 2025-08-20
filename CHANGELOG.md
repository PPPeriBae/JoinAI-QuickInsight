# 更新日志 (Changelog)

本文档记录了JoinAI Vibe Coding项目的重要变更和版本演进历史。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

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
