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
import { PartialOutline, normalizePartialOutline } from "@/lib/progressive-parser";

import { ReImagine } from "@/components/editor/ask-ai/re-imagine";
import Loading from "@/components/loading";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";

import { X } from "lucide-react";
import { TreeNode } from "@/components/editor/tree-editor"; // 引入TreeNode类型
import { ReportIframeHandle } from "@/components/editor/preview";

// 骨架 HTML 模板（已移至 preview 组件中，这里仅用于 assembleFullHtml）
const SKELETON_HTML = `<!DOCTYPE html>
<html lang="zh-CN" class="light">
<head>
  <meta charset="UTF-8">
  <title id="doc-title">报告生成中...</title>
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <link rel="stylesheet" href="libs/css/report-components.css">
  <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
</head>
<body>
  <script>
    window.addEventListener('message', function(e) {
      if (e.data && e.data.type === 'setTitle') {
        document.getElementById('doc-title').textContent = e.data.title;
        document.title = e.data.title;
      } else if (e.data && e.data.type === 'appendContent') {
        document.body.insertAdjacentHTML('beforeend', e.data.content);
        if (typeof lucide !== 'undefined') lucide.createIcons();
        window.scrollTo(0, document.body.scrollHeight);
      }
    });
  </script>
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
  <script src="https://unpkg.com/lucide@latest/dist/umd/lucide.min.js"></script>
</head>
<body>
${bodyContent}
${imageScript}
</body>
</html>`;
}

// HTML清理函数，用于处理AI响应中的额外文本
function cleanAIResponse(response: string): string {
  const originalLength = response.length;
  console.log("[HTML-CLEAN] 开始清理，原始内容前100字符:", response.substring(0, 100));

  // 1. 尝试提取完整的HTML文档（最严格的匹配）
  const htmlMatch = response.match(/<!DOCTYPE html>[\s\S]*?<\/html>/);
  if (htmlMatch) {
    console.log("[HTML-CLEAN] ✅ 提取完整HTML文档，原长度:", originalLength, "清理后:", htmlMatch[0].length);
    return htmlMatch[0];
  }

  // 2. 尝试提取HTML代码块
  const codeBlockMatch = response.match(/```html\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    console.log("[HTML-CLEAN] ✅ 提取HTML代码块，原长度:", originalLength, "清理后:", codeBlockMatch[1].trim().length);
    return codeBlockMatch[1].trim();
  }

  // 3. 查找HTML开始位置，移除之前的所有内容
  const htmlStartIndex = response.indexOf('<!DOCTYPE html>');
  if (htmlStartIndex > 0) {
    const htmlPart = response.substring(htmlStartIndex);
    const htmlEndMatch = htmlPart.match(/<!DOCTYPE html>[\s\S]*?<\/html>/);
    if (htmlEndMatch) {
      console.log("[HTML-CLEAN] ✅ 找到HTML开始位置并提取，原长度:", originalLength, "清理后:", htmlEndMatch[0].length);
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
    console.log("[HTML-CLEAN] ✅ 手动清理成功，原长度:", originalLength, "清理后:", cleaned.length);
    return cleaned;
  }

  // 6. 最后的fallback，返回原始响应
  console.log("[HTML-CLEAN] ❌ 无法清理，返回原始响应，长度:", originalLength);
  return response;
}

/**
 * 从可能包含额外文本的AI响应中提取并解析JSON对象。
 * @param responseText - AI返回的原始字符串
 * @returns 解析后的JSON对象，如果失败则返回null
 */
function cleanAndParseOutline(responseText: string): any | null {
  console.log("[OUTLINE-PARSE] 接收到原始大纲内容:", responseText);
  
  // 1. 尝试直接解析
  try {
    return JSON.parse(responseText);
  } catch (e) {
    console.log("[OUTLINE-PARSE] 直接解析失败，尝试清洗...");
  }

  // 2. 从Markdown代码块(```json)中提取
  const jsonMatch = responseText.match(/```json\s*([\s\S]*?)\s*```/);
  if (jsonMatch && jsonMatch[1]) {
    try {
      console.log("[OUTLINE-PARSE] ✅ 从json代码块中提取成功");
      return JSON.parse(jsonMatch[1]);
    } catch (e) {
      console.warn("[OUTLINE-PARSE] 从代码块提取后解析JSON失败:", e);
    }
  }

  // 3. 查找第一个 '{' 并通过括号平衡匹配来提取最外层的JSON对象
  const firstBrace = responseText.indexOf('{');
  if (firstBrace !== -1) {
    let openBraces = 0;
    let matchingLastBrace = -1;
    for (let i = firstBrace; i < responseText.length; i++) {
        if (responseText[i] === '{') {
            openBraces++;
        } else if (responseText[i] === '}') {
            openBraces--;
        }
        if (openBraces === 0) {
            matchingLastBrace = i;
            break;
        }
    }

    if (matchingLastBrace !== -1) {
        const potentialJson = responseText.substring(firstBrace, matchingLastBrace + 1);
        try {
            console.log("[OUTLINE-PARSE] ✅ 通过括号平衡匹配提取成功");
            return JSON.parse(potentialJson);
        } catch (e) {
            console.error("[OUTLINE-PARSE] 括号平衡匹配后解析失败", e);
        }
    }
  }
  
  console.error("[OUTLINE-PARSE] ❌ 所有解析尝试均失败");
  return null;
}

