/**
 * PPT前端Log工具库 v2.0
 * 支持异步、批量写入，结构化日志架构
 * 专门处理PPT相关的JSON大纲和HTML流式响应
 * - 按服务分类：ppt-frontend/
 * - 按类型分类：status/, content/
 * - 按日期组织：文件名包含日期
 * - 请求/响应分离：requests/responses文件
 * - PPT专用分类：outline-responses, ppt-responses
 */

interface LogEntry {
  timestamp: string;
  session_id: string;
  request_id: string;
  type: 'request' | 'response';
  method?: string;
  url?: string;
  status_code?: number;
  duration_ms?: number;
  content_length?: number;
  content?: any;
  metadata?: any;
  // v2.0 新增字段
  service?: string;
  content_type?: 'status' | 'content';
  entry_type?: 'request' | 'response';
  ppt_response_type?: 'outline' | 'ppt' | 'general';  // PPT专用分类
}

class PPTFrontendLogger {
  private logQueue: LogEntry[] = [];
  private isWriting = false;
  private logLevel: number;
  private enableContentLog: boolean;
  private bufferSize = 50;
  private flushInterval = 5000; // 5秒

  constructor() {
    // 支持LOG_MODE配置
    const logMode = process.env.NEXT_PUBLIC_LOG_MODE || 'status';
    if (logMode === 'full') {
      this.logLevel = 2;
      this.enableContentLog = true;
    } else {
      this.logLevel = 1;
      this.enableContentLog = false;
    }

    // 检查是否启用log功能
    const logEnabled = process.env.NEXT_PUBLIC_LOG_ENABLED === 'true';

    // 定期刷新缓冲区
    if (typeof window !== 'undefined' && logEnabled) {
      setInterval(() => this.flushQueue(), this.flushInterval);
    }
  }

  /**
   * 记录请求状态
   */
  logRequestStatus(url: string, method: string, sessionId: string, requestId: string): void {
    if (this.logLevel < 1) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      session_id: sessionId,
      request_id: requestId,
      type: 'request',
      method,
      url,
      // v2.0 新增字段
      service: 'ppt',
      content_type: 'status',
      entry_type: 'request'
    };

