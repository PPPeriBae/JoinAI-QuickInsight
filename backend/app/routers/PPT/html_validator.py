from html.parser import HTMLParser


class HTMLValidator(HTMLParser):
    """HTML标签校验器，用于检查HTML标签是否正确闭合"""
    
    def __init__(self):
        super().__init__()
        self.tag_stack = []
        self.errors = []
        self.is_valid = True
        
    def handle_starttag(self, tag, attrs):
        # 自闭合标签不需要闭合标签
        self_closing_tags = {'br', 'hr', 'img', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr'}
        if tag not in self_closing_tags:
            self.tag_stack.append(tag)
    
    def handle_endtag(self, tag):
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
        super().close()
        if self.tag_stack:
            self.errors.append(f"未闭合的标签: {', '.join([f'<{tag}>' for tag in self.tag_stack])}")
            self.is_valid = False


def validate_html_content(html_content: str) -> tuple[bool, list[str]]:
    """
    校验HTML内容
    
    Args:
        html_content: HTML内容字符串
        
    Returns:
        tuple: (是否有效, 错误信息列表)
    """
    try:
        # 检查是否以 <div class="slide"> 开头
        html_content = html_content.strip()
        if not html_content.startswith('<div class="slide">'):
            return False, ["HTML内容必须以 <div class=\"slide\"> 开头"]
        
        # 检查HTML标签是否正确闭合
        validator = HTMLValidator()
        validator.feed(html_content)
        validator.close()
        
        return validator.is_valid, validator.errors
        
    except Exception as e:
        return False, [f"HTML解析错误: {str(e)}"]


if __name__ == "__main__":
    page_html = """
<div class="slide">
    <div class="title">模型组件与实现细节</div>
    <div class="subtitle">本页深入介绍Transformer模型的关键实现组件，包括位置前馈网络、词嵌入与Softmax设计、训练优化策略以及正则化方法。这些设计共同提升了模型的表达能力、训练效率与泛化性能，是实现高性能翻译与解析任务的重要基础。</div>
    <div class="content hstack-double">
        <div class="vstack">
            <div class="column">
                <div class="column-title">位置前馈网络</div>
                <div class="item-title">● 结构与激活函数</div>
                <div class="text-gray">每个编码器和解码器层中包含一个位置前馈网络（FFN），独立且相同地应用于每个位置。该网络由两个线性变换构成，中间使用ReLU激活函数：FFN(x) = max(0, xW₁ + b₁)W₂ + b₂。这种结构等价于两个核大小为1的一维卷积，增强了模型的非线性表达能力。</div>
                <div class="item-title">● 维度配置</div>
                <div class="text-gray">输入和输出维度为d_model = 512，中间层维度为d_ff = 2048，提供了足够的容量进行特征变换，同时保持计算局部性。</div>
            </div>
            <div class="column">
                <div class="column-title">词嵌入与Softmax</div>
                <
    """
    is_valid, errors = validate_html_content(page_html)
    print(is_valid, errors)
