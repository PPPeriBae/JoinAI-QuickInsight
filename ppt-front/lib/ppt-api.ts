/**
 * PPT生成API客户端
 * 基于后端接口文档实现的完整PPT生成流程
 * v2.0.0 - 参考主UI前端模式，使用静态常量定义
 */

import { parseProgressiveOutline, PartialOutline, ProgressiveParseResult } from "./progressive-parser";
import pptLogger from "./logger";

// PPT API基础URL - 参考主UI前端的模式
// 优先使用环境变量，如果未设置则使用默认的相对路径
const PPT_API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/agentV2/general-agent/vibe-coding/backend';

export interface PPTSession {
  sessionDir: string;
  prompt: string;
}

export interface PPTUploadResponse {
  message: string;
  session_dir: string;
  prompt: string;
}

export interface PPTStreamData {
  content?: string;
  done?: boolean;
  ok?: boolean;
  error?: boolean;
  message?: string;
}

export interface PPTProgressiveStreamData extends PPTStreamData {
  partialOutline?: PartialOutline;
  completedPages?: number;
  isOutlineComplete?: boolean;
  // 重试相关字段
  retry?: boolean;
  attempt?: number;
  resetState?: boolean;
}

// v2.0.0: 移除PPTApiConfig接口，不再需要外部传入baseUrl
// PPTApiClient现在自动构建baseUrl
// 新增：修改大纲接口的响应类型
export interface ModifyOutlineResponse {
  status: string;
  message: string;
  outline: any; // The parsed JSON outline object
}

export class PPTApiClient {
  private baseUrl: string;

  constructor() {
    // 在构造函数中拼接完整的PPT API路径
    this.baseUrl = PPT_API_BASE_URL + '/api/ppt';

    // 详细的调试信息 - 便于排查问题
    console.log('🔧 PPT API 配置:');
    console.log('  - NEXT_PUBLIC_API_URL:', process.env.NEXT_PUBLIC_API_URL);
    console.log('  - PPT_API_BASE_URL:', PPT_API_BASE_URL);
    console.log('  - Final baseUrl:', this.baseUrl);

    // 运行时验证 - 确保路径格式正确
    if (!this.baseUrl.includes('/api/ppt')) {
      console.error('❌ PPT API baseUrl格式错误，缺少/api/ppt路径');
    }
  }

  /**
   * 获取会话ID
   */
  private getSessionId(): string {
    if (typeof window === 'undefined') return '';
    let sessionId = localStorage.getItem('joinai_session_id');
    if (!sessionId) {
      sessionId = 'session_' + Date.now() + '_' + Math.random().toString(36).substr(2, 9);
      localStorage.setItem('joinai_session_id', sessionId);
    }
    return sessionId;
  }

  /**
   * 1. 文件上传接口
   * POST /upload
   */
  async uploadFile(file: File, prompt: string = ""): Promise<PPTUploadResponse> {
    const formData = new FormData();
    formData.append('file', file);
    formData.append('prompt', prompt);

    const response = await fetch(`${this.baseUrl}/upload`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorText = await response.text();
      throw new Error(`文件上传失败: ${response.statusText} - ${errorText}`);
    }

    return response.json();
  }

  /**
   * 2. 生成大纲接口（流式响应）
   * POST /generate_outline
   */
  async generateOutline(
    sessionDir: string,
    prompt: string = "",
    model: string, // CHANGE: Added model parameter
    onChunk?: (data: PPTProgressiveStreamData) => void,
    signal?: AbortSignal
  ): Promise<string> {
    const sessionId = this.getSessionId();
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    // 记录请求状态
    pptLogger.logRequestStatus('/generate_outline', 'POST', sessionId, requestId);

    // 记录请求内容
    const requestData = { session_dir: sessionDir, model, prompt };
    pptLogger.logRequestContent(requestData, sessionId, requestId);

    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('model', model); // CHANGE: Use the provided model
    formData.append('prompt', prompt);

    const response = await fetch(`${this.baseUrl}/generate_outline`, {
      method: 'POST',
      body: formData,
      signal,
    });

    // 记录响应状态
    const duration = Date.now() - startTime;
    pptLogger.logResponseStatus(
      '/generate_outline',
      response.status,
      duration,
      0, // 流式响应，暂时设为0
      sessionId,
      requestId
    );

    if (!response.ok) {
      throw new Error(`生成大纲失败: ${response.statusText}`);
    }

    const result = await this.handleProgressiveStreamResponse(response, onChunk, sessionId, requestId);
    return result;
  }

