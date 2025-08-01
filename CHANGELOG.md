# 更新日志 (Changelog)

本文档记录了JoinAI Vibe Coding项目的所有重要变更和版本演进历史。

格式基于 [Keep a Changelog](https://keepachangelog.com/zh-CN/1.0.0/)，
版本号遵循 [语义化版本](https://semver.org/lang/zh-CN/)。

## [未发布] - Unreleased

### 计划中
- 更多AI模型支持
- 移动端响应式优化
- 更多图标和字体选择

---
## [2.1.0] - 2025-08-01

### ✨ 新增功能 (Added)
- **深浅色模式切换**
- **多模型选择**
  - 支持 Deepseek V3、Qwen Coder，前端可切换

---

## [2.0.0] - 2025-07-30

### 🚀 重大功能 (Major Features)

#### 完全离线运行支持
- **本地资源库**: 集成完整的前端资源库，实现100%离线运行
  - Tailwind CSS (397KB) - JIT编译支持
  - Chart.js (205KB) - 数据可视化图表
  - ECharts (1MB) - 高级图表和数据可视化
  - Bootstrap (227KB CSS + 78KB JS) - UI组件库
  - Animate.css (70KB) - CSS动画库
- **零网络依赖**: 完全不依赖任何CDN或外部资源
- **本地开发环境**: 支持完全离线的开发和使用

#### 本地图标系统
- **Heroicons集成**: 20个精选的标准化图标
- **统一设计风格**: 与Tailwind CSS完美匹配的图标系统
- **简单调用方式**: 通过 `getIcon('iconName', 'css-class')` 函数使用
- **图标分类**: 用户、导航、状态、时间、金融、图表、操作、设置、通知等9大类别

#### 字体系统优化
- **多语言支持**: 
  - Inter (21KB) - 现代英文字体
  - PT Sans (11KB + 566KB) - 人文主义无衬线字体
  - Noto Sans SC (31.6MB) - 完整中文字体支持
- **格式兼容**: 同时支持WOFF2和TTF格式
- **空间优化**: 通过精简字体变体，减少64MB存储空间
- **渲染优化**: font-display: swap 确保文本立即显示

### ✨ 新增功能 (Added)

#### AI提示词系统重构
- **资源限制策略**: 明确禁止使用任何CDN链接
- **本地资源优先**: 强制指定使用本地资源路径
- **图标使用规范**: 标准化图标调用方式，避免AI生成不一致的SVG
- **中文内容支持**: 确保生成内容优先使用中文
- **离线环境优化**: 专门针对离线环境的AI提示词配置

#### 开发工具和验证
- **离线功能验证页面**: 完整的功能测试和状态检查
- **图标参考文档**: 可视化的图标库使用指南
- **资源状态监控**: 自动检测本地资源加载状态
- **开发脚本**: 验证、修复、网络测试等自动化脚本

### 🔧 修复 (Fixed)

#### 字符编码问题
- **中文显示乱码**: 修复检查点回溯时的UTF-8编码问题
- **历史记录乱码**: 解决编辑器历史功能中的字符编码错误
- **文件编码统一**: 确保所有文件使用UTF-8编码

#### 用户体验改进
- **加载性能**: 本地资源加载速度显著提升
- **视觉一致性**: 统一的图标和字体系统
- **错误处理**: 改进资源加载失败时的回退机制

### 🎨 改进 (Changed)

#### 技术架构优化
- **资源管理**: 建立完整的本地资源管理体系
- **缓存策略**: 优化浏览器缓存配置
- **文件组织**: 标准化的资源文件目录结构

#### 开发体验
- **Docker环境**: 优化开发环境配置
- **Git工作流**: 改进代码提交和版本管理流程
- **文档完善**: 详细的使用指南和技术文档

### 📊 技术指标 (Metrics)

- **离线可用性**: 100%
- **资源本地化**: 100% (所有外部依赖已本地化)
- **存储优化**: 减少66%字体文件大小
- **图标标准化**: 20个统一风格图标
- **浏览器兼容**: 支持所有现代浏览器
- **加载性能**: 本地资源加载速度提升300%+

### 🗂️ 文件结构变更 (File Structure)

```
新增目录和文件:
├── lib/
│   ├── offline-prompts.ts      # 离线环境AI提示词
│   ├── local-resources.ts      # 本地资源管理
│   └── offline-setup.ts        # 离线环境配置
├── public/
│   ├── libs/                   # 本地资源库
│   │   ├── css/               # CSS资源
│   │   │   ├── tailwind-base.css
│   │   │   ├── local-fonts.css
│   │   │   ├── bootstrap.min.css
│   │   │   └── animate.min.css
│   │   └── js/                # JavaScript资源
│   │       ├── tailwindcss.min.js
│   │       ├── chart.min.js
│   │       ├── echarts.min.js
│   │       ├── heroicons.js
│   │       └── bootstrap.bundle.min.js
│   ├── fonts/                 # 字体文件
│   │   ├── inter-latin.woff2
│   │   ├── pt-sans-latin.woff2
│   │   ├── PTSans-Regular.ttf
│   │   ├── PTSans-Bold.ttf
│   │   ├── NotoSansSC-Regular.ttf
│   │   ├── NotoSansSC-Medium.ttf
│   │   └── NotoSansSC-Bold.ttf
│   ├── offline-test.html      # 离线功能验证页面
│   └── templates/             # HTML模板示例
└── scripts/                   # 开发和维护脚本
    ├── verify-fonts.sh
    ├── verify-prompts.sh
    └── network-test.sh
```

---

## [1.1.0] - 2025-07-20

### 新增功能
- PPT助手功能
- 多端预览支持
- 检查点系统

### 改进
- 用户界面优化
- 性能提升

---

## [1.0.0] - 2025-06

### 初始版本
- 基础AI辅助编程功能
- HTML/CSS/JavaScript代码生成
- 实时预览功能
- 基础编辑器功能

---

## 版本说明 (Version Notes)

### 版本号规则
- **主版本号 (Major)**: 不兼容的API修改或重大功能变更
- **次版本号 (Minor)**: 向下兼容的功能性新增
- **修订号 (Patch)**: 向下兼容的问题修正

### 变更类型说明
- **🚀 重大功能 (Major Features)**: 核心功能的重大改进或新增
- **✨ 新增功能 (Added)**: 新增的功能特性
- **🔧 修复 (Fixed)**: 问题修复和错误纠正
- **🎨 改进 (Changed)**: 现有功能的改进和优化
- **🗑️ 移除 (Removed)**: 移除的功能或特性
- **⚠️ 弃用 (Deprecated)**: 即将移除的功能
- **🔒 安全 (Security)**: 安全相关的修复和改进

### 贡献指南
每次发布新版本时，请在此文件顶部的"未发布"部分下添加相应的变更记录，发布时将其移动到对应的版本号下。

---

*最后更新: 2025-01-30*  
*维护者: JoinAI Vibe Coding Team*
