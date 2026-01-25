"""
Utils package for JoinAI Vibe Coding backend
"""
from typing import List, Tuple
from ..prompts import SEARCH_START, DIVIDER, REPLACE_END


def apply_replacements(chunk: str, original_html: str) -> Tuple[str, List[List[int]]]:
    """
    应用搜索替换块到原始HTML

    Args:
        chunk: AI返回的包含搜索替换块的内容
        original_html: 原始HTML代码

    Returns:
        Tuple[str, List[List[int]]]: (更新后的HTML, 更新的行号列表)
    """
    updated_html = original_html
    updated_lines: List[List[int]] = []
    position = 0

    while True:
        start = chunk.find(SEARCH_START, position)
        if start == -1:
            break

        divider = chunk.find(DIVIDER, start)
        end = chunk.find(REPLACE_END, divider)

        if divider == -1 or end == -1:
            break

        search_block = chunk[start + len(SEARCH_START):divider].strip()
        replace_block = chunk[divider + len(DIVIDER):end].strip()

        if not search_block:
            # 插入到开头
            updated_html = f"{replace_block}\n{updated_html}"
            updated_lines.append([1, len(replace_block.split("\n"))])
        else:
            # 查找并替换
            block_index = updated_html.find(search_block)
            if block_index != -1:
                before_text = updated_html[:block_index]
                start_line_number = len(before_text.split("\n"))
                replace_lines = len(replace_block.split("\n"))
                end_line_number = start_line_number + replace_lines - 1

                updated_lines.append([start_line_number, end_line_number])
                updated_html = updated_html.replace(search_block, replace_block)

        position = end + len(REPLACE_END)

    return updated_html, updated_lines


def get_provider_config(model_value: str = "deepseek-chat") -> dict:
    """
    根据模型名称获取provider配置

    Args:
        model_value: 模型名称

    Returns:
        dict: provider配置
    """
    import os

    # 模型配置映射
    models = {
        "deepseek-chat": {
            "name": "DeepSeek V3",
            "provider": "deepseek",
            "base_url": os.getenv("DEEPSEEK_BASE_URL", "https://api.deepseek.com/v1"),
            "api_key": os.getenv("DEEPSEEK_API_KEY", ""),
        },
        "deepseek-ai/DeepSeek-V3": {
            "name": "DeepSeek V3",
            "provider": "deepseek",
            "base_url": os.getenv("CUSTOM_BASE_URL", "https://api.siliconflow.cn/v1"),
            "api_key": os.getenv("CUSTOM_API_KEY", ""),
        },
        "qwen-plus": {
            "name": "Qwen3 Coder",
            "provider": "qwen_coder",
            "base_url": os.getenv("QWEN_CODER_BASE_URL", "https://dashscope.aliyuncs.com/compatible-mode/v1"),
            "api_key": os.getenv("QWEN_CODER_API_KEY", ""),
        }
    }

    config = models.get(model_value)
    if not config:
        # 使用默认配置
        print(f"Model {model_value} not found, using default deepseek")
        config = models["deepseek-chat"]

    return config
