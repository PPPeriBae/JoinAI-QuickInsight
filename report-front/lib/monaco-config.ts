/**
 * Monaco Editor 离线配置
 * 配置Monaco Editor使用本地文件而不是CDN
 */
import { loader } from '@monaco-editor/react';

let isConfigured = false;

export function configureMonaco() {
  // 避免重复配置
  if (isConfigured) {
    return;
  }

  const basePath = process.env.NEXT_PUBLIC_REPORT_BASE_PATH || '/agentV2/general-agent/report';
  
  console.log('[Monaco Config] 配置Monaco Editor使用本地路径:', basePath);
  
  // 配置loader使用本地路径
  loader.config({
    paths: {
      vs: `${basePath}/monaco-editor/vs`
    }
  });
  
  // 配置Worker路径
  // Monaco Editor 0.52.2使用统一的workerMain.js
  if (typeof window !== 'undefined') {
    (window as any).MonacoEnvironment = {
      getWorkerUrl: function (moduleId: string, label: string) {
        console.log('[Monaco Config] 加载Worker:', label, 'moduleId:', moduleId);
        // Monaco Editor 0.52.2版本使用统一的worker文件
        return `${basePath}/monaco-editor/vs/base/worker/workerMain.js`;
      }
    };
  }
  
  isConfigured = true;
  console.log('[Monaco Config] ✅ Monaco Editor配置完成（离线模式）');
}


