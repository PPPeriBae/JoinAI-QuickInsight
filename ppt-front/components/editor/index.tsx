"use client";
import { useRef, useState, useCallback } from "react";
import { toast } from "sonner";
import { editor } from "monaco-editor";
import Editor from "@monaco-editor/react";
import { CopyIcon } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  useCopyToClipboard,
  useEvent,
  useLocalStorage,
  useMount,
  useUnmount,
  useUpdateEffect,
} from "react-use";
import classNames from "classnames";
import { useRouter, useSearchParams } from "next/navigation";

import { Header } from "@/components/editor/header";
import { defaultHTML } from "@/lib/consts";
import { useEditor } from "@/hooks/useEditor";
import { Preview } from "@/components/editor/preview";
import { AskAI } from "@/components/editor/ask-ai";
import { Project, HtmlHistory } from "@/types";
import { isTheSameHtml } from "@/lib/compare-html-diff";
import { useTheme } from "@/components/contexts/theme-context";
import { TreeOutlineEditor, TreeNode } from "@/components/editor/tree-editor";
import { htmlToOutline, outlineToHtml, outlineToPrompt, outlineToText } from "@/lib/outline-converter";
import { configureMonaco } from "@/lib/monaco-config";

// 配置Monaco Editor使用本地文件（离线模式）
if (typeof window !== 'undefined') {
  configureMonaco();
}


