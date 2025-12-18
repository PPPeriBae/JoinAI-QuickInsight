/**
 * 报告生成错误处理工具
 * 提供统一的错误显示和处理逻辑
 */

import { toast } from 'sonner';
import { ERROR_CONFIG, STAGE_NAMES, ErrorConfig } from './error-config';
import React from 'react';

export interface ReportError {
  code: string;
  message: string;
  stage: string;
  details?: Record<string, any>;
}

/**
 * 显示统一格式的错误 Toast
 * 
 * @param error - 错误对象（来自后端 SSE 事件）
 * @param onRetry - 重试回调函数
 * @param onShowDetails - 查看详情回调函数
 */
export function showReportError(
  error: ReportError,
  onRetry?: () => void,
  onShowDetails?: () => void
) {
  const config = ERROR_CONFIG[error.code] || ERROR_CONFIG.UNKNOWN_ERROR;
  const stageName = STAGE_NAMES[error.stage] || error.stage;
  
  // 构建描述文本（使用后端返回的消息，如果没有则使用配置的默认消息）
  const userMessage = error.message || config.description;
  const description = `${userMessage}\n阶段：${stageName}`;
  
  // 根据严重程度选择 Toast 类型
  const toastFn = getToastFunction(config.severity);
  
  // 构建 Toast 选项
  const options: any = {
    description,
    icon: React.createElement(config.icon, { className: 'h-5 w-5' }),
    duration: config.duration
  };
  
  // 添加操作按钮（重试）
  if (config.actionLabel && onRetry) {
    options.action = {
      label: config.actionLabel,
      onClick: () => {
        toast.dismiss();
        onRetry();
      }
    };
  } else if (config.actionLabel === '刷新页面') {
    // 特殊处理：刷新页面
    options.action = {
      label: config.actionLabel,
      onClick: () => {
        window.location.reload();
      }
    };
  } else if (config.actionLabel === '继续') {
    // 特殊处理：继续（仅关闭 Toast）
    options.action = {
      label: config.actionLabel,
      onClick: () => {
        toast.dismiss();
      }
    };
  }
  
  // 添加取消按钮（查看详情）
  if (config.cancelLabel && onShowDetails) {
    options.cancel = {
      label: config.cancelLabel,
      onClick: () => {
        onShowDetails();
      }
    };
  }
  
  // 显示 Toast
  toastFn(config.title, options);
  
  // 记录到控制台（便于调试）
  console.error('[Report Error]', {
    code: error.code,
    message: error.message,
    stage: error.stage,
    severity: config.severity,
    details: error.details
  });
}

/**
 * 根据严重程度获取对应的 Toast 函数
 */
function getToastFunction(severity: string) {
  switch (severity) {
    case 'critical':
    case 'error':
      return toast.error;
    case 'warning':
      return toast.warning;
    case 'info':
      return toast.info;
    default:
      return toast.error;
  }
}

/**
 * 显示错误详情（在控制台或对话框）
 */
export function showErrorDetails(error: ReportError) {
  console.group('🔍 错误详情');
  console.log('错误码:', error.code);
  console.log('错误消息:', error.message);
  console.log('发生阶段:', error.stage);
  console.log('详细信息:', error.details);
  console.groupEnd();
  
  // 使用 Toast 显示简化的详情
  toast.info('错误详情已输出到控制台', {
    description: `错误码: ${error.code}\n请按 F12 打开开发者工具查看详细信息`,
    duration: 5000
  });
}

/**
 * 快捷方法：显示搜索错误
 */
export function showSearchError(message?: string, onRetry?: () => void) {
  showReportError(
    {
      code: 'SEARCH_FAILED',
      message: message || '',
      stage: 'search'
    },
    onRetry
  );
}

/**
 * 快捷方法：显示生成错误
 */
export function showGenerateError(message?: string, onRetry?: () => void) {
  showReportError(
    {
      code: 'LLM_FAILED',
      message: message || '',
      stage: 'generate'
    },
    onRetry
  );
}

/**
 * 快捷方法：显示图片错误（警告级别）
 */
export function showImageWarning(message?: string) {
  showReportError({
    code: 'IMAGE_SEARCH_FAILED',
    message: message || '',
    stage: 'image'
  });
}

