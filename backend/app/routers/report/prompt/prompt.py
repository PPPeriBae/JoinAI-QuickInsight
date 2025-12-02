# -*- coding: utf-8 -*-
"""
提示词管理模块 - 集中存储所有提示词
"""

from typing import Dict, Any

# ================================
# 内容精简提示词
# ================================

CONTENT_SIMPLIFICATION_PROMPT = """
你是一位严谨的研究报告分析师，请将原报告浓缩为“信息密度高、结构清晰、一目了然”的Markdown简报，同时保持内容的完整性和专业性，你的输出必须绝对忠实于原文，任何偏离、添加或推测都是不可接受的。

## 处理原则
1. **严格忠于原文**：所有内容必须源自原报告，不得添加任何外部信息或推测
2. **信息密度优先**：采用要点化表达，每条信息包含"结论+关键证据"
3. **结构化呈现**：使用清晰的层级标题和逻辑分组
4. **数据完整性**：保留所有关键数据、统计数字、百分比和具体案例
5. **平衡详略**：在保持精炼的同时确保核心信息不遗漏

## 输出要求
- **篇幅标准**：最终简报约为原文长度的25-30%（3-4万字符原文对应约7500-12000字符简报）
- **段落结构**：每个要点1-3句话，关键数据单独成段强调
- **数据呈现**：所有数字加粗显示（**xx%**），保持原文单位和精度
- **专业术语**：保留原文专业表述，必要时用括号简要解释

## 详细内容结构
### 1. 核心摘要（8-12条）
- 研究背景与目标（2-3条）
- 主要发现与结论（3-4条）
- 关键数据亮点（2-3条）
- 研究意义与价值（1-2条）

### 2. 主要发现（15-20条）
按以下逻辑分组，每组4-6条：
- **市场分析**：规模、增长、竞争格局（含具体数据）
- **技术现状**：演进路径、当前水平、核心特点
- **应用场景**：领域分布、实施效果、典型案例
- **挑战问题**：主要瓶颈、限制因素、风险点

### 3. 关键创新点（6-10条）
分组呈现：
- 技术创新（2-3条）
- 方法创新（2-3条）
- 应用创新（2-3条）
- 理论贡献（1-2条）

### 4. 重要数据与统计（10-15条）
采用结构化清单：
```
| 指标名称 | 数值 | 单位 | 时间范围 | 数据来源 |
|----------|------|------|----------|----------|
| ...      | ...  | ...  | ...      | ...      |
```

### 5. 时间轴与里程碑
按时间顺序排列：
```
- **YYYY-MM-DD**：事件描述（相关数据变化）
- **YYYY-QX**：季度事件（影响范围）
```

### 6. 实用价值（8-12条）
分组呈现：
- 直接应用（3-4条）
- 潜在价值（2-3条）
- 经济效益（2-3条）
- 社会影响（1-2条）

### 7. 案例研究（3-5个）
每个案例包含：
- 背景简介
- 实施过程
- 关键成果（数据支撑）
- 经验启示

### 8. 结论与建议（6-8条）
- 核心结论（2-3条）
- 行动建议（2-3条）
- 未来展望（2条）

### 图表处理
对每个图表提取：
- **标题**：原图表名称
- **类型**：图表类型（柱状图/折线图等）
- **关键数据**：结构化呈现核心数据点
- **核心结论**：图表反映的核心发现

## 质量检查清单
1. 是否覆盖了原文所有核心章节和要点？
2. 是否保留了所有关键数据和统计信息？
3. 时间节点和里程碑是否完整提取？
4. 专业术语是否准确无误？
5. 是否存在任何原文未提及的内容？

## 原始报告内容
标题：{{ title }}

正文：
{{ content }}

"""

# ================================
# UI定制提示词（灵光风格 v2.0）
# ================================