import { TooltipContent } from "@radix-ui/react-tooltip";
import { SelectedHtmlElement } from "./selected-html-element";
import { FollowUpTooltip } from "./follow-up-tooltip";
import { isTheSameHtml } from "@/lib/compare-html-diff";
import { History } from "@/components/editor/history";
import { FileUpload } from "@/components/editor/ask-ai/file-upload";
import { parseOutlineToTree, treeToOutlineJSON } from "@/lib/outline-parser";
import { createPPTApiClient } from "@/lib/ppt-api";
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
  mode = "ui",
  setOutline,
  setSessionDir,
  setPptStatus,
  sessionDir,
  currentOutline = [],
  triggerPPTGeneration = false,
  setUserEditedOutline,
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
  mode?: "ui" | "ppt" | "report";
  setOutline: (outline: TreeNode[]) => void;
  setSessionDir: (dir: string | undefined) => void;
  setPptStatus: (status: 'idle' | 'outlining' | 'generating' | 'done') => void;
  sessionDir: string | undefined;
  currentOutline?: TreeNode[];
  triggerPPTGeneration?: boolean;
  setUserEditedOutline?: (outline: TreeNode[]) => void;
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
  
  // PPT文件上传相关状态
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [isGeneratingPPT, setIsGeneratingPPT] = useState(false);
  const [pptProgress, setPptProgress] = useState({ stage: '', progress: 0 });
  
  // 新的PPT生成流程状态
  const [pptStage, setPptStage] = useState<'upload' | 'outline' | 'editing' | 'generating' | 'preview'>('upload');
  const [outlineData, setOutlineData] = useState<TreeNode[]>([]);
  const [rawOutlineText, setRawOutlineText] = useState<string>('');
  const [originalOutlineJSON, setOriginalOutlineJSON] = useState<any>(null); // 保存原始大纲JSON数据
  const [currentSession, setCurrentSession] = useState<{sessionDir: string; prompt: string} | null>(null);
  const [pptHtml, setPptHtml] = useState<string>('');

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
    setUploadedFile(null);
    setPptStage('upload');
    setOutlineData([]);
    setRawOutlineText('');
    setOriginalOutlineJSON(null);
    setCurrentSession(null);
    setPptHtml('');
    // ✅ 报告生成相关状态重置
    setUploadedReportFile(null);
    setReportSessionId(null);
    setReportProgress({ stage: '', progress: 0 });
    // ✅ 两阶段报告状态重置
    setShowTaskCard(false);
    setReportTasks([...DEFAULT_TASKS]);
    setReportOutline(null);
    setIsGeneratingPPT(false);
    setPptProgress({ stage: '', progress: 0 });
    setIsDownloading(false); // ✅ 重置下载状态
  }, [setUploadedReportFile, setReportSessionId, setIsDownloading]);
  useImperativeHandle(resetRef, () => resetAll, [resetAll]);

  const selectedModel = useMemo(() => {
    const availableModels = MODELS.filter((m): m is Model & { value: string } => m.value !== undefined);
    return availableModels.find((m) => m.value === model);
  }, [model]);

  // 处理文件上传
  const handleFileUpload = (file: File) => {
    if (mode === "report") {
      // 报告生成模式：直接触发报告生成
      setUploadedReportFile(file);
      generateReportFromFile(file);
    } else {
      // PPT模式：保存文件并设置提示词
      setUploadedFile(file);
      setPrompt(prev => prev || `为文件 "${file.name}" 生成PPT演示文稿`);
      setPptStage('upload');
      toast.success(`文件 "${file.name}" 上传成功`);
    }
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
              pendingChunksRef.current = []; // 清空待处理的 chunks
              // 同步更新 Monaco 显示骨架
              setHtml(SKELETON_HTML);

              if (reportIframeHandle) {
                reportIframeHandle.initializeReportIframe();
                console.log('[Report-Stream] iframe 已初始化为流式模式, isReady:', reportIframeHandle.isIframeReady());
              } else {
                console.warn('[Report-Stream] reportIframeHandle 不可用');
              }
              setReportProgress({ stage: 'generating', progress: 55 });
              break;

            case 'content':
              // 收到 HTML 内容片段
              if (eventData.content) {
                receivedContent += eventData.content;
                const iframeReady = reportIframeHandle?.isIframeReady() ?? false;
                console.log('[Report-Stream] 收到 content chunk, iframe ready:', iframeReady, ', chunk 长度:', eventData.content.length);

                // 检查是否需要提取 TITLE 行（只在第一次包含换行时检查）
                if (!titleExtracted && receivedContent.includes('\n')) {
                  const firstNewlineIndex = receivedContent.indexOf('\n');
                  const firstLine = receivedContent.substring(0, firstNewlineIndex).trim();

                  if (firstLine.startsWith('TITLE: ')) {
                    extractedTitle = firstLine.substring(7).trim();
                    titleExtracted = true;
                    console.log('[Report-Stream] 提取到标题:', extractedTitle);

                    // 通过直接 DOM 操作设置标题
                    if (iframeReady) {
                      reportIframeHandle!.setIframeTitle(extractedTitle);
                    }

                    // 从内容中移除 TITLE 行，获取剩余内容
                    const remainingContent = receivedContent.substring(firstNewlineIndex + 1);
                    receivedContent = remainingContent;

                    // 用累积的完整内容更新 iframe（不再逐个 chunk 追加，避免不完整 HTML 片段解析问题）
                    if (remainingContent && iframeReady) {
                      console.log('[Report-Stream] 更新 iframe 内容（提取标题后）, 累积内容长度:', remainingContent.length);
                      reportIframeHandle!.updateIframeContent(remainingContent);
                    }
                  } else {
                    // 没有 TITLE 行，用累积内容更新 iframe
                    if (iframeReady) {
                      console.log('[Report-Stream] 更新 iframe 内容（无 TITLE 行）, 累积内容长度:', receivedContent.length);
                      reportIframeHandle!.updateIframeContent(receivedContent);
                    }
                  }
                } else if (titleExtracted) {
                  // 标题已提取，用累积内容更新 iframe
                  if (iframeReady) {
                    console.log('[Report-Stream] 更新 iframe 内容, 累积内容长度:', receivedContent.length);
                    reportIframeHandle!.updateIframeContent(receivedContent);
                  }
                }
                // 如果还没收到换行，暂不更新 iframe，等待完整的第一行（标题行）

                // 同步更新 Monaco（左侧编辑器）
                setHtml(assembleFullHtml(extractedTitle || '报告生成中...', receivedContent));
                // 滚动 Monaco 编辑器到底部，显示正在生成的内容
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
  
  const handleRemoveFile = () => {
    setUploadedFile(null);
    // 如果移除的是当前使用的文件，重置所有相关状态
    setPptStage('upload');
    setOutlineData([]);
    setOriginalOutlineJSON(null);
    setRawOutlineText('');
    setPptHtml('');
    setCurrentSession(null);
  };

const generateOutlineFromFile = async () => {
    // 🔧 修改1: 如果已经有sessionDir（从历史记录恢复），则直接使用它而不是创建新的
    if (sessionDir && !uploadedFile) {
      toast.info('使用已恢复的会话');
      setIsGeneratingPPT(true);
      setPptStage('outline');
      setPptProgress({ stage: '恢复会话数据', progress: 50 });
      
      try {
        const apiClient = createPPTApiClient();
        
        // 直接获取已存在的大纲数据
        const outlineResult = await apiClient.getOutline(sessionDir);
        const outlineContent = outlineResult.outline;
        
        setRawOutlineText(outlineContent);
        const outlineJSON = cleanAndParseOutline(outlineContent);

        if (outlineJSON) {
          setOriginalOutlineJSON(outlineJSON);
          const treeData = parseOutlineToTree(outlineJSON);
          
          setOutlineData(treeData);
          setOutline(treeData);
          setUserEditedOutline?.(treeData);
          
          setPptProgress({ stage: '会话恢复完成', progress: 100 });
          setPptStage('editing');
          setPptStatus('outlining');
          
          toast.success('会话已恢复，请继续编辑大纲');
        } else {
          throw new Error("无法解析已保存的大纲");
        }
      } catch (error: any) {
        console.error('恢复会话失败:', error);
        toast.error(`恢复会话失败: ${error.message}`);
        setPptStage('upload');
        setPptStatus('idle');
      } finally {
        setIsGeneratingPPT(false);
        setPptProgress({ stage: '', progress: 0 });
      }
      return;
    }
    if (!uploadedFile) {
      toast.error('请先上传文件');
      return;
    }

    setIsGeneratingPPT(true);
    setPptStage('outline');
    setPptProgress({ stage: '上传文件并生成大纲', progress: 0 });
    let outlineContent = '';

    try {
      const apiClient = createPPTApiClient();
      
      setPptProgress({ stage: '上传文件', progress: 25 });
      const uploadResult = await apiClient.uploadFile(uploadedFile, prompt);
      
      setCurrentSession({ sessionDir: uploadResult.session_dir, prompt: uploadResult.prompt });
      // 🔧 确保sessionDir传递给父组件，以便下载按钮可用
      setSessionDir(uploadResult.session_dir);
      console.log('📝 文件上传成功，设置sessionDir:', uploadResult.session_dir);

      setPptProgress({ stage: '生成大纲', progress: 50 });

      // 渐进式大纲生成 - 支持流式显示
      let lastDisplayedPages = 0;

      outlineContent = await apiClient.generateOutline(
        uploadResult.session_dir,
        prompt,
        model as string,
        (data: any) => {
          //  console.log('🎯 收到大纲生成数据:', data);

          // 🔄 处理重试通知
          if (data.resetState || data.retry) {
            console.log('🔄 处理重试状态重置');

            // 重置所有相关状态
            setOutlineData([]);
            setOutline([]);
            lastDisplayedPages = 0;
            outlineContent = ''; // 重置累积内容

            // 显示重试提示
            const retryMessage = data.message || `正在重新生成大纲（第${data.attempt || 1}次尝试）`;
            toast.info(retryMessage, {
              id: 'outline-retry',
              duration: 3000
            });

            // 更新进度显示
            setPptProgress({
              stage: retryMessage,
              progress: 20
            });

            return; // 不执行后续的渐进式显示逻辑
          }

          if (data.content) {
            outlineContent += data.content;
          }

          // 🎯 渐进式显示逻辑
          if (data.partialOutline && data.completedPages > lastDisplayedPages) {
            lastDisplayedPages = data.completedPages;

            console.log(`🎯 渐进式显示: 显示 ${data.completedPages} 个章节`);

            // 标准化部分大纲数据
            const normalizedOutline = normalizePartialOutline(data.partialOutline);

            // 转换为树形结构并显示
            try {
              const treeData = parseOutlineToTree(normalizedOutline);
              setOutlineData(treeData);
              setOutline(treeData);

              // 更新进度显示
              const progressPercent = Math.min(50 + (data.completedPages * 10), 90);
              setPptProgress({
                stage: `生成大纲中... (${data.completedPages} 页)`,
                progress: progressPercent
              });

              // 显示渐进式提示
              toast.success(`已生成 ${data.completedPages} 页`, {
                duration: 1000,
                id: 'progressive-outline'
              });
            } catch (e) {
              console.warn('渐进式解析失败:', e);
            }
          }
        }
      );

      // 🎯 最终完整解析
      setRawOutlineText(outlineContent);
      const outlineJSON = cleanAndParseOutline(outlineContent);

      if (outlineJSON) {
        // 成功解析完整大纲
        console.log('🎯 完整大纲解析成功，章节数:', outlineJSON.pages?.length || 0);

        setOriginalOutlineJSON(outlineJSON);
        const treeData = parseOutlineToTree(outlineJSON);

        // 最终更新显示（确保显示完整大纲）
        setOutlineData(treeData);
        setOutline(treeData);
        setUserEditedOutline?.(treeData);

        setPptProgress({ stage: '大纲生成完成', progress: 100 });
        setPptStage('editing');
        setPptStatus('outlining');

        // 清除渐进式提示，显示最终完成消息
        toast.dismiss('progressive-outline');
        toast.success(`大纲生成完成！共 ${outlineJSON.pages?.length || 0} 个章节，请在编辑器中修改并提交`);
      } else {
        // API 成功，但内容无法解析
        toast.error("无法解析大纲内容，请检查后台日志或重试。");
        console.error("无法解析的大纲内容:", outlineContent);
        throw new Error("无法解析的大纲内容");
      }

    } catch (error: any) {
      // 统一处理所有错误（API错误 或 解析错误）
      console.error('生成大纲失败:', error);

      // 清理重试相关的toast
      toast.dismiss('outline-retry');
      toast.dismiss('progressive-outline');

      // 根据错误类型显示不同的提示
      if (error.message?.includes('流式中断') || error.message?.includes('重试')) {
        toast.error('大纲生成多次重试失败，请稍后再试或检查网络连接');
      } else {
        toast.error(error.message || '生成大纲失败，请稍后重试');
      }

      // 重置状态，让用户可以重新开始
      setPptStage('upload');
      setPptStatus('idle');
    } finally {
      setIsGeneratingPPT(false);
      setPptProgress({ stage: '', progress: 0 });
    }
};
  // 2. 基于编辑的大纲生成PPT
  const generatePPTFromOutline = async () => {
    if (!currentSession) {
      toast.error('无有效会话，请重新上传文件');
      return;
    }

    if (!currentOutline || currentOutline.length === 0) {
      toast.error('请先生成大纲');
      return;
    }

    setIsGeneratingPPT(true);
    setPptStage('generating');
    setPptProgress({ stage: '生成PPT', progress: 0 });
    setPptStatus('generating');

    try {
      const apiClient = createPPTApiClient();
      
      const editedOutlineJSON = treeToOutlineJSON(currentOutline, originalOutlineJSON);

      const hasOutlineChanged = JSON.stringify(editedOutlineJSON) !== JSON.stringify(originalOutlineJSON);

      if (hasOutlineChanged) {
        // 如果已修改，则先调用接口更新大纲
        await apiClient.modifyOutline(currentSession.sessionDir, JSON.stringify(editedOutlineJSON));
        toast.info("大纲已更新");
        // 更新本地的原始大纲记录，防止下次无意义的提交
        setOriginalOutlineJSON(editedOutlineJSON); 
      }

      const outlineText = JSON.stringify(editedOutlineJSON, null, 2);
      
      console.log('发送给后端的大纲JSON:', editedOutlineJSON);
      
      let pptContent = '';
      let lastPptRenderTime = 0; // PPT生成时的专用时间戳
      
      await apiClient.generatePPT(
        currentSession.sessionDir,
        // `基于以下JSON格式大纲生成PPT:\n${outlineText}`,
        `基于JSON格式大纲生成PPT`,
        model as string, // Pass the selected model
        (data: any) => {
          if (data.content) {
            pptContent += data.content;
            setPptProgress({ stage: '生成PPT', progress: 75 });
            setPptHtml(pptContent);
            
            // 🔧 PPT生成时使用更慢的刷新频率 - 每3秒更新一次
            const now = Date.now();
            if (now - lastPptRenderTime > 3000) {
              setHtml(pptContent);
              lastPptRenderTime = now;
            }
          }
        }
      );

      setPptProgress({ stage: 'PPT生成完成', progress: 100 });
      setPptHtml(pptContent);
      // 🔧 确保最终内容被显示，给用户更好的体验
      setHtml(pptContent);
      setPptStage('preview');
      setPptStatus('done');
      
      toast.success('PPT生成完成！请在右侧预览');
      onSuccess(pptContent, `基于文件 "${uploadedFile?.name}" 生成的PPT`);

    } catch (error: any) {
      console.error('生成PPT失败:', error);
      toast.error(`生成PPT失败: ${error.message}`);
      // 增加状态重置，以便用户可以重试
      setPptStage('editing');
      setPptStatus('outlining');
    } finally {
      setIsGeneratingPPT(false);
      // 仅在生成未成功时重置进度条
      if (pptStage !== 'preview') {
        setPptProgress({ stage: '', progress: 0 });
      }
    }
  };

  // 3. 下载PPT
  const downloadPPT = async () => {
    if (!currentSession) {
      toast.error('无可下载的PPT');
      return;
    }
    // 防止重复点击
    if (isDownloading) return;

    setIsDownloading(true); // <--- 在开始时设置为 true
    toast.info('正在准备下载，请稍候...'); // <--- 给予用户提示


    try {
      const apiClient = createPPTApiClient();
      const blob = await apiClient.downloadPPT(currentSession.sessionDir);
      
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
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
      setIsDownloading(false); // <--- 在结束时（无论成功失败）设置为 false
    }
  };

  const callAi = async (redesignMarkdown?: string) => {
    if (isAiWorking) return;

    // 报告模式：使用两阶段生成（V2），支持纯搜索模式
    if (mode === "report") {
      // V2：支持纯搜索模式（无文件）或文件模式
      await generateReportV2(prompt.trim() || undefined, uploadedReportFile);
      return;
    }

    if (mode === "ppt" && uploadedFile) {
      if (pptStage === 'upload') {
        await generateOutlineFromFile();
      } else if (pptStage === 'editing') {
        await generatePPTFromOutline();
      }
      return;
    }
    
    if (!redesignMarkdown && !prompt.trim() && !uploadedFileContent) return;
    
    setisAiWorking(true);
    setProviderError("");
    setThink("");
    setOpenThink(false);
    setIsThinking(true);

    let contentResponse = "";
    let thinkResponse = "";
    let lastRenderTime = 0;

    const abortController = new AbortController();
    setController(abortController);
    try {
      onNewPrompt(prompt);
      if (isFollowUp && !isTheSameHtml(html)) {
        const selectedElementHtml = selectedElement
          ? selectedElement.outerHTML
          : "";
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/agentV2/general-agent/vibe-coding/backend';
        const request = await fetch(`${API_BASE_URL}/api/ai/ask-ai`, {
          method: "PUT",
          body: JSON.stringify({
            prompt: uploadedFileContent ? `${prompt}\n\n文件内容参考:\n${uploadedFileContent}` : prompt,
            html,
            previousPrompt,
            selectedElementHtml,
            mode,
            model,
          }),
          headers: {
            "Content-Type": "application/json",
          },
          signal: abortController.signal,
        });

        if (request && request.body) {
          const res = await request.json();
          if (!request.ok) {
            if (res.openLogin) {
              toast.error("认证失败，请重试");
            } else if (res.openSelectProvider) {
              setOpenProvider(true);
              setProviderError(res.message);
            } else if (res.openProModal) {
              setOpenProModal(true);
            } else {
              toast.error(res.message);
            }
            setisAiWorking(false);
            return;
          }
          const cleanedHtml = cleanAIResponse(res.html);
          setHtml(cleanedHtml);
          toast.success("生成完成");
          setPreviousPrompt(prompt);
          setPrompt("");
          setisAiWorking(false);
          onSuccess(cleanedHtml, prompt, res.updatedLines);
          if (audio.current) audio.current.play();
        }
      } else {
        const requestBody = {
          prompt: uploadedFileContent ? `${prompt}\n\n文件内容参考:\n${uploadedFileContent}` : prompt,
          html: isTheSameHtml(html) ? "" : html,
          mode: mode,
          model,
        };
        const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/agentV2/general-agent/vibe-coding/backend';
        const request = await fetch(`${API_BASE_URL}/api/ai/ask-ai`, {
          method: "POST",
          body: JSON.stringify(requestBody),
          headers: {
            "Content-Type": "application/json",
          },
          signal: abortController.signal,
        });
        if (request && request.body) {
          const reader = request.body.getReader();
          const decoder = new TextDecoder("utf-8");
          const selectedModel = MODELS.find(
            (m) => m?.value === model
          );
          let contentThink: string | undefined = undefined;
          const read = async () => {
            const { done, value } = await reader.read();
            if (done) {
              const isJson =
                contentResponse.trim().startsWith("{") &&
                contentResponse.trim().endsWith("}");
              const jsonResponse = isJson ? JSON.parse(contentResponse) : null;
              if (jsonResponse && !jsonResponse.ok) {
                if (jsonResponse.openLogin) {
                  toast.error("认证失败，请重试");
                } else if (jsonResponse.openSelectProvider) {
                  setOpenProvider(true);
                  setProviderError(jsonResponse.message);
                } else if (jsonResponse.openProModal) {
                  setOpenProModal(true);
                } else {
                  toast.error(jsonResponse.message);
                }
                setisAiWorking(false);
                return;
              }

              toast.success("生成完成");
              setPreviousPrompt(prompt);
              setPrompt("");
              setisAiWorking(false);
              setHasAsked(true);
              if (selectedModel?.isThinker) {
                setModel(MODELS[0].value);
              }
              if (audio.current) audio.current.play();

              const cleanedHtml = cleanAIResponse(contentResponse);
              setHtml(cleanedHtml);
              onSuccess(cleanedHtml, prompt);

              return;
            }

            const chunk = decoder.decode(value, { stream: true });

            const lines = chunk.split('\n');
            for (const line of lines) {
              if (line.startsWith('data: ')) {
                try {
                  const data = JSON.parse(line.slice(6));
                  if (data.content) {
                    thinkResponse += data.content;
                    if (selectedModel?.isThinker) {
                      const thinkMatch = thinkResponse.match(/<think>[\s\S]*/)?.[0];
                      if (thinkMatch && !thinkResponse?.includes("</think>")) {
                        if ((contentThink?.length ?? 0) < 3) {
                          setOpenThink(true);
                        }
                        setThink(thinkMatch.replace("<think>", "").trim());
                        contentThink += data.content;
                        return read();
                      }
                    }
                    contentResponse += data.content;
                  }
                  if (data.done) {
                    return read();
                  }
                } catch (e) {
                  console.warn('Failed to parse SSE data:', line);
                }
              }
            }
            const newHtml = contentResponse.match(
              /<!DOCTYPE html>[\s\S]*/
            )?.[0];
            if (newHtml) {
              setIsThinking(false);
              let partialDoc = newHtml;
              if (
                partialDoc.includes("<head>") &&
                !partialDoc.includes("</head>")
              ) {
                partialDoc += "\n</head>";
              }
              if (
                partialDoc.includes("<body") &&
                !partialDoc.includes("</body>")
              ) {
                partialDoc += "\n</body>";
              }
              if (!partialDoc.includes("</html>")) {
                partialDoc += "\n</html>";
              }

              const now = Date.now();
              // 🔧 PPT模式使用更慢的刷新频率（每3秒），UI模式使用较快的刷新频率（每1.5秒）
              const refreshInterval = mode === "ppt" ? 3000 : 1500;
              if (now - lastRenderTime > refreshInterval) {
                setHtml(partialDoc);
                lastRenderTime = now;
              }

              if (partialDoc.length > 200) {
                onScrollToBottom();
              }
            }
            read();
          };

          read();
        }
      }
    } catch (error: any) {
      setisAiWorking(false);
      toast.error(error.message);
      if (error.openLogin) {
        toast.error("认证失败，请重试");
      }
    }
  };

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

  useEffect(() => {
    if (triggerPPTGeneration && pptStage === 'editing') {
      generatePPTFromOutline();
    }
  }, [triggerPPTGeneration, pptStage]);

  return (
    <div className="px-3">
      <div className="relative bg-card border border-border rounded-2xl ring-[4px] focus-within:ring-ring/30 focus-within:border-ring ring-transparent z-10 w-full group shadow-sm dark:shadow-none focus-within:shadow-md dark:focus-within:shadow-none transition-shadow duration-200">
        {/* PPT生成状态显示 */}
        {mode === "ppt" && uploadedFile && (
          <div className="px-4 py-3 border-b border-border">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-3">
                <div className="flex items-center gap-2">
                  <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                  <span className="text-sm font-medium text-blue-700 dark:text-blue-300">
                    文件: {uploadedFile.name}
                  </span>
                </div>
                {isGeneratingPPT && (
                  <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 dark:bg-blue-950 rounded-md">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-blue-700 dark:text-blue-300">
                      正在{pptProgress.stage} 
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {pptStage === 'editing' && !isGeneratingPPT && (
                  <Button
                    size="sm"
                    onClick={generatePPTFromOutline}
                    variant="ghost"
                    className="h-7 px-3 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm transition-colors"
                  >
                    生成PPT
                  </Button>
                )}
                {!isGeneratingPPT && (
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={handleRemoveFile}
                    className="h-6 w-6 p-0 text-muted-foreground hover:text-red-600"
                    title="移除文件"
                  >
                    <X className="size-3" />
                  </Button>
                )}
              </div>
            </div>
            <div className="mt-2 text-xs text-muted-foreground">
              {pptStage === 'upload' && '请点击上传按钮，开始PPT大纲生成'}
              {pptStage === 'outline' && '正在生成PPT大纲，请稍候...'}
              {pptStage === 'editing' && '大纲已生成，请在左侧编辑器中修改大纲结构'}
              {pptStage === 'generating' && '正在根据大纲生成PPT，请稍候...'}
              {pptStage === 'preview' && 'PPT生成完成，可在右侧预览'}
            </div>
          </div>
        )}
        
        {/* PPT生成完成后的下载按钮 */}
        {pptStage === 'preview' && currentSession && (
          <div className="px-4 pb-3 border-b border-border">
            <div className="flex items-center justify-between bg-green-50 dark:bg-green-950 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <div className="w-2 h-2 bg-green-500 rounded-full"></div>
                <span className="text-sm text-green-700 dark:text-green-300 font-medium">
                  PPT生成完成
                </span>
              </div>
              <Button
                size="sm"
                onClick={downloadPPT}
                disabled={isDownloading} 
                className="bg-green-600 hover:bg-green-700 text-white text-xs"
              >
                {isDownloading ? '正在准备...' : '下载PPT'} 
                {/* 下载 */}
              </Button>
            </div>
          </div>
        )}
        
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
            disabled={isAiWorking || (mode === "ppt" && pptStage !== 'upload')}
            className={classNames(
              "w-full bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground p-4 resize-none min-h-[44px] max-h-[200px] overflow-y-auto",
              {
                "!pt-2.5": selectedElement && !isAiWorking,
                "opacity-50 cursor-not-allowed": mode === "ppt" && pptStage !== 'upload'
              }
            )}
            placeholder={
              mode === "report"
                ? uploadedReportFile
                  ? "可以输入额外提示词（可选），或直接点击发送重新生成"
                  : "请先上传文件以生成报告"
                : mode === "ppt" && pptStage !== 'upload'
                ? pptStage === 'outline' 
                  ? "正在生成大纲..."
                  : pptStage === 'editing'
                  ? "请在下方大纲编辑器中修改"
                  : pptStage === 'generating'
                  ? "正在生成PPT..."
                  : "PPT已生成完成"
                : selectedElement
                ? `想要如何修改选中的元素？`
                : hasAsked
                ? "告诉聚智您想怎么修改"
                : mode === "ppt" 
                ? "请先上传文件以生成PPT"
                : "用聚智开始轻松编程"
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
                if (mode === 'ppt' && !uploadedFile) {
                  toast.error("请先上传文件再开始生成PPT");
                  return;
                }
                callAi();
              }
            }}
          />
        </div>
        {/* ✅ 两阶段报告生成任务卡片 */}
        {mode === "report" && showTaskCard && (
          <div className="px-4 py-3 border-b border-border">
            <TaskCard
              isVisible={showTaskCard}
              onClose={() => !isAiWorking && setShowTaskCard(false)}
              className="w-full"
            />
          </div>
        )}

        {/* 报告生成文件显示 */}
        {mode === "report" && uploadedReportFile && !showTaskCard && (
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

        {/* ✅ 报告生成完成后的下载按钮 - 参考PPT的实现 */}
        {mode === "report" && reportProgress.stage === 'done' && reportSessionId && (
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
            {/* 文件上传按钮 - 仅在报告模式下显示 */}
            {mode === "report" && (
              <FileUpload 
                mode={mode} 
                disabled={isAiWorking}
                onFileUpload={handleFileUpload}
              />
            )}
          </div>
          <div className="flex items-center justify-end gap-2">
            <History 
              history={htmlHistory} 
              setHtml={setHtml}
              setOutline={setOutline}
              setSessionDir={setSessionDir}
              setPptStatus={setPptStatus}
              setUserEditedOutline={setUserEditedOutline}
              mode={mode}
            />
            {/* PPT模式的文件上传按钮 - 保持在原位置 */}
            {mode === "ppt" && (
              <FileUpload 
                mode={mode} 
                disabled={isAiWorking || pptStage !== 'upload'}
                onFileUpload={handleFileUpload}
              />
            )}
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
            {/* <Button
              size="iconXs"
              disabled={
                isAiWorking || 
                (!prompt.trim() && !uploadedFile) ||
                hasAsked || 
                (mode === "ppt" && pptStage !== 'upload' && pptStage !== 'editing') 
              }
              onClick={() => callAi()} */}
              <Button
                size="iconXs"
                // 修改 disabled 属性
                disabled={
                  isAiWorking ||
                  // 报告模式：有文件或有输入即可；PPT模式：必须有文件；UI模式：必须有输入
                  (mode === 'report' ? (!prompt.trim() && !uploadedReportFile) :
                   mode === 'ppt' ? !uploadedFile : !prompt.trim()) ||
                  hasAsked ||
                  (mode === "ppt" && pptStage !== 'upload' && pptStage !== 'editing')
                }
                onClick={() => callAi()}
              className={classNames(
                "bg-black text-white hover:bg-black/50 dark:bg-white dark:text-black dark:hover:bg-white/90",
                {
                  "opacity-50 cursor-not-allowed": (mode === "ppt" && pptStage !== 'upload' && pptStage !== 'editing') || hasAsked
                }
              )}
              title={
                mode === "ppt" && uploadedFile
                  ? pptStage === 'upload' 
                    ? '生成大纲'
                    : pptStage === 'editing'
                    ? '生成PPT'
                    : '处理中...'
                  : '发送'
              }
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