from html.parser import HTMLParser


class HTMLValidator(HTMLParser):
    """HTML标签校验器，用于检查特定HTML标签是否正确闭合"""
    
    def __init__(self):
        super().__init__()
        self.tag_stack = []
        self.errors = []
        self.is_valid = True

        # 只校验example.html中出现的标签,允许其他标签存在（但不校验它们的闭合）
        self.tags_to_validate = {'div', 'table', 'tr', 'th', 'td', 'span'}
        # 自闭合标签不需要闭合标签
        self.self_closing_tags = {'img'}
        
    def handle_starttag(self, tag, attrs):
        # 只对需要校验的标签进行闭合检查
        if tag in self.tags_to_validate and tag not in self.self_closing_tags:
            self.tag_stack.append(tag)
    
    def handle_endtag(self, tag):
        # 只对需要校验的标签进行闭合检查
        if tag not in self.tags_to_validate:
            return  # 跳过不需要校验的标签
        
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
        # 只检查需要校验的标签是否未闭合
        remaining_tags = [tag for tag in self.tag_stack if tag in self.tags_to_validate]
        if remaining_tags:
            self.errors.append(f"未闭合的标签: {', '.join([f'<{tag}>' for tag in remaining_tags])}")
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
    page_html = """<div class="slide">
    <div class="title">DeepSeek-R1-Zero：纯强化学习探索</div>
    <div class="subtitle">DeepSeek-R1-Zero通过纯强化学习从基础模型直接训练，无需监督微调冷启动，在AIME 2024上pass@1达71.0%，多数投票提升至86.7%，验证了RL可独立激发大模型推理能力。模型自然涌现出反思、长链推理等高级行为，为推理模型训练提供新范式。</div>
    <div class="content hstack-double">
        <div class="vstack">
            <div class="column">
                <div class="column-title">训练方法</div>
                <div class="text-gray">采用Group Relative Policy Optimization（GRPO）算法，直接在DeepSeek-V3-Base上进行大规模RL训练，<span class="red">跳过监督微调（SFT）阶段</span>，实现从零开始的推理能力构建。</div>
            </div>
            <div class="column">
                <div class="column-title">自演化过程</div>
                <div class="text-gray">训练中模型自然发展出<span class="red">长链推理、自我反思、多路径探索</span>等复杂行为，响应长度持续增长，体现其通过RL自主提升"思维时长"的能力。</div>
            </div>
        </div>
        <div class="vstack">
            <div class="column">
                <div class="column-title">奖励机制</div>
                <div class="text-gray">使用规则-based奖励系统：准确性奖励（如数学答案判别）和格式奖励（强制推理过程置于"""
    is_valid, errors = validate_html_content(page_html)
    print(is_valid, errors)
