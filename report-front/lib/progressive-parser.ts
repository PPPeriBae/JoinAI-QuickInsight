/**
 * 渐进式JSON解析工具
 * 用于在流式接收大纲数据时，逐步解析并显示完整的章节
 */

export interface PartialOutline {
  title?: string;
  speaker?: string;
  date?: string;
  pages?: Array<{
    title: string;
    sections: Array<{
      section_title: string;
      desc: string;
    }>;
  }>;
}

export interface ProgressiveParseResult {
  partialOutline: PartialOutline | null;
  completedPages: number;
  isComplete: boolean;
  remainingBuffer: string;
}

/**
 * 尝试从缓冲区中提取完整的JSON对象或部分完整的章节
 */
export function parseProgressiveOutline(buffer: string): ProgressiveParseResult {
  let partialOutline: PartialOutline | null = null;
  let completedPages = 0;
  let isComplete = false;
  let remainingBuffer = buffer;

  try {
    // 首先尝试解析完整的JSON
    const fullOutline = JSON.parse(buffer);
    return {
      partialOutline: fullOutline,
      completedPages: fullOutline.pages?.length || 0,
      isComplete: true,
      remainingBuffer: ''
    };
  } catch (e) {
    // 完整解析失败，尝试部分解析
  }

  try {
    // 尝试提取基本信息（title, speaker, date）
    const titleMatch = buffer.match(/"title"\s*:\s*"([^"]*)"/) || buffer.match(/"title"\s*:\s*'([^']*)'/) ;
    const speakerMatch = buffer.match(/"speaker"\s*:\s*"([^"]*)"/) || buffer.match(/"speaker"\s*:\s*'([^']*)'/) ;
    const dateMatch = buffer.match(/"date"\s*:\s*"([^"]*)"/) || buffer.match(/"date"\s*:\s*'([^']*)'/) ;

    partialOutline = {
      title: titleMatch?.[1],
      speaker: speakerMatch?.[1],
      date: dateMatch?.[1],
      pages: []
    };

    // 尝试提取完整的页面对象
    const pagesMatch = buffer.match(/"pages"\s*:\s*\[([\s\S]*)\]/);
    if (pagesMatch) {
      const pagesContent = pagesMatch[1];
      const pages = extractCompletePages(pagesContent);
      partialOutline.pages = pages;
      completedPages = pages.length;
    }

    // 检查是否看起来是完整的JSON（以}结尾且括号匹配）
    const trimmed = buffer.trim();
    if (trimmed.endsWith('}') && isBalancedBraces(trimmed)) {
      isComplete = true;
      remainingBuffer = '';
    }

  } catch (e) {
    console.warn('部分解析也失败:', e);
  }

  return {
    partialOutline,
    completedPages,
    isComplete,
    remainingBuffer
  };
}

/**
 * 从页面内容字符串中提取完整的页面对象
 */
function extractCompletePages(pagesContent: string): Array<{title: string; sections: Array<{section_title: string; desc: string}>}> {
  const pages: Array<{title: string; sections: Array<{section_title: string; desc: string}>}> = [];
  
  // 使用正则表达式匹配完整的页面对象
  // 匹配 { "title": "...", "sections": [...] } 格式
  const pageRegex = /\{\s*"title"\s*:\s*"([^"]*)",\s*"sections"\s*:\s*\[([\s\S]*?)\]\s*\}/g;
  
  let match;
  while ((match = pageRegex.exec(pagesContent)) !== null) {
    const title = match[1];
    const sectionsContent = match[2];
    
    try {
      // 解析sections数组
      const sections = extractSections(sectionsContent);
      pages.push({ title, sections });
    } catch (e) {
      console.warn('解析页面sections失败:', e);
      break; // 如果某个页面解析失败，停止解析后续页面
    }
  }
  
  return pages;
}

/**
 * 从sections内容字符串中提取section对象
 */
function extractSections(sectionsContent: string): Array<{section_title: string; desc: string}> {
  const sections: Array<{section_title: string; desc: string}> = [];
  
  // 匹配 { "section_title": "...", "desc": "..." } 格式
  const sectionRegex = /\{\s*"section_title"\s*:\s*"([^"]*)",\s*"desc"\s*:\s*"([^"]*)"\s*\}/g;
  
  let match;
  while ((match = sectionRegex.exec(sectionsContent)) !== null) {
    sections.push({
      section_title: match[1],
      desc: match[2]
    });
  }
  
  return sections;
}

/**
 * 检查字符串中的大括号是否平衡
 */
function isBalancedBraces(str: string): boolean {
  let count = 0;
  for (const char of str) {
    if (char === '{') count++;
    else if (char === '}') count--;
    if (count < 0) return false;
  }
  return count === 0;
}

/**
 * 清理和标准化部分解析的大纲数据
 */
export function normalizePartialOutline(partial: PartialOutline): PartialOutline {
  return {
    title: partial.title || "PPT标题",
    speaker: partial.speaker || "演讲者",
    date: partial.date || new Date().toISOString().split('T')[0],
    pages: partial.pages || []
  };
}
