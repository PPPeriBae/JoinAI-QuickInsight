"use client";

import { ExternalLink, FileText, X } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { SearchSource } from "@/components/task-card/types";
import { cn } from "@/lib/utils";

interface SourcesDialogProps {
  sources: SearchSource[];
  isOpen: boolean;
  onClose: () => void;
}

// 单个来源项组件
function SourceItem({ source, index }: { source: SearchSource; index: number }) {
  // 从 URL 提取域名
  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  };

  return (
    <div className="group rounded-lg border border-border/50 bg-card/50 p-3 hover:bg-accent/50 hover:border-border transition-all">
      {/* 标题行 */}
      <div className="flex items-start gap-2">
        <span className="flex-shrink-0 w-5 h-5 rounded bg-primary/10 text-primary text-xs font-medium flex items-center justify-center">
          {index}
        </span>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
            {source.title || '无标题'}
          </h4>
        </div>
      </div>
      
      {/* 摘要 */}
      {source.snippet && (
        <p className="mt-2 text-xs text-muted-foreground line-clamp-2 leading-relaxed ml-7">
          {source.snippet}
        </p>
      )}
      
      {/* 来源链接 */}
      <div className="mt-2 flex items-center gap-2 ml-7">
        <a
          href={source.url}
          target="_blank"
          rel="noopener noreferrer"
          className="inline-flex items-center gap-1 text-xs text-blue-500 hover:text-blue-600 hover:underline truncate max-w-[280px]"
        >
          <ExternalLink className="w-3 h-3 flex-shrink-0" />
          <span className="truncate">
            {source.site_name || getDomain(source.url)}
          </span>
        </a>
      </div>
    </div>
  );
}

export function SourcesDialog({ sources, isOpen, onClose }: SourcesDialogProps) {
  if (!sources || sources.length === 0) {
    return null;
  }

  return (
    <Dialog open={isOpen} onOpenChange={(open) => !open && onClose()}>
      <DialogContent className="sm:max-w-[480px] max-h-[80vh] flex flex-col p-0 gap-0">
        {/* 头部 */}
        <DialogHeader className="px-4 py-3 border-b border-border/50 flex-shrink-0">
          <DialogTitle className="flex items-center gap-2 text-base">
            <FileText className="w-4 h-4 text-primary" />
            引用来源
            <span className="text-xs text-muted-foreground font-normal">
              ({sources.length})
            </span>
          </DialogTitle>
        </DialogHeader>
        
        {/* 来源列表 */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {sources.map((source, idx) => (
            <SourceItem key={source.id} source={source} index={idx + 1} />
          ))}
        </div>
        
        {/* 底部提示 */}
        <div className="px-4 py-2 border-t border-border/50 bg-muted/30 flex-shrink-0">
          <p className="text-xs text-muted-foreground text-center">
            点击链接可跳转到原文查看详情
          </p>
        </div>
      </DialogContent>
    </Dialog>
  );
}