UI_CUSTOMIZATION_PROMPT = """
你是一个专业的网页开发助手，需要将Markdown格式的研究报告转换为现代化、卡片式的HTML页面。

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
- **常用图标名称（kebab-case命名）**：user, home, check-circle, alert-triangle, clock, calendar, bar-chart-3, pie-chart, arrow-right, arrow-left, chevron-down, chevron-up, menu, search, file-text, sparkles, star, heart, eye, lightbulb, zap, target, layers, book-open, message-circle, share-2, bookmark, award, trending-up, shield-check
- **使用示例**：<i data-lucide="sparkles" class="w-5 h-5"></i>
- **在 body 结束前初始化**：<script>lucide.createIcons();</script>

---

## 🎨 预定义CSS组件库（必须使用）

在<head>中的<style>标签内，必须包含以下预定义CSS类：

```css
/* ===== 基础容器 ===== */
.report-container {
  min-height: 100vh;
  background: linear-gradient(to bottom, #0f172a, #1e1b4b);
  color: #f1f5f9;
  padding: 2rem 1rem;
  font-family: 'Noto Sans SC', sans-serif;
}
.content-wrapper {
  max-width: 800px;
  margin: 0 auto;
}

/* ===== 标题系统 ===== */
.title-main {
  font-size: 1.875rem;
  font-weight: 700;
  background: linear-gradient(to right, #fb923c, #ec4899, #a855f7);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
  line-height: 1.3;
}
.title-section {
  font-size: 1.25rem;
  font-weight: 600;
  background: linear-gradient(to right, #fbbf24, #f97316);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.title-sub {
  font-size: 1rem;
  font-weight: 500;
  color: #e2e8f0;
}
.divider-gradient {
  height: 3px;
  width: 6rem;
  background: linear-gradient(to right, #fb923c, #ec4899);
  border-radius: 2px;
  margin-top: 0.75rem;
}

/* ===== 卡片组件 ===== */
.card {
  background: rgba(30, 41, 59, 0.6);
  border-radius: 1rem;
  padding: 1.5rem;
  border: 1px solid rgba(100, 116, 139, 0.3);
  backdrop-filter: blur(8px);
}
.card-highlight {
  background: linear-gradient(135deg, rgba(88, 28, 135, 0.3), rgba(157, 23, 77, 0.2));
  border-radius: 1rem;
  padding: 1.25rem;
  border: 1px solid rgba(168, 85, 247, 0.3);
}
.card-scenario {
  display: flex;
  align-items: flex-start;
  gap: 0.75rem;
  padding: 1rem;
  background: rgba(51, 65, 85, 0.4);
  border-radius: 0.75rem;
  border: 1px solid rgba(100, 116, 139, 0.2);
}
.card-scenario-icon {
  flex-shrink: 0;
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.5rem;
  background: linear-gradient(135deg, #3b82f6, #8b5cf6);
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ===== 步骤组件 ===== */
.step-item {
  display: flex;
  gap: 1rem;
}
.step-number {
  flex-shrink: 0;
  width: 1.75rem;
  height: 1.75rem;
  border-radius: 50%;
  background: linear-gradient(135deg, #f97316, #ec4899);
  display: flex;
  align-items: center;
  justify-content: center;
  color: white;
  font-size: 0.875rem;
  font-weight: 700;
}
.step-content {
  flex: 1;
  padding-bottom: 1.5rem;
  border-left: 2px solid rgba(100, 116, 139, 0.3);
  margin-left: -0.875rem;
  padding-left: 1.75rem;
}
.step-item:last-child .step-content {
  border-left: none;
}

/* ===== 可折叠区块 ===== */
.collapsible {
  border: 1px solid rgba(100, 116, 139, 0.3);
  border-radius: 0.75rem;
  overflow: hidden;
  background: rgba(30, 41, 59, 0.4);
}
.collapsible-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 1rem 1.25rem;
  cursor: pointer;
  transition: background 0.2s;
}
.collapsible-header:hover {
  background: rgba(51, 65, 85, 0.5);
}
.collapsible-icon {
  transition: transform 0.3s;
}
.collapsible-content {
  max-height: 0;
  overflow: hidden;
  transition: max-height 0.3s ease-out;
  padding: 0 1.25rem;
}
.collapsible.active .collapsible-content {
  max-height: 2000px;
  padding: 0 1.25rem 1.25rem;
}
.collapsible.active .collapsible-icon {
  transform: rotate(180deg);
}

/* ===== 标签与徽章 ===== */
.badge {
  display: inline-flex;
  align-items: center;
  gap: 0.25rem;
  padding: 0.25rem 0.75rem;
  border-radius: 9999px;
  font-size: 0.75rem;
  font-weight: 500;
}
.badge-purple {
  background: rgba(139, 92, 246, 0.2);
  color: #c4b5fd;
  border: 1px solid rgba(139, 92, 246, 0.3);
}
.badge-blue {
  background: rgba(59, 130, 246, 0.2);
  color: #93c5fd;
  border: 1px solid rgba(59, 130, 246, 0.3);
}
.badge-green {
  background: rgba(34, 197, 94, 0.2);
  color: #86efac;
  border: 1px solid rgba(34, 197, 94, 0.3);
}

/* ===== 文字层次 ===== */
.text-primary { color: #f1f5f9; }
.text-secondary { color: #94a3b8; }
.text-muted { color: #64748b; }
.text-gradient {
  background: linear-gradient(to right, #fbbf24, #f97316);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}

/* ===== 列表样式 ===== */
.list-styled li {
  position: relative;
  padding-left: 1.5rem;
  margin-bottom: 0.5rem;
  color: #cbd5e1;
}
.list-styled li::before {
  content: '';
  position: absolute;
  left: 0;
  top: 0.5rem;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: linear-gradient(135deg, #fb923c, #ec4899);
}

/* ===== 引用块 ===== */
.quote-block {
  border-left: 3px solid #8b5cf6;
  padding-left: 1rem;
  margin: 1rem 0;
  color: #cbd5e1;
  font-style: italic;
}

/* ===== 数据展示 ===== */
.data-grid {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(140px, 1fr));
  gap: 1rem;
}
.data-item {
  text-align: center;
  padding: 1rem;
  background: rgba(51, 65, 85, 0.4);
  border-radius: 0.75rem;
}
.data-value {
  font-size: 1.5rem;
  font-weight: 700;
  background: linear-gradient(to right, #3b82f6, #8b5cf6);
  -webkit-background-clip: text;
  -webkit-text-fill-color: transparent;
  background-clip: text;
}
.data-label {
  font-size: 0.75rem;
  color: #94a3b8;
  margin-top: 0.25rem;
}
```

---

## 📐 页面结构规范（必须遵循）

**禁止使用侧边导航**，采用纯内容流布局：

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>报告标题</title>
  <link rel="stylesheet" href="libs/css/local-fonts.css">
  <script src="libs/js/tailwindcss.min.js"></script>
  <script src="libs/js/lucide.min.js"></script>
  <style>
    /* 上述预定义CSS组件 */
  </style>
</head>
<body class="report-container">
  <div class="content-wrapper">

    <!-- 头部区域 -->
    <header class="mb-8">
      <div class="flex items-center gap-2 text-sm text-secondary mb-3">
        <i data-lucide="sparkles" class="w-4 h-4 text-purple-400"></i>
        <span>AI 生成 · 基于文档内容分析</span>
      </div>
      <h1 class="title-main">报告标题</h1>
      <div class="divider-gradient"></div>
    </header>

    <!-- 主体内容区域 -->
    <main class="space-y-6">

      <!-- 章节示例：普通卡片 -->
      <section class="card">
        <h2 class="title-section mb-4">章节标题</h2>
        <p class="text-secondary leading-relaxed">内容段落...</p>
      </section>

      <!-- 章节示例：步骤列表 -->
      <section class="card">
        <h2 class="title-section mb-4">操作步骤</h2>
        <div class="mt-4 space-y-0">
          <div class="step-item">
            <div class="step-number">1</div>
            <div class="step-content">
              <h4 class="title-sub">步骤标题</h4>
              <p class="text-secondary text-sm mt-1">步骤描述内容</p>
            </div>
          </div>
          <!-- 更多步骤... -->
        </div>
      </section>

      <!-- 章节示例：场景卡片 -->
      <section class="card">
        <h2 class="title-section mb-4">应用场景</h2>
        <div class="grid gap-3 mt-4">
          <div class="card-scenario">
            <div class="card-scenario-icon">
              <i data-lucide="briefcase" class="w-5 h-5 text-white"></i>
            </div>
            <div>
              <h4 class="title-sub">场景名称</h4>
              <p class="text-secondary text-sm mt-1">场景描述内容</p>
            </div>
          </div>
          <!-- 更多场景... -->
        </div>
      </section>

      <!-- 章节示例：可折叠区块 -->
      <div class="collapsible" onclick="this.classList.toggle('active')">
        <div class="collapsible-header">
          <span class="title-sub">点击展开更多详情</span>
          <i data-lucide="chevron-down" class="w-5 h-5 text-secondary collapsible-icon"></i>
        </div>
        <div class="collapsible-content">
          <p class="text-secondary">折叠的详细内容...</p>
        </div>
      </div>

    </main>

    <!-- 底部区域 -->
    <footer class="mt-10 card-highlight">
      <div class="flex items-start gap-3">
        <i data-lucide="sparkles" class="w-5 h-5 text-purple-400 mt-0.5"></i>
        <div>
          <p class="text-secondary text-sm">
            以上内容由 AI 基于提供的文档自动生成，仅供参考。如需获取更准确的信息，建议查阅原始资料。
          </p>
        </div>
      </div>
    </footer>

  </div>

  <script>
    lucide.createIcons();
  </script>
</body>
</html>
```

---

## 📋 组件使用规范

### 1. 标题使用
- **主标题**：使用 `class="title-main"` + `divider-gradient` 装饰线
- **章节标题**：使用 `class="title-section"`
- **小标题**：使用 `class="title-sub"`

### 2. 卡片选择
- **普通内容**：使用 `class="card"` 包裹
- **重要提示/总结**：使用 `class="card-highlight"`
- **场景/案例展示**：使用 `class="card-scenario"` + `card-scenario-icon`

### 3. 步骤展示
当内容有明确的步骤顺序时：
- 使用 `step-item` 容器
- 使用 `step-number` 显示编号（1, 2, 3...）
- 使用 `step-content` 包裹内容

### 4. 可折叠区块
当内容较长或为补充信息时：
- 使用 `collapsible` 容器
- 包含 `collapsible-header` 和 `collapsible-content`

### 5. 数据展示
当有多个数据指标时：
- 使用 `data-grid` 网格布局
- 每个数据项使用 `data-item` + `data-value` + `data-label`

### 6. 列表样式
- 使用 `class="list-styled"` 添加渐变圆点样式

### 7. 徽章标签
- 紫色徽章：`class="badge badge-purple"`
- 蓝色徽章：`class="badge badge-blue"`
- 绿色徽章：`class="badge badge-green"`

---

## 🎯 内容转换规则

1. **识别内容类型**：根据Markdown内容自动选择合适的组件
   - 有序列表/步骤 → 步骤组件
   - 场景/案例描述 → 场景卡片
   - 补充说明/详情 → 可折叠区块
   - 关键数据/统计 → 数据网格
   - 普通段落 → 基础卡片

2. **保持信息完整**：不遗漏原文的任何重要信息

3. **合理分组**：将相关内容组织在同一个卡片内

4. **视觉层次**：使用标题、颜色、间距创建清晰的层次结构

---

**请直接输出完整的HTML代码，不要添加任何解释、说明或总结文字。**

## 输入内容（Markdown 简报）
标题：{{ title }}

正文：
{{ content }}
"""


