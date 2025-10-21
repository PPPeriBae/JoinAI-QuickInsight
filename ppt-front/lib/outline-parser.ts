import { TreeNode } from "@/components/editor/tree-editor";

// 后端返回的JSON结构类型定义
interface Section {
  section_title: string;
  desc: string;
}

interface Page {
  title: string;
  sections: Section[];
}

interface OutlineJSON {
  title: string;
  speaker: string;
  date: string;
  pages: Page[];
}

/**
 * 将后端返回的特定JSON结构转换为通用的TreeNode[]结构
 * @param outlineInput - 后端返回的JSON字符串或对象
 * @returns 转换后的 TreeNode 数组
 */
export const parseOutlineToTree = (outlineInput: string | any): TreeNode[] => {
  let outlineJson: any;
  
  // 处理字符串输入，尝试解析JSON
  if (typeof outlineInput === 'string') {
    try {
      outlineJson = JSON.parse(outlineInput);
    } catch (error) {
      console.error("无法解析大纲JSON字符串:", error);
      return [];
    }
  } else {
    outlineJson = outlineInput;
  }

  // 增加一个类型守卫和基础验证，防止传入非预期的格式
  if (!outlineJson || typeof outlineJson !== 'object' || !Array.isArray(outlineJson.pages)) {
    console.warn("无效的大纲JSON格式，返回空数组", outlineJson);
    return [];
  }

  const data: OutlineJSON = outlineJson;
  
  const rootNodes: TreeNode[] = data.pages.map((page, pageIndex) => {
    // 每一页是一个顶级节点 (level 1)
    const pageNode: TreeNode = {
      id: `page-${pageIndex}`,
      title: page.title,
      level: 1,
      expanded: true, // 修改：默认展开页面级别节点
      children: page.sections.map((section, sectionIndex) => {
        // 每个 section 是页节点的子节点 (level 2)
        const sectionNode: TreeNode = {
          id: `page-${pageIndex}-section-${sectionIndex}`,
          title: section.section_title,
          level: 2,
          expanded: true, // 修改：默认展开section级别节点
          // 每个 desc 是 section 节点的子节点 (level 3)
          children: [
            {
              id: `page-${pageIndex}-section-${sectionIndex}-desc`,
              title: section.desc,
              level: 3,
              expanded: true, // 修改：默认展开description级别节点
              children: [], // 第三级没有子节点
            },
          ],
        };
        return sectionNode;
      }),
    };
    return pageNode;
  });

  return rootNodes;
};

/**
 * 将TreeNode[]结构转换回后端期望的JSON格式
 * @param nodes - TreeNode 数组（页面级别的节点）
 * @param originalOutline - 原始大纲对象，用于保留 title, speaker, date 等信息
 * @returns 后端期望的OutlineJSON格式
 */
export const treeToOutlineJSON = (nodes: TreeNode[], originalOutline?: OutlineJSON): OutlineJSON => {
  const pages: Page[] = nodes.map(pageNode => {
    const sections: Section[] = pageNode.children.map(sectionNode => {
      // 处理第3级子节点：将多个描述项合并为一个字符串，用 ", " 分隔
      let desc = '';
      
      if (sectionNode.children.length > 0) {
        // 过滤掉空白内容，然后用 ", " 连接
        const validDescriptions = sectionNode.children
          .map(child => child.title.trim())
          .filter(title => title.length > 0);
        
        desc = validDescriptions.join(', ');
      } else {
        // 如果没有子节点，使用section本身的标题
        desc = sectionNode.title;
      }

      return {
        section_title: sectionNode.title,
        desc: desc
      };
    });

    return {
      title: pageNode.title,
      sections: sections
    };
  });

  return {
    title: originalOutline?.title || "PPT演示文稿",
    speaker: originalOutline?.speaker || "演讲者",
    date: originalOutline?.date || new Date().toISOString().split('T')[0],
    pages: pages
  };
};

/**
 * 将TreeNode[]结构转换为Markdown文本格式（用于提示或显示）
 * @param nodes - TreeNode 数组
 * @param level - 当前递归层级
 * @returns Markdown格式的文本字符串
 */
export const treeToOutlineText = (nodes: TreeNode[], level = 0): string => {
  let text = '';
  const indent = '  '.repeat(level); // 使用两个空格作为缩进

  nodes.forEach(node => {
    // 根据层级添加不同的Markdown前缀，更具可读性
    let prefix = '- ';
    if (level === 0) prefix = '## '; // 顶级节点使用H2标题
    
    text += `${indent}${prefix}${node.title}\n`;

    if (node.children.length > 0) {
      text += treeToOutlineText(node.children, level + 1);
    }
  });
  return text;
};