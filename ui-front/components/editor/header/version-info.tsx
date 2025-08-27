import { HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// 版本信息数据
const VERSION_INFO = {
  version: "v1.0.0",
  buildDate: "2025-08-28",
  content: `✅ 版本更新看板 - 查看当前版本更新亮点
    ✅ 访问量看板 - 查看访问量统计，含近七日折线图
    ✅ 一键跳转 - 一键跳转至PPT助手
    ✅ 优化样式 - 修复部分样式Bug`,
  upcoming: `💥 在线编辑 
    💥 图片上传、插入
    💥 一键导入、导出`,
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
            <div className="font-medium mb-1">敬请期待：</div>
            <div className="text-xs leading-relaxed whitespace-pre-line pl-5">
              {VERSION_INFO.upcoming}
            </div>
          </div>
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
