"use client";

import { useState, useRef } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { TbUpload, TbSparkles, TbPhoto, TbLoader2 } from "react-icons/tb";
import { createPPTApiClient } from "@/lib/ppt-api";

interface ImageEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionDir: string;
  currentImageSrc: string;
  currentImageAlt: string;
  onImageUpdate: (newImagePath: string) => void;
}

export function ImageEditDialog({
  open,
  onOpenChange,
  sessionDir,
  currentImageSrc,
  currentImageAlt,
  onImageUpdate,
}: ImageEditDialogProps) {
  const [prompt, setPrompt] = useState("");
  const [isUploading, setIsUploading] = useState(false);
  const [isGenerating, setIsGenerating] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // 从路径中提取文件名
  const getFilename = (path: string) => {
    return path.split("/").pop() || path;
  };

  // 获取图片预览URL
  const getPreviewUrl = () => {
    if (!currentImageSrc) return null;
    if (currentImageSrc.startsWith("http")) return currentImageSrc;

    // 构建服务器图片URL
    const sessionId = sessionDir.split("/").pop();
    const apiBase =
      process.env.NEXT_PUBLIC_API_URL ||
      "/agentV2/general-agent/vibe-coding/backend";
    return `${apiBase}/api/files/${sessionId}/${currentImageSrc}`;
  };

  // 处理文件上传
  const handleFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    // 验证文件类型（仅支持PNG、JPG、JPEG）
    const allowedTypes = [
      "image/jpeg",
      "image/png",
    ];
    if (!allowedTypes.includes(file.type)) {
      toast.error("不支持的图片格式，请上传 JPG、JPEG、PNG 格式");
      return;
    }

    // 验证文件大小（最大10MB）
    if (file.size > 10 * 1024 * 1024) {
      toast.error("图片大小不能超过10MB");
      return;
    }

    setIsUploading(true);

    try {
      const apiClient = createPPTApiClient();
      const result = await apiClient.uploadImageReplace(
        sessionDir,
        getFilename(currentImageSrc),
        file
      );

      // 通知父组件更新图片
      onImageUpdate(result.image_path);

      toast.success("图片上传成功！");
      onOpenChange(false);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      toast.error(`上传失败: ${errorMessage}`);
    } finally {
      setIsUploading(false);
      // 重置文件输入
      if (fileInputRef.current) {
        fileInputRef.current.value = "";
      }
    }
  };

  // 处理AI生成
  const handleGenerate = async () => {
    if (!prompt.trim()) {
      toast.warning("请输入生成指令");
      return;
    }

    setIsGenerating(true);

    try {
      const apiClient = createPPTApiClient();
      const result = await apiClient.regenerateImage(sessionDir, prompt.trim());

      // 通知父组件更新图片
      onImageUpdate(result.image_path);

      toast.success("图片生成成功！");
      setPrompt("");
      onOpenChange(false);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      toast.error(`生成失败: ${errorMessage}`);
    } finally {
      setIsGenerating(false);
    }
  };

  const isLoading = isUploading || isGenerating;
  const previewUrl = getPreviewUrl();

  // 重置状态当对话框关闭时
  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setPrompt("");
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TbPhoto className="w-5 h-5" />
            编辑图片
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-6">
          {/* 当前图片预览 */}
          <div className="space-y-2">
            <label className="text-sm font-medium text-muted-foreground">
              当前图片
            </label>
            <div className="relative w-full h-32 bg-muted rounded-lg overflow-hidden border">
              {previewUrl ? (
                <img
                  src={previewUrl}
                  alt={currentImageAlt || "当前图片"}
                  className="w-full h-full object-contain"
                  onError={(e) => {
                    // 图片加载失败时显示占位符
                    (e.target as HTMLImageElement).style.display = "none";
                  }}
                />
              ) : (
                <div className="flex items-center justify-center h-full text-muted-foreground text-sm">
                  暂无图片
                </div>
              )}
            </div>
          </div>

          {/* 本地上传 */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <TbUpload className="w-4 h-4" />
              本地上传替换
            </label>
            <input
              ref={fileInputRef}
              type="file"
              accept="image/jpeg,image/png"
              className="hidden"
              onChange={handleFileSelect}
              disabled={isLoading}
            />
            <Button
              variant="outline"
              className="w-full h-20 border-dashed"
              onClick={() => fileInputRef.current?.click()}
              disabled={isLoading}
            >
              {isUploading ? (
                <div className="flex items-center gap-2">
                  <TbLoader2 className="w-4 h-4 animate-spin" />
                  上传中...
                </div>
              ) : (
                <div className="flex flex-col items-center gap-1">
                  <TbUpload className="w-6 h-6" />
                  <span className="text-xs text-muted-foreground">
                    点击上传图片（支持 JPG、JPEG、PNG，最大10MB）
                  </span>
                </div>
              )}
            </Button>
          </div>

          {/* AI生成 */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <TbSparkles className="w-4 h-4" />
              AI生成
            </label>
            <Textarea
              placeholder="输入图片描述，如：一张蓝色科技风格的数据中心图片"
              value={prompt}
              onChange={(e) => setPrompt(e.target.value)}
              disabled={isLoading}
              className="min-h-[80px] resize-none placeholder:text-gray-400"
            />
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isLoading}
          >
            取消
          </Button>
          <Button
            variant="outline"
            onClick={handleGenerate}
            disabled={isLoading || !prompt.trim()}
          >
            {isGenerating ? (
              <TbLoader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <TbSparkles className="w-4 h-4 mr-2" />
            )}
            {isGenerating ? "生成中..." : "AI生成"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
