# 方案B：CSS 预加载 + 极简提示词

## 文件结构

```
方案B_预加载CSS/
├── prompt_minimal.py       # Markdown 转 HTML 提示词（不含 CSS）
├── report-components.css   # 预加载 CSS（部署到前端）
└── README.md               # 说明文档
```

## 特点

1. **直接转换**：Markdown → HTML，保留所有原文内容
2. **CSS 预加载**：前端预先加载 CSS，大模型不输出样式代码
3. **提示词极简**：只包含 class 名表格
4. **生成最快**：大模型只输出 HTML 结构

## 部署步骤

### 1. 部署 CSS 文件

将 `report-components.css` 复制到前端静态资源目录：

```bash
cp report-components.css /path/to/report-front/public/libs/css/
```

### 2. 前端预览容器

确保 iframe 或预览容器能访问 CSS：

```html
<!-- 在 iframe 或预览页面中 -->
<link rel="stylesheet" href="libs/css/report-components.css">
```

### 3. 使用提示词

```python
from prompt_minimal import get_prompt

# 读取 Markdown 文件
with open("document.md", "r", encoding="utf-8") as f:
    content = f.read()

# 获取提示词
prompt = get_prompt(title="文档标题", content=content)

# 调用大模型生成 HTML（极快，无 CSS 输出）
html = call_llm(prompt)
```

## 核心原则

- ✅ **完整保留原文**：所有内容源自原文档，不删减
- ✅ **保留所有数据**：数字、百分比等原样保留
- ✅ **固定标题和页脚**：统一的页面结构
- ✅ **灵活的内容组件**：根据内容类型选择合适组件

## 对比

| 指标 | 方案A（分离CSS） | 方案B（预加载CSS） |
|-----|-----------------|-------------------|
| 提示词长度 | ~180行 | ~130行 |
| CSS 位置 | 内联到 HTML | 外部引用 |
| 生成速度 | 较快 | **最快** |
| 部署复杂度 | 简单 | 需部署 CSS |
| 样式一致性 | 可能被改 | **绝对一致** |
| Token 消耗 | 中等 | **最少** |

## 优点

- ✅ 一步到位，无需内容精简
- ✅ 提示词最短，生成最快
- ✅ CSS 绝对一致，不会被大模型改动
- ✅ Token 消耗最少

## 缺点

- ❌ 需要前端配合部署 CSS 文件
- ❌ 修改样式需要重新部署前端

## 生成的 HTML 示例

```html
<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>文档标题</title>
  <!-- 引用预加载的 CSS，无 <style> 标签 -->
  <link rel="stylesheet" href="libs/css/local-fonts.css">
  <link rel="stylesheet" href="libs/css/report-components.css">
  <script src="libs/js/tailwindcss.min.js"></script>
  <script src="libs/js/lucide.min.js"></script>
</head>
<body class="report-container">
  <div class="content-wrapper">
    
    <!-- 固定标题 -->
    <header class="mb-8">
      <div class="title-group">
        <h1 class="title-group-main">文档标题</h1>
        <hr class="title-divider-full">
      </div>
    </header>

    <!-- 内容使用预定义的 class -->
    <main class="space-y-6">
      <div class="card">
        <h2 class="title-section">章节标题</h2>
        <p class="text-secondary">完整保留的原文内容...</p>
      </div>
    </main>

    <!-- 固定页脚 -->
    <footer class="footer-inspiration">
      <div class="footer-icon">
        <i data-lucide="lightbulb" class="w-8 h-8 footer-icon-pulse"></i>
      </div>
      <div class="footer-text">
        <p>启发性总结</p>
      </div>
    </footer>

  </div>
  <script>lucide.createIcons();</script>
</body>
</html>
```

