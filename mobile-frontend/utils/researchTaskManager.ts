/**
 * Research Task Manager
 * 管理 research 模式任务的持久化和恢复
 */

export interface ResearchTask {
  projectId: string;
  messageId: string;
  userQuery: string;
  timestamp: number;
  status: 'running' | 'completed' | 'failed';
  staffCode: string;
}

const STORAGE_KEY = 'research_tasks';

/**
 * 获取所有 research 任务
 */
export const getResearchTasks = (): ResearchTask[] => {
  try {
    const saved = localStorage.getItem(STORAGE_KEY);
    if (!saved) return [];
    return JSON.parse(saved);
  } catch (error) {
    console.error('Failed to get research tasks:', error);
    return [];
  }
};

/**
 * 保存 research 任务
 */
export const saveResearchTask = (task: ResearchTask): void => {
  try {
    const tasks = getResearchTasks();
    // 检查是否已存在，避免重复
    const existingIndex = tasks.findIndex(t => t.projectId === task.projectId);
    if (existingIndex >= 0) {
      tasks[existingIndex] = task;
    } else {
      tasks.push(task);
    }
    localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
  } catch (error) {
    console.error('Failed to save research task:', error);
  }
};

/**
 * 更新 research 任务状态
 */
export const updateResearchTask = (projectId: string, updates: Partial<ResearchTask>): void => {
  try {
    const tasks = getResearchTasks();
    const index = tasks.findIndex(t => t.projectId === projectId);
    if (index >= 0) {
      tasks[index] = { ...tasks[index], ...updates };
      localStorage.setItem(STORAGE_KEY, JSON.stringify(tasks));
    }
  } catch (error) {
    console.error('Failed to update research task:', error);
  }
};

/**
 * 移除 research 任务
 */
export const removeResearchTask = (projectId: string): void => {
  try {
    const tasks = getResearchTasks();
    const filtered = tasks.filter(t => t.projectId !== projectId);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to remove research task:', error);
  }
};

/**
 * 获取正在运行的任务
 */
export const getRunningTasks = (): ResearchTask[] => {
  return getResearchTasks().filter(t => t.status === 'running');
};

/**
 * 清理过期的任务（超过24小时）
 */
export const cleanupOldTasks = (): void => {
  try {
    const tasks = getResearchTasks();
    const now = Date.now();
    const oneDayMs = 24 * 60 * 60 * 1000;
    const filtered = tasks.filter(t => now - t.timestamp < oneDayMs);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error('Failed to cleanup old tasks:', error);
  }
};
