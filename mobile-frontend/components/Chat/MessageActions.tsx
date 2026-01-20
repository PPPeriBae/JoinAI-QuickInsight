import React, { useState } from 'react';
import { Copy, ThumbsUp, ThumbsDown, Check, X, Mail, RefreshCw, Download } from '../UI/Icons';
import { Image as ImageIcon } from 'lucide-react';
import html2canvas from 'html2canvas';
import { getRuntimeConfig } from '../../src/utils/runtimeConfig';

interface MessageActionsProps {
  content: string;
  onRegenerate?: () => void;
  messageId?: string;
}

export const MessageActions: React.FC<MessageActionsProps> = ({ content, onRegenerate, messageId }) => {
  const [copied, setCopied] = useState(false);
  const [showShareModal, setShowShareModal] = useState(false);
  const [feedback, setFeedback] = useState<'up' | 'down' | null>(null);

  const handleCopy = async () => {
    let success = false;
    // Try navigator.clipboard first
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(content);
        success = true;
      } catch (err) {
        console.warn('Navigator clipboard failed, trying fallback:', err);
      }
    }

    // Fallback if needed
    if (!success) {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = content;
        // Ensure it's not visible but part of DOM
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) {
        console.error('Fallback copy failed:', err);
      }
    }

    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleDownload = () => {
    try {
      // Create HTML content with proper styling
      const htmlContent = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>聚智快览 - 导出内容</title>
  <style>
    body {
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif;
      line-height: 1.6;
      max-width: 800px;
      margin: 40px auto;
      padding: 20px;
      color: #333;
    }
    h1, h2, h3 { color: #2c3e50; }
    code { background: #f4f4f4; padding: 2px 6px; border-radius: 3px; }
    pre { background: #f4f4f4; padding: 15px; border-radius: 5px; overflow-x: auto; }
  </style>
</head>
<body>
${content}
</body>
</html>`;

      const fileName = `juzhi-export-${Date.now()}.html`;

      // Check if running in MOA Bridge environment
      if ((window as any).moaBridge && typeof (window as any).moaBridge.download === 'function') {
        // Use MOA Bridge download (base64 method)
        const base64Content = btoa(unescape(encodeURIComponent(htmlContent)));
        (window as any).moaBridge.download({
          fileName: fileName,
          base64: base64Content,
          enableUploadToKnowledgeBase: false
        });
        console.log('[Download] Using MOA Bridge download');
      } else {
        // Fallback to browser download
        const blob = new Blob([htmlContent], { type: 'text/html;charset=utf-8' });
        const url = URL.createObjectURL(blob);
        const link = document.createElement('a');
        link.href = url;
        link.download = fileName;
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
        console.log('[Download] Using browser download');
      }
    } catch (err) {
      console.error('Failed to download:', err);
      alert('下载失败，请重试');
    }
  };

  const handleSaveImage = async () => {
    if (!messageId) return;
    const element = document.getElementById(`message-content-${messageId}`);
    if (!element) return;

    try {
      const activeElement = document.activeElement as HTMLElement | null;
      if (activeElement && typeof activeElement.blur === 'function') {
        activeElement.blur();
      }
      const selection = window.getSelection();
      if (selection) selection.removeAllRanges();

      // Helper: Wait for images to load
      const waitForImages = (el: HTMLElement): Promise<void> => {
        const images = Array.from(el.querySelectorAll('img'));
        const promises = images.map((img) => {
          if (img.complete && img.naturalWidth > 0) return Promise.resolve();
          return new Promise<void>((resolve) => {
            img.onload = () => resolve();
            img.onerror = () => resolve();
            // Timeout to prevent hanging
            setTimeout(resolve, 3000);
          });
        });
        return Promise.all(promises).then(() => { });
      };

      const runtimeConfig = getRuntimeConfig();
      const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
      const normalizedPrefix = apiPrefix.replace(/\/$/, '');
      const proxyBase = `${normalizedPrefix}/general-agent/vibe-coding/backend/api/report/proxy-image?url=`;

      // Unwrap images from overflow-hidden containers to prevent clipping during capture
      // (Specifically targets MarkdownRenderer style wrappers)
      const containerInfo: Array<{
        container: HTMLElement;
        parent: Node;
        nextSibling: Node | null;
        img: HTMLImageElement;
      }> = [];

      const imageSrcRestore: Array<{ img: HTMLImageElement; src: string }> = [];

      element.querySelectorAll('div.overflow-hidden, .image-wrapper').forEach((container) => {
        const img = container.querySelector('img');
        if (img && container.parentNode) {
          containerInfo.push({
            container: container as HTMLElement,
            parent: container.parentNode,
            nextSibling: container.nextSibling,
            img: img as HTMLImageElement,
          });

          // Move img out and remove container temporarily
          container.parentNode.insertBefore(img, container);
          container.remove();
        }
      });

      // Proxy cross-origin images to avoid CORS/taint issues during capture
      element.querySelectorAll('img').forEach((img) => {
        const src = img.getAttribute('src') || '';
        if (!src || src.startsWith('data:')) return;
        if (src.includes('/api/report/proxy-image?url=')) return;
        try {
          const resolved = new URL(src, window.location.href);
          if (resolved.origin !== window.location.origin) {
            imageSrcRestore.push({ img, src });
            img.crossOrigin = 'anonymous';
            img.src = `${proxyBase}${encodeURIComponent(resolved.toString())}`;
          }
        } catch {
          // Ignore invalid URL
        }
      });

      try {
        // Wait for images to be ready
        await waitForImages(element);

        // Capture
        const canvas = await html2canvas(element, {
          scale: 2, // Retina support
          useCORS: true,
          allowTaint: false,
          backgroundColor: getComputedStyle(document.body).getPropertyValue('--bg-primary') || '#ffffff',
          logging: false,
        });

        const dataUrl = canvas.toDataURL("image/png");

        // Hybrid App Bridge Support
        if ((window as any).moaBridge) {
          const checkAlbumPermission = (): Promise<boolean> => {
            return new Promise((resolve) => {
              const cbName = `onGotAlbumAuthority_${Date.now()}`;
              (window as any)[cbName] = (state: any) => {
                delete (window as any)[cbName];
                resolve(String(state) === 'true' || state === true);
              };
              try {
                (window as any).moaBridge.getAlbumAuthorityState({ callback: cbName });
              } catch (e) {
                console.error("Bridge Permission Check Failed", e);
                resolve(false);
              }
            });
          };

          const hasPermission = await checkAlbumPermission();
          if (hasPermission) {
            const base64Content = dataUrl.split(',')[1];
            (window as any).moaBridge.download({
              fileName: `juzhi-capture-${Date.now()}.png`,
              base64: base64Content
            });
            alert('图片已保存到相册');
          } else {
            alert('请开启相册权限以保存图片');
          }
        } else {
          // Browser Download
          const link = document.createElement('a');
          link.download = `juzhi-capture-${Date.now()}.png`;
          link.href = dataUrl;
          document.body.appendChild(link);
          link.click();
          document.body.removeChild(link);
        }
      } finally {
        // Restore wrappers
        containerInfo.forEach((info) => {
          if (info.nextSibling) {
            info.parent.insertBefore(info.container, info.nextSibling);
          } else {
            info.parent.appendChild(info.container);
          }
          info.container.appendChild(info.img);
        });
        // Restore image sources
        imageSrcRestore.forEach(({ img, src }) => {
          img.src = src;
        });
      }
    } catch (err) {
      console.error("Failed to save image", err);
      alert("保存图片失败，请重试");
    }
  };

  const copyToClipboardModal = async () => {
    let success = false;
    if (navigator.clipboard && navigator.clipboard.writeText) {
      try {
        await navigator.clipboard.writeText(content);
        success = true;
      } catch (err) { }
    }
    if (!success) {
      try {
        const textArea = document.createElement("textarea");
        textArea.value = content;
        textArea.style.position = "fixed";
        textArea.style.left = "-9999px";
        document.body.appendChild(textArea);
        textArea.select();
        success = document.execCommand('copy');
        document.body.removeChild(textArea);
      } catch (err) { }
    }

    if (success) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleThumbsUp = () => {
    setFeedback(prev => prev === 'up' ? null : 'up');
  };

  const handleThumbsDown = () => {
    setFeedback(prev => prev === 'down' ? null : 'down');
  };

  return (
    <>
      <div className="flex items-center gap-1 sm:gap-2 mt-4 pt-3 border-t border-gray-100 dark:border-slate-800">
        {/* <button
          onClick={onRegenerate}
          className="p-2.5 text-gray-400 hover:text-[#4A90E5] dark:hover:text-[#4A90E5] hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded-full transition-colors active:scale-95"
          title="重新生成"
        >
          <RefreshCw size={18} />
        </button> */}
        <button
          onClick={handleCopy}
          className="p-2.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors relative active:scale-95"
          title="复制内容"
        >
          {copied ? <Check size={18} className="text-green-500" /> : <Copy size={18} />}
        </button>
        <button
          onClick={handleDownload}
          className="p-2.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95"
          title="下载 HTML"
        >
          <Download size={18} />
        </button>

        {messageId && (
          <button
            onClick={handleSaveImage}
            className="p-2.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95"
            title="保存为图片"
          >
            <ImageIcon size={18} />
          </button>
        )}

        <div className="flex-1"></div>
        <button
          onClick={handleThumbsUp}
          className={`p-2.5 rounded-full transition-colors active:scale-95 ${feedback === 'up' ? 'text-green-500 bg-green-50 dark:bg-green-900/30' : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'}`}
          title="Helpful"
        >
          <ThumbsUp size={18} />
        </button>
        <button
          onClick={handleThumbsDown}
          className={`p-2.5 rounded-full transition-colors active:scale-95 ${feedback === 'down' ? 'text-red-500 bg-red-50 dark:bg-red-900/30' : 'text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800'}`}
          title="Not helpful"
        >
          <ThumbsDown size={18} />
        </button>
      </div>

      {/* Share Modal */}
      {showShareModal && (
        <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center p-0 sm:p-4 bg-black/20 backdrop-blur-sm animate-fade-in">
          <div className="bg-white dark:bg-slate-900 rounded-t-2xl sm:rounded-2xl shadow-2xl border-t sm:border border-gray-100 dark:border-slate-800 w-full max-w-sm overflow-hidden pb-safe-bottom">
            <div className="p-4 border-b border-gray-100 dark:border-slate-800 flex justify-between items-center bg-gray-50/50 dark:bg-slate-900/50">
              <h3 className="font-serif font-bold text-gray-900 dark:text-gray-100">Share Response</h3>
              <button
                onClick={() => setShowShareModal(false)}
                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-200 dark:hover:bg-slate-800 transition-colors"
              >
                <X size={20} />
              </button>
            </div>

            <div className="p-6 space-y-3">
              <button
                onClick={copyToClipboardModal}
                className="w-full flex items-center gap-3 p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors border border-gray-200 dark:border-slate-700 text-left active:scale-[0.98]"
              >
                <div className="p-2.5 bg-brand-50 dark:bg-brand-900/20 text-brand-600 dark:text-brand-400 rounded-lg">
                  {copied ? <Check size={24} /> : <Copy size={24} />}
                </div>
                <div>
                  <div className="font-medium text-lg text-gray-900 dark:text-gray-100">{copied ? 'Copied!' : 'Copy Text'}</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">Copy the response to clipboard</div>
                </div>
              </button>

              <a
                href={`mailto:?subject=聚智快览%20AI%20回答&body=${encodeURIComponent(content)}`}
                className="w-full flex items-center gap-3 p-4 rounded-xl hover:bg-gray-50 dark:hover:bg-slate-800 transition-colors border border-gray-200 dark:border-slate-700 text-left active:scale-[0.98]"
              >
                <div className="p-2.5 bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 rounded-lg">
                  <Mail size={24} />
                </div>
                <div>
                  <div className="font-medium text-lg text-gray-900 dark:text-gray-100">Email</div>
                  <div className="text-sm text-gray-500 dark:text-gray-400">Send via email client</div>
                </div>
              </a>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
