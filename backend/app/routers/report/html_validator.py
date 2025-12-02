"""
Report HTML验证模块
用于验证生成的HTML内容是否符合要求
"""
from html.parser import HTMLParser
import re
from typing import Tuple, List

class ReportHTMLValidator(HTMLParser):
    """Report HTML内容校验器，用于检查HTML标签是否正确闭合"""
    
    def __init__(self):
        super().__init__()
        self.tag_stack = []
        self.errors = []
        self.is_valid = True
        self.has_doctype = False
        self.has_html_tag = False
        self.has_head_tag = False
        self.has_body_tag = False
        
    def handle_decl(self, decl):
        """处理DOCTYPE声明"""
        if decl.lower().startswith('doctype html'):
            self.has_doctype = True
        
    def handle_starttag(self, tag, attrs):
        """处理开始标签"""
        # 自闭合标签不需要闭合标签
        self_closing_tags = {
            'br', 'hr', 'img', 'input', 'meta', 'link', 'area', 
            'base', 'col', 'embed', 'source', 'track', 'wbr'
        }
        
        # 检查必要的标签
        if tag == 'html':
            self.has_html_tag = True
        elif tag == 'head':
            self.has_head_tag = True
        elif tag == 'body':
            self.has_body_tag = True
            
        if tag not in self_closing_tags:
            self.tag_stack.append(tag)
    
    def handle_endtag(self, tag):
        """处理结束标签"""
        if not self.tag_stack:
            self.errors.append(f"意外的闭合标签: </{tag}>")
            self.is_valid = False
            return
            
        if self.tag_stack[-1] == tag:
            self.tag_stack.pop()
        else:
            # 查找匹配的开始标签
            for i in range(len(self.tag_stack) - 1, -1, -1):
                if self.tag_stack[i] == tag:
                    # 找到匹配的标签，但顺序不对
                    self.errors.append(f"标签闭合顺序错误: 期望 </{self.tag_stack[-1]}> 但遇到 </{tag}>")
                    self.is_valid = False
                    break
            else:
                # 没有找到匹配的开始标签
                self.errors.append(f"没有匹配的开始标签: </{tag}>")
                self.is_valid = False
    
    def close(self):
        """关闭解析器并进行最终验证"""
        super().close()
        if self.tag_stack:
            self.errors.append(f"未闭合的标签: {', '.join([f'<{tag}>' for tag in self.tag_stack])}")
            self.is_valid = False
            
        # 验证必要的HTML结构
        if not self.has_doctype:
            self.errors.append("缺少DOCTYPE声明")
            self.is_valid = False
        if not self.has_html_tag:
            self.errors.append("缺少<html>标签")
            self.is_valid = False
        if not self.has_head_tag:
            self.errors.append("缺少<head>标签")
            self.is_valid = False
        if not self.has_body_tag:
            self.errors.append("缺少<body>标签")
            self.is_valid = False

def validate_report_html(html_content: str) -> Tuple[bool, List[str]]:
    """
    验证Report HTML内容
    
    Args:
        html_content: HTML内容字符串
        
    Returns:
        tuple: (是否有效, 错误信息列表)
    """
    try:
        html_content = html_content.strip()
        
        # 基本格式检查
        if not html_content:
            return False, ["HTML内容为空"]
            
        # 检查是否以DOCTYPE开头
        if not html_content.lower().startswith('<!doctype html'):
            return False, ["HTML内容必须以<!DOCTYPE html>开头"]
        
        # 检查是否以</html>结尾
        if not html_content.lower().rstrip().endswith('</html>'):
            return False, ["HTML内容必须以</html>结尾"]
        
        # 使用HTML解析器验证标签结构
        validator = ReportHTMLValidator()
        validator.feed(html_content)
        validator.close()
        
        return validator.is_valid, validator.errors
        
    except Exception as e:
        return False, [f"HTML解析错误: {str(e)}"]

def validate_html_completeness(html_content: str) -> Tuple[bool, List[str]]:
    """
    验证HTML内容的完整性（包含必要的meta标签、CSS等）
    
    Args:
        html_content: HTML内容字符串
        
    Returns:
        tuple: (是否完整, 缺失项列表)
    """
    missing_items = []
    
    # 检查基本meta标签
    if 'charset' not in html_content.lower():
        missing_items.append("缺少charset声明")
    
    if 'viewport' not in html_content.lower():
        missing_items.append("缺少viewport设置")
    
    # 检查CSS框架
    if 'tailwind' not in html_content.lower() and 'bootstrap' not in html_content.lower():
        missing_items.append("建议包含CSS框架（如Tailwind CSS）")
    
    # 检查标题
    title_pattern = r'<title[^>]*>([^<]+)</title>'
    if not re.search(title_pattern, html_content, re.IGNORECASE):
        missing_items.append("缺少页面标题")
    
    return len(missing_items) == 0, missing_items

def extract_html_title(html_content: str) -> str:
    """
    从HTML内容中提取标题
    
    Args:
        html_content: HTML内容字符串
        
    Returns:
        str: 提取的标题，如果没有找到则返回默认值
    """
    title_pattern = r'<title[^>]*>([^<]+)</title>'
    match = re.search(title_pattern, html_content, re.IGNORECASE)
    
    if match:
        return match.group(1).strip()
    
    # 尝试从h1标签提取
    h1_pattern = r'<h1[^>]*>([^<]+)</h1>'
    match = re.search(h1_pattern, html_content, re.IGNORECASE)
    
    if match:
        return match.group(1).strip()
    
    return "研究报告"

if __name__ == "__main__":
    # 测试代码
    test_html = """<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>测试报告</title>
    <link rel="stylesheet" href="libs/css/local-fonts.css">
    <script src="libs/js/heroicons.js"></script>
    <script src="libs/js/tailwindcss.min.js"></script>
</head>
<body>
    <div class="container mx-auto p-4">
        <h1 class="text-3xl font-bold">测试报告标题</h1>
        <p>这是一个测试段落。</p>
    </div>
</body>
</html>"""
    
    is_valid, errors = validate_report_html(test_html)
    print(f"HTML验证结果: {is_valid}")
    if errors:
        print("错误信息:", errors)
    
    is_complete, missing = validate_html_completeness(test_html)
    print(f"HTML完整性: {is_complete}")
    if missing:
        print("缺失项:", missing)
    
    title = extract_html_title(test_html)
    print(f"提取的标题: {title}")
