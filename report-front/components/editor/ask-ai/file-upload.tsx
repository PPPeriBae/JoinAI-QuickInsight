import { useRef } from "react";
import { Upload } from "lucide-react";
import { Button } from "@/components/ui/button";
import { toast } from "sonner";
import classNames from "classnames";
import { Tooltip, TooltipTrigger, TooltipContent } from "@/components/ui/tooltip";

interface FileUploadProps {
  mode: "ui" | "ppt" | "report";
  disabled?: boolean;
  hasUserInput?: boolean; // 是否有用户输入（用于显示警告）
  // --- MODIFIED: 回调函数现在直接接收 File 对象 ---
  onFileUpload: (file: File) => void;
}

export function FileUpload({ mode, disabled = false, hasUserInput = false, onFileUpload }: FileUploadProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const isPPTMode = mode === "ppt";
  const isReportMode = mode === "report";
  const isDisabled = disabled || (!isPPTMode && !isReportMode);

  const handleFileSelect = () => {
    if (isDisabled) return;
    fileInputRef.current?.click();
  };

  const handleFileChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    // 文件大小限制 (报告模式10MB，PPT模式30MB)
    const maxSize = isReportMode ? 10 * 1024 * 1024 : 30 * 1024 * 1024;
    if (file.size > maxSize) {
      toast.error(`文件大小不能超过 ${isReportMode ? '10MB' : '30MB'}`);
      return;
    }

    // 支持的文件类型 (根据后端文档调整)
    const supportedTypes = [
      'text/plain',
      'text/markdown',
      'application/pdf',
      'application/vnd.openxmlformats-officedocument.wordprocessingml.document', // docx
      'application/msword', // doc
      // 'application/vnd.openxmlformats-officedocument.presentationml.presentation' // README中未明确提及PPTX作为输入
    ];

    const fileExtension = file.name.split('.').pop()?.toLowerCase();
    
    // 增加对 docx, doc, txt, md 的MIME类型兼容
    const isSupported = 
      supportedTypes.includes(file.type) || 
      (fileExtension === 'docx' && file.type === 'application/zip') || // 有些浏览器将docx识别为zip
      (fileExtension === 'doc' && (file.type === 'application/zip' || file.type === '')) || // 兼容性处理
      fileExtension === 'txt' ||
      fileExtension === 'md' ||
      fileExtension === 'markdown';

    if (!isSupported) {
      toast.error("暂不支持该文件类型，请上传 PDF、DOCX、DOC、TXT、MD 文件");
      // 清空文件输入，以便用户可以重新选择同一个文件
      if (fileInputRef.current) fileInputRef.current.value = '';
      return;
    }

    // --- MODIFIED: 直接调用回调函数，传递原始 File 对象 ---
    onFileUpload(file);
    toast.success(`已选择文件: "${file.name}"`);

    // 清空文件输入，以便用户可以重新选择同一个文件
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  };

  return (
    <div className="flex items-center gap-2">
      <Tooltip>
        <TooltipTrigger asChild>
          {/* --- SIMPLIFIED BUTTON --- */}
          <Button
            size="sm"
            variant="outline"
            onClick={handleFileSelect}
            disabled={isDisabled}
            className={classNames("h-9 flex items-center gap-2", {
              "opacity-50 cursor-not-allowed": isDisabled,
            })}
          >
            <Upload className="size-4" />
            <span>上传文件</span>
          </Button>
        </TooltipTrigger>
        <TooltipContent
          align="start"
          className={classNames(
            "text-xs py-1 px-2 rounded-md -translate-y-0.5",
            hasUserInput && isReportMode
              ? "bg-amber-50 dark:bg-amber-950/30 text-amber-700 dark:text-amber-300 border border-amber-200 dark:border-amber-800"
              : "bg-popover text-popover-foreground"
          )}
        >
          {hasUserInput && isReportMode ? (
            <span>⚠️ 上传文件后将切换为文件模式，当前问题将作为额外提示词</span>
          ) : isPPTMode ? (
            "支持 PDF, DOCX, DOC, TXT, MD (最大30MB)"
          ) : isReportMode ? (
            "支持 PDF, DOCX, TXT, Markdown (最大10MB)"
          ) : (
            "仅在 PPT 或报告模式下可用"
          )}
        </TooltipContent>
      </Tooltip>

      <input
        ref={fileInputRef}
        type="file"
        className="hidden"
        // --- UPDATED ACCEPT ATTRIBUTE ---
        accept=".pdf,.docx,.doc,.txt,.md,.markdown"
        onChange={handleFileChange}
        disabled={isDisabled}
      />
    </div>
  );
}