"use client";

import { useEffect, useRef } from "react";
import { ExternalLink, X } from "lucide-react";
import { SearchSource } from "@/components/task-card/types";
import { cn } from "@/lib/utils";

interface CitationPopoverProps {
  /** 所有搜索来源 */
  sources: SearchSource[];
  /** 当前引用的来源编号数组 */
  refs: number[];
  /** 弹窗位置 */
  position: { x: number; y: number };
  /** 关闭回调 */
  onClose: () => void;
  /** 是否显示 */
  isOpen: boolean;
}

// 单个来源项
function SourceItem({ source }: { source: SearchSource }) {
  const getDomain = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, '');
    } catch {
      return url;
    }
  };

  return (
    <div className="py-2 first:pt-0 last:pb-0">
      <div className="flex items-start gap-2">
        <span className="flex-shrink-0 w-5 h-5 rounded bg-blue-500/10 text-blue-600 text-xs font-medium flex items-center justify-center">
          {source.id}
        </span>
        <div className="flex-1 min-w-0">
          <h4 className="text-sm font-medium text-foreground line-clamp-2 leading-snug">
            {source.title || '无标题'}
          </h4>
          {source.snippet && (
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
              {source.snippet}
            </p>
          )}
          <a
            href={source.url}
            target="_blank"
            rel="noopener noreferrer"
            className="mt-1 inline-flex items-center gap-1 text-xs text-blue-500 hover:text-blue-600 hover:underline"
          >
            <ExternalLink className="w-3 h-3" />
            {source.site_name || getDomain(source.url)}
          </a>
        </div>
      </div>
    </div>
  );
}

export function CitationPopover({
  sources,
  refs,
  position,
  onClose,
  isOpen,
}: CitationPopoverProps) {
  const popoverRef = useRef<HTMLDivElement>(null);

  // 获取引用的来源
  const citedSources = refs
    .map(refId => sources.find(s => s.id === refId))
    .filter((s): s is SearchSource => s !== undefined);

  // 点击外部关闭
  useEffect(() => {
    if (!isOpen) return;

    const handleClickOutside = (e: MouseEvent) => {
      if (popoverRef.current && !popoverRef.current.contains(e.target as Node)) {
        onClose();
      }
    };

    const handleEscape = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        onClose();
      }
    };

    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleEscape);

    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleEscape);
    };
  }, [isOpen, onClose]);

  if (!isOpen || citedSources.length === 0) {
    return null;
  }

  // 计算位置，确保不超出视窗
  const adjustedPosition = {
    left: Math.min(position.x - 140, window.innerWidth - 300),
    top: Math.min(position.y, window.innerHeight - 300),
  };

  return (
    <div
      ref={popoverRef}
      className={cn(
        "fixed z-[100] w-[280px] max-h-[300px]",
        "bg-popover border border-border rounded-lg shadow-lg",
        "animate-in fade-in-0 zoom-in-95 duration-200"
      )}
      style={{
        left: `${Math.max(10, adjustedPosition.left)}px`,
        top: `${adjustedPosition.top}px`,
      }}
    >
      {/* 头部 */}
      <div className="flex items-center justify-between px-3 py-2 border-b border-border/50">
        <span className="text-xs font-medium text-muted-foreground">
          参考来源 ({citedSources.length})
        </span>
        <button
          onClick={onClose}
          className="p-0.5 rounded hover:bg-muted transition-colors"
        >
          <X className="w-3.5 h-3.5 text-muted-foreground" />
        </button>
      </div>
      
      {/* 来源列表 */}
      <div className="px-3 py-2 max-h-[240px] overflow-y-auto divide-y divide-border/50">
        {citedSources.map((source) => (
          <SourceItem key={source.id} source={source} />
        ))}
      </div>
    </div>
  );
}

