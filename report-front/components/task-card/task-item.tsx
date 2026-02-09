"use client";

import { useState, useEffect } from "react";
import { Check, AlertCircle, Loader2, FileText } from "lucide-react";
import * as LucideIcons from "lucide-react";
import classNames from "classnames";
import { TaskItem as TaskItemType, TaskStatus, SearchSource } from "./types";

interface TaskItemProps {
  task: TaskItemType;
  isLast?: boolean;
  /** 搜索来源列表（仅搜索任务需要） */
  sources?: SearchSource[];
  /** 显示来源弹窗回调 */
  onShowSources?: () => void;
}

// 动态获取 Lucide 图标
type LucideIconComponent = React.ForwardRefExoticComponent<
  Omit<LucideIcons.LucideProps, "ref"> & React.RefAttributes<SVGSVGElement>
>;

function getIcon(iconName: string): LucideIconComponent {
  const icons = LucideIcons as unknown as Record<string, LucideIconComponent>;
  return icons[iconName] || LucideIcons.Circle;
}

// 状态图标
function StatusIcon({ status }: { status: TaskStatus }) {
  switch (status) {
    case 'completed':
      return (
        <div className="w-5 h-5 rounded-full bg-green-500 flex items-center justify-center">
          <Check className="w-3 h-3 text-white" />
        </div>
      );
    case 'running':
      return (
        <div className="w-5 h-5 rounded-full bg-blue-500 flex items-center justify-center">
          <Loader2 className="w-3 h-3 text-white animate-spin" />
        </div>
      );
    case 'error':
      return (
        <div className="w-5 h-5 rounded-full bg-red-500 flex items-center justify-center">
          <AlertCircle className="w-3 h-3 text-white" />
        </div>
      );
    case 'pending':
    default:
      return (
        <div className="w-5 h-5 rounded-full bg-muted border-2 border-border" />
      );
  }
}

export function TaskItemComponent({ task, isLast, sources, onShowSources }: TaskItemProps) {
  const Icon = getIcon(task.icon || 'Circle');

  // 用于强制重新渲染的状态（当任务运行时，每秒更新一次）
  const [, setTick] = useState(0);

  // 当任务状态为 running 时，启动定时器每秒更新一次
  useEffect(() => {
    if (task.status === 'running') {
      const timer = setInterval(() => {
        setTick(prev => prev + 1);
      }, 1000);

      // 清理定时器
      return () => clearInterval(timer);
    }
  }, [task.status]);

  // 计算耗时
  const getDuration = () => {
    if (!task.startTime) return null;
    const endTime = task.endTime || Date.now();
    const duration = Math.round((endTime - task.startTime) / 1000);
    if (duration < 1) return '<1s';
    if (duration < 60) return `${duration}s`;
    return `${Math.floor(duration / 60)}m ${duration % 60}s`;
  };

  const duration = getDuration();
  
  return (
    <div className="flex items-start gap-3">
      {/* 左侧时间线 */}
      <div className="flex flex-col items-center">
        <StatusIcon status={task.status} />
        {!isLast && (
          <div 
            className={classNames(
              "w-0.5 h-8 mt-1",
              task.status === 'completed' ? 'bg-green-500' : 'bg-border'
            )}
          />
        )}
      </div>
      
      {/* 右侧内容 */}
      <div className="flex-1 pb-4">
        <div className="flex items-center gap-2">
          <Icon className={classNames(
            "w-4 h-4",
            task.status === 'completed' && "text-green-600 dark:text-green-400",
            task.status === 'running' && "text-blue-600 dark:text-blue-400",
            task.status === 'error' && "text-red-600 dark:text-red-400",
            task.status === 'pending' && "text-muted-foreground"
          )} />
          <span className={classNames(
            "text-sm font-medium",
            task.status === 'completed' && "text-green-700 dark:text-green-300",
            task.status === 'running' && "text-blue-700 dark:text-blue-300",
            task.status === 'error' && "text-red-700 dark:text-red-300",
            task.status === 'pending' && "text-muted-foreground"
          )}>
            {task.title}
          </span>
          {duration && task.status !== 'pending' && (
            <span className="text-xs text-muted-foreground">
              {duration}
            </span>
          )}
        </div>
        
        {task.message && (
          <div className="flex items-center gap-2 mt-1 ml-6">
            <p className={classNames(
              "text-xs",
              task.status === 'error' ? "text-red-600 dark:text-red-400" : "text-muted-foreground"
            )}>
              {task.message}
            </p>
            {/* 来源按钮：仅在搜索完成且有来源时显示 */}
            {sources && sources.length > 0 && task.status === 'completed' && onShowSources && (
              <button
                onClick={(e) => {
                  e.stopPropagation();
                  onShowSources();
                }}
                className="inline-flex items-center gap-1 text-xs text-blue-500 hover:text-blue-600 hover:underline transition-colors"
              >
                <FileText className="w-3 h-3" />
                {sources.length}个来源
              </button>
            )}
          </div>
        )}
      </div>
    </div>
  );
}

