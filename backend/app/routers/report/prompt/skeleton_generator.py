# -*- coding: utf-8 -*-
"""
骨架HTML生成器
根据大纲JSON生成带加载动画的骨架HTML
每个章节带唯一ID，供后续内容填充
"""

from typing import Dict, List, Any
from pathlib import Path

# 读取并缓存CSS内容
_css_cache: Dict[str, str] = {}

def _get_inline_css() -> str:
    """读取CSS文件并返回内联样式"""
    if "inline_css" in _css_cache:
        return _css_cache["inline_css"]

    # CSS文件路径
    # 当前文件: backend/app/routers/report/prompt/skeleton_generator.py
    # CSS目录:  shared/public/libs/css/（统一使用 shared 目录，前后端共用）
    # 需要向上5级到 joinai-vibe-coding 根目录，再进入 shared/public/libs/css
    current_dir = Path(__file__).resolve().parent  # .../prompt/
    project_root = current_dir.parent.parent.parent.parent.parent  # .../joinai-vibe-coding/
    css_dir = project_root / "shared" / "public" / "libs" / "css"

    css_content = ""

    # 读取 report-components.css
    report_css_path = css_dir / "report-components.css"
    if report_css_path.exists():
        css_content += report_css_path.read_text(encoding="utf-8")
        css_content += "\n\n"

    # 读取 skeleton.css
    skeleton_css_path = css_dir / "skeleton.css"
    if skeleton_css_path.exists():
        css_content += skeleton_css_path.read_text(encoding="utf-8")

    _css_cache["inline_css"] = css_content
    return css_content


def generate_skeleton_html(outline: Dict[str, Any]) -> str:
    """
    根据大纲生成骨架HTML

    Args:
        outline: 大纲JSON对象，包含 title, subtitle, sections, conclusion

    Returns:
        完整的骨架HTML字符串
    """
    title = outline.get("title", "报告")
    subtitle = outline.get("subtitle", "")
    sections = outline.get("sections", [])
    conclusion = outline.get("conclusion", None)

    # 生成章节骨架
    sections_html = ""
    for section in sections:
        sections_html += _generate_section_skeleton(section)

    # 生成结论章节
    if conclusion:
        sections_html += _generate_section_skeleton(conclusion, is_conclusion=True)

    # 获取内联CSS
    inline_css = _get_inline_css()

    # 组装完整HTML
    html = f"""<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <title>{title}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <style>
{inline_css}
  </style>
  <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
</head>
<body>
  <div class="title-group">
    <span class="title-tag">AI 生成 · 内容加载中...</span>
    <h1 class="title-group-main">{title}</h1>
    {f'<p class="subtitle">{subtitle}</p>' if subtitle else ''}
    <hr class="title-hr">
  </div>

{sections_html}

  <footer id="section-footer" class="skeleton-section">
    <div class="skeleton-loading skeleton-text" style="width: 60%; margin: 0 auto;"></div>
  </footer>

  <script>
    lucide.createIcons();

    // Listen for content updates from parent page (avoid iframe flicker)
    window.addEventListener('message', function(e) {{
      if (e.data && e.data.type === 'updateSection') {{
        var section = document.getElementById(e.data.sectionId);
        if (section) {{
          // Get content container (.section-content or section itself)
          var contentContainer = section.querySelector('.section-content') || section;

          // Remove skeleton loading elements
          var skeletonElements = contentContainer.querySelectorAll('.skeleton-loading');
          for (var i = 0; i < skeletonElements.length; i++) {{
            skeletonElements[i].remove();
          }}

          // Append new content
          contentContainer.innerHTML += e.data.content;

          // Update status
          section.classList.remove('skeleton-section');
          section.setAttribute('data-status', 'loaded');

          // Re-init Lucide icons if new icons exist in content
          if (typeof lucide !== 'undefined') {{
            lucide.createIcons();
          }}
        }}
      }}
    }});
  </script>
</body>
</html>"""
    
    return html


def _generate_section_skeleton(section: Dict[str, Any], is_conclusion: bool = False) -> str:
    """生成单个章节的骨架HTML"""
    section_id = section.get("id", "section-unknown")
    level = section.get("level", 2)
    title = section.get("title", "")
    icon = section.get("icon", "file-text")
    estimated_length = section.get("estimatedLength", "medium")
    subsections = section.get("subsections", [])
    
    # 根据预估长度决定骨架行数
    skeleton_lines = _get_skeleton_lines(estimated_length)
    
    # 生成骨架内容
    skeleton_content = _generate_skeleton_content(skeleton_lines)
    
    # 生成子章节
    subsections_html = ""
    for sub in subsections:
        subsections_html += _generate_subsection_skeleton(sub)
    
    # 二级标题样式（不带图标）
    if level == 2:
        return f"""
  <section id="{section_id}" class="skeleton-section" data-status="pending">
    <h2>{title}</h2>
    <div class="section-content">
{skeleton_content}
    </div>
{subsections_html}
  </section>
"""
    else:
        # 三级标题样式（带图标）
        return f"""
  <section id="{section_id}" class="skeleton-section" data-status="pending">
    <h3><i class="mini-icon" data-lucide="{icon}"></i>{title}</h3>
    <div class="section-content">
{skeleton_content}
    </div>
  </section>
"""


def _generate_subsection_skeleton(subsection: Dict[str, Any]) -> str:
    """生成子章节的骨架HTML"""
    section_id = subsection.get("id", "section-unknown")
    title = subsection.get("title", "")
    icon = subsection.get("icon", "circle")
    estimated_length = subsection.get("estimatedLength", "short")
    
    skeleton_lines = _get_skeleton_lines(estimated_length)
    skeleton_content = _generate_skeleton_content(skeleton_lines)
    
    return f"""
    <div id="{section_id}" class="subsection skeleton-section" data-status="pending">
      <h3><i class="mini-icon" data-lucide="{icon}"></i>{title}</h3>
      <div class="section-content">
{skeleton_content}
      </div>
    </div>
"""


def _get_skeleton_lines(estimated_length: str) -> int:
    """根据预估长度返回骨架行数"""
    length_map = {
        "short": 3,
        "medium": 5,
        "long": 8
    }
    return length_map.get(estimated_length, 5)


def _generate_skeleton_content(lines: int) -> str:
    """生成骨架加载内容"""
    content = ""
    widths = ["100%", "95%", "85%", "90%", "80%", "75%", "88%", "70%"]
    
    for i in range(lines):
        width = widths[i % len(widths)]
        content += f'      <div class="skeleton-loading skeleton-text" style="width: {width};"></div>\n'
    
    return content.rstrip()

