"use client";

import { useState, useEffect, useCallback } from "react";
import { ChevronDown, ChevronUp, Sparkles, X } from "lucide-react";
import classNames from "classnames";
import { Button } from "@/components/ui/button";
import { TaskItemComponent } from "./task-item";
import {
  TaskItem,
  TaskCardState,
  DEFAULT_TASKS,
  SSEEventType,
  SSEPayload,
  ReportOutline,
  updateTasksByEvent,
} from "./types";

interface TaskCardProps {
  isVisible: boolean;
  onClose?: () => void;
  onSkeletonReady?: (html: string) => void;
  onContentChunk?: (sectionId: string, content: string) => void;
  onOutlineReady?: (outline: ReportOutline) => void;
  onComplete?: () => void;
  onError?: (error: string) => void;
  className?: string;
}

export function TaskCard({
  isVisible,
  onClose,
  onSkeletonReady,
  onContentChunk,
  onOutlineReady,
  onComplete,
  onError,
  className,
}: TaskCardProps) {
  const [state, setState] = useState<TaskCardState>({
    tasks: [...DEFAULT_TASKS],
    outline: null,
    skeletonHtml: null,
    isGenerating: false,
    currentStage: null,
    error: null,
  });
  
  const [isExpanded, setIsExpanded] = useState(true);
  
  // 处理 SSE 事件
  const handleSSEEvent = useCallback((eventType: SSEEventType, payload: SSEPayload) => {
    setState(prev => {
      const newTasks = updateTasksByEvent(prev.tasks, eventType, payload);
      
      let newOutline = prev.outline;
      let newSkeletonHtml = prev.skeletonHtml;
      let newError = prev.error;
      let newIsGenerating = prev.isGenerating;
      
      switch (eventType) {
        case 'search_start':
          newIsGenerating = true;
          break;
        case 'outline':
          if (payload.outline) {
            newOutline = payload.outline;
            onOutlineReady?.(payload.outline);
          }
          break;
        case 'skeleton':
          if (payload.html) {
            newSkeletonHtml = payload.html;
            onSkeletonReady?.(payload.html);
          }
          break;
        case 'content_chunk':
          if (payload.section_id && payload.content) {
            onContentChunk?.(payload.section_id, payload.content);
          }
          break;
        case 'done':
          newIsGenerating = false;
          onComplete?.();
          break;
        case 'error':
          newIsGenerating = false;
          newError = payload.message || '发生错误';
          onError?.(newError);
          break;
      }
      
      return {
        ...prev,
        tasks: newTasks,
        outline: newOutline,
        skeletonHtml: newSkeletonHtml,
        error: newError,
        isGenerating: newIsGenerating,
        currentStage: eventType,
      };
    });
  }, [onSkeletonReady, onContentChunk, onOutlineReady, onComplete, onError]);
  
  // 重置状态
  const resetState = useCallback(() => {
    setState({
      tasks: [...DEFAULT_TASKS],
      outline: null,
      skeletonHtml: null,
      isGenerating: false,
      currentStage: null,
      error: null,
    });
  }, []);
  
  // 暴露方法给父组件
  useEffect(() => {
    // 将方法挂载到 window 上，供父组件调用
    (window as any).__taskCard = {
      handleSSEEvent,
      resetState,
    };
    
    return () => {
      delete (window as any).__taskCard;
    };
  }, [handleSSEEvent, resetState]);
  
  // 计算完成进度
  const completedCount = state.tasks.filter(t => t.status === 'completed').length;
  const totalCount = state.tasks.length;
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
            {state.isGenerating ? '报告生成中...' : state.error ? '生成出错' : '生成进度'}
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
          {state.tasks.map((task, index) => (
            <TaskItemComponent
              key={task.id}
              task={task}
              isLast={index === state.tasks.length - 1}
            />
          ))}
        </div>
      </div>
    </div>
  );
}

// 导出类型和工具函数
export * from "./types";

