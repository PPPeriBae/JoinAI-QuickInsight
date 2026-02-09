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
  console.log("[OUTLINE-PARSE] 接收到原始PPT页面内容:", responseText);
  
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
import { TemplateSelector } from "@/components/editor/ask-ai/template-selector";
import { parseOutlineToTree, treeToOutlineJSON } from "@/lib/outline-parser";
import { createPPTApiClient } from "@/lib/ppt-api";
import { getDefaultTemplate } from "@/lib/ppt-templates";

export function AskAI({
  html,
  setHtml,
  onScrollToBottom,
  isUIGenerating,  // ✅ 重命名
  setIsUIGenerating,  // ✅ 重命名
  isPPTGenerating,  // ✅ 重命名
  setIsPPTGenerating,  // ✅ 重命名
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
  onResetPPTState,  // ✅ 新增：重置PPT状态的回调函数

  // PPT工作流状态props
  pptStage,
  setPptStage,
  pptProgress,
  setPptProgress,

  // PPT数据状态props
  uploadedFile,
  setUploadedFile,
  currentSession,
  setCurrentSession,
  pptHtml,
  setPptHtml,
  outlineData,
  setOutlineData,
  rawOutlineText,
  setRawOutlineText,
  originalOutlineJSON,
  setOriginalOutlineJSON,
  isDownloading,
  setIsDownloading,
  isRestoringCheckpointRef,
  
  // ✅ 新增：模板选择props
  selectedTemplate,
  setSelectedTemplate,
  
  // ✅ 模板选择器弹窗状态props
  openTemplateSelector,
  setOpenTemplateSelector,
  
  // ✅ 传递 iframeRef 用于 beta 模板 PDF 下载
  iframeRef,
}: {
  html: string;
  setHtml: (html: string) => void;
  onScrollToBottom: () => void;
  isUIGenerating: boolean;  // ✅ 重命名
  setIsUIGenerating: React.Dispatch<React.SetStateAction<boolean>>;  // ✅ 重命名
  isPPTGenerating: boolean;  // ✅ 重命名
  setIsPPTGenerating: React.Dispatch<React.SetStateAction<boolean>>;  // ✅ 重命名
  onNewPrompt: (prompt: string) => void;
  htmlHistory?: HtmlHistory[];
  onSuccess: (h: string, p: string, n?: number[][]) => void;
  isEditableModeEnabled: boolean;
  setIsEditableModeEnabled: React.Dispatch<React.SetStateAction<boolean>>;
  selectedElement?: HTMLElement | null;
  setSelectedElement: React.Dispatch<React.SetStateAction<HTMLElement | null>>;
  mode?: "ui" | "ppt";
  setOutline: (outline: TreeNode[]) => void;
  setSessionDir: (dir: string | undefined) => void;
  setPptStatus: (status: 'idle' | 'outlining' | 'generating' | 'done') => void;
  sessionDir: string | undefined;
  currentOutline?: TreeNode[];
  triggerPPTGeneration?: boolean;
  setUserEditedOutline?: (outline: TreeNode[]) => void;
  resetRef?: React.RefObject<() => void>;
  onResetPPTState?: () => void;  // ✅ 新增：重置PPT状态的回调函数类型

  // PPT工作流状态props类型
  pptStage: 'upload' | 'outline' | 'editing' | 'generating' | 'preview';
  setPptStage: React.Dispatch<React.SetStateAction<'upload' | 'outline' | 'editing' | 'generating' | 'preview'>>;
  pptProgress: { stage: string; progress: number };
  setPptProgress: React.Dispatch<React.SetStateAction<{ stage: string; progress: number }>>;

  // PPT数据状态props类型
  uploadedFile: File | null;
  setUploadedFile: React.Dispatch<React.SetStateAction<File | null>>;
  currentSession: {sessionDir: string; prompt: string} | null;
  setCurrentSession: React.Dispatch<React.SetStateAction<{sessionDir: string; prompt: string} | null>>;
  pptHtml: string;
  setPptHtml: React.Dispatch<React.SetStateAction<string>>;
  outlineData: TreeNode[];
  setOutlineData: React.Dispatch<React.SetStateAction<TreeNode[]>>;
  rawOutlineText: string;
  setRawOutlineText: React.Dispatch<React.SetStateAction<string>>;
  originalOutlineJSON: any;
  setOriginalOutlineJSON: React.Dispatch<React.SetStateAction<any>>;
  isDownloading: boolean;
  setIsDownloading: React.Dispatch<React.SetStateAction<boolean>>;
  isRestoringCheckpointRef?: React.MutableRefObject<boolean>;  // ✅ 新增：恢复检查点标志位
  
  // ✅ 新增：模板选择props类型
  selectedTemplate: string;
  setSelectedTemplate: (template: string) => void;
  
  // ✅ 模板选择器弹窗状态props类型
  openTemplateSelector: boolean;
  setOpenTemplateSelector: React.Dispatch<React.SetStateAction<boolean>>;
  
  // ✅ iframeRef 用于 beta 模板 PDF 下载
  iframeRef?: React.RefObject<HTMLIFrameElement | null>;
}) {
  const refThink = useRef<HTMLDivElement | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);

  const [prompt, setPrompt] = useState("");
  const [hasAsked, setHasAsked] = useState(false);
  const [previousPrompt, setPreviousPrompt] = useState("");
  const [provider, setProvider] = useLocalStorage("provider", "auto");
  const [model, setModel] = useState("Qwen3-235B_sort1");  // ✅ 改为 useState，默认值为 Qwen3 235B
  const [openProvider, setOpenProvider] = useState(false);
  const [providerError, setProviderError] = useState("");
  const [openProModal, setOpenProModal] = useState(false);
  const [think, setThink] = useState<string | undefined>(undefined);
  const [openThink, setOpenThink] = useState(false);
  const [isThinking, setIsThinking] = useState(true);
  const [controller, setController] = useState<AbortController | null>(null);
  const [isFollowUp, setIsFollowUp] = useState(false);
  const [uploadedFileContent, setUploadedFileContent] = useState<string>("");
  
  // ✅ PPT模板选择状态和弹窗状态已通过props传入，不再在组件内部定义
  // PPT相关状态现在通过props传入，不再在组件内部定义

  // ✅ 添加计算属性：任一模式正在生成
  const isAnyGenerating = isUIGenerating || isPPTGenerating;

  const resetAll = useCallback(() => {
    setPrompt('');
    setHasAsked(false);
    setPreviousPrompt('');
    setThink(undefined);
    setOpenThink(false);
    setIsThinking(true);
    setIsFollowUp(false);
    setUploadedFileContent('');

    // ✅ 重置模板和模型为默认值
    setSelectedTemplate('cmit');
    setModel('Qwen3-235B_sort1');

    // 使用传入的props重置PPT相关状态
    setUploadedFile(null);
    setPptStage('upload');
    setOutlineData([]);
    setRawOutlineText('');
    setOriginalOutlineJSON(null);
    setCurrentSession(null);
    setPptHtml('');
    setIsPPTGenerating(false);  // ✅ 重命名
    setPptProgress({ stage: '', progress: 0 });
    setIsDownloading(false);
  }, [setUploadedFile, setPptStage, setOutlineData, setRawOutlineText, setOriginalOutlineJSON, setCurrentSession, setPptHtml, setIsPPTGenerating, setPptProgress, setIsDownloading, setSelectedTemplate]);
  useImperativeHandle(resetRef, () => resetAll, [resetAll]);

  const selectedModel = useMemo(() => {
    const availableModels = MODELS.filter((m): m is Model & { value: string } => m.value !== undefined);
    return availableModels.find((m) => m.value === model);
  }, [model]);

  // 处理文件上传
  const handleFileUpload = (file: File) => {
    setUploadedFile(file); // Store the raw File object directly
    // 如果当前 prompt 是之前自动生成的文件提示，则更新；否则保留用户自定义的内容
    setPrompt((prev: string) => {
      if (!prev || prev.match(/^为文件 ".*" 生成PPT演示文稿$/)) {
        return `为文件 "${file.name}" 生成PPT演示文稿`;
      }
      return prev;
    });
    setPptStage('upload');
    toast.success(`文件 "${file.name}" 上传成功`);
  };
  
  const handleRemoveFile = () => {
    // ✅ 添加确认提示
    if (!confirm('删除文件后将重置页面并清空所有内容，确定继续吗？')) {
      return;
    }

    // ✅ 调用完整的重置逻辑
    resetAll();  // 清理 AskAI 内部状态（包括 prompt）
    onResetPPTState?.();  // 清理父组件状态（大纲、HTML、sessionDir等）

    toast.info('文件已移除，页面已重置');
  };

