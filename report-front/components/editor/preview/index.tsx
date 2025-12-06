"use client";
import { useUpdateEffect } from "react-use";
import { useMemo, useState, useRef, useEffect, useCallback } from "react";
import classNames from "classnames";
import { toast } from "sonner";
import { TbReload, TbEdit, TbEye, TbPointer, TbKeyboard, TbBold, TbItalic, TbUnderline, TbPalette, TbDownload, TbSun, TbMoon } from "react-icons/tb";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { htmlTagToText } from "@/lib/html-tag-to-text";
import { createPPTApiClient } from "@/lib/ppt-api";

const CSS_CONTENT = `
body {
    margin: 0;
    padding: 0;
    font-family: "微软雅黑", "Microsoft YaHei", sans-serif;
    background: white;
    counter-reset: page;
    overflow-x: hidden; /* 防止水平滚动 */
    width: 100%;
    max-width: 100%;
}

/* 每页全局样式 */
.slide {
    position: relative;
    width: 1280px;
    height: 720px;
    margin: 0 auto 40px auto;
    background-image: url("/agentV2/general-agent/ppt/slide_background.png");
    background-size: cover;
    background-position: center;
    padding: 40px;
    box-sizing: border-box;
    page-break-after: always;
    max-width: none;
    overflow: visible;
    flex-shrink: 0; /* 防止flexbox压缩 */
}

/* 首页和尾页特定样式 */
.cover-container {
    width: 100%;
    height: 55%;
    display: flex;
    flex-direction: column;
    align-items: center;
    justify-content: space-between;
    margin-top: 200px;
}

/* 首页主标题和尾页结语 */
.cover-title {
    font-size: 36pt;
    color:rgb(0, 112, 191);
    font-weight: bold;
    text-shadow: 1px 1px 3px rgba(0,0,0,0.1);
    text-align: center;
    width: 100%;
    margin-bottom: 80px;
}

/* 首页副标题，如公司、部门、汇报人等 */
.cover-subtitle {
    font-size: 18pt;
    color: rgb(58, 61, 58);
    text-align: center;
    width: 100%;
}

/* 首页日期 */
.cover-date {
    font-size: 16pt;
    color: rgb(58, 61, 58);
    text-align: center;
    width: 100%;
    margin-top: 80px;           
}

/* 内页标题 */
.title {
    font-size: 28pt;
    font-weight: bold;
    color: rgb(0, 112, 191);
    text-align: left;
}

/* 内页内容简介 */
.subtitle {
    display: block;
    width: calc(100% + 80px);
    margin-left: -40px;
    margin-top: 25px;
    margin-bottom: 10px;
    padding: 10px 40px;
    background-color: rgb(245, 249, 252);
    color: rgb(0, 112, 191);
    font-size: 16pt;
    font-weight: bold;
    text-align: left;
    box-sizing: border-box;
}

/* 编辑模式下的subtitle元素约束 */
.subtitle[contenteditable="true"] {
    width: 100% !important;
    margin-left: 0 !important;
    padding: 10px 20px !important;
}

/* 内页内容区域 */
.content {
    display: flex;
    flex-wrap: wrap;
    gap: 20px;
    justify-content: space-between;
}

/* 内页目录样式 */
.toc {
    flex: 1;
    display: flex;
    justify-content: center;
    align-items: center;
    height: 100%;
}

.toc-list {
    display: flex;
    flex-direction: column;
    justify-content: space-between;
    height: 65%;
    width: 100%;
    align-items: center;
}

.toc-list li {
    display: flex;
    flex-direction: row;
    align-items: center;
    justify-content: space-between;
    width: 50%;
}

.toc-list .num {
    color: white;
    font-size: 28px;
    font-weight: bold;
    text-align: center;
    background-color: rgb(128, 128, 128);
    width: 100px;
    padding: 10px 0;
    border-radius: 4px;
    margin-right: 20px; 
}

.toc-list .text {
    color: white;
    font-size: 28px;
    font-weight: bold;
    text-align: center;
    background-color: rgb(128, 128, 128);
    width: 500px;
    padding: 10px 0;
    border-radius: 4px;
}

.toc-list li.current .num,
.toc-list li.current .text {
    background-color: rgb(0, 112, 192);
}

/* 内页文本栏样式 */
.column {
    background-color: rgba(255, 255, 255, 0.9);
    border: 1px solid #ccc;
    padding: 20px;
    box-sizing: border-box;
    position: relative;
    margin-top: 30px;
}

/* 文本栏标题 */
.column-title {
    background-color: #0070c0;
    color: white;
    font-size: 14pt;
    font-weight: bold;
    padding: 5px 15px;
    position: absolute;
    top: -18px;
    left: 50%;
    transform: translateX(-50%);
    width: 70%;
    text-align: center;
    box-sizing: border-box;
    z-index: 10;
}

/* 横向双栏布局 */
.hstack-double {
    flex-wrap: nowrap;
}

.hstack-double .column {
    flex: 1 1 calc(48% - 10px);
    max-width: calc(48% - 10px);
    height: 440px;
}

.hstack-double .image-container {
    flex: auto;
    display: flex;
    align-items: center;
    justify-content: center;
    height: 440px;
    max-width: calc(48% - 10px);
    padding-top: 15px;
  }
  
.hstack-double .vstack {
    flex: auto;
    display: flex;
    flex-direction: column;
    gap: 20px;
    height: 440px;
    min-width: calc(48% - 10px); 
}

/* 横向三栏布局 */
.hstack-triple > .column,
.hstack-triple > .vstack {
    flex: 1 1 calc(31% - 7px);
    max-width: calc(31% - 7px);
    height: 440px;
}

/* 横向四栏布局 */
.hstack-quad > .column,
.hstack-quad > .vstack {
    flex: 1 1 calc(23% - 5px);
    max-width: calc(23% - 5px);
}

/* 纵向布局 */
.vstack > .column,
.vstack > .highlight-box {
    flex: 1;
    max-width: 100%;
    display: flex;
    flex-direction: column;
    height: 210px;
}

/* 表格样式 */
table {
    width: 100%;
    border-collapse: collapse;
    margin: 20px 0;
}
th {
    font-size: 14pt;
    background-color: #0070c0;
    color: white;
    padding: 12px;
    text-align: center;
}
td {
    font-size: 12pt;
    padding: 12px;
    border-bottom: 1px solid #ddd;
}
tr:nth-child(even) {
    background-color: rgb(245, 249, 252);
}

/* 文本栏内容小标题 */
.item-title {
    font-size: 12pt;
    font-weight: bold;
    margin-top: 10px;
}

/* 文本栏内容正文 */
.text-gray {
    color: rgb(58, 61, 58);
    font-size: 12pt;
    line-height: 1.5;
    margin-top: 10px;
}

/* 关键数据、结论等使用强调样式 */
.red {
    color: rgb(192, 0, 0);
    font-weight: bold;
}

.highlight-box {
    font-size: 12pt;
    color: rgb(58, 61, 58);
    background: rgb(245, 249, 252);
    padding: 10px;
    border-radius: 8px;
    border: 1px dashed #0070c0;
    margin: 10px 0 0 0;
    width: 100%;
    box-sizing: border-box;
}

.image {
    max-width: 100%; 
    max-height: 100%; 
    object-fit: contain;
    display: block; 
    margin: 10px auto; 
}

/* 页码 */
.page-number { 
    position: absolute;
    bottom: 20px;
    right: 30px;
    font-size: 10pt;
    color: rgb(140, 193, 33);
}

@media print {
    .slide {
        page-break-after: always;
    }
}

@page {
    size: 1280px 720px;
    margin: 0;
}
`;

