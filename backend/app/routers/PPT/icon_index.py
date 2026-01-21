"""
Lucide Icons 索引模块
用于图标校验和默认图标提供
"""
from typing import Set, Optional
import logging

logger = logging.getLogger(__name__)

# ==================== 有效图标列表 ====================
# 从 ppt.yaml 的 icon_categories 提取的所有有效图标名
# 这些图标都存在于 lucide.min.js 中

VALID_ICONS: Set[str] = {
    # 图表数据
    "bar-chart-3", "pie-chart", "line-chart", "trending-up", "trending-down", 
    "activity", "chart-area", "chart-bar", "chart-pie",
    
    # 箭头导航
    "arrow-up", "arrow-down", "arrow-left", "arrow-right", 
    "chevron-up", "chevron-down", "chevron-left", "chevron-right", 
    "move", "corner-up-right", "arrow-up-right", "arrow-down-left",
    
    # 用户人物
    "user", "users", "user-check", "user-plus", "user-minus", 
    "user-x", "contact", "person-standing", "user-circle",
    
    # 时间日期
    "clock", "calendar", "timer", "alarm-clock", "hourglass", 
    "calendar-days", "calendar-check", "watch", "history",
    
    # 文件文档
    "file", "file-text", "file-check", "file-plus", "folder", 
    "folder-open", "clipboard", "clipboard-list", "book", 
    "book-open", "notebook", "scroll",
    
    # 通信交流
    "mail", "phone", "message-circle", "message-square", "send", 
    "at-sign", "bell", "megaphone", "radio", "rss", "podcast",
    
    # 安全验证
    "lock", "unlock", "shield", "shield-check", "key", 
    "eye", "eye-off", "fingerprint", "scan", "badge-check",
    
    # 状态标识
    "check", "check-circle", "x", "x-circle", "alert-triangle", 
    "alert-circle", "info", "help-circle", "circle-dot", "ban",
    
    # 操作编辑
    "plus", "minus", "edit", "pencil", "trash-2", "copy", 
    "save", "download", "upload", "refresh-cw", "rotate-cw", 
    "undo", "redo",
    
    # 设置配置
    "settings", "sliders", "toggle-left", "toggle-right", 
    "wrench", "cog", "filter", "list-filter",
    
    # 网络技术
    "globe", "wifi", "signal", "cloud", "cloud-upload", 
    "cloud-download", "server", "database", "cpu", "hard-drive", 
    "monitor", "smartphone", "laptop", "tablet",
    
    # 位置地图
    "map", "map-pin", "navigation", "compass", "locate", 
    "home", "building", "building-2", "landmark", "store", "warehouse",
    
    # 媒体内容
    "image", "video", "camera", "music", "play", "pause", 
    "stop", "volume-2", "mic", "headphones", "film", "tv",
    
    # 商业金融
    "dollar-sign", "credit-card", "wallet", "receipt", 
    "shopping-cart", "shopping-bag", "package", "truck", 
    "briefcase", "banknote", "coins", "piggy-bank",
    
    # 社交互动
    "heart", "star", "thumbs-up", "thumbs-down", "share-2", 
    "bookmark", "flag", "award", "trophy", "medal", "gift",
    
    # 自然环境
    "sun", "moon", "cloud-sun", "umbrella", "droplet", 
    "leaf", "tree", "flower", "mountain", "waves",
    
    # 其他通用
    "search", "menu", "grid", "list", "layers", "link", 
    "external-link", "zap", "target", "crosshair", "hash", 
    "tag", "lightbulb", "rocket", "puzzle", "blocks",
    
    # 补充常用图标
    "circle", "square", "triangle", "hexagon", "octagon",
    "more-horizontal", "more-vertical", "grip-vertical",
    "maximize", "minimize", "fullscreen", "shrink",
    "log-in", "log-out", "power", "battery", "bluetooth",
    "printer", "qr-code", "barcode", "scan-line",
}

# 默认图标（当校验失败时使用）
DEFAULT_ICON = "menu"


# ==================== 校验函数 ====================

def validate_icon(icon_name: str) -> str:
    """
    校验图标名是否有效
    
    Args:
        icon_name: 要校验的图标名
    
    Returns:
        str: 有效则返回原图标名，无效则返回默认图标
    """
    if not icon_name:
        return DEFAULT_ICON
    
    # 标准化：去除空格，转小写
    normalized = icon_name.strip().lower()
    
    if normalized in VALID_ICONS:
        return normalized
    
    # 尝试常见变体
    # 例如：barChart3 -> bar-chart-3
    kebab_case = _to_kebab_case(normalized)
    if kebab_case in VALID_ICONS:
        return kebab_case
    
    logger.warning(f"[ICON] 无效图标名: {icon_name}，使用默认图标: {DEFAULT_ICON}")
    return DEFAULT_ICON


def is_valid_icon(icon_name: str) -> bool:
    """
    检查图标名是否有效
    
    Args:
        icon_name: 要检查的图标名
    
    Returns:
        bool: 是否有效
    """
    if not icon_name:
        return False
    normalized = icon_name.strip().lower()
    return normalized in VALID_ICONS or _to_kebab_case(normalized) in VALID_ICONS


def _to_kebab_case(s: str) -> str:
    """
    将字符串转换为 kebab-case
    
    Examples:
        barChart3 -> bar-chart-3
        chart_bar -> chart-bar
        ChartPie -> chart-pie
    """
    import re
    # 处理驼峰命名
    s = re.sub(r'([a-z])([A-Z])', r'\1-\2', s)
    # 处理下划线
    s = s.replace('_', '-')
    # 处理数字
    s = re.sub(r'([a-zA-Z])(\d)', r'\1-\2', s)
    return s.lower()


def get_all_valid_icons() -> Set[str]:
    """
    获取所有有效图标名
    
    Returns:
        Set[str]: 有效图标名集合
    """
    return VALID_ICONS.copy()

