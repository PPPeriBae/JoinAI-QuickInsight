/**
 * 报告生成错误配置
 * 定义所有错误码的视觉样式、消息和操作
 */

import { AlertCircle, AlertTriangle, XCircle, Info, Search, FileX, Zap, Image } from 'lucide-react';
import { ComponentType } from 'react';

export type ErrorSeverity = 'critical' | 'error' | 'warning' | 'info';

export interface ErrorConfig {
  severity: ErrorSeverity;
  icon: ComponentType<{ className?: string }>;
  title: string;
  description: string;
  duration: number;
  actionLabel?: string;
  cancelLabel?: string;
}

/**
 * 错误码配置映射
 * 与后端 ReportErrorCode 保持一致
 */
export const ERROR_CONFIG: Record<string, ErrorConfig> = {
  // 搜索相关
  SEARCH_FAILED: {
    severity: 'critical',
    icon: Search,
    title: '搜索失败',
    description: '搜索服务暂时不可用，请稍后重试',
    duration: 8000,
    actionLabel: '重试',
    cancelLabel: '查看详情'
  },
  SEARCH_TIMEOUT: {
    severity: 'critical',
    icon: Search,
    title: '搜索超时',
    description: '搜索请求超时，请检查网络连接后重试',
    duration: 8000,
    actionLabel: '重试'
  },
  SEARCH_NO_RESULTS: {
    severity: 'info',
    icon: Info,
    title: '未找到搜索结果',
    description: '请尝试使用不同的关键词或上传文件',
    duration: 3000
  },

  // 文件相关
  FILE_INVALID_TYPE: {
    severity: 'error',
    icon: FileX,
    title: '文件类型不支持',
    description: '请上传 PDF、Word 或 TXT 格式的文件',
    duration: 6000,
    actionLabel: '重新上传'
  },
  FILE_PARSE_FAILED: {
    severity: 'error',
    icon: FileX,
    title: '文件解析失败',
    description: '文件内容无法读取，请检查文件是否损坏',
    duration: 6000,
    actionLabel: '重新上传'
  },
  FILE_TOO_LARGE: {
    severity: 'error',
    icon: FileX,
    title: '文件过大',
    description: '文件大小超过限制（最大 10MB）',
    duration: 6000
  },

  // 生成相关
  LLM_FAILED: {
    severity: 'critical',
    icon: Zap,
    title: '生成失败',
    description: 'AI 服务暂时不可用，请稍后重试',
    duration: 8000,
    actionLabel: '重试',
    cancelLabel: '查看详情'
  },
  LLM_TIMEOUT: {
    severity: 'critical',
    icon: Zap,
    title: '生成超时',
    description: '生成时间过长，请稍后重试',
    duration: 8000,
    actionLabel: '重试'
  },
  LLM_CONTENT_INVALID: {
    severity: 'error',
    icon: Zap,
    title: '生成内容异常',
    description: '生成的内容格式不正确，请重试',
    duration: 6000,
    actionLabel: '重试'
  },

  // 图片相关
  IMAGE_SEARCH_FAILED: {
    severity: 'warning',
    icon: Image,
    title: '图片搜索失败',
    description: '部分图片无法加载，但不影响报告生成',
    duration: 4000,
    actionLabel: '继续'
  },
  IMAGE_PROXY_FAILED: {
    severity: 'warning',
    icon: Image,
    title: '图片加载失败',
    description: '部分图片无法显示，但不影响报告内容',
    duration: 4000
  },

  // 系统相关
  STATS_RECORD_FAILED: {
    severity: 'warning',
    icon: AlertTriangle,
    title: '统计记录失败',
    description: '使用统计记录失败，但不影响功能使用',
    duration: 3000
  },
  UNKNOWN_ERROR: {
    severity: 'critical',
    icon: AlertCircle,
    title: '未知错误',
    description: '发生了未知错误，请刷新页面后重试',
    duration: 8000,
    actionLabel: '刷新页面',
    cancelLabel: '查看详情'
  }
};

/**
 * 阶段名称映射（中文显示）
 */
export const STAGE_NAMES: Record<string, string> = {
  search: '搜索资料',
  file: '文件解析',
  generate: '生成报告',
  image: '图片搜索',
  material: '素材准备',
  unknown: '未知阶段'
};

