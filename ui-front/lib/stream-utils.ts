/**
 * 流式响应处理工具
 */
import logger from './logger';

export interface StreamChunk {
  content?: string;
  done?: boolean;
  error?: string;
}

/**
 * 处理服务器发送事件流
 */
export async function* processEventStream(stream: ReadableStream): AsyncGenerator<StreamChunk> {
  const reader = stream.getReader();
  const decoder = new TextDecoder();
  
  try {
    while (true) {
      const { done, value } = await reader.read();
      
      if (done) {
        break;
      }
      
      const chunk = decoder.decode(value, { stream: true });
      const lines = chunk.split('\n');
      
      for (const line of lines) {
        if (line.startsWith('data: ')) {
          try {
            const data = JSON.parse(line.slice(6));
            yield data as StreamChunk;
          } catch (e) {
            // 忽略解析错误的行
            console.warn('Failed to parse SSE data:', line);
          }
        }
      }
    }
  } finally {
    reader.releaseLock();
  }
}

/**
 * 处理AI生成的流式响应
 */
export async function handleAIStream(
  stream: ReadableStream,
  onContent: (content: string) => void,
  onComplete: (fullContent: string) => void,
  onError: (error: string) => void,
  sessionId?: string,
  requestId?: string
): Promise<void> {
  let fullContent = '';

  try {
    for await (const chunk of processEventStream(stream)) {
      if (chunk.error) {
        onError(chunk.error);
        return;
      }

      if (chunk.content) {
        fullContent += chunk.content;
        onContent(chunk.content);
      }

      if (chunk.done) {
        // 记录完整的流式响应内容
        if (sessionId && requestId) {
          logger.logStreamContent(
            fullContent,
            sessionId,
            requestId,
            {
              content_type: 'ui_stream',
              chunks_count: fullContent.split('\n').length
            }
          );
        }

        onComplete(fullContent);
        return;
      }
    }
  } catch (error) {
    onError(error instanceof Error ? error.message : 'Stream processing error');
  }
}

/**
 * 清理AI响应内容
 * 移除可能的markdown代码块标记等
 */
export function cleanAIResponse(content: string): string {
  // 移除开头和结尾的markdown代码块标记
  let cleaned = content.trim();
  
  // 移除 ```html 开头
  if (cleaned.startsWith('```html')) {
    cleaned = cleaned.slice(7);
  } else if (cleaned.startsWith('```')) {
    cleaned = cleaned.slice(3);
  }
  
  // 移除 ``` 结尾
  if (cleaned.endsWith('```')) {
    cleaned = cleaned.slice(0, -3);
  }
  
  return cleaned.trim();
}
