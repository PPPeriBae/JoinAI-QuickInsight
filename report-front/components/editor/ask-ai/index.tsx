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

// 组装完整 HTML 的辅助函数（用于导出和编辑）
function assembleFullHtml(title: string, bodyContent: string): string {
  const baseUrl = getReportBaseUrl();
  // 图片自适应脚本：检测被压缩的图片，包裹容器，添加点击放大功能
  const imageScript = `
<script>
(function() {
  // 等待 DOM 和图片加载完成
  function initImageContainers() {
    document.querySelectorAll('body img').forEach(function(img) {
      // 跳过已处理的图片
      if (img.parentElement && img.parentElement.classList.contains('image-container')) return;

      // 图片加载完成后检测是否需要放大功能
      function checkAndWrap() {
        // 判断图片是否被压缩（原始尺寸 > 显示尺寸）
        var isCompressed = img.naturalWidth > img.clientWidth + 10 || img.naturalHeight > img.clientHeight + 10;
        // 或者是长图（高度 > 500px 或 高宽比 > 1.5）
        var isLongImage = img.naturalHeight > 500 || (img.naturalHeight / img.naturalWidth) > 1.5;

        if (isCompressed || isLongImage) {
          // 创建容器
          var container = document.createElement('div');
          container.className = 'image-container';
          img.parentNode.insertBefore(container, img);
          container.appendChild(img);

          // 点击切换展开/收起
          container.addEventListener('click', function() {
            this.classList.toggle('expanded');
          });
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
import { TaskCard, TaskItem, SSEEventType, SSEPayload, DEFAULT_TASKS, updateTasksByEvent, ReportOutline } from "@/components/task-card";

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
  }, [setUploadedReportFile, setReportSessionId, setIsDownloading]);
  useImperativeHandle(resetRef, () => resetAll, [resetAll]);

  const selectedModel = useMemo(() => {
    const availableModels = MODELS.filter((m): m is Model & { value: string } => m.value !== undefined);
    return availableModels.find((m) => m.value === model);
  }, [model]);

  // 处理文件上传（报告模式）
  const handleFileUpload = (file: File) => {
    setUploadedReportFile(file);
    generateReportFromFile(file);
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
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 
        (typeof window !== 'undefined' && window.location.hostname === 'localhost' 
          ? 'http://localhost:8079/agentV2/general-agent/vibe-coding/backend'
          : '/agentV2/general-agent/vibe-coding/backend');
      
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

    setisAiWorking(true);
    setShowTaskCard(true);
    setReportTasks([...DEFAULT_TASKS]);
    setReportOutline(null);
    setReportProgress({ stage: 'searching', progress: 0 });
    setReportSessionId(null);
    setHtml(""); // 清空之前的HTML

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

      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL ||
        (typeof window !== 'undefined' && window.location.hostname === 'localhost'
          ? 'http://localhost:8079/agentV2/general-agent/vibe-coding/backend'
          : '/agentV2/general-agent/vibe-coding/backend');

      const response = await fetch(
        `${API_BASE_URL}/api/report/generate_v2`,
        {
          method: "POST",
          body: formData,
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        const contentType = response.headers.get("content-type");
        let errorMessage = `HTTP error! status: ${response.status}`;

        try {
          if (contentType && contentType.includes("application/json")) {
            const errorData = await response.json();
            errorMessage = errorData.detail || errorData.message || errorMessage;
          } else {
            const errorText = await response.text();
            if (errorText.includes("<!DOCTYPE")) {
              errorMessage = `服务器返回错误页面 (${response.status})，请检查后端服务是否正常运行`;
            } else {
              errorMessage = errorText || errorMessage;
            }
          }
        } catch (e) {
          console.error("解析错误响应失败:", e);
        }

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

          // 处理不同事件类型（三阶段流程）
          switch (eventType) {
            // 阶段1: 搜索资料
            case 'search_start':
              setReportProgress({ stage: 'searching', progress: 10 });
              break;

            case 'search_done':
              setReportProgress({ stage: 'searching', progress: 30 });
              break;

            // 阶段2: 整理内容
            case 'summarize_start':
              setReportProgress({ stage: 'summarizing', progress: 35 });
              break;

            case 'summarize_done':
              setReportProgress({ stage: 'summarizing', progress: 50 });
              break;

            // 阶段3: 生成报告（流式 HTML 片段）
            case 'generate_start':
              // 使用直接 DOM 操作初始化 iframe（灵光方案）
              pendingChunksRef.current = [];
              setHtml(SKELETON_HTML);

              if (reportIframeHandle) {
                reportIframeHandle.initializeReportIframe();
              }
              setReportProgress({ stage: 'generating', progress: 55 });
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
                      reportIframeHandle!.updateIframeContent(remainingContent);
                    }
                  } else {
                    if (iframeReady) {
                      reportIframeHandle!.updateIframeContent(receivedContent);
                    }
                  }
                } else if (titleExtracted) {
                  if (iframeReady) {
                    reportIframeHandle!.updateIframeContent(receivedContent);
                  }
                }

                setHtml(assembleFullHtml(extractedTitle || '报告生成中...', receivedContent));
                onScrollToBottom();
                setReportProgress({ stage: 'generating', progress: Math.min(95, 55 + Math.random() * 35) });
              }
              break;

            case 'done':
              // 生成完成，组装完整 HTML（用于导出和编辑）
              const finalTitle = extractedTitle || '报告';
              const fullHtml = assembleFullHtml(finalTitle, receivedContent);

              // 写入完整 HTML 到 iframe（确保最终状态正确）
              reportIframeHandle?.writeFullHtmlToIframe(fullHtml);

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
              const errorMsg = eventData.message || '报告生成失败';
              toast.error(errorMsg);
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
        toast.error(`报告生成失败: ${error.message}`);
      }
      setisAiWorking(false);
      setReportProgress({ stage: '', progress: 0 });
      // 更新任务状态为错误
      setReportTasks(prev => updateTasksByEvent(prev, 'error', { message: error.message }));
    }
  };

  // 从文件生成报告（旧版，保留兼容）
  const generateReportFromFile = async (file: File) => {
    if (isAiWorking) {
      toast.warning("AI 正在工作中，请稍候");
      return;
    }

    setisAiWorking(true);
    setReportProgress({ stage: 'uploading', progress: 0 });
    setReportSessionId(null);
    setHtml(""); // 清空之前的HTML

    const controller = new AbortController();
    setController(controller);

    try {
      const formData = new FormData();
      formData.append("file", file);
      formData.append("model", model || "DeepSeek-V3");
      if (prompt.trim()) {
        formData.append("prompt", prompt);
      }

      // 使用环境变量构建 API URL，开发环境使用完整 URL，生产环境使用相对路径
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 
        (typeof window !== 'undefined' && window.location.hostname === 'localhost' 
          ? 'http://localhost:8079/agentV2/general-agent/vibe-coding/backend'
          : '/agentV2/general-agent/vibe-coding/backend');
      const response = await fetch(
        `${API_BASE_URL}/api/report/upload_and_generate`,
        {
          method: "POST",
          body: formData,
          signal: controller.signal,
        }
      );

      if (!response.ok) {
        // 检查响应类型，如果不是 JSON 则读取文本
        const contentType = response.headers.get("content-type");
        let errorMessage = `HTTP error! status: ${response.status}`;
        
        try {
          if (contentType && contentType.includes("application/json")) {
        const errorData = await response.json();
            errorMessage = errorData.detail || errorData.message || errorMessage;
          } else {
            const errorText = await response.text();
            // 如果是 HTML 错误页面，提取有用信息
            if (errorText.includes("<!DOCTYPE")) {
              errorMessage = `服务器返回错误页面 (${response.status})，请检查后端服务是否正常运行`;
            } else {
              errorMessage = errorText || errorMessage;
            }
          }
        } catch (e) {
          console.error("解析错误响应失败:", e);
        }
        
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
      let skeletonLoaded = false; // 是否已加载骨架
      let buffer = "";
      let hasError = false; // ✅ 添加错误状态标志
      let errorAlreadyShown = false; // ✅ 标记错误是否已经显示过

      try {
        while (true) {
          const { done, value } = await reader.read();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          let newlineIndex;
          while ((newlineIndex = buffer.indexOf("\n\n")) !== -1) {
            const message = buffer.substring(0, newlineIndex);
            buffer = buffer.substring(newlineIndex + 2);

            if (message.startsWith("data: ")) {
              try {
                const data = JSON.parse(message.substring(6));
                
                // ✅ 改进错误处理：统一错误透传处理（SSE）
                // 检查是否是错误响应：有 error 字段，或 ok 为 false，或 status 为错误状态码
                const isError = data?.error !== undefined || 
                               data?.ok === false || 
                               (data?.status && data.status >= 400);
                
                if (isError) {
                  hasError = true; // 标记错误状态
                  
                  // 提取错误信息，支持多种格式
                  let errorMsg = data?.message || 
                                data?.error_message || 
                                data?.detail ||
                                (typeof data?.error === 'string' ? data.error : 
                                (data?.error?.message || data?.error?.detail || null));
                  
                  // 如果 errorMsg 仍然为空，尝试从其他字段提取
                  if (!errorMsg) {
                    // 检查是否有其他可能的错误信息字段
                    if (data?.error && typeof data.error === 'object') {
                      errorMsg = data.error.message || data.error.detail || null;
                    }
                    // 如果还是没有，使用默认消息
                    if (!errorMsg) {
                      errorMsg = data?.status 
                        ? `服务器错误 (${data.status})` 
                        : '报告生成失败';
                    }
                  }
                  
                  // 如果错误信息包含状态码（如 "500: ..."），提取更友好的错误信息
                  if (errorMsg && errorMsg.includes(':')) {
                    const parts = errorMsg.split(':');
                    if (parts.length > 1 && /^\d+$/.test(parts[0].trim())) {
                      errorMsg = parts.slice(1).join(':').trim() || errorMsg;
                    }
                  }
                  
                  // 记录完整的错误数据以便调试
                  console.error("报告生成错误:", {
                    data,
                    errorMsg,
                    hasErrorFields: {
                      error: data?.error,
                      ok: data?.ok,
                      status: data?.status,
                      message: data?.message
                    }
                  });
                  
                  errorAlreadyShown = true; // 标记错误已显示
                  toast.error(errorMsg || '报告生成失败');
                  setisAiWorking(false);
                  setReportProgress({ stage: '', progress: 0 });
                  
                  // 清理资源
                  try { 
                    await reader.cancel(); 
                  } catch (e) {
                    console.error("取消读取器失败:", e);
                  }
                  controller.abort();
                  
                  // 抛出错误，让外层 catch 处理
                  const error = new Error(errorMsg || '报告生成失败') as any;
                  error.errorAlreadyShown = true; // 在错误对象上标记
                  error.originalData = data; // 保存原始数据以便调试
                  throw error;
                }
                
                // 处理错误（旧格式兼容）
                if (data.error && !hasError) {
                  hasError = true;
                  const errorMsg = data.message || "报告生成失败";
                  console.error("报告生成错误（旧格式）:", data);
                  errorAlreadyShown = true; // 标记错误已显示
                  toast.error(errorMsg);
                  setisAiWorking(false);
                  setReportProgress({ stage: '', progress: 0 });
                  try { 
                    await reader.cancel(); 
                  } catch (e) {
                    console.error("取消读取器失败:", e);
                  }
                  controller.abort();
                  const error = new Error(errorMsg) as any;
                  error.errorAlreadyShown = true; // 在错误对象上标记
                  throw error;
                }
                
                // 处理完成状态
                if (data.done) {
                  setReportProgress({ stage: 'done', progress: 100 });
                  // 从 session_dir 中提取 session_id（路径的最后一部分）
                  if (data.session_dir) {
                    const sessionId = data.session_dir.split('/').pop() || data.session_dir;
                    setReportSessionId(sessionId);
                  }
                  setisAiWorking(false);
                  // ✅ 只有没有错误时才显示成功提示
                  if (!hasError) {
                    // 组装完整 HTML（用于导出和编辑）
                    const finalTitle = extractedTitle || '报告';
                    const fullHtml = assembleFullHtml(finalTitle, receivedContent);
                    setHtml(fullHtml);
                    toast.success("报告生成完成！");
                    onSuccess(fullHtml, `基于文件 "${file.name}" 生成的报告`);
                  }
                  return; // 正常完成，直接返回
                }

                // 处理重试通知
                if (data.retry) {
                  toast.info(data.message || `正在重试（第${data.attempt}次）...`);
                }

                // 处理生成阶段的流式内容
                if (data.stage === "generating" && data.content) {
                  // 首次收到内容时加载骨架 HTML
                  if (!skeletonLoaded) {
                    setHtml(SKELETON_HTML);
                    skeletonLoaded = true;
                  }

                  receivedContent += data.content;

                  // 检查是否需要提取 TITLE 行
                  if (!titleExtracted && receivedContent.includes('\n')) {
                    const firstNewlineIndex = receivedContent.indexOf('\n');
                    const firstLine = receivedContent.substring(0, firstNewlineIndex).trim();

                    if (firstLine.startsWith('TITLE: ')) {
                      extractedTitle = firstLine.substring(7).trim();
                      titleExtracted = true;

                      // 通过 postMessage 设置标题
                      if (iframeRef?.current?.contentWindow) {
                        iframeRef.current.contentWindow.postMessage({
                          type: 'setTitle',
                          title: extractedTitle
                        }, '*');
                      }

                      // 从内容中移除 TITLE 行
                      const remainingContent = receivedContent.substring(firstNewlineIndex + 1);
                      receivedContent = remainingContent;

                      // 追加剩余内容
                      if (remainingContent && iframeRef?.current?.contentWindow) {
                        iframeRef.current.contentWindow.postMessage({
                          type: 'appendContent',
                          content: remainingContent
                        }, '*');
                      }
                    } else {
                      // 没有 TITLE 行，直接追加
                      if (iframeRef?.current?.contentWindow) {
                        iframeRef.current.contentWindow.postMessage({
                          type: 'appendContent',
                          content: data.content
                        }, '*');
                      }
                    }
                  } else if (titleExtracted) {
                    // 标题已提取，直接追加新内容
                    if (iframeRef?.current?.contentWindow) {
                      iframeRef.current.contentWindow.postMessage({
                        type: 'appendContent',
                        content: data.content
                      }, '*');
                    }
                  }

                  setReportProgress({ stage: 'generating', progress: 50 });
                }
              } catch (e: any) {
                // 如果是我们主动抛出的错误，继续向上抛出
                if (e.message && (e.message.includes('报告生成失败') || e.message.includes('失败'))) {
                  throw e;
                }
                // 否则只是 JSON 解析错误，记录日志但不中断流程
                console.error("JSON解析错误:", e, "消息:", message);
              }
            }
          }
        }

        // ✅ flush buffer：流结束时处理 buffer 中可能残留的数据
        if (buffer.length > 0) {
          const remainingMessage = buffer.trim();
          if (remainingMessage.startsWith("data: ")) {
            try {
              const data = JSON.parse(remainingMessage.substring(6));
              // 处理残留的生成内容
              if (data.stage === "generating" && data.content) {
                receivedContent += data.content;
                if (iframeRef?.current?.contentWindow) {
                  iframeRef.current.contentWindow.postMessage({
                    type: 'appendContent',
                    content: data.content
                  }, '*');
                }
              }
              // 处理残留的完成标记
              if (data.done && !hasError) {
                setReportProgress({ stage: 'done', progress: 100 });
                if (data.session_dir) {
                  const sessionId = data.session_dir.split('/').pop() || data.session_dir;
                  setReportSessionId(sessionId);
                }
                setisAiWorking(false);
                toast.success("报告生成完成！");
                // 组装完整 HTML（用于导出和编辑）
                const finalTitle = extractedTitle || '报告';
                const fullHtml = assembleFullHtml(finalTitle, receivedContent);
                setHtml(fullHtml);
                onSuccess(fullHtml, `基于文件 "${file.name}" 生成的报告`);
              }
            } catch (e) {
              // 忽略最后的解析错误
              console.warn("flush buffer 解析错误:", e);
            }
          }
          buffer = ""; // 清空 buffer
        }

        // 如果流正常结束但没有 done 标记，可能是异常结束
        if (!hasError && !receivedContent) {
          throw new Error("流式响应异常结束，未收到完整数据");
        }

        // ✅ 流结束后，组装完整 HTML（用于导出和编辑）
        if (receivedContent) {
          const finalTitle = extractedTitle || '报告';
          const fullHtml = assembleFullHtml(finalTitle, receivedContent);
          setHtml(fullHtml);
        }
      } catch (streamError: any) {
        // 流式处理中的错误，确保资源清理
        try {
          await reader.cancel();
        } catch (e) {
          // 忽略取消时的错误
        }
        // 重新抛出错误，让外层 catch 处理
        throw streamError;
      }
    } catch (error: any) {
      if (controller.signal.aborted) {
        toast.info("报告生成已取消");
      } else {
        // 如果错误已经在流式处理中显示过，这里只记录日志
        // 否则显示错误提示（比如网络错误、解析错误等）
        if (!error.errorAlreadyShown) {
          const errorMessage = error.message || '生成报告失败';
          toast.error(`生成报告失败: ${errorMessage}`);
        }
        console.error("报告生成错误:", error);
      }
    } finally {
      setisAiWorking(false);
      setController(null);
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
        {/* ✅ 两阶段报告生成任务卡片 */}
        {showTaskCard && (
          <div className="px-4 py-3 border-b border-border">
            <TaskCard
              isVisible={showTaskCard}
              onClose={() => !isAiWorking && setShowTaskCard(false)}
              className="w-full"
            />
          </div>
        )}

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