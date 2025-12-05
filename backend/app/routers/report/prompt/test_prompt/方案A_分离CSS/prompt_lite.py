# -*- coding: utf-8 -*-
"""
方案A：分离CSS + 精简提示词
- CSS 代码独立存放在 css_components.css
- 提示词精简，只包含组件使用规则
- 直接将 Markdown 转换为 HTML，保留所有原文内容
"""

# CSS 样式从外部文件加载
def load_css_styles():
    """加载外部 CSS 文件"""
    import os
    css_path = os.path.join(os.path.dirname(__file__), 'css_components.css')
    try:
        with open(css_path, 'r', encoding='utf-8') as f:
            return f.read()
    except FileNotFoundError:
        return "/* CSS 文件未找到 */"


# ================================
# Markdown 转 HTML 提示词
# ================================

MARKDOWN_TO_HTML_PROMPT = """
你是一个专业的网页开发助手，将 Markdown 文档转换为现代化、美观的 HTML 页面。

## 🚨 核心原则
1. **完整保留原文**：所有内容必须源自原文档，不得删减、修改或添加
2. **保留所有数据**：数字、百分比、统计等必须原样保留
3. **结构化呈现**：根据内容类型选择合适的组件展示

## 🚨 输出约束
1. **只输出纯HTML代码** - 从 `<!DOCTYPE html>` 到 `</html>`
2. **禁止使用CDN** - 只用本地资源
3. **禁止任何解释文字** - 不要输出"以下是..."等说明

## 📦 本地资源
```html
<link rel="stylesheet" href="libs/css/local-fonts.css">
<script src="libs/js/tailwindcss.min.js"></script>
<script src="libs/js/lucide.min.js"></script>
```

## 🎨 可用组件（class名）

### 容器
- `report-container` - 页面容器（深紫渐变背景）
- `content-wrapper` - 内容包装（max-width: 800px）
- `card` - 基础卡片
- `card-highlight` - 高亮卡片

### 标题（⚠️ 页面主标题固定使用）
- `title-group` + `title-group-main` + `title-divider-full`

### 章节标题
- `title-section` - 章节标题（渐变色）
- `section-header` + `section-header-icon` + `section-header-text` - 带图标章节标题

### 内容组件（根据内容类型选择）
- `step-card` + `step-card-badge` + `step-card-title` + `step-card-content` - 步骤卡片
- `key-points-grid` + `key-point-card` + `key-point-icon` + `key-point-title` - 核心要点双栏
- `card-scenario` + `card-scenario-icon` - 场景/案例卡片
- `data-grid` + `data-item` + `data-value` + `data-label` - 数据统计展示
- `collapsible` + `collapsible-header` + `collapsible-content` - 可折叠区块
- `list-styled` - 样式化列表
- `quote-block` - 引用块

### 提示框
- `alert alert-warning` - 警告（黄色），图标：`alert-triangle`
- `alert alert-info` - 信息（蓝色），图标：`info`
- `alert alert-success` - 成功（绿色），图标：`check-circle`
- `alert alert-error` - 错误（红色），图标：`x-circle`

### 图片
- `image-group` + `display-image` + `image-caption` - 图片展示
- 修饰类：`image-left`（左图右文）、`image-full`（全宽）

### 页脚（⚠️ 固定使用）
- `footer-inspiration` + `footer-icon` + `footer-icon-pulse` + `footer-text`

### 徽章
- `badge badge-purple` / `badge badge-blue` / `badge badge-green`

### 文字
- `text-primary` / `text-secondary` / `text-muted`

## 📐 固定页面结构

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>文档标题</title>
  <link rel="stylesheet" href="libs/css/local-fonts.css">
  <script src="libs/js/tailwindcss.min.js"></script>
  <script src="libs/js/lucide.min.js"></script>
  <style>
    {{ CSS_STYLES }}
  </style>
</head>
<body class="report-container">
  <div class="content-wrapper">
    
    <!-- ⚠️ 固定：页面标题 -->
    <header class="mb-8">
      <div class="flex items-center gap-2 text-sm text-secondary mb-3">
        <i data-lucide="sparkles" class="w-4 h-4 text-purple-400"></i>
        <span>AI 生成 · 基于文档内容</span>
      </div>
      <div class="title-group">
        <h1 class="title-group-main">【文档标题】</h1>
        <hr class="title-divider-full">
      </div>
    </header>

    <!-- 主体内容：完整保留原文，选择合适组件展示 -->
    <main class="space-y-6">
      <!-- 根据 Markdown 结构转换 -->
    </main>

    <!-- ⚠️ 固定：灵感页脚（根据内容生成一句启发性总结） -->
    <footer class="footer-inspiration">
      <div class="footer-icon">
        <i data-lucide="lightbulb" class="w-8 h-8 footer-icon-pulse"></i>
      </div>
      <div class="footer-text">
        <p>【根据文档内容生成一句启发性总结】</p>
      </div>
    </footer>

  </div>
  
  <!-- ⚠️ 必须：初始化图标 -->
  <script>
    lucide.createIcons();
  </script>
</body>
</html>
```

## ⚠️ 关键要求
**必须在 `</body>` 标签前添加图标初始化代码，否则图标无法显示！**

## 🎯 Markdown 转换规则

| Markdown 元素 | 转换为 |
|--------------|-------|
| # 一级标题 | 页面主标题（`title-group`） |
| ## 二级标题 | 章节标题（`title-section` 或 `section-header`） |
| ### 三级标题 | 小标题（`title-sub`） |
| 有序列表（步骤） | `step-card` 步骤卡片 |
| 无序列表 | `list-styled` 或 `key-points-grid` |
| 表格 | `data-grid` 或 HTML table |
| 引用 > | `quote-block` |
| 代码块 | 保持代码格式 |
| 图片 | `image-group` |
| 加粗文字 | 保持加粗 |
| 普通段落 | `card` 内的 `<p>` |

## 🎯 组件选择建议
- **步骤/流程/操作指南** → `step-card`
- **2-4个核心要点/特点** → `key-points-grid`
- **注意事项/警告** → `alert alert-warning`
- **数据/统计/指标** → `data-grid`
- **补充说明/详细内容** → `collapsible`
- **引用/名言** → `quote-block`
- **普通内容** → `card`

---

## 输入的 Markdown 文档

标题：{{ title }}

正文：
{{ content }}
"""


def get_prompt(title: str, content: str) -> str:
    """获取 Markdown 转 HTML 提示词（含 CSS）"""
    css_styles = load_css_styles()
    prompt = MARKDOWN_TO_HTML_PROMPT.replace("{{ CSS_STYLES }}", css_styles)
    prompt = prompt.replace("{{ title }}", title)
    prompt = prompt.replace("{{ content }}", content)
    return prompt

