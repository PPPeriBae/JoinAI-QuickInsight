"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef, useMemo, useEffect ,useImperativeHandle, useCallback } from "react";
import classNames from "classnames";
import { toast } from "sonner";
import { useLocalStorage, useUpdateEffect } from "react-use";
import { ArrowUp, ChevronDown } from "lucide-react";
import { SquareMousePointer } from "lucide-react";
import { FaStopCircle } from "react-icons/fa";
import ProModal from "@/components/pro-modal";
import { Button } from "@/components/ui/button";
import { MODELS } from "@/lib/providers";
import { HtmlHistory, Model } from "@/types";
import { Settings } from "@/components/editor/ask-ai/settings";
import { ReImagine } from "@/components/editor/ask-ai/re-imagine";
import Loading from "@/components/loading";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";

import { X } from "lucide-react";
import { ReportIframeHandle } from "@/components/editor/preview";
import { API_BASE_URL, parseHttpError } from "@/lib/api-client";
import { showReportError, showErrorDetails } from "@/lib/error-handler";

// 骨架 HTML 模板（仅用于 Monaco 编辑器显示，实际 iframe 渲染在 preview 组件中）
const SKELETON_HTML = `<!DOCTYPE html>
<html lang="zh-CN" class="light">
<head>
  <meta charset="UTF-8">
  <title>报告生成中...</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="libs/css/report-components.css">
  <script src="libs/js/lucide.min.js"></script>
</head>
<body>
  <p style="text-align:center;color:#888;padding:40px;">正在生成报告，请稍候...</p>
</body>
</html>`;

// 获取基础URL用于iframe中的资源加载（与 preview 组件保持一致）
function getReportBaseUrl(): string {
  const basePath = process.env.NEXT_PUBLIC_REPORT_BASE_PATH || '/agentV2/general-agent/report';
  if (typeof window === 'undefined') {
    const baseUrl = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3012';
    const origin = baseUrl.replace(/\/agentV2\/.*$/, '') || 'http://localhost:3012';
    return `${origin}${basePath}/`;
  }
  return `${window.location.origin}${basePath}/`;
}

// V3 图片占位图：骨架屏效果（灰色背景 + 图片图标 + 微光动画）
// 注意：使用 encodeURIComponent 而不是 btoa，因为 btoa 不支持中文字符
const IMAGE_LOADING_PLACEHOLDER = "data:image/svg+xml," + encodeURIComponent(`
<svg width="400" height="200" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <linearGradient id="shimmer" x1="-100%" y1="0%" x2="100%" y2="0%">
      <stop offset="0%" style="stop-color:#f5f5f5">
        <animate attributeName="offset" values="-1;2" dur="2s" repeatCount="indefinite"/>
      </stop>
      <stop offset="50%" style="stop-color:#e8e8e8">
        <animate attributeName="offset" values="-0.5;2.5" dur="2s" repeatCount="indefinite"/>
      </stop>
      <stop offset="100%" style="stop-color:#f5f5f5">
        <animate attributeName="offset" values="0;3" dur="2s" repeatCount="indefinite"/>
      </stop>
    </linearGradient>
  </defs>
  <rect fill="#f5f5f5" width="100%" height="100%" rx="8"/>
  <rect fill="url(#shimmer)" width="100%" height="100%" rx="8" opacity="0.6"/>
  <g transform="translate(170, 70)">
    <rect x="0" y="0" width="60" height="45" rx="4" fill="#e0e0e0"/>
    <circle cx="15" cy="12" r="6" fill="#d0d0d0"/>
    <path d="M5 35 L15 25 L25 32 L40 18 L55 35 Z" fill="#d0d0d0"/>
  </g>
  <text x="200" y="145" text-anchor="middle" fill="#999" font-size="12" font-family="system-ui, sans-serif">Loading...</text>
</svg>
`.trim());

