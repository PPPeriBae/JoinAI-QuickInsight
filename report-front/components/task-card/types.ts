/**
 * 任务卡片类型定义
 * 用于展示两阶段报告生成的进度（V3优化版）
 *
 * V3 变更：
 * - 删除整理内容阶段（summarize），直接生成HTML
 * - 新增 image_ready 事件，支持异步图片加载
 */

// SSE 事件类型（与后端 models.py 保持一致）
export type SSEEventType =
  | 'search_start'
  | 'search_done'
  | 'generate_start'
  | 'content'
  | 'image_ready'    // V3 新增：图片异步加载完成
  | 'image_failed'   // V3 新增：图片搜索失败，前端移除占位符
  | 'app_ready'      // V3 新增：交互式应用生成完成（或无需生成）
  | 'done'
  | 'error'
  // 已废弃（保留类型兼容）
  | 'summarize_start'
  | 'summarize_done';

// 任务状态
export type TaskStatus = 'pending' | 'running' | 'completed' | 'error';

// 单个任务项
export interface TaskItem {
  id: string;
  title: string;
  status: TaskStatus;
  message?: string;
  progress?: number;  // 0-100
  startTime?: number;
  endTime?: number;
  icon?: string;      // Lucide 图标名
}

// 大纲章节
export interface OutlineSection {
  id: string;
  level: number;
  title: string;
  icon?: string;
  estimatedLength: 'short' | 'medium' | 'long';
  keyPoints: string[];
  subsections?: OutlineSection[];
}

// 大纲数据
export interface ReportOutline {
  title: string;
  subtitle?: string;
  sections: OutlineSection[];
  conclusion?: {
    id: string;
    title: string;
    keyPoints: string[];
  };
}

// 搜索来源（用于引用追踪）
export interface SearchSource {
  id: number;          // 来源编号（1, 2, 3...）
  title: string;       // 文章标题
  url: string;         // 文章链接
  snippet: string;     // 摘要/片段
  site_name: string;   // 来源网站名称
}

// SSE 数据负载
export interface SSEPayload {
  // 通用字段
  message?: string;
  type?: string;

  // 搜索相关
  query?: string;
  result_count?: number;
  char_count?: number;
  sources?: SearchSource[];  // 搜索来源列表

  // 大纲相关
  outline?: ReportOutline;

  // 骨架相关
  html?: string;

  // 内容相关
  section_id?: string;
  content?: string;

  // 完成/错误
  session_dir?: string;
  stage?: string;

  // V3 新增：图片异步加载
  placeholder_id?: number;  // 图片占位符ID
  url?: string;             // 图片真实URL
  alt?: string;             // 图片alt文本

  // V3 新增：交互式应用
  app_url?: string | null;  // 交互式应用URL（null表示无需生成或生成失败）
  iframe_template?: string; // iframe HTML模板

  // 错误相关（统一错误处理）
  code?: string;            // 错误码（如 SEARCH_FAILED, LLM_FAILED 等）
  details?: Record<string, any>;  // 错误详细信息
}

// 任务卡片状态（两阶段流程 V3）
export interface TaskCardState {
  tasks: TaskItem[];
  isGenerating: boolean;
  currentStage: SSEEventType | null;
  error: string | null;
}

// 默认任务列表（两阶段 V3）
export const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 'search',
    title: '搜索资料',
    status: 'pending',
    icon: 'Search',
  },
  {
    id: 'generate',
    title: '生成快览',
    status: 'pending',
    icon: 'FileText',
  },
];

// 根据 SSE 事件更新任务状态（两阶段流程 V3）
export function updateTasksByEvent(
  tasks: TaskItem[],
  eventType: SSEEventType,
  payload?: SSEPayload
): TaskItem[] {
  const newTasks = [...tasks];

  switch (eventType) {
    // 阶段1: 搜索资料 / 分析文件（根据 type 动态切换）
    case 'search_start': {
      const isFileMode = payload?.type === 'file';
      updateTask(newTasks, 'search', 'running', payload?.message || (isFileMode ? '正在分析文件...' : '正在搜索...'), {
        title: isFileMode ? '分析文件' : '搜索资料',
        icon: isFileMode ? 'FileText' : 'Search'
      });
      break;
    }
    case 'search_done': {
      const isFileMode = payload?.type === 'file';
      updateTask(newTasks, 'search', 'completed', payload?.message || (isFileMode ? '文件分析完成' : '搜索完成'), {
        title: isFileMode ? '分析文件' : '搜索资料',
        icon: isFileMode ? 'FileText' : 'Search'
      });
      break;
    }

    // 阶段2: 生成快览（V3：直接生成HTML）
    case 'generate_start':
      updateTask(newTasks, 'generate', 'running', payload?.message || '正在生成快览...');
      break;
    case 'content':
      // 流式内容，保持 running 状态
      updateTask(newTasks, 'generate', 'running', '正在生成快览...');
      break;
    case 'image_ready':
      // 图片加载完成，保持 running 状态（不更新消息）
      break;
    case 'app_ready':
      // 交互式应用生成完成，保持 running 状态（不更新消息）
      break;
    case 'done':
      updateTask(newTasks, 'generate', 'completed', '快览生成完成');
      break;

    // 已废弃事件（保留兼容性，直接跳过）
    case 'summarize_start':
    case 'summarize_done':
      // V3 不再有这些事件，忽略
      break;

    // 错误处理
    case 'error':
      const runningTask = newTasks.find(t => t.status === 'running');
      if (runningTask) {
        updateTask(newTasks, runningTask.id, 'error', payload?.message || '发生错误');
      }
      break;
  }

  return newTasks;
}

function updateTask(
  tasks: TaskItem[],
  taskId: string,
  status: TaskStatus,
  message?: string,
  options?: { title?: string; icon?: string }
): void {
  const task = tasks.find(t => t.id === taskId);
  if (task) {
    task.status = status;
    if (message) task.message = message;
    if (options?.title) task.title = options.title;
    if (options?.icon) task.icon = options.icon;
    if (status === 'running' && !task.startTime) {
      task.startTime = Date.now();
    }
    if (status === 'completed' || status === 'error') {
      task.endTime = Date.now();
    }
  }
}

