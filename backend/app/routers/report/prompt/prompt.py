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
    css_path = os.path.join(os.path.dirname(__file__), 'templates', 'css_components.css')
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

## 📌 标题生成规则
- 从文档内容中提炼核心主题，生成简洁标题
- **严格控制在15字以内**
- 格式建议：主体+核心定位，如"中国移动：通信龙头的转型之路"
- 不要使用"关于..."、"浅谈..."等冗余前缀

## 📌 页脚灵感生成规则
- 基于文档核心观点，生成**3行分段排列**的启发性文字
- **每行10-15字，总计30-40字**
- 风格：诗意化/递进式/发人深省
- 示例格式：
  ```
  如果 AI 能读懂用户未说出口的需求，
  营销会不会成为一场"比你更懂你"的
  温柔共鸣？
  ```
- 要有画面感和情感共鸣，避免平铺直叙

## 🎨 页脚图标选择规则（从lucide图标库选择）
根据文档主题选择合适的图标（只写图标名称，不带data-lucide）：
- 科技/AI/创新 → `cpu`, `zap`, `sparkles`, `brain`
- 通信/网络 → `radio`, `wifi`, `signal`, `globe`
- 商业/营销 → `trending-up`, `target`, `users`, `award`
- 数据/分析 → `bar-chart`, `pie-chart`, `activity`
- 未来/展望 → `rocket`, `compass`, `telescope`
- 启发/洞察 → `lightbulb`, `eye`, `sunrise`
- 成长/发展 → `sprout`, `arrow-up-circle`, `trending-up`

**🚨 输出格式和长度约束**：
1. **只输出纯HTML代码** - 不包含任何解释文字、前言或后语
2. **禁止使用markdown代码块** - 不得输出 ```html 或 ``` 标记
3. **直接输出HTML** - 从 <!DOCTYPE html> 开始，到 </html> 结束
4. **禁止任何说明文字** - 不得包含"以下是..."、"这是一个..."等解释性文字

**🚨 重要约束条件**：

1. **禁止使用以下CDN链接** - 包括但不限于：
   - https://cdn.tailwindcss.com
   - https://cdn.jsdelivr.net
   - https://unpkg.com
   - https://fonts.googleapis.com
   - https://cdnjs.cloudflare.com
   - https://kit.fontawesome.com

2. **只能使用以下本地资源**（使用相对路径，iframe会自动解析）：
   - **Tailwind CSS（JIT模式）**：<script src="libs/js/tailwindcss.min.js"></script>
   - 字体文件：<link rel="stylesheet" href="libs/css/local-fonts.css">
   - 图表库：<script src="libs/js/chart.min.js"></script> 或 <script src="libs/js/echarts.min.js"></script>
   - 动画库：<link rel="stylesheet" href="libs/css/animate.min.css">
   - 图标库：<script src="libs/js/lucide.min.js"></script>

**🎨 图标使用规范（Lucide Icons）**：
- **必须使用Lucide Icons**：通过 data-lucide 属性 + lucide.createIcons() 初始化
- **常用图标名称（kebab-case命名）**：user, users, home, check-circle, alert-triangle, clock, calendar, bar-chart, bar-chart-3, pie-chart, arrow-right, arrow-left, arrow-up-circle, chevron-down, chevron-up, menu, search, file-text, sparkles, star, heart, eye, lightbulb, zap, target, layers, book-open, message-circle, share-2, bookmark, award, trending-up, shield-check, cpu, brain, radio, wifi, signal, globe, rocket, compass, telescope, sprout, sunrise, activity, info, x-circle, history, settings, download, upload, link, external-link, plus, minus, check, x
- **使用示例**：`<i data-lucide="sparkles" class="w-5 h-5"></i>`
- **在 body 结束前初始化**：`<script>lucide.createIcons();</script>` （⚠️ 必须完整输出 `</script>` 闭合标签，否则图标无法显示）

---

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
    <header class="mb-8 text-center">
      <div class="flex items-center justify-center gap-2 text-sm text-secondary mb-3">
        <i data-lucide="sparkles" class="w-4 h-4 text-purple-400"></i>
        <span>AI 生成 · 基于文档内容</span>
      </div>
      <div class="title-group">
        <h1 class="title-group-main">【根据文档内容生成≤15字标题】</h1>
        <hr class="title-divider-full">
        <!-- 标题配图（可选，如果文档中有图片链接或可生成示意图） -->
        <!-- <img src="图片URL" alt="描述" class="display-image mx-auto" style="max-width: 600px; margin: 1.5rem auto;"> -->
        <!-- <p class="text-secondary text-sm mt-2">【配图说明文字，可选】</p> -->
      </div>
    </header>

    <!-- 主体内容：完整保留原文，选择合适组件展示 -->
    <main class="space-y-6">
      <!-- 根据 Markdown 结构转换 -->
    </main>

    <!-- ⚠️ 固定：灵感页脚（3行分段，诗意化展示） -->
    <footer class="footer-inspiration">
      <div class="footer-icon">
        <i data-lucide="【根据文档主题选择合适的图标名】" class="w-8 h-8 footer-icon-pulse"></i>
      </div>
      <div class="footer-text">
        <p>【第一行，10-15字】</p>
        <p>【第二行，10-15字】</p>
        <p>【第三行，10-15字】</p>
      </div>
    </footer>

  </div>
  <script>lucide.createIcons();</script>
</body>
</html>
```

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

## 🖼️ 图片处理规则
- **识别图片URL**：表格或文本中出现的图片链接（如 `.png`, `.jpg`, `https://` 开头的图片URL）
- **智能渲染**：将识别到的图片URL转换为 `<img>` 标签展示
- **占位符**：如无实际图片，可使用 `https://via.placeholder.com/800x400?text=示意图` 作为占位符
- **配图说明**：表格中的"配图说明"列内容作为 `alt` 和 `image-caption`

## 🎯 组件选择建议
- **步骤/流程/操作指南** → `step-card`
- **2-4个核心要点/特点** → `key-points-grid`
- **注意事项/警告** → `alert alert-warning`
- **数据/统计/指标** → `data-grid`（优先使用，展示数字数据）
- **时间相关数据** → 时间轴样式（使用带边框线和圆点的垂直布局）
- **对比数据/表格** → HTML `<table>` 标签（保持原有表格结构）
- **补充说明/详细内容** → `collapsible`
- **引用/名言** → `quote-block`
- **普通内容** → `card`

## 📊 数据可视化优先级
当文档包含以下内容时，优先使用对应组件：
1. **数字指标**（如营收、用户数、增长率）→ `data-grid` 网格展示
2. **时间节点**（如发展历程、里程碑）→ 时间轴（vertical timeline）
3. **多列数据**（如对比信息）→ HTML表格
4. **百分比/占比** → `data-grid` 或进度条样式

---

## 输入的 Markdown 文档

正文：
{{ content }}
"""


def get_prompt(content: str) -> str:
    """获取 Markdown 转 HTML 提示词（含 CSS）"""
    css_styles = load_css_styles()
    prompt = MARKDOWN_TO_HTML_PROMPT.replace("{{ CSS_STYLES }}", css_styles)
    prompt = prompt.replace("{{ content }}", content)
    return prompt

