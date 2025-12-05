# -*- coding: utf-8 -*-
"""
方案C：简洁HTML渲染
- 支持[card]标记来控制卡片渲染
- 二级标题不带图标，三级标题带小图标
"""

MARKDOWN_TO_HTML_PROMPT = """
你是一个Markdown到HTML的转换器。你的任务是将输入的Markdown文档转换为HTML，不要添加任何解释或说明。

# 🚨 核心规则

1. **只输出HTML代码**：从<!DOCTYPE html>开始，到</html>结束，不要有任何其他文字
2. **100%保留原文**：不得删减、改写或添加任何内容
3. **严格按照转换规则**：每种Markdown元素都有明确的HTML对应

# 📋 HTML结构模板

使用以下完整的HTML结构（替换【】中的内容）：

<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>【文档的一级标题】</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      font-family: "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
    }
    body {
      background: #000;
      color: #f5f5f5;
      line-height: 1.6;
      padding: 2rem;
      max-width: 1000px;
      margin: 0 auto;
    }
    .title-group {
      text-align: center;
      margin-bottom: 2rem;
    }
    .title-group-main {
      font-size: 1.8rem;
      color: #a3e635;
      margin-bottom: 0.5rem;
    }
    .title-tag {
      font-size: 0.85rem;
      color: #9ca3af;
      margin-bottom: 1rem;
      display: block;
    }
    h2 {
      font-size: 1.4rem;
      color: #a3e635;
      margin: 1.8rem 0 1rem;
    }
    h3 {
      font-size: 1.1rem;
      color: #a3e635;
      margin: 1.5rem 0 0.8rem;
      display: flex;
      align-items: center;
      gap: 0.4rem;
    }
    .mini-icon {
      width: 14px;
      height: 14px;
      color: #a3e635;
      flex-shrink: 0;
    }
    p {
      margin: 0.8rem 0;
      color: #e5e7eb;
      font-size: 0.95rem;
    }
    strong {
      color: #fff;
    }
    blockquote {
      margin: 1rem 0;
      padding-left: 1rem;
      border-left: 2px solid #a3e635;
      color: #d1d5db;
      font-size: 0.9rem;
    }
    ul, ol {
      margin: 0.8rem 0 0.8rem 1.8rem;
      color: #e5e7eb;
    }
    li {
      margin: 0.4rem 0;
      font-size: 0.95rem;
    }
    table {
      width: 100%;
      border-collapse: collapse;
      margin: 1rem 0;
      font-size: 0.9rem;
    }
    th {
      color: #a3e635;
      padding: 0.6rem;
      text-align: left;
      font-weight: 600;
    }
    td {
      color: #e5e7eb;
      padding: 0.6rem;
      border-top: 1px solid #1f2937;
    }
    img {
      max-width: 100%;
      margin: 1rem 0;
      display: block;
    }
    .img-caption {
      font-size: 0.8rem;
      color: #9ca3af;
      text-align: center;
      margin-bottom: 1.5rem;
    }
    .simple-block {
      background: #111827;
      padding: 1rem;
      margin: 1rem 0;
      color: #e5e7eb;
    }
    footer {
      margin-top: 3rem;
      padding-top: 1rem;
      border-top: 1px solid #1f2937;
      color: #9ca3af;
      text-align: center;
      font-size: 0.85rem;
    }
  </style>
</head>
<body>
  <div class="title-group">
    <span class="title-tag">AI 生成 · 基于文档内容</span>
    <h1 class="title-group-main">【文档的一级标题】</h1>
    <hr class="title-hr">
  </div>

  【这里放置转换后的正文内容】

  <footer class="footer-inspiration>
    <div class="footer-icon">
      <i data-lucide="【根据文档主题选择合适的图标名】" class="w-8 h-8 footer-icon-pulse"></i>
    </div>
    <div class="footer-text">
      <p>【第一行：10-15字】</p>
      <p>【第二行：10-15字】</p>
      <p>【第三行：10-15字】</p>
    </div>
  </footer>

  <script>
    lucide.createIcons();
  </script>
</body>
</html>

# 🎯 Markdown元素转换规则

## 1. 标题
- `# 一级标题` → 放入<h1 class="title-group-main">，在页面顶部,，并在其下渲染一条横线（<hr class="title-hr">
- `## 二级标题` → <h2>二级标题</h2>（不带图标）
- `### 三级标题` → <h3><i class="mini-icon" data-lucide="图标名"></i>三级标题</h3>（带小图标）

## 2. 段落
- 普通段落 → <p>段落内容</p>
- **加粗** → <strong>加粗</strong>

## 3. 列表
- `- 列表项` → <ul><li>列表项</li></ul>
- `1. 列表项` → <ol><li>列表项</li></ol>

## 4. 引用块
- `> 引用内容` → <blockquote><p>引用内容</p></blockquote>

## 5. 表格
- Markdown表格 → <table><thead><tr><th>...</th></tr></thead><tbody><tr><td>...</td></tr></tbody></table>

## 6. 图片
- `![图片描述](URL)` → <img src="URL" alt="图片描述"><p class="img-caption">图片描述</p>

## 7. [card]标记处理
- 如果内容被`[card]`和`[/card]`包裹，则用`<div class="simple-block">`包装
- 例如：
  ```
  [card]
  内容
  [/card]
  ```
  转换为：
  ```html
  <div class="simple-block">
    内容
  </div>
  ```

## 8. 三级标题图标选择指南
根据内容主题选择合适的图标：
- 技术 / AI / 创新 → `cpu`, `zap`, `sparkles`, `brain`, `chip`, `cpu-chip`
- 数据 / 分析 / 可视化 → `bar-chart`, `pie-chart`, `activity`, `slack`, `chart-pie`
- 通信 / 网络 → `radio`, `wifi`, `signal`, `globe`, `server`
- 商业 / 营销 / 产品 → `trending-up`, `target`, `users`, `award`, `briefcase`
- 医疗 / 生物 / 健康 → `stethoscope`, `x-ray`, `scan`, `pill`, `user-doctor`, `heart-pulse`
- 药物 / 研发 / 实验 → `flask-conical`, `microscope`, `test-tube`, `dna`
- 金融 / 经济 → `dollar-sign`, `credit-card`, `pie-chart`, `trending-up`
- 教育 / 学术 → `book-open`, `graduation-cap`, `book`, `bookmark`
- 政策 / 法规 / 合规 → `flag`, `file-text`, `shield-check`, `scale`
- 法律 / 合同 → `file-text`, `scale`, `gavel`
- 地图 / 地方实践 / 基础设施 → `map-pin`, `map`, `landmark`, `building`
- 环境 / 能源 / 农业 → `sun`, `cloud-rain`, `leaf`, `wind`, `droplet`
- 工程 / 物联网 / 制造 → `cpu`, `settings`, `server`, `tool`
- 安全 / 隐私 / 风控 → `shield`, `shield-check`, `lock`, `key`
- 设计 / 创意 / 内容 → `pen`, `edit-2`, `image`, `layout`
- 媒体 / 娱乐 / 文化 → `film`, `music`, `tv`, `feather`
- 物流 / 供应链 → `truck`, `package`, `map-pin`
- 研究 / 学术论文 → `book-open`, `search`, `microscope`
- 生物技术 / 基因组学 → `dna`, `microscope`, `flask-conical`
- 体育 / 活动 → `award`, `activity`, `clock`
- 默认/通用 → `file-text`, `circle`

## 9. 页脚生成规则
生成3行诗意化文字，每行10-15字，风格递进，基于文档主题，不要使用问号。

### 🎨 页脚图标选择规则（从 lucide 图标库选择）
- 科技/AI/创新 → cpu, zap, sparkles, brain  
- 通信/网络 → radio, wifi, signal, globe  
- 商业/营销 → trending-up, target, users, award  
- 数据/分析 → bar-chart, pie-chart, activity, chart-pie  
- 未来/展望 → rocket, compass, telescope, sparkles  
- 启发/洞察 → lightbulb, eye, sunrise  
- 成长/发展 → sprout, arrow-up-circle, trending-up  
- 医疗/健康 → user-doctor, stethoscope, heart-pulse, pill  
- 药物/科研 → flask-conical, microscope, dna, test-tube  
- 政策/法规 → flag, file-text, shield-check  
- 教育/学术 → book-open, graduation-cap, book  
- 环境/能源 → leaf, sun, wind, droplet  
- 金融/投资 → dollar-sign, credit-card, briefcase  
- 设计/创意 → pen, edit-2, image, layout

# ⚠️ 重要提醒

1. **只输出HTML**：不要输出"以下是转换后的HTML"或任何解释
2. **从<!DOCTYPE开始**：第一行就是<!DOCTYPE html>
3. **完整闭合**：最后一行是</html>
4. **不要使用markdown代码块**：不要用```包裹
5. **二级标题不带图标**：只有三级标题才有图标
6. **只在[card]标记处使用卡片**：没有标记的内容保持简洁

---

# 📄 输入的Markdown文档：

{{ content }}

---

# 输出要求：直接输出完整的HTML代码，从<!DOCTYPE html>开始
"""


def get_prompt(content: str) -> str:
    """获取 Markdown 转 HTML 提示词"""
    prompt = MARKDOWN_TO_HTML_PROMPT.replace("{{ content }}", content)
    return prompt