export const AppEditor = ({ project }: { project?: Project | null }) => {
  const [htmlStorage, , removeHtmlStorage] = useLocalStorage("html_content");
  const [, copyToClipboard] = useCopyToClipboard();
  const { theme } = useTheme();
  const { html, setHtml, htmlHistory, setHtmlHistory, setPrompts } = useEditor(project?.html ?? (htmlStorage as string) ?? defaultHTML);
  const searchParams = useSearchParams();
  const router = useRouter();
  const deploy = searchParams?.get("deploy") === "true";

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLDivElement>(null);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const resizer = useRef<HTMLDivElement>(null);
  const monacoRef = useRef<any>(null);

  const [currentTab, setCurrentTab] = useState("chat");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [isResizing, setIsResizing] = useState(false);

  // ✅ 状态管理重构：分离 UI 和 PPT 的生成状态
  const [isUIGenerating, setIsUIGenerating] = useState(false);  // UI模式专用
  const [isPPTGenerating, setIsPPTGenerating] = useState(false); // PPT模式专用

  // 计算属性：任一模式正在生成
  const isAnyGenerating = isUIGenerating || isPPTGenerating;

  const [isEditableModeEnabled, setIsEditableModeEnabled] = useState(false);
  const [selectedElement, setSelectedElement] = useState<HTMLElement | null>(
    null
  );
  const [mode, setMode] = useState<"ui" | "ppt">("ppt");

  const [outline, setOutline] = useState<TreeNode[]>([]);

  // PPT流程相关状态 - 提升到父组件以避免模式切换时状态丢失
  const [sessionDir, setSessionDir] = useState<string | undefined>(undefined);
  const [pptStatus, setPptStatus] = useState<'idle' | 'outlining' | 'generating' | 'done'>('idle');
  const [userEditedOutline, setUserEditedOutline] = useState<TreeNode[]>([]); // 保存用户编辑的大纲

  // PPT工作流状态 - 从AskAI组件提升到父组件
  const [pptStage, setPptStage] = useState<'upload' | 'outline' | 'editing' | 'generating' | 'preview'>('upload');
  const [pptProgress, setPptProgress] = useState({ stage: '', progress: 0 });

  // PPT数据状态 - 从AskAI组件提升到父组件
  const [uploadedFile, setUploadedFile] = useState<File | null>(null);
  const [currentSession, setCurrentSession] = useState<{sessionDir: string; prompt: string} | null>(null);
  const [pptHtml, setPptHtml] = useState<string>('');
  const [outlineData, setOutlineData] = useState<TreeNode[]>([]);

  // ✅ 计算大纲是否为只读模式：只有在大纲编辑阶段才可以编辑
  // pptStage = 'editing' 专门用来标识大纲编辑阶段
  const isOutlineReadonly = pptStage !== 'editing';
  const [rawOutlineText, setRawOutlineText] = useState<string>('');
  const [originalOutlineJSON, setOriginalOutlineJSON] = useState<any>(null);
  const [isDownloading, setIsDownloading] = useState(false);
  
  // ✅ PPT模板选择状态（每次刷新都恢复为默认值 cmit）
  const [selectedTemplate, setSelectedTemplate] = useState('cmit');
  
  // ✅ 模板选择器弹窗状态（从AskAI组件提升到父组件）
  const [openTemplateSelector, setOpenTemplateSelector] = useState(false);


  // 定义一个重置AskAI组件的引用
  const resetAskAI = useRef<() => void>(() => {});

  // ✅ 添加标志位：标记是否正在恢复检查点
  const isRestoringCheckpoint = useRef<boolean>(false);

  // ✅ 重置PPT相关状态的函数，供AskAI组件调用（用于删除文件时重置）
  const resetPPTState = useCallback(() => {
    // 清理父组件的PPT相关状态
    const initialOutline = htmlToOutline(defaultHTML);
    setOutline(initialOutline);
    setHtml(defaultHTML);
    setSessionDir(undefined);
    setPptStatus('idle');
    setUserEditedOutline(initialOutline);
    setPptHtml('');
    setOutlineData([]);
    setRawOutlineText('');
    setOriginalOutlineJSON(null);
    setPptStage('upload');
    setPptProgress({ stage: '', progress: 0 });
    setUploadedFile(null);
    setCurrentSession(null);
    setIsPPTGenerating(false);
    setIsDownloading(false);
    setSelectedElement(null);
    setIsEditableModeEnabled(false);
    // ✅ 重置模板为默认值
    setSelectedTemplate('cmit');
  }, [setHtml]);

  const handleReset = () => {
    if (isAnyGenerating) {  // ✅ 使用计算属性
      toast.warning("正在等待 AI 生成完成");
      return;
    }
    
    // 修改为与主项目一致的重置逻辑：新建项目而非完全重置
    if (window.confirm("重置页面后将清空所有内容，确定继续吗？")) {
      // 🔧 修复1: 在重置前保存当前PPT状态到历史记录 - 只有PPT状态为done时才保存
      if (mode === "ppt" && pptStatus === 'done' && (outline.length > 0 || sessionDir)) {
        const currentHistory = [...htmlHistory];
        // 查找是否已存在相同sessionDir的记录
        const existingIndex = sessionDir ? currentHistory.findIndex(item => item.sessionDir === sessionDir) : -1;
  
        const historyItem: HtmlHistory = {
          html: html,
          createdAt: new Date(),
          prompt: `重置前的PPT状态 - ${new Date().toLocaleString()}`,
          // PPT相关数据
          outline: outline.length > 0 ? [...outline] : undefined,
          sessionDir: sessionDir,
          pptStatus: pptStatus,
          templateId: selectedTemplate,  // ✅ 保存模板ID，避免覆写时丢失
          uploadedFileName: uploadedFile?.name || undefined,  // ✅ 保存上传文件名
        };
        if (existingIndex !== -1) {
          // 如果找到相同sessionDir的记录，更新该记录
          currentHistory[existingIndex] = historyItem;
          toast.info('已更新当前PPT的历史记录');
        } else {
          // 如果没有找到相同sessionDir的记录，添加新记录
          currentHistory.unshift(historyItem);
          toast.info('已保存当前完成的PPT到历史记录');
        }
        setHtmlHistory(currentHistory);
        // console.log('💾 已保存重置前的完成状态PPT到历史记录');
      } else if (mode === "ppt" && pptStatus !== 'done' && (outline.length > 0 || sessionDir || pptStatus !== 'idle')) {
        // console.log('⚠️ PPT未完成，跳过历史记录保存', { pptStatus, outlineLength: outline.length, sessionDir });
        toast.info('PPT未生成，将直接重置页面');
      }
      
      // console.log('重置页面，使用默认HTML:', defaultHTML);
      
      // 1. 重置HTML内容（不删除历史记录）
      setHtml(defaultHTML);
      removeHtmlStorage();
      
      // 2. 重置编辑器光标位置（与主项目保持一致）
      if (editorRef.current) {
        requestAnimationFrame(() => {
          const model = editorRef.current?.getModel();
          if (model) {
            const lineCount = model.getLineCount();
            editorRef.current?.revealLine(lineCount);
            editorRef.current?.setPosition({ 
              lineNumber: lineCount, 
              column: model.getLineMaxColumn(lineCount) 
            });
          }
        });
      }
      
      // 3. 重置PPT相关状态（保持项目结构）
      if (mode === "ppt") {
        const initialOutline = htmlToOutline(defaultHTML);
        setOutline(initialOutline);
        setUserEditedOutline(initialOutline);
        setSessionDir(undefined);
        setPptStatus('idle');

        // 重置新提升的PPT状态
        setPptStage('upload');
        setIsPPTGenerating(false);  // ✅ 重命名
        setPptProgress({ stage: '', progress: 0 });
        setUploadedFile(null);
        setCurrentSession(null);
        setPptHtml('');
        setOutlineData([]);
        setRawOutlineText('');
        setOriginalOutlineJSON(null);
        setIsDownloading(false);
      }
      
      // 4. 💾 保留历史记录（与主项目保持一致）
      // setHtmlHistory([]); // 注释掉这行，保留历史记录
      
      // 5. 重置选中元素状态
      setSelectedElement(null);
      setIsEditableModeEnabled(false);

      // 6. 调用AskAI组件的重置函数，清空上传文件和聊天记录
      if (resetAskAI.current) {
        resetAskAI.current();
      }
      
      // 7. 显示新建项目成功提示
      toast.success("页面已重置");
    }
  };

  const handleModeChange = (newMode: "ui" | "ppt" | "report") => {
    if (newMode === "ui") {
      const confirmed = window.confirm(
        "即将跳转到 UI 助手页面，当前的工作进度可能会丢失。\n确定要继续吗？"
      );

      if (confirmed) {
        const uiServiceUrl = process.env.NEXT_PUBLIC_UI_SERVICE_URL || "http://localhost:3010/agentV2/general-agent/vibe-coding";
        toast.info("正在跳转到 UI 助手...");
        window.location.href = uiServiceUrl;
      }
    } else if(newMode === "ppt"){
      const confirmed = window.confirm(
        "即将跳转到 PPT 助手页面，当前的工作进度可能会丢失。\n确定要继续吗？"
      );

      if (confirmed) {
        const pptServiceUrl = process.env.NEXT_PUBLIC_PPT_SERVICE_URL || "http://localhost:3011/agentV2/general-agent/ppt";
        toast.info("正在跳转到 PPT 助手...");
        window.location.href = pptServiceUrl;
      }
    } else if (newMode === "report") {
      const confirmed = window.confirm(
        "即将跳转到 聚智快览 页面，当前的工作进度可能会丢失。\n确定要继续吗？"
      );

      if (confirmed) {
        const reportServiceUrl = process.env.NEXT_PUBLIC_REPORT_SERVICE_URL || "http://localhost:3012/agentV2/general-agent/report";
        toast.info("正在跳转到 聚智快览...");
        window.location.href = reportServiceUrl;
      }
    } else {
      setMode(newMode);
    }
  };

  // ✅ 复制大纲内容的处理函数
  const handleCopyOutline = () => {
    const outlineText = outlineToText(outline);  // ✅ 使用新函数，只复制纯大纲内容
    copyToClipboard(outlineText);
    toast.success("已复制页面内容");
  };

  const resetLayout = () => {
    if (!editor.current || !preview.current) return;
    if (window.innerWidth >= 1024) {
      const resizerWidth = resizer.current?.offsetWidth ?? 8;
      const availableWidth = window.innerWidth - resizerWidth;
      
      let initialEditorWidth: number;
      let initialPreviewWidth: number;
      
      if (mode === "ppt") {
        initialEditorWidth = availableWidth * 0.4;
        initialPreviewWidth = availableWidth - initialEditorWidth;
      } else {
        initialEditorWidth = availableWidth / 3;
        initialPreviewWidth = availableWidth - initialEditorWidth;
      }
      
      editor.current.style.width = `${initialEditorWidth}px`;
      preview.current.style.width = `${initialPreviewWidth}px`;
    } else {
      editor.current.style.width = "";
      preview.current.style.width = "";
    }
  };

  const handleResize = (e: MouseEvent) => {
    if (!editor.current || !preview.current || !resizer.current) return;

    const resizerWidth = resizer.current.offsetWidth;
    const minWidth = 100;
    const maxWidth = window.innerWidth - resizerWidth - minWidth;

    const editorWidth = e.clientX;
    const clampedEditorWidth = Math.max(
      minWidth,
      Math.min(editorWidth, maxWidth)
    );
    const calculatedPreviewWidth =
      window.innerWidth - clampedEditorWidth - resizerWidth;

    editor.current.style.width = `${clampedEditorWidth}px`;
    preview.current.style.width = `${calculatedPreviewWidth}px`;
  };

  const handleMouseDown = () => {
    setIsResizing(true);
    document.addEventListener("mousemove", handleResize);
    document.addEventListener("mouseup", handleMouseUp);
  };

  const handleMouseUp = () => {
    setIsResizing(false);
    document.removeEventListener("mousemove", handleResize);
    document.removeEventListener("mouseup", handleMouseUp);
  };

  const handleRefreshIframe = () => {
    if (iframeRef?.current) {
      const iframe = iframeRef.current;
      const content = iframe.srcdoc;
      iframe.srcdoc = "";
      setTimeout(() => {
        iframe.srcdoc = content;
      }, 10);
    }
  };

  const handleOutlineChange = (newOutline: TreeNode[]) => {
    setOutline(newOutline);
    // 当用户编辑大纲时，保存编辑后的大纲
    setUserEditedOutline(newOutline);
  };

  // 触发AskAI组件的PPT生成功能
  const [triggerPPTGeneration, setTriggerPPTGeneration] = useState(false);

  const handleOutlineSubmit = async (outlineData: TreeNode[]) => {
    // 保存用户编辑的大纲
    setUserEditedOutline(outlineData);
    setOutline(outlineData);
    // 触发PPT生成
    setTriggerPPTGeneration(true);
    // 重置触发状态
    setTimeout(() => setTriggerPPTGeneration(false), 100);
  };

  const handleDownload = () => {
    if (pptStatus !== 'done' || !sessionDir) {
      toast.warning("PPT尚未生成或会话已丢失");
      return;
    }
    toast.info("正在准备下载...");
    const downloadUrl = `${process.env.NEXT_PUBLIC_API_BASE_URL}/ppt/download`;
    const filename = `${sessionDir}.pptx`;
    
    const formData = new FormData();
    formData.append("session_dir", sessionDir);

    fetch(downloadUrl, {
      method: 'POST',
      body: formData,
    })
    .then(response => {
      if (!response.ok) {
        throw new Error(`下载失败: ${response.statusText}`);
      }
      return response.blob();
    })
    .then(blob => {
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.style.display = 'none';
      a.href = url;
      a.download = filename;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
    })
    .catch(error => {
      console.error("下载错误:", error);
      toast.error(error.message);
    });
  };

  useMount(() => {
    if (deploy && project?._id) {
      toast.success("部署成功", {
        action: {
          label: "See Project",
          onClick: () => {
            window.open(
              `https://huggingface.co/spaces/${project?.space_id}`,
              "_blank"
            );
          },
        },
      });
      router.replace(`/projects/${project?.space_id}`);
    }
    if (htmlStorage) {
      removeHtmlStorage();
    }

    if (mode === "ppt") {
      const initialHtml = project?.html ?? (htmlStorage as string) ?? defaultHTML;
      const initialOutline = htmlToOutline(initialHtml);
      setOutline(initialOutline);
    }

    resetLayout();
    if (!resizer.current) return;
    resizer.current.addEventListener("mousedown", handleMouseDown);
    window.addEventListener("resize", resetLayout);
  });

  useUnmount(() => {
    document.removeEventListener("mousemove", handleResize);
    document.removeEventListener("mouseup", handleMouseUp);
    if (resizer.current) {
      resizer.current.removeEventListener("mousedown", handleMouseDown);
    }
    window.removeEventListener("resize", resetLayout);
  });

  useEvent("beforeunload", (e) => {
    if (isAnyGenerating || !isTheSameHtml(html)) {  // ✅ 使用计算属性
      e.preventDefault();
      return "";
    }
  });

  useUpdateEffect(() => {
    if (currentTab === "chat") {
      resetLayout();
      if (resizer.current) {
        resizer.current.addEventListener("mousedown", handleMouseDown);
      }
    } else {
      if (preview.current) {
        preview.current.style.width = "100%";
      }
    }
  }, [currentTab]);

  useUpdateEffect(() => {
    resetLayout();
  }, [mode]);

  const handleEditorValidation = (markers: editor.IMarker[]) => {
    console.log("Editor validation markers:", markers);
  };

  useUpdateEffect(() => {
    // ✅ 如果正在恢复检查点，跳过自动解析逻辑
    if (isRestoringCheckpoint.current) {
      return;
    }

    // 只在特定条件下才自动解析大纲，避免干扰历史回溯
    if (mode === "ppt" && html && pptStatus === 'idle') {
      // 在 idle 状态下，如果没有用户编辑的大纲或者大纲为空，才自动解析
      if (userEditedOutline.length === 0) {
        const newOutline = htmlToOutline(html);
        setOutline(newOutline);
        setUserEditedOutline(newOutline);
      }
    }
    // 在PPT生成过程中，确保大纲仍然显示用户编辑的内容
    else if (mode === "ppt" && pptStatus !== 'idle' && userEditedOutline.length > 0) {
      setOutline(userEditedOutline);
    }
  }, [html, mode, pptStatus, userEditedOutline.length]);

  // 从HTML中提取文件名的辅助函数
  const extractTitleFromHtml = useCallback((htmlString: string): string => {
    const titleMatch = htmlString.match(/<title[^>]*>(.*?)<\/title>/i);
    return titleMatch ? titleMatch[1] : '未命名PPT';
  }, []);

  // 统一的检查点保存函数
  const saveCheckpoint = useCallback((type: 'generate' | 'edit', htmlContent?: string) => {
    if (!sessionDir || mode !== "ppt") return;

    const htmlToUse = htmlContent || html;
    if (!htmlToUse) return;

    setHtmlHistory(prevHistory => {
      const currentHistory = [...prevHistory];

      // ✅ 查找当前 sessionDir 的生成记录，获取文件名
      const generateRecord = currentHistory.find(
        item => item.sessionDir === sessionDir && !item.sessionDir?.includes('_edit_')
      );

      let fileName: string;
      if (type === 'generate') {
        // 生成时：从HTML中提取文件名
        fileName = extractTitleFromHtml(htmlToUse);
      } else {
        // 编辑时：优先使用生成记录的文件名
        if (generateRecord) {
          // 从生成记录的 prompt 中提取文件名
          // "PPT生成-文件名" -> "文件名"
          fileName = generateRecord.prompt.replace('PPT生成-', '');
        } else {
          // 如果找不到生成记录，从HTML中提取
          fileName = extractTitleFromHtml(htmlToUse);
        }
      }

      const promptText =
        type === 'generate' ? `PPT生成-${fileName}` :
        `手动编辑-${fileName}`;

      // ✅ 生成唯一的 sessionDir
      // 生成：使用原始 sessionDir
      // 编辑：使用 sessionDir_edit_timestamp
      const uniqueSessionDir =
        type === 'generate' ? sessionDir :
        `${sessionDir}_edit_${Date.now()}`;

      // ✅ 查找是否已存在相同 uniqueSessionDir 的记录
      const existingIndex = currentHistory.findIndex(item => item.sessionDir === uniqueSessionDir);

      const historyItem: HtmlHistory = {
        html: htmlToUse,
        createdAt: existingIndex !== -1
          ? currentHistory[existingIndex].createdAt  // 保留原有时间戳
          : new Date(),                               // 新记录使用当前时间
        prompt: promptText,
        outline: [...outline],
        sessionDir: uniqueSessionDir,  // ✅ 使用唯一的 sessionDir
        pptStatus: 'done',
        templateId: selectedTemplate,  // ✅ 保存当前模板ID，用于检查点恢复时还原模板
        uploadedFileName: uploadedFile?.name || undefined,  // ✅ 保存上传文件名，用于检查点恢复时显示文件信息
      };

      if (existingIndex !== -1) {
        // 如果已存在，覆盖更新
        currentHistory[existingIndex] = historyItem;
      } else {
        // 如果不存在，新增记录
        currentHistory.unshift(historyItem);
      }

      return currentHistory;
    });

    toast.success(type === 'generate' ? '已保存到历史记录' : 'PPT编辑已保存到历史记录');
  }, [sessionDir, html, mode, outline, extractTitleFromHtml, selectedTemplate, uploadedFile]);

  // 统一的历史记录保存逻辑 - 当PPT状态变为done时保存
  useUpdateEffect(() => {
    // ✅ 恢复检查点时跳过，避免不必要的覆写和误导提示
    if (isRestoringCheckpoint.current) {
      return;
    }
    if (pptStatus === 'done') {
      saveCheckpoint('generate');
    }
  }, [pptStatus]); // ✅ 移除 saveCheckpoint，避免无限循环

  return (
    <section className="h-[100dvh] bg-background flex flex-col">
      <Header
        tab={currentTab}
        onNewTab={setCurrentTab}
        device={device}
        setDevice={setDevice}
        onRefresh={handleRefreshIframe}
        mode={mode}
        onModeChange={handleModeChange}
        onReset={handleReset}
      />
      <main className="bg-background flex-1 max-lg:flex-col flex w-full max-lg:h-[calc(100%-82px)] relative">
        {currentTab === "chat" && (
          <>
            <div
              ref={editor}
              className="bg-card relative flex-1 overflow-hidden h-full flex flex-col gap-2 pb-3"
            >
              {mode === "ui" && (
                <CopyIcon
                  className="size-4 absolute top-2 right-5 text-muted-foreground hover:text-foreground z-10 cursor-pointer"
                  onClick={() => {
                    copyToClipboard(html);
                    toast.success("已复制HTML");
                  }}
                />
              )}

              <div className="flex-1 relative">
                {mode === "ui" ? (
                  <Editor
                    defaultLanguage="html"
                    theme={theme === "light" ? "vs" : "vs-dark"}
                    className={classNames(
                      "h-full w-full bg-card transition-all duration-200",
                      {
                        "pointer-events-none": isAnyGenerating,  // ✅ 使用计算属性
                      }
                    )}
                    options={{
                      colorDecorators: true,
                      fontLigatures: true,
                      minimap: { enabled: false },
                      scrollbar: {
                        horizontal: "hidden",
                      },
                      wordWrap: "on",
                      automaticLayout: true,
                    }}
                    value={html}
                    onChange={(value) => {
                      const newValue = value ?? "";
                      setHtml(newValue);
                    }}
                    onMount={(editor, monaco) => {
                      editorRef.current = editor;
                      monacoRef.current = monaco;
                      
                      requestAnimationFrame(() => {
                        const model = editor.getModel();
                        if (model) {
                          const lineCount = model.getLineCount();
                          editor.revealLine(lineCount);
                          editor.setPosition({ 
                            lineNumber: lineCount, 
                            column: model.getLineMaxColumn(lineCount) 
                          });
                        }
                      });
                    }}
                    onValidate={handleEditorValidation}
                  />
                ) : (
                  <div className={classNames(
                    "h-full w-full bg-card p-4 overflow-y-auto transition-all duration-200",
                    {
                      // ✅ 只在PPT生成阶段置灰，大纲生成阶段不置灰
                      "pointer-events-none opacity-50": pptStatus === 'generating',
                    }
                  )}>
                    <TreeOutlineEditor
                      data={outline}
                      onChange={handleOutlineChange}
                      onSubmit={handleOutlineSubmit}
                      readonly={isOutlineReadonly}  // ✅ 传递只读状态
                      onCopy={handleCopyOutline}  // ✅ 传递复制回调
                    />
                  </div>
                )}
              </div>

              <div className="bg-card border-t border-border">
                <AskAI
                  html={mode === "ppt" ? outlineToPrompt(outline) : html}
                  setHtml={(newHtml: string) => {
                    setHtml(newHtml);
                    if (mode === "ppt") {
                      const newOutline = htmlToOutline(newHtml);
                      setOutline(newOutline);
                    }
                  }}
                  htmlHistory={htmlHistory}
                  onSuccess={(finalHtml: string, p: string, updatedLines?: number[][]) => {
                    // 只在非PPT模式下保存历史记录，PPT模式的历史记录由状态监听器处理
                    if (mode === "ui") {
                    const currentHistory = [...htmlHistory];
                      const historyItem: HtmlHistory = {
                      html: finalHtml,
                      createdAt: new Date(),
                      prompt: p,
                      };
                      currentHistory.unshift(historyItem);
                    setHtmlHistory(currentHistory);
                    }
                    
                    setSelectedElement(null);
                    if (window.innerWidth <= 1024) {
                      setCurrentTab("preview");
                    }
                    if (updatedLines && updatedLines?.length > 0) {
                      const decorations = updatedLines.map((line) => ({
                        range: new monacoRef.current.Range(
                          line[0],
                          1,
                          line[1],
                          1
                        ),
                        options: {
                          inlineClassName: "matched-line",
                        },
                      }));
                      setTimeout(() => {
                        editorRef?.current?.getModel()?.deltaDecorations([], decorations);
                        editorRef.current?.revealLine(updatedLines[0][0]);
                      }, 100);
                    }
                  }}
                  isUIGenerating={isUIGenerating}  // ✅ 重命名
                  setIsUIGenerating={setIsUIGenerating}  // ✅ 重命名
                  isPPTGenerating={isPPTGenerating}  // ✅ 重命名
                  setIsPPTGenerating={setIsPPTGenerating}  // ✅ 重命名
                  onNewPrompt={(prompt: string) => {
                    setPrompts((prev) => [...prev, prompt]);
                  }}
                  onScrollToBottom={() => {
                    editorRef.current?.revealLine(
                      editorRef.current?.getModel()?.getLineCount() ?? 0
                    );
                  }}
                  isEditableModeEnabled={isEditableModeEnabled}
                  setIsEditableModeEnabled={setIsEditableModeEnabled}
                  selectedElement={selectedElement}
                  setSelectedElement={setSelectedElement}
                  mode={mode}
                  setOutline={setOutline}
                  setSessionDir={setSessionDir}
                  setPptStatus={setPptStatus}
                  sessionDir={sessionDir}
                  currentOutline={outline}
                  triggerPPTGeneration={triggerPPTGeneration}
                  setUserEditedOutline={setUserEditedOutline}
                  resetRef={resetAskAI}
                  onResetPPTState={resetPPTState}  // ✅ 传递重置PPT状态的函数

                  // PPT工作流状态props
                  pptStage={pptStage}
                  setPptStage={setPptStage}
                  pptProgress={pptProgress}
                  setPptProgress={setPptProgress}

                  // PPT数据状态props
                  uploadedFile={uploadedFile}
                  setUploadedFile={setUploadedFile}
                  currentSession={currentSession}
                  setCurrentSession={setCurrentSession}
                  pptHtml={pptHtml}
                  setPptHtml={setPptHtml}
                  outlineData={outlineData}
                  setOutlineData={setOutlineData}
                  rawOutlineText={rawOutlineText}
                  setRawOutlineText={setRawOutlineText}
                  originalOutlineJSON={originalOutlineJSON}
                  setOriginalOutlineJSON={setOriginalOutlineJSON}
                  isDownloading={isDownloading}
                  setIsDownloading={setIsDownloading}
                  isRestoringCheckpointRef={isRestoringCheckpoint}  // ✅ 传递恢复检查点标志位
                  
                  // ✅ PPT模板选择props
                  selectedTemplate={selectedTemplate}
                  setSelectedTemplate={setSelectedTemplate}
                  
                  // ✅ 模板选择器弹窗状态props
                  openTemplateSelector={openTemplateSelector}
                  setOpenTemplateSelector={setOpenTemplateSelector}
                  
                  // ✅ 传递 iframeRef 用于 beta 模板 PDF 下载
                  iframeRef={iframeRef}
                  />
              </div>
            </div>
            <div
              ref={resizer}
              className="bg-border hover:bg-sky-500 active:bg-sky-500 w-1.5 cursor-col-resize h-full max-lg:hidden transition-colors"
            />
          </>
        )}
        <Preview
          html={html}
          isResizing={isResizing}
          isUIGenerating={isUIGenerating}  // ✅ 重命名
          isPPTGenerating={isPPTGenerating}  // ✅ 新增
          ref={preview}
          device={device}
          currentTab={currentTab}
          isEditableModeEnabled={isEditableModeEnabled}
          iframeRef={iframeRef}
          onClickElement={(element: HTMLElement) => {
            setIsEditableModeEnabled(false);
            setSelectedElement(element);
            setCurrentTab("chat");
          }}
          mode={mode}
          onHtmlChange={(newHtml: string) => {
            if (mode === "ppt") {
              // PPT 需要保留完整文档（含 head 中的 echarts 等依赖）
              setHtml(newHtml);
              return;
            }
            // UI 模式保持原行为，仅存 body 内容
            const parser = new DOMParser();
            const doc = parser.parseFromString(newHtml, 'text/html');
            const bodyContent = doc.body.innerHTML;
            setHtml(bodyContent);
          }}
          sessionDir={sessionDir}
          pptStatus={pptStatus}
          saveCheckpoint={saveCheckpoint}
          isDownloading={isDownloading}  // ✅ 新增：传递下载状态
          setIsDownloading={setIsDownloading}  // ✅ 新增：传递下载状态设置函数
          uploadedFile={uploadedFile}  // ✅ 新增：传递上传的文件信息
          selectedTemplate={selectedTemplate}  // ✅ 新增：传递模板选择
          setSelectedTemplate={setSelectedTemplate}  // ✅ 新增：传递模板选择设置函数
          setOpenTemplateSelector={setOpenTemplateSelector}  // ✅ 新增：传递模板选择器弹窗控制函数
        />
      </main>
    </section>
  );
};