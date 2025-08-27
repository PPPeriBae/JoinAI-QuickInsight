/**
 * API客户端 - 与FastAPI后端通信
 * v4.0.0 无认证会话管理版本
 */
import axios, { AxiosInstance, AxiosResponse } from 'axios';
import logger from './logger';

// API基础URL - 支持前后端分离部署
// 优先使用环境变量，如果未设置则使用默认的相对路径
const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/agentV2/general-agent/vibe-coding/backend';

// 前端basePath - 用于前端内部路由和资源
const FRONTEND_BASE_PATH = process.env.NEXT_PUBLIC_BASE_PATH || '/agentV2/general-agent/vibe-coding';
// 会话管理
const getSessionId = (): string => {
  if (typeof window === 'undefined') return '';

  let sessionId = localStorage.getItem('joinai_session_id');
  if (!sessionId) {
    sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
    localStorage.setItem('joinai_session_id', sessionId);
  }
  return sessionId;
};

// 数据类型定义
export interface User {
  id: string;
  username: string;
  email?: string;
  created_at: string;
}

export interface Project {
  id: string;
  user_id: string;
  name: string;
  description?: string;
  content: string;
  prompts: string[];
  project_type: 'ui' | 'ppt';
  created_at: string;
  updated_at: string;
}

// v4.0.0: 移除认证相关接口，使用会话管理

export interface ProjectCreateRequest {
  name?: string;
  description?: string;
  project_type: 'ui' | 'ppt';
}

export interface ProjectUpdateRequest {
  name?: string;
  description?: string;
  content?: string;
  prompts?: string[];
}

export interface AIGenerateRequest {
  prompt: string;
  project_id?: string;
  project_type: 'ui' | 'ppt';
  existing_content?: string;
}

class APIClient {
  private client: AxiosInstance;
  private sessionId: string;

  constructor() {
    this.sessionId = getSessionId();

    this.client = axios.create({
      baseURL: API_BASE_URL,
      timeout: 30000,
      headers: {
        'Content-Type': 'application/json',
        'X-Session-ID': this.sessionId,
      },
    });

    // 请求拦截器 - 确保会话ID + Log记录
    this.client.interceptors.request.use(
      (config) => {
        // 确保每个请求都有会话ID
        config.headers['X-Session-ID'] = this.sessionId;

        // 生成请求ID用于追踪
        const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
        config.headers['X-Request-ID'] = requestId;

        // 记录请求状态
        logger.logRequestStatus(
          config.url || '',
          config.method?.toUpperCase() || 'GET',
          this.sessionId,
          requestId
        );

        // 记录请求内容（如果启用）
        if (config.data) {
          logger.logRequestContent(config.data, this.sessionId, requestId);
        }

        // 保存请求开始时间（使用类型断言避免TypeScript错误）
        (config as any).metadata = { startTime: Date.now(), requestId };

        return config;
      },
      (error) => {
        return Promise.reject(error);
      }
    );

    // 响应拦截器 - 处理错误 + Log记录
    this.client.interceptors.response.use(
      (response) => {
        // 记录响应状态
        const config = response.config as any;
        if (config.metadata) {
          const duration = Date.now() - config.metadata.startTime;
          const contentLength = JSON.stringify(response.data).length;

          logger.logResponseStatus(
            config.url || '',
            response.status,
            duration,
            contentLength,
            this.sessionId,
            config.metadata.requestId
          );

          // 记录响应内容（如果启用）
          if (response.data) {
            logger.logResponseContent(
              response.data,
              this.sessionId,
              config.metadata.requestId,
              config.url || '',
              response.status
            );
          }
        }

        return response;
      },
      (error) => {
        // 记录错误响应状态
        const config = error.config as any;
        if (config?.metadata) {
          const duration = Date.now() - config.metadata.startTime;

          logger.logResponseStatus(
            config.url || '',
            error.response?.status || 0,
            duration,
            0,
            this.sessionId,
            config.metadata.requestId
          );
        }

        // v4.0.0: 无认证架构，移除401处理
        console.error('API请求错误:', error.response?.data || error.message);
        return Promise.reject(error);
      }
    );

    // v4.0.0: 无需认证，会话ID已在构造函数中设置
  }

