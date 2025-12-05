"use client";
import { useUpdateEffect } from "react-use";
import { useMemo, useState, useRef, useEffect } from "react";
import classNames from "classnames";
import { toast } from "sonner";
import { TbReload, TbEdit, TbEye, TbPointer, TbKeyboard, TbBold, TbItalic, TbUnderline, TbPalette } from "react-icons/tb";

import { htmlTagToText } from "@/lib/html-tag-to-text";

// 获取基础URL用于iframe中的资源加载
const getBaseUrl = () => {
  // 使用环境变量，服务端和客户端都能访问
  const basePath = process.env.NEXT_PUBLIC_BASE_PATH || '/agentV2/general-agent/vibe-coding';

  if (typeof window === 'undefined') {
    // 服务端：使用环境变量或默认值
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3010';
    // 从API URL中提取origin部分
    const origin = baseUrl.replace(/\/agentV2\/.*$/, '') || 'http://localhost:3010';
    return `${origin}${basePath}/`;
  }

  // 客户端：使用window.location
  return `${window.location.origin}${basePath}/`;
};

// 处理HTML，注入base标签确保资源路径正确解析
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
}) => {
  // Blob URL for iframe src (alternative to srcDoc)
  const [blobUrl, setBlobUrl] = useState<string>('');

  // 使用useState和useEffect确保baseUrl只在客户端设置，避免hydration mismatch
  const [baseUrl, setBaseUrl] = useState('');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // 只在客户端执行
    setIsClient(true);
    const url = getBaseUrl();
    setBaseUrl(url);
  }, [mode]);

  // 使用useMemo生成PPT模式的srcDoc，避免hydration mismatch
  const pptSrcDoc = useMemo(() => {
    if (mode === "ppt" && isClient && baseUrl) {
      return `<!DOCTYPE html>\n<html>\n<head>\n    <meta charset="UTF-8">\n    <meta name="viewport" content="width=device-width, initial-scale=1.0">\n    <base href="${baseUrl}">\n    <style>\n        body { margin: 0; padding: 0; overflow: auto; }\n    </style>\n</head>\n<body>\n    ${html}\n</body>\n</html>`;
    }
    return undefined;
  }, [mode, html, baseUrl, isClient]);

  // 创建Blob URL用于iframe src（备选方案）
  useEffect(() => {
    if (mode === "ui" && html && isClient && baseUrl) {
      const processedHtml = processHtmlForIframe(html, baseUrl);
      const blob = new Blob([processedHtml], { type: 'text/html' });
      const url = URL.createObjectURL(blob);
      setBlobUrl(url);

      return () => {
        URL.revokeObjectURL(url);
      };
    }
  }, [html, mode, baseUrl, isClient]);
  const [hoveredElement, setHoveredElement] = useState<HTMLElement | null>(
    null
  );

  // PPT模式下的编辑相关状态
  const [isEditMode, setIsEditMode] = useState(false);
  const [selectedElement, setSelectedElement] = useState<Element | null>(null);
  const [showShortcuts, setShowShortcuts] = useState(false);
  const [selectionRange, setSelectionRange] = useState<Range | null>(null);
  const lastScrollTop = useRef(0);
  const isManualRefresh = useRef(false);
  const prevHtml = useRef(html);

  // 通用滚动到底部函数（PPT/UI）- 瞬时滚动，无动画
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

  // 手动刷新 iframe (支持UI和PPT模式)
  const handleRefreshIframe = () => {
    isManualRefresh.current = true;
    if (iframeRef?.current) {
      const iframe = iframeRef.current;
      try {
        lastScrollTop.current = iframe.contentWindow?.scrollY || iframe.contentDocument?.documentElement.scrollTop || 0;
      } catch (e) {
        lastScrollTop.current = 0;
      }

      if (mode === "ui") {
        // UI模式：重新创建blob URL并刷新
        if (html) {
          const processedHtml = processHtmlForIframe(html, baseUrl);
          const blob = new Blob([processedHtml], { type: 'text/html' });
          const newUrl = URL.createObjectURL(blob);

          // 清理旧的blob URL
          if (blobUrl) {
            URL.revokeObjectURL(blobUrl);
          }

          // 设置新的blob URL
          setBlobUrl(newUrl);

          // 等待React更新完成后恢复滚动位置
          setTimeout(() => {
            if (iframeRef.current) {
              setTimeout(() => {
                try {
                  if (iframeRef.current?.contentWindow) {
                    iframeRef.current.contentWindow.scrollTo(0, lastScrollTop.current);
                  }
                  if (iframeRef.current?.contentDocument?.documentElement) {
                    iframeRef.current.contentDocument.documentElement.scrollTop = lastScrollTop.current;
                  }
                } catch (e) {
                  // ignore
                }
                isManualRefresh.current = false;
              }, 100); // UI模式需要更长的等待时间
            }
          }, 10);
        }
      } else {
        // PPT模式：使用原有的srcDoc刷新逻辑
        const content = iframe.srcdoc;
        iframe.srcdoc = "";
        setTimeout(() => {
          iframe.srcdoc = content;
          if (iframeRef.current) {
            setTimeout(() => {
              try {
                if (iframeRef.current?.contentWindow) {
                  iframeRef.current.contentWindow.scrollTo(0, lastScrollTop.current);
                }
                if (iframeRef.current?.contentDocument?.documentElement) {
                  iframeRef.current.contentDocument.documentElement.scrollTop = lastScrollTop.current;
                }
              } catch (e) {
                // ignore
              }
              isManualRefresh.current = false;
            }, 10);
          }
        }, 10);
      }
    }
  };

  // 切换编辑模式 (PPT模式)
  const toggleEditMode = () => {
    setIsEditMode(!isEditMode);
    if (isEditMode) {
      // 退出编辑模式时保存HTML
      if (onHtmlChange && iframeRef?.current) {
        const iframeDoc = iframeRef.current.contentDocument || iframeRef.current.contentWindow?.document;
        if (iframeDoc) {
          onHtmlChange(iframeDoc.documentElement.outerHTML);
        }
      }
      setSelectedElement(null);
    }
  };

  // 设置编辑模式 (PPT模式)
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
          // 移除之前的覆盖层
          const existingOverlay = iframeDocument.querySelector('.hover-overlay');
          existingOverlay?.remove();

          // 创建新覆盖层（直接在iframe内）
          const overlay = iframeDocument.createElement('div');
          overlay.className = 'hover-overlay';

          // 使用getBoundingClientRect获取相对于iframe视口的精确位置
          const rect = targetElement.getBoundingClientRect();
          overlay.style.cssText = `
            position: absolute !important;
            top: ${rect.top}px !important;
            left: ${rect.left}px !important;
            width: ${rect.width}px !important;
            height: ${rect.height}px !important;
            background: rgba(14, 165, 233, 0.1) !important;
            border: 2px dashed rgb(14, 165, 233) !important;
            border-radius: 0 8px 8px 0 !important;
            padding: 12px !important;
            z-index: 999999 !important;
            pointer-events: none !important;
            box-sizing: border-box !important;
          `;

          // 添加标签
          const label = iframeDocument.createElement('span');
          // 在iframe内部实现标签名转换
          const getTagDisplayName = (tagName: string): string => {
            switch (tagName.toLowerCase()) {
              case "h1": return "Heading 1";
              case "h2": return "Heading 2";
              case "h3": return "Heading 3";
              case "h4": return "Heading 4";
              case "h5": return "Heading 5";
              case "h6": return "Heading 6";
              case "p": return "Text Paragraph";
              case "span": return "Inline Text";
              case "button": return "Button";
              case "input": return "Input Field";
              case "select": return "Select Dropdown";
              case "textarea": return "Text Area";
              case "form": return "Form";
              case "div": return "Block";
              case "a": return "Link";
              case "img": return "Image";
              case "ul": return "Unordered List";
              case "ol": return "Ordered List";
              case "li": return "List Item";
              default: return tagName.charAt(0).toUpperCase() + tagName.slice(1);
            }
          };
          label.textContent = getTagDisplayName(targetElement.tagName);
          label.style.cssText = `
            position: absolute !important;
            top: -28px !important;
            left: 0 !important;
            background: rgb(14, 165, 233) !important;
            color: white !important;
            padding: 2px 8px !important;
            border-radius: 4px 4px 0 0 !important;
            font-size: 12px !important;
            font-family: system-ui, -apple-system, sans-serif !important;
            line-height: 1.2 !important;
            white-space: nowrap !important;
            z-index: 999999 !important;
            pointer-events: none !important;
          `;

          overlay.appendChild(label);
          iframeDocument.body.appendChild(overlay);

          setHoveredElement(targetElement);
          targetElement.classList.add("hovered-element");
        } else {
          return setHoveredElement(null);
        }
      }
    }
  };
  const handleMouseOut = () => {
    // 清理iframe内的覆盖层
    if (iframeRef?.current?.contentDocument) {
      const existingOverlay = iframeRef.current.contentDocument.querySelector('.hover-overlay');
      existingOverlay?.remove();
    }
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
        // 清理事件监听器
        iframeDocument.removeEventListener("mouseover", handleMouseOver);
        iframeDocument.removeEventListener("mouseout", handleMouseOut);
        iframeDocument.removeEventListener("click", handleClick);
        // 清理覆盖层
        const existingOverlay = iframeDocument.querySelector('.hover-overlay');
        existingOverlay?.remove();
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
  }, [iframeRef, isEditableModeEnabled, mode, html]); // 添加html依赖，确保HTML变化时重新绑定事件监听器

  // PPT模式的编辑模式设置
  useEffect(() => {
    if (iframeRef?.current && mode === "ppt") {
      setupEditMode();
    }
  }, [isEditMode, mode]);

  // 滚动控制（PPT/UI）：AI 生成过程中内容变更时跟随到底部
  useEffect(() => {
    if (!isManualRefresh.current) {
      if (prevHtml.current !== html && isAiWorking) {
        // 立即滚动，无延迟
        scrollToBottom();
      }
    }
    prevHtml.current = html;
  }, [isAiWorking, html, mode]);

  const selectedElementForUI = useMemo(() => {
    if (mode !== "ui" || !isEditableModeEnabled) return null;
    if (!hoveredElement) return null;
    return hoveredElement;
  }, [hoveredElement, isEditableModeEnabled, mode]);

  // iframe加载处理
  const handleIframeLoad = () => {
    if (iframeRef?.current?.contentWindow?.document?.body) {
      const iframeWindow = iframeRef.current.contentWindow as Window;
      const iframeDocument = iframeWindow.document;
      if (mode === "ppt") {
        setupEditMode();
        // 直接滚动到底部，无动画
        const docEl = iframeDocument.documentElement;
        const bodyEl = iframeDocument.body;
        const targetHeight = Math.max(docEl?.scrollHeight || 0, bodyEl?.scrollHeight || 0);
        if (docEl) docEl.scrollTop = targetHeight;
        if (bodyEl) (bodyEl as any).scrollTop = targetHeight;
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

  return (
    <div
      ref={ref}
      className={classNames(
        "w-full border-l border-border h-full relative z-0 flex items-center justify-center",
        {
          "lg:p-4": currentTab !== "preview" && mode === "ui",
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

      
      {/* UI模式的元素选择指示器现在在iframe内部渲染 */}

      {/* PPT模式的编辑模式指示器 */}
      {mode === "ppt" && isEditMode && (
        <div className="absolute top-3 left-3 bg-blue-500 text-white text-xs px-2 py-1 rounded-md flex items-center gap-1 z-20">
          <TbPointer />
          编辑模式
        </div>
      )}
      
      {/* PPT模式的快捷键提示 */}
      {mode === "ppt" && showShortcuts && isEditMode && (
        <div className="absolute bottom-16 lg:bottom-20 right-3 lg:right-5 bg-popover text-popover-foreground text-xs px-3 py-2 rounded-md z-20 max-w-xs">
          <div className="font-semibold mb-2">快捷键:</div>
          <div className="grid grid-cols-1 gap-1">
            <div>Ctrl+B: 加粗</div>
            <div>Ctrl+I: 斜体</div>
            <div>Ctrl+U: 下划线</div>
            <div>Ctrl+Z: 撤销</div>
          </div>
        </div>
      )}

      <iframe
        id="preview-iframe"
        ref={iframeRef}
        title="output"
        className={classNames(
          "w-full select-none transition-all duration-200 bg-background h-full",
          {
            "pointer-events-none": isResizing || isAiWorking,
            "cursor-text": mode === "ppt" && isEditMode && !isResizing && !isAiWorking,
            "lg:max-w-md lg:mx-auto lg:!rounded-[42px] lg:border-[8px] lg:border-border lg:shadow-2xl lg:h-[80dvh] lg:max-h-[996px]":
              device === "mobile" && mode === "ui",
            "lg:border-[8px] lg:border-border lg:shadow-2xl lg:rounded-[24px]":
              currentTab !== "preview" && device === "desktop" && mode === "ui",
          }
        )}
        src={mode === "ui" && blobUrl ? blobUrl : undefined}
        srcDoc={
          !isClient ? undefined :
          mode === "ppt" ? pptSrcDoc :
          (blobUrl ? undefined : processHtmlForIframe(html, baseUrl))
        }
        onLoad={handleIframeLoad}
      />

      {/* PPT模式的控制按钮 */}
      {mode === "ppt" && (
        <div className="absolute bottom-3 lg:bottom-5 right-3 lg:right-5 flex gap-2 z-20">
          <button
            className={classNames(
              "shadow-md text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border transition-all duration-100 cursor-pointer",
              {
                "bg-blue-600 border-blue-500 hover:bg-blue-700 text-white": isEditMode,
                "bg-card border-border hover:brightness-150 text-card-foreground": !isEditMode,
              }
            )}
            onClick={toggleEditMode}
          >
            {isEditMode ? <TbEye /> : <TbEdit />}
            {isEditMode ? "预览" : "编辑"}
          </button>
          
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
          
          <button
            className="bg-card shadow-md text-card-foreground text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border border-border hover:brightness-150 transition-all duration-100 cursor-pointer"
            onClick={handleRefreshIframe}
          >
            <TbReload />
            刷新
          </button>
        </div>
      )}
      
      {/* PPT模式的富文本工具栏 */}
      {mode === "ppt" && isEditMode && (
        <div
          style={{
            position: 'absolute',
            top: '10px',
            left: '50%',
            transform: 'translateX(-50%)',
            zIndex: 50,
            background: 'rgba(30,41,59,0.98)',
            borderRadius: 8,
            boxShadow: '0 2px 8px rgba(0,0,0,0.15)',
            padding: '6px 10px',
            display: 'flex',
            gap: 8,
            alignItems: 'center',
            color: 'white',
            fontSize: 18,
            transition: 'opacity 0.2s',
          }}
        >
          <button title="加粗" onMouseDown={e => { e.preventDefault(); execCommand('bold'); }} style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}><TbBold /></button>
          <button title="斜体" onMouseDown={e => { e.preventDefault(); execCommand('italic'); }} style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}><TbItalic /></button>
          <button title="下划线" onMouseDown={e => { e.preventDefault(); execCommand('underline'); }} style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}><TbUnderline /></button>
          <button title="标红" onMouseDown={e => { e.preventDefault(); execCommand('foreColor', 'red'); }} style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}><TbPalette /></button>
          <button title="撤销" onMouseDown={e => { e.preventDefault(); execCommand('undo'); }} style={{background:'none',border:'none',color:'inherit',cursor:'pointer'}}>&#x21B6;</button>
        </div>
      )}
    </div>
  );
};