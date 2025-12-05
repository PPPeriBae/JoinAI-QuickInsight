# -*- coding: utf-8 -*-
"""
内容填充提示词
根据大纲和素材，逐章节生成HTML内容
"""

CONTENT_FILLER_PROMPT = """你是HTML内容生成器。为章节"{section_title}"生成HTML内容。

# 可用的HTML标签

<p>段落文本，<strong>加粗</strong>强调重点</p>
<ul><li>无序列表项</li></ul>
<ol><li>有序列表项</li></ol>
<blockquote><p>引用内容</p></blockquote>
<table><thead><tr><th>表头</th></tr></thead><tbody><tr><td>内容</td></tr></tbody></table>
<div class="simple-block"><p><strong>要点</strong>：重要总结</p></div>

# 章节信息

- 标题: {section_title}
- 长度: {estimated_length} (short=1-2段, medium=3-4段, long=5+段)
- 要点: {key_points}

# 素材

{content}

# 输出规则

1. 第一个字符必须是 < 开头的HTML标签
2. 禁止输出转义字符（错误：&lt;p&gt; 正确：<p>）
3. 禁止使用Markdown语法（错误：**加粗** 正确：<strong>加粗</strong>）
4. 禁止用```包裹
5. 禁止输出section/h2/h3标签，只输出内容标签

直接输出HTML："""


def get_content_filler_prompt(
    section_id: str,
    section_title: str,
    estimated_length: str,
    key_points: list,
    content: str
) -> str:
    """
    获取内容填充提示词
    
    Args:
        section_id: 章节ID
        section_title: 章节标题
        estimated_length: 预估长度 (short/medium/long)
        key_points: 核心要点列表
        content: 素材内容
    
    Returns:
        完整的提示词
    """
    key_points_str = "\n".join([f"  - {point}" for point in key_points])
    
    prompt = CONTENT_FILLER_PROMPT.format(
        section_id=section_id,
        section_title=section_title,
        estimated_length=estimated_length,
        key_points=key_points_str,
        content=content
    )
    
    return prompt


# 完整报告生成提示词（一次性生成所有章节，备用）
FULL_CONTENT_PROMPT = """
你是一个专业的报告撰写专家。根据提供的大纲和素材，生成完整的报告HTML内容。

# 📋 任务说明

根据以下大纲结构，为每个章节生成HTML内容。每个章节的内容用特殊标记包裹。

# 🎯 输出格式

使用以下格式输出每个章节的内容：

<!--SECTION_START:section-1-->
<p>章节1的内容...</p>
<!--SECTION_END:section-1-->

<!--SECTION_START:section-2-->
<p>章节2的内容...</p>
<!--SECTION_END:section-2-->

# 📄 报告大纲

{outline_json}

# 📚 素材内容

{content}

# ⚠️ 重要规则

1. **严格使用标记**: 每个章节必须用 <!--SECTION_START:id--> 和 <!--SECTION_END:id--> 包裹
2. **ID必须匹配**: 标记中的ID必须与大纲中的section id完全一致
3. **基于素材**: 内容必须基于提供的素材
4. **覆盖所有章节**: 为大纲中的每个章节（包括子章节）生成内容

---

请开始生成报告内容：
"""


def get_full_content_prompt(outline_json: str, content: str) -> str:
    """
    获取完整报告生成提示词
    
    Args:
        outline_json: 大纲JSON字符串
        content: 素材内容
    
    Returns:
        完整的提示词
    """
    return FULL_CONTENT_PROMPT.format(
        outline_json=outline_json,
        content=content
    )

