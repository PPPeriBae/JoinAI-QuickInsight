import json
import re
from typing import Dict, List, Tuple, Any, Optional, Union

# 大纲校验器内容校验
class OutlineValidator:
    """JSON大纲校验器，用于检查大模型返回的大纲格式是否符合要求"""
    
    def __init__(self):
        self.errors = []
        self.warnings = []
        self.is_valid = True
        
    def validate_outline(self, outline_data: Dict[str, Any]) -> Tuple[bool, List[str], List[str]]:
        """
        校验大纲数据结构
        
        Args:
            outline_data: 解析后的大纲字典
            
        Returns:
            tuple: (是否有效, 错误信息列表, 警告信息列表)
        """
        self.errors = []
        self.warnings = []
        self.is_valid = True
        
        # 检查必需的顶级字段
        required_fields = ['title', 'speaker', 'date', 'pages']
        for field in required_fields:
            if field not in outline_data:
                self._add_error(f"缺少必需字段: {field}")
            elif not outline_data[field]:
                self._add_error(f"字段 {field} 不能为空")
        
        # 检查字段类型
        if 'title' in outline_data and not isinstance(outline_data['title'], str):
            self._add_error("title 必须是字符串类型")
            
        if 'speaker' in outline_data and not isinstance(outline_data['speaker'], str):
            self._add_error("speaker 必须是字符串类型")
            
        if 'date' in outline_data and not isinstance(outline_data['date'], str):
            self._add_error("date 必须是字符串类型")
            
        if 'pages' in outline_data:
            if not isinstance(outline_data['pages'], list):
                self._add_error("pages 必须是数组类型")
            else:
                self._validate_pages(outline_data['pages'])
        
        # 检查内容合理性
        self._validate_content_reasonableness(outline_data)
        
        return self.is_valid, self.errors, self.warnings
    
    def _validate_pages(self, pages: List[Dict[str, Any]]):
        """校验页面数据"""
        if not pages:
            self._add_error("pages 数组不能为空")
            return
            
        if len(pages) > 50:  # 合理的页面数量限制
            self._add_warning(f"页面数量过多 ({len(pages)} 页)，建议控制在50页以内")
        
        for i, page in enumerate(pages):
            self._validate_single_page(page, i)
    
    def _validate_single_page(self, page: Dict[str, Any], page_index: int):
        """校验单个页面"""
        page_prefix = f"第{page_index + 1}页"
        
        # 检查页面必需字段
        if not isinstance(page, dict):
            self._add_error(f"{page_prefix}: 页面必须是对象类型")
            return
            
        required_page_fields = ['title', 'sections']
        for field in required_page_fields:
            if field not in page:
                self._add_error(f"{page_prefix}: 缺少必需字段 {field}")
            elif not page[field]:
                self._add_error(f"{page_prefix}: 字段 {field} 不能为空")
        
        # 检查页面标题
        if 'title' in page:
            if not isinstance(page['title'], str):
                self._add_error(f"{page_prefix}: title 必须是字符串类型")
            elif len(page['title'].strip()) == 0:
                self._add_error(f"{page_prefix}: title 不能为空字符串")
            elif len(page['title']) > 100:  # 标题长度限制
                self._add_warning(f"{page_prefix}: 标题过长 ({len(page['title'])} 字符)，建议控制在100字符以内")
        
        # 检查sections
        if 'sections' in page:
            if not isinstance(page['sections'], list):
                self._add_error(f"{page_prefix}: sections 必须是数组类型")
            else:
                self._validate_sections(page['sections'], page_prefix)
    
    def _validate_sections(self, sections: List[Dict[str, Any]], page_prefix: str):
        """校验章节数据"""
        if not sections:
            self._add_error(f"{page_prefix}: sections 数组不能为空")
            return
        
        # 检查章节数量
        if len(sections) < 2:
            self._add_warning(f"{page_prefix}: 章节数量较少 ({len(sections)} 个)，建议至少包含2个章节")
        elif len(sections) > 4:
            self._add_warning(f"{page_prefix}: 章节数量较多 ({len(sections)} 个)，建议控制在2-4个章节")
        
        for j, section in enumerate(sections):
            self._validate_single_section(section, page_prefix, j)
    
    def _validate_single_section(self, section: Dict[str, Any], page_prefix: str, section_index: int):
        """校验单个章节"""
        section_prefix = f"{page_prefix}第{section_index + 1}节"
        
        if not isinstance(section, dict):
            self._add_error(f"{section_prefix}: 章节必须是对象类型")
            return
        
        # 检查章节必需字段
        required_section_fields = ['section_title', 'desc']
        for field in required_section_fields:
            if field not in section:
                self._add_error(f"{section_prefix}: 缺少必需字段 {field}")
            elif not section[field]:
                self._add_error(f"{section_prefix}: 字段 {field} 不能为空")
        
        # 检查章节标题
        if 'section_title' in section:
            if not isinstance(section['section_title'], str):
                self._add_error(f"{section_prefix}: section_title 必须是字符串类型")
            elif len(section['section_title'].strip()) == 0:
                self._add_error(f"{section_prefix}: section_title 不能为空字符串")
            elif len(section['section_title']) > 50:
                self._add_warning(f"{section_prefix}: 章节标题过长，建议控制在50字符以内")
        
        # 检查章节描述
        if 'desc' in section:
            if not isinstance(section['desc'], str):
                self._add_error(f"{section_prefix}: desc 必须是字符串类型")
            elif len(section['desc'].strip()) == 0:
                self._add_error(f"{section_prefix}: desc 不能为空字符串")
            elif len(section['desc']) > 500:
                self._add_warning(f"{section_prefix}: 章节描述过长，建议控制在500字符以内")
    
    def _validate_content_reasonableness(self, outline_data: Dict[str, Any]):
        """校验内容合理性"""
        # 检查日期格式
        if 'date' in outline_data and outline_data['date']:
            date_str = outline_data['date']
            # 常见日期格式校验
            date_patterns = [
                r'^\d{4}-\d{2}-\d{2}$',  # YYYY-MM-DD
                r'^\d{4}/\d{2}/\d{2}$',  # YYYY/MM/DD
                r'^\d{4}年\d{1,2}月\d{1,2}日$',  # YYYY年MM月DD日
            ]
            
            if not any(re.match(pattern, date_str) for pattern in date_patterns):
                self._add_warning(f"日期格式可能不标准: {date_str}，建议使用 YYYY-MM-DD 格式")
        
        # 检查标题重复
        if 'pages' in outline_data and isinstance(outline_data['pages'], list):
            page_titles = []
            section_titles = []
            
            for page in outline_data['pages']:
                if isinstance(page, dict) and 'title' in page:
                    if page['title'] in page_titles:
                        self._add_warning(f"发现重复的页面标题: {page['title']}")
                    page_titles.append(page['title'])
                
                if isinstance(page, dict) and 'sections' in page and isinstance(page['sections'], list):
                    for section in page['sections']:
                        if isinstance(section, dict) and 'section_title' in section:
                            if section['section_title'] in section_titles:
                                self._add_warning(f"发现重复的章节标题: {section['section_title']}")
                            section_titles.append(section['section_title'])
    
    def _add_error(self, message: str):
        """添加错误信息"""
        self.errors.append(message)
        self.is_valid = False
    
    def _add_warning(self, message: str):
        """添加警告信息"""
        self.warnings.append(message)