// 将 IMAGE_PLACEHOLDER_X 替换为 loading 占位图，并添加 data-placeholder-id 属性
function replaceImagePlaceholdersWithLoading(html: string): string {
  // 注意：使用非贪婪匹配 [^>]*? 确保正确匹配 img 标签内的 src 属性
  return html.replace(
    /<img(\s+[^>]*?)src=["']IMAGE_P[LA]*CE?H?O?L?DER_(\d+)["']([^>]*?)>/gi,
    (match, before, id, after) => {
      // 检查是否已有 data-placeholder-id
      if (before.includes('data-placeholder-id') || after.includes('data-placeholder-id')) {
        // 只替换 src，不重复添加 data-placeholder-id
        return `<img${before}src="${IMAGE_LOADING_PLACEHOLDER}"${after}>`;
      }
      return `<img${before}src="${IMAGE_LOADING_PLACEHOLDER}" data-placeholder-id="${id}"${after}>`;
    }
  );
}

// 组装完整 HTML 的辅助函数（用于导出和编辑）
function assembleFullHtml(title: string, bodyContent: string): string {
  const baseUrl = getReportBaseUrl();
  // 图片自适应脚本：检测被压缩的图片，包裹容器，添加点击放大功能 + 拉黑按钮
  const imageScript = `
<script>
(function() {
  // 等待 DOM 和图片加载完成
  function initImageContainers() {
    document.querySelectorAll('body img').forEach(function(img) {
      // 跳过已处理的图片（通过父容器或标记属性判断）
      if (img.parentElement && img.parentElement.classList.contains('image-container')) return;
      if (img.getAttribute('data-zoom-processed') === 'true') return;

      // 图片加载完成后检测是否需要放大功能
      function checkAndWrap() {
        // 再次检查，避免在异步加载期间被重复处理
        if (img.parentElement && img.parentElement.classList.contains('image-container')) return;
        if (img.parentElement && img.parentElement.classList.contains('image-wrapper-blacklist')) return;
        if (img.getAttribute('data-zoom-processed') === 'true') return;

        // 判断图片是否需要缩放（基于原始尺寸）
        // 1. 宽度超过容器限制（720px）
        var needsWidthScale = img.naturalWidth > 720;
        // 2. 高度超过限制（400px）- 长图
        var needsHeightScale = img.naturalHeight > 400;
        // 3. 高宽比 > 1.5 的长图
        var isLongImage = (img.naturalHeight / img.naturalWidth) > 1.5;

        // 需要缩放的图片：显示放大图标
        if (needsWidthScale || needsHeightScale || isLongImage) {
          // 标记为已处理
          img.setAttribute('data-zoom-processed', 'true');

          // 创建容器
          var container = document.createElement('div');
          container.className = 'image-container';
          img.parentNode.insertBefore(container, img);
          container.appendChild(img);

          // 点击切换展开/收起
          container.addEventListener('click', function(e) {
            // 如果点击的是"拉黑"按钮，不触发展开
            if (e.target.classList.contains('blacklist-btn')) return;
            this.classList.toggle('expanded');
          });

          // V3.1 新增：添加"拉黑"按钮（开发测试阶段）
          addBlacklistButton(container, img);
        } else {
          // 小图片：不需要缩放，只需要居中和"拉黑"按钮
          img.setAttribute('data-zoom-processed', 'true');

          // V3.1 新增：添加"拉黑"按钮（不显示放大图标）
          addBlacklistButtonWithWrapper(img);
        }
      }

      // 如果图片已加载，直接检测；否则等待加载
      if (img.complete && img.naturalWidth > 0) {
        checkAndWrap();
      } else {
        img.addEventListener('load', checkAndWrap);
      }
    });
  }

  // V3.1 新增：为图片添加"拉黑"按钮（在已有容器中）
  function addBlacklistButton(container, img) {
    // 检查是否已添加按钮
    if (container.querySelector('.blacklist-btn')) return;

    var blacklistBtn = document.createElement('button');
    blacklistBtn.className = 'blacklist-btn';
    blacklistBtn.textContent = '慎点！仅用于添加防盗链黑名单';
    blacklistBtn.setAttribute('data-image-url', img.src);
    blacklistBtn.setAttribute('title', '将此图片域名加入防盗链黑名单');

    // 阻止按钮点击事件冒泡到容器（避免触发图片放大）
    blacklistBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      var imageUrl = this.getAttribute('data-image-url');
      if (imageUrl) {
        // 发送消息到父窗口
        window.parent.postMessage({
          type: 'blacklist_image',
          url: imageUrl
        }, '*');

        // 按钮反馈
        this.textContent = '已添加到黑名单';
        this.style.background = 'rgba(107, 114, 128, 0.9)';
        this.disabled = true;
      }
    });

    container.appendChild(blacklistBtn);
  }

  // V3.1 新增：为图片添加"拉黑"按钮（创建新容器）
  function addBlacklistButtonWithWrapper(img) {
    // 检查是否已被包裹
    if (img.parentElement && img.parentElement.classList.contains('image-wrapper-blacklist')) return;

    var wrapper = document.createElement('div');
    wrapper.className = 'image-wrapper-blacklist';
    wrapper.style.position = 'relative';
    wrapper.style.display = 'block';  // ✅ 改为block，使margin: auto生效
    wrapper.style.maxWidth = 'min(720px, 100%)';  // ✅ 与.image-container一致
    wrapper.style.margin = '28px auto';  // ✅ 居中
    wrapper.style.borderRadius = '10px';  // ✅ 圆角

    img.parentNode.insertBefore(wrapper, img);
    wrapper.appendChild(img);

    var blacklistBtn = document.createElement('button');
    blacklistBtn.className = 'blacklist-btn';
    blacklistBtn.textContent = '慎点！仅用于添加防盗链黑名单';
    blacklistBtn.setAttribute('data-image-url', img.src);
    blacklistBtn.setAttribute('title', '将此图片域名加入防盗链黑名单');

    blacklistBtn.addEventListener('click', function(e) {
      e.stopPropagation();
      var imageUrl = this.getAttribute('data-image-url');
      if (imageUrl) {
        window.parent.postMessage({
          type: 'blacklist_image',
          url: imageUrl
        }, '*');

        this.textContent = '已添加到黑名单';
        this.style.background = 'rgba(107, 114, 128, 0.9)';
        this.disabled = true;
      }
    });

    wrapper.appendChild(blacklistBtn);
  }

  // DOM 加载完成后初始化
  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', initImageContainers);
  } else {
    initImageContainers();
  }

  // 监听动态添加的图片（流式渲染场景）
  var observer = new MutationObserver(function(mutations) {
    mutations.forEach(function(mutation) {
      mutation.addedNodes.forEach(function(node) {
        if (node.nodeName === 'IMG') {
          setTimeout(initImageContainers, 100);
        } else if (node.querySelectorAll) {
          var imgs = node.querySelectorAll('img');
          if (imgs.length > 0) {
            setTimeout(initImageContainers, 100);
          }
        }
      });
    });
  });
  observer.observe(document.body, { childList: true, subtree: true });
})();
</script>`;

  return `<!DOCTYPE html>
<html lang="zh-CN" class="light">
<head>
  <meta charset="UTF-8">
  <title>${title}</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <base href="${baseUrl}">
  <link rel="stylesheet" href="libs/css/report-components.css">
  <script src="libs/js/lucide.min.js"></script>
  <style>
    /* V3.1 新增："拉黑"按钮样式（放在右下角） */
    .blacklist-btn {
      position: absolute;
      bottom: 8px;
      right: 8px;
      padding: 6px 12px;
      background: rgba(220, 38, 38, 0.9);
      color: white;
      border: none;
      border-radius: 4px;
      font-size: 11px;
      font-weight: 500;
      cursor: pointer;
      opacity: 0;
      transition: opacity 0.2s ease, background 0.2s ease;
      z-index: 10;
      box-shadow: 0 2px 4px rgba(0, 0, 0, 0.2);
      white-space: nowrap;
      max-width: calc(100% - 16px);
    }

    .image-container:hover .blacklist-btn,
    .image-wrapper-blacklist:hover .blacklist-btn {
      opacity: 1;
    }

    .blacklist-btn:hover {
      background: rgba(185, 28, 28, 1);
    }

    .blacklist-btn:active {
      transform: scale(0.95);
    }
  </style>
</head>
<body>
${bodyContent}
${imageScript}
</body>
</html>`;
}

// HTML清理函数，用于处理AI响应中的额外文本
function cleanAIResponse(response: string): string {
  // 1. 尝试提取完整的HTML文档（最严格的匹配）
  const htmlMatch = response.match(/<!DOCTYPE html>[\s\S]*?<\/html>/);
  if (htmlMatch) {
    return htmlMatch[0];
  }

  // 2. 尝试提取HTML代码块
  const codeBlockMatch = response.match(/```html\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    return codeBlockMatch[1].trim();
  }

  // 3. 查找HTML开始位置，移除之前的所有内容
  const htmlStartIndex = response.indexOf('<!DOCTYPE html>');
  if (htmlStartIndex > 0) {
    const htmlPart = response.substring(htmlStartIndex);
    const htmlEndMatch = htmlPart.match(/<!DOCTYPE html>[\s\S]*?<\/html>/);
    if (htmlEndMatch) {
      return htmlEndMatch[0];
    }
  }

  // 4. 手动清理markdown标记
  let cleaned = response
    .replace(/^#.*$/gm, '') // 移除markdown标题
    .replace(/```html\s*/g, '') // 移除开始的代码块标记
    .replace(/```\s*$/gm, '') // 移除结束的代码块标记
    .replace(/^[\s\S]*?(?=<!DOCTYPE html>)/m, '') // 移除DOCTYPE之前的所有内容
    .trim();

  // 5. 如果清理后的内容以<!DOCTYPE开始，说明是有效的HTML
  if (cleaned.startsWith('<!DOCTYPE') || cleaned.startsWith('<html')) {
    return cleaned;
  }

  // 6. 最后的fallback，返回原始响应
  return response;
}

import { TooltipContent } from "@radix-ui/react-tooltip";
import { SelectedHtmlElement } from "./selected-html-element";
import { FollowUpTooltip } from "./follow-up-tooltip";
import { isTheSameHtml } from "@/lib/compare-html-diff";
import { History } from "@/components/editor/history";
import { FileUpload } from "@/components/editor/ask-ai/file-upload";
import { TaskCard, TaskItem, SSEEventType, SSEPayload, DEFAULT_TASKS, updateTasksByEvent, ReportOutline, SearchSource } from "@/components/task-card";
import { SourcesDialog } from "@/components/sources-dialog";
import { injectCitationCode } from "@/lib/iframe-citation";

export function AskAI({
  html,
  setHtml,
  onScrollToBottom,
  isAiWorking,
  setisAiWorking,
  isEditableModeEnabled = false,
  selectedElement,
  setSelectedElement,
  setIsEditableModeEnabled,
  onNewPrompt,
  onSuccess,
  htmlHistory = [],
  resetRef,
  onResetReportState,
  uploadedReportFile: uploadedReportFileProp,
  setUploadedReportFile: setUploadedReportFileProp,
  reportSessionId: reportSessionIdProp,
  setReportSessionId: setReportSessionIdProp,
  isDownloading: isDownloadingProp,
  setIsDownloading: setIsDownloadingProp,
  iframeRef,
  reportIframeHandle,
  onQueryChange,
}: {
  html: string;
  setHtml: (html: string) => void;
  onScrollToBottom: () => void;
  isAiWorking: boolean;
  onNewPrompt: (prompt: string) => void;
  htmlHistory?: HtmlHistory[];
  setisAiWorking: React.Dispatch<React.SetStateAction<boolean>>;
  onSuccess: (h: string, p: string, n?: number[][]) => void;
  isEditableModeEnabled: boolean;
  setIsEditableModeEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  selectedElement?: HTMLElement | null;
  setSelectedElement: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  resetRef?: React.RefObject<() => void>;
  onResetReportState?: () => void;
  uploadedReportFile?: File | null;
  setUploadedReportFile?: (file: File | null) => void;
  reportSessionId?: string | null;
  setReportSessionId?: (id: string | null) => void;
  isDownloading?: boolean;
  setIsDownloading?: (downloading: boolean) => void;
  iframeRef?: React.RefObject<HTMLIFrameElement | null>;
  reportIframeHandle?: ReportIframeHandle | null;
  onQueryChange?: (query: string) => void;
}) {
  const refThink = useRef<HTMLDivElement | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const [prompt, setPrompt] = useState("");
  const [hasAsked, setHasAsked] = useState(false);
  const [previousPrompt, setPreviousPrompt] = useState("");
  const [provider, setProvider] = useLocalStorage("provider", "auto");
  const [model, setModel] = useLocalStorage("model", "qwen3_coder");
  const [openProvider, setOpenProvider] = useState(false);
  const [providerError, setProviderError] = useState("");
  const [openProModal, setOpenProModal] = useState(false);
  const [think, setThink] = useState<string | undefined>(undefined);
  const [openThink, setOpenThink] = useState(false);
  const [isThinking, setIsThinking] = useState(true);
  const [controller, setController] = useState<AbortController | null>(null);
  const [isFollowUp, setIsFollowUp] = useState(false);
  const [uploadedFileContent, setUploadedFileContent] = useState<string>("");

  // 报告生成相关状态 - 使用props传入的状态（如果提供），否则使用内部状态
  const [uploadedReportFileInternal, setUploadedReportFileInternal] = useState<File | null>(null);
  const [reportSessionIdInternal, setReportSessionIdInternal] = useState<string | null>(null);
  const [isDownloadingInternal, setIsDownloadingInternal] = useState(false);
  
  const uploadedReportFile = uploadedReportFileProp !== undefined ? uploadedReportFileProp : uploadedReportFileInternal;
  const setUploadedReportFile = setUploadedReportFileProp || setUploadedReportFileInternal;
  const reportSessionId = reportSessionIdProp !== undefined ? reportSessionIdProp : reportSessionIdInternal;
  const setReportSessionId = setReportSessionIdProp || setReportSessionIdInternal;
  const isDownloading = isDownloadingProp !== undefined ? isDownloadingProp : isDownloadingInternal;
  const setIsDownloading = setIsDownloadingProp || setIsDownloadingInternal;
  
  const [reportProgress, setReportProgress] = useState({ stage: '', progress: 0 });

  // ✅ Report 模式：缓存 iframe 未就绪时收到的 chunks
  const pendingChunksRef = useRef<string[]>([]);

  // ✅ 两阶段报告生成状态
  const [showTaskCard, setShowTaskCard] = useState(false);
  const [reportTasks, setReportTasks] = useState<TaskItem[]>([...DEFAULT_TASKS]);
  const [reportOutline, setReportOutline] = useState<ReportOutline | null>(null);

  // ✅ 搜索来源列表状态
  const [searchSources, setSearchSources] = useState<SearchSource[]>([]);
  const [showSourcesDialog, setShowSourcesDialog] = useState(false);

  // ✅ 保存当前的 query（用于保存长图的文件名）
  const [currentQuery, setCurrentQuery] = useState<string>('');

  const resetAll = useCallback(() => {
    setPrompt('');
    setHasAsked(false);
    setPreviousPrompt('');
    setThink(undefined);
    setOpenThink(false);
    setIsThinking(true);
    setIsFollowUp(false);
    setUploadedFileContent('');
    // 报告生成相关状态重置
    setUploadedReportFile(null);
    setReportSessionId(null);
    setReportProgress({ stage: '', progress: 0 });
    // 两阶段报告状态重置
    setShowTaskCard(false);
    setReportTasks([...DEFAULT_TASKS]);
    setReportOutline(null);
    setIsDownloading(false);
    // 搜索来源重置
    setSearchSources([]);
    setShowSourcesDialog(false);
  }, [setUploadedReportFile, setReportSessionId, setIsDownloading]);
  useImperativeHandle(resetRef, () => resetAll, [resetAll]);

  // V3.1 新增：监听 iframe 发送的"拉黑"消息
  useEffect(() => {
    const handleMessage = async (event: MessageEvent) => {
      // 检查消息类型
      if (event.data && event.data.type === 'blacklist_image') {
        const imageUrl = event.data.url;
        console.log('[AskAI] 收到拉黑图片请求:', imageUrl);

        try {
          // 调用后端 API
          const response = await fetch(`${API_BASE_URL}/api/report-image`, {
            method: 'POST',
            headers: {
              'Content-Type': 'application/json',
            },
            body: JSON.stringify({
              url: imageUrl,
              reason: 'manual'
            }),
          });

          if (response.ok) {
            const result = await response.json();
            toast.success(`已将域名 ${result.domain} 加入黑名单`);
            console.log('[AskAI] 拉黑成功:', result);
          } else {
            const error = await parseHttpError(response);
            toast.error(`拉黑失败: ${error}`);
            console.error('[AskAI] 拉黑失败:', error);
          }
        } catch (error) {
          console.error('[AskAI] 拉黑请求异常:', error);
          toast.error('拉黑请求失败，请稍后重试');
        }
      }
    };

    // 添加消息监听器
    window.addEventListener('message', handleMessage);

    // 清理监听器
    return () => {
      window.removeEventListener('message', handleMessage);
    };
  }, []);

  const selectedModel = useMemo(() => {
    const availableModels = MODELS.filter((m): m is Model & { value: string } => m.value !== undefined);
    return availableModels.find((m) => m.value === model);
  }, [model]);

  // 处理文件上传（报告模式）- 统一使用 generateReportV2
  const handleFileUpload = (file: File) => {
    setUploadedReportFile(file);
    generateReportV2(undefined, file);
  };

  // 移除报告文件 - ✅ 改进：添加确认提示和完整重置逻辑
  const handleRemoveReportFile = () => {
    // ✅ 添加确认提示
    if (!confirm('删除文件后将重置页面并清空所有内容，确定继续吗？')) {
      return;
    }

    // ✅ 调用完整的重置逻辑
    resetAll();  // 清理 AskAI 内部状态（包括 prompt）
    if (onResetReportState) {
      onResetReportState();  // 清理父组件状态（HTML、文件等）
    } else {
      // 如果没有提供重置函数，则手动清理
    setUploadedReportFile(null);
    setReportSessionId(null);
    setReportProgress({ stage: '', progress: 0 });
      setHtml(""); // 清空HTML
    }

    toast.info('文件已移除，页面已重置');
  };

  // ✅ 下载报告功能 - 参考PPT的下载逻辑
  const downloadReport = async () => {
    if (!reportSessionId) {
      toast.error('没有可下载的报告');
      return;
    }
    
    // ✅ 防止重复点击
    if (isDownloading) return;

    setIsDownloading(true);
    toast.info('正在准备下载，请稍候...');

    try {
      const response = await fetch(
        `${API_BASE_URL}/api/report/download/${reportSessionId}`
      );
      
      if (!response.ok) {
        throw new Error(`下载失败: ${response.status} ${response.statusText}`);
      }

      const blob = await response.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      // ✅ 使用原始文件名作为下载文件名
      const fileName = uploadedReportFile 
        ? `${uploadedReportFile.name.split('.')[0] || 'report'}.html`
        : `report_${reportSessionId}.html`;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      
      toast.success('报告下载成功！');
    } catch (error: any) {
      console.error('下载报告失败:', error);
      toast.error(`下载报告失败: ${error.message}`);
    } finally {
      setIsDownloading(false);
    }
  };

  // ✅ 三阶段报告生成（V2）- 搜索 → 整理内容 → 生成报告
  const generateReportV2 = async (queryText?: string, file?: File | null) => {
    if (isAiWorking) {
      toast.warning("AI 正在工作中，请稍候");
      return;
    }

    const query = queryText || prompt.trim();
    if (!query && !file) {
      toast.warning("请输入查询内容或上传文件");
      return;
    }

    // 保存当前的 query（用于保存长图的文件名）
    const finalQuery = query || `文件_${file?.name || 'report'}`;
    setCurrentQuery(finalQuery);

    // 通知父组件 query 变化（用于传递给 Preview 组件）
    if (onQueryChange) {
      onQueryChange(finalQuery);
    }

    setisAiWorking(true);
    setShowTaskCard(true);
    setReportTasks([...DEFAULT_TASKS]);
    setReportOutline(null);
    setReportProgress({ stage: 'searching', progress: 0 });
    setReportSessionId(null);
    setHtml(""); // 清空之前的HTML

    // 用于在 done 事件时注入引用代码的局部变量
    let localSources: SearchSource[] = [];

    const controller = new AbortController();
    setController(controller);

    try {
      const formData = new FormData();
      formData.append("query", query || `为文件 "${file?.name}" 生成报告`);
      formData.append("model", model || "qwen-max");
      formData.append("use_search", file ? "false" : "true");
      formData.append("search_type", "ai");

      if (prompt.trim() && query !== prompt.trim()) {
        formData.append("prompt", prompt);
      }

      if (file) {
        formData.append("file", file);
      }

      const response = await fetch(
        `${API_BASE_URL}/api/report/generate_v2`,
        {
          method: "POST",
          body: formData,
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        const errorMessage = await parseHttpError(response);
        throw new Error(errorMessage);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("无法获取响应流");
      }

      const decoder = new TextDecoder("utf-8");
      let receivedContent = "";  // 累积的 body 内容
      let extractedTitle = "";   // 提取的标题
      let titleExtracted = false; // 是否已提取标题
      let buffer = "";
      let hasError = false;

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        let newlineIndex;
        while ((newlineIndex = buffer.indexOf("\n\n")) !== -1) {
          const message = buffer.substring(0, newlineIndex);
          buffer = buffer.substring(newlineIndex + 2);

          // 解析 SSE 事件
          let eventType: SSEEventType = 'search_start';
          let eventData: SSEPayload = {};

          const lines = message.split('\n');
          for (const line of lines) {
            if (line.startsWith('event: ')) {
              eventType = line.substring(7).trim() as SSEEventType;
            } else if (line.startsWith('data: ')) {
              try {
                eventData = JSON.parse(line.substring(6));
              } catch (e) {
                console.warn("SSE JSON解析失败:", line);
              }
            }
          }

          // 更新任务状态
          setReportTasks(prev => updateTasksByEvent(prev, eventType, eventData));

          // 处理不同事件类型（两阶段流程 V3）
          switch (eventType) {
            // 阶段1: 搜索资料
            case 'search_start':
              setReportProgress({ stage: 'searching', progress: 10 });
              break;

            case 'search_done':
              setReportProgress({ stage: 'searching', progress: 30 });
              // 存储搜索来源列表（同时保存到局部变量，用于 done 事件时注入）
              if (eventData.sources && Array.isArray(eventData.sources)) {
                localSources = eventData.sources;
                setSearchSources(eventData.sources);
              }
              break;

            // 阶段2: 生成报告（V3：直接生成HTML）
            case 'generate_start':
              // 使用直接 DOM 操作初始化 iframe
              pendingChunksRef.current = [];
              setHtml(SKELETON_HTML);

              if (reportIframeHandle) {
                reportIframeHandle.initializeReportIframe();

                // 立即注入引用处理代码（CSS + 点击事件监听）
                setTimeout(() => {
                  try {
                    const iframeDoc = iframeRef?.current?.contentDocument;
                    if (iframeDoc) {
                      injectCitationCode(iframeDoc, localSources);
                      console.log('[AskAI] 引用代码注入成功（generate_start），来源数量:', localSources.length);
                    }
                  } catch (err) {
                    console.warn('[AskAI] 引用代码注入失败:', err);
                  }
                }, 50);
              }
              setReportProgress({ stage: 'generating', progress: 35 });
              break;

            case 'content':
              // 收到 HTML 内容片段
              if (eventData.content) {
                receivedContent += eventData.content;
                const iframeReady = reportIframeHandle?.isIframeReady() ?? false;

                // 检查是否需要提取 TITLE 行（只在第一次包含换行时检查）
                if (!titleExtracted && receivedContent.includes('\n')) {
                  const firstNewlineIndex = receivedContent.indexOf('\n');
                  const firstLine = receivedContent.substring(0, firstNewlineIndex).trim();

                  if (firstLine.startsWith('TITLE: ')) {
                    extractedTitle = firstLine.substring(7).trim();
                    titleExtracted = true;

                    if (iframeReady) {
                      reportIframeHandle!.setIframeTitle(extractedTitle);
                    }

                    const remainingContent = receivedContent.substring(firstNewlineIndex + 1);
                    receivedContent = remainingContent;

                    if (remainingContent && iframeReady) {
                      // V3: 预处理占位符为 loading 图
                      const displayContent = replaceImagePlaceholdersWithLoading(remainingContent);
                      reportIframeHandle!.updateIframeContent(displayContent);
                    }
                  } else {
                    if (iframeReady) {
                      // V3: 预处理占位符为 loading 图
                      const displayContent = replaceImagePlaceholdersWithLoading(receivedContent);
                      reportIframeHandle!.updateIframeContent(displayContent);
                    }
                  }
                } else if (titleExtracted) {
                  if (iframeReady) {
                    // V3: 预处理占位符为 loading 图
                    const displayContent = replaceImagePlaceholdersWithLoading(receivedContent);
                    reportIframeHandle!.updateIframeContent(displayContent);
                  }
                }

                setHtml(assembleFullHtml(extractedTitle || '报告生成中...', receivedContent));
                onScrollToBottom();
                setReportProgress({ stage: 'generating', progress: Math.min(95, 35 + Math.random() * 55) });
              }
              break;

            // V3 新增：图片异步加载完成，替换 iframe 中的占位图片
            case 'image_ready':
              if (eventData.placeholder_id && eventData.url) {
                const placeholderId = eventData.placeholder_id;
                const realUrl = eventData.url;
                const alt = eventData.alt || '';

                // 替换 iframe 中的占位图片
                if (reportIframeHandle) {
                  reportIframeHandle.replaceImagePlaceholder(placeholderId, realUrl, alt);
                }

                // 同时更新 receivedContent 中的占位符（用于最终导出）
                // 1. 替换 src 属性
                const placeholderPattern = new RegExp(
                  `src=["']IMAGE_P[LA]*CE?H?O?L?DER_${placeholderId}["']`,
                  'gi'
                );
                receivedContent = receivedContent.replace(placeholderPattern, `src="${realUrl}"`);

                // 2. 如果有优化后的 alt，同时替换 alt 属性和 img-caption
                if (alt) {
                  // 替换 <img> 标签的 alt 属性
                  // 匹配：<img ... src="realUrl" alt="原始描述|领域" ...>
                  const imgTagPattern = new RegExp(
                    `(<img[^>]*src=["']${realUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*alt=["'])([^"']*)["']`,
                    'gi'
                  );
                  receivedContent = receivedContent.replace(imgTagPattern, `$1${alt}"`);

                  // 替换紧邻的 <p class="img-caption">
                  // 匹配：<img ... src="realUrl" ...>\n<p class="img-caption">原始描述</p>
                  const captionPattern = new RegExp(
                    `(<img[^>]*src=["']${realUrl.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}["'][^>]*>\\s*<p class=["']img-caption["']>)[^<]*(</p>)`,
                    'gi'
                  );
                  receivedContent = receivedContent.replace(captionPattern, `$1${alt}$2`);

                  console.log(`[V3] 图片${placeholderId}加载完成并优化描述: ${realUrl.substring(0, 50)}... → ${alt.substring(0, 30)}...`);
                } else {
                  console.log(`[V3] 图片${placeholderId}加载完成: ${realUrl.substring(0, 50)}...`);
                }
              }
              break;

            // V3 新增：图片搜索失败，移除占位符及其描述
            case 'image_failed':
              if (eventData.placeholder_id) {
                const placeholderId = eventData.placeholder_id;

                // 移除 iframe 中的占位图片及其描述
                if (reportIframeHandle) {
                  reportIframeHandle.removeImagePlaceholder(placeholderId);
                }

                // 同时从 receivedContent 中移除占位符及其描述（用于最终导出）
                // 匹配：<img ... src="IMAGE_PLACEHOLDER_X" ...>\n<p class="img-caption">...</p>
                const placeholderWithCaptionPattern = new RegExp(
                  `<img[^>]*src=["']IMAGE_P[LA]*CE?H?O?L?DER_${placeholderId}["'][^>]*>\\s*(?:<p class=["']img-caption["']>[^<]*</p>)?`,
                  'gi'
                );
                receivedContent = receivedContent.replace(placeholderWithCaptionPattern, '');

                console.log(`[V3] 图片${placeholderId}搜索失败，已移除占位符`);
              }
              break;

            case 'done':
              // 生成完成，组装完整 HTML（用于导出和编辑）
              const finalTitle = extractedTitle || '报告';
              const fullHtml = assembleFullHtml(finalTitle, receivedContent);

              // 写入完整 HTML 到 iframe（确保最终状态正确）
              reportIframeHandle?.writeFullHtmlToIframe(fullHtml);

              // 注入引用处理代码到 iframe（传入 sources 数据）
              // 延迟 200ms 确保 writeFullHtmlToIframe 完成（它内部有 100ms 的 lucide 渲染延迟）
              setTimeout(() => {
                try {
                  const iframeDoc = iframeRef?.current?.contentDocument;
                  if (iframeDoc) {
                    injectCitationCode(iframeDoc, localSources);
                    console.log('[AskAI] 引用代码注入成功（done），来源数量:', localSources.length);
                  }
                } catch (err) {
                  console.warn('[AskAI] 引用代码注入失败:', err);
                }
              }, 200);

              // 同步更新 Monaco（用于查看和导出）
              setHtml(fullHtml);

              if (eventData.session_dir) {
                const sessionId = eventData.session_dir.split('/').pop() || eventData.session_dir;
                setReportSessionId(sessionId);
              }
              setReportProgress({ stage: 'done', progress: 100 });
              setisAiWorking(false);
              if (!hasError) {
                toast.success("报告生成完成！");
                onSuccess(fullHtml, query || `基于文件 "${file?.name}" 生成的报告`);
              }
              break;

            case 'error':
              hasError = true;
              // 使用统一的错误处理
              showReportError(
                {
                  code: eventData.code || 'UNKNOWN_ERROR',
                  message: eventData.message || '报告生成失败',
                  stage: eventData.stage || 'unknown',
                  details: eventData.details
                },
                () => {
                  // 重试逻辑：重新调用 AI 生成
                  callAi();
                },
                () => {
                  // 查看详情
                  showErrorDetails({
                    code: eventData.code || 'UNKNOWN_ERROR',
                    message: eventData.message || '报告生成失败',
                    stage: eventData.stage || 'unknown',
                    details: eventData.details
                  });
                }
              );
              setisAiWorking(false);
              setReportProgress({ stage: '', progress: 0 });
              break;
          }
        }
      }
    } catch (error: any) {
      if (error.name === 'AbortError') {
        console.log("请求被用户取消");
        toast.info("生成已取消");
      } else {
        console.error("报告生成错误:", error);
        // 使用统一的错误处理
        showReportError(
          {
            code: 'UNKNOWN_ERROR',
            message: error.message || '报告生成失败',
            stage: 'unknown',
            details: { error: error.toString() }
          },
          () => {
            // 重试逻辑
            callAi();
          },
          () => {
            // 查看详情
            showErrorDetails({
              code: 'UNKNOWN_ERROR',
              message: error.message || '报告生成失败',
              stage: 'unknown',
              details: { error: error.toString(), stack: error.stack }
            });
          }
        );
      }
      setisAiWorking(false);
      setReportProgress({ stage: '', progress: 0 });
      // 更新任务状态为错误
      setReportTasks(prev => updateTasksByEvent(prev, 'error', { message: error.message }));
    }
  };

  const callAi = async (redesignMarkdown?: string) => {
    if (isAiWorking) return;

    // 报告模式：使用两阶段生成（V2），支持纯搜索模式或文件模式
    await generateReportV2(prompt.trim() || undefined, uploadedReportFile);
  };

  // 停止生成控制器
  const stopController = () => {
    if (controller) {
      controller.abort();
      setController(null);
      setisAiWorking(false);
      setThink("");
      setOpenThink(false);
      setIsThinking(false);
    }
  };

  // useUpdateEffect 监听 think 变化
  useUpdateEffect(() => {
    if (refThink.current) {
      refThink.current.scrollTop = refThink.current.scrollHeight;
    }
  }, [think]);

  useUpdateEffect(() => {
    if (!isThinking) {
      setOpenThink(false);
    }
  }, [isThinking]);

  return (
    <div className="px-3">
      <div className="relative bg-card border border-border rounded-2xl ring-[4px] focus-within:ring-ring/30 focus-within:border-ring ring-transparent z-10 w-full group shadow-sm dark:shadow-none focus-within:shadow-md dark:focus-within:shadow-none transition-shadow duration-200">
        {think && (
          <div className="w-full border-b border-border relative overflow-hidden">
            <header
              className="flex items-center justify-between px-5 py-2.5 group hover:bg-muted/20 transition-colors duration-200 cursor-pointer"
              onClick={() => {
                setOpenThink(!openThink);
              }}
            >
              <p className="text-sm font-medium text-muted-foreground group-hover:text-foreground transition-colors duration-200">
                {isThinking ? "聚智正在思考..." : "聚智已完成"}
              </p>
              <ChevronDown
                className={classNames(
                  "size-4 text-muted-foreground group-hover:text-foreground transition-all duration-200",
                  {
                    "rotate-180": openThink,
                  }
                )}
              />
            </header>
            <main
              ref={refThink}
              className={classNames(
                "overflow-y-auto transition-all duration-200 ease-in-out",
                {
                  "max-h-[0px]": !openThink,
                  "min-h-[250px] max-h-[250px] border-t border-border":
                    openThink,
                }
              )}
            >
              <p className="text-[13px] text-muted-foreground whitespace-pre-line px-5 pb-4 pt-3">
                {think}
              </p>
            </main>
          </div>
        )}
        {selectedElement && (
          <div className="px-4 pt-3">
            <SelectedHtmlElement
              element={selectedElement}
              isAiWorking={isAiWorking}
              onDelete={() => setSelectedElement(null)}
            />
          </div>
        )}

        <div className="w-full relative flex items-center justify-between">
          {isAiWorking && (
            <div className="absolute bg-card rounded-lg bottom-0 left-4 w-[calc(100%-30px)] h-full z-1 flex items-center justify-between max-lg:text-sm">
              <div className="flex items-center justify-start gap-2">
                <Loading overlay={false} className="!size-4" />
                <p className="text-muted-foreground text-sm">
                  {isThinking ? "思考中" : "生成中"}...{" "}
                </p>
              </div>
              <div
                className="text-xs text-muted-foreground px-1 py-0.5 rounded-md border border-border flex items-center justify-center gap-1.5 bg-card hover:brightness-110 transition-all duration-200 cursor-pointer"
                onClick={stopController}
              >
                <FaStopCircle />
                停止生成
              </div>
            </div>
          )}
          <textarea
            disabled={isAiWorking}
            className={classNames(
              "w-full bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground p-4 resize-none min-h-[44px] max-h-[200px] overflow-y-auto",
              {
                "!pt-2.5": selectedElement && !isAiWorking
              }
            )}
            placeholder={
              uploadedReportFile
                ? "可以输入额外提示词（可选），或直接点击发送重新生成"
                : "请输入报告主题，或上传文件生成报告"
            }
            value={prompt}
            onChange={(e) => {
              setPrompt(e.target.value);
              // 自动调整高度
              const target = e.target as HTMLTextAreaElement;
              target.style.height = 'auto';
              target.style.height = `${Math.min(target.scrollHeight, 200)}px`;
            }}
            onKeyDown={(e) => {
              if (e.key === "Enter" && !e.shiftKey) {
                e.preventDefault();
                callAi();
              }
            }}
          />
        </div>
        {/* ✅ 三阶段报告生成任务卡片 */}
        {showTaskCard && (
          <div className="px-4 py-3 border-b border-border">
            <TaskCard
              isVisible={showTaskCard}
              tasks={reportTasks}
              isGenerating={isAiWorking}
              onClose={() => !isAiWorking && setShowTaskCard(false)}
              className="w-full"
              sources={searchSources}
              onShowSources={() => setShowSourcesDialog(true)}
            />
          </div>
        )}

        {/* ✅ 搜索来源弹窗 */}
        <SourcesDialog
          sources={searchSources}
          isOpen={showSourcesDialog}
          onClose={() => setShowSourcesDialog(false)}
        />

        {/* 报告生成文件显示 */}
        {uploadedReportFile && !showTaskCard && (
          <div className="px-4 py-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                  文件: {uploadedReportFile.name}
                </span>
                {isAiWorking && reportProgress.stage && (
                  <span className="text-xs text-muted-foreground">
                    ({reportProgress.stage === 'generating' ? '报告生成中' : '完成'})
                  </span>
                )}
              </div>
              {!isAiWorking && (
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={handleRemoveReportFile}
                  className="h-6 w-6 p-0 text-muted-foreground hover:text-red-600"
                  title="移除文件"
                >
                  <X className="size-3" />
                </Button>
              )}
            </div>
          </div>
        )}

        {/* ✅ 报告生成完成后的下载按钮 */}
        {reportProgress.stage === 'done' && reportSessionId && (
          <div className="px-4 py-3 border-b border-border">
            <div className="flex items-center justify-between bg-green-50 dark:bg-green-950 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-green-700 dark:text-green-300 font-medium">
                  报告生成完成
                </span>
              </div>
              <Button
                size="sm"
                onClick={downloadReport}
                disabled={isDownloading}
                className="bg-green-600 hover:bg-green-700 text-white text-xs"
              >
                {isDownloading ? '正在准备...' : '下载报告'}
              </Button>
            </div>
          </div>
        )}

        <div className="flex items-center justify-between gap-2 px-4 pb-3">
          <div className="flex-1 flex items-center justify-start gap-1.5">
            {/* 编辑模式按钮 */}
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  size="xs"
                  variant={isEditableModeEnabled ? "default" : "outline"}
                  onClick={() => {
                    const newEditableMode = !isEditableModeEnabled;
                    setIsEditableModeEnabled?.(newEditableMode);
                    if (newEditableMode) {
                      setIsFollowUp(true);
                    }
                  }}
                  className={classNames("h-[28px]", {
                    "!text-muted-foreground hover:!text-foreground !border-border !hover:!border-ring":
                      !isEditableModeEnabled,
                  })}
                >
                  <SquareMousePointer className="size-4" />
                  编辑模式
                </Button>
              </TooltipTrigger>
              <TooltipContent
                align="start"
                className="bg-popover text-xs text-popover-foreground py-1 px-2 rounded-md -translate-y-0.5"
              >
                选择您想修改的元素，或直接说明需求。
              </TooltipContent>
            </Tooltip>
            {/* 文件上传按钮 */}
            <FileUpload
              mode="report"
              disabled={isAiWorking}
              onFileUpload={handleFileUpload}
            />
          </div>
          <div className="flex items-center justify-end gap-2">
            <History
              history={htmlHistory}
              setHtml={setHtml}
            />
            <Settings
              provider={provider as string}
              model={model as string}
              onChange={setProvider}
              onModelChange={setModel}
              open={openProvider}
              error={providerError}
              isFollowUp={!isTheSameHtml(html) && isFollowUp}
              onClose={setOpenProvider}
            />
            <Button
              size="iconXs"
              disabled={
                isAiWorking ||
                (!prompt.trim() && !uploadedReportFile) ||
                hasAsked
              }
              onClick={() => callAi()}
              className={classNames(
                "bg-black text-white hover:bg-black/50 dark:bg-white dark:text-black dark:hover:bg-white/90",
                {
                  "opacity-50 cursor-not-allowed": hasAsked
                }
              )}
              title="发送"
            >
              <ArrowUp className="size-4" />
            </Button>
          </div>
        </div>

        <ProModal
          html={html}
          open={openProModal}
          onClose={() => setOpenProModal(false)}
        />
         {/* 编辑模式和局部修改模式暂时隐藏，目前不支持这个功能 */}
          {/* <div className="absolute top-0 right-0 -translate-y-[calc(100%+8px)] select-none text-xs text-muted-foreground flex items-center justify-center gap-2 bg-card border-2 border-border/60 dark:border-border rounded-md p-1 pr-2.5 shadow-sm dark:shadow-none hover:border-border dark:hover:border-border transition-all duration-200">
            <label
              htmlFor="diff-patch-checkbox"
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Checkbox
                id="diff-patch-checkbox"
                className="bg-white dark:bg-input/30 border border-gray-400 dark:border-input data-[state=checked]:bg-black dark:data-[state=checked]:bg-primary data-[state=checked]:border-black dark:data-[state=checked]:border-primary data-[state=checked]:text-white dark:data-[state=checked]:text-primary-foreground hover:border-gray-500 dark:hover:border-input focus-visible:border-black dark:focus-visible:border-ring"
                checked={isFollowUp}
                disabled={isEditableModeEnabled}
                onCheckedChange={(e) => {
                  if (!isEditableModeEnabled) {
                    if (e === true && !isTheSameHtml(html) && selectedModel?.isThinker) {
                    setModel(MODELS[0].value);
                  }
                  setIsFollowUp(e === true);
                  }
                }}
              />
              局部修改模式
              {isEditableModeEnabled && (
                <span className="text-xs text-muted-foreground">
                  (编辑模式开启时自动启用)
                </span>
              )}
            </label>
            <FollowUpTooltip />
          </div> */}
      </div>
    </div>
  );
}