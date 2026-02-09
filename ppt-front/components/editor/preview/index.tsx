"use client";
import { useUpdateEffect } from "react-use";
import { useMemo, useState, useRef, useEffect, useCallback } from "react";
import classNames from "classnames";
import { toast } from "sonner";
import { TbReload, TbEdit, TbEye, TbPointer, TbKeyboard, TbBold, TbItalic, TbUnderline, TbPalette, TbDownload, TbX, TbLoader2 } from "react-icons/tb";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { htmlTagToText } from "@/lib/html-tag-to-text";
import { createPPTApiClient } from "@/lib/ppt-api";
import { ImageEditDialog } from "./ImageEditDialog";
import { ChartEditDialog } from "./ChartEditDialog";
import { IconEditDialog } from "./IconEditDialog";

// ✅ 移除硬编码的 CSS_CONTENT，改为动态加载外部 CSS 文件

// 获取基础URL用于iframe中的资源加载
const getBaseUrl = () => {
  // PPT前端使用不同的basePath
  const basePath = process.env.NEXT_PUBLIC_PPT_BASE_PATH || '/agentV2/general-agent/ppt';

  if (typeof window === 'undefined') {
    // 服务端：使用环境变量或默认值
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3011';
    // 从API URL中提取origin部分
    const origin = baseUrl.replace(/\/agentV2\/.*$/, '') || 'http://localhost:3011';
    return `${origin}${basePath}/`;
  }

  // 客户端：使用window.location
  return `${window.location.origin}${basePath}/`;
};

// ✅ 判断是否是欢迎页面（defaultHTML）
const isWelcomePage = (html: string): boolean => {
  // 通过多个特征判断是否是欢迎页面
  return html.includes('聚智｜氛围编程PPT助手') || 
         html.includes('carousel-container') ||
         html.includes('carousel-wrapper');
};

