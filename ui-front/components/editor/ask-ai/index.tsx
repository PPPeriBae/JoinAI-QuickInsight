"use client";
/* eslint-disable @typescript-eslint/no-explicit-any */
import { useState, useRef, useMemo } from "react";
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
import { apiClient } from "@/lib/api-client";
import { Settings } from "@/components/editor/ask-ai/settings";

import { ReImagine } from "@/components/editor/ask-ai/re-imagine";
import Loading from "@/components/loading";
import { Checkbox } from "@/components/ui/checkbox";
import { Tooltip, TooltipTrigger } from "@/components/ui/tooltip";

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

import { TooltipContent } from "@radix-ui/react-tooltip";
import { SelectedHtmlElement } from "./selected-html-element";
import { FollowUpTooltip } from "./follow-up-tooltip";
import { isTheSameHtml } from "@/lib/compare-html-diff";
import { History } from "@/components/editor/history";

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
}) {
  const refThink = useRef<HTMLDivElement | null>(null);
  const audio = useRef<HTMLAudioElement | null>(null);


  const [prompt, setPrompt] = useState("");
  const [hasAsked, setHasAsked] = useState(false);
  const [previousPrompt, setPreviousPrompt] = useState("");
  const [provider, setProvider] = useLocalStorage("provider", "auto");
  //const [model, setModel] = useLocalStorage("model", MODELS[0].value);
  const [model, setModel] = useLocalStorage("model", "Qwen3-235B_sort1"); // 默认为Qwen3-235B_sort1模型
  const [openProvider, setOpenProvider] = useState(false);
  const [providerError, setProviderError] = useState("");
  const [openProModal, setOpenProModal] = useState(false);
  const [think, setThink] = useState<string | undefined>(undefined);
  const [openThink, setOpenThink] = useState(false);
  const [isThinking, setIsThinking] = useState(true);
  const [controller, setController] = useState<AbortController | null>(null);
  const [isFollowUp, setIsFollowUp] = useState(false);

  const selectedModel = useMemo(() => {
    const availableModels = MODELS.filter((m): m is Model & { value: string } => m.value !== undefined);
    return availableModels.find((m) => m.value === model);
  }, [model]);

  const callAi = async (redesignMarkdown?: string) => {
    if (isAiWorking) return;
    if (!redesignMarkdown && !prompt.trim()) return;
    setisAiWorking(true);
    setProviderError("");
    setThink("");
    setOpenThink(false);
    setIsThinking(true);

    let contentResponse = "";
    let thinkResponse = "";
    let lastRenderTime = 0;
    let hasError = false; // 添加错误状态标志

    const abortController = new AbortController();
    setController(abortController);
    try {
      onNewPrompt(prompt);
      // 根据原始项目设计：局部修改模式使用PUT方法（非流式），首次生成使用POST方法（流式）
      if (isFollowUp && !isSameHtml) {
        // 局部修改模式：使用PUT方法，返回JSON响应
        const selectedElementHtml = selectedElement
          ? selectedElement.outerHTML
          : "";
        const request = await apiClient.editAI({
          prompt,
          html,
          previousPrompt,
          selectedElementHtml,
          mode,
          model,
        }, abortController.signal);

        if (request) {
          const res = await request.json();
          if (!request.ok) {
            hasError = true; // 标记错误状态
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
          // 清理返回的HTML
          const cleanedHtml = cleanAIResponse(res.html);
          setHtml(cleanedHtml);
          // 只有没有错误时才显示成功提示
          if (!hasError) {
            toast.success("生成完成");
          }
          setPreviousPrompt(prompt);
          setPrompt("");
          setisAiWorking(false);
          onSuccess(cleanedHtml, prompt, res.updatedLines);
          if (audio.current) audio.current.play();
        }
      } else {
        // 首次生成或重新设计：使用POST方法，流式响应
        const requestBody = {
          prompt: prompt,
          html: isSameHtml ? "" : html,
          mode: mode,
          model,
        };
        const streamResult = await apiClient.generateAI(requestBody, abortController.signal);
        if (streamResult && streamResult.stream) {
          const { stream, requestId, sessionId } = streamResult;
          const reader = stream.getReader();
          const decoder = new TextDecoder("utf-8");
          let sseBuffer = "";
          const selectedModel = MODELS.find(
            (m) => m?.value === model
          );
          let contentThink: string | undefined = undefined;
          const read = async () => {
            const { done, value } = await reader.read();
            if (done) {
              // flush any remaining buffered partial line
              if (sseBuffer.length > 0) {
                const flushLines = sseBuffer.split('\n');
                for (let i = 0; i < flushLines.length; i++) {
                  const line = flushLines[i];
                  if (!line.startsWith('data: ')) continue;
                try {
                  const data = JSON.parse(line.slice(6));
                  // 统一错误透传处理（SSE）
                  if (data?.error || data?.ok === false || data?.message) {
                    const msg = data?.message || (typeof data?.error === 'string' ? data.error : '服务异常');
                    hasError = true; // 标记错误状态
                    toast.error(msg);
                    setisAiWorking(false);
                    try { reader.cancel(); } catch {}
                    abortController.abort();
                    return;
                  }
                    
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
                        }
                      }
                      contentResponse += data.content;
                    }
                    // ignore done here, main flow will handle below
                  } catch (e) {
                    // ignore malformed final partials
                  }
                }
                sseBuffer = '';
              }
              const isJson =
                contentResponse.trim().startsWith("{") &&
                contentResponse.trim().endsWith("}");
              const jsonResponse = isJson ? JSON.parse(contentResponse) : null;
              if (jsonResponse && !jsonResponse.ok) {
                hasError = true; // 标记错误状态
                if (jsonResponse.openLogin) {
                  // 无需登录，直接显示错误信息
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

              // 只有没有错误时才显示成功提示
              if (!hasError) {
                toast.success("生成完成");
              }
              setPreviousPrompt(prompt);
              setPrompt("");
              setisAiWorking(false);
              setHasAsked(true);
              if (selectedModel?.isThinker) {
                setModel(MODELS[0].value);
              }
              if (audio.current) audio.current.play();

              // 清理AI响应，确保只保存纯HTML
              console.log("[FINAL-CLEAN] 最终响应长度:", contentResponse.length);
              console.log("[FINAL-CLEAN] 最终响应前200字符:", contentResponse.substring(0, 200));
              const cleanedHtml = cleanAIResponse(contentResponse);
              console.log("[FINAL-CLEAN] 清理后HTML长度:", cleanedHtml.length);
              console.log("[FINAL-CLEAN] 清理后HTML前200字符:", cleanedHtml.substring(0, 200));

              // 记录响应内容日志
              apiClient.logStreamResponseContent(cleanedHtml, requestId, sessionId);

              setHtml(cleanedHtml);
              onSuccess(cleanedHtml, prompt);

              return;
            }

            const chunk = decoder.decode(value, { stream: true });
            // 将本次chunk先累计到缓冲区
            sseBuffer += chunk;
            // 仅处理完整行，保留最后一条未完整的半行到缓冲区
            const lastNewlineIndex = sseBuffer.lastIndexOf('\n');
            if (lastNewlineIndex !== -1) {
              const processPart = sseBuffer.slice(0, lastNewlineIndex);
              sseBuffer = sseBuffer.slice(lastNewlineIndex + 1);
              const lines = processPart.split('\n');
              for (const rawLine of lines) {
                const line = rawLine; // 保持原样，SSE标准按整行解析
                if (!line.startsWith('data: ')) continue;
                try {
                  const data = JSON.parse(line.slice(6));
                  // 统一错误透传处理（SSE）
                  if (data?.error || data?.ok === false || data?.message) {
                    const msg = data?.message || (typeof data?.error === 'string' ? data.error : '服务异常');
                    hasError = true; // 标记错误状态
                    toast.error(msg);
                    setisAiWorking(false);
                    try { reader.cancel(); } catch {}
                    abortController.abort();
                    continue;
                  }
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
                        continue; // 等待更多内容
                      }
                    }
                    contentResponse += data.content;
                  }
                  if (data.done) {
                    // 继续读到 done 分支统一处理
                  }
                } catch (e) {
                  console.warn('Failed to parse SSE data:', line);
                }
              }
            }
            // 尝试从累积的响应中提取HTML
            const newHtml = contentResponse.match(
              /<!DOCTYPE html>[\s\S]*/
            )?.[0];
            if (newHtml) {
              setIsThinking(false);
              let partialDoc = newHtml;

              // ✅ 修复不完整的闭合标签（如 </div 补全为 </div>）
              // 匹配字符串末尾的 </标签名 后面没有 > 的情况
              partialDoc = partialDoc.replace(/<\/([a-z][a-z0-9]*)\s*$/i, '</$1>');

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

              // Throttle the re-renders to avoid flashing/flicker
              const now = Date.now();
              if (now - lastRenderTime > 1500) {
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
      hasError = true; // 标记错误状态
      setisAiWorking(false);
      toast.error(error.message);
      if (error.openLogin) {
        // 无需登录，直接显示错误信息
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
      // 用户主动停止，不显示错误或成功提示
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

  const isSameHtml = useMemo(() => {
    return isTheSameHtml(html);
  }, [html]);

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
                "!pt-2.5": selectedElement && !isAiWorking,
              }
            )}
            placeholder={
              selectedElement
                ? `想要如何修改选中的元素？`
                : hasAsked
                ? "告诉聚智您想怎么修改"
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
                callAi();
              }
            }}
          />
        </div>
        <div className="flex items-center justify-between gap-2 px-4 pb-3">
          <div className="flex-1 flex items-center justify-start gap-1.5">
            {/* <ReImagine onRedesign={(md) => callAi(md)} /> */}
            {/* {!isSameHtml && ( */}
              <Tooltip>
                <TooltipTrigger asChild>
                  <Button
                    size="xs"
                    variant={isEditableModeEnabled ? "default" : "outline"}
                    onClick={() => {
                      const newEditableMode = !isEditableModeEnabled;
                      setIsEditableModeEnabled?.(newEditableMode);

                      //新增逻辑：开启编辑模式时，自动勾选局部修改模式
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
            {/* )} */}
          </div>
          <div className="flex items-center justify-end gap-2">
            <History history={htmlHistory} setHtml={setHtml} isEditableModeEnabled={isEditableModeEnabled} />
            {/* {htmlHistory && htmlHistory.length > 0 && (
              <History history={htmlHistory} setHtml={setHtml} />
            )} */}
            <Settings
              provider={provider as string}
              model={model as string}
              onChange={setProvider}
              onModelChange={setModel}
              open={openProvider}
              error={providerError}
              isFollowUp={!isSameHtml && isFollowUp}
              onClose={setOpenProvider}
            />
            <Button
              size="iconXs"
              disabled={isAiWorking || !prompt.trim()}
              onClick={() => callAi()}
              className="bg-black text-white hover:bg-black/50 dark:bg-white dark:text-black dark:hover:bg-white/90"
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
        {/* {!isSameHtml && ( */}
          <div className="absolute top-0 right-0 -translate-y-[calc(100%+8px)] select-none text-xs text-muted-foreground flex items-center justify-center gap-2 bg-card border-2 border-border/60 dark:border-border rounded-md p-1 pr-2.5 shadow-sm dark:shadow-none hover:border-border dark:hover:border-border transition-all duration-200">
            <label
              htmlFor="diff-patch-checkbox"
              className="flex items-center gap-1.5 cursor-pointer"
            >
              <Checkbox
                id="diff-patch-checkbox"
                className="bg-white dark:bg-input/30 border border-gray-400 dark:border-input data-[state=checked]:bg-black dark:data-[state=checked]:bg-primary data-[state=checked]:border-black dark:data-[state=checked]:border-primary data-[state=checked]:text-white dark:data-[state=checked]:text-primary-foreground hover:border-gray-500 dark:hover:border-input focus-visible:border-black dark:focus-visible:border-ring"
                checked={isFollowUp}
                disabled={isEditableModeEnabled} //新增：编辑模式开启时禁用手动操作
                onCheckedChange={(e) => {
                  //新增逻辑：只有在编辑模式关闭时才允许手动操作
                  if (!isEditableModeEnabled) {
                    if (e === true && !isSameHtml && selectedModel?.isThinker) {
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
          </div>
        {/* )} */}
      </div>
    </div>
  );
}
