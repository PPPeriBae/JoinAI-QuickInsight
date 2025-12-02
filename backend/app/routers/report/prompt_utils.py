"""
Report提示词工具模块 - 一步式流程
直接将 Markdown/文档内容 转换为 HTML
"""
from .prompt.prompt import get_prompt as get_markdown_to_html_prompt


def get_report_prompt(content: str, extra_prompt: str = "") -> str:
    """
    获取 Report 生成提示词（含 CSS 样式）

    Args:
        content: 文档内容（Markdown 或纯文本）
        extra_prompt: 额外的用户提示词

    Returns:
        str: 完整的提示词（已注入 CSS 和内容）
    """
    prompt = get_markdown_to_html_prompt(content)
    if extra_prompt:
        prompt = f"{prompt}\n\n## 额外要求\n{extra_prompt}"
    return prompt


if __name__ == "__main__":
    # 测试获取提示词
    test_content = "# 测试标题\n\n这是测试内容"
    prompt = get_report_prompt(test_content)
    print("提示词长度:", len(prompt))
    print("提示词前500字符:", prompt[:500])