// 获取基础URL用于iframe中的资源加载
const getBaseUrl = () => {
  // Report前端使用专属的basePath
  const basePath = process.env.NEXT_PUBLIC_REPORT_BASE_PATH || '/agentV2/general-agent/report';

  if (typeof window === 'undefined') {
    // 服务端：使用环境变量或默认值
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3012';
    // 从API URL中提取origin部分
    const origin = baseUrl.replace(/\/agentV2\/.*$/, '') || 'http://localhost:3012';
    return `${origin}${basePath}/`;
  }

  // 客户端：使用window.location
  return `${window.location.origin}${basePath}/`;
};

const obfuscateCSS = (css: string): { css: string, classMap: Record<string, string> } => {
  const classMap: Record<string, string> = {};
  let counter = 0;
  
  const generateObfuscatedName = () => {
    const chars = 'abcdefghijklmnopqrstuvwxyz';
    let result = '';
    let num = counter++;
    do {
      result = chars[num % 26] + result;
      num = Math.floor(num / 26);
    } while (num > 0);
    return result;
  };
  
  const classNames = new Set<string>();
  const classRegex = /\.([a-zA-Z][\w-]*)/g;
  let match;
  while ((match = classRegex.exec(css)) !== null) {
    classNames.add(match[1]);
  }
  
  classNames.forEach(className => {
    if (!classMap[className]) {
      classMap[className] = generateObfuscatedName();
    }
  });
  
  let obfuscatedCSS = css;
  Object.entries(classMap).forEach(([original, obfuscated]) => {
    const regex = new RegExp(`\\.${original}\\b`, 'g');
    obfuscatedCSS = obfuscatedCSS.replace(regex, `.${obfuscated}`);
  });
  
  obfuscatedCSS = obfuscatedCSS
    .replace(/\/\*[\s\S]*?\*\//g, '')
    .replace(/\s+/g, ' ')
    .replace(/\s*{\s*/g, '{')
    .replace(/;\s*/g, ';')
    .replace(/}\s*/g, '}')
    .trim();
    
  return { css: obfuscatedCSS, classMap };
};

const obfuscateHTML = (html: string, classMap: Record<string, string>): string => {
  let obfuscatedHTML = html;
  
  Object.entries(classMap).forEach(([original, obfuscated]) => {
    const classRegex = new RegExp(`(class\\s*=\\s*["'])([^"']*)\\b${original}\\b([^"']*)(["'])`, 'g');
    obfuscatedHTML = obfuscatedHTML.replace(classRegex, (match, prefix, beforeClass, afterClass, suffix) => {
      const updatedClasses = beforeClass.replace(new RegExp(`\\b${original}\\b`, 'g'), obfuscated) + 
                           afterClass.replace(new RegExp(`\\b${original}\\b`, 'g'), obfuscated);
      return prefix + updatedClasses + suffix;
    });
  });
  
  return obfuscatedHTML;
};

const processHtmlForIframe = (html: string, baseUrl: string): string => {
  // 如果是完整的HTML文档
  if (html.includes('<!DOCTYPE html>')) {
    // 检查是否已经有base标签
    if (html.includes('<base ')) {
      return html;
    }

    // 在head标签中注入base标签
    const baseTag = `<base href="${baseUrl}">`;
    if (html.includes('<head>')) {
      return html.replace('<head>', `<head>\n    ${baseTag}`);
    } else if (html.includes('<head ')) {
      return html.replace(/(<head[^>]*>)/, `$1\n    ${baseTag}`);
    }
  }

  // 如果不是完整HTML，包装成完整HTML并添加base标签
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <base href="${baseUrl}">
    <title>Preview</title>
</head>
<body>
    ${html}
</body>
</html>`;
};

// 这个简单的HTML字符串将在服务器端和客户端首次渲染时使用，以保证一致性。
const EMPTY_IFRAME_CONTENT = `<!DOCTYPE html><html><head></head><body></body></html>`;

// Report 模式 iframe 操作接口（用于流式渲染）
export interface ReportIframeHandle {
  initializeReportIframe: (baseUrl?: string) => void;
  updateIframeContent: (accumulatedContent: string) => void; // 使用累积的完整内容更新 iframe（避免不完整 HTML 片段解析问题）
  setIframeTitle: (title: string) => void;
  isIframeReady: () => boolean;
  writeFullHtmlToIframe: (html: string) => void; // 写入完整 HTML（用于加载历史报告或生成完成后）
}

export const Preview = ({
  html,
  isResizing,
  isAiWorking,
  ref,
  device,
  currentTab,
  iframeRef,
  isEditableModeEnabled,
  onClickElement,
  mode = "ui",
  onHtmlChange,
  sessionDir,
  pptStatus,
  onReportIframeReady,
}: {
  html: string;
  isResizing: boolean;
  isAiWorking: boolean;
  ref: React.RefObject<HTMLDivElement | null>;
  iframeRef?: React.RefObject<HTMLIFrameElement | null>;
  device: "desktop" | "mobile";
  currentTab: string;
  isEditableModeEnabled?: boolean;
  onClickElement?: (element: HTMLElement) => void;
  mode?: "ui" | "ppt" | "report";
  onHtmlChange?: (newHtml: string) => void;
  sessionDir?: string | undefined;
  pptStatus?: 'idle' | 'outlining' | 'generating' | 'done';
  onReportIframeReady?: (handle: ReportIframeHandle) => void;
}) => {
  const [isMounted, setIsMounted] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string>('');
  const [isDownloading, setIsDownloading] = useState(false);

  // 使用useState和useEffect确保baseUrl只在客户端设置，避免hydration mismatch
  const [baseUrl, setBaseUrl] = useState('');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // 只在客户端执行
    setIsClient(true);
    const url = getBaseUrl();
    setBaseUrl(url);
  }, [mode]);

  useEffect(() => {
    if (!isMounted) return;

    if (mode === "ui" && html && isClient && baseUrl) {
      const processedHtml = processHtmlForIframe(html, baseUrl);
      const blob = new Blob([processedHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setBlobUrl('');
    }
  }, [html, mode, isMounted, isClient, baseUrl]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // 🔍 调试: 监控sessionDir和pptStatus的变化
  // useEffect(() => {
  //   console.log('🔍 Preview组件状态更新:', {
  //     sessionDir,
  //     pptStatus,
  //     hasSessionDir: !!sessionDir,
  //     isStatusDone: pptStatus === 'done',
  //     downloadEnabled: !!(sessionDir && pptStatus === 'done'),
  //     timestamp: new Date().toLocaleTimeString()
  //   });
  // }, [sessionDir, pptStatus]);

  const [hoveredElement, setHoveredElement] = useState<HTMLElement | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedElement, setSelectedElement] = useState<Element | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [selectionRange, setSelectionRange] = useState<Range | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const lastScrollTop = useRef(0);

  // Report 主题状态：'dark' | 'light'（默认浅色主题）
  const [reportTheme, setReportTheme] = useState<'dark' | 'light'>('light');
  const isManualRefresh = useRef(false);
  const prevHtml = useRef(html);

  // Report 模式：iframe 是否已初始化为流式模式（使用 useRef 避免闭包问题，同步更新）
  const isReportIframeInitializedRef = useRef(false);

  // Report 模式：初始化 iframe 为流式渲染模式
  const initializeReportIframe = useCallback((customBaseUrl?: string) => {
    if (!iframeRef?.current) {
      console.warn('[Report-Iframe] iframeRef 不存在');
      return;
    }

    const iframe = iframeRef.current;
    const doc = iframe.contentDocument;

    if (!doc) {
      console.warn('[Report-Iframe] contentDocument 不可用');
      return;
    }

    const finalBaseUrl = customBaseUrl || baseUrl;
    console.log('[Report-Iframe] 初始化流式渲染 iframe, baseUrl:', finalBaseUrl);

    // 使用 document.write 写入骨架 HTML
    doc.open();
    doc.write(`<!DOCTYPE html>
<html lang="zh-CN" class="light">
<head>
  <meta charset="UTF-8">
  <title id="doc-title">报告生成中...</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <base href="${finalBaseUrl}">
  <link rel="stylesheet" href="libs/css/report-components.css">
  <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"><\/script>
</head>
<body>
  <div id="report-content-container"></div>
</body>
</html>`);
    doc.close();

    isReportIframeInitializedRef.current = true;
    console.log('[Report-Iframe] 骨架 HTML 已写入, isReportIframeInitializedRef 设置为 true');
  }, [baseUrl, iframeRef]);

  // Report 模式：更新 iframe 内容（使用累积的完整内容，避免不完整 HTML 片段解析问题）
  const updateIframeContent = useCallback((accumulatedContent: string) => {
    if (!iframeRef?.current?.contentDocument) {
      console.warn('[Report-Iframe] 无法更新内容：iframe 不可用');
      return;
    }

    const doc = iframeRef.current.contentDocument;
    const container = doc.getElementById('report-content-container');

    console.log('[Report-Iframe] updateIframeContent 调用, container 存在:', !!container, ', 累积内容长度:', accumulatedContent.length);

    if (container) {
      // 使用 innerHTML 设置累积的完整内容（而不是 insertAdjacentHTML 追加片段）
      // 这样可以避免不完整 HTML 片段（如 "<div "）被错误解析的问题
      container.innerHTML = accumulatedContent;
      console.log('[Report-Iframe] 内容已更新, container.innerHTML 长度:', container.innerHTML.length);

      // 触发 lucide 图标渲染
      const win = iframeRef.current.contentWindow as any;
      if (win?.lucide?.createIcons) {
        win.lucide.createIcons();
      }
      // 滚动到底部
      win?.scrollTo(0, doc.body.scrollHeight);
    } else {
      // 如果找不到 container，尝试直接设置 body
      console.warn('[Report-Iframe] 未找到 report-content-container, 尝试设置到 body');
      if (doc.body) {
        doc.body.innerHTML = accumulatedContent;
        console.log('[Report-Iframe] 内容已设置到 body');
      }
    }
  }, [iframeRef]);

  // Report 模式：设置标题
  const setIframeTitle = useCallback((title: string) => {
    if (!iframeRef?.current?.contentDocument) return;

    const doc = iframeRef.current.contentDocument;
    const titleEl = doc.getElementById('doc-title');
    if (titleEl) {
      titleEl.textContent = title;
    }
    doc.title = title;
  }, [iframeRef]);

  // Report 模式：检查 iframe 是否已初始化（直接读取 ref，避免闭包问题）
  const isIframeReady = useCallback(() => {
    return isReportIframeInitializedRef.current && !!iframeRef?.current?.contentDocument;
  }, [iframeRef]);

  // Report 模式：写入完整 HTML 到 iframe（用于加载历史报告或生成完成后）
  const writeFullHtmlToIframe = useCallback((fullHtml: string) => {
    if (!iframeRef?.current) {
      console.warn('[Report-Iframe] writeFullHtmlToIframe: iframeRef 不存在');
      return;
    }

    const iframe = iframeRef.current;
    const doc = iframe.contentDocument;

    if (!doc) {
      console.warn('[Report-Iframe] writeFullHtmlToIframe: contentDocument 不可用');
      return;
    }

    console.log('[Report-Iframe] 写入完整 HTML, 长度:', fullHtml.length);

    // 使用 document.write 写入完整 HTML
    doc.open();
    doc.write(fullHtml);
    doc.close();

    // 触发 lucide 图标渲染
    const win = iframe.contentWindow as any;
    if (win?.lucide?.createIcons) {
      setTimeout(() => {
        win.lucide.createIcons();
      }, 100);
    }

    isReportIframeInitializedRef.current = true;
    console.log('[Report-Iframe] 完整 HTML 已写入');
  }, [iframeRef]);

  // 当 mode 为 report 且组件挂载时，通知父组件 iframe 操作接口已就绪
  useEffect(() => {
    if (mode === 'report' && isMounted && onReportIframeReady) {
      onReportIframeReady({
        initializeReportIframe,
        updateIframeContent,
        setIframeTitle,
        isIframeReady,
        writeFullHtmlToIframe,
      });
    }
  }, [mode, isMounted, onReportIframeReady, initializeReportIframe, updateIframeContent, setIframeTitle, isIframeReady, writeFullHtmlToIframe]);

  // 下载PPT
  const downloadPPT = async () => {
    if (!sessionDir || pptStatus !== 'done') {
      toast.error('PPT尚未生成完成或会话已丢失');
      return;
    }
    if (isDownloading) return;

    setIsDownloading(true);
    toast.info('正在准备下载，请稍候...');

    try {
      const apiClient = createPPTApiClient();
      const blob = await apiClient.downloadPPT(sessionDir);
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `presentation-${sessionDir}.pptx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success('PPT下载成功！');
    } catch (error: any) {
      console.error('下载PPT失败:', error);
      toast.error(`下载PPT失败: ${error.message}`);
    } finally {
      setIsDownloading(false);
    }
  };

  const scrollToBottom = () => {
    if (!iframeRef?.current) return;
    const iframe = iframeRef.current;
    const iframeWindow = iframe.contentWindow;
    const iframeDoc = iframe.contentDocument || iframeWindow?.document;
    if (!iframeDoc) return;

    const performScroll = () => {
      const docEl = iframeDoc.documentElement as HTMLElement | null;
      const bodyEl = iframeDoc.body as HTMLElement | null;
      const targetHeight = Math.max(
        docEl?.scrollHeight || 0,
        bodyEl?.scrollHeight || 0
      );
      
      // 直接设置scrollTop，确保瞬时滚动
      if (docEl) docEl.scrollTop = targetHeight;
      if (bodyEl) (bodyEl as any).scrollTop = targetHeight;
      
      // 同时使用scrollTo作为备选方案，但不使用动画
      try { 
        iframeWindow?.scrollTo({ top: targetHeight, behavior: "auto" }); 
      } catch {}
    };

    // 立即执行一次，然后等待下一帧再执行一次确保生效
    performScroll();
    requestAnimationFrame(performScroll);
  };

  const handleRefreshIframe = () => {
    isManualRefresh.current = true;
    if (!iframeRef?.current) return;

    const iframe = iframeRef.current;
    try {
      lastScrollTop.current = iframe.contentWindow?.scrollY || 0;
    } catch (e) {
      lastScrollTop.current = 0;
    }

    const restoreScroll = () => {
        setTimeout(() => {
            if (iframeRef.current?.contentWindow) {
                try {
                    iframeRef.current.contentWindow.scrollTo(0, lastScrollTop.current);
                } catch(e) {/* ignore */}
            }
            isManualRefresh.current = false;
        }, 100);
    };

    if (mode === "ui") {
      if (html && baseUrl) {
        const processedHtml = processHtmlForIframe(html, baseUrl);
        const blob = new Blob([processedHtml], { type: 'text/html' });
        const newUrl = URL.createObjectURL(blob);
        if (blobUrl) URL.revokeObjectURL(blobUrl);
        setBlobUrl(newUrl);
      }
    } else {
      iframe.srcdoc = EMPTY_IFRAME_CONTENT;
      setTimeout(() => {
        iframe.srcdoc = finalSrcDoc || EMPTY_IFRAME_CONTENT;
      }, 10);
    }
  };

  // Report 主题切换函数
  const toggleReportTheme = () => {
    if (!iframeRef?.current) return;

    const iframe = iframeRef.current;
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;
    if (!iframeDoc) return;

    const htmlElement = iframeDoc.documentElement;
    const newTheme = reportTheme === 'dark' ? 'light' : 'dark';

    if (newTheme === 'light') {
      htmlElement.classList.add('light');
    } else {
      htmlElement.classList.remove('light');
    }

    setReportTheme(newTheme);
    toast.success(`已切换到${newTheme === 'dark' ? '深色' : '浅色'}主题`);
  };

  // 从原始HTML中提取title
  const extractTitleFromHtml = (htmlString: string): string => {
    const titleMatch = htmlString.match(/<title[^>]*>(.*?)<\/title>/i);
    return titleMatch ? titleMatch[1] : 'Preview';
  };

  // 彻底清理所有编辑相关的属性，只保留允许的HTML标签修改
  const cleanEditableAttributes = (element: Element): void => {
    const htmlElement = element as HTMLElement;
    
    // 特殊处理slide元素 - 完全清除其style属性（这些是iframe缩放样式）
    if (htmlElement.classList.contains('slide')) {
      htmlElement.removeAttribute('style');
    }
    
    // 移除所有编辑相关的属性
    htmlElement.removeAttribute('contenteditable');
    htmlElement.removeAttribute('data-editable');
    
    // 移除所有编辑相关的类名
    htmlElement.classList.remove('editable-element', 'editable-selected');
    
    // 移除所有编辑模式添加的style属性
    const currentStyle = htmlElement.getAttribute('style') || '';
    if (currentStyle) {
      // 移除编辑模式添加的所有样式，包括 min-height, padding, border-radius, transition, cursor, outline, background-color, border
      const editableStyles = ['min-height', 'padding', 'border-radius', 'transition', 'cursor', 'outline', 'background-color', 'border'];
      let cleanedStyle = currentStyle;
      
      editableStyles.forEach(style => {
        // 移除整个样式声明
        const regex = new RegExp(`\\s*${style}\\s*:[^;]*;?`, 'gi');
        cleanedStyle = cleanedStyle.replace(regex, '');
      });
      
      // 清理多余的分号和空格
      cleanedStyle = cleanedStyle.replace(/;\s*;/g, ';').replace(/^\s*;\s*/, '').replace(/\s*;\s*$/, '').trim();
      
      if (cleanedStyle) {
        htmlElement.setAttribute('style', cleanedStyle);
      } else {
        htmlElement.removeAttribute('style');
      }
    }
    
    // 递归处理子元素
    Array.from(element.children).forEach(child => {
      cleanEditableAttributes(child);
    });
  };

  const toggleEditMode = async () => {
    const newEditMode = !isEditMode;
    setIsEditMode(newEditMode);
    if (!newEditMode) {
      // 保存时调用 modify_html 接口
      if (sessionDir && iframeRef?.current?.contentDocument) {
        try {
          // 获取PPT容器内容
          const pptContainer = iframeRef.current.contentDocument.querySelector('.ppt-container');
          
          if (pptContainer) {
            // 创建副本并清理编辑相关属性
            const containerClone = pptContainer.cloneNode(true) as Element;
            cleanEditableAttributes(containerClone);
            
            // 精确提取slide元素，避免包含其他内容
            const slides = containerClone.querySelectorAll('.slide');
            const cleanedContent = Array.from(slides).map(slide => slide.outerHTML).join('');
            
            // 从原始HTML中提取title
            const extractedTitle = extractTitleFromHtml(html);
            
            // 重建原始HTML结构
            const originalHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${extractedTitle}</title>
  <link rel="stylesheet" type="text/css" href="style.css">
</head>
<body>
  ${cleanedContent}
</body>
</html>`;
            
            const apiClient = createPPTApiClient();
            await apiClient.modifyHTML(sessionDir, originalHtml);
            toast.success('PPT内容已保存');
          }
        } catch (error: any) {
          console.error('保存PPT内容失败:', error);
          toast.error(`保存失败: ${error.message}`);
        }
      }
      
      // 保持原有的回调逻辑 - 也需要重建原始结构
      if (onHtmlChange && iframeRef?.current?.contentDocument) {
        const pptContainer = iframeRef.current.contentDocument.querySelector('.ppt-container');
        
        if (pptContainer) {
          const containerClone = pptContainer.cloneNode(true) as Element;
          cleanEditableAttributes(containerClone);
          
          // 精确提取slide元素，避免包含其他内容
          const slides = containerClone.querySelectorAll('.slide');
          const cleanedContent = Array.from(slides).map(slide => slide.outerHTML).join('');
          
          // 从原始HTML中提取title
          const extractedTitle = extractTitleFromHtml(html);
          
          // 重建原始HTML结构
          const originalHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${extractedTitle}</title>
  <link rel="stylesheet" type="text/css" href="style.css">
</head>
<body>
  ${cleanedContent}
</body>
</html>`;
          
          onHtmlChange(originalHtml);
        }
      }
      setSelectedElement(null);
    }
  };

  const setupEditMode = () => {
    if (!iframeRef?.current) return;
    
    const iframe = iframeRef.current;
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;

    if (!iframeDoc) return;

    // 清除之前的编辑状态
    const existingEditableElements = iframeDoc.querySelectorAll('[data-editable]');
    existingEditableElements.forEach((element: Element) => {
        const el = element as HTMLElement;
        el.removeAttribute('contenteditable');
        el.removeAttribute('data-editable');
      el.classList.remove('editable-element', 'editable-selected');
        el.style.outline = '';
      el.style.minHeight = '';
      el.style.padding = '';
      el.style.borderRadius = '';
      el.style.transition = '';
      el.style.cursor = '';
      el.style.backgroundColor = '';
      el.style.border = '';
    });

    if (!isEditMode || mode !== "ppt") return;

    // 为可编辑元素添加样式和功能
    const editableSelectors = 'h1, h2, h3, h4, h5, h6, p, span, div, li, td, th, a, button, label';
    const textElements = iframeDoc.querySelectorAll(editableSelectors);
    
    textElements.forEach((element: Element) => {
      const el = element as HTMLElement;
      if (el.textContent && el.textContent.trim() && !el.closest('script, style, noscript')) {
        el.setAttribute('contenteditable', 'true');
        el.setAttribute('data-editable', 'true');
        el.classList.add('editable-element');
        el.style.outline = 'none';
        el.style.minHeight = '1em';
        el.style.padding = '2px 4px';
        el.style.borderRadius = '3px';
        el.style.transition = 'all 0.2s ease';
        el.style.cursor = 'text';

        // 悬停效果
        el.addEventListener('mouseenter', () => {
            if (isEditMode && mode === "ppt") {
            el.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
            el.style.border = '1px dashed rgba(59, 130, 246, 0.5)';
          }
        });
        
        el.addEventListener('mouseleave', () => {
          if (isEditMode && mode === "ppt" && el !== selectedElement) {
            el.style.backgroundColor = '';
            el.style.border = '';
          }
        });
        
        // 点击选择
        el.addEventListener('click', (e: Event) => {
          if (isEditMode && mode === "ppt") {
            e.preventDefault();
            e.stopPropagation();
            
            // 清除之前的选择
            if (selectedElement) {
              selectedElement.classList.remove('editable-selected');
              (selectedElement as HTMLElement).style.backgroundColor = '';
              (selectedElement as HTMLElement).style.border = '';
            }
            
            // 设置新的选择
                setSelectedElement(el);
            el.classList.add('editable-selected');
            el.style.backgroundColor = 'rgba(59, 130, 246, 0.2)';
                el.style.border = '2px solid rgba(59, 130, 246, 0.8)';
            
            // 传递选中元素到AskAI组件（与主项目保持一致）
            if (onClickElement) {
              onClickElement(el);
            }
            
            setTimeout(() => {
              el.focus();
            }, 10);
            }
        });

        // 失去焦点时清除选择
        el.addEventListener('blur', () => {
            setTimeout(() => {
                if (!el.contains(iframeDoc.activeElement)) {
              el.classList.remove('editable-selected');
              el.style.backgroundColor = '';
                    el.style.border = '';
              setSelectedElement(null);
                }
            }, 100);
        });
        
        // 键盘快捷键
        el.addEventListener('keydown', (e: KeyboardEvent) => {
          if (isEditMode && mode === "ppt") {
            // Ctrl+B 加粗
            if (e.ctrlKey && e.key === 'b') {
              e.preventDefault();
              execCommand('bold');
            }
            // Ctrl+I 斜体
            else if (e.ctrlKey && e.key === 'i') {
              e.preventDefault();
              execCommand('italic');
            }
            // Ctrl+U 下划线
            else if (e.ctrlKey && e.key === 'u') {
              e.preventDefault();
              execCommand('underline');
            }
            // Ctrl+Z 撤销
            else if (e.ctrlKey && e.key === 'z') {
              e.preventDefault();
              execCommand('undo');
            }
          }
        });
      }
    });

    // 添加全局点击监听
    iframeDoc.addEventListener('click', (e: Event) => {
      if (isEditMode && mode === "ppt" && !(e.target as Element).closest('[data-editable]')) {
        if (selectedElement) {
          selectedElement.classList.remove('editable-selected');
          (selectedElement as HTMLElement).style.backgroundColor = '';
          (selectedElement as HTMLElement).style.border = '';
          setSelectedElement(null);
        }
      }
    });

    // 选择变化监听
    iframeDoc.addEventListener('selectionchange', () => {
        const sel = iframeDoc.getSelection();
        if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
            setSelectionRange(sel.getRangeAt(0).cloneRange());
        } else {
            setSelectionRange(null);
        }
    });
  };

  // 辅助函数：检测当前选区的计算样式
  const getSelectionComputedStyle = (iframeWin: Window): CSSStyleDeclaration | null => {
    const sel = iframeWin.getSelection();
    if (!sel || sel.rangeCount === 0) return null;
    
    const range = sel.getRangeAt(0);
    let element = range.commonAncestorContainer;
    
    // 如果是文本节点，获取父元素
    if (element.nodeType === Node.TEXT_NODE) {
      element = element.parentElement!;
    }
    
    return iframeWin.getComputedStyle(element as Element);
  };

  // 辅助函数：检测选区是否在指定标签内
  const isSelectionInTag = (iframeWin: Window, tagName: string): boolean => {
    const sel = iframeWin.getSelection();
    if (!sel || sel.rangeCount === 0) return false;
    
    const range = sel.getRangeAt(0);
    let element = range.commonAncestorContainer;
    
    // 如果是文本节点，从父元素开始查找
    if (element.nodeType === Node.TEXT_NODE) {
      element = element.parentElement!;
    }
    
    // 向上查找指定标签
    while (element && element !== iframeWin.document.body) {
      if ((element as Element).tagName?.toLowerCase() === tagName.toLowerCase()) {
        return true;
      }
      element = element.parentElement!;
    }
    
    return false;
  };

  // 辅助函数：移除选区周围的指定标签
  const removeTagFromSelection = (iframeWin: Window, tagName: string): void => {
    const sel = iframeWin.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    
    const range = sel.getRangeAt(0);
    let element = range.commonAncestorContainer;
    
    // 如果是文本节点，从父元素开始查找
    if (element.nodeType === Node.TEXT_NODE) {
      element = element.parentElement!;
    }
    
    // 向上查找指定标签
    while (element && element !== iframeWin.document.body) {
      if ((element as Element).tagName?.toLowerCase() === tagName.toLowerCase()) {
        // 找到目标标签，将其内容提取出来替换标签
        const parent = element.parentNode!;
        while (element.firstChild) {
          parent.insertBefore(element.firstChild, element);
        }
        parent.removeChild(element);
        break;
      }
      element = element.parentElement!;
    }
  };

  // 辅助函数：用指定标签包装选区
  const wrapSelectionWithTag = (iframeWin: Window, tagName: string, attributes?: Record<string, string>): void => {
    const sel = iframeWin.getSelection();
    if (!sel || sel.rangeCount === 0) return;
    
    const range = sel.getRangeAt(0);
    if (range.collapsed) return;
    
    const selectedContent = range.extractContents();
    const wrapper = iframeWin.document.createElement(tagName);
    
    // 添加属性
    if (attributes) {
      Object.entries(attributes).forEach(([key, value]) => {
        wrapper.setAttribute(key, value);
      });
    }
    
    wrapper.appendChild(selectedContent);
    range.insertNode(wrapper);
    
    // 重新选中包装后的内容
    range.selectNodeContents(wrapper);
    sel.removeAllRanges();
    sel.addRange(range);
  };

  // 富文本操作 (PPT模式) - 只允许特定的HTML标签
  const execCommand = (command: string, value?: string) => {
    if (!iframeRef?.current || mode !== "ppt") return;
    const iframe = iframeRef.current;
    const iframeWin = iframe.contentWindow;
    if (!iframeWin) return;
    iframeWin.focus();

    const sel = iframeWin.getSelection();
    if (selectionRange && sel) {
        sel.removeAllRanges();
        sel.addRange(selectionRange);
    }

    // 限制只能使用特定的命令，生成允许的HTML标签
    switch (command) {
      case 'bold':
        // 自定义加粗/解除粗体逻辑
        const computedStyle = getSelectionComputedStyle(iframeWin);
        const isBold = computedStyle && (
          computedStyle.fontWeight === 'bold' || 
          parseInt(computedStyle.fontWeight) >= 700
        );
        
        if (isBold) {
          // 当前是粗体，需要解除粗体
          if (isSelectionInTag(iframeWin, 'b')) {
            // 存在 <b> 标签，移除它
            removeTagFromSelection(iframeWin, 'b');
          } else {
            // CSS粗体，添加 font-weight: normal
            wrapSelectionWithTag(iframeWin, 'font', { style: 'font-weight: normal;' });
          }
        } else {
          // 当前不是粗体，添加 <b> 标签
          wrapSelectionWithTag(iframeWin, 'b');
        }
        break;
      case 'italic':
        // 使用 <i> 标签
        iframeWin.document.execCommand('italic', false);
        break;
      case 'underline':
        // 使用 <u> 标签
        iframeWin.document.execCommand('underline', false);
        break;
      case 'foreColor':
        // 使用 <font color="xxx"> 标签
        if (value) {
          iframeWin.document.execCommand('foreColor', false, value);
        }
        break;
      case 'undo':
        // 允许撤销操作
        iframeWin.document.execCommand('undo', false);
        break;
      default:
        // 其他命令不执行
        console.warn(`不允许的编辑命令: ${command}`);
        return;
    }
    
    if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
      setSelectionRange(sel.getRangeAt(0).cloneRange());
    } else {
      setSelectionRange(null);
    }
  };
  
  // add event listener to the iframe to track hovered elements (UI模式)
  const handleMouseOver = (event: MouseEvent) => {
    if (iframeRef?.current) {
      const iframeDocument = iframeRef.current.contentDocument;
      if (iframeDocument) {
      const targetElement = event.target as HTMLElement;
        if (
          hoveredElement !== targetElement &&
          targetElement !== iframeDocument.body
        ) {
        setHoveredElement(targetElement);
          targetElement.classList.add("hovered-element");
        } else {
          return setHoveredElement(null);
        }
      }
      }
  };
  
  const handleMouseOut = () => {
    setHoveredElement(null);
  };
  
  const handleClick = (event: MouseEvent) => {
    if (iframeRef?.current) {
      const iframeDocument = iframeRef.current.contentDocument;
      if (iframeDocument) {
      const targetElement = event.target as HTMLElement;
        if (targetElement !== iframeDocument.body) {
          onClickElement?.(targetElement);
        }
      }
    }
  };
  
  // UI模式的事件监听
  useUpdateEffect(() => {
    const cleanupListeners = () => {
      if (iframeRef?.current?.contentDocument) {
        const iframeDocument = iframeRef.current.contentDocument;
        iframeDocument.removeEventListener("mouseover", handleMouseOver);
        iframeDocument.removeEventListener("mouseout", handleMouseOut);
        iframeDocument.removeEventListener("click", handleClick);
      }
    };

    if (iframeRef?.current && mode === "ui") {
      const iframeDocument = iframeRef.current.contentDocument;
      if (iframeDocument) {
        cleanupListeners();

        if (isEditableModeEnabled) {
          iframeDocument.addEventListener("mouseover", handleMouseOver);
          iframeDocument.addEventListener("mouseout", handleMouseOut);
          iframeDocument.addEventListener("click", handleClick);
    }
      }
    }

    return cleanupListeners;
  }, [iframeRef, isEditableModeEnabled, mode]);

  useEffect(() => {
    if (iframeRef?.current && mode === "ppt") {
      return setupEditMode();
    }
  }, [isEditMode, mode, iframeRef]);

  // 点击外部关闭颜色选择器
  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      const target = event.target as HTMLElement;
      if (showColorPicker && !target.closest('[data-color-picker]')) {
        setShowColorPicker(false);
      }
    };

    if (showColorPicker) {
      document.addEventListener('mousedown', handleClickOutside);
      return () => document.removeEventListener('mousedown', handleClickOutside);
    }
  }, [showColorPicker]);

  // ✅ 移除 useEffect 滚动逻辑，只保留 handleIframeLoad 中的单一滚动入口
  // Report 模式的滚动逻辑统一在 handleIframeLoad 中处理

  const selectedElementForUI = useMemo(() => {
    if (mode !== "ui" || !isEditableModeEnabled || !hoveredElement) return null;
    return hoveredElement;
  }, [hoveredElement, isEditableModeEnabled, mode]);

  // iframe加载处理
  const handleIframeLoad = () => {
    if (iframeRef?.current?.contentWindow?.document?.body) {
      const iframeWindow = iframeRef.current.contentWindow as Window;
      const iframeDocument = iframeWindow.document;
      
      if (mode === "ppt") {
        setupEditMode();
        // 如果AI正在生成PPT，则自动滚动到最新内容
        if (isAiWorking) {
          scrollToBottom();
        } else {
          // 非AI生成时，直接滚动到底部，无动画
          const docEl = iframeDocument.documentElement;
          const bodyEl = iframeDocument.body;
          const targetHeight = Math.max(docEl?.scrollHeight || 0, bodyEl?.scrollHeight || 0);
          if (docEl) docEl.scrollTop = targetHeight;
          if (bodyEl) (bodyEl as any).scrollTop = targetHeight;
        }
      } else if (mode === "report") {
        // 🆕 Report 模式滚动逻辑（单一入口）
        const isHtmlChanged = prevHtml.current !== html;

        console.log('🔍 Report模式 handleIframeLoad:', {
          isAiWorking,
          isManualRefresh: isManualRefresh.current,
          isHtmlChanged,
          lastScrollTop: lastScrollTop.current
        });

        if (isAiWorking) {
          // 场景1：AI 生成 - 滚动到底部
          console.log('📜 Report-AI生成 - 滚动到底部');
          scrollToBottom();
        } else if (isManualRefresh.current) {
          // 场景2：手动刷新 - 恢复位置
          console.log('📜 Report-手动刷新 - 恢复到位置:', lastScrollTop.current);
          setTimeout(() => {
            try {
              iframeWindow.scrollTo(0, lastScrollTop.current);
            } catch (e) { /* ignore */ }
            isManualRefresh.current = false;
          }, 100);
        } else if (isHtmlChanged && lastScrollTop.current > 0) {
          // 场景3：编辑导致的内容变化 - 恢复位置
          console.log('📜 Report-编辑保存 - 恢复到位置:', lastScrollTop.current);
          setTimeout(() => {
            try {
              iframeWindow.scrollTo(0, lastScrollTop.current);
            } catch (e) { /* ignore */ }
          }, 100);
        } else {
          // 场景4：初始化 - 保持顶部
          console.log('📜 Report-初始化 - 保持顶部');
          // 不做任何操作，iframe 默认就在顶部
        }

        // 更新 prevHtml
        prevHtml.current = html;

        // 🆕 添加滚动事件监听，实时记录滚动位置（供编辑后恢复使用）
        const handleScroll = () => {
          if (iframeRef?.current?.contentWindow && !isAiWorking) {
            lastScrollTop.current = iframeRef.current.contentWindow.scrollY || 0;
          }
        };

        // 移除旧的滚动监听（如果有）
        const prevScrollHandler = (iframeWindow as any).__scrollHandler as (() => void) | undefined;
        if (prevScrollHandler) {
          iframeWindow.removeEventListener('scroll', prevScrollHandler);
        }

        // 添加新的滚动监听
        iframeWindow.addEventListener('scroll', handleScroll);
        (iframeWindow as any).__scrollHandler = handleScroll;

        // 初始记录一次当前位置
        setTimeout(() => {
          if (iframeRef?.current?.contentWindow && !isAiWorking) {
            lastScrollTop.current = iframeRef.current.contentWindow.scrollY || 0;
          }
        }, 200);
      } else {
        // UI 模式：与原逻辑保持一致
        if (isAiWorking) {
          scrollToBottom();
        } else {
          // 到顶部
          requestAnimationFrame(() => {
            const docEl = iframeDocument.documentElement;
            docEl.scrollTop = 0;
          });
        }
      }

      // 拦截所有 <a> 跳转，仅替换 iframe 内右侧 preview 的页面内容为“返回”按钮页
      try {
        // 若之前已绑定，先移除旧监听，避免重复绑定
        const prevHandler = (iframeWindow as any).__linkClickInterceptor as ((e: MouseEvent) => void) | undefined;
        if (prevHandler) {
          iframeDocument.removeEventListener("click", prevHandler, true);
        }

        const handleLinkClick = (e: MouseEvent) => {
          const target = e.target as Element | null;
          if (!target) return;
          const anchor = (target as HTMLElement).closest("a[href]") as HTMLAnchorElement | null;
          if (!anchor) return;

          // 拦截所有 a 标签的默认跳转
          e.preventDefault();
          e.stopPropagation();

          // 备份当前页面 body 内容与滚动位置
          const previousBodyHTML = iframeDocument.body.innerHTML;
          (iframeWindow as any).__previewBackupBodyHTML = previousBodyHTML;
          const scrollY = Math.max(
            iframeWindow.scrollY || 0,
            iframeDocument.documentElement.scrollTop || 0,
            (iframeDocument.body && (iframeDocument.body as any).scrollTop) || 0
          );
          (iframeWindow as any).__previewBackupScrollTop = scrollY;

          // 将页面替换为仅含“返回”按钮的简易界面（不创建全局遮罩，不影响外部 UI）
          iframeDocument.body.innerHTML = "";

          const container = iframeDocument.createElement("div");
          container.style.minHeight = "100vh";
          container.style.display = "flex";
          container.style.alignItems = "center";
          container.style.justifyContent = "center";
          container.style.background = "#f9fafb";
          container.style.padding = "24px";

          // 居中卡片
          const card = iframeDocument.createElement("div");
          card.style.width = "50%";
          card.style.maxWidth = "720px";
          card.style.minWidth = "320px";
          card.style.background = "#ffffff";
          card.style.border = "1px solid #e5e7eb";
          card.style.borderRadius = "12px";
          card.style.boxShadow = "0 8px 24px rgba(0,0,0,0.08)";
          card.style.padding = "24px";
          card.style.display = "flex";
          card.style.flexDirection = "column";
          card.style.gap = "16px";

          // 提示文案
          const message = iframeDocument.createElement("div");
          message.textContent = "主页面已生成完毕。目前系统暂不支持嵌套页面生成功能，如需实现页面跳转，请通过编辑超链接方式手动设置。";
          message.style.fontSize = "16px";
          message.style.lineHeight = "24px";
          message.style.color = "#111827";
          message.style.fontWeight = "600";

          // 底部操作区
          const actions = iframeDocument.createElement("div");
          actions.style.display = "flex";
          actions.style.justifyContent = "flex-end";
          actions.style.marginTop = "8px";

          const backButton = iframeDocument.createElement("button");
          backButton.textContent = "返回";
          backButton.style.padding = "10px 16px";
          backButton.style.fontSize = "14px";
          backButton.style.border = "1px solid #e5e7eb";
          backButton.style.borderRadius = "8px";
          backButton.style.background = "#111827";
          backButton.style.color = "#ffffff";
          backButton.style.cursor = "pointer";
          backButton.style.boxShadow = "0 2px 6px rgba(0,0,0,0.15)";
          backButton.addEventListener("click", () => {
            const restoreHTML = (iframeWindow as any).__previewBackupBodyHTML || "";
            iframeDocument.body.innerHTML = restoreHTML;
            const y = (iframeWindow as any).__previewBackupScrollTop || 0;
            try { iframeWindow.scrollTo(0, y); } catch {}
          });

          actions.appendChild(backButton);
          card.appendChild(message);
          card.appendChild(actions);
          container.appendChild(card);
          iframeDocument.body.appendChild(container);
        };

        iframeDocument.addEventListener("click", handleLinkClick, true);
        (iframeWindow as any).__linkClickInterceptor = handleLinkClick;
      } catch (err) {
        // 安静失败，避免影响其他逻辑
      }

      // 如果是手动刷新（非 Report 模式，因为 Report 模式已在上面处理）
      if (mode !== "report" && isManualRefresh.current) {
        try {
          iframeWindow.scrollTo(0, lastScrollTop.current);
        } catch(e) {
          // ignore
        }
        isManualRefresh.current = false;
      }
    }
  };
  
  const finalSrcDoc = useMemo(() => {
    if (!isMounted || !isClient) return EMPTY_IFRAME_CONTENT;
    if (mode === 'ppt') {
      const pptStyles = `
        body {
          margin: 0;
          padding: 0;
          background-color: #525659; /* Dark background for contrast */
        }
        .ppt-container {
          padding: 0;
          width: 100%;
          align-items: flex-start; /* 改为左对齐 */
        }
      `;

      const scaleScript = `
        <script>
          function scaleSlides() {
            const slides = document.querySelectorAll('.slide');
            if (!slides.length) return;

            // 获取更精确的容器宽度
            const iframe = window.parent.document.querySelector('#preview-iframe');
            const containerWidth = iframe ? iframe.offsetWidth : (document.body.clientWidth || window.innerWidth);
            const slideWidth = 1280;
            const slideHeight = 720;
            const originalMarginBottom = 40;
            const leftMargin = 10;

            // 计算可用宽度（减去左边距）
            const availableWidth = Math.max(containerWidth - leftMargin, 200); // 最小200px
            
            // 计算缩放比例，允许缩放到任意大小
            const scale = availableWidth / slideWidth;
            
            // 强制更新所有slide的样式
            slides.forEach((slide, index) => {
              // 清除之前的transform，强制重新应用
              slide.style.transform = '';
              slide.style.width = '';
              slide.style.margin = '';
              slide.style.marginBottom = '';
              
              // 延迟一帧后重新应用样式，确保浏览器重新计算
              requestAnimationFrame(() => {
                slide.style.transform = 'scale(' + scale + ')';
                slide.style.transformOrigin = 'top left';
                slide.style.width = slideWidth + 'px';
                slide.style.maxWidth = 'none';
                slide.style.margin = '0 0 ' + (originalMarginBottom * scale) + 'px 0';
                slide.style.marginBottom = (originalMarginBottom * scale) + 'px';
              });
            });

            // 更新容器样式
            const container = document.querySelector('.ppt-container');
            if (container) {
              container.style.width = '100%';
              container.style.maxWidth = '100%';
              container.style.overflowX = 'hidden';
              container.style.alignItems = 'flex-start';
            }

            // 更新body最小宽度
            const scaledSlideWidth = slideWidth * scale;
            document.body.style.minWidth = Math.max(scaledSlideWidth + leftMargin, 220) + 'px';
            
            console.log('PPT缩放更新:', {
              containerWidth,
              availableWidth,
              scale: scale.toFixed(3),
              scaledWidth: scaledSlideWidth.toFixed(0)
            });
          }

          // 使用ResizeObserver监听iframe尺寸变化
          let resizeObserver;
          const iframe = window.parent.document.querySelector('#preview-iframe');
          if (iframe && window.ResizeObserver) {
            resizeObserver = new ResizeObserver(() => {
              clearTimeout(window.scaleTimeout);
              window.scaleTimeout = setTimeout(scaleSlides, 50);
            });
            resizeObserver.observe(iframe);
          }

          // DOM变化监听
          const observer = new MutationObserver(() => {
            clearTimeout(window.scaleTimeout);
            window.scaleTimeout = setTimeout(scaleSlides, 100);
          });
          observer.observe(document.body, { childList: true, subtree: true });

          // 窗口resize监听（备用）
          window.addEventListener('resize', () => {
            clearTimeout(window.resizeTimeout);
            window.resizeTimeout = setTimeout(scaleSlides, 100);
          });
          
          // 初始加载时执行
          scaleSlides();
          
          // 延迟再执行一次，确保iframe完全加载
          setTimeout(scaleSlides, 300);
        </script>
      `;

      return `
        <!DOCTYPE html>
        <html lang="zh-CN">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            <base href="${baseUrl}">
            <style>
              ${pptStyles}
              ${CSS_CONTENT}
            </style>
            <title>Preview</title>
        </head>
        <body>
            <div class="ppt-container">${html}</div>
            ${scaleScript}
        </body>
        </html>
      `;
    }
    // Report 模式：完全不使用 srcDoc，所有内容通过 document.write() 直接操作 DOM
    if (mode === 'report') {
      return undefined;
    }
    // For UI mode, show the HTML content
    if (blobUrl) return undefined;
    return processHtmlForIframe(html, baseUrl);
  }, [isMounted, mode, html, blobUrl, isClient, baseUrl]);

  

  return (
    <div
      ref={ref}
      className={classNames(
        "w-full border-l border-border h-full relative z-0 flex items-center justify-center",
        isMounted && {
          // 为所有模式添加内边距（与主项目保持一致）
          "lg:p-4": currentTab !== "preview",
          "max-lg:h-0": currentTab === "chat",
          "max-lg:h-full": currentTab === "preview",
        }
      )}
      onClick={(e) => {
        if (isAiWorking) {
          e.preventDefault();
          e.stopPropagation();
          toast.warning("等待AI生成.");
        }
      }}
    >
      {mode === "ui" && !isAiWorking && hoveredElement && selectedElementForUI && (
        <div className="cursor-pointer absolute bg-sky-500/10 border-[2px] border-dashed border-sky-500 rounded-r-lg rounded-b-lg p-3 z-10 pointer-events-none" style={{ top: selectedElementForUI.getBoundingClientRect().top + (currentTab === "preview" ? 0 : 24), left: selectedElementForUI.getBoundingClientRect().left + (currentTab === "preview" ? 0 : 24), width: selectedElementForUI.getBoundingClientRect().width, height: selectedElementForUI.getBoundingClientRect().height }}>
          <span className="bg-sky-500 rounded-t-md text-sm text-neutral-100 px-2 py-0.5 -translate-y-7 absolute top-0 left-0">{htmlTagToText(selectedElementForUI.tagName.toLowerCase())}</span>
        </div>
      )}
      {mode === "ppt" && isEditMode && (<div className="absolute top-3 left-3 bg-blue-500 text-white text-xs px-2 py-1 rounded-md flex items-center gap-1 z-20"><TbPointer />编辑模式</div>)}
      {mode === "ppt" && showShortcuts && isEditMode && (<div className="absolute bottom-16 lg:bottom-20 right-3 lg:right-5 bg-popover text-popover-foreground text-xs px-3 py-2 rounded-md z-20 max-w-xs"><div className="font-semibold mb-2">快捷键:</div><div className="grid grid-cols-1 gap-1"><div>Ctrl+B: 加粗</div><div>Ctrl+I: 斜体</div><div>Ctrl+U: 下划线</div><div>Ctrl+Z: 撤销</div></div></div>)}

      <iframe
        id="preview-iframe"
        ref={iframeRef}
        title="output"
        className={classNames(
          "w-full select-none transition-all duration-200 bg-background h-full",
          isMounted && {
            "pointer-events-none": isResizing || isAiWorking,
            "cursor-text": mode === "ppt" && isEditMode && !isResizing && !isAiWorking,
            // 移动设备样式（所有模式通用）
            "lg:max-w-md lg:mx-auto lg:!rounded-[42px] lg:border-[8px] lg:border-border lg:shadow-2xl lg:h-[80dvh] lg:max-h-[996px]":
              device === "mobile",
            // 桌面设备样式（所有模式通用）
            "lg:border-[8px] lg:border-border lg:shadow-2xl lg:rounded-[24px]":
              currentTab !== "preview" && device === "desktop",
          }
        )}
        src={isMounted && blobUrl ? blobUrl : undefined}
        srcDoc={finalSrcDoc}
        onLoad={handleIframeLoad}
      />

      {mode === "ppt" && (
        <div className="absolute bottom-3 lg:bottom-5 right-3 lg:right-5 flex gap-2 z-20">
          <button className={classNames("shadow-md text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border transition-all duration-100 cursor-pointer", { "bg-blue-600 border-blue-500 hover:bg-blue-700 text-white": isEditMode, "bg-card border-border hover:brightness-150 text-card-foreground": !isEditMode })} onClick={toggleEditMode}>
            {isEditMode ? <TbEye /> : <TbEdit />}
            {isEditMode ? "保存" : "编辑"}
          </button>
          {isEditMode && (<button className="bg-secondary shadow-md text-secondary-foreground text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border border-border hover:bg-secondary/80 transition-all duration-100 cursor-pointer" onClick={() => setShowShortcuts(!showShortcuts)} title="显示快捷键"><TbKeyboard />快捷键</button>)}
          <TooltipProvider>
                <Tooltip>
                  <TooltipTrigger asChild>
                    <button
                      className={classNames(
                        "shadow-md text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border transition-all duration-100",
                        sessionDir && pptStatus === 'done'
                          ? "bg-green-50 border-green-300 hover:bg-green-100 text-green-700 dark:bg-green-950 dark:border-green-700 dark:hover:bg-green-900 dark:text-green-300 cursor-pointer opacity-100"
                          : "bg-card border-border text-card-foreground cursor-not-allowed opacity-50"
                      )}
                      onClick={sessionDir && pptStatus === 'done' ? downloadPPT : () => {
                        if (!sessionDir) {
                          toast.warning('请先生成PPT');
                        } else if (pptStatus !== 'done') {
                          toast.warning('请等待PPT生成完成');
                        }
                      }}
                      disabled={isDownloading || !sessionDir || pptStatus !== 'done'}
                    >
                      <TbDownload />
                      {isDownloading ? '下载中...' : '下载'}
                    </button>
                  </TooltipTrigger>
                  <TooltipContent align="start" className="bg-popover text-xs text-popover-foreground py-1 px-2 rounded-md -translate-y-0.5">
                    <p>{!sessionDir ? "请先生成PPT" : pptStatus !== 'done' ? "请等待PPT生成完成" : "下载PPT"}</p>
                  </TooltipContent>
                </Tooltip>
              </TooltipProvider>
        </div>
      )}

      {/* Report 模式工具栏 - 主题切换按钮 */}
      {mode === "report" && html && (
        <div className="absolute bottom-3 lg:bottom-5 right-3 lg:right-5 flex gap-2 z-20">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button
                  className="bg-card shadow-md text-card-foreground text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border border-border hover:brightness-150 transition-all duration-100 cursor-pointer"
                  onClick={toggleReportTheme}
                >
                  {reportTheme === 'dark' ? <TbSun /> : <TbMoon />}
                  {reportTheme === 'dark' ? '浅色' : '深色'}
                </button>
              </TooltipTrigger>
              <TooltipContent align="end" className="bg-popover text-xs text-popover-foreground py-1 px-2 rounded-md -translate-y-0.5">
                <p>切换到{reportTheme === 'dark' ? '浅色' : '深色'}主题</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      )}
      
      {mode === "ppt" && isEditMode && (
        <div style={{ position: 'absolute', top: '10px', left: '50%', transform: 'translateX(-50%)', zIndex: 50, background: 'rgba(30,41,59,0.98)', borderRadius: 8, boxShadow: '0 2px 8px rgba(0,0,0,0.15)', padding: '6px 10px', display: 'flex', gap: 8, alignItems: 'center', color: 'white', fontSize: 18, transition: 'opacity 0.2s' }}>
          <button title="加粗" onMouseDown={e => { e.preventDefault(); execCommand('bold'); }} style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}><TbBold /></button>
          <button title="斜体" onMouseDown={e => { e.preventDefault(); execCommand('italic'); }} style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}><TbItalic /></button>
          <button title="下划线" onMouseDown={e => { e.preventDefault(); execCommand('underline'); }} style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}><TbUnderline /></button>
          <div style={{ position: 'relative' }} data-color-picker>
            <button 
              title="文字颜色" 
              onMouseDown={e => { e.preventDefault(); setShowColorPicker(!showColorPicker); }} 
              style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}
            >
              <TbPalette />
            </button>
            {showColorPicker && (
              <div style={{
                position: 'absolute',
                top: '100%',
                left: '50%',
                transform: 'translateX(-50%)',
                marginTop: '8px',
                background: 'rgba(30,41,59,0.98)',
                borderRadius: '6px',
                padding: '4px',
                display: 'flex',
                gap: '2px',
                boxShadow: '0 2px 8px rgba(0,0,0,0.15)'
              }}>
                <button
                  title="黑色"
                  onMouseDown={e => { e.preventDefault(); execCommand('foreColor', 'black'); setShowColorPicker(false); }}
                  style={{
                    width: '20px',
                    height: '20px',
                    backgroundColor: 'black',
                    border: '2px solid white',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                />
                <button
                  title="白色"
                  onMouseDown={e => { e.preventDefault(); execCommand('foreColor', 'white'); setShowColorPicker(false); }}
                  style={{
                    width: '20px',
                    height: '20px',
                    backgroundColor: 'white',
                    border: '2px solid #fff',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                />
                <button
                  title="蓝色"
                  onMouseDown={e => { e.preventDefault(); execCommand('foreColor', 'rgb(0, 112, 192)'); setShowColorPicker(false); }}
                  style={{
                    width: '20px',
                    height: '20px',
                    backgroundColor: 'rgb(0, 112, 192)',
                    border: '2px solid white',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                />
                <button
                  title="红色"
                  onMouseDown={e => { e.preventDefault(); execCommand('foreColor', 'red'); setShowColorPicker(false); }}
                  style={{
                    width: '20px',
                    height: '20px',
                    backgroundColor: 'red',
                    border: '2px solid white',
                    borderRadius: '4px',
                    cursor: 'pointer'
                  }}
                />
              </div>
            )}
          </div>
          <button title="撤销" onMouseDown={e => { e.preventDefault(); execCommand('undo'); }} style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}>&#x21B6;</button>
        </div>
      )}
    </div>
  );
};

export default Preview;