const generateOutlineFromFile = async () => {
    // 🔧 修改1: 如果已经有sessionDir（从历史记录恢复），则直接使用它而不是创建新的
    if (sessionDir && !uploadedFile) {
      toast.info('使用已恢复的会话');
      setIsPPTGenerating(true);  // ✅ 重命名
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
          
          toast.success('会话已恢复，请继续编辑页面内容');
        } else {
          throw new Error("无法解析已保存的页面内容");
        }
      } catch (error: any) {
        console.error('恢复会话失败:', error);
        toast.error(`恢复会话失败: ${error.message}`);
        setPptStage('upload');
        setPptStatus('idle');
      } finally {
        setIsPPTGenerating(false);  // ✅ 重命名
        setPptProgress({ stage: '', progress: 0 });
      }
      return;
    }
    if (!uploadedFile) {
      toast.error('请先上传文件');
      return;
    }

    setIsPPTGenerating(true);  // ✅ 重命名
    setPptStage('outline');
    setPptProgress({ stage: '上传文件并生成页面内容', progress: 0 });
    let outlineContent = '';

    try {
      const apiClient = createPPTApiClient();
      
      setPptProgress({ stage: '上传文件', progress: 25 });
      const uploadResult = await apiClient.uploadFile(uploadedFile, prompt);
      
      setCurrentSession({ sessionDir: uploadResult.session_dir, prompt: uploadResult.prompt });
      // 🔧 确保sessionDir传递给父组件，以便下载按钮可用
      setSessionDir(uploadResult.session_dir);
      console.log('📝 文件上传成功，设置sessionDir:', uploadResult.session_dir);

      setPptProgress({ stage: '生成内容', progress: 50 });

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
            const retryMessage = data.message || `正在重新生成内容（第${data.attempt || 1}次尝试）`;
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
                stage: `生成页面中... (${data.completedPages} 页)`,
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
        console.log('🎯 完整内容解析成功，章节数:', outlineJSON.pages?.length || 0);

        setOriginalOutlineJSON(outlineJSON);
        const treeData = parseOutlineToTree(outlineJSON);

        // 最终更新显示（确保显示完整大纲）
        setOutlineData(treeData);
        setOutline(treeData);
        setUserEditedOutline?.(treeData);

        setPptProgress({ stage: '内容生成完成', progress: 100 });
        setPptStage('editing');
        setPptStatus('outlining');

        // 清除渐进式提示，显示最终完成消息
        toast.dismiss('progressive-outline');
        toast.success(`内容生成完成！共 ${outlineJSON.pages?.length || 0} 个章节，请在编辑器中修改并提交`);
      } else {
        // API 成功，但内容无法解析
        toast.error("无法解析页面内容，请检查后台日志或重试。");
        console.error("无法解析的页面内容:", outlineContent);
        throw new Error("无法解析的页面内容");
      }

    } catch (error: any) {
      // 统一处理所有错误（API错误 或 解析错误）
      console.error('生成页面失败:', error);

      // 清理重试相关的toast
      toast.dismiss('outline-retry');
      toast.dismiss('progressive-outline');

      // 根据错误类型显示不同的提示
      if (error.message?.includes('流式中断') || error.message?.includes('重试')) {
        toast.error('页面内容生成多次重试失败，请稍后再试或检查网络连接');
      } else {
        toast.error(error.message || '生成内容失败，请稍后重试');
      }

      // 重置状态，让用户可以重新开始
      setPptStage('upload');
      setPptStatus('idle');
    } finally {
      setIsPPTGenerating(false);  // ✅ 重命名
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
      toast.error('请先生成页面内容');
      return;
    }

    setIsPPTGenerating(true);  // ✅ 重命名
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
        toast.info("页面内容已更新");
        // 更新本地的原始大纲记录，防止下次无意义的提交
        setOriginalOutlineJSON(editedOutlineJSON); 
      }

      const outlineText = JSON.stringify(editedOutlineJSON, null, 2);
      
      console.log('发送给后端的页面内容JSON:', editedOutlineJSON);
      
      let pptContent = '';
      let lastPptRenderTime = 0; // PPT生成时的专用时间戳
      
      await apiClient.generatePPT(
        currentSession.sessionDir,
        // `基于以下JSON格式大纲生成PPT:\n${outlineText}`,
        `基于JSON格式页面内容生成PPT`,
        model as string, // Pass the selected model
        selectedTemplate as string, // 传递选中的模板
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
        },
        undefined // signal
      );

      setPptProgress({ stage: 'PPT生成完成', progress: 100 });
      setPptHtml(pptContent);
      // 🔧 确保最终内容被显示，给用户更好的体验
      setHtml(pptContent);
      setPptStage('preview');
      setPptStatus('done');

      // ✅ 方案A改进版：PPT生成完成后，手动恢复用户编辑的大纲
      // 确保大纲显示的是用户编辑的版本，而不是从生成的HTML解析的版本
      if (currentOutline && currentOutline.length > 0) {
        setOutline(currentOutline);
        if (setUserEditedOutline) {
          setUserEditedOutline(currentOutline);
        }
      } else {
        if (outlineData && outlineData.length > 0) {
          setOutline(outlineData);
          if (setUserEditedOutline) {
            setUserEditedOutline(outlineData);
          }
        }
      }

      toast.success('PPT生成完成！请在右侧预览');
      onSuccess(pptContent, `基于文件 "${uploadedFile?.name}" 生成的PPT`);

    } catch (error: any) {
      console.error('生成PPT失败:', error);
      toast.error(`生成PPT失败: ${error.message}`);
      // 增加状态重置，以便用户可以重试
      setPptStage('editing');
      setPptStatus('outlining');
    } finally {
      setIsPPTGenerating(false);  // ✅ 重命名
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

    // ✅ beta 模板使用浏览器打印功能导出 PDF
    if (selectedTemplate === 'beta') {
      downloadBetaAsPDF();
      return;
    }

    setIsDownloading(true); // <--- 在开始时设置为 true
    toast.info('正在准备下载，请稍候...'); // <--- 给予用户提示


    try {
      const apiClient = createPPTApiClient();
      const blob = await apiClient.downloadPPT(currentSession.sessionDir, selectedTemplate);
      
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

  // ✅ beta 模板下载 PDF 功能：使用 iframe 内容，打开新窗口打印
  const downloadBetaAsPDF = () => {
    // 直接从 iframe 获取内容，与 preview 组件使用相同的方式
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

    // 等待资源加载完成后打印
    const triggerPrint = () => {
      setTimeout(() => {
        printWindow.focus();
        printWindow.print();
      }, 500);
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

  const callAi = async (redesignMarkdown?: string) => {
    if (isAnyGenerating) return;  // ✅ 使用计算属性

    if (mode === "ppt" && uploadedFile) {
      if (pptStage === 'upload') {
        await generateOutlineFromFile();
      } else if (pptStage === 'editing') {
        await generatePPTFromOutline();
      }
      return;
    }

    if (!redesignMarkdown && !prompt.trim() && !uploadedFileContent) return;

    setIsUIGenerating(true);  // ✅ 重命名：UI模式专用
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
        const request = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/ai/ask-ai`, {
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
            setIsUIGenerating(false);  // ✅ 重命名
            return;
          }
          const cleanedHtml = cleanAIResponse(res.html);
          setHtml(cleanedHtml);
          toast.success("生成完成");
          setPreviousPrompt(prompt);
          setPrompt("");
          setIsUIGenerating(false);  // ✅ 重命名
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
        const request = await fetch(`${process.env.NEXT_PUBLIC_API_BASE_URL}/ai/ask-ai`, {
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
                setIsUIGenerating(false);  // ✅ 修复小写错误并重命名
                return;
              }

              toast.success("生成完成");
              setPreviousPrompt(prompt);
              setPrompt("");
              setIsUIGenerating(false);  // ✅ 修复小写错误并重命名
              setHasAsked(true);
              if (selectedModel?.isThinker) {
                setModel(MODELS[0].value ?? "Qwen3-235B_sort1");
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
      setIsUIGenerating(false);  // ✅ 重命名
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
      setIsUIGenerating(false);  // ✅ 重命名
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
                {isPPTGenerating && (  // ✅ 重命名
                  <div className="flex items-center gap-2 px-3 py-1 bg-blue-50 dark:bg-blue-950 rounded-md">
                    <div className="w-2 h-2 bg-blue-500 rounded-full animate-pulse"></div>
                    <span className="text-xs text-blue-700 dark:text-blue-300">
                      正在{pptProgress.stage}
                    </span>
                  </div>
                )}
              </div>
              <div className="flex items-center gap-2">
                {pptStage === 'editing' && !isPPTGenerating && (  // ✅ 重命名
                  <Button
                    size="sm"
                    onClick={generatePPTFromOutline}
                    variant="ghost"
                    className="h-7 px-3 text-xs bg-blue-600 hover:bg-blue-700 text-white rounded-md shadow-sm transition-colors"
                  >
                    生成PPT
                  </Button>
                )}
                {!isPPTGenerating && (  // ✅ 重命名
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
              {pptStage === 'upload' && '请点击发送按钮，开始PPT内容生成'}
              {pptStage === 'outline' && '正在生成PPT页面内容，请稍候...'}
              {pptStage === 'editing' && 'PPT页面内容已生成，请在左侧编辑器中修改页面内容'}
              {pptStage === 'generating' && '正在根据页面内容生成PPT，请稍候...'}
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
        {selectedElement && mode === 'ui' && (  // ✅ 只在UI模式下显示选中元素block
          <div className="px-4 pt-3">
            <SelectedHtmlElement
              element={selectedElement}
              isAiWorking={isAnyGenerating}  // ✅ 使用计算属性
              onDelete={() => setSelectedElement(null)}
            />
          </div>
        )}

        <div className="w-full relative flex items-center justify-between">
          {isAnyGenerating && (  // ✅ 使用计算属性
            <div className="absolute bg-card rounded-lg bottom-0 left-4 w-[calc(100%-30px)] h-full z-1 flex items-center justify-start max-lg:text-sm px-3">
              <div className="flex items-center justify-start gap-2">
                <Loading overlay={false} className="!size-4" />
                <p className="text-muted-foreground text-sm">
                  {isThinking ? "思考中" : "生成中"}...{" "}
                </p>
              </div>
            </div>
          )}
          <textarea
            disabled={isAnyGenerating || (mode === "ppt" && pptStage !== 'upload')}  // ✅ 使用计算属性
            className={classNames(
              "w-full bg-transparent text-sm outline-none text-foreground placeholder:text-muted-foreground p-4 resize-none min-h-[44px] max-h-[200px] overflow-y-auto",
              {
                "!pt-2.5": selectedElement && !isAnyGenerating,  // ✅ 使用计算属性
                "opacity-50 cursor-not-allowed": mode === "ppt" && pptStage !== 'upload'
              }
            )}
            placeholder={
              mode === "ppt" && pptStage !== 'upload'
                ? pptStage === 'outline' 
                  ? "正在生成页面内容..."
                  : pptStage === 'editing'
                  ? "请在内容编辑器中修改"
                  : pptStage === 'generating'
                  ? "正在生成PPT..."
                  : "PPT已生成完成"
                : selectedElement
                ? `想要如何修改选中的元素？`
                : hasAsked
                ? "告诉聚智您想怎么修改"
                : mode === "ppt" 
                ? "请先上传文件以生成PPT" // 如果是PPT模式，强制提示上传文件
                : "用聚智开始轻松编程"
                //: mode === "ppt" ? "上传文件生成PPT或输入提示词编辑内容" : "用聚智开始轻松编程"
                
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
        <div className="flex items-center justify-between gap-2 px-4 pb-3">
          <div className="flex-1 flex items-center justify-start gap-1.5">
            {/* 编辑模式和局部修改模式暂时隐藏，目前不支持这个功能 */}
              {/* <Tooltip>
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
              </Tooltip> */}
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
              isRestoringCheckpointRef={isRestoringCheckpointRef}  // ✅ 传递恢复检查点标志位
              setSelectedTemplate={setSelectedTemplate}  // ✅ 传递模板选择设置函数，用于检查点恢复时还原模板
              setUploadedFile={setUploadedFile}  // ✅ 传递上传文件设置函数，用于检查点恢复时还原文件信息
              setPptStage={setPptStage}  // ✅ 传递工作流阶段设置函数，用于检查点恢复时还原阶段状态
              setCurrentSession={setCurrentSession}  // ✅ 传递会话设置函数，用于检查点恢复时还原会话信息
            />
            <FileUpload
              mode={mode}
              disabled={isAnyGenerating || (mode === "ppt" && pptStage !== 'upload')}  // ✅ 使用计算属性
              onFileUpload={handleFileUpload}
            />
            {mode === "ppt" && (
              <TemplateSelector
                selectedTemplate={selectedTemplate as string}
                onTemplateChange={setSelectedTemplate}
                open={openTemplateSelector}
                onClose={setOpenTemplateSelector}
                disabled={pptStage === 'generating' || pptStage === 'preview'}  // ✅ 只在生成中和生成后置灰
                // disabled={pptStage === 'generating'}  // ✅ 只在生成中置灰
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
              disabled={mode === "ppt" && (pptStage !== 'upload')}  // ✅ PPT模式下只在上传阶段可选择模型
            />
            {/* <Button
              size="iconXs"
              disabled={
                isAnyGenerating ||  // ✅ 使用计算属性
                (!prompt.trim() && !uploadedFile) ||
                hasAsked ||
                (mode === "ppt" && pptStage !== 'upload' && pptStage !== 'editing')
              }
              onClick={() => callAi()} */}
              <Button
                size="iconXs"
                // 修改 disabled 属性
                disabled={
                  isAnyGenerating ||  // ✅ 使用计算属性
                  (mode === 'ppt' ? !uploadedFile : !prompt.trim()) ||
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
                    ? '生成内容'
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
                    setModel(MODELS[0].value ?? "Qwen3-235B_sort1");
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