  /**
   * 3. 生成PPT接口（流式响应）
   * POST /generate_ppt
   */
  async generatePPT(
    sessionDir: string,
    prompt: string = "",
    model: string, // CHANGE: Added model parameter
    template: string, // 新增：模板参数（必选，放在可选参数前）
    onChunk?: (data: PPTStreamData) => void,
    signal?: AbortSignal
  ): Promise<string> {
    const sessionId = this.getSessionId();
    const requestId = `req_${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    const startTime = Date.now();

    // 记录请求状态
    pptLogger.logRequestStatus('/generate_ppt', 'POST', sessionId, requestId);

    // 记录请求内容
    const requestData = { session_dir: sessionDir, model, prompt, template };
    pptLogger.logRequestContent(requestData, sessionId, requestId);

    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('model', model); // CHANGE: Use the provided model
    formData.append('prompt', prompt);
    formData.append('template', template); // 新增：添加模板参数

    const response = await fetch(`${this.baseUrl}/generate_ppt`, {
      method: 'POST',
      body: formData,
      signal,
    });

    // 记录响应状态
    const duration = Date.now() - startTime;
    pptLogger.logResponseStatus(
      '/generate_ppt',
      response.status,
      duration,
      0, // 流式响应，暂时设为0
      sessionId,
      requestId
    );

    if (!response.ok) {
      throw new Error(`生成PPT失败: ${response.statusText}`);
    }

    const result = await this.handleStreamResponse(response, onChunk, sessionId, requestId);
    return result;
  }
   /**
   * 3. 修改PPT大纲接口 
   * POST /modify_outline
   */
  async modifyOutline(sessionDir: string, outline: string): Promise<ModifyOutlineResponse> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('outline', outline); // outline is a JSON string

    const response = await fetch(`${this.baseUrl}/modify_outline`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
        const errorData = await response.json().catch(() => ({ detail: response.statusText }));
        throw new Error(`修改大纲失败: ${errorData.detail || response.statusText}`);
    }

    return response.json();
  }

  /**
   * 4. 修改PPT HTML接口 (新增)
   * POST /modify_html
   */
  async modifyHTML(sessionDir: string, html: string): Promise<{ status: string; message: string; file_path: string; html_length: number }> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('html', html);

    const response = await fetch(`${this.baseUrl}/modify_html`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(`修改HTML失败: ${errorData.detail || response.statusText}`);
    }

    return response.json();
  }

  /**
   * 5. 下载PPT接口
   * POST /download
   */
  async downloadPPT(sessionDir: string, template: string): Promise<Blob> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('template', template);

    const response = await fetch(`${this.baseUrl}/download`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`下载PPT失败: ${response.statusText}`);
    }
    // 新增：打印响应头，用于调试文件类型是否正确
    console.log('下载接口响应头 Content-Type:', response.headers.get('Content-Type'));

    return response.blob();
  }

  /**
   * 6. 清理Session接口
   * DELETE /cleanup_session
   */
  async cleanupSession(sessionDir: string): Promise<void> {
    const url = new URL(`${this.baseUrl}/cleanup_session`);
    url.searchParams.append('session_dir', sessionDir);

    const response = await fetch(url.toString(), {
      method: 'DELETE',
    });

    if (!response.ok) {
      throw new Error(`清理Session失败: ${response.statusText}`);
    }
  }

   /**
   * 6. 获取大纲接口
   * GET /get_outline
   */
  async getOutline(sessionDir: string): Promise<{ outline: string }> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);

    const response = await fetch(`${this.baseUrl}/get_outline`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      throw new Error(`获取大纲失败: ${response.statusText}`);
    }

    return response.json();
  }

  // ==================== 图片和图表编辑API ====================

  /**
   * 上传替换图片
   */
  async uploadImageReplace(
    sessionDir: string,
    oldFilename: string,
    file: File
  ): Promise<{
    status: string;
    message: string;
    old_filename: string;
    new_filename: string;
    image_path: string;
  }> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('image_filename', oldFilename);
    formData.append('file', file);

    const response = await fetch(`${this.baseUrl}/upload_image`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(`上传图片失败: ${errorData.detail || response.statusText}`);
    }

    return response.json();
  }

  /**
   * AI重新生成图片
   */
  async regenerateImage(
    sessionDir: string,
    prompt: string,
    width: number = 1024,
    height: number = 768
  ): Promise<{
    status: string;
    message: string;
    filename: string;
    image_path: string;
  }> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('prompt', prompt);
    formData.append('width', width.toString());
    formData.append('height', height.toString());

    const response = await fetch(`${this.baseUrl}/regenerate_image`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(`AI生成图片失败: ${errorData.detail || response.statusText}`);
    }

    return response.json();
  }

  /**
   * 获取图表代码
   */
  async getChartCode(
    sessionDir: string,
    chartId: string
  ): Promise<{
    status: string;
    chart_id: string;
    chart_code: string;
    found: boolean;
  }> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('chart_id', chartId);

    const response = await fetch(`${this.baseUrl}/get_chart_code`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(`获取图表代码失败: ${errorData.detail || response.statusText}`);
    }

    return response.json();
  }

  /**
   * 编辑图表（基于现有代码修改）
   */
  async editChart(
    sessionDir: string,
    chartId: string,
    currentChartCode: string,
    chartContainerHtml: string,
    editPrompt: string,
    model: string = 'Qwen3-235B_sort1'
  ): Promise<{
    status: string;
    message: string;
    chart_id: string;
    chart_code: string;
  }> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('chart_id', chartId);
    formData.append('current_chart_code', currentChartCode);
    formData.append('chart_container_html', chartContainerHtml);
    formData.append('edit_prompt', editPrompt);
    formData.append('model', model);

    const response = await fetch(`${this.baseUrl}/edit_chart`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(`图表编辑失败: ${errorData.detail || response.statusText}`);
    }

    return response.json();
  }

  /**
   * 获取完整的charts.js内容（用于编辑模式备份）
   */
  async getChartsJs(sessionDir: string): Promise<{
    status: string;
    content: string;
    exists: boolean;
  }> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);

    const response = await fetch(`${this.baseUrl}/get_charts_js`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(`获取charts.js失败: ${errorData.detail || response.statusText}`);
    }

    return response.json();
  }

  /**
   * 恢复charts.js内容（用于取消编辑时恢复）
   */
  async restoreChartsJs(
    sessionDir: string,
    content: string
  ): Promise<{
    status: string;
    message: string;
  }> {
    const formData = new FormData();
    formData.append('session_dir', sessionDir);
    formData.append('content', content);

    const response = await fetch(`${this.baseUrl}/restore_charts_js`, {
      method: 'POST',
      body: formData,
    });

    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ detail: response.statusText }));
      throw new Error(`恢复charts.js失败: ${errorData.detail || response.statusText}`);
    }

    return response.json();
  }

  /**
   * 处理流式响应
   */
  private async handleStreamResponse(
    response: Response,
    onChunk?: (data: PPTStreamData) => void,
    sessionId?: string,
    requestId?: string
  ): Promise<string> {
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('无法读取响应流');
    }

    const decoder = new TextDecoder();
    let fullContent = '';
    let buffer = '';

    try {
      while (true) {
        const { done, value } = await reader.read();
        
        if (done) break;

        buffer += decoder.decode(value, { stream: true });
        
        // 处理SSE格式的数据
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // 保留不完整的行

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6); // 移除 'data: '
            
            if (dataStr.trim() === '') continue;
            
            try {
              const data: PPTStreamData = JSON.parse(dataStr);
              
              // 调用回调函数
              if (onChunk) {
                onChunk(data);
              }

              // 检查错误
              if (data.error) {
                throw new Error(data.message || '生成过程中发生错误');
              }

              // 累积内容
              if (data.content) {
                fullContent += data.content;
              }

              // 检查是否完成
              if (data.done) {
                // 记录完整的PPT HTML响应
                if (sessionId && requestId && fullContent) {
                  pptLogger.logPPTHTMLResponse(fullContent, sessionId, requestId);
                }
                return fullContent;
              }
            } catch (e) {
              console.warn('解析SSE数据失败:', dataStr, e);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return fullContent;
  }

  /**
   * 智能检测内容异常（用于检测流式中断导致的内容问题）
   */
  private detectContentAnomaly(content: string): boolean {
    try {
      // 1. 检测真正的异常：完整JSON对象后还有新的JSON开始
      // 匹配 } 后跟 { 的模式，这表示一个JSON对象结束后又开始了新的JSON对象
      const completeJsonRegex = /\}\s*\{/g;
      const matches = content.match(completeJsonRegex);
      if (matches && matches.length > 0) {
        console.warn('🚨 检测到完整JSON后还有新的JSON开始，可能是重试导致的内容重复');
        return true;
      }

      // 2. 检测异常的内容长度（超过预期的JSON大小）
      // 正常的PPT大纲JSON不应该超过50KB
      if (content.length > 50000) {
        console.warn('🚨 检测到异常的内容长度，可能是重复累积导致的');
        return true;
      }

      // 3. 检测括号严重不平衡（调整阈值，更宽松一些）
      const braceBalance = (str: string) => {
        let count = 0;
        for (const char of str) {
          if (char === '{') count++;
          else if (char === '}') count--;
        }
        return count;
      };

      const balance = braceBalance(content);

      // 如果括号严重不平衡（超过10个未闭合的括号），可能是异常
      // 调整阈值从5到10，减少正常流式传输时的误判
      if (Math.abs(balance) > 10) {
        console.warn('🚨 检测到严重的括号不平衡，可能是流式中断导致的');
        return true;
      }

      return false;
    } catch (e) {
      console.warn('内容异常检测失败:', e);
      return false;
    }
  }

  /**
   * 处理渐进式流式响应（用于大纲生成）
   */
  private async handleProgressiveStreamResponse(
    response: Response,
    onChunk?: (data: PPTProgressiveStreamData) => void,
    sessionId?: string,
    requestId?: string
  ): Promise<string> {
    const reader = response.body?.getReader();
    if (!reader) {
      throw new Error('无法读取响应流');
    }

    const decoder = new TextDecoder();
    let fullContent = '';
    let buffer = '';
    let lastCompletedPages = 0;

    try {
      while (true) {
        const { done, value } = await reader.read();

        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        // 处理SSE格式的数据
        const lines = buffer.split('\n');
        buffer = lines.pop() || ''; // 保留不完整的行

        for (const line of lines) {
          if (line.startsWith('data: ')) {
            const dataStr = line.slice(6); // 移除 'data: '

            if (dataStr.trim() === '') continue;

            try {
              const data: PPTStreamData = JSON.parse(dataStr);

              // 检查错误
              if (data.error) {
                throw new Error(data.message || '生成过程中发生错误');
              }

              // 检查重试通知
              if ((data as any).retry) {
                console.log(`🔄 收到重试通知: ${data.message}`);
                // 重置状态
                fullContent = '';
                lastCompletedPages = 0;

                // 通知前端重置状态
                if (onChunk) {
                  onChunk({
                    ...data,
                    resetState: true,
                    retry: true,
                    attempt: (data as any).attempt
                  } as PPTProgressiveStreamData);
                }
                continue;
              }

              // 累积内容
              if (data.content) {
                fullContent += data.content;

                // 智能检测内容异常
                if (this.detectContentAnomaly(fullContent)) {
                  console.warn('🚨 检测到内容异常，可能是流式中断导致的');
                  // 可以在这里添加额外的处理逻辑
                }

                // 尝试渐进式解析
                const parseResult = parseProgressiveOutline(fullContent);

                // 如果有新的完整章节，通知前端
                if (parseResult.partialOutline && parseResult.completedPages > lastCompletedPages) {
                  lastCompletedPages = parseResult.completedPages;

                  const progressiveData: PPTProgressiveStreamData = {
                    ...data,
                    partialOutline: parseResult.partialOutline,
                    completedPages: parseResult.completedPages,
                    isOutlineComplete: parseResult.isComplete
                  };

                  if (onChunk) {
                    onChunk(progressiveData);
                  }

                  console.log(`🎯 渐进式解析: 已完成 ${parseResult.completedPages} 个章节`);
                } else if (onChunk) {
                  // 即使没有新章节，也要传递原始数据
                  onChunk(data as PPTProgressiveStreamData);
                }
              }

              // 检查是否完成
              if (data.done) {
                // 记录完整的大纲JSON响应
                if (sessionId && requestId && fullContent) {
                  try {
                    const outlineJSON = JSON.parse(fullContent);
                    pptLogger.logOutlineResponse(outlineJSON, sessionId, requestId);
                  } catch (e) {
                    // 如果不是有效JSON，记录原始内容
                    pptLogger.logRequestContent(fullContent, sessionId, requestId);
                  }
                }
                return fullContent;
              }
            } catch (e) {
              console.warn('解析SSE数据失败:', dataStr, e);
            }
          }
        }
      }
    } finally {
      reader.releaseLock();
    }

    return fullContent;
  }
}

/**
 * PPTWorkflow 类 - 高级工作流包装器
 * 提供更简单的文件到PPT的完整工作流
 */
export class PPTWorkflow {
  private apiClient: PPTApiClient;
  private sessionDir: string | undefined = undefined;
  private model: string = 'gpt-4-turbo';
  private template: string = 'cmit'; // 默认模板

  constructor(template: string = 'cmit') {
    this.apiClient = new PPTApiClient();
    this.template = template;
  }

  /**
   * 从文件生成PPT的完整工作流
   */
  async generateFromFile(
    file: File,
    prompt: string = '',
    onProgress?: (stage: string, progress: number, content?: string) => void,
    signal?: AbortSignal
  ): Promise<string> {
    try {
      // 1. 上传文件
      onProgress?.('上传文件中...', 10);
      const uploadResult = await this.apiClient.uploadFile(file, prompt);
      this.sessionDir = uploadResult.session_dir;

      // 2. 生成大纲
      onProgress?.('生成大纲中...', 30);
      await this.apiClient.generateOutline(
        this.sessionDir,
        prompt,
        this.model,
        (data) => {
          if (data.content) {
            onProgress?.('生成大纲中...', 50, data.content);
          }
        },
        signal
      );

      // 3. 生成PPT
      onProgress?.('生成PPT中...', 70);
      const html = await this.apiClient.generatePPT(
        this.sessionDir,
        prompt,
        this.model,
        this.template,
        (data) => {
          if (data.content) {
            onProgress?.('生成PPT中...', 90, data.content);
          }
        },
        signal
      );

      onProgress?.('完成', 100);
      return html;
    } catch (error) {
      throw error;
    }
  }

  /**
   * 下载当前PPT
   */
  async downloadCurrentPPT(template: string): Promise<Blob> {
    if (!this.sessionDir) {
      throw new Error('没有活动的PPT会话');
    }
    return this.apiClient.downloadPPT(this.sessionDir, template);
  }

  /**
   * 清理会话
   */
  async cleanup(): Promise<void> {
    if (this.sessionDir) {
      await this.apiClient.cleanupSession(this.sessionDir);
      this.sessionDir = undefined;
    }
  }
}

/**
 * 创建PPT API客户端实例
 * v2.0.0 - 简化创建过程，baseUrl由PPTApiClient内部构建
 */
export function createPPTApiClient(): PPTApiClient {
  return new PPTApiClient();
}

/**
 * 创建PPT工作流实例
 */
export function createPPTWorkflow(template: string = 'cmit'): PPTWorkflow {
  return new PPTWorkflow(template);
}