import { History as HistoryIcon } from "lucide-react";
import { HtmlHistory } from "@/types";

// HTML清理函数，确保历史记录回溯时的HTML是干净的
function cleanAIResponse(response: string): string {
  console.log("[HISTORY-CLEAN] 开始清理历史记录，原始内容前100字符:", response.substring(0, 100));

  // 1. 尝试提取完整的HTML文档（最严格的匹配）
  const htmlMatch = response.match(/<!DOCTYPE html>[\s\S]*?<\/html>/);
  if (htmlMatch) {
    console.log("[HISTORY-CLEAN] ✅ 提取完整HTML文档");
    return htmlMatch[0];
  }

  // 2. 尝试提取HTML代码块
  const codeBlockMatch = response.match(/```html\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    console.log("[HISTORY-CLEAN] ✅ 提取HTML代码块");
    return codeBlockMatch[1].trim();
  }

  // 3. 查找HTML开始位置，移除之前的所有内容
  const htmlStartIndex = response.indexOf('<!DOCTYPE html>');
  if (htmlStartIndex > 0) {
    const htmlPart = response.substring(htmlStartIndex);
    const htmlEndMatch = htmlPart.match(/<!DOCTYPE html>[\s\S]*?<\/html>/);
    if (htmlEndMatch) {
      console.log("[HISTORY-CLEAN] ✅ 找到HTML开始位置并提取");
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
    console.log("[HISTORY-CLEAN] ✅ 手动清理成功");
    return cleaned;
  }

  // 6. 最后的fallback，返回原始响应
  console.log("[HISTORY-CLEAN] ❌ 无法清理，返回原始响应");
  return response;
}
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";

export function History({
  history,
  setHtml,
  isEditableModeEnabled = false,
}: {
  history: HtmlHistory[];
  setHtml: (html: string) => void;
  isEditableModeEnabled?: boolean;
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button
          variant="ghost"
          size="sm"
          className="max-lg:hidden dark:text-neutral-300 text-card-foreground"
          disabled={isEditableModeEnabled}
          title={isEditableModeEnabled ? "请先退出编辑模式" : "查看历史检查点"}
        >
          <HistoryIcon className="size-4 text-neutral-300 dark:text-neutral-300" />
          {history?.length} 检查点
          {/* {history.length !== 1 ? "s" : ""} */}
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
                <div className="">
                  <span className="line-clamp-1">{item.prompt}</span>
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
                <Button
                  variant="sky"
                  size="xs"
                  disabled={isEditableModeEnabled}
                  title={isEditableModeEnabled ? "请先退出编辑模式" : "选择此检查点"}
                  onClick={() => {
                    if (!isEditableModeEnabled) {
                      // 清理历史记录中的HTML，确保没有额外的文本
                      const cleanedHtml = cleanAIResponse(item.html);
                      setHtml(cleanedHtml);
                    }
                  }}
                >
                  选择
                </Button>
              </li>
            ))}
          </ul>
        </main>
      </PopoverContent>
    </Popover>
  );
}
