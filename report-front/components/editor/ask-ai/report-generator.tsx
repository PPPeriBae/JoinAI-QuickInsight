"use client";
import { useState, useRef } from "react";
import { toast } from "sonner";
import { Upload, FileText, Loader2, CheckCircle2, XCircle } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import { Progress } from "@/components/ui/progress";

interface ReportGeneratorProps {
  html: string;
  setHtml: (html: string) => void;
  isAiWorking: boolean;
  setisAiWorking: (working: boolean) => void;
  onSuccess: (html: string, prompt: string) => void;
}

export function ReportGenerator({
  html,
  setHtml,
  isAiWorking,
  setisAiWorking,
  onSuccess,
}: ReportGeneratorProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [model, setModel] = useState("DeepSeek-V3");
  const [customPrompt, setCustomPrompt] = useState("");
  const [progress, setProgress] = useState(0);
  const [stage, setStage] = useState<"idle" | "simplification" | "ui_rendering" | "done">("idle");
  const [sessionId, setSessionId] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      // 验证文件类型
      const allowedTypes = ['.pdf', '.docx', '.txt', '.md'];
      const fileExt = '.' + file.name.split('.').pop()?.toLowerCase();
      if (!allowedTypes.includes(fileExt)) {
        toast.error("不支持的文件格式，请上传 PDF、DOCX、TXT 或 Markdown 文件");
        return;
      }
      // 验证文件大小（10MB）
      if (file.size > 10 * 1024 * 1024) {
        toast.error("文件大小超过 10MB 限制");
        return;
      }
      setSelectedFile(file);
      toast.success(`已选择文件: ${file.name}`);
    }
  };

  const handleGenerate = async () => {
    if (!selectedFile) {
      toast.error("请先选择文件");
      return;
    }

    setisAiWorking(true);
    setProgress(0);
    setStage("simplification");

    const formData = new FormData();
    formData.append("file", selectedFile);
    formData.append("model_name", model);
    if (customPrompt.trim()) {
      formData.append("custom_prompt", customPrompt.trim());
    }

    try {
      abortControllerRef.current = new AbortController();
      
      const response = await fetch(
        "/agentV2/general-agent/vibe-coding/backend/api/report/upload_and_generate",
        {
          method: "POST",
          body: formData,
          signal: abortControllerRef.current.signal,
        }
      );

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }

      const reader = response.body?.getReader();
      if (!reader) {
        throw new Error("无法读取响应流");
      }

      const decoder = new TextDecoder();
      let buffer = "";
      let generatedHtml = "";

      while (true) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        const lines = buffer.split("\n");
        buffer = lines.pop() || "";

        for (const line of lines) {
          if (!line.trim() || !line.startsWith("data: ")) continue;

          try {
            const data = JSON.parse(line.slice(6));

            if (data.stage === "simplification") {
              setStage("simplification");
              if (data.progress !== undefined) {
                setProgress(data.progress);
              }
            } else if (data.stage === "ui_rendering") {
              setStage("ui_rendering");
              if (data.content) {
                generatedHtml += data.content;
                setHtml(generatedHtml);
              }
              if (data.progress !== undefined) {
                setProgress(50 + data.progress / 2);
              }
            } else if (data.stage === "done") {
              setStage("done");
              setProgress(100);
              setSessionId(data.session_id);
              toast.success("报告生成完成！");
              onSuccess(generatedHtml, `报告生成: ${selectedFile.name}`);
            } else if (data.stage === "error") {
              throw new Error(data.error || "生成失败");
            }
          } catch (e) {
            console.warn("解析SSE消息失败:", line, e);
          }
        }
      }
    } catch (error: any) {
      if (error.name === "AbortError") {
        toast.info("已取消生成");
      } else {
        console.error("生成报告失败:", error);
        toast.error(error.message || "生成报告失败");
      }
      setStage("idle");
    } finally {
      setisAiWorking(false);
      abortControllerRef.current = null;
    }
  };

  const handleCancel = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setisAiWorking(false);
    setStage("idle");
    setProgress(0);
  };

  const handleDownload = async () => {
    if (!sessionId) {
      toast.error("没有可下载的报告");
      return;
    }

    try {
      const response = await fetch(
        `/agentV2/general-agent/vibe-coding/backend/api/report/download/${sessionId}`
      );
      
      if (!response.ok) {
        throw new Error("下载失败");
      }

      const blob = await response.blob();
      const url = window.URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `report_${sessionId}.html`;
      document.body.appendChild(a);
      a.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(a);
      toast.success("报告已下载");
    } catch (error) {
      console.error("下载失败:", error);
      toast.error("下载报告失败");
    }
  };

  const getStageText = () => {
    switch (stage) {
      case "simplification":
        return "正在精简内容...";
      case "ui_rendering":
        return "正在生成HTML...";
      case "done":
        return "生成完成！";
      default:
        return "";
    }
  };

  return (
    <div className="px-3 pb-3">
      <div className="relative bg-card border border-border rounded-2xl ring-[4px] focus-within:ring-ring/30 focus-within:border-ring ring-transparent z-10 w-full group shadow-sm dark:shadow-none focus-within:shadow-md dark:focus-within:shadow-none transition-shadow duration-200">
        
        {/* 文件上传 */}
        <div className="px-4 py-3 border-b border-border">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">上传文档</label>
            <input
              ref={fileInputRef}
              type="file"
              accept=".pdf,.docx,.txt,.md"
              onChange={handleFileSelect}
              className="hidden"
            />
            <Button
              variant="outline"
              className="w-full"
              onClick={() => fileInputRef.current?.click()}
              disabled={isAiWorking}
            >
              <Upload className="w-4 h-4 mr-2" />
              {selectedFile ? selectedFile.name : "选择文件"}
            </Button>
            <p className="text-xs text-muted-foreground">
              支持 PDF、DOCX、TXT、Markdown 格式，最大 10MB
            </p>
          </div>
        </div>

        {/* 模型选择 */}
        <div className="px-4 py-3 border-b border-border">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">选择模型</label>
            <Select value={model} onValueChange={setModel} disabled={isAiWorking}>
              <SelectTrigger>
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                <SelectItem value="DeepSeek-V3">DeepSeek-V3</SelectItem>
                <SelectItem value="deepseek-chat">DeepSeek Chat</SelectItem>
              </SelectContent>
            </Select>
          </div>
        </div>

        {/* 额外提示词 */}
        <div className="px-4 py-3 border-b border-border">
          <div className="space-y-2">
            <label className="text-sm font-medium text-foreground">额外提示词（可选）</label>
            <Textarea
              placeholder="例如：请重点突出核心数据..."
              value={customPrompt}
              onChange={(e) => setCustomPrompt(e.target.value)}
              disabled={isAiWorking}
              rows={3}
              className="resize-none"
            />
          </div>
        </div>

        {/* 进度显示 */}
        {isAiWorking && (
          <div className="px-4 py-3 border-b border-border">
            <div className="space-y-2">
              <div className="flex items-center justify-between text-sm">
                <span className="font-medium text-foreground">{getStageText()}</span>
                <span className="text-muted-foreground">{Math.round(progress)}%</span>
              </div>
              <Progress value={progress} className="h-2" />
              {stage === "simplification" && (
                <p className="text-xs text-muted-foreground">
                  正在分析和精简文档内容，这可能需要一些时间...
                </p>
              )}
              {stage === "ui_rendering" && (
                <p className="text-xs text-muted-foreground">
                  正在生成精美的HTML报告，请稍候...
                </p>
              )}
            </div>
          </div>
        )}

        {/* 状态指示 */}
        {stage === "done" && (
          <div className="px-4 py-3 border-b border-border">
            <div className="flex items-center justify-between bg-green-50 dark:bg-green-950 rounded-lg p-3">
              <div className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-green-600 dark:text-green-400" />
                <span className="text-sm text-green-700 dark:text-green-300 font-medium">
                  报告生成成功！
                </span>
              </div>
              {sessionId && (
                <Button
                  size="sm"
                  onClick={handleDownload}
                  className="bg-green-600 hover:bg-green-700 text-white text-xs"
                >
                  下载报告
                </Button>
              )}
            </div>
          </div>
        )}

        {/* 生成/取消按钮 */}
        <div className="px-4 py-3">
          {!isAiWorking ? (
            <Button
              className="w-full"
              onClick={handleGenerate}
              disabled={!selectedFile}
            >
              <FileText className="w-4 h-4 mr-2" />
              开始生成报告
            </Button>
          ) : (
            <Button
              className="w-full"
              variant="destructive"
              onClick={handleCancel}
            >
              <XCircle className="w-4 h-4 mr-2" />
              取消生成
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

