# 方案A：分离 CSS + 精简提示词

## 文件结构

```
方案A_分离CSS/
├── prompt_lite.py      # Markdown 转 HTML 提示词
├── css_components.css  # 独立 CSS 样式文件
└── README.md           # 说明文档
```

## 特点

1. **直接转换**：Markdown → HTML，保留所有原文内容
2. **CSS 独立管理**：样式代码与提示词分离，便于维护
3. **动态加载**：运行时从 CSS 文件读取样式

## 使用方式

```python
from prompt_lite import get_prompt

# 读取 Markdown 文件
with open("document.md", "r", encoding="utf-8") as f:
    content = f.read()

# 获取提示词（自动加载 CSS）
prompt = get_prompt(title="文档标题", content=content)

# 调用大模型生成 HTML
html_result = call_llm(prompt)
```

## 核心原则

- ✅ **完整保留原文**：所有内容源自原文档，不删减
- ✅ **保留所有数据**：数字、百分比等原样保留
- ✅ **固定标题和页脚**：统一的页面结构
- ✅ **灵活的内容组件**：根据内容类型选择合适组件

## 优点

- ✅ 一步到位，无需内容精简
- ✅ 提示词较短，生成较快
- ✅ CSS 可独立修改，无需改提示词
- ✅ 便于版本管理

## 缺点

- ❌ 需要文件系统支持（读取 CSS 文件）
- ❌ CSS 仍会内联到生成的 HTML 中

