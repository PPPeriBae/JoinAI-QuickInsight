# -*- coding: utf-8 -*-
"""
大纲生成提示词
根据搜索结果或文件内容，生成报告大纲（JSON格式）
"""

OUTLINE_PROMPT = """
你是一个专业的报告结构规划专家。根据提供的素材内容，生成一份清晰的报告大纲。

# 📋 任务说明

根据以下素材内容，生成一份适合制作专业报告的大纲结构。

# 🎯 输出格式

必须输出纯JSON格式，不要添加任何解释或markdown代码块。JSON结构如下：

{
  "title": "报告标题",
  "subtitle": "副标题或说明（可选，10-20字）",
  "sections": [
    {
      "id": "section-1",
      "level": 2,
      "title": "章节标题",
      "icon": "lucide图标名",
      "estimatedLength": "short|medium|long",
      "keyPoints": ["要点1", "要点2", "要点3"],
      "subsections": [
        {
          "id": "section-1-1",
          "level": 3,
          "title": "子章节标题",
          "icon": "lucide图标名",
          "estimatedLength": "short|medium",
          "keyPoints": ["要点1", "要点2"]
        }
      ]
    }
  ],
  "conclusion": {
    "id": "section-conclusion",
    "title": "总结与展望",
    "icon": "lightbulb",
    "keyPoints": ["总结要点1", "总结要点2"]
  }
}

# 📏 字段说明

- **id**: 章节唯一标识，格式为 section-{数字} 或 section-{数字}-{子数字}
- **level**: 标题级别，2表示二级标题，3表示三级标题
- **title**: 章节标题，简洁明了
- **icon**: Lucide图标名，根据内容主题选择
- **estimatedLength**: 预估内容长度
  - short: 1-2段落（约100-200字）
  - medium: 3-5段落（约300-500字）
  - long: 5+段落（约500字以上）
- **keyPoints**: 该章节的核心要点，2-4个

# 🎨 图标选择指南

根据章节主题选择合适的Lucide图标：
- 概述/介绍 → file-text, info, book-open
- 技术/AI → cpu, zap, sparkles, brain
- 数据/分析 → bar-chart, pie-chart, activity
- 商业/营销 → trending-up, target, users
- 医疗/健康 → stethoscope, heart-pulse, pill
- 金融/经济 → dollar-sign, credit-card, briefcase
- 教育/学术 → book-open, graduation-cap
- 政策/法规 → flag, file-text, shield-check
- 环境/能源 → leaf, sun, wind
- 安全/隐私 → shield, lock, key
- 总结/展望 → lightbulb, rocket, compass

# ⚠️ 重要规则

1. **章节数量**: 建议3-6个主要章节（level 2），每个章节0-3个子章节（level 3）
2. **标题简洁**: 每个标题不超过15字
3. **逻辑清晰**: 章节之间有逻辑递进关系
4. **覆盖全面**: 确保涵盖素材中的主要内容
5. **只输出JSON**: 不要有任何其他文字

# 📄 素材内容

{{ content }}

# 用户的查询/主题（如有）

{{ query }}

---

请直接输出JSON格式的大纲，不要有任何其他内容：
"""


def get_outline_prompt(content: str, query: str = "") -> str:
    """
    获取大纲生成提示词
    
    Args:
        content: 素材内容（搜索结果摘要或文件内容）
        query: 用户的查询或主题（可选）
    
    Returns:
        完整的提示词
    """
    prompt = OUTLINE_PROMPT.replace("{{ content }}", content)
    prompt = prompt.replace("{{ query }}", query if query else "无特定查询")
    return prompt

