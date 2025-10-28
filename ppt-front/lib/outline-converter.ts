/**
 * 树形大纲与HTML内容的转换工具
 */
import { TreeNode } from '@/components/editor/tree-editor';

// 将HTML内容转换为树形大纲结构
export function htmlToOutline(html: string): TreeNode[] {
  if (!html || html.trim() === '') {
    return [
      {
        id: 'intro',
        title: '介绍',
        children: [],
        expanded: true,
        level: 1
      }
    ];
  }

  // 创建DOM解析器
  const parser = new DOMParser();
  const doc = parser.parseFromString(html, 'text/html');
  
  const outline: TreeNode[] = [];
  let nodeCounter = 1;

  // 查找所有标题元素
  const headings = doc.querySelectorAll('h1, h2, h3, h4, h5, h6');
  
  if (headings.length === 0) {
    // 如果没有标题，创建默认结构
    return [
      {
        id: 'slide-1',
        title: '幻灯片 1',
        children: [
          {
            id: 'content-1',
            title: '内容要点',
            children: [],
            expanded: false, // 默认不展开子级
            level: 2
          }
        ],
        expanded: false, // 默认不展开，只显示一级目录
        level: 1
      }
    ];
  }

  const stack: { node: TreeNode; level: number }[] = [];

  headings.forEach((heading) => {
    const level = parseInt(heading.tagName.charAt(1));
    const title = heading.textContent?.trim() || `标题 ${nodeCounter++}`;
    
    const newNode: TreeNode = {
      id: `node-${nodeCounter++}`,
      title,
      children: [],
      expanded: false, // 默认不展开，只显示一级目录
      level: Math.min(level, 3) // 限制最多3级
    };

    // 找到正确的父节点
    while (stack.length > 0 && stack[stack.length - 1].level >= newNode.level) {
      stack.pop();
    }

    if (stack.length === 0) {
      outline.push(newNode);
    } else {
      stack[stack.length - 1].node.children.push(newNode);
    }

    stack.push({ node: newNode, level: newNode.level });
  });

  return outline.length > 0 ? outline : [
    {
      id: 'default',
      title: '演示大纲',
      children: [],
      expanded: false, // 默认不展开
      level: 1
    }
  ];
}

// 将树形大纲转换为HTML内容
export function outlineToHtml(outline: TreeNode[]): string {
  if (!outline || outline.length === 0) {
    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>演示文稿</title>
    <style>
        body { font-family: 'Arial', sans-serif; margin: 40px; }
        .slide { margin-bottom: 60px; page-break-after: always; }
        h1 { color: #2563eb; border-bottom: 3px solid #2563eb; padding-bottom: 10px; }
        h2 { color: #059669; margin-top: 30px; }
        h3 { color: #dc2626; margin-top: 20px; }
        ul { margin: 15px 0; }
        li { margin: 8px 0; }
    </style>
</head>
<body>
    <div class="slide">
        <h1>演示文稿</h1>
        <p>这是您的演示文稿内容。</p>
    </div>
</body>
</html>`;
  }

  const renderNode = (node: TreeNode): string => {
    const headingTag = `h${node.level}`;
    let content = `<${headingTag}>${node.title}</${headingTag}>\n`;
    
    if (node.children.length > 0) {
      content += '<ul>\n';
      node.children.forEach(child => {
        content += `<li>\n${renderNode(child)}</li>\n`;
      });
      content += '</ul>\n';
    }
    
    return content;
  };

  const bodyContent = outline.map(node => {
    return `<div class="slide">\n${renderNode(node)}</div>`;
  }).join('\n\n');

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>演示文稿</title>
    <style>
        body { 
            font-family: 'Arial', sans-serif; 
            margin: 40px; 
            line-height: 1.6;
            color: #333;
        }
        .slide { 
            margin-bottom: 60px; 
            page-break-after: always;
            padding: 20px;
            border: 1px solid #e5e7eb;
            border-radius: 8px;
            background: #ffffff;
        }
        h1 { 
            color: #2563eb; 
            border-bottom: 3px solid #2563eb; 
            padding-bottom: 10px;
            margin-bottom: 20px;
        }
        h2 { 
            color: #059669; 
            margin-top: 30px;
            margin-bottom: 15px;
        }
        h3 { 
            color: #dc2626; 
            margin-top: 20px;
            margin-bottom: 10px;
        }
        ul { 
            margin: 15px 0;
            padding-left: 20px;
        }
        li { 
            margin: 8px 0;
            list-style-type: disc;
        }
        @media print {
            .slide { page-break-after: always; }
        }
    </style>
</head>
<body>
${bodyContent}
</body>
</html>`;
}

// 将树形大纲转换为纯文本格式（用于复制）
export function outlineToText(outline: TreeNode[]): string {
  const renderOutline = (nodes: TreeNode[], depth = 0): string => {
    return nodes.map(node => {
      const indent = '  '.repeat(depth);
      const bullet = depth === 0 ? '📌' : depth === 1 ? '  •' : '    ◦';
      let result = `${indent}${bullet} ${node.title}\n`;

      if (node.children.length > 0) {
        result += renderOutline(node.children, depth + 1);
      }

      return result;
    }).join('');
  };

  return renderOutline(outline).trim();  // ✅ 只返回大纲内容，去除首尾空白
}

// 从树形大纲生成AI提示词
export function outlineToPrompt(outline: TreeNode[]): string {
  const renderOutline = (nodes: TreeNode[], depth = 0): string => {
    return nodes.map(node => {
      const indent = '  '.repeat(depth);
      const bullet = depth === 0 ? '📌' : depth === 1 ? '  •' : '    ◦';
      let result = `${indent}${bullet} ${node.title}\n`;

      if (node.children.length > 0) {
        result += renderOutline(node.children, depth + 1);
      }

      return result;
    }).join('');
  };

  return `请基于以下大纲结构生成精美的演示文稿HTML：

${renderOutline(outline)}

要求：
1. 保持大纲的层次结构
2. 使用现代化的CSS样式
3. 适合演示和打印
4. 每个主要章节作为一个幻灯片`;
}
