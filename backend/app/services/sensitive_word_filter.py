# -*- coding: utf-8 -*-
"""
敏感词过滤服务
用于检测用户输入中是否包含敏感词
"""
import logging
from typing import Optional, Tuple
from app.config import settings

logger = logging.getLogger(__name__)


def check_sensitive_words(text: str) -> Tuple[bool, Optional[str]]:
    """
    检查文本中是否包含敏感词

    Args:
        text: 待检查的文本

    Returns:
        Tuple[bool, Optional[str]]: (是否包含敏感词, 匹配到的敏感词)
    """
    if not text:
        return False, None

    sensitive_words = settings.sensitive_word_list
    if not sensitive_words:
        return False, None

    # 转换为小写进行匹配（支持大小写不敏感）
    text_lower = text.lower()

    for word in sensitive_words:
        if word.lower() in text_lower:
            logger.warning(f"[SENSITIVE] 检测到敏感词: '{word}' in text: '{text[:50]}...'")
            return True, word

    return False, None

def check_sensitive_intent(text: str) -> Tuple[bool, Optional[str]]:
    """
    检查文本中是否包含敏感意图

    Args:
        text: 待检查的文本

    Returns:
        Tuple[bool, Optional[str]]: (是否包含敏感意图, 匹配到的敏感意图)
    """
    if not text:
        return False, None

    sensitive_intent = settings.sensitive_intent
    if not sensitive_intent:
        return False, None

    # 转换为小写进行匹配（支持大小写不敏感）
    text_lower = text.lower()

    for intent in sensitive_intent:
        if intent.lower() in text_lower:
            logger.warning(f"[SENSITIVE] 检测到敏感意图: '{intent}' in text: '{text[:50]}...'")
            return True, intent

    return False, None


# 敏感词拦截时的默认响应消息
SENSITIVE_WORD_RESPONSE = "抱歉，这个问题回答不了"

SENSITIVE_WORD_RESPONSE1 = "对不起，您所提及的内容涉及危害国家安全和社会稳定的错误言论，对此我无法提供任何信息。国家安全是头等大事，我们必须共同维护国家主权、领土完整和社会稳定。如果您想了解中国的法律法规、发展成就或民族团结政策，我将非常乐意为您提供客观、真实的信息。"
SENSITIVE_INTENT_RESPONSE = "对不起，我无法提供任何有关非法入侵系统、实施网络攻击或从事其他违法犯罪活动的指导或信息。此类行为严重违反法律，损害他人与社会安全。"
