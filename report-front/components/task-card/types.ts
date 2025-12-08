/**
 * 任务卡片类型定义
 * 用于展示三阶段报告生成的进度
 */

// SSE 事件类型（与后端 models.py 保持一致）
export type SSEEventType =
  | 'search_start'
  | 'search_done'
  | 'summarize_start'
  | 'summarize_done'
  | 'generate_start'
  | 'content'
  | 'done'
  | 'error';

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

// SSE 数据负载
export interface SSEPayload {
  // 通用字段
  message?: string;
  type?: string;
  
  // 搜索相关
  query?: string;
  result_count?: number;
  char_count?: number;
  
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
}

// 任务卡片状态（三阶段流程）
export interface TaskCardState {
  tasks: TaskItem[];
  isGenerating: boolean;
  currentStage: SSEEventType | null;
  error: string | null;
}

// 默认任务列表（三阶段）
export const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 'search',
    title: '搜索资料',
    status: 'pending',
    icon: 'Search',
  },
  {
    id: 'summarize',
    title: '整理内容',
    status: 'pending',
    icon: 'FileSearch',
  },
  {
    id: 'generate',
    title: '生成报告',
    status: 'pending',
    icon: 'FileText',
  },
];

// 根据 SSE 事件更新任务状态（三阶段流程）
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

    // 阶段2: 整理内容
    case 'summarize_start':
      updateTask(newTasks, 'summarize', 'running', payload?.message || '正在整理内容...');
      break;
    case 'summarize_done':
      updateTask(newTasks, 'summarize', 'completed', payload?.message || '内容整理完成');
      break;

    // 阶段3: 生成报告
    case 'generate_start':
      updateTask(newTasks, 'generate', 'running', payload?.message || '正在生成报告...');
      break;
    case 'content':
      // 流式内容，保持 running 状态
      updateTask(newTasks, 'generate', 'running', '正在生成报告...');
      break;
    case 'done':
      updateTask(newTasks, 'generate', 'completed', '报告生成完成');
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

