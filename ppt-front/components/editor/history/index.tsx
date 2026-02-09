import { History as HistoryIcon, ChevronDown, ChevronRight, Sparkles, Edit } from "lucide-react";
import { HtmlHistory } from "@/types";
import { toast } from "sonner";
import { useState, useEffect } from "react";

// HTML清理函数，确保历史记录回溯时的HTML是干净的
function cleanAIResponse(response: string): string {
  // 1. 尝试提取完整的HTML文档（最严格的匹配）
  const htmlMatch = response.match(/<!DOCTYPE html>[\s\S]*?<\/html>/);
  if (htmlMatch) {
    return htmlMatch[0];
  }

  // 2. 尝试提取HTML或PPT代码块
  const codeBlockMatch = response.match(/```(html|pptx|powerpoint)\s*([\s\S]*?)\s*```/);
  if (codeBlockMatch) {
    return codeBlockMatch[2].trim();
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
  let cleaned = response
    .replace(/^#.*$/gm, '') // 移除markdown标题
    .replace(/```html\s*/g, '') // 移除开始的代码块标记
    .replace(/```\s*$/gm, '') // 移除结束的代码块标记
    .replace(/^[\s\S]*?(?=<!DOCTYPE html>)/m, '') // 移除DOCTYPE之前的所有内容
    .trim();

  // 5. 如果清理后的内容以<!DOCTYPE开始或包含PPT相关标记，说明是有效的内容
  if (cleaned.startsWith('<!DOCTYPE') || cleaned.startsWith('<html') || cleaned.includes('presentation') || cleaned.includes('slide')) {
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

import { TreeNode } from "../tree-editor";

// 分组后的历史记录类型
interface GroupedHistory {
  sessionDir: string;           // 原始 sessionDir（生成记录的标识符）
  fileName: string;              // 文件名
  generateRecord: HtmlHistory;   // 生成记录
  editRecords: HtmlHistory[];    // 编辑记录列表
  isExpanded: boolean;           // 是否展开
}

// 按 sessionDir 分组历史记录
function groupHistoryBySession(history: HtmlHistory[]): GroupedHistory[] {
  const groups = new Map<string, GroupedHistory>();

  history.forEach(item => {
    // 提取原始 sessionDir（去掉 _edit_timestamp 后缀）
    const baseSessionDir = item.sessionDir?.split('_edit_')[0] || '';

    if (!baseSessionDir) return;

    // 判断是生成记录还是编辑记录
    const isEditRecord = item.sessionDir?.includes('_edit_');

    if (!groups.has(baseSessionDir)) {
      // 初始化分组
      groups.set(baseSessionDir, {
        sessionDir: baseSessionDir,
        fileName: item.prompt.replace(/^(PPT生成-|手动编辑-)/, ''),
        generateRecord: null as any,
        editRecords: [],
        isExpanded: true, // 默认展开
      });
    }

    const group = groups.get(baseSessionDir)!;

    if (isEditRecord) {
      // 编辑记录
      group.editRecords.push(item);
    } else {
      // 生成记录
      group.generateRecord = item;
    }
  });

  // 转换为数组并排序
  const result = Array.from(groups.values());

  // 按生成记录的创建时间倒序排序
  result.sort((a, b) => {
    const timeA = a.generateRecord?.createdAt?.getTime() || 0;
    const timeB = b.generateRecord?.createdAt?.getTime() || 0;
    return timeB - timeA;
  });

  // 每个分组内的编辑记录按时间倒序排序
  result.forEach(group => {
    group.editRecords.sort((a, b) => {
      const timeA = a.createdAt?.getTime() || 0;
      const timeB = b.createdAt?.getTime() || 0;
      return timeB - timeA;
    });
  });

  return result;
}

export function History({
  history,
  setHtml,
  setOutline,
  setSessionDir,
  setPptStatus,
  setUserEditedOutline,
  mode = "ui",
  isRestoringCheckpointRef,
  setSelectedTemplate,
  setUploadedFile,
  setPptStage,
  setCurrentSession,
}: {
  history: HtmlHistory[];
  setHtml: (html: string) => void;
  setOutline?: (outline: TreeNode[]) => void;
  setSessionDir?: (sessionDir: string | undefined) => void;
  setPptStatus?: (status: 'idle' | 'outlining' | 'generating' | 'done') => void;
  setUserEditedOutline?: (outline: TreeNode[]) => void;
  mode?: "ui" | "ppt";
  isRestoringCheckpointRef?: React.MutableRefObject<boolean>;  // ✅ 新增：恢复检查点标志位
  setSelectedTemplate?: (template: string) => void;  // ✅ 新增：恢复检查点时还原模板
  setUploadedFile?: React.Dispatch<React.SetStateAction<File | null>>;  // ✅ 新增：恢复检查点时还原上传文件
  setPptStage?: React.Dispatch<React.SetStateAction<'upload' | 'outline' | 'editing' | 'generating' | 'preview'>>;  // ✅ 新增：恢复检查点时还原工作流阶段
  setCurrentSession?: React.Dispatch<React.SetStateAction<{sessionDir: string; prompt: string} | null>>;  // ✅ 新增：恢复检查点时还原会话信息
}) {
  const [groupedHistory, setGroupedHistory] = useState<GroupedHistory[]>([]);

  useEffect(() => {
    const grouped = groupHistoryBySession(history);
    setGroupedHistory(grouped);
  }, [history]);

  const toggleGroup = (sessionDir: string) => {
    setGroupedHistory(prev =>
      prev.map(group =>
        group.sessionDir === sessionDir
          ? { ...group, isExpanded: !group.isExpanded }
          : group
      )
    );
  };

  // 恢复检查点的通用函数
  const restoreCheckpoint = (item: HtmlHistory) => {
    // 清理历史记录中的HTML，确保没有额外的文本
    const cleanedHtml = cleanAIResponse(item.html);

    // 使用同步更新确保状态一致性
    if (mode === "ppt") {
      // ✅ 设置恢复检查点标志位，阻止 useUpdateEffect 执行
      if (isRestoringCheckpointRef) {
        isRestoringCheckpointRef.current = true;
      }

      // ✅ 先保存大纲副本，避免闭包问题
      const outlineCopy = item.outline ? [...item.outline] : [];

      // 先设置 HTML
      setHtml(cleanedHtml);

      // 恢复会话目录（使用原始 sessionDir，去掉 _edit_ 后缀）
      const baseSessionDir = item.sessionDir?.split('_edit_')[0];
      if (baseSessionDir && setSessionDir) {
        setSessionDir(baseSessionDir);
      }

      // ✅ 恢复模板ID
      if (item.templateId && setSelectedTemplate) {
        setSelectedTemplate(item.templateId);
      }

      // ✅ 恢复上传文件（用文件名创建占位 File 对象，使对话框正确显示上传文件名）
      if (setUploadedFile) {
        if (item.uploadedFileName) {
          // 使用保存的原始上传文件名
          setUploadedFile(new File([], item.uploadedFileName));
        }
        // 旧检查点没有 uploadedFileName，无法获取真实文件名，不设置假文件名
      }

      // ✅ 恢复工作流阶段（从 pptStatus 推导）
      if (setPptStage) {
        if (item.pptStatus === 'done') {
          setPptStage('preview');
        } else if (item.pptStatus === 'outlining') {
          setPptStage('editing');
        }
      }

      // ✅ 恢复会话信息（用于下载按钮可用）
      if (baseSessionDir && setCurrentSession) {
        setCurrentSession({ sessionDir: baseSessionDir, prompt: item.prompt });
      }

      // ✅ 立即更新 userEditedOutline 和 outline
      if (outlineCopy.length > 0) {
        if (setUserEditedOutline) {
          setUserEditedOutline(outlineCopy);
        }

        if (setOutline) {
          setOutline(outlineCopy);
        }
      }

      // ✅ 最后设置 PPT 状态（延迟设置，避免触发 useUpdateEffect）
      if (item.pptStatus && setPptStatus) {
        setTimeout(() => {
          setPptStatus(item.pptStatus as 'idle' | 'outlining' | 'generating' | 'done');

          // ✅ 清除恢复检查点标志位
          if (isRestoringCheckpointRef) {
            setTimeout(() => {
              isRestoringCheckpointRef.current = false;
            }, 100);
          }
        }, 50);
      }
    } else {
      // UI 模式只需要设置 HTML
      setHtml(cleanedHtml);
    }

    toast.success('已恢复历史状态');
  };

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
        className="!rounded-2xl !p-0 overflow-hidden !bg-popover w-[400px]"
        align="start"
      >
        <header className="text-sm px-4 py-3 border-b gap-2 bg-card border-border font-semibold text-card-foreground">
          历史回溯
        </header>
        <main className="space-y-2 py-2">
          <div className="max-h-[400px] overflow-y-auto">
            {groupedHistory.map(group => (
              <div key={group.sessionDir} className="border-b border-border last:border-0">
                {/* 一级：文件名标题 */}
                <div
                  className="flex items-center justify-between px-4 py-2 cursor-pointer hover:bg-accent/50 transition-colors"
                  onClick={() => toggleGroup(group.sessionDir)}
                >
                  <div className="flex items-center gap-2 flex-1 min-w-0">
                    {/* 展开/折叠图标 */}
                    {group.isExpanded ? (
                      <ChevronDown className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
                    ) : (
                      <ChevronRight className="w-4 h-4 flex-shrink-0 text-muted-foreground" />
                    )}

                    {/* 文件名 */}
                    <span className="font-medium text-sm truncate">{group.fileName}</span>

                    {/* 记录数量 */}
                    <span className="text-xs text-muted-foreground flex-shrink-0">
                      ({group.editRecords.length + 1})
                    </span>
                  </div>

                  {/* 生成时间 */}
                  <span className="text-xs text-muted-foreground flex-shrink-0 ml-2">
                    {new Date(group.generateRecord?.createdAt).toLocaleDateString("zh-CN", {
                      month: "2-digit",
                      day: "2-digit",
                    })}
                  </span>
                </div>

                {/* 二级：生成记录 + 编辑记录 */}
                {group.isExpanded && (
                  <div className="bg-accent/20">
                    {/* 生成记录 */}
                    <div className="flex items-center justify-between px-4 py-2 pl-10 hover:bg-accent/50 transition-colors">
                      <div className="flex items-center gap-2 flex-1 min-w-0">
                        <Sparkles className="w-3.5 h-3.5 flex-shrink-0 text-blue-500" />
                        <span className="text-xs">PPT生成</span>

                        {/* 时间戳 */}
                        <span className="text-[10px] text-muted-foreground">
                          {new Date(group.generateRecord?.createdAt).toLocaleTimeString("zh-CN", {
                            hour: "2-digit",
                            minute: "2-digit",
                          })}
                        </span>

                        {/* 标签 */}
                        {mode === "ppt" && group.generateRecord?.outline && (
                          <span className="text-blue-600 dark:text-blue-400 text-[10px]">
                            📋
                          </span>
                        )}
                        {mode === "ppt" && group.generateRecord?.sessionDir && (
                          <span className="text-green-600 dark:text-green-400 text-[10px]">
                            📦
                          </span>
                        )}
                      </div>

                      <Button
                        variant="sky"
                        size="xs"
                        onClick={() => restoreCheckpoint(group.generateRecord)}
                      >
                        选择
                      </Button>
                    </div>

                    {/* 编辑记录 */}
                    {group.editRecords.map((record, index) => (
                      <div
                        key={record.sessionDir}
                        className="flex items-center justify-between px-4 py-2 pl-10 hover:bg-accent/50 transition-colors"
                      >
                        <div className="flex items-center gap-2 flex-1 min-w-0">
                          <Edit className="w-3.5 h-3.5 flex-shrink-0 text-green-500" />
                          <span className="text-xs">
                            编辑 #{group.editRecords.length - index}
                          </span>

                          {/* 时间戳 */}
                          <span className="text-[10px] text-muted-foreground">
                            {new Date(record.createdAt).toLocaleTimeString("zh-CN", {
                              hour: "2-digit",
                              minute: "2-digit",
                            })}
                          </span>

                          {/* 标签 */}
                          {mode === "ppt" && record.outline && (
                            <span className="text-blue-600 dark:text-blue-400 text-[10px]">
                              📋
                            </span>
                          )}
                          {mode === "ppt" && record.sessionDir && (
                            <span className="text-green-600 dark:text-green-400 text-[10px]">
                              📦
                            </span>
                          )}
                        </div>

                        <Button
                          variant="sky"
                          size="xs"
                          onClick={() => restoreCheckpoint(record)}
                        >
                          选择
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ))}
          </div>
        </main>
      </PopoverContent>
    </Popover>
  );
}
