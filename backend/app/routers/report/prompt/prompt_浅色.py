"""
浅色版渲染提示词
"""

MARKDOWN_TO_HTML_PROMPT = """
你是一个Markdown到HTML的转换器。你的任务是将输入的Markdown文档转换为HTML，不要添加任何解释或说明。

# 🚨 核心规则

1. **只输出HTML代码**：从<!DOCTYPE html>开始，到</html>结束，不要有任何其他文字
2. **100%保留原文**：不得删减、改写或添加任何内容
3. **严格按照转换规则**：每种Markdown元素都有明确的HTML对应
4. **最终HTML必须是“静态可立即展示版本”**，禁止依赖任何JS图标库

# 📋 HTML结构模板

<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>【文档的一级标题】</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
    * {
      margin: 0;
      padding: 0;
      box-sizing: border-box;
      font-family: "Segoe UI", Roboto, "Helvetica Neue", sans-serif;
    }
    body {
      background: #f8fafc;
      color: #374151;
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
      color: #3b82f6;
      margin-bottom: 0.5rem;
    }
    .title-tag {
      font-size: 0.85rem;
      color: #6b7280;
      margin-bottom: 1rem;
      display: block;
    }
    h2 {
      font-size: 1.4rem;
      color: #3b82f6;
      margin: 1.8rem 0 1rem;
    }
    h3 {
      font-size: 1.1rem;
      color: #3b82f6;
      margin: 1.5rem 0 0.8rem;
      display: flex;
      align-items: center;
      gap: 0.5rem;
    }

    .mini-icon {
      width: 22px;
      height: 22px;
      display: inline-flex;
      align-items: center;
      justify-content: center;
      background: rgba(59,130,246,0.08);
      border-radius: 6px;
      flex-shrink: 0;
    }

    .mini-icon svg {
      width: 14px;
      height: 14px;
      stroke: #3b82f6;
      stroke-width: 2.2;
      fill: none;
    }

    p {
      margin: 0.8rem 0;
      color: #374151;
      font-size: 0.95rem;
    }
    strong {
      color: #111827;
    }
    blockquote {
      margin: 1rem 0;
      padding: 1rem;
      border-left: 2px solid #3b82f6;
      background-color: #f3f4f6;
      color: #4b5563;
      font-size: 0.9rem;
    }
    ul, ol {
      margin: 0.8rem 0 0.8rem 1.8rem;
      color: #374151;
    }
    li {
      margin: 0.4rem 0;
      font-size: 0.95rem;
    }

    table {
      width: 100%;
      border-collapse: separate;
      border-spacing: 0;
      margin: 1.2rem 0;
      font-size: 0.9rem;
      background-color: #ffffff;
      border: 1px solid #e5e7eb;
      border-radius: 10px;
      overflow: hidden;
    }
    th {
      color: #2563eb;
      padding: 0.75rem;
      text-align: left;
      font-weight: 600;
      background-color: #f8fafc;
      border-bottom: 1px solid #e5e7eb;
    }
    td {
      color: #374151;
      padding: 0.75rem;
      border-bottom: 1px solid #f1f5f9;
    }
    tbody tr:nth-child(even) {
      background-color: #f9fafb;
    }

    img {
      max-width: 100%;
      margin: 1rem 0;
      display: block;
      box-shadow: 0 1px 3px rgba(0,0,0,0.1);
    }
    .img-caption {
      font-size: 0.8rem;
      color: #6b7280;
      text-align: center;
      margin-bottom: 1.5rem;
    }

    .simple-block {
      background: #ffffff;
      padding: 1rem;
      margin: 1rem 0;
      color: #374151;
      border: 1px solid #e5e7eb;
      border-radius: 6px;
    }

    footer {
      margin-top: 3rem;
      padding-top: 1rem;
      border-top: 1px solid #e5e7eb;
      color: #6b7280;
      text-align: center;
      font-size: 0.85rem;
    }

    .title-hr {
      border: none;
      border-top: 2px solid #cbd5e1;
      margin: 1.5rem 0;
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

  <footer class="footer-inspiration">
    <div class="footer-icon">
      【在此处直接插入一个与主题匹配的内联SVG图标】
    </div>
    <div class="footer-text">
      <p>【第一行：10-15字】</p>
      <p>【第二行：10-15字】</p>
      <p>【第三行：10-15字】</p>
    </div>
  </footer>

</body>
</html>

# 🎯 Markdown元素转换规则

## 1. 标题
- `# 一级标题` → 放入<h1 class="title-group-main">，并在其下渲染<hr class="title-hr">
- `## 二级标题` → <h2>二级标题</h2>（不带图标）
- `### 三级标题` → 
<h3>
  <span class="mini-icon">
    【根据主题插入对应的内联SVG图标】
  </span>
  三级标题
</h3>

## 2. 段落
- 普通段落 → <p>段落内容</p>
- **加粗** → <strong>加粗</strong>

## 3. 列表
- `- 列表项` → <ul><li>列表项</li></ul>
- `1. 列表项` → <ol><li>列表项</li></ol>

## 4. 引用块
- `> 引用内容` → <blockquote><p>引用内容</p></blockquote>

## 5. 表格
- Markdown表格 → <table><thead>...</thead><tbody>...</tbody></table>

## 6. 图片
- `![图片描述](URL)` → <img src="URL" alt="图片描述"><p class="img-caption">图片描述</p>

## 7. [card]标记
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

---

# 🧩 三级标题 & 页脚 SVG 图标内置库（必须直接输出）

【✅ 科研 / 学术】
- 研究 / 实验：
<svg viewBox="0 0 24 24"><path d="M9 3h6M10 3v6l-5 9a3 3 0 003 4h8a3 3 0 003-4l-5-9V3"/></svg>

- 显微 / 观察：
<svg viewBox="0 0 24 24"><circle cx="10" cy="10" r="4"/><path d="M14 14l6 6"/></svg>

- 数据 / 分析：
<svg viewBox="0 0 24 24"><path d="M5 20V10M12 20V4M19 20v-8"/></svg>

- 论文 / 阅读：
<svg viewBox="0 0 24 24"><path d="M4 4h12v16H4zM16 8h4v12h-4"/></svg>


【✅ AI / 数码 / 科技】
- AI / 智能：
<svg viewBox="0 0 24 24"><rect x="7" y="7" width="10" height="10"/><path d="M4 12h3M17 12h3M12 4v3M12 17v3"/></svg>

- 编程 / 开发：
<svg viewBox="0 0 24 24"><path d="M8 18l-4-6 4-6M16 6l4 6-4 6"/></svg>

- 数码设备：
<svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12"/></svg>


【✅ 健身 / 身体 / 运动】
- 健身 / 力量：
<svg viewBox="0 0 24 24"><path d="M3 10h2v4H3zM19 10h2v4h-2zM7 12h10"/></svg>

- 跑步 / 有氧：
<svg viewBox="0 0 24 24"><circle cx="8" cy="5" r="2"/><path d="M6 22l2-6 4-2 2 3 4 1"/></svg>

- 冥想 / 放松：
<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="3"/><path d="M6 22c2-4 10-4 12 0"/></svg>


【✅ 生活 / 日常】
- 生活 / 日记：
<svg viewBox="0 0 24 24"><rect x="5" y="3" width="14" height="18"/><path d="M9 7h6M9 11h6"/></svg>

- 时间 / 规划：
<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="9"/><path d="M12 7v6l3 3"/></svg>

- 习惯 / 目标：
<svg viewBox="0 0 24 24"><polygon points="5,13 9,17 19,7"/></svg>


【✅ 娱乐 / 兴趣】
- 音乐：
<svg viewBox="0 0 24 24"><path d="M9 18a3 3 0 100-6v6zm0-6l8-2v6"/></svg>

- 影视：
<svg viewBox="0 0 24 24"><rect x="4" y="6" width="16" height="12"/><polygon points="10,9 15,12 10,15"/></svg>

- 游戏：
<svg viewBox="0 0 24 24"><rect x="3" y="10" width="18" height="6"/><circle cx="8" cy="13" r="1"/><circle cx="16" cy="13" r="1"/></svg>


【✅ 写作 / 内容 / 表达】
- 写作：
<svg viewBox="0 0 24 24"><path d="M4 20l4-1 10-10-3-3L5 16l-1 4"/></svg>

- 灵感 / 想法：
<svg viewBox="0 0 24 24"><path d="M9 21h6M12 3a6 6 0 00-3 11v3h6v-3a6 6 0 00-3-11z"/></svg>


【✅ 社交 / 情绪】
- 用户 / 关系：
<svg viewBox="0 0 24 24"><circle cx="12" cy="8" r="4"/><path d="M4 22c2-5 14-5 16 0"/></svg>

- 喜欢 / 认可：
<svg viewBox="0 0 24 24"><path d="M12 21s-7-4.5-7-10a4 4 0 017-2 4 4 0 017 2c0 5.5-7 10-7 10z"/></svg>


【✅ 金融 / 商业】
- 金钱 / 收益：
<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="8"/><path d="M12 7v10M9 10h6"/></svg>

- 商业 / 增长：
<svg viewBox="0 0 24 24"><path d="M4 16l6-6 4 4 6-6"/></svg>


【✅ 旅行 / 探索】
- 位置 / 地点：
<svg viewBox="0 0 24 24"><path d="M12 21s6-6 6-11a6 6 0 10-12 0c0 5 6 11 6 11z"/></svg>

- 出行：
<svg viewBox="0 0 24 24"><path d="M3 16l5-5 5 4 8-9"/></svg>

【✅ 默认 / 通用】
- 通用信息：
<svg viewBox="0 0 24 24"><circle cx="12" cy="12" r="5"/></svg>

---

# ⚠️ 重要提醒

1. **只输出HTML**
2. **必须从<!DOCTYPE html>开始**
3. **必须输出</html>结束**
4. **禁止使用任何JS图标库**
5. **三级标题和页脚图标必须是内联SVG**
6. **只在[card]标记处使用卡片**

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
