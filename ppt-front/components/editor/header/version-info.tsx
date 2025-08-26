import { HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// 版本信息数据
const VERSION_INFO = {
  version: "v2.1.3",
  buildDate: "2024-01-15",
  content: `🤖 多AI模型支持 - DeepSeek V3、Qwen3 Coder等主流模型
    🎨 双模式生成 - 支持UI界面和PPT演示文稿生成
    ⚡ 流式响应 - 实时显示AI生成过程
    🔄 增量编辑 - 支持对现有代码进行局部修改`,
  upcoming: `💥 PPT 助手即将发布！`,
};

export function VersionInfo() {
  return (
    <Tooltip>
      <TooltipTrigger asChild>
        <button className="text-foreground dark:text-muted-foreground hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50 transition-colors p-2 rounded-full">
          <HelpCircle className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="p-3 bg-white dark:bg-white text-black border border-gray-200">
        <div className="space-y-1 text-sm max-w-xs">
          <div className="font-semibold">版本信息</div>
          <div>版本：{VERSION_INFO.version}</div>
          <div>更新日期：{VERSION_INFO.buildDate}</div>
          <div>
            <div className="font-medium mb-1">新增功能：</div>
            <div className="text-xs leading-relaxed whitespace-pre-line pl-5">
              {VERSION_INFO.content}
            </div>
          </div>
          <div>
            <div className="font-medium mb-1">即将上线：</div>
            <div className="text-xs leading-relaxed whitespace-pre-line pl-5">
              {VERSION_INFO.upcoming}
            </div>
          </div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