# 大纲结构内容校验
class JsonValidator:
    """
    JSON内容验证工具类
    提供静态方法，无需实例化即可使用
    """
    
    # 类级别的预编译正则表达式
    _CODE_BLOCK_PATTERNS = [
        re.compile(r'```(?:json|JSON)?\s*(.*?)\s*```', re.DOTALL),
        re.compile(r'~~~(?:json|JSON)?\s*(.*?)\s*~~~', re.DOTALL),
        re.compile(r'`([^`]*)`', re.DOTALL),
    ]
    
    _LEADING_PATTERNS = [
        re.compile(r'^(?:这是|这里是|以下是|here\s+is|the\s+json\s+is|json\s+(?:格式|format|结构|structure))[：:]\s*', re.IGNORECASE | re.MULTILINE),
        re.compile(r'^(?:根据要求|按照格式|as\s+requested)[，,]?\s*', re.IGNORECASE | re.MULTILINE),
        re.compile(r'^(?:生成的|generated|创建的|created)\s*(?:大纲|outline|json)[：:]?\s*', re.IGNORECASE | re.MULTILINE),
        re.compile(r'^(?:大纲|outline|json)\s*(?:如下|格式|内容)[：:]?\s*', re.IGNORECASE | re.MULTILINE),
    ]
    
    @staticmethod
    def validate(outline_content: str) -> Tuple[bool, Union[Any, str]]:
        """
        校验大纲内容（包含JSON解析和格式校验）
        
        Args:
            outline_content: 原始大纲内容字符串
            
        Returns:
            tuple: (是否有效, 解析后的数据或错误信息)
        """
        try:
            # 清理内容，移除可能的Markdown代码块标记
            cleaned_content = JsonValidator._extract_json_from_markdown(outline_content)
            
            # 尝试解析JSON
            try:
                outline_data = json.loads(cleaned_content)
                return True, outline_data
            except json.JSONDecodeError as e:
                # 尝试修复常见的JSON格式问题
                fixed_content = JsonValidator._fix_common_json_issues(cleaned_content)
                try:
                    outline_data = json.loads(fixed_content)
                    return True, outline_data
                except json.JSONDecodeError:
                    return False, f"JSON解析失败: {str(e)}"
                    
        except Exception as e:
            return False, f"校验过程发生错误: {str(e)}"
    
    @staticmethod
    def _extract_json_from_markdown(text: str) -> str:
        """从Markdown代码块中提取JSON内容，去除各种MD格式"""
        # 移除开头和结尾的空白字符
        text = text.strip()
        
        # 1. 匹配各种代码块格式
        for pattern in JsonValidator._CODE_BLOCK_PATTERNS:
            match = pattern.search(text)
            if match:
                extracted = match.group(1).strip()
                # 检查提取的内容是否看起来像JSON
                if extracted and (extracted.startswith('{') or extracted.startswith('[')):
                    return JsonValidator._clean_markdown_artifacts(extracted)
        
        # 2. 如果没有找到代码块，尝试直接清理原文本
        cleaned_text = JsonValidator._clean_markdown_artifacts(text)
        
        # 3. 如果清理后的文本看起来像JSON，返回它
        if cleaned_text and (cleaned_text.startswith('{') or cleaned_text.startswith('[')):
            return cleaned_text
        
        # 4. 最后尝试从文本中提取JSON部分
        json_match = re.search(r'(\{.*\})', text, re.DOTALL)
        if json_match:
            return JsonValidator._clean_markdown_artifacts(json_match.group(1))
        
        # 5. 如果都没找到，返回清理后的原文本
        return cleaned_text
    
    @staticmethod
    def _clean_markdown_artifacts(text: str) -> str:
        """清理文本中的Markdown格式标记"""
        # 移除开头和结尾的空白字符
        text = text.strip()
        
        # 1. 移除常见的前导文本
        for pattern in JsonValidator._LEADING_PATTERNS:
            text = pattern.sub('', text)
        
        # 2. 移除Markdown标题标记
        text = re.sub(r'^#+\s*.*$', '', text, flags=re.MULTILINE)
        
        # 3. 移除Markdown粗体和斜体标记
        text = re.sub(r'\*\*(.*?)\*\*', r'\1', text)  # **粗体**
        text = re.sub(r'\*(.*?)\*', r'\1', text)      # *斜体*
        text = re.sub(r'__(.*?)__', r'\1', text)      # __粗体__
        text = re.sub(r'_(.*?)_', r'\1', text)        # _斜体_
        
        # 4. 移除Markdown链接格式
        text = re.sub(r'\[([^\]]*)\]\([^\)]*\)', r'\1', text)  # [文本](链接)
        
        # 5. 移除Markdown列表标记（但保留内容）
        text = re.sub(r'^[\s]*[-*+]\s+', '', text, flags=re.MULTILINE)  # 无序列表
        text = re.sub(r'^[\s]*\d+\.\s+', '', text, flags=re.MULTILINE)  # 有序列表
        
        # 6. 移除Markdown引用标记
        text = re.sub(r'^>\s*', '', text, flags=re.MULTILINE)
        
        # 7. 移除HTML标签
        text = re.sub(r'<[^>]+>', '', text)
        
        # 8. 移除多余的空行（保留JSON结构需要的换行）
        text = re.sub(r'\n\s*\n', '\n', text)
        
        # 9. 移除行首行尾多余空白，但保持JSON缩进
        lines = text.split('\n')
        cleaned_lines = [line.rstrip() for line in lines]
        text = '\n'.join(cleaned_lines)
        
        # 10. 最终清理：移除开头结尾的空白
        return text.strip()
    
    @staticmethod
    def _fix_common_json_issues(json_str: str) -> str:
        """修复常见的JSON格式问题"""
        # 1. 先进行基本清理
        json_str = JsonValidator._clean_markdown_artifacts(json_str)
        
        # 2. 移除可能的前导文本（如"Here is the JSON:"等）
        if '{' in json_str:
            start_idx = json_str.find('{')
            json_str = json_str[start_idx:]
        
        # 3. 移除可能的后缀文本
        if '}' in json_str:
            end_idx = json_str.rfind('}') + 1
            json_str = json_str[:end_idx]
        
        # 4. 移除JavaScript风格的注释
        json_str = re.sub(r'//.*$', '', json_str, flags=re.MULTILINE)  # 单行注释
        json_str = re.sub(r'/\*.*?\*/', '', json_str, flags=re.DOTALL)  # 多行注释
        
        # 5. 修复常见的JSON格式问题
        # 移除属性名周围可能的多余引号或格式
        json_str = re.sub(r'([{,]\s*)"?\'?(\w+)"?\'?\s*:', r'\1"\2":', json_str)
        
        # 6. 修复可能的尾随逗号问题
        json_str = re.sub(r',(\s*[}\]])', r'\1', json_str)
        
        # 7. 移除可能的零宽字符和特殊空白字符
        json_str = re.sub(r'[\u200b-\u200f\u2028-\u202f\u205f\u3000\ufeff]', '', json_str)
        
        return json_str.strip()
    
    @staticmethod
    def parse_json_safely(content: str) -> Tuple[bool, Union[Any, str]]:
        """
        安全解析JSON内容的便捷方法
        
        Args:
            content: 待解析的内容
            
        Returns:
            tuple: (是否成功, 解析结果或错误信息)
        """
        return JsonValidator.validate(content)
    
    @staticmethod
    def is_valid_json(content: str) -> bool:
        """
        检查内容是否为有效的JSON格式
        
        Args:
            content: 待检查的内容
            
        Returns:
            bool: 是否为有效JSON
        """
        is_valid, _ = JsonValidator.validate(content)
        return is_valid


# 使用示例
if __name__ == "__main__":
    # 直接调用静态方法，无需创建实例
    
    # 示例1: 包含Markdown代码块的JSON
    markdown_json = '''
    ```json
    这是大纲数据
    {
        "title": "示例大纲",
        "chapters": [
            {
                "name": "第一章",
                "content": "章节内容"
            }
        ]
    }
    ```
    '''
    
    # 直接调用类方法
    is_valid, result = JsonValidator.validate(markdown_json)
    print(f"验证结果: {is_valid}")
    if is_valid:
        print(f"解析数据: {result}")
    else:
        print(f"错误信息: {result}")
    
    # 示例2: 简单有效性检查
    simple_json = '{"name": "test", "value": 123}'
    print(f"是否有效JSON: {JsonValidator.is_valid_json(simple_json)}")
    
    # 示例3: 安全解析方法
    success, data = JsonValidator.parse_json_safely('{"key": "value"}')
    print(f"解析成功: {success}, 数据: {data}")
