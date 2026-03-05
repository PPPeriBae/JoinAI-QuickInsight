"use client";
import React, { useMemo, useState, useRef, useEffect, useCallback } from "react";
import classNames from "classnames";
import { toast } from "sonner";
import { TbSun, TbMoon } from "react-icons/tb";
import { Download } from "lucide-react";
import html2canvas from "html2canvas";
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from "@/components/ui/tooltip";
import { defaultHTML } from "@/lib/consts";

// API基础URL - 用于后端API调用
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/agentV2/general-agent/vibe-coding/backend';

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

// 这个简单的HTML字符串将在服务器端和客户端首次渲染时使用，以保证一致性。
const EMPTY_IFRAME_CONTENT = `<!DOCTYPE html><html><head></head><body></body></html>`;

// Report 模式 iframe 操作接口（用于流式渲染）
export interface ReportIframeHandle {
  initializeReportIframe: (baseUrl?: string) => void;
  updateIframeContent: (accumulatedContent: string) => void; // 使用累积的完整内容更新 iframe（避免不完整 HTML 片段解析问题）
  setIframeTitle: (title: string) => void;
  isIframeReady: () => boolean;
  writeFullHtmlToIframe: (html: string) => void; // 写入完整 HTML（用于加载历史报告或生成完成后）
  replaceImagePlaceholder: (placeholderId: number, realUrl: string, alt?: string) => void; // V3 新增：替换图片占位符
  removeImagePlaceholder: (placeholderId: number) => void; // V3 新增：移除失败的图片占位符
  replaceAppPlaceholder: (iframeTemplate: string) => void; // V3 新增：替换交互式应用占位符
  removeAppPlaceholder: () => void; // V3 新增：移除交互式应用占位符
}

export const Preview = ({
  html,
  isResizing,
  isAiWorking,
  ref,
  device,
  currentTab,
  iframeRef,
  onReportIframeReady,
  query,
}: {
  html: string;
  isResizing: boolean;
  isAiWorking: boolean;
  ref: React.RefObject<HTMLDivElement | null>;
  iframeRef?: React.RefObject<HTMLIFrameElement | null>;
  device: "desktop" | "mobile";
  currentTab: string;
  onReportIframeReady?: (handle: ReportIframeHandle) => void;
  query?: string;
}) => {
  const [isMounted, setIsMounted] = useState(false);

  // 使用useState和useEffect确保baseUrl只在客户端设置，避免hydration mismatch
  const [baseUrl, setBaseUrl] = useState('');
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    // 只在客户端执行
    setIsClient(true);
    const url = getBaseUrl();
    setBaseUrl(url);
  }, []);

  useEffect(() => {
    setIsMounted(true);
  }, []);

  const lastScrollTop = useRef(0);

  // Report 主题状态：'dark' | 'light'（默认浅色主题）
  const [reportTheme, setReportTheme] = useState<'dark' | 'light'>('light');
  const isManualRefresh = useRef(false);
  const prevHtml = useRef('');  // 初始化为空字符串，确保首次加载时能触发 writeFullHtmlToIframe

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
  <script src="libs/js/lucide.min.js"><\/script>
  <style>
    /* 图片容器样式（用于"拉黑"按钮） */
    .image-wrapper {
      position: relative;
      display: inline-block;
      max-width: 100%;
    }

    .image-wrapper img {
      display: block;
      max-width: 100%;
      height: auto;
    }

    /* "拉黑"按钮样式 - 已隐藏（后端自动检测防盗链，搜索失败时直接不显示图片） */
    .blacklist-btn {
      display: none;
    }
  </style>
</head>
<body>
  <div id="report-content-container"></div>
