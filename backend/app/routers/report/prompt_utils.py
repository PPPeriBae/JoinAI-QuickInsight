"""
Report提示词工具模块
从prompt.py中获取提示词并提供统一接口
"""
from typing import Dict, Any
from .prompt.prompt import (
    CONTENT_SIMPLIFICATION_PROMPT,
    UI_CUSTOMIZATION_PROMPT
)

def get_prompt(prompt_type: str) -> Dict[str, Any]:
    """
    获取指定类型的提示词
    
    Args:
        prompt_type: 提示词类型，支持 'simplification' 和 'ui_customization'
        
    Returns:
        dict: 包含提示词内容的字典
    """
    prompts = {
        'simplification': {
            'system': CONTENT_SIMPLIFICATION_PROMPT,
            'description': '内容精简提示词'
        },
        'ui_customization': {
            'system': UI_CUSTOMIZATION_PROMPT,
            'description': 'UI定制提示词'
        }
    }
    
    if prompt_type not in prompts:
        raise ValueError(f"不支持的提示词类型: {prompt_type}。支持的类型: {list(prompts.keys())}")
    
    return prompts[prompt_type]

if __name__ == "__main__":
    # 测试获取提示词
    simplification_prompt = get_prompt("simplification")
    print("内容精简提示词长度:", len(simplification_prompt['system']))
    
    ui_prompt = get_prompt("ui_customization")
    print("UI定制提示词长度:", len(ui_prompt['system']))