    this.addToQueue(entry, 'status');
  }

  /**
   * 记录响应状态
   */
  logResponseStatus(
    url: string,
    statusCode: number,
    duration: number,
    contentLength: number,
    sessionId: string,
    requestId: string
  ): void {
    if (this.logLevel < 1) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      session_id: sessionId,
      request_id: requestId,
      type: 'response',
      url,
      status_code: statusCode,
      duration_ms: duration,
      content_length: contentLength,
      // v2.0 新增字段
      service: 'ppt',
      content_type: 'status',
      entry_type: 'response'
    };

    this.addToQueue(entry, 'status');
  }

  /**
   * 记录大纲JSON响应
   */
  logOutlineResponse(outline: any, sessionId: string, requestId: string): void {
    if (this.logLevel < 2 || !this.enableContentLog) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      session_id: sessionId,
      request_id: requestId,
      type: 'response',
      content: outline,
      metadata: {
        content_type: 'outline_json',
        pages_count: outline.pages?.length || 0,
        content_length: JSON.stringify(outline).length
      }
    };

    this.addToQueue(entry, 'content');
  }

  /**
   * 记录PPT HTML流式响应（完整HTML）
   */
  logPPTHTMLResponse(html: string, sessionId: string, requestId: string): void {
    if (this.logLevel < 2 || !this.enableContentLog) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      session_id: sessionId,
      request_id: requestId,
      type: 'response',
      content: html,
      metadata: {
        content_type: 'ppt_html',
        content_length: html.length,
        slides_count: (html.match(/<section/g) || []).length // 估算幻灯片数量
      }
    };

    this.addToQueue(entry, 'content');
  }

  /**
   * 记录请求内容
   */
  logRequestContent(content: any, sessionId: string, requestId: string, url?: string, method?: string): void {
    if (this.logLevel < 2 || !this.enableContentLog) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      session_id: sessionId,
      request_id: requestId,
      type: 'request',
      content,
      url,
      method,
      // v2.0 新增字段
      service: 'ppt',
      content_type: 'content',
      entry_type: 'request'
    };

    this.addToQueue(entry, 'content');
  }



  /**
   * 记录PPT HTML响应内容
   */
  logPPTResponse(content: any, sessionId: string, requestId: string, url?: string, statusCode?: number): void {
    if (this.logLevel < 2 || !this.enableContentLog) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      session_id: sessionId,
      request_id: requestId,
      type: 'response',
      content,
      url,
      status_code: statusCode,
      // v2.0 新增字段
      service: 'ppt',
      content_type: 'content',
      entry_type: 'response',
      ppt_response_type: 'ppt'
    };

    this.addToQueue(entry, 'content');
  }

  /**
   * 记录一般响应内容
   */
  logResponseContent(content: any, sessionId: string, requestId: string, url?: string, statusCode?: number): void {
    if (this.logLevel < 2 || !this.enableContentLog) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      session_id: sessionId,
      request_id: requestId,
      type: 'response',
      content,
      url,
      status_code: statusCode,
      // v2.0 新增字段
      service: 'ppt',
      content_type: 'content',
      entry_type: 'response',
      ppt_response_type: 'general'
    };

    this.addToQueue(entry, 'content');
  }

  /**
   * 添加到队列
   */
  private addToQueue(entry: LogEntry, logType: 'status' | 'content'): void {
    entry.metadata = { ...entry.metadata, log_type: logType };
    this.logQueue.push(entry);

    if (this.logQueue.length >= this.bufferSize) {
      this.flushQueue();
    }
  }

  /**
   * 刷新队列到文件
   */
  private async flushQueue(): Promise<void> {
    if (this.isWriting || this.logQueue.length === 0) return;
    if (typeof window === 'undefined') return; // 服务端渲染时跳过

    this.isWriting = true;
    const entries = this.logQueue.splice(0, this.bufferSize);

    try {
      // 按类型分组
      const statusEntries = entries.filter(e => e.metadata?.log_type === 'status');
      const contentEntries = entries.filter(e => e.metadata?.log_type === 'content');

      // 异步写入，不阻塞主线程
      if (statusEntries.length > 0) {
        setTimeout(() => this.writeToConsole('STATUS', statusEntries), 0);
      }
      if (contentEntries.length > 0) {
        setTimeout(() => this.writeToConsole('CONTENT', contentEntries), 0);
      }
    } catch (error) {
      console.error('[PPT-LOGGER] Failed to flush queue:', error);
    } finally {
      this.isWriting = false;
    }
  }

  /**
   * 写入log（控制台 + 发送到后端）
   */
  private writeToConsole(type: string, entries: LogEntry[]): void {
    entries.forEach(entry => {
      const logLine = `[PPT-FRONTEND-${type}] ${JSON.stringify(entry)}`;
      console.log(logLine);

      // 发送到后端进行文件写入
      this.sendLogToBackend(type, entry);
    });
  }

  /**
   * 发送log到后端进行文件写入 v2.0
   */
  private async sendLogToBackend(type: string, entry: LogEntry): Promise<void> {
    try {
      const apiUrl = process.env.NEXT_PUBLIC_API_URL || '';
      if (!apiUrl) return;

      await fetch(`${apiUrl}/api/logs/frontend`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          log_type: `ppt-frontend-${type.toLowerCase()}`,
          service: entry.service || 'ppt',
          content_type: entry.content_type || type.toLowerCase(),
          entry_type: entry.entry_type || entry.type,
          entry: entry
        })
      });
    } catch (error) {
      // 静默失败，不影响主要功能
      console.debug('[PPT-LOGGER] Failed to send log to backend:', error);
    }
  }

  /**
   * 手动刷新缓冲区
   */
  flush(): void {
    this.flushQueue();
  }
}

// 单例实例
const pptLogger = new PPTFrontendLogger();

export default pptLogger;
export type { LogEntry };