</body>
</html>`);
    doc.close();

    isReportIframeInitializedRef.current = true;
  }, [baseUrl, iframeRef]);

  // Report 模式：更新 iframe 内容（全量替换 + 占位符检测）
  const updateIframeContent = useCallback((accumulatedContent: string) => {
    if (!iframeRef?.current?.contentDocument) {
      console.warn('[Report-Iframe] 无法更新内容：iframe 不可用');
      return;
    }

    const doc = iframeRef.current.contentDocument;
    const container = doc.getElementById('report-content-container');
    if (!container) {
      console.warn('[Report-Iframe] 未找到 report-content-container');
      return;
    }

    // 检测是否有未闭合的表格
    const tableOpens = (accumulatedContent.match(/<table[^>]*>/g) || []).length;
    const tableCloses = (accumulatedContent.match(/<\/table>/g) || []).length;
    const hasUnclosedTable = tableOpens > tableCloses;

    // 检测是否有未闭合的卡片
    const cardPattern = /<div\s+class="simple-block"[^>]*>/g;
    const cardMatches = accumulatedContent.match(cardPattern);
    let hasUnclosedCard = false;

    if (cardMatches) {
      // 从最后一个卡片开始位置检测是否闭合
      const lastCardIndex = accumulatedContent.lastIndexOf(cardMatches[cardMatches.length - 1]);
      const contentAfterLastCard = accumulatedContent.slice(lastCardIndex);
      const divsAfter = (contentAfterLastCard.match(/<div/g) || []).length;
      const closeDivsAfter = (contentAfterLastCard.match(/<\/div>/g) || []).length;
      hasUnclosedCard = divsAfter > closeDivsAfter;
    }

    // 检测是否需要占位符
    const needsPlaceholder = hasUnclosedTable || hasUnclosedCard;
    const placeholderType = hasUnclosedTable ? 'table' : 'card';

    // 检查 DOM 中是否已有占位符
    const existingPlaceholder = container.querySelector('.placeholder-skeleton');

    if (needsPlaceholder) {
      // 需要占位符
      if (!existingPlaceholder) {
        // 占位符不存在，需要创建
        // 找到未完成元素的开始位置
        let cutIndex = -1;
        if (hasUnclosedTable) {
          cutIndex = accumulatedContent.lastIndexOf('<table');
        } else if (hasUnclosedCard) {
          const cardPattern = /<div\s+class="simple-block"[^>]*>/g;
          let match;
          while ((match = cardPattern.exec(accumulatedContent)) !== null) {
            cutIndex = match.index;
          }
        }

        if (cutIndex !== -1) {
          // 截取已完成的内容
          const completedContent = accumulatedContent.substring(0, cutIndex);
          // 创建占位符
          const placeholderHtml = `<div class="placeholder-skeleton placeholder-${placeholderType}"></div>`;
          // 设置内容
          container.innerHTML = completedContent + placeholderHtml;
        }
      }
      // 如果占位符已存在，不做任何操作，保持占位符 DOM 不变
    } else {
      // 不需要占位符，全量替换（会移除占位符）
      container.innerHTML = accumulatedContent;
    }

    // 触发 lucide 图标渲染
    const win = iframeRef.current.contentWindow as any;
    if (win?.lucide?.createIcons) {
      win.lucide.createIcons();
    }

    // 滚动到底部
    win?.scrollTo(0, doc.body.scrollHeight);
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
  }, [iframeRef]);

  // V3 新增：替换 iframe 中的图片占位符
  const replaceImagePlaceholder = useCallback((placeholderId: number, realUrl: string, alt?: string) => {
    if (!iframeRef?.current?.contentDocument) {
      console.warn('[Report-Iframe] replaceImagePlaceholder: iframe 不可用');
      return;
    }

    const doc = iframeRef.current.contentDocument;
    let replaced = false;
    let targetImg: HTMLImageElement | null = null;

    // 方式1: 优先通过 data-placeholder-id 查找（V3新增的loading占位图）
    const imgByDataId = doc.querySelector(`img[data-placeholder-id="${placeholderId}"]`) as HTMLImageElement;
    if (imgByDataId) {
      imgByDataId.setAttribute('src', realUrl);
      if (alt) {
        imgByDataId.setAttribute('alt', alt);

        // 同时更新紧邻的 <p class="img-caption">（保持一致性）
        const nextElement = imgByDataId.nextElementSibling;
        if (nextElement && nextElement.classList.contains('img-caption')) {
          nextElement.textContent = alt;
          console.log(`[Report-Iframe] 图片${placeholderId}的img-caption已更新: ${alt.substring(0, 30)}...`);
        }
      }
      // 移除 data-placeholder-id 属性（已替换完成）
      imgByDataId.removeAttribute('data-placeholder-id');
      imgByDataId.classList.remove('img-loading', 'img-placeholder');
      targetImg = imgByDataId;
      replaced = true;
      console.log(`[Report-Iframe] 图片${placeholderId}已替换(data-id): ${realUrl.substring(0, 50)}...`);
    }

    // 方式2: 兼容旧方式，通过 src 中的占位符字符串查找
    if (!replaced) {
      const images = doc.querySelectorAll('img');
      images.forEach((img) => {
        const src = img.getAttribute('src') || '';
        // 匹配 IMAGE_PLACEHOLDER_X 或各种拼写变体
        const pattern = new RegExp(`IMAGE_P[LA]*CE?H?O?L?DER_${placeholderId}`, 'i');
        if (pattern.test(src)) {
          img.setAttribute('src', realUrl);
          if (alt) {
            img.setAttribute('alt', alt);

            // 同时更新紧邻的 <p class="img-caption">（保持一致性）
            const nextElement = img.nextElementSibling;
            if (nextElement && nextElement.classList.contains('img-caption')) {
              nextElement.textContent = alt;
              console.log(`[Report-Iframe] 图片${placeholderId}的img-caption已更新: ${alt.substring(0, 30)}...`);
            }
          }
          img.classList.remove('img-loading', 'img-placeholder');
          targetImg = img as HTMLImageElement;
          replaced = true;
          console.log(`[Report-Iframe] 图片${placeholderId}已替换(src): ${realUrl.substring(0, 50)}...`);
        }
      });
    }

    // V3.1 新增：为图片添加"拉黑"按钮（开发测试阶段）
    if (replaced && targetImg) {
      // 检查图片是否已经被包裹（避免重复包裹）
      if (!targetImg.parentElement?.classList.contains('image-wrapper')) {
        // 创建包裹容器
        const wrapper = doc.createElement('div');
        wrapper.className = 'image-wrapper';

        // 创建"拉黑"按钮
        const blacklistBtn = doc.createElement('button');
        blacklistBtn.className = 'blacklist-btn';
        blacklistBtn.textContent = '慎点！仅用于添加防盗链黑名单';
        blacklistBtn.setAttribute('data-image-url', realUrl);
        blacklistBtn.setAttribute('title', '将此图片域名加入防盗链黑名单');

        // 将图片包裹在容器中
        targetImg.parentNode?.insertBefore(wrapper, targetImg);
        wrapper.appendChild(targetImg);
        wrapper.appendChild(blacklistBtn);

        console.log(`[Report-Iframe] 图片${placeholderId}已添加"拉黑"按钮`);
      }
    }

    if (!replaced) {
      console.warn(`[Report-Iframe] 未找到占位符图片 ${placeholderId}`);
    }
  }, [iframeRef]);

  // V3 新增：移除 iframe 中失败的图片占位符及其描述
  const removeImagePlaceholder = useCallback((placeholderId: number) => {
    if (!iframeRef?.current?.contentDocument) {
      console.warn('[Report-Iframe] removeImagePlaceholder: iframe 不可用');
      return;
    }

    const doc = iframeRef.current.contentDocument;
    let removed = false;

    // 方式1: 优先通过 data-placeholder-id 查找（V3新增的loading占位图）
    const imgByDataId = doc.querySelector(`img[data-placeholder-id="${placeholderId}"]`) as HTMLImageElement;
    if (imgByDataId) {
      // 移除紧邻的 <p class="img-caption">
      const nextElement = imgByDataId.nextElementSibling;
      if (nextElement && nextElement.classList.contains('img-caption')) {
        nextElement.remove();
        console.log(`[Report-Iframe] 图片${placeholderId}的img-caption已移除`);
      }
      // 移除图片
      imgByDataId.remove();
      removed = true;
      console.log(`[Report-Iframe] 图片${placeholderId}已移除(data-id)`);
    }

    // 方式2: 兼容旧方式，通过 src 中的占位符字符串查找
    if (!removed) {
      const images = doc.querySelectorAll('img');
      images.forEach((img) => {
        const src = img.getAttribute('src') || '';
        // 匹配 IMAGE_PLACEHOLDER_X 或各种拼写变体
        const pattern = new RegExp(`IMAGE_P[LA]*CE?H?O?L?DER_${placeholderId}`, 'i');
        if (pattern.test(src)) {
          // 移除紧邻的 <p class="img-caption">
          const nextElement = img.nextElementSibling;
          if (nextElement && nextElement.classList.contains('img-caption')) {
            nextElement.remove();
            console.log(`[Report-Iframe] 图片${placeholderId}的img-caption已移除`);
          }
          // 移除图片
          img.remove();
          removed = true;
          console.log(`[Report-Iframe] 图片${placeholderId}已移除(src)`);
        }
      });
    }

    if (!removed) {
      console.warn(`[Report-Iframe] 未找到占位符图片 ${placeholderId}`);
    }
  }, [iframeRef]);

  // V3 新增：替换交互式应用占位符
  const replaceAppPlaceholder = useCallback((iframeTemplate: string) => {
    if (!iframeRef?.current?.contentDocument) {
      console.warn('[Report-Iframe] replaceAppPlaceholder: iframe 不可用');
      return;
    }

    const doc = iframeRef.current.contentDocument;
    const placeholder = doc.getElementById('APP_PLACEHOLDER');
    
    if (placeholder) {
      // 创建临时容器来解析 iframe 模板
      const tempDiv = doc.createElement('div');
      tempDiv.innerHTML = iframeTemplate;
      
      // 替换占位符为实际内容
      placeholder.replaceWith(...Array.from(tempDiv.childNodes));
      console.log('[Report-Iframe] 交互式应用占位符已替换为 iframe');
    } else {
      console.warn('[Report-Iframe] 未找到 APP_PLACEHOLDER');
    }
  }, [iframeRef]);

  // V3 新增：移除交互式应用占位符
  const removeAppPlaceholder = useCallback(() => {
    if (!iframeRef?.current?.contentDocument) {
      console.warn('[Report-Iframe] removeAppPlaceholder: iframe 不可用');
      return;
    }

    const doc = iframeRef.current.contentDocument;
    const placeholder = doc.getElementById('APP_PLACEHOLDER');
    
    if (placeholder) {
      placeholder.remove();
      console.log('[Report-Iframe] 交互式应用占位符已移除');
    } else {
      console.warn('[Report-Iframe] 未找到 APP_PLACEHOLDER');
    }
  }, [iframeRef]);

  // Report模式：通知父组件 iframe 操作接口已就绪
  useEffect(() => {
    if (isMounted && onReportIframeReady) {
      onReportIframeReady({
        initializeReportIframe,
        updateIframeContent,
        setIframeTitle,
        isIframeReady,
        writeFullHtmlToIframe,
        replaceImagePlaceholder,
        removeImagePlaceholder,
        replaceAppPlaceholder,
        removeAppPlaceholder,
      });
    }
  }, [isMounted, onReportIframeReady, initializeReportIframe, updateIframeContent, setIframeTitle, isIframeReady, writeFullHtmlToIframe, replaceImagePlaceholder, removeImagePlaceholder, replaceAppPlaceholder, removeAppPlaceholder]);

  // 监听 html prop 变化，非 AI 生成时更新 iframe（用于首次加载、检查点切换、手动编辑等场景）
  useEffect(() => {
    // 只有在以下条件都满足时才更新 iframe：
    // 1. 不是 AI 生成中（避免干扰流式渲染）
    // 2. html 有内容
    // 3. html 发生了变化（与上次不同）
    if (!isAiWorking && html && html !== prevHtml.current) {
      writeFullHtmlToIframe(html);
      prevHtml.current = html;
    }
  }, [html, isAiWorking, writeFullHtmlToIframe]);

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

  // 等待所有图片加载完成
  const waitForImages = (doc: Document): Promise<void> => {
    const images = Array.from(doc.querySelectorAll('img'));
    const promises = images.map((img) => {
      if (img.complete && img.naturalWidth > 0) {
        return Promise.resolve();
      }
      return new Promise<void>((resolve, reject) => {
        img.onload = () => resolve();
        img.onerror = () => {
          console.warn('图片加载失败:', img.src);
          resolve(); // 即使失败也继续，不阻塞整个流程
        };
        // 设置超时，避免无限等待
        setTimeout(() => {
          console.warn('图片加载超时:', img.src);
          resolve();
        }, 5000);
      });
    });
    return Promise.all(promises).then(() => {});
  };

  // 保存为长图函数
  const saveAsLongImage = async () => {
    if (!iframeRef?.current?.contentDocument) {
      toast.error('无法获取报告内容');
      return;
    }

    try {
      toast.info('正在生成长图，请稍候...');

      const doc = iframeRef.current.contentDocument;
      const body = doc.body;

      // ========== 步骤 1：临时移除 .image-container 包裹 ==========
      const containerInfo: Array<{
        container: HTMLElement;
        parent: Node;
        nextSibling: Node | null;
        img: HTMLImageElement;
      }> = [];

      doc.querySelectorAll('.image-container').forEach((container) => {
        const img = container.querySelector('img');
        if (img && container.parentNode) {
          // 保存容器信息
          containerInfo.push({
            container: container as HTMLElement,
            parent: container.parentNode,
            nextSibling: container.nextSibling,
            img: img as HTMLImageElement,
          });

          // 将图片移出容器，插入到容器的位置
          container.parentNode.insertBefore(img, container);
          container.remove();
        }
      });

      console.log(`[SaveLongImage] 临时移除了 ${containerInfo.length} 个 .image-container 容器`);

      // ========== 步骤 1.5：临时隐藏闪应用元素 ==========
      // 需要同时处理两种情况：
      // 1. 占位符还在（#APP_PLACEHOLDER）
      // 2. 已替换为实际应用（#app-section）
      const appPlaceholder = doc.getElementById('APP_PLACEHOLDER');
      const appSection = doc.getElementById('app-section');
      let originalAppPlaceholderDisplay: string | null = null;
      let originalAppSectionDisplay: string | null = null;

      if (appPlaceholder) {
        // 保存并隐藏占位符
        originalAppPlaceholderDisplay = (appPlaceholder as HTMLElement).style.display;
        (appPlaceholder as HTMLElement).style.display = 'none';
        console.log('[SaveLongImage] 临时隐藏了闪应用占位符');
      }

      if (appSection) {
        // 保存并隐藏已替换的闪应用
        originalAppSectionDisplay = (appSection as HTMLElement).style.display;
        (appSection as HTMLElement).style.display = 'none';
        console.log('[SaveLongImage] 临时隐藏了闪应用section');
      }

      // ========== 步骤 2：等待所有图片加载完成 ==========
      // 注意：图片 URL 已经是代理 URL（后端返回的），不需要再替换
      await waitForImages(doc);
      console.log('[SaveLongImage] 所有图片加载完成');

      // ========== 步骤 3：捕获 ==========
      const canvas = await html2canvas(body, {
        scrollY: 0,                    // 从顶部开始
        scrollX: 0,                    // 从左侧开始
        windowHeight: body.scrollHeight, // 捕获完整高度（长图）
        windowWidth: body.scrollWidth,   // 使用实际渲染宽度（自动适配电脑端/手机端）
        useCORS: true,                 // 允许跨域图片
        allowTaint: true,              // 允许污染的 canvas
        backgroundColor: reportTheme === 'dark' ? '#000000' : '#f8fafc', // 根据主题设置背景色
        scale: 2,                      // 2倍分辨率，提高清晰度
      });

      console.log('[SaveLongImage] html2canvas 捕获完成');

      // ========== 步骤 4：恢复原始状态 ==========
      // 恢复 .image-container 包裹
      containerInfo.forEach((info) => {
        if (info.nextSibling) {
          info.parent.insertBefore(info.container, info.nextSibling);
        } else {
          info.parent.appendChild(info.container);
        }
        info.container.appendChild(info.img);

        // 清除图片可能被添加的内联样式，让CSS样式重新生效
        info.img.removeAttribute('style');
      });

      console.log('[SaveLongImage] 恢复原始状态完成');

      // 恢复闪应用元素显示
      if (appPlaceholder && originalAppPlaceholderDisplay !== null) {
        (appPlaceholder as HTMLElement).style.display = originalAppPlaceholderDisplay;
        console.log('[SaveLongImage] 恢复闪应用占位符显示');
      }

      if (appSection && originalAppSectionDisplay !== null) {
        (appSection as HTMLElement).style.display = originalAppSectionDisplay;
        console.log('[SaveLongImage] 恢复闪应用section显示');
      }

      // ========== 步骤 5：下载长图 ==========
      canvas.toBlob((blob) => {
        if (blob) {
          const url = URL.createObjectURL(blob);
          const a = document.createElement('a');
          a.href = url;

          // 清理文件名中的特殊字符
          const sanitizedQuery = query
            ? query.replace(/[/\\:*?"<>|]/g, '_').replace(/\.(pdf|docx?|markdown|md|txt|pptx?|xlsx?|csv|rtf)$/i, '')
            : 'report';
          a.download = `${sanitizedQuery}.jpg`;

          a.click();
          URL.revokeObjectURL(url);
          toast.success('长图已保存');
        } else {
          toast.error('生成长图失败');
        }
      }, 'image/jpeg', 0.95); // JPG 格式，质量 95%
    } catch (error) {
      console.error('保存长图失败:', error);
      toast.error('保存长图失败，请重试');
    }
  };



  // iframe加载处理 (Report模式专用)
  const handleIframeLoad = () => {
    if (iframeRef?.current?.contentWindow?.document?.body) {
      const iframeWindow = iframeRef.current.contentWindow as Window;
      const iframeDoc = iframeRef.current.contentDocument;

      // 首次加载：如果 iframe 未初始化且有 html 内容，写入内容
      if (iframeDoc && !isReportIframeInitializedRef.current && html && !isAiWorking) {
        writeFullHtmlToIframe(html);
        prevHtml.current = html;
        return;
      }

      // Report 模式滚动逻辑
      const isHtmlChanged = prevHtml.current !== html;

      if (isAiWorking) {
        // 场景1：AI 生成 - 滚动到底部
        scrollToBottom();
      } else if (isManualRefresh.current) {
        // 场景2：手动刷新 - 恢复位置
        setTimeout(() => {
          try {
            iframeWindow.scrollTo(0, lastScrollTop.current);
          } catch (e) { /* ignore */ }
          isManualRefresh.current = false;
        }, 100);
      } else if (isHtmlChanged && lastScrollTop.current > 0) {
        // 场景3：编辑导致的内容变化 - 恢复位置
        setTimeout(() => {
          try {
            iframeWindow.scrollTo(0, lastScrollTop.current);
          } catch (e) { /* ignore */ }
        }, 100);
      }
      // 场景4：初始化 - 保持顶部（不做任何操作）

      // 更新 prevHtml
      prevHtml.current = html;

      // 添加滚动事件监听，实时记录滚动位置（供编辑后恢复使用）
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

      // 拦截所有 <a> 跳转，仅替换 iframe 内右侧 preview 的页面内容为“返回”按钮页
      const iframeDocument = iframeWindow.document;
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

          // 排除 target="_blank" 的链接（如引用链接），允许在新标签页打开
          if (anchor.target === '_blank') {
            return;
          }

          // 拦截其他 a 标签的默认跳转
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
  
  // Report 模式：完全不使用 srcDoc，所有内容通过 document.write() 直接操作 DOM
  // 始终返回 undefined，避免 srcDoc 变化导致 iframe 重新加载
  const finalSrcDoc = useMemo(() => {
    // Report 模式始终返回 undefined，由 document.write() 直接操作 DOM
    return undefined;
  }, []);

  

  return (
    <div
      ref={ref}
      className={classNames(
        "w-full border-l border-border h-full relative z-0 flex items-center justify-center",
        isMounted && {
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
      <iframe
        id="preview-iframe"
        ref={iframeRef}
        title="output"
        className={classNames(
          "w-full select-none transition-all duration-200 bg-background h-full",
          isMounted && {
            "pointer-events-none": isResizing || isAiWorking,
            // 移动设备样式
            "lg:max-w-md lg:mx-auto lg:!rounded-[42px] lg:border-[8px] lg:border-border lg:shadow-2xl lg:h-[80dvh] lg:max-h-[996px]":
              device === "mobile",
            // 桌面设备样式
            "lg:border-[8px] lg:border-border lg:shadow-2xl lg:rounded-[24px]":
              currentTab !== "preview" && device === "desktop",
          }
        )}
        srcDoc={finalSrcDoc}
        onLoad={handleIframeLoad}
      />

      {/* Report 模式工具栏 - 主题切换按钮 + 保存长图按钮 */}
      {(() => {
        // 判断是否有真实内容（不是欢迎页面）
        const hasRealContent = html && html !== defaultHTML;
        // 按钮是否可用（有真实内容且不在生成中）
        const isButtonEnabled = hasRealContent && !isAiWorking;

        // 只有在有真实内容时才显示按钮
        if (!hasRealContent) return null;

        return (
          <div className="absolute bottom-3 lg:bottom-5 right-3 lg:right-5 flex gap-2 z-20">
            <TooltipProvider>
              {/* 保存长图按钮 */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    disabled={!isButtonEnabled}
                    className={classNames(
                      "bg-card shadow-md text-card-foreground text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border border-border transition-all duration-100",
                      {
                        "hover:brightness-150 cursor-pointer": isButtonEnabled,
                        "opacity-50 cursor-not-allowed": !isButtonEnabled,
                      }
                    )}
                    onClick={isButtonEnabled ? saveAsLongImage : undefined}
                  >
                    <Download className="w-4 h-4" />
                    保存长图
                  </button>
                </TooltipTrigger>
                <TooltipContent align="end" className="bg-popover text-xs text-popover-foreground py-1 px-2 rounded-md -translate-y-0.5">
                  <p>{isButtonEnabled ? '保存为 JPG 长图' : 'AI 生成中，请稍候...'}</p>
                </TooltipContent>
              </Tooltip>

              {/* 主题切换按钮 */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <button
                    disabled={!isButtonEnabled}
                    className={classNames(
                      "bg-card shadow-md text-card-foreground text-xs lg:text-sm font-medium py-2 px-3 lg:px-4 rounded-lg flex items-center gap-2 border border-border transition-all duration-100",
                      {
                        "hover:brightness-150 cursor-pointer": isButtonEnabled,
                        "opacity-50 cursor-not-allowed": !isButtonEnabled,
                      }
                    )}
                    onClick={isButtonEnabled ? toggleReportTheme : undefined}
                  >
                    {reportTheme === 'dark' ? <TbSun /> : <TbMoon />}
                    {reportTheme === 'dark' ? '浅色' : '深色'}
                  </button>
                </TooltipTrigger>
                <TooltipContent align="end" className="bg-popover text-xs text-popover-foreground py-1 px-2 rounded-md -translate-y-0.5">
                  <p>{isButtonEnabled ? `切换到${reportTheme === 'dark' ? '浅色' : '深色'}主题` : 'AI 生成中，请稍候...'}</p>
                </TooltipContent>
              </Tooltip>
            </TooltipProvider>
          </div>
        );
      })()}
    </div>
  );
};

export default Preview;