"use client";

import React, { useState, useCallback, useRef } from 'react';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Upload, FileText, Download, Trash2, Play, Square } from 'lucide-react';
import { toast } from 'sonner';
import { PPTWorkflow, createPPTWorkflow } from '@/lib/ppt-api';

interface PPTFileUploadProps {
  onPPTGenerated?: (html: string) => void;
  onError?: (error: string) => void;
  selectedTemplate?: string; // 从父组件传入的模板
}

export function PPTFileUpload({ 
  onPPTGenerated, 
  onError,
  selectedTemplate = 'cmit' // 默认使用 cmit 模板
}: PPTFileUploadProps) {
  const [file, setFile] = useState<File | null>(null);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [progress, setProgress] = useState(0);
  const [currentStage, setCurrentStage] = useState('');
  const [generatedHtml, setGeneratedHtml] = useState('');
  const [progressContent, setProgressContent] = useState('');
  
  const fileInputRef = useRef<HTMLInputElement>(null);
  const workflowRef = useRef<PPTWorkflow | null>(null);
  const abortControllerRef = useRef<AbortController | null>(null);

  // 支持的文件类型
  const acceptedFileTypes = '.pdf,.docx,.txt';
  const maxFileSize = 10 * 1024 * 1024; // 10MB

  const handleFileSelect = useCallback((event: React.ChangeEvent<HTMLInputElement>) => {
    const selectedFile = event.target.files?.[0];
    if (!selectedFile) return;

    // 验证文件类型
    const fileExtension = selectedFile.name.toLowerCase().split('.').pop();
    if (!['pdf', 'docx', 'txt'].includes(fileExtension || '')) {
      toast.error('不支持的文件类型，请选择 PDF、DOCX 或 TXT 文件');
      return;
    }

    // 验证文件大小
    if (selectedFile.size > maxFileSize) {
      toast.error('文件大小不能超过 10MB');
      return;
    }

    setFile(selectedFile);
    setGeneratedHtml('');
    toast.success(`已选择文件：${selectedFile.name}`);
  }, []);

  const handleDrop = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const droppedFile = event.dataTransfer.files[0];
    if (droppedFile) {
      // 模拟文件输入事件
      const syntheticEvent = {
        target: { files: [droppedFile] }
      } as any;
      handleFileSelect(syntheticEvent);
    }
  }, [handleFileSelect]);

  const handleDragOver = useCallback((event: React.DragEvent<HTMLDivElement>) => {
    event.preventDefault();
  }, []);

  const startGeneration = async () => {
    if (!file) {
      toast.error('请先选择文件');
      return;
    }

    setIsGenerating(true);
    setProgress(0);
    setCurrentStage('准备中...');
    setProgressContent('');

    try {
      // 创建工作流实例（传入选中的模板）
      workflowRef.current = createPPTWorkflow(selectedTemplate);
      
      // 创建中断控制器
      abortControllerRef.current = new AbortController();

      // 开始生成流程
      const html = await workflowRef.current.generateFromFile(
        file,
        prompt,
        (stage, progressValue, content) => {
          setCurrentStage(stage);
          setProgress(progressValue);
          if (content) {
            setProgressContent(content);
          }
        },
        abortControllerRef.current.signal
      );

      setGeneratedHtml(html);
      onPPTGenerated?.(html);
      toast.success('PPT生成完成！');

    } catch (error: any) {
      console.error('PPT生成失败:', error);
      const errorMessage = error.message || 'PPT生成失败，请重试';
      toast.error(errorMessage);
      onError?.(errorMessage);
    } finally {
      setIsGenerating(false);
      setProgress(0);
      setCurrentStage('');
      setProgressContent('');
      abortControllerRef.current = null;
    }
  };

  const stopGeneration = () => {
    if (abortControllerRef.current) {
      abortControllerRef.current.abort();
      abortControllerRef.current = null;
    }
    setIsGenerating(false);
    setProgress(0);
    setCurrentStage('');
    setProgressContent('');
    toast.info('已停止生成');
  };

  const downloadPPT = async () => {
    if (!workflowRef.current) {
      toast.error('没有可下载的PPT');
      return;
    }

    try {
      const blob = await workflowRef.current.downloadCurrentPPT(selectedTemplate);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${file?.name?.split('.')[0] || 'presentation'}.pptx`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success('PPT下载完成');
    } catch (error: any) {
      console.error('下载失败:', error);
      toast.error('下载失败：' + error.message);
    }
  };

  const clearFile = () => {
    setFile(null);
    setGeneratedHtml('');
    setProgress(0);
    setCurrentStage('');
    setProgressContent('');
    
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }

    // 清理Session
    if (workflowRef.current) {
      workflowRef.current.cleanup().catch(console.warn);
      workflowRef.current = null;
    }
  };

  const formatFileSize = (bytes: number): string => {
    if (bytes === 0) return '0 Bytes';
    const k = 1024;
    const sizes = ['Bytes', 'KB', 'MB', 'GB'];
    const i = Math.floor(Math.log(bytes) / Math.log(k));
    return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
  };

  return (
    <div className="space-y-4">
      {/* 文件上传区域 */}
      <Card className="p-6">
        <h3 className="text-lg font-semibold mb-4">PPT文件生成</h3>
        
        <div
          className={`border-2 border-dashed rounded-lg p-8 text-center transition-colors ${
            file ? 'border-green-300 bg-green-50' : 'border-gray-300 hover:border-gray-400'
          }`}
          onDrop={handleDrop}
          onDragOver={handleDragOver}
        >
          <input
            ref={fileInputRef}
            type="file"
            accept={acceptedFileTypes}
            onChange={handleFileSelect}
            className="hidden"
          />
          
          {file ? (
            <div className="space-y-3">
              <FileText className="w-12 h-12 mx-auto text-green-600" />
              <div>
                <p className="font-medium text-green-800">{file.name}</p>
                <p className="text-sm text-green-600">{formatFileSize(file.size)}</p>
              </div>
              <Button
                variant="outline"
                size="sm"
                onClick={clearFile}
                className="text-red-600 hover:text-red-700"
              >
                <Trash2 className="w-4 h-4 mr-1" />
                移除文件
              </Button>
            </div>
          ) : (
            <div className="space-y-3">
              <Upload className="w-12 h-12 mx-auto text-gray-400" />
              <div>
                <p className="text-lg font-medium text-gray-600">上传文件生成PPT</p>
                <p className="text-sm text-gray-500">
                  支持 PDF、DOCX、TXT 格式，最大 10MB
                </p>
              </div>
              <Button onClick={() => fileInputRef.current?.click()}>
                选择文件
              </Button>
            </div>
          )}
        </div>

        {/* 提示词输入 */}
        <div className="mt-4 space-y-2">
          <label className="text-sm font-medium text-gray-700">
            额外提示要求（可选）
          </label>
          <Textarea
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="例如：请重点突出数据分析部分，使用商务风格..."
            rows={3}
            className="text-sm"
          />
        </div>

        {/* 操作按钮 */}
        <div className="mt-6 flex gap-3">
          <Button
            onClick={startGeneration}
            disabled={!file || isGenerating}
            className="flex-1"
          >
            {isGenerating ? (
              <>
                <div className="w-4 h-4 mr-2 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                生成中...
              </>
            ) : (
              <>
                <Play className="w-4 h-4 mr-2" />
                开始生成PPT
              </>
            )}
          </Button>
          
          {generatedHtml && (
            <Button
              onClick={downloadPPT}
              variant="outline"
              className="flex-shrink-0"
            >
              <Download className="w-4 h-4 mr-2" />
              下载PPTX
            </Button>
          )}
        </div>
      </Card>

      {/* 生成进度 */}
      {isGenerating && (
        <Card className="p-4">
          <div className="space-y-3">
            <div className="flex justify-between items-center">
              <span className="text-sm font-medium">{currentStage}</span>
              <span className="text-sm text-gray-500">{progress}%</span>
            </div>
            
            <div className="w-full bg-gray-200 rounded-full h-2">
              <div
                className="bg-blue-600 h-2 rounded-full transition-all duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>

            {progressContent && (
              <div className="bg-gray-50 rounded p-3 text-xs max-h-32 overflow-y-auto">
                <pre className="whitespace-pre-wrap font-mono text-gray-600">
                  {progressContent}
                </pre>
              </div>
            )}
          </div>
        </Card>
      )}

      {/* 生成结果预览 */}
      {generatedHtml && !isGenerating && (
        <Card className="p-4">
          <div className="flex justify-between items-center mb-3">
            <h4 className="font-medium">生成完成</h4>
            <Button
              onClick={downloadPPT}
              size="sm"
              variant="outline"
            >
              <Download className="w-4 h-4 mr-1" />
              下载PPTX
            </Button>
          </div>
          <p className="text-sm text-gray-600">
            PPT已成功生成，内容已更新到预览面板。您可以继续编辑或直接下载PPTX文件。
          </p>
        </Card>
      )}
    </div>
  );
}
