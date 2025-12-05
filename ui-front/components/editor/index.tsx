"use client";
import { useRef, useState } from "react";
import { toast } from "sonner";
import { editor } from "monaco-editor";
import Editor from "@monaco-editor/react";
import { CopyIcon } from "lucide-react";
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
import { Preview } from "@/components/editor/preview";
import { useEditor } from "@/hooks/useEditor";
import { AskAI } from "@/components/editor/ask-ai";
import { Project } from "@/types";
import { isTheSameHtml } from "@/lib/compare-html-diff";
import { useTheme } from "@/components/contexts/theme-context";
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
  // get query params from URL
  const searchParams = useSearchParams();
  const router = useRouter();
  const deploy = searchParams?.get("deploy") === "true";

  const iframeRef = useRef<HTMLIFrameElement | null>(null);
  const preview = useRef<HTMLDivElement>(null);
  const editor = useRef<HTMLDivElement>(null);
  const editorRef = useRef<editor.IStandaloneCodeEditor | null>(null);
  const resizer = useRef<HTMLDivElement>(null);
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const monacoRef = useRef<any>(null);

  const [currentTab, setCurrentTab] = useState("chat");
  const [device, setDevice] = useState<"desktop" | "mobile">("desktop");
  const [isResizing, setIsResizing] = useState(false);
  const [isAiWorking, setIsAiWorking] = useState(false);
  const [isEditableModeEnabled, setIsEditableModeEnabled] = useState(false);
  const [selectedElement, setSelectedElement] = useState<HTMLElement | null>(
    null
  );
  // 新增模式状态
  const [mode, setMode] = useState<"ui" | "ppt" | "report">("ui");

  // 重置逻辑
  const handleReset = () => {
    if (isAiWorking) {
      toast.warning("正在等待 AI 生成完成");
      return;
    }
    if (
      window.confirm("重置页面后会清空所有内容，确定继续吗？")
    ) {
      setHtml(defaultHTML);
      removeHtmlStorage();
      editorRef.current?.revealLine(
        editorRef.current?.getModel()?.getLineCount() ?? 0
      );
    }
  };

  // 包装mode切换，ui切换到ppt或report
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
    } else if (newMode === "ppt") {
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
        "即将跳转到 报告助手 页面，当前的工作进度可能会丢失。\n确定要继续吗？"
      );

      if (confirmed) {
        const reportServiceUrl = process.env.NEXT_PUBLIC_REPORT_SERVICE_URL || "http://localhost:3012/agentV2/general-agent/report";
        toast.info("正在跳转到 报告助手...");
        window.location.href = reportServiceUrl;
      }
    } else {
      setMode(newMode);
    }
  };

  /**
   * Resets the layout based on screen size
   * - For desktop: Sets editor to 1/3 width and preview to 2/3
   * - For mobile: Removes inline styles to let CSS handle it
   */
  const resetLayout = () => {
    if (!editor.current || !preview.current) return;

    // lg breakpoint is 1024px based on useBreakpoint definition and Tailwind defaults
    if (window.innerWidth >= 1024) {
      // Set initial 1/3 - 2/3 sizes for large screens, accounting for resizer width
      const resizerWidth = resizer.current?.offsetWidth ?? 8; // w-2 = 0.5rem = 8px
      const availableWidth = window.innerWidth - resizerWidth;
      const initialEditorWidth = availableWidth / 3; // Editor takes 1/3 of space
      const initialPreviewWidth = availableWidth - initialEditorWidth; // Preview takes 2/3
      editor.current.style.width = `${initialEditorWidth}px`;
      preview.current.style.width = `${initialPreviewWidth}px`;
    } else {
      // Remove inline styles for smaller screens, let CSS flex-col handle it
      editor.current.style.width = "";
      preview.current.style.width = "";
    }
  };

  /**
   * Handles resizing when the user drags the resizer
   * Ensures minimum widths are maintained for both panels
   */
  const handleResize = (e: MouseEvent) => {
    if (!editor.current || !preview.current || !resizer.current) return;

    const resizerWidth = resizer.current.offsetWidth;
    const minWidth = 100; // Minimum width for editor/preview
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

      if (mode === "ui") {
        // UI模式：触发Preview组件的刷新逻辑
        // 通过修改一个状态来强制重新渲染iframe
        const currentTime = Date.now();
        setHtml(prev => prev + `<!-- refresh-${currentTime} -->`);
        // 立即移除添加的注释，保持HTML内容不变
        setTimeout(() => {
          setHtml(prev => prev.replace(/<!-- refresh-\d+ -->$/, ''));
        }, 10);
      } else {
        // PPT模式：使用原有的srcDoc刷新逻辑
        const content = iframe.srcdoc;
        iframe.srcdoc = "";
        setTimeout(() => {
          iframe.srcdoc = content;
        }, 10);
      }
    }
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
      // toast.warning("Previous HTML content restored from local storage.");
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

  // Prevent accidental navigation away when AI is working or content has changed
  useEvent("beforeunload", (e) => {
    if (isAiWorking || !isTheSameHtml(html)) {
      e.preventDefault();
      return "";
    }
  });

  useUpdateEffect(() => {
    if (currentTab === "chat") {
      // Reset editor width when switching to reasoning tab
      resetLayout();
      // re-add the event listener for resizing
      if (resizer.current) {
        resizer.current.addEventListener("mousedown", handleMouseDown);
      }
    } else {
      if (preview.current) {
        // Reset preview width when switching to preview tab
        preview.current.style.width = "100%";
      }
    }
  }, [currentTab]);

  const handleEditorValidation = (markers: editor.IMarker[]) => {
    console.log("Editor validation markers:", markers);
  };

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
              <CopyIcon
                className="size-4 absolute top-2 right-5 text-muted-foreground hover:text-foreground z-2 cursor-pointer"
                onClick={() => {
                  copyToClipboard(html);
                  toast.success("已复制");
                }}
              />
              <Editor
                defaultLanguage="html"
                theme={theme === "light" ? "vs" : "vs-dark"}
                className={classNames(
                  "h-full bg-card transition-all duration-200 absolute left-0 top-0",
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
                }}
                value={html}
                onChange={(value) => {
                  const newValue = value ?? "";
                  setHtml(newValue);
                }}
                onMount={(editor, monaco) => {
                  editorRef.current = editor;
                  monacoRef.current = monaco;
                }}
                onValidate={handleEditorValidation}
              />
              <AskAI
                html={html}
                setHtml={(newHtml: string) => {
                  setHtml(newHtml);
                }}
                htmlHistory={htmlHistory}
                onSuccess={(finalHtml: string, p: string, updatedLines?: number[][]) => {
                  const currentHistory = [...htmlHistory];
                  currentHistory.unshift({
                    html: finalHtml,
                    createdAt: new Date(),
                    prompt: p,
                  });
                  setHtmlHistory(currentHistory);
                  setSelectedElement(null);
                  // AI执行完成后自动退出编辑模式
                  setIsEditableModeEnabled(false);
                  // if xs or sm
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
                isAiWorking={isAiWorking}
                setisAiWorking={setIsAiWorking}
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
              />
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
          onClickElement={(element) => {
            setIsEditableModeEnabled(false);
            setSelectedElement(element);
            setCurrentTab("chat");
          }}
          mode={mode}
          onHtmlChange={(newHtml) => {
            // 从完整的HTML文档中提取body内容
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
