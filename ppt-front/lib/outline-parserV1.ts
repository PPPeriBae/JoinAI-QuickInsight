import { TreeNode } from '@/components/editor/tree-editor';

/**
 * 将大纲文本解析为TreeNode格式
 */
export function parseOutlineToTree(outlineText: string): TreeNode[] {
  const lines = outlineText.split('\n').filter(line => line.trim());
  const nodes: TreeNode[] = [];
  const nodeStack: { node: TreeNode; level: number }[] = [];
  
  let idCounter = 0;
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;
    
    // 检测缩进级别
    let level = 0;
    const match = line.match(/^(\s*)(.+)$/);
    if (match) {
      const indentMatch = match[1];
      level = Math.floor(indentMatch.length / 2); // 假设每层缩进2个空格
    }
    
    // 移除markdown标记和序号
    let title = trimmedLine
      .replace(/^[#\s]*/, '')  // 移除 # 标记
      .replace(/^\d+\.\s*/, '') // 移除数字序号
      .replace(/^[-*]\s*/, '')  // 移除 - 或 * 标记
      .trim();
    
    if (!title) continue;
    
    const newNode: TreeNode = {
      id: `node-${++idCounter}`,
      title,
      children: [],
      expanded: true,
      level
    };
    
    // 找到正确的父节点
    while (nodeStack.length > 0 && nodeStack[nodeStack.length - 1].level >= level) {
      nodeStack.pop();
    }
    
    if (nodeStack.length === 0) {
      // 根节点
      nodes.push(newNode);
    } else {
      // 子节点
      const parent = nodeStack[nodeStack.length - 1].node;
      parent.children.push(newNode);
    }
    
    nodeStack.push({ node: newNode, level });
  }
  
  return nodes;
}

/**
 * 将TreeNode格式转换回大纲文本
 */
export function treeToOutlineText(nodes: TreeNode[], indent = 0): string {
  let result = '';
  
  for (let i = 0; i < nodes.length; i++) {
    const node = nodes[i];
    const indentStr = '  '.repeat(indent);
    result += `${indentStr}${i + 1}. ${node.title}\n`;
    
    if (node.children.length > 0) {
      result += treeToOutlineText(node.children, indent + 1);
    }
  }
  
  return result;
}

/**
 * 从大纲文本中提取结构化数据
 */
export function extractOutlineStructure(outlineText: string): {
  title: string;
  sections: Array<{
    title: string;
    subsections: string[];
  }>;
} {
  const lines = outlineText.split('\n').filter(line => line.trim());
  
  let title = 'PPT演示文稿';
  const sections: Array<{ title: string; subsections: string[] }> = [];
  let currentSection: { title: string; subsections: string[] } | null = null;
  
  for (const line of lines) {
    const trimmedLine = line.trim();
    if (!trimmedLine) continue;
    
    // 检测是否为标题
    if (trimmedLine.toLowerCase().includes('标题') || trimmedLine.toLowerCase().includes('主题')) {
      const titleMatch = trimmedLine.match(/[:：]\s*(.+)/);
      if (titleMatch) {
        title = titleMatch[1].trim();
      }
      continue;
    }
    
    // 检测缩进级别
    const indentLevel = (line.match(/^(\s*)/) || [''])[0].length;
    
    // 移除标记
    let content = trimmedLine
      .replace(/^[#\s]*/, '')
      .replace(/^\d+\.\s*/, '')
      .replace(/^[-*]\s*/, '')
      .trim();
    
    if (!content) continue;
    
    if (indentLevel === 0 || !currentSection) {
      // 一级标题 - 新章节
      if (currentSection) {
        sections.push(currentSection);
      }
      currentSection = {
        title: content,
        subsections: []
      };
    } else {
      // 二级或更深层级 - 子章节
      if (currentSection) {
        currentSection.subsections.push(content);
      }
    }
  }
  
  if (currentSection) {
    sections.push(currentSection);
  }
  
  return { title, sections };
}
