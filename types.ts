export enum Role {
  USER = 'user',
  MODEL = 'model',
  SYSTEM = 'system',
}

export interface SearchResult {
  name: string;
  url: string;
  snippet: string;
  icon?: string;
  dateLastCrawled?: string;
}

// Import Step type from StepsIndicator
export interface StepSource {
  title: string;
  url: string;
  snippet?: string;
}

export interface Step {
  title: string;
  status: 'pending' | 'loading' | 'done' | 'error';
  description?: string;
  timestamp?: number;
  sources?: StepSource[];
}

export interface Message {
  id: string;
  role: Role;
  content: string;
  timestamp: number;
  isStreaming?: boolean;
  meta?: {
    sourceCount?: number;
    responseTime?: string;
    searchResults?: SearchResult[];
    images?: Record<string, string>;
    steps?: Step[];
  };
  attachment?: {
    mimeType: string;
    data: string;
    fileName?: string;
    fileSize?: string;
  };
}

export interface ChatState {
  messages: Message[];
  isLoading: boolean;
  error: string | null;
}

export interface User {
  id: string;
  name: string;
  avatarUrl?: string;
  email?: string;
}

export interface Session {
  id: string;
  title: string;
  updatedAt: number;
  mode?: 'chat' | 'report' | 'ppt' | 'ui' | 'deepinsight';
  model?: string;
  preview?: string;
}