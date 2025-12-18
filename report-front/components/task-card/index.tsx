"use client";

import { useState } from "react";
import { ChevronDown, ChevronUp, Sparkles, X } from "lucide-react";
import classNames from "classnames";
import { Button } from "@/components/ui/button";
import { TaskItemComponent } from "./task-item";
import { TaskItem, SearchSource } from "./types";

interface TaskCardProps {
  /** 是否显示任务卡片 */
  isVisible: boolean;
  /** 任务列表（受控） */
  tasks: TaskItem[];
  /** 是否正在生成中 */
  isGenerating?: boolean;
  /** 错误信息 */
  error?: string | null;
  /** 关闭回调 */
  onClose?: () => void;
  /** 样式类名 */
  className?: string;
  /** 搜索来源列表 */
  sources?: SearchSource[];
  /** 显示来源弹窗回调 */
  onShowSources?: () => void;
}

/**
 * 任务卡片组件（受控组件）
 *
 * 显示报告生成的三阶段任务进度：
 * 1. 搜索资料
 * 2. 整理内容
 * 3. 生成报告
 *
 * 任务状态由父组件通过 props 传入，本组件不维护内部状态
 */
export function TaskCard({
  isVisible,
  tasks,
  isGenerating = false,
  error = null,
  onClose,
  className,
  sources = [],
  onShowSources,
}: TaskCardProps) {
  const [isExpanded, setIsExpanded] = useState(true);

  // 计算完成进度
  const completedCount = tasks.filter(t => t.status === 'completed').length;
  const totalCount = tasks.length;
  const progressPercent = Math.round((completedCount / totalCount) * 100);
  
  if (!isVisible) return null;
  
  return (
    <div 
      className={classNames(
        "bg-card border border-border rounded-xl shadow-lg overflow-hidden",
        "transition-all duration-300 ease-in-out",
        className
      )}
    >
      {/* 头部 */}
      <div 
        className="flex items-center justify-between px-4 py-3 bg-gradient-to-r from-blue-500/10 to-purple-500/10 border-b border-border cursor-pointer"
        onClick={() => setIsExpanded(!isExpanded)}
      >
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-blue-500" />
          <span className="text-sm font-medium">
            {isGenerating ? '聚智快览生成中...' : error ? '生成出错' : '生成进度'}
          </span>
          <span className="text-xs text-muted-foreground">
            ({completedCount}/{totalCount})
          </span>
        </div>
        <div className="flex items-center gap-2">
          {/* 进度条 */}
          <div className="w-20 h-1.5 bg-muted rounded-full overflow-hidden">
            <div 
              className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300"
              style={{ width: `${progressPercent}%` }}
            />
          </div>
          <Button
            size="sm"
            variant="ghost"
            className="h-6 w-6 p-0"
            onClick={(e) => {
              e.stopPropagation();
              setIsExpanded(!isExpanded);
            }}
          >
            {isExpanded ? <ChevronUp className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
          </Button>
          {onClose && (
            <Button
              size="sm"
              variant="ghost"
              className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
            >
              <X className="w-4 h-4" />
            </Button>
          )}
        </div>
      </div>
      
      {/* 任务列表 */}
      <div 
        className={classNames(
          "overflow-hidden transition-all duration-300 ease-in-out",
          isExpanded ? "max-h-96 opacity-100" : "max-h-0 opacity-0"
        )}
      >
        <div className="p-4">
          {tasks.map((task, index) => (
            <TaskItemComponent
              key={task.id}
              task={task}
              isLast={index === tasks.length - 1}
              sources={task.id === 'search' ? sources : undefined}
              onShowSources={task.id === 'search' ? onShowSources : undefined}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// 导出类型和工具函数
export * from "./types";

