import { HelpCircle } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// 版本信息数据
const VERSION_INFO = {
  version: "v0.4.1",
  buildDate: "2026-01-22",
  content: `🎉 聚智PPT助手v0.4.1稳定版上线！！！
    ✅ 支持PPT多模板选择
    ✅ 任意文档生成PPT页面内容，现已加入图片功能
    ✅ 生成移动样式PPT，前端渲染预览
    ✅ 无损HTML2PPT转换，下载至本地文件
    ✅ 优化检查点功能
    ✅ 优化编辑功能`,
  upcoming: `💥 更多样式支持`,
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