  // 会话管理方法
  getSessionId(): string {
    return this.sessionId;
  }

  refreshSessionId(): void {
    this.sessionId = getSessionId();
    // 更新所有后续请求的会话ID
    this.client.defaults.headers['X-Session-ID'] = this.sessionId;
  }

  // v4.0.0: 项目管理API（无需认证）

  async getProjects(): Promise<Project[]> {
    const response = await this.client.get<Project[]>('/api/projects');
    return response.data;
  }

  async createProject(projectData: ProjectCreateRequest): Promise<Project> {
    const response = await this.client.post<Project>('/api/projects', projectData);
    return response.data;
  }

  async getProject(id: string): Promise<Project> {
    const response = await this.client.get<Project>(`/api/projects/${id}`);
    return response.data;
  }

  async updateProject(id: string, updateData: ProjectUpdateRequest): Promise<Project> {
    const response = await this.client.put<Project>(`/api/projects/${id}`, updateData);
    return response.data;
  }

  async deleteProject(id: string): Promise<void> {
    await this.client.delete(`/api/projects/${id}`);
  }

  // AI生成 - 流式响应 - 带日志记录
  async generateAI(request: any, signal?: AbortSignal): Promise<{ stream: ReadableStream, requestId: string, sessionId: string }> {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();
    const url = `${API_BASE_URL}/api/ai/ask-ai`;

    // 记录请求状态
    logger.logRequestStatus(url, 'POST', this.sessionId, requestId);

    // 记录请求内容
    logger.logRequestContent(request, this.sessionId, requestId, url, 'POST');

    try {
      const response = await fetch(url, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': this.sessionId,
          'X-Request-ID': requestId,
        },
        body: JSON.stringify(request),
        signal,
      });

      // 记录响应状态
      const duration = Date.now() - startTime;
      logger.logResponseStatus(url, response.status, duration, 0, this.sessionId, requestId);

      if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
      }

      if (!response.body) {
        throw new Error('No response body');
      }

      return {
        stream: response.body,
        requestId,
        sessionId: this.sessionId
      };
    } catch (error) {
      // 记录错误响应状态
      const duration = Date.now() - startTime;
      logger.logResponseStatus(url, 0, duration, 0, this.sessionId, requestId);
      throw error;
    }
  }

  // 记录流式响应内容（在流处理完成后调用）
  logStreamResponseContent(content: string, requestId: string, sessionId: string): void {
    const url = `${API_BASE_URL}/api/ai/ask-ai`;
    logger.logResponseContent(content, sessionId, requestId, url, 200);
  }

  // AI编辑 - 流式响应 (PUT方法) - 带日志记录
  async editAI(request: any, signal?: AbortSignal): Promise<Response> {
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();
    const url = `${API_BASE_URL}/api/ai/ask-ai`;

    // 记录请求状态
    logger.logRequestStatus(url, 'PUT', this.sessionId, requestId);

    // 记录请求内容
    logger.logRequestContent(request, this.sessionId, requestId, url, 'PUT');

    try {
      const response = await fetch(url, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          'X-Session-ID': this.sessionId,
          'X-Request-ID': requestId,
        },
        body: JSON.stringify(request),
        signal,
      });

      // 记录响应状态
      const duration = Date.now() - startTime;
      const contentLength = response.headers.get('content-length') ? parseInt(response.headers.get('content-length')!) : 0;
      logger.logResponseStatus(url, response.status, duration, contentLength, this.sessionId, requestId);

      return response;
    } catch (error) {
      // 记录错误响应状态
      const duration = Date.now() - startTime;
      logger.logResponseStatus(url, 0, duration, 0, this.sessionId, requestId);
      throw error;
    }
  }

  // 健康检查 - 调用前端API路由
  async healthCheck(): Promise<{ status: string; version: string }> {
    // 使用预定义的前端basePath常量
    const healthUrl = `${FRONTEND_BASE_PATH}/api/health`;

    const response = await fetch(healthUrl);
    if (!response.ok) {
      throw new Error(`Health check failed: ${response.status}`);
    }
    return response.json();
  }
}

// 导出单例实例
export const apiClient = new APIClient();
export default apiClient;
