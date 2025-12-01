import { History as HistoryIcon } from "lucide-react";
import { HtmlHistory } from "@/types";
import { toast } from "sonner";

// HTML清理函数，确保历史记录回溯时的HTML是干净的
function cleanAIResponse(response: string): string {
  console.log("[HISTORY-CLEAN] 开始清理历史记录，原始内容前100字符:", response.substring(0, 100));

  // 1. 尝试提取完整的HTML文档（最严格的匹配）
  const htmlMatch = response.match(/<!DOCTYPE html>[\s\S]*?<\/html>/);
  if (htmlMatch) {
    console.log("[HISTORY-CLEAN] ✅ 提取完整HTML文档");
    return htmlMatch[0];
  }

  // 2. 尝试提取HTML或PPT代码块
  const codeBlockMatch = response.match(/```(html|pptx|powerpoint)\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    console.log("[HISTORY-CLEAN] ✅ 提取代码块");
    return codeBlockMatch[2].trim();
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

  // 5. 如果清理后的内容以<!DOCTYPE开始或包含PPT相关标记，说明是有效的内容
  if (cleaned.startsWith('<!DOCTYPE') || cleaned.startsWith('<html') || cleaned.includes('presentation') || cleaned.includes('slide')) {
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
} from "../../ui/popover";
import { Button } from "../../ui/button";

import { TreeNode } from "../tree-editor";

export function History({
  history,
  setHtml,
  setOutline,
  setSessionDir,
  setPptStatus,
  setUserEditedOutline,
  mode = "ui",
}: {
  history: HtmlHistory[];
  setHtml: (html: string) => void;
  setOutline?: (outline: TreeNode[]) => void;
  setSessionDir?: (sessionDir: string | undefined) => void;
  setPptStatus?: (status: 'idle' | 'outlining' | 'generating' | 'done') => void;
  setUserEditedOutline?: (outline: TreeNode[]) => void;
  mode?: "ui" | "ppt" | "report";
}) {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Button variant="ghost" size="sm" className="max-lg:hidden dark:text-neutral-300 text-card-foreground">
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
                    {mode === "ppt" && item.outline && (
                      <span className="text-blue-600 dark:text-blue-400 text-[10px]">
                        📋 包含大纲
                      </span>
                    )}
                    {mode === "ppt" && item.sessionDir && (
                      <span className="text-green-600 dark:text-green-400 text-[10px]">
                        📦 可下载
                      </span>
                    )}
                  </div>
                </div>
                <Button
                  variant="sky"
                  size="xs"
                  onClick={() => {
                    console.log('🔄 开始历史记录恢复:', { 
                      hasOutline: !!item.outline, 
                      hasSession: !!item.sessionDir,
                      status: item.pptStatus 
                    });
                    
                    // 清理历史记录中的HTML，确保没有额外的文本
                    const cleanedHtml = cleanAIResponse(item.html);
                    
                    // 使用同步更新确保状态一致性
                    if (mode === "ppt") {
                      // 先设置 HTML
                      setHtml(cleanedHtml);
                      
                      // 然后设置 PPT 状态，保证不被覆盖
                      if (item.pptStatus && setPptStatus) {
                        // console.log('🔙 1. 恢复PPT状态:', item.pptStatus);
                        setPptStatus(item.pptStatus as 'idle' | 'outlining' | 'generating' | 'done');
                      }
                      
                      if (item.outline && setOutline) {
                        // console.log('🔙 2. 恢复大纲:', item.outline.length, '个项目');
                        const outlineCopy = [...item.outline];
                        setOutline(outlineCopy);
                        
                        // 同时更新用户编辑的大纲，保持一致性
                        if (setUserEditedOutline) {
                          // console.log('🔙 3. 同步更新userEditedOutline');
                          setUserEditedOutline(outlineCopy);
                        }
                      }
                      
                      if (item.sessionDir && setSessionDir) {
                        // console.log('🔙 4. 恢复会话目录:', item.sessionDir);
                        setSessionDir(item.sessionDir);
                      }
                      
                      // 最后再次确认PPT状态设置
                      if (item.pptStatus && setPptStatus) {
                        setTimeout(() => {
                          // console.log('🔙 5. 确认PPT状态:', item.pptStatus);
                          setPptStatus(item.pptStatus as 'idle' | 'outlining' | 'generating' | 'done');
                        }, 100);
                      }
                    } else {
                      // UI 模式只需要设置 HTML
                      setHtml(cleanedHtml);
                    }
                    
                    toast.success('已恢复历史状态');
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
