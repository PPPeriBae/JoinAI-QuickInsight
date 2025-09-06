"use client";
import { useUpdateEffect } from "react-use";
import { useMemo, useState, useRef, useEffect } from "react";
import classNames from "classnames";
import { toast } from "sonner";
import { TbReload, TbEdit, TbEye, TbPointer, TbKeyboard, TbBold, TbItalic, TbUnderline, TbPalette, TbDownload } from "react-icons/tb";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { htmlTagToText } from "@/lib/html-tag-to-text";
import { createPPTApiClient } from "@/lib/ppt-api";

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

// 创建完整的HTML内容用于Blob URL
const createFullHtmlContent = (html: string, baseUrl: string, mode: string): string => {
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
        align-items: flex-start;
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

    return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <base href="${baseUrl}">
    <link rel="stylesheet" href="assets/style.css">
    <style>
      ${pptStyles}
    </style>
    <title>Preview</title>
</head>
<body>
    <div class="ppt-container">${html}</div>
    ${scaleScript}
</body>
</html>`;
  }
  
  // UI模式的简单处理
  if (html.includes('<!DOCTYPE html>')) {
    if (html.includes('<base ')) {
      return html;
    }
    const baseTag = `<base href="${baseUrl}">`;
    if (html.includes('<head>')) {
      return html.replace('<head>', `<head>\n    ${baseTag}`);
    } else if (html.includes('<head ')) {
      return html.replace(/(<head[^>]*>)/, `$1\n    ${baseTag}`);
    }
  }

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

// 空白iframe内容
const EMPTY_IFRAME_CONTENT = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Preview</title>
</head>
<body>
    <div style="display: flex; align-items: center; justify-content: center; height: 100vh; font-family: system-ui, -apple-system, sans-serif; color: #6b7280;">
        <div style="text-align: center;">
            <div style="font-size: 48px; margin-bottom: 16px;">📄</div>
            <div>等待内容生成...</div>
        </div>
    </div>
</body>
</html>`;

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
  mode?: "ui" | "ppt";
  onHtmlChange?: (newHtml: string) => void;
  sessionDir?: string | undefined;
  pptStatus?: 'idle' | 'outlining' | 'generating' | 'done';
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

  // 🔥 核心修改：完全使用Blob URL，移除srcdoc
  useEffect(() => {
    if (!isMounted || !isClient || !baseUrl) return;

    if (html) {
      // 创建完整的HTML内容
      const fullHtmlContent = createFullHtmlContent(html, baseUrl, mode);
      
      // 创建Blob URL
      const blob = new Blob([fullHtmlContent], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      
      // 清理旧的Blob URL
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
      
      setBlobUrl(url);
      
      // 清理函数
      return () => {
        URL.revokeObjectURL(url);
      };
    } else {
      // 如果没有HTML内容，使用空白页面
      const blob = new Blob([EMPTY_IFRAME_CONTENT], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
      
      setBlobUrl(url);
      
      return () => {
        URL.revokeObjectURL(url);
      };
    }
  }, [html, mode, isMounted, isClient, baseUrl]);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  // 清理 Blob URL
  useEffect(() => {
    return () => {
      if (blobUrl) {
        URL.revokeObjectURL(blobUrl);
      }
    };
  }, []);

  const [hoveredElement, setHoveredElement] = useState<HTMLElement | null>(null);
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedElement, setSelectedElement] = useState<Element | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [selectionRange, setSelectionRange] = useState<Range | null>(null);
  const [showColorPicker, setShowColorPicker] = useState(false);
  const lastScrollTop = useRef(0);
  const isManualRefresh = useRef(false);
  const prevHtml = useRef(html);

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

  // 🔥 修改：手动刷新iframe - 仅使用Blob URL方式
  const handleRefreshIframe = () => {
    isManualRefresh.current = true;
    if (!iframeRef?.current || !html || !baseUrl) return;

    const iframe = iframeRef.current;
    try {
      lastScrollTop.current = iframe.contentWindow?.scrollY || 0;
    } catch (e) {
      lastScrollTop.current = 0;
    }

    // 重新创建Blob URL
    const fullHtmlContent = createFullHtmlContent(html, baseUrl, mode);
    const blob = new Blob([fullHtmlContent], { type: 'text/html' });
    const newUrl = URL.createObjectURL(blob);

    // 清理旧的Blob URL
    if (blobUrl) {
      URL.revokeObjectURL(blobUrl);
    }

    // 设置新的Blob URL
    setBlobUrl(newUrl);

    // 恢复滚动位置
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

    restoreScroll();
  };

  const toggleEditMode = () => {
    const newEditMode = !isEditMode;
    setIsEditMode(newEditMode);
    if (!newEditMode) {
      if (onHtmlChange && iframeRef?.current?.contentDocument) {
        onHtmlChange(iframeRef.current.contentDocument.documentElement.outerHTML);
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

  // 富文本操作 (PPT模式)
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

    iframeWin.document.execCommand(command, false, value);
    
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

  // PPT模式下AI生成时自动滚动到最新内容
  useEffect(() => {
    if (!isManualRefresh.current && prevHtml.current !== html && isAiWorking) {
      // 立即滚动，无延迟
      scrollToBottom();
    }
    prevHtml.current = html;
  }, [isAiWorking, html]);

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
      } else {
        // UI 模式：与 PPT 模式保持一致的滚动策略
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

      // 拦截所有 <a> 跳转，仅替换 iframe 内右侧 preview 的页面内容为"返回"按钮页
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

          // 将页面替换为仅含"返回"按钮的简易界面（不创建全局遮罩，不影响外部 UI）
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
      
      // 如果是手动刷新，恢复滚动位置
      if (isManualRefresh.current) {
        try { 
          iframeWindow.scrollTo(0, lastScrollTop.current); 
        } catch(e) {
          // ignore 
        }
        isManualRefresh.current = false;
      }
    }
  };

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

      {/* 🔥 核心修改：完全移除srcdoc，只使用src */}
      <iframe
        id="preview-iframe"
        ref={iframeRef}
        title="output"
        className={classNames(
          "w-full select-none transition-all duration-200 bg-background h-full",
          isMounted && {
            "pointer-events-none": isResizing || isAiWorking,
            "cursor-text": mode === "ppt" && isEditMode && !isResizing && !isAiWorking,
            // 移动设备样式（UI 和 PPT 模式通用）
            "lg:max-w-md lg:mx-auto lg:!rounded-[42px] lg:border-[8px] lg:border-border lg:shadow-2xl lg:h-[80dvh] lg:max-h-[996px]":
              device === "mobile" && (mode === "ui" || mode === "ppt"),
            // 桌面设备样式（UI 和 PPT 模式通用）
            "lg:border-[8px] lg:border-border lg:shadow-2xl lg:rounded-[24px]":
              currentTab !== "preview" && device === "desktop" && (mode === "ui" || mode === "ppt"),
          }
        )}
        src={blobUrl || undefined}
        // 🔥 完全移除srcdoc属性
        onLoad={handleIframeLoad}
        allow="clipboard-read; clipboard-write"
      />

      {mode === "ppt" && (
        <div className="absolute bottom-3 lg:bottom-5 right-3 lg:right-5 flex gap-2 z-20">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <button 
                  className={classNames(
                    "shadow-md text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border transition-all duration-100 cursor-not-allowed opacity-50",
                    { "bg-blue-600 border-blue-500 hover:bg-blue-700 text-white": isEditMode, "bg-card border-border hover:brightness-150 text-card-foreground": !isEditMode }
                  )}
                  onClick={toggleEditMode} 
                  disabled={true}
                >
                  {isEditMode ? <TbEye /> : <TbEdit />}
                  {isEditMode ? "预览" : "编辑"}
                </button>
              </TooltipTrigger>
              <TooltipContent align="start" className="bg-popover text-xs text-popover-foreground py-1 px-2 rounded-md -translate-y-0.5">
                <p>正在紧急开发中...</p>
              </TooltipContent>
            </Tooltip>
          </TooltipProvider>
          {isEditMode && (<button className="bg-secondary shadow-md text-secondary-foreground text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border border-border hover:bg-secondary/80 transition-all duration-100 cursor-pointer" onClick={() => setShowShortcuts(!showShortcuts)} title="显示快捷键"><TbKeyboard />快捷键</button>)}
          {/* <button className="bg-card shadow-md text-card-foreground text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border border-border hover:brightness-150 transition-all duration-100 cursor-pointer" onClick={handleRefreshIframe}><TbReload />刷新</button> */}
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