// ✅ 删除 CSS 混淆相关函数，改为使用外部 CSS 文件
const processHtmlForIframe = (html: string, baseUrl: string, templateId: string): string => {
  // ✅ 如果是欢迎页面，不添加任何base标签和CSS链接，直接返回原始HTML
  if (isWelcomePage(html)) {
    return html;
  }

  // 构建外部 CSS 文件的 URL
  const cssUrl = `/agentV2/general-agent/ppt/ppt-templates/${templateId}/style.css`;

  if (html.includes('<!DOCTYPE html>')) {
    const baseTag = `<base href="${baseUrl}">`;
    const cssLink = `<link rel="stylesheet" type="text/css" href="${cssUrl}">`;
    
    if (html.includes('<base ')) {
      // 已经有 base 标签，只需要替换或添加 CSS link
      return html.replace(/<link\s+rel="stylesheet"[^>]*href="style\.css"[^>]*>/g, cssLink);
    }
    if (html.includes('<head>')) {
      return html.replace('<head>', `<head>\n    ${baseTag}\n    ${cssLink}`);
    } else if (html.includes('<head ')) {
      return html.replace(/(<head[^>]*>)/, `$1\n    ${baseTag}\n    ${cssLink}`);
    }
  }

  // 如果没有完整的 HTML 结构，创建一个
  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <base href="${baseUrl}">
    <link rel="stylesheet" type="text/css" href="${cssUrl}">
    <title>Preview</title>
</head>
<body>
    ${html}
</body>
</html>`;
};

// 这个简单的HTML字符串将在服务器端和客户端首次渲染时使用，以保证一致性。
const EMPTY_IFRAME_CONTENT = `<!DOCTYPE html><html><head></head><body></body></html>`;

export const Preview = ({
  html,
  isResizing,
  isUIGenerating,  // ✅ 重命名
  isPPTGenerating,  // ✅ 新增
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
  saveCheckpoint,
  isDownloading,  // ✅ 新增：从父组件接收下载状态
  setIsDownloading,  // ✅ 新增：从父组件接收下载状态设置函数
  uploadedFile,  // ✅ 新增：从父组件接收上传的文件信息
  selectedTemplate = "cmit",  // ✅ 新增：模板选择
  setSelectedTemplate,  // ✅ 新增：模板选择设置函数
  setOpenTemplateSelector,  // ✅ 新增：模板选择器弹窗控制函数
}: {
  html: string;
  isResizing: boolean;
  isUIGenerating: boolean;  // ✅ 重命名
  isPPTGenerating: boolean;  // ✅ 新增
  ref: React.RefObject<HTMLDivElement | null>;
  iframeRef?: React.RefObject<HTMLIFrameElement | null>;
  device: "desktop" | "mobile";
  currentTab: string;
  isEditableModeEnabled?: boolean;
  onClickElement?: (element: HTMLElement) => void;
  mode?: "ui" | "ppt";
  onHtmlChange?: (newHtml: string) => void;
  sessionDir?: string | undefined;
  pptStatus?: 'idle' | 'outlining' | 'generating' | 'done';
  saveCheckpoint?: (type: 'generate' | 'edit', htmlContent?: string) => void;
  isDownloading: boolean;  // ✅ 新增：下载状态
  setIsDownloading: React.Dispatch<React.SetStateAction<boolean>>;  // ✅ 新增：下载状态设置函数
  uploadedFile?: File | null;  // ✅ 新增：上传的文件信息
  selectedTemplate?: string;  // ✅ 新增：PPT模板ID
  setSelectedTemplate?: (template: string) => void;  // ✅ 新增：模板选择设置函数
  setOpenTemplateSelector?: React.Dispatch<React.SetStateAction<boolean>>;  // ✅ 新增：模板选择器弹窗控制函数
}) => {
  // ✅ 添加计算属性：任一模式正在生成
  const isAnyGenerating = isUIGenerating || isPPTGenerating;

  const [isMounted, setIsMounted] = useState(false);
  const [blobUrl, setBlobUrl] = useState<string>('');
  // ❌ 移除内部的 isDownloading state，改用父组件传入的 props
  // const [isDownloading, setIsDownloading] = useState(false);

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
      const processedHtml = processHtmlForIframe(html, baseUrl, selectedTemplate);
      const blob = new Blob([processedHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      setBlobUrl(url);
      return () => URL.revokeObjectURL(url);
    } else {
      setBlobUrl('');
    }
  }, [html, mode, isMounted, isClient, baseUrl, selectedTemplate]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // ✅ 监听来自 iframe 的模板选择消息
  useEffect(() => {
    const handleMessage = (event: MessageEvent) => {
      // 验证消息来源和类型
      if (event.data && event.data.type === 'SELECT_TEMPLATE') {
        const templateId = event.data.templateId;
        
        // 验证模板ID是否有效
        if (templateId && setSelectedTemplate) {
          console.log('📩 收到模板选择消息:', templateId);
          setSelectedTemplate(templateId);
          
          // 给用户反馈
          const templateNames: Record<string, string> = {
            'cmit': '中国移动经典模板',
            'simple': '中国移动简约模板',
            'tech': '中国移动科技模板',
            'beta': '聚智beta模板'
          };
          const templateName = templateNames[templateId] || templateId;
          toast.success(`已选择：${templateName}`, { 
            duration: 2000 
          });
          
          // ✅ 短暂延迟200ms后打开模板选择器，让用户可以确认或修改选择
          setTimeout(() => {
            setOpenTemplateSelector?.(true);
          }, 200);
        }
      }
    };

    // 添加事件监听器
    window.addEventListener('message', handleMessage);

    // 清理函数
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, [setSelectedTemplate, setOpenTemplateSelector]);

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
  // ✅ 使用 ref 同步保存选区，避免 React state 异步更新导致按钮点击时选区丢失
  const selectionRangeRef = useRef<Range | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  // ✅ 【问题5修复】添加保存状态，防止重复点击
  const [isSaving, setIsSaving] = useState(false);
  // PPT助手按页标记机制（仅用于编辑保存）
  const currentSlideIndex = useRef<number>(-1);
  const isSlideRestore = useRef(false);
  // ✅ 保存进入编辑模式前的原始HTML，用于取消编辑时恢复
  const preEditHtmlRef = useRef<string>('');
  // ✅ 保存进入编辑模式前的charts.js内容，用于取消编辑时恢复
  const preEditChartsJsRef = useRef<string>('');
  // ✅ 标记图表是否被修改过
  const chartModifiedRef = useRef<boolean>(false);
  // ✅ 保存刷新前的滚动位置
  const scrollPositionRef = useRef<number>(0);
  // ✅ 【问题4修复】用于管理编辑模式事件监听器的 AbortController
  const editModeAbortControllerRef = useRef<AbortController | null>(null);

  // ✅ 图片、图表和图标编辑状态
  const [imageEditDialogOpen, setImageEditDialogOpen] = useState(false);
  const [chartEditDialogOpen, setChartEditDialogOpen] = useState(false);
  const [iconEditDialogOpen, setIconEditDialogOpen] = useState(false);
  const [editingImageData, setEditingImageData] = useState<{
    src: string;
    alt: string;
    element: HTMLImageElement | null;
  } | null>(null);
  const [editingChartData, setEditingChartData] = useState<{
    chartId: string;
    containerHtml: string;
    element: HTMLElement | null;
  } | null>(null);
  const [editingIconData, setEditingIconData] = useState<{
    iconName: string;
    element: HTMLElement | null;
  } | null>(null);
  // ✅ 用于强制刷新finalSrcDoc的key
  const [refreshKey, setRefreshKey] = useState(0);

  // 下载PPT
  const downloadPPT = async () => {
    if (!sessionDir || pptStatus !== 'done') {
      toast.error('PPT尚未生成完成或会话已丢失');
      return;
    }
    if (isDownloading) return;

    // ✅ beta 模板使用浏览器打印功能导出 PDF
    if (selectedTemplate === 'beta') {
      downloadBetaAsPDF();
      return;
    }

    setIsDownloading(true);
    toast.info('正在准备下载，请稍候...');

    try {
      const apiClient = createPPTApiClient();
      const blob = await apiClient.downloadPPT(sessionDir, selectedTemplate);

      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      // ✅ 修改：使用原始文件名，与左侧按钮保持一致
      a.download = `${uploadedFile?.name.split('.')[0] || 'presentation'}.pptx`;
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

  // ✅ beta 模板下载 PDF 功能：打开新窗口打印，确保尺寸为 1280x720
  const downloadBetaAsPDF = () => {
    if (!iframeRef?.current?.contentDocument) {
      toast.error('无法获取预览内容');
      return;
    }

    const iframeDoc = iframeRef.current.contentDocument;

    // 获取 iframe 的完整 HTML 内容
    const htmlContent = iframeDoc.documentElement.outerHTML;

    // 打开一个尺寸为 1280x720 的新窗口
    const printWindow = window.open('', '_blank', 'width=1280,height=720');
    if (!printWindow) {
      toast.error('无法打开打印窗口，请检查浏览器是否阻止了弹窗');
      return;
    }

    // 写入 HTML 内容
    printWindow.document.write(htmlContent);
    printWindow.document.close();

    // 添加打印专用样式
    const printStyle = printWindow.document.createElement('style');
    printStyle.textContent = `
      @page {
        size: 1280px 720px;
        margin: 0;
      }
      @media print {
        * {
          -webkit-print-color-adjust: exact !important;
          print-color-adjust: exact !important;
        }
        html, body {
          margin: 0 !important;
          padding: 0 !important;
          background: white !important;
          width: 1280px !important;
          height: auto !important;
        }
        .slide {
          width: 1280px !important;
          height: 720px !important;
          margin: 0 !important;
          box-shadow: none !important;
          position: relative !important;
          overflow: hidden !important;
          page-break-after: always;
          page-break-inside: avoid;
        }
        .slide:last-child {
          page-break-after: auto;
        }
      }
      /* 预览时也设置正确的尺寸 */
      body {
        margin: 0 !important;
        padding: 0 !important;
        width: 1280px !important;
      }
      .slide {
        width: 1280px !important;
        height: 720px !important;
        margin: 0 !important;
      }
    `;
    printWindow.document.head.appendChild(printStyle);

    toast.info('请在打印对话框中选择"另存为PDF"');

    // 等待 ECharts 渲染完成：监听 finished 事件并设置 2s 超时兜底
    const waitEchartsFinished = async () =>
      new Promise<void>((resolve) => {
        const echarts = (printWindow as any).echarts;
        if (!echarts) {
          resolve();
          return;
        }

        const chartNodes = Array.from(
          printWindow.document.querySelectorAll<HTMLElement>('[id][_echarts_instance_]')
        );
        if (chartNodes.length === 0) {
          resolve();
          return;
        }

        const offList: Array<() => void> = [];
        let resolved = false;
        const done = () => {
          if (resolved) return;
          resolved = true;
          offList.forEach((off) => off());
          resolve();
        };

        const timeoutId = printWindow.setTimeout(done, 2000);

        chartNodes.forEach((node) => {
          const inst = echarts.getInstanceByDom?.(node);
          if (!inst || !inst.on || !inst.off) return;
          const handler = () => {
            offList.splice(
              offList.findIndex((fn) => fn === off),
              1
            );
            if (offList.length === 0) {
              printWindow.clearTimeout(timeoutId);
              done();
            }
          };
          const off = () => inst.off('finished', handler);
          offList.push(off);
          inst.on('finished', handler);
        });

        // 如果没有成功绑定监听（可能实例缺少 on/off），直接兜底
        if (offList.length === 0) {
          printWindow.clearTimeout(timeoutId);
          done();
        }
      });

    // 等待资源加载完成后打印
    const triggerPrint = async () => {
      await waitEchartsFinished();
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
      }, 200);
    };

    // 打印完成后关闭窗口
    printWindow.onafterprint = () => {
      printWindow.close();
    };

    // 监听窗口加载完成
    if (printWindow.document.readyState === 'complete') {
      triggerPrint();
    } else {
      printWindow.onload = triggerPrint;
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

  // PPT助手按页标记相关函数
  const getCurrentSlideIndex = (): number => {
    if (!iframeRef?.current?.contentWindow) return -1;

    const iframeDoc = iframeRef.current.contentDocument;
    if (!iframeDoc) return -1;

    const slides = iframeDoc.querySelectorAll('.slide');
    if (!slides.length) return -1;

    // 获取当前视口中心位置对应的slide
    const viewportHeight = iframeRef.current.contentWindow.innerHeight;
    const scrollTop = iframeRef.current.contentWindow.scrollY;
    const viewportCenter = scrollTop + viewportHeight / 2;

    for (let i = 0; i < slides.length; i++) {
      const slide = slides[i] as HTMLElement;
      const slideTop = slide.offsetTop;
      const slideBottom = slideTop + slide.offsetHeight;

      if (viewportCenter >= slideTop && viewportCenter <= slideBottom) {
        return i;
      }
    }

    return -1;
  };

  const getSlideIndexByElement = (element: Element): number => {
    const slideElement = element.closest('.slide');
    if (!slideElement) return -1;

    if (!iframeRef?.current?.contentDocument) return -1;

    const allSlides = iframeRef.current.contentDocument.querySelectorAll('.slide');
    if (!allSlides) return -1;

    return Array.from(allSlides).indexOf(slideElement);
  };

  const scrollToSlide = (slideIndex: number) => {
    if (slideIndex < 0) return;

    if (!iframeRef?.current?.contentDocument) return;

    const slides = iframeRef.current.contentDocument.querySelectorAll('.slide');
    if (!slides || slideIndex >= slides.length) return;

    const targetSlide = slides[slideIndex] as HTMLElement;
    targetSlide.scrollIntoView({ behavior: 'smooth', block: 'start' });
  };

  const handleRefreshIframe = () => {
    if (!iframeRef?.current) return;

    console.log('🔄 手动刷新 - 重新加载iframe');

    // 简单地重新设置 srcdoc 来触发刷新
    // iframe 重新加载后会自动回到顶部（浏览器默认行为）
    const iframe = iframeRef.current;

    if (mode === "ui") {
      if (html && baseUrl) {
        const processedHtml = processHtmlForIframe(html, baseUrl, selectedTemplate);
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

// ✅ 辅助函数：从原始HTML中提取<head>内容（不包含<head>和</head>标签）
const extractHeadContent = (htmlStr: string): string => {
  const headMatch = htmlStr.match(/<head[^>]*>([\s\S]*?)<\/head>/i);
  return headMatch ? headMatch[1].trim() : '';
};

// ✅ 辅助函数：从原始HTML中提取<body>主体内容（不含<body>和</body>）
const extractBodyMainContent = (htmlStr: string): string => {
  const bodyMatch = htmlStr.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
  return bodyMatch ? bodyMatch[1].trim() : htmlStr;
};

// ✅ 辅助函数：从原始HTML中提取body末尾的脚本（最后一个slide</div>之后、</body>之前的内容）
// 这些脚本包括：charts.js（图表初始化）和 lucide.createIcons()（图标初始化）
const extractBodyEndScripts = (htmlStr: string): string => {
  // 匹配 </body> 之前的所有脚本内容
  const bodyMatch = htmlStr.match(/<body[^>]*>([\s\S]*)<\/body>/i);
  if (!bodyMatch) return '';
  
  const bodyContent = bodyMatch[1];
  // 找到最后一个 class="slide" 的 </div> 后的内容
  // 封底页结构: <div class="slide cover">...</div> 后面跟着脚本
  const lastSlideEndPattern = /<\/div>\s*(?=(?:<script|<!--|\s*$))/gi;
  let lastMatch = null;
  let match;
  while ((match = lastSlideEndPattern.exec(bodyContent)) !== null) {
    lastMatch = match;
  }
  
  if (!lastMatch) return '';
  
  const afterLastDiv = bodyContent.substring(lastMatch.index + lastMatch[0].length).trim();
  return afterLastDiv;
};

// ✅ 确保head中包含base和模板CSS，不重复插入
const ensureHeadWithBaseAndCss = (headContent: string, baseUrl: string, cssUrl: string): string => {
  let updatedHead = headContent || '';

  // base
  if (!/<base\b[^>]*>/i.test(updatedHead)) {
    updatedHead = `<base href="${baseUrl}">\n${updatedHead}`;
  }

  // 模板CSS（仅当未包含目标cssUrl时插入）
  const hasCssLink = new RegExp(`<link[^>]+href=["']${cssUrl}["']`, 'i').test(updatedHead);
  if (!hasCssLink) {
    updatedHead = `<link rel="stylesheet" type="text/css" href="${cssUrl}">\n${updatedHead}`;
  }

  return updatedHead.trim();
};

  // ✅ 辅助函数：在DOM元素中清理图标，将 Lucide 渲染后的 svg 还原为 <i data-lucide="xxx"> 格式
  // Lucide 渲染后会将 <i data-lucide="xxx"> 替换为 <svg class="lucide lucide-xxx">
  // 保存时需要还原为 <i> 格式，这样页面重新加载时 lucide.createIcons() 会重新渲染
  const cleanIconsInDOM = (element: Element): void => {
    // 查找所有 Lucide 渲染的 svg 元素
    const lucideSvgs = element.querySelectorAll('svg.lucide, svg[data-lucide]');
    lucideSvgs.forEach((svg) => {
      // 获取图标名称
      let iconName = svg.getAttribute('data-lucide') || '';
      
      // 如果没有 data-lucide，从 class 中解析（如 "lucide lucide-users"）
      if (!iconName) {
        const classList = svg.classList;
        for (let i = 0; i < classList.length; i++) {
          const className = classList[i];
          if (className.startsWith('lucide-') && className !== 'lucide') {
            iconName = className.replace('lucide-', '');
            break;
          }
        }
      }
      
      if (iconName) {
        // 创建新的 <i> 元素
        const newIcon = element.ownerDocument.createElement('i');
        newIcon.className = 'icon-placeholder';
        newIcon.setAttribute('data-lucide', iconName);
        
        // 用 <i> 替换 <svg>
        svg.parentNode?.replaceChild(newIcon, svg);
        
        console.log(`[cleanIconsInDOM] 还原图标: ${iconName}`);
      }
    });
  };

  // ✅ 辅助函数：在DOM元素中清理图表容器，恢复到干净状态
  // ECharts渲染后会修改DOM：添加_echarts_instance_属性、内联样式、用canvas替换内容
  // 保存时需要清理这些渲染产物，让图表容器恢复为干净的空容器
  // 这样页面重新加载时，charts.js 会重新初始化图表
  const cleanChartContainersInDOM = (element: Element): void => {
    // 查找所有可能是图表容器的元素（id包含"Chart"或"chart"）
    const chartContainers = element.querySelectorAll('[id]');
    chartContainers.forEach((container) => {
      const chartId = container.getAttribute('id');
      // 匹配图表容器：id包含"Chart"或"chart"（支持多种命名风格）
      // 例如：UsageChart, SaleChart, X1chart, trendChart 等
      if (!chartId || !(/Chart/i.test(chartId))) return;
      
      const htmlEl = container as HTMLElement;
      
      // 检测是否是被ECharts渲染过的容器
      const hasEchartsInstance = htmlEl.hasAttribute('_echarts_instance_');
      const hasEchartsStyle = htmlEl.style.userSelect === 'none' || 
                              htmlEl.querySelector('canvas') !== null ||
                              htmlEl.querySelector('[_echarts_instance_]') !== null;
      
      if (hasEchartsInstance || hasEchartsStyle) {
        // 保存原始的class
        const originalClass = htmlEl.getAttribute('class') || 'feature-item';
        
        // 移除ECharts添加的属性
        htmlEl.removeAttribute('_echarts_instance_');
        // 移除ECharts添加的内联样式
        htmlEl.removeAttribute('style');
        // 恢复class（可能被ECharts修改）
        htmlEl.setAttribute('class', originalClass);
        // 清空内容（移除canvas等渲染元素）
        // 图表会在页面加载时由 charts.js 重新初始化
        htmlEl.innerHTML = '';
        
        console.log(`[cleanChartContainersInDOM] 清理图表容器: ${chartId}`);
      }
    });
  };

  // ✅ 进入编辑模式
  const toggleEditMode = async () => {
    if (isEditMode) return; // 如果已经在编辑模式，不做任何操作

    // ✅ 【问题1修复】检查iframe和pptContainer是否可用
    if (!iframeRef?.current?.contentDocument) {
      toast.error('无法进入编辑模式：预览页面未加载');
      return;
    }

    const pptContainer = iframeRef.current.contentDocument.querySelector('.ppt-container');
    if (!pptContainer) {
      toast.error('无法进入编辑模式：PPT内容未加载');
      return;
    }

    // ✅ 从iframe DOM中提取HTML（与handleSave使用相同的逻辑）
    const containerClone = pptContainer.cloneNode(true) as Element;
    cleanEditableAttributes(containerClone);
    // ✅ 清理图表容器（移除ECharts渲染产物，恢复为干净的空容器）
    cleanChartContainersInDOM(containerClone);
    // ✅ 清理图标（将Lucide渲染后的svg还原为<i data-lucide="xxx">格式）
    cleanIconsInDOM(containerClone);
    const slides = containerClone.querySelectorAll('.slide');
    const cleanedContent = Array.from(slides).map(slide => slide.outerHTML).join('');
    
    // ✅ 从原始HTML中提取head内容和body末尾脚本（保留echarts、lucide等库和初始化脚本）
    const headContent = extractHeadContent(html);
    const bodyEndScripts = extractBodyEndScripts(html);
    
    const preEditHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
${headContent}
</head>
<body>
  ${cleanedContent}
${bodyEndScripts}
</body>
</html>`;
    preEditHtmlRef.current = preEditHtml;

    // ✅ 【问题2修复】备份charts.js内容（用于取消时恢复）
    // 只有当PPT存在图表（.charts_required）时才需要备份
    if (sessionDir) {
      try {
        const apiClient = createPPTApiClient();
        const result = await apiClient.getChartsJs(sessionDir);
        // ✅ 只有当charts.js存在时才需要备份
        if (result.exists) {
          preEditChartsJsRef.current = result.content || '';
          chartModifiedRef.current = false; // 重置修改标记
        } else {
          // PPT没有图表，无需备份
          preEditChartsJsRef.current = '';
          chartModifiedRef.current = false;
        }
      } catch (error) {
        console.warn('检查charts.js失败:', error);
        preEditChartsJsRef.current = '';
        // ✅ 检查失败时提示用户，但仍可继续编辑
        toast.warning('图表检查失败，取消编辑时图表可能无法恢复');
      }
    }

    setIsEditMode(true);
    toast.success('已进入编辑模式');
  };

  // ✅ 保存编辑并退出编辑模式
  const handleSave = async () => {
    // ✅ 【问题5修复】防止重复保存
    if (isSaving) {
      toast.info('正在保存中，请稍候...');
      return;
    }

    // ✅ 检测是否有修改
    if (!iframeRef?.current?.contentDocument) {
      toast.error('无法获取PPT内容');
      return;
    }

    const pptContainer = iframeRef.current.contentDocument.querySelector('.ppt-container');
    if (!pptContainer) {
      toast.error('无法获取PPT内容');
      return;
    }

    // 获取当前编辑后的HTML
    const containerClone = pptContainer.cloneNode(true) as Element;
    cleanEditableAttributes(containerClone);
    // ✅ 清理图表容器（移除ECharts渲染产物，恢复为干净的空容器）
    cleanChartContainersInDOM(containerClone);
    // ✅ 清理图标（将Lucide渲染后的svg还原为<i data-lucide="xxx">格式）
    cleanIconsInDOM(containerClone);
    const slides = containerClone.querySelectorAll('.slide');
    const cleanedContent = Array.from(slides).map(slide => slide.outerHTML).join('');
    
    // ✅ 从原始HTML中提取head内容和body末尾脚本（与toggleEditMode使用相同的逻辑，保证比较一致）
    const headContent = extractHeadContent(html);
    const bodyEndScripts = extractBodyEndScripts(html);
    
    const currentHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
${headContent}
</head>
<body>
  ${cleanedContent}
${bodyEndScripts}
</body>
</html>`;

    // ✅ 比较当前HTML和预编辑HTML，同时检查图表是否被修改
    // 注意：图表编辑修改的是charts.js文件，HTML结构不变，需要特殊处理
    if (currentHtml === preEditHtmlRef.current && !chartModifiedRef.current) {
      toast.info('未检测到修改');
      return; // 停留在编辑模式
    }

    // ✅ 【问题5修复】开始保存，设置保存状态
    setIsSaving(true);

    try {
      // ✅ 有修改，执行保存逻辑
      // 多重备用方案保存页面索引
      let slideIndex = -1;

      console.log('🔍 编辑保存 - 开始保存页面索引:', {
        selectedElement: !!selectedElement,
        selectedElementTag: selectedElement?.tagName,
        selectedElementClass: selectedElement?.className
      });

      // 方案1：基于selectedElement
      if (selectedElement) {
        slideIndex = getSlideIndexByElement(selectedElement);
        console.log('🔍 方案1 - selectedElement索引:', slideIndex);
      }

      // 方案2：基于当前视口中心（备用）
      if (slideIndex === -1) {
        slideIndex = getCurrentSlideIndex();
        console.log('🔍 方案2 - 视口中心索引:', slideIndex);
      }

      // 方案3：至少保存为0（最后备用）
      if (slideIndex === -1) {
        slideIndex = 0;
        console.log('🔍 方案3 - 使用默认索引: 0');
      }

      currentSlideIndex.current = slideIndex;
      isSlideRestore.current = true;

      console.log('🔍 编辑保存 - 最终保存的页面索引:', slideIndex);

      // 保存时调用 modify_html 接口（使用已经生成的 currentHtml）
      if (sessionDir) {
        const apiClient = createPPTApiClient();
        await apiClient.modifyHTML(sessionDir, currentHtml);
        toast.success('PPT内容已保存');
      }

      // 保持原有的回调逻辑（使用已经生成的 currentHtml）
      if (onHtmlChange) {
        onHtmlChange(currentHtml);

        // ✅ 保存编辑后的检查点，传递 currentHtml
        if (saveCheckpoint) {
          saveCheckpoint('edit', currentHtml);
        }
      }

      // ✅ 清空预编辑HTML和charts.js备份
      preEditHtmlRef.current = '';
      preEditChartsJsRef.current = '';
      chartModifiedRef.current = false;

      setIsEditMode(false);
      setSelectedElement(null);
    } catch (error: any) {
      console.error('保存PPT内容失败:', error);
      toast.error(`保存失败: ${error.message}`);
      // 保存失败，停留在编辑模式
    } finally {
      // ✅ 【问题5修复】无论成功失败，都要重置保存状态
      setIsSaving(false);
    }
  };

  // ✅ 取消编辑并退出编辑模式
  const handleCancel = async () => {
    // ✅ 恢复预编辑HTML
    if (preEditHtmlRef.current && onHtmlChange) {
      onHtmlChange(preEditHtmlRef.current);
    }

    // ✅ 【问题7修复】如果图表被修改过，恢复charts.js，并提供用户友好的错误提示
    if (chartModifiedRef.current && sessionDir) {
      try {
        const apiClient = createPPTApiClient();
        await apiClient.restoreChartsJs(sessionDir, preEditChartsJsRef.current);
        // 强制刷新iframe以显示恢复后的图表
        setRefreshKey((prev: number) => prev + 1);
      } catch (error) {
        console.error('恢复charts.js失败:', error);
        // ✅ 提供用户友好的错误提示
        toast.error('图表恢复失败，可能需要手动刷新页面');
      }
    }

    toast.info('已取消编辑');

    // 清空预编辑HTML和charts.js备份
    preEditHtmlRef.current = '';
    preEditChartsJsRef.current = '';
    chartModifiedRef.current = false;

    // 退出编辑模式
    setIsEditMode(false);
    setSelectedElement(null);
  };

  // ✅ 图片点击处理
  const handleImageClick = useCallback((imgElement: HTMLImageElement) => {
    if (!isEditMode || mode !== "ppt") return;
    
    // 获取图片信息
    const src = imgElement.getAttribute('src') || '';
    const alt = imgElement.getAttribute('alt') || '';
    
    setEditingImageData({ src, alt, element: imgElement });
    setImageEditDialogOpen(true);
  }, [isEditMode, mode]);

  // ✅ 图表点击处理
  const handleChartClick = useCallback((chartElement: HTMLElement) => {
    if (!isEditMode || mode !== "ppt") return;
    
    // 获取图表信息
    const chartId = chartElement.getAttribute('id') || '';
    const containerHtml = chartElement.outerHTML;
    
    setEditingChartData({ chartId, containerHtml, element: chartElement });
    setChartEditDialogOpen(true);
  }, [isEditMode, mode]);

  // ✅ 图标点击处理
  const handleIconClick = useCallback((iconElement: HTMLElement) => {
    if (!isEditMode || mode !== "ppt") return;
    
    // 获取图标信息
    // 1. 优先从 data-lucide 属性获取图标名
    let iconName = iconElement.getAttribute('data-lucide') || '';
    
    // 2. 如果是 svg 元素且没有 data-lucide，尝试从 class 中解析（如 "lucide lucide-users"）
    if (!iconName && iconElement.tagName.toLowerCase() === 'svg') {
      const classList = iconElement.classList;
      for (let i = 0; i < classList.length; i++) {
        const className = classList[i];
        if (className.startsWith('lucide-') && className !== 'lucide') {
          iconName = className.replace('lucide-', '');
          break;
        }
      }
    }
    
    // 3. 如果还是没有找到，尝试查找容器内的 i 元素
    if (!iconName) {
      const container = iconElement.closest('[class*="-icon"]');
      if (container) {
        const iElement = container.querySelector('i[data-lucide]');
        if (iElement) {
          iconName = iElement.getAttribute('data-lucide') || '';
        }
      }
    }
    
    setEditingIconData({ iconName, element: iconElement });
    setIconEditDialogOpen(true);
  }, [isEditMode, mode]);

  // ✅ 图片更新处理
  // 【问题6修复】改进错误处理和反馈
  const handleImageUpdate = useCallback((newImagePath: string) => {
    // ✅ 检查必要条件
    if (!editingImageData?.element) {
      toast.error('图片元素不存在，无法更新');
      setEditingImageData(null);
      return;
    }

    if (!iframeRef?.current?.contentDocument) {
      toast.error('无法访问预览页面，图片更新失败');
      setEditingImageData(null);
      return;
    }

    // 保存当前滚动位置（在更新前保存）
    scrollPositionRef.current = iframeRef.current.contentDocument.documentElement.scrollTop || 0;
    console.log('📸 图片更新 - 保存滚动位置:', scrollPositionRef.current);
    
    // 更新iframe中的图片src
    editingImageData.element.src = newImagePath;
    
    // 触发HTML变更保存
    if (onHtmlChange) {
      const pptContainer = iframeRef.current.contentDocument.querySelector('.ppt-container');
      if (pptContainer) {
        const containerClone = pptContainer.cloneNode(true) as Element;
        cleanEditableAttributes(containerClone);
        cleanChartContainersInDOM(containerClone);
        // ✅ 清理图标（将Lucide渲染后的svg还原为<i data-lucide="xxx">格式）
        cleanIconsInDOM(containerClone);
        const slides = containerClone.querySelectorAll('.slide');
        const cleanedContent = Array.from(slides).map(slide => slide.outerHTML).join('');
        
        const headContent = extractHeadContent(html);
        const bodyEndScripts = extractBodyEndScripts(html);
        
        const newHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
${headContent}
</head>
<body>
  ${cleanedContent}
${bodyEndScripts}
</body>
</html>`;
        
        onHtmlChange(newHtml);
      } else {
        toast.warning('图片已更新，但HTML同步可能失败');
      }
    }
    
    toast.success('图片已更新');
    setEditingImageData(null);
  }, [editingImageData, iframeRef, onHtmlChange, html]);

  // ✅ 图表更新处理
  const handleChartUpdate = useCallback((chartCode: string) => {
    // 图表代码已保存到服务器的charts.js
    // 标记图表已被修改
    chartModifiedRef.current = true;
    
    // 保存当前滚动位置
    if (iframeRef?.current?.contentDocument) {
      scrollPositionRef.current = iframeRef.current.contentDocument.documentElement.scrollTop || 0;
      console.log('📊 图表更新 - 保存滚动位置:', scrollPositionRef.current);
    }
    
    setEditingChartData(null);
    
    // 使用refreshKey强制刷新finalSrcDoc，自动显示编辑后的图表
    setRefreshKey((prev: number) => prev + 1);
    
    toast.success('图表已更新');
  }, [iframeRef]);

  // ✅ 图标更新处理
  const handleIconUpdate = useCallback((newIconName: string) => {
    // ✅ 检查必要条件
    if (!editingIconData?.element) {
      toast.error('图标元素不存在，无法更新');
      setEditingIconData(null);
      return;
    }

    if (!iframeRef?.current?.contentDocument) {
      toast.error('无法访问预览页面，图标更新失败');
      setEditingIconData(null);
      return;
    }

    const iframeDoc = iframeRef.current.contentDocument;
    const iframeWindow = iframeRef.current.contentWindow as any;

    // 保存当前滚动位置（在更新前保存）
    scrollPositionRef.current = iframeDoc.documentElement.scrollTop || 0;
    console.log('🎨 图标更新 - 保存滚动位置:', scrollPositionRef.current);
    
    // 找到图标容器（-icon 类的 div）
    const iconContainer = editingIconData.element.closest('[class*="-icon"]') || editingIconData.element.parentElement;
    
    if (iconContainer) {
      // 方案1：如果容器内有 <i> 元素，直接更新 data-lucide 属性
      const iElement = iconContainer.querySelector('i[data-lucide]');
      if (iElement) {
        iElement.setAttribute('data-lucide', newIconName);
      } else {
        // 方案2：如果没有 <i> 元素（已被 svg 替换），创建新的 <i> 元素替换
        // 保存原有的 class（如 icon-placeholder）
        const existingSvg = iconContainer.querySelector('svg.lucide, svg[data-lucide]');
        const originalClasses = existingSvg?.getAttribute('class')?.split(' ')
          .filter((c: string) => !c.startsWith('lucide'))
          .join(' ') || 'icon-placeholder';
        
        // 清空容器，添加新的 <i> 元素
        iconContainer.innerHTML = `<i class="${originalClasses}" data-lucide="${newIconName}"></i>`;
      }
      
      // 重新调用 lucide.createIcons() 来渲染新图标
      if (iframeWindow?.lucide?.createIcons) {
        iframeWindow.lucide.createIcons();
      }
    } else {
      // 如果是独立的图标元素
      if (editingIconData.element.tagName.toLowerCase() === 'i') {
        editingIconData.element.setAttribute('data-lucide', newIconName);
      } else if (editingIconData.element.tagName.toLowerCase() === 'svg') {
        // 创建新的 <i> 元素替换 svg
        const newIcon = iframeDoc.createElement('i');
        newIcon.className = 'icon-placeholder';
        newIcon.setAttribute('data-lucide', newIconName);
        editingIconData.element.parentNode?.replaceChild(newIcon, editingIconData.element);
      }
      
      // 重新渲染图标
      if (iframeWindow?.lucide?.createIcons) {
        iframeWindow.lucide.createIcons();
      }
    }
    
    // 触发HTML变更保存
    if (onHtmlChange) {
      const pptContainer = iframeDoc.querySelector('.ppt-container');
      if (pptContainer) {
        const containerClone = pptContainer.cloneNode(true) as Element;
        cleanEditableAttributes(containerClone);
        cleanChartContainersInDOM(containerClone);
        
        // ✅ 清理图标：将渲染后的 svg 还原为 <i data-lucide="xxx"> 格式
        cleanIconsInDOM(containerClone);
        
        const slides = containerClone.querySelectorAll('.slide');
        const cleanedContent = Array.from(slides).map(slide => slide.outerHTML).join('');
        
        const headContent = extractHeadContent(html);
        const bodyEndScripts = extractBodyEndScripts(html);
        
        const newHtml = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
${headContent}
</head>
<body>
  ${cleanedContent}
${bodyEndScripts}
</body>
</html>`;
        
        onHtmlChange(newHtml);
      } else {
        toast.warning('图标已更新，但HTML同步可能失败');
      }
    }
    
    toast.success('图标已更新');
    setEditingIconData(null);
  }, [editingIconData, iframeRef, onHtmlChange, html]);

  const setupEditMode = () => {
    if (!iframeRef?.current) return;
    
    const iframe = iframeRef.current;
    const iframeDoc = iframe.contentDocument || iframe.contentWindow?.document;

    if (!iframeDoc) return;

    // ✅ 【问题4修复】先清理旧的事件监听器
    if (editModeAbortControllerRef.current) {
      editModeAbortControllerRef.current.abort();
      editModeAbortControllerRef.current = null;
    }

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

    // ✅ 【问题4修复】创建新的 AbortController 用于管理事件监听
    const abortController = new AbortController();
    editModeAbortControllerRef.current = abortController;
    const { signal } = abortController;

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

        // 悬停效果 - 【问题4修复】添加 signal 支持自动清理
        el.addEventListener('mouseenter', () => {
            if (isEditMode && mode === "ppt") {
            el.style.backgroundColor = 'rgba(59, 130, 246, 0.1)';
            el.style.border = '1px dashed rgba(59, 130, 246, 0.5)';
          }
        }, { signal });
        
        el.addEventListener('mouseleave', () => {
          if (isEditMode && mode === "ppt" && el !== selectedElement) {
            el.style.backgroundColor = '';
            el.style.border = '';
          }
        }, { signal });
        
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
        }, { signal });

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
        }, { signal });
        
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
        }, { signal });
      }
    });

    // 添加全局点击监听 - 【问题4修复】添加 signal 支持自动清理
    iframeDoc.addEventListener('click', (e: Event) => {
      if (isEditMode && mode === "ppt" && !(e.target as Element).closest('[data-editable]')) {
        if (selectedElement) {
          selectedElement.classList.remove('editable-selected');
          (selectedElement as HTMLElement).style.backgroundColor = '';
          (selectedElement as HTMLElement).style.border = '';
          setSelectedElement(null);
        }
      }
    }, { signal });

    // 选择变化监听 - 【问题4修复】添加 signal 支持自动清理
    iframeDoc.addEventListener('selectionchange', () => {
        const sel = iframeDoc.getSelection();
        if (sel && sel.rangeCount > 0 && !sel.isCollapsed) {
            const cloned = sel.getRangeAt(0).cloneRange();
            selectionRangeRef.current = cloned;
            setSelectionRange(cloned);
        } else {
            // ✅ 不清空 ref，保留最后一次有效选区，供按钮点击时使用
            setSelectionRange(null);
        }
    }, { signal });

    // ✅ 图片点击事件 - 【问题4修复】添加 signal 支持自动清理
    const images = iframeDoc.querySelectorAll('img:not(.logo)');
    images.forEach((img: Element) => {
      const imgEl = img as HTMLImageElement;
      
      // 添加可编辑样式
      imgEl.style.cursor = 'pointer';
      imgEl.style.transition = 'all 0.2s ease';
      
      // 悬停效果
      imgEl.addEventListener('mouseenter', () => {
        if (isEditMode && mode === "ppt") {
          imgEl.style.outline = '3px dashed rgba(59, 130, 246, 0.8)';
          imgEl.style.outlineOffset = '2px';
        }
      }, { signal });
      
      imgEl.addEventListener('mouseleave', () => {
        imgEl.style.outline = '';
        imgEl.style.outlineOffset = '';
      }, { signal });
      
      // 点击打开编辑对话框
      imgEl.addEventListener('click', (e: Event) => {
        if (isEditMode && mode === "ppt") {
          e.preventDefault();
          e.stopPropagation();
          handleImageClick(imgEl);
        }
      }, { signal });
    });

    // ✅ 图表点击事件 - 【问题4修复】添加 signal 支持自动清理
    // 【问题3修复】统一图表选择器：匹配id包含"Chart"或"chart"的元素（与cleanChartContainersInDOM保持一致）
    const charts = iframeDoc.querySelectorAll('[id*="Chart"], [id*="chart"]');
    charts.forEach((chart: Element) => {
      const chartEl = chart as HTMLElement;
      
      // 添加可编辑样式
      chartEl.style.cursor = 'pointer';
      chartEl.style.transition = 'all 0.2s ease';
      
      // 悬停效果
      chartEl.addEventListener('mouseenter', () => {
        if (isEditMode && mode === "ppt") {
          chartEl.style.outline = '3px dashed rgba(245, 166, 35, 0.8)';
          chartEl.style.outlineOffset = '2px';
        }
      }, { signal });
      
      chartEl.addEventListener('mouseleave', () => {
        chartEl.style.outline = '';
        chartEl.style.outlineOffset = '';
      }, { signal });
      
      // 点击打开编辑对话框
      chartEl.addEventListener('click', (e: Event) => {
        if (isEditMode && mode === "ppt") {
          e.preventDefault();
          e.stopPropagation();
          handleChartClick(chartEl);
        }
      }, { signal });
    });

    // ✅ 图标点击事件 - 支持编辑模式下点击图标
    // 选择器策略：
    // 1. 匹配包含 -icon 类名的容器 div（如 class="feature-icon", "stat-icon" 等）
    // 2. 同时匹配 svg[data-lucide] 和 i[data-lucide]（Lucide 渲染前后的元素）
    // 3. 匹配 .lucide 类（Lucide 渲染后的 svg 元素会带有此类）
    const iconContainers = iframeDoc.querySelectorAll('[class*="-icon"]');
    iconContainers.forEach((container: Element) => {
      const containerEl = container as HTMLElement;
      
      // 检查容器内是否有 Lucide 图标元素
      const lucideIcon = containerEl.querySelector('i[data-lucide], svg[data-lucide], svg.lucide');
      if (!lucideIcon) return;
      
      // 添加可编辑样式到容器
      containerEl.style.cursor = 'pointer';
      containerEl.style.transition = 'all 0.2s ease';
      containerEl.style.borderRadius = '4px';
      
      // 悬停效果（紫色，区别于图片蓝色和图表橙色）
      containerEl.addEventListener('mouseenter', () => {
        if (isEditMode && mode === "ppt") {
          containerEl.style.outline = '3px dashed rgba(147, 51, 234, 0.8)';
          containerEl.style.outlineOffset = '2px';
        }
      }, { signal });
      
      containerEl.addEventListener('mouseleave', () => {
        containerEl.style.outline = '';
        containerEl.style.outlineOffset = '';
      }, { signal });
      
      // 点击打开编辑对话框
      containerEl.addEventListener('click', (e: Event) => {
        if (isEditMode && mode === "ppt") {
          e.preventDefault();
          e.stopPropagation();
          // 传递容器内的图标元素
          const iconElement = containerEl.querySelector('i[data-lucide], svg[data-lucide], svg.lucide') as HTMLElement;
          if (iconElement) {
            handleIconClick(iconElement);
          }
        }
      }, { signal });
    });
    
    // 额外匹配独立的 Lucide 图标（不在 -icon 容器内的情况）
    const standaloneIcons = iframeDoc.querySelectorAll('i[data-lucide], svg[data-lucide], svg.lucide');
    standaloneIcons.forEach((icon: Element) => {
      const iconEl = icon as HTMLElement;
      
      // 跳过已经在 -icon 容器内的图标（避免重复绑定）
      if (iconEl.closest('[class*="-icon"]')) return;
      
      // 添加可编辑样式
      iconEl.style.cursor = 'pointer';
      iconEl.style.transition = 'all 0.2s ease';
      
      // 悬停效果
      iconEl.addEventListener('mouseenter', () => {
        if (isEditMode && mode === "ppt") {
          iconEl.style.outline = '3px dashed rgba(147, 51, 234, 0.8)';
          iconEl.style.outlineOffset = '2px';
        }
      }, { signal });
      
      iconEl.addEventListener('mouseleave', () => {
        iconEl.style.outline = '';
        iconEl.style.outlineOffset = '';
      }, { signal });
      
      // 点击打开编辑对话框
      iconEl.addEventListener('click', (e: Event) => {
        if (isEditMode && mode === "ppt") {
          e.preventDefault();
          e.stopPropagation();
          handleIconClick(iconEl);
        }
      }, { signal });
    });

    // ✅ 【问题4修复】返回清理函数，用于 useEffect 的 cleanup
    return () => {
      if (editModeAbortControllerRef.current) {
        editModeAbortControllerRef.current.abort();
        editModeAbortControllerRef.current = null;
      }
    };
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

    // ✅ 优先使用 ref 中同步保存的选区（避免 React state 异步更新导致丢失）
    const rangeToRestore = selectionRangeRef.current || selectionRange;
    const sel = iframeWin.getSelection();
    if (rangeToRestore && sel) {
        sel.removeAllRanges();
        sel.addRange(rangeToRestore);
    }

    // 限制只能使用特定的命令，生成允许的HTML标签
    switch (command) {
      case 'bold':
        // 自定义加粗/解除粗体逻辑
        // ✅ 使用 execCommand('insertHTML') 替代直接 DOM 操作，确保被浏览器 undo 栈记录，支持撤销
        const computedStyle = getSelectionComputedStyle(iframeWin);
        const isBold = computedStyle && (
          computedStyle.fontWeight === 'bold' || 
          parseInt(computedStyle.fontWeight) >= 700
        );
        
        if (isBold) {
          // 当前是粗体，需要解除粗体
          if (isSelectionInTag(iframeWin, 'b')) {
            // 存在 <b> 标签，选中整个 <b> 标签后用其内容替换
            const boldSel = iframeWin.getSelection();
            if (boldSel && boldSel.rangeCount > 0) {
              let bElement: Node | null = boldSel.getRangeAt(0).commonAncestorContainer;
              if (bElement && bElement.nodeType === Node.TEXT_NODE) bElement = (bElement as ChildNode).parentElement;
              while (bElement && (bElement as Element).tagName?.toLowerCase() !== 'b') {
                bElement = (bElement as HTMLElement).parentElement;
              }
              if (bElement) {
                const newRange = iframeWin.document.createRange();
                newRange.selectNode(bElement);
                boldSel.removeAllRanges();
                boldSel.addRange(newRange);
                iframeWin.document.execCommand('insertHTML', false, (bElement as Element).innerHTML);
              }
            }
          } else {
            // CSS粗体，添加 font-weight: normal
            const normalSel = iframeWin.getSelection();
            if (normalSel && normalSel.rangeCount > 0 && !normalSel.getRangeAt(0).collapsed) {
              const fragment = normalSel.getRangeAt(0).cloneContents();
              const tempDiv = iframeWin.document.createElement('div');
              tempDiv.appendChild(fragment);
              iframeWin.document.execCommand('insertHTML', false, `<font style="font-weight: normal;">${tempDiv.innerHTML}</font>`);
            }
          }
        } else {
          // 当前不是粗体，添加 <b> 标签
          const addSel = iframeWin.getSelection();
          if (addSel && addSel.rangeCount > 0 && !addSel.getRangeAt(0).collapsed) {
            const fragment = addSel.getRangeAt(0).cloneContents();
            const tempDiv = iframeWin.document.createElement('div');
            tempDiv.appendChild(fragment);
            iframeWin.document.execCommand('insertHTML', false, `<b>${tempDiv.innerHTML}</b>`);
          }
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
      const cloned = sel.getRangeAt(0).cloneRange();
      selectionRangeRef.current = cloned;
      setSelectionRange(cloned);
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

        console.log('🔍 PPT模式 handleIframeLoad:', {
          isPPTGenerating,  // ✅ 使用 PPT 专用状态
          isSlideRestore: isSlideRestore.current,
          currentSlideIndex: currentSlideIndex.current,
          scrollPositionRef: scrollPositionRef.current  // ✅ 添加滚动位置调试
        });

        // 场景判断：按优先级处理
        if (isPPTGenerating) {  // ✅ 使用 PPT 专用状态
          // 🎯 场景1：PPT生成 - 滚动到最新页（底部）
          console.log('📜 PPT-AI生成 - 滚动到底部');
          scrollToBottom();
        } else if (isSlideRestore.current && currentSlideIndex.current >= 0) {
          // 🎯 场景2：编辑保存 - 恢复到当前编辑页
          console.log('📜 PPT-编辑保存 - 恢复到页面:', currentSlideIndex.current);
          setTimeout(() => {
            scrollToSlide(currentSlideIndex.current);
            currentSlideIndex.current = -1;
            isSlideRestore.current = false;
          }, 100);
        } else if (scrollPositionRef.current > 0) {
          // 🎯 场景3：图表/图片编辑后刷新 - 恢复滚动位置
          const savedScrollPosition = scrollPositionRef.current;
          console.log('📜 PPT-编辑刷新 - 恢复滚动位置:', savedScrollPosition);
          // 使用更长的延迟确保页面完全加载和setupEditMode完成
          setTimeout(() => {
            if (iframeDocument?.documentElement) {
              iframeDocument.documentElement.scrollTop = savedScrollPosition;
              console.log('📜 PPT-编辑刷新 - 已恢复滚动位置到:', savedScrollPosition);
            }
            scrollPositionRef.current = 0; // 重置
          }, 200);
        } else {
          // 🎯 场景4：手动刷新或其他 - 保持顶部（不做任何操作）
          console.log('📜 PPT-手动刷新/其他 - 保持顶部');
          // 不需要任何操作，iframe 默认就在顶部
        }
      } else {
        // UI模式
        console.log('🔍 UI模式 handleIframeLoad:', { isUIGenerating });  // ✅ 使用 UI 专用状态

        if (isUIGenerating) {  // ✅ 使用 UI 专用状态
          // 🎯 UI生成 - 滚动到底部
          console.log('📜 UI-AI生成 - 滚动到底部');
          scrollToBottom();
        } else {
          // 🎯 其他情况 - 保持顶部（不做任何操作）
          console.log('📜 UI-其他 - 保持顶部');
          // 不需要任何操作，iframe 默认就在顶部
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
    }
  };
  
  const finalSrcDoc = useMemo(() => {
    if (!isMounted || !isClient) return EMPTY_IFRAME_CONTENT;
    if (mode === 'ppt') {
      // ✅ 如果是欢迎页面，直接返回原始HTML，不添加任何包装或CSS
      if (isWelcomePage(html)) {
        return html;
      }

      // ✅ 构建外部 CSS 文件的 URL
      const cssUrl = `/agentV2/general-agent/ppt/ppt-templates/${selectedTemplate}/style.css`;
      
      const pptStyles = `
        body {
          margin: 0;
          padding: 0;
          background-color:rgb(255, 255, 255); /* Dark background for contrast */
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

      // ✅ 提取原始 head、body 主体和尾部脚本，保留 echarts 等依赖
      const originalHead = extractHeadContent(html);
      const bodyMain = extractBodyMainContent(html);
      const bodyEndScripts = extractBodyEndScripts(html);

      // ✅ 处理 bodyEndScripts，将 charts.js 替换为完整的 session API 路径
      // 【图表编辑修复】确保使用正确的 session 目录路径，而不是依赖 base 标签的相对路径
      let processedBodyEndScripts = bodyEndScripts;
      if (sessionDir) {
        const apiBase = process.env.NEXT_PUBLIC_API_URL || '/agentV2/general-agent/vibe-coding/backend';
        const sessionId = sessionDir.split('/').pop();
        const chartsFullUrl = `${apiBase}/api/files/${sessionId}/charts.js?t=${refreshKey}`;
        
        // 替换 charts.js 路径为完整的 API 路径（支持带引号和不带引号的格式）
        processedBodyEndScripts = bodyEndScripts
          .replace(/"charts\.js(\?[^"]*)?"/g, `"${chartsFullUrl}"`)
          .replace(/'charts\.js(\?[^']*)?'/g, `'${chartsFullUrl}'`);
      } else {
        // 如果没有 sessionDir，只添加缓存破坏参数
        processedBodyEndScripts = bodyEndScripts.replace(
          /charts\.js(\?[^"']*)?/g,
          `charts.js?t=${refreshKey}`
        );
      }

      // ✅ 确保 head 中包含 base 与模板 CSS
      const mergedHead = ensureHeadWithBaseAndCss(originalHead, baseUrl, cssUrl);

      // ✅ 使用外部 CSS 文件链接，不再内联 CSS_CONTENT
      return `
        <!DOCTYPE html>
        <html lang="zh-CN">
        <head>
            <meta charset="UTF-8">
            <meta name="viewport" content="width=device-width, initial-scale=1.0">
            ${mergedHead}
            <style>
              ${pptStyles}
            </style>
            <title>Preview</title>
        </head>
        <body>
            <div class="ppt-container">${bodyMain}</div>
            ${processedBodyEndScripts}
            ${scaleScript}
        </body>
        </html>
      `;
    }
    if (blobUrl) return undefined;
    return processHtmlForIframe('', baseUrl, selectedTemplate);
  }, [isMounted, mode, html, blobUrl, isClient, baseUrl, selectedTemplate, refreshKey, sessionDir]);

  

  return (
    <div
      ref={ref}
      className={classNames(
        "w-full border-l border-border h-full relative z-0 flex items-center justify-center",
        isMounted && {
          // 为 UI 和 PPT 模式添加内边距（与主项目保持一致）
          "lg:p-4": currentTab !== "preview" && (mode === "ui" || mode === "ppt"),
          "max-lg:h-0": currentTab === "chat",
          "max-lg:h-full": currentTab === "preview",
        }
      )}
      onClick={(e) => {
        if (isAnyGenerating) {  // ✅ 使用计算属性
          e.preventDefault();
          e.stopPropagation();
          toast.warning("等待AI生成.");
        }
      }}
    >
      {mode === "ui" && !isAnyGenerating && hoveredElement && selectedElementForUI && (  // ✅ 使用计算属性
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
        // ✅ 【图表编辑实时刷新修复】添加 key 属性，当 refreshKey 变化时强制销毁并重新创建 iframe
        // 这确保 charts.js 等脚本会被重新加载和执行
        key={mode === "ppt" ? `ppt-iframe-${refreshKey}` : "ui-iframe"}
        className={classNames(
          "w-full select-none transition-all duration-200 bg-background h-full",
          isMounted && {
            "pointer-events-none": isResizing || isAnyGenerating,  // ✅ 使用计算属性
            "cursor-text": mode === "ppt" && isEditMode && !isResizing && !isAnyGenerating,  // ✅ 使用计算属性
            // 移动设备样式（UI 和 PPT 模式通用）
            "lg:max-w-md lg:mx-auto lg:!rounded-[42px] lg:border-[8px] lg:border-border lg:shadow-2xl lg:h-[80dvh] lg:max-h-[996px]":
              device === "mobile" && (mode === "ui" || mode === "ppt"),
            // 桌面设备样式（UI 和 PPT 模式通用）
            "lg:border-[8px] lg:border-border lg:shadow-2xl lg:rounded-[24px]":
              currentTab !== "preview" && device === "desktop" && (mode === "ui" || mode === "ppt"),
          }
        )}
        src={isMounted && blobUrl ? blobUrl : undefined}
        srcDoc={finalSrcDoc}
        onLoad={handleIframeLoad}
      />

      {mode === "ppt" && (
        <div className="absolute bottom-3 lg:bottom-5 right-3 lg:right-5 flex gap-2 z-20">
          {/* 编辑/保存/取消按钮 */}
          {!isEditMode ? (
            // 非编辑模式：显示"编辑"按钮
            <TooltipProvider>
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    className={classNames(
                      "shadow-md text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border transition-all duration-100",
                      sessionDir && pptStatus === 'done'
                        ? "bg-card border-border hover:brightness-150 text-card-foreground cursor-pointer opacity-100"
                        : "bg-card border-border text-card-foreground cursor-not-allowed opacity-50"
                    )}
                    onClick={sessionDir && pptStatus === 'done' ? toggleEditMode : () => {
                      if (!sessionDir) {
                        toast.warning('请先生成PPT');
                      } else if (pptStatus !== 'done') {
                        toast.warning('请等待PPT生成完成');
                      }
                    }}
                    disabled={!sessionDir || pptStatus !== 'done'}
                  >
                    <TbEdit />
                    编辑
                  </button>
                </TooltipTrigger>
                <TooltipContent align="start" className="bg-popover text-xs text-popover-foreground py-1 px-2 rounded-md -translate-y-0.5">
                  <p>{!sessionDir ? "请先生成PPT" : pptStatus !== 'done' ? "请等待PPT生成完成" : "编辑PPT"}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          ) : (
            // 编辑模式：显示"保存"和"取消"按钮
            <>
              <button
                className={classNames(
                  "shadow-md text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border transition-all duration-100",
                  isSaving
                    ? "bg-blue-400 border-blue-300 text-white cursor-not-allowed opacity-70"
                    : "bg-blue-600 border-blue-500 hover:bg-blue-700 text-white cursor-pointer"
                )}
                onClick={handleSave}
                disabled={isSaving}
              >
                {isSaving ? <TbLoader2 className="animate-spin" /> : <TbEye />}
                {isSaving ? '保存中...' : '保存'}
              </button>
              <button
                className={classNames(
                  "shadow-md text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border transition-all duration-100",
                  isSaving
                    ? "bg-secondary/50 border-border text-secondary-foreground cursor-not-allowed opacity-50"
                    : "bg-secondary border-border hover:bg-secondary/80 text-secondary-foreground cursor-pointer"
                )}
                onClick={handleCancel}
                disabled={isSaving}
              >
                <TbX />
                取消
              </button>
            </>
          )}

          {/* 快捷键按钮 */}
          {isEditMode && (
            <button
              className="bg-secondary shadow-md text-secondary-foreground text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border border-border hover:bg-secondary/80 transition-all duration-100 cursor-pointer"
              onClick={() => setShowShortcuts(!showShortcuts)}
              title="显示快捷键"
            >
              <TbKeyboard />
              快捷键
            </button>
          )}

          {/* 下载按钮 */}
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
                  onMouseDown={e => { e.preventDefault(); execCommand('foreColor', 'rgb(192, 0, 0)'); setShowColorPicker(false); }}
                  style={{
                    width: '20px',
                    height: '20px',
                    backgroundColor: 'rgb(192, 0, 0)',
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

      {/* ✅ 图片编辑对话框 */}
      {sessionDir && (
        <ImageEditDialog
          open={imageEditDialogOpen}
          onOpenChange={setImageEditDialogOpen}
          sessionDir={sessionDir}
          currentImageSrc={editingImageData?.src || ''}
          currentImageAlt={editingImageData?.alt || ''}
          onImageUpdate={handleImageUpdate}
        />
      )}

      {/* ✅ 图表编辑对话框 */}
      {sessionDir && (
        <ChartEditDialog
          open={chartEditDialogOpen}
          onOpenChange={setChartEditDialogOpen}
          sessionDir={sessionDir}
          chartId={editingChartData?.chartId || ''}
          chartContainerHtml={editingChartData?.containerHtml || ''}
          onChartUpdate={handleChartUpdate}
        />
      )}

      {/* ✅ 图标编辑对话框 */}
      <IconEditDialog
        open={iconEditDialogOpen}
        onOpenChange={setIconEditDialogOpen}
        currentIconName={editingIconData?.iconName || ''}
        onIconUpdate={handleIconUpdate}
      />
    </div>
  );
};

export default Preview;