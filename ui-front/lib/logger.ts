/**
 * UI前端Log工具库 v2.0
 * 支持异步、批量写入，结构化日志架构
 * - 按服务分类：ui-frontend/
 * - 按类型分类：status/, content/
 * - 按日期组织：文件名包含日期
 * - 请求/响应分离：requests/responses文件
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
}

class FrontendLogger {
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
      service: 'ui',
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
      service: 'ui',
      content_type: 'status',
      entry_type: 'response'
    };

    this.addToQueue(entry, 'status');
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
      service: 'ui',
      content_type: 'content',
      entry_type: 'request'
    };

    this.addToQueue(entry, 'content');
  }

  /**
   * 记录响应内容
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
      service: 'ui',
      content_type: 'content',
      entry_type: 'response'
    };

    this.addToQueue(entry, 'content');
  }

  /**
   * 记录流式响应内容（完整解析后的字符串）
   */
  logStreamContent(content: string, sessionId: string, requestId: string, metadata?: any): void {
    if (this.logLevel < 2 || !this.enableContentLog) return;

    const entry: LogEntry = {
      timestamp: new Date().toISOString(),
      session_id: sessionId,
      request_id: requestId,
      type: 'response',
      content,
      metadata: {
        content_type: 'stream',
        content_length: content.length,
        ...metadata
      }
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
      console.error('[LOGGER] Failed to flush queue:', error);
    } finally {
      this.isWriting = false;
    }
  }

  /**
   * 写入log（控制台 + 发送到后端）
   */
  private writeToConsole(type: string, entries: LogEntry[]): void {
    entries.forEach(entry => {
      const logLine = `[UI-FRONTEND-${type}] ${JSON.stringify(entry)}`;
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
          log_type: `ui-frontend-${type.toLowerCase()}`,
          service: entry.service || 'ui',
          content_type: entry.content_type || type.toLowerCase(),
          entry_type: entry.entry_type || entry.type,
          entry: entry
        })
      });
    } catch (error) {
      // 静默失败，不影响主要功能
      console.debug('[UI-LOGGER] Failed to send log to backend:', error);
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
const logger = new FrontendLogger();

export default logger;
export type { LogEntry };
