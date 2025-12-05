/**
 * 任务卡片类型定义
 * 用于展示两阶段报告生成的进度
 */

// SSE 事件类型（与后端 models.py 保持一致）
export type SSEEventType = 
  | 'search_start'
  | 'search_progress'
  | 'search_done'
  | 'outline_start'
  | 'outline'
  | 'skeleton'
  | 'content_start'
  | 'content_chunk'
  | 'content_done'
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

// 任务卡片状态
export interface TaskCardState {
  tasks: TaskItem[];
  outline: ReportOutline | null;
  skeletonHtml: string | null;
  isGenerating: boolean;
  currentStage: SSEEventType | null;
  error: string | null;
}

// 默认任务列表
export const DEFAULT_TASKS: TaskItem[] = [
  {
    id: 'search',
    title: '搜索相关资料',
    status: 'pending',
    icon: 'Search',
  },
  {
    id: 'outline',
    title: '生成报告大纲',
    status: 'pending',
    icon: 'ListTree',
  },
  {
    id: 'skeleton',
    title: '构建页面框架',
    status: 'pending',
    icon: 'Layout',
  },
  {
    id: 'content',
    title: '填充报告内容',
    status: 'pending',
    icon: 'FileText',
  },
];

// 根据 SSE 事件更新任务状态
export function updateTasksByEvent(
  tasks: TaskItem[],
  eventType: SSEEventType,
  payload?: SSEPayload
): TaskItem[] {
  const newTasks = [...tasks];
  
  switch (eventType) {
    case 'search_start':
      updateTask(newTasks, 'search', 'running', payload?.message || '正在搜索...');
      break;
    case 'search_done':
      updateTask(newTasks, 'search', 'completed', payload?.message);
      break;
    case 'outline_start':
      updateTask(newTasks, 'outline', 'running', '正在生成大纲...');
      break;
    case 'outline':
      updateTask(newTasks, 'outline', 'completed', '大纲生成完成');
      break;
    case 'skeleton':
      updateTask(newTasks, 'skeleton', 'completed', '页面框架已就绪');
      break;
    case 'content_start':
      updateTask(newTasks, 'content', 'running', '开始生成内容...');
      break;
    case 'content_chunk':
      updateTask(newTasks, 'content', 'running', `正在生成: ${payload?.section_id || ''}`);
      break;
    case 'content_done':
      // 单个章节完成，继续 running 状态
      updateTask(newTasks, 'content', 'running', `已完成: ${payload?.section_id || ''}`);
      break;
    case 'done':
      updateTask(newTasks, 'content', 'completed', '报告生成完成');
      break;
    case 'error':
      // 找到当前 running 的任务，标记为 error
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
  message?: string
): void {
  const task = tasks.find(t => t.id === taskId);
  if (task) {
    task.status = status;
    if (message) task.message = message;
    if (status === 'running' && !task.startTime) {
      task.startTime = Date.now();
    }
    if (status === 'completed' || status === 'error') {
      task.endTime = Date.now();
    }
  }
}

