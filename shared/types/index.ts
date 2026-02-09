export interface User {
  fullname: string;
  avatarUrl: string;
  name: string;
  isLocalUse?: boolean;
  isPro: boolean;
  id: string;
  token?: string;
}

export interface HtmlHistory {
  html: string;
  createdAt: Date;
  prompt: string;
  // PPT相关扩展字段
  outline?: TreeNode[];      // PPT大纲数据
  sessionDir?: string;       // 会话目录，用于下载
  pptStatus?: 'idle' | 'outlining' | 'generating' | 'done'; // PPT生成状态
  templateId?: string;       // PPT模板ID，用于检查点恢复时还原模板
  uploadedFileName?: string; // 上传的文件名，用于检查点恢复时显示文件信息
}

// ppt大纲数据结构
export interface TreeNode {
  id: string;
  title: string;
  children: TreeNode[];
  expanded: boolean;
  level: number;
}


export interface Project {
  title: string;
  html: string;
  prompts: string[];
  user_id: string;
  space_id: string;
  _id?: string;
  _updatedAt?: Date;
  _createdAt?: Date;
}

export interface Model {
  value: string | undefined;
  label: string;
  providers: string[];
  autoProvider: string;
  isThinker?: boolean;
  isNew?: boolean;
}
