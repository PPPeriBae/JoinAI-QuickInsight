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
// Report mode doesn't need outline editor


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
  const [isAiWorking, setIsAiWorking] = useState(false);
  const [isEditableModeEnabled, setIsEditableModeEnabled] = useState(false);
  const [selectedElement, setSelectedElement] = useState<HTMLElement | null>(
    null
  );
  const [mode] = useState<"ui" | "ppt" | "report">("report");

  // 报告生成相关状态
  const [uploadedReportFile, setUploadedReportFile] = useState<File | null>(null);
  const [reportSessionId, setReportSessionId] = useState<string | null>(null);
  const [isDownloading, setIsDownloading] = useState(false);

  // ✅ 重置报告相关状态的函数，供AskAI组件调用（用于删除文件时重置）
  const resetReportState = useCallback(() => {
    // 清理报告相关状态
      setHtml(defaultHTML);
    setUploadedReportFile(null);
    setReportSessionId(null);
    setSelectedElement(null);
    setIsEditableModeEnabled(false);
      removeHtmlStorage();
      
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
  }, [setHtml, removeHtmlStorage]);

  const handleReset = () => {
    if (isAiWorking) {
      toast.warning("正在等待 AI 生成完成");
      return;
    }
    
    if (window.confirm("重置页面后将清空所有内容，确定继续吗？")) {
      resetReportState();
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
    }
    // Report模式不需要跳转，因为我们已经在报告页面了
  }; 

  const resetLayout = () => {
    if (!editor.current || !preview.current) return;
    if (window.innerWidth >= 1024) {
      const resizerWidth = resizer.current?.offsetWidth ?? 8;
      const availableWidth = window.innerWidth - resizerWidth;
      
      let initialEditorWidth: number;
      let initialPreviewWidth: number;
      
      if (mode === "ppt") {
        initialEditorWidth = availableWidth * 0.35;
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

  // Report mode doesn't need outline or PPT download functions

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
    if (isAiWorking || !isTheSameHtml(html)) {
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

  // Report mode doesn't need PPT-related useUpdateEffect hooks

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
              className="bg-card relative flex-1 overflow-hidden h-full flex flex-col"
            >
              <CopyIcon
                className="size-4 absolute top-2 right-5 text-muted-foreground hover:text-foreground z-10 cursor-pointer"
                onClick={() => {
                  if (mode === "ppt") {
                    const outlineText = outlineToPrompt(outline);
                    copyToClipboard(outlineText);
                    toast.success("已复制页面内容");
                  } else {
                    copyToClipboard(html);
                    toast.success("已复制HTML");
                  }
                }}
              />
              
              <div className="flex-1 relative">
                <Editor
                  defaultLanguage="html"
                  theme={theme === "light" ? "vs" : "vs-dark"}
                  className={classNames(
                    "h-full w-full bg-card transition-all duration-200",
                    {
                      "pointer-events-none": isAiWorking,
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
              </div>

              <div className="bg-card border-t border-border">
                <AskAI
                  html={html}
                  setHtml={setHtml}
                  onScrollToBottom={() => {}}
                  isAiWorking={isAiWorking}
                  setisAiWorking={setIsAiWorking}
                  isEditableModeEnabled={isEditableModeEnabled}
                  selectedElement={selectedElement}
                  setSelectedElement={setSelectedElement}
                  setIsEditableModeEnabled={setIsEditableModeEnabled}
                  onNewPrompt={(p: string) => {}}
                  onSuccess={(finalHtml: string, p: string) => {
                    const currentHistory = [...htmlHistory];
                    const historyItem: HtmlHistory = {
                      html: finalHtml,
                      createdAt: new Date(),
                      prompt: p,
                    };
                    currentHistory.unshift(historyItem);
                    setHtmlHistory(currentHistory);
                    setSelectedElement(null);
                    if (window.innerWidth <= 1024) {
                      setCurrentTab("preview");
                    }
                  }}
                  htmlHistory={htmlHistory}
                  mode={mode}
                  setOutline={() => {}}
                  setSessionDir={() => {}}
                  setPptStatus={() => {}}
                  sessionDir={undefined}
                  currentOutline={[]}
                  triggerPPTGeneration={false}
                  setUserEditedOutline={() => {}}
                  onResetReportState={resetReportState}
                  uploadedReportFile={uploadedReportFile}
                  setUploadedReportFile={setUploadedReportFile}
                  reportSessionId={reportSessionId}
                  setReportSessionId={setReportSessionId}
                  isDownloading={isDownloading}
                  setIsDownloading={setIsDownloading}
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
          isAiWorking={isAiWorking}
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
            const parser = new DOMParser();
            const doc = parser.parseFromString(newHtml, 'text/html');
            const bodyContent = doc.body.innerHTML;
            setHtml(bodyContent);
          }}
        />
      </main>
    </section>
  );
};