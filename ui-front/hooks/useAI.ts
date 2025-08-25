/**
 * AI生成Hook
 */
import { useState, useCallback } from 'react';
import { toast } from 'sonner';
import apiClient, { AIGenerateRequest } from '@/lib/api-client';
import { handleAIStream, cleanAIResponse } from '@/lib/stream-utils';

interface UseAIReturn {
  isGenerating: boolean;
  generateCode: (request: AIGenerateRequest, callbacks: {
    onContent: (content: string) => void;
    onComplete: (fullContent: string) => void;
    onError?: (error: string) => void;
  }) => Promise<void>;
  cancelGeneration: () => void;
}

export function useAI(): UseAIReturn {
  const [isGenerating, setIsGenerating] = useState(false);
  const [abortController, setAbortController] = useState<AbortController | null>(null);

  const generateCode = useCallback(async (
    request: AIGenerateRequest,
    callbacks: {
      onContent: (content: string) => void;
      onComplete: (fullContent: string) => void;
      onError?: (error: string) => void;
    }
  ) => {
    if (isGenerating) {
      toast.warning('AI正在生成中，请稍候...');
      return;
    }

    // 创建新的AbortController
    const controller = new AbortController();
    setAbortController(controller);
    setIsGenerating(true);

    try {
      const stream = await apiClient.generateAI(request);
      
      await handleAIStream(
        stream,
        callbacks.onContent,
        (fullContent: string) => {
          const cleanedContent = cleanAIResponse(fullContent);
          callbacks.onComplete(cleanedContent);
          toast.success('代码生成完成');
        },
        (error: string) => {
          if (callbacks.onError) {
            callbacks.onError(error);
          } else {
            toast.error(`生成失败: ${error}`);
          }
        }
      );
    } catch (error: any) {
      if (error.name === 'AbortError') {
        toast.info('生成已取消');
      } else {
        const message = error.response?.data?.error?.message || error.message || '生成失败';
        toast.error(message);
        if (callbacks.onError) {
          callbacks.onError(message);
        }
      }
    } finally {
      setIsGenerating(false);
      setAbortController(null);
    }
  }, [isGenerating]);

  const cancelGeneration = useCallback(() => {
    if (abortController) {
      abortController.abort();
      setAbortController(null);
      setIsGenerating(false);
    }
  }, [abortController]);

  return {
    isGenerating,
    generateCode,
    cancelGeneration,
  };
}
