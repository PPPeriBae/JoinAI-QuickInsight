import { History as HistoryIcon } from "lucide-react";
import { HtmlHistory } from "@/types";
import { toast } from "sonner";

// HTML清理函数，确保历史记录回溯时的HTML是干净的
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
  const cleaned = response
    .replace(/^#.*$/gm, '') // 移除markdown标题
    .replace(/```html\s*/g, '') // 移除开始的代码块标记
    .replace(/```\s*$/gm, '') // 移除结束的代码块标记
    .replace(/^[\s\S]*?(?=<!DOCTYPE html>)/m, '') // 移除DOCTYPE之前的所有内容
    .trim();

  // 5. 如果清理后的内容以<!DOCTYPE开始，说明是有效的内容
  if (cleaned.startsWith('<!DOCTYPE') || cleaned.startsWith('<html')) {
    return cleaned;
  }

  // 6. 最后的fallback，返回原始响应
  return response;
}
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "../../ui/popover";
import { Button } from "../../ui/button";
import {
  Tooltip,
  TooltipContent,
  TooltipProvider,
  TooltipTrigger,
} from "../../ui/tooltip";

export function History({
  history,
  setHtml,
  disabled = false,
}: {
  history: HtmlHistory[];
  setHtml: (html: string) => void;
  disabled?: boolean;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="max-lg:hidden dark:text-neutral-300 text-card-foreground">
          <HistoryIcon className="size-4 text-neutral-300 dark:text-neutral-300" />
          {history?.length} 检查点
        </Button>
      </PopoverTrigger>
      <PopoverContent
        className="!rounded-2xl !p-0 overflow-hidden !bg-popover"
        align="start"
      >
        <header className="text-sm px-4 py-3 border-b gap-2 bg-card border-border font-semibold text-card-foreground">
          历史回溯
        </header>
        <main className="px-4 space-y-3">
          <ul className="max-h-[250px] overflow-y-auto">
            {history?.map((item, index) => (
              <li
                key={index}
                className="text-popover-foreground text-xs py-2 border-b border-border last:border-0 flex items-center justify-between gap-2"
              >
                <div className="flex-1">
                  <span className="line-clamp-1">{item.prompt}</span>
                  <div className="flex items-center gap-2 mt-1">
                    <span className="text-muted-foreground text-[10px]">
                      {new Date(item.createdAt).toLocaleDateString("en-US", {
                        month: "2-digit",
                        day: "2-digit",
                        year: "2-digit",
                      }) +
                        " " +
                        new Date(item.createdAt).toLocaleTimeString("en-US", {
                          hour: "2-digit",
                          minute: "2-digit",
                          second: "2-digit",
                          hour12: false,
                        })}
                    </span>
                  </div>
                </div>
                <TooltipProvider>
                  <Tooltip>
                    <TooltipTrigger asChild>
                      <span>
                        <Button
                          variant="sky"
                          size="xs"
                          disabled={disabled}
                          onClick={() => {
                            // 清理历史记录中的HTML，确保没有额外的文本
                            const cleanedHtml = cleanAIResponse(item.html);
                            setHtml(cleanedHtml);
                            toast.success('已恢复历史状态');
                          }}
                        >
                          选择
                        </Button>
                      </span>
                    </TooltipTrigger>
                    {disabled && (
                      <TooltipContent align="end" className="bg-popover text-xs text-popover-foreground py-1 px-2 rounded-md -translate-y-0.5">
                        <p>AI 生成中，请稍候...</p>
                      </TooltipContent>
                    )}
                  </Tooltip>
                </TooltipProvider>
              </li>
            ))}
          </ul>
        </main>
      </PopoverContent>
    </Popover>
  );
}
