/**
 * 全局错误监控工具
 * 解决 webview 中 "Script error" 无法获取详细信息的问题
 */

import { getRuntimeConfig } from './runtimeConfig';

interface ErrorDetail {
  message: string;
  stack?: string;
  filename?: string;
  lineno?: number;
  colno?: number;
  timestamp: string;
  userAgent: string;
  url: string;
}

class ErrorMonitor {
  private errors: ErrorDetail[] = [];
  private maxErrors = 50; // 最多保存 50 条错误

  constructor() {
    this.init();
  }

  private init() {
    // 捕获全局错误
    window.addEventListener('error', (event) => {
      this.logError({
        message: event.message || 'Unknown error',
        stack: event.error?.stack,
        filename: event.filename,
        lineno: event.lineno,
        colno: event.colno,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      });
    });

    // 捕获 Promise 未处理的 rejection
    window.addEventListener('unhandledrejection', (event) => {
      this.logError({
        message: `Unhandled Promise Rejection: ${event.reason}`,
        stack: event.reason?.stack,
        timestamp: new Date().toISOString(),
        userAgent: navigator.userAgent,
        url: window.location.href,
      });
    });

    // 捕获资源加载错误
    window.addEventListener('error', (event) => {
      if (event.target && event.target !== window) {
        const target = event.target as HTMLElement;
        this.logError({
          message: `Resource failed to load: ${target.tagName} - ${(target as any).src || (target as any).href}`,
          timestamp: new Date().toISOString(),
          userAgent: navigator.userAgent,
          url: window.location.href,
        });
      }
    }, true); // 使用捕获阶段
  }

  private logError(error: ErrorDetail) {
    // 🔧 过滤无用的 "Script error."（跨域脚本错误，无详细信息）
    const isUselessScriptError =
      error.message === 'Script error.' &&
      !error.stack &&
      !error.filename &&
      error.lineno === 0 &&
      error.colno === 0;

    if (isUselessScriptError) {
      // 只在非生产环境输出警告
      const runtimeConfig = getRuntimeConfig();
      const env = runtimeConfig.VITE_ENV || 'test';
      if (env !== 'prod') {
        console.warn('⚠️ Script error detected (likely CORS issue):', error);
      }
      return; // 不保存此类错误
    }

    // 保存到内存
    this.errors.push(error);
    if (this.errors.length > this.maxErrors) {
      this.errors.shift(); // 移除最旧的错误
    }

    // 保存到 localStorage（仅在非生产环境）
    const runtimeConfig = getRuntimeConfig();
    const env = runtimeConfig.VITE_ENV || 'test';
    if (env !== 'prod') {
      try {
        localStorage.setItem('error_logs', JSON.stringify(this.errors));
      } catch (e) {
        console.warn('Failed to save error logs to localStorage');
      }
    }

    // 输出到控制台（详细信息）
    console.error('🔴 Error captured:', error);

    // TODO: 可以在这里添加错误上报逻辑
    // this.reportError(error);
  }

  // 获取所有错误日志
  public getErrors(): ErrorDetail[] {
    return [...this.errors];
  }

  // 清空错误日志
  public clearErrors() {
    this.errors = [];
    localStorage.removeItem('error_logs');
  }

  // 导出错误日志（用于调试）
  public exportErrors(): string {
    return JSON.stringify(this.errors, null, 2);
  }

  // 上报错误到后端（可选）
  private async reportError(error: ErrorDetail) {
    try {
      // 示例：上报到后端 API
      // await fetch('/api/error-report', {
      //   method: 'POST',
      //   headers: { 'Content-Type': 'application/json' },
      //   body: JSON.stringify(error),
      // });
    } catch (e) {
      console.warn('Failed to report error:', e);
    }
  }
}

// 创建全局实例
export const errorMonitor = new ErrorMonitor();

// 暴露到 window 对象，方便在控制台调试
if (typeof window !== 'undefined') {
  (window as any).errorMonitor = errorMonitor;
}
