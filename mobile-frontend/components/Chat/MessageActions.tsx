import React, { useState } from 'react';
import { ThumbsUp, ThumbsDown, Check, X, Mail, RefreshCw } from '../UI/Icons';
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
            //alert('图片已保存到相册');
          } else {
            //alert('请开启相册权限以保存图片');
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
          {copied ? <Check size={18} className="text-green-500" /> : (
            <svg width="18px" height="18px" viewBox="0 0 38 38" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink">
              <title>批处理</title>
              <g id="------图标" stroke="none" strokeWidth="1" fill="none" fillRule="evenodd">
                <g id="图标" fillRule="nonzero" transform="translate(-864, -2649)">
                  <g id="批处理" fillRule="evenodd" transform="translate(864, 2649)">
                    <g id="icon/batch_processing-">
                      <path d="M28,8 C29.1045695,8 30,8.8954305 30,10 L30,34 C30,35.1045695 29.1045695,36 28,36 L4,36 C2.8954305,36 2,35.1045695 2,34 L2,10 C2,8.8954305 2.8954305,8 4,8 L28,8 Z M26.44,11.56 L5.56,11.56 L5.56,32.44 L26.44,32.44 L26.44,11.56 Z M21.452599,15.4562335 L24,18 L14.1017575,28.3052822 L8.45441559,22.5455844 L11,20 L14.0999396,23.2122956 L21.452599,15.4562335 Z M34,2 C35.1045695,2 36,2.8954305 36,4 L36,27 L32.42,27 L32.42,5.58 L11,5.58 L11,2 L34,2 Z" id="批处理" fill="currentColor" fillRule="nonzero"></path>
                      <rect id="矩形备份-19" x="0" y="0" width="38" height="38"></rect>
                    </g>
                  </g>
                </g>
              </g>
            </svg>
          )}
        </button>
        <button
          onClick={handleDownload}
          className="p-2.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95"
          title="下载 HTML"
        >
          <svg width="18px" height="18px" viewBox="0 0 38 38" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink">
            <title>icon/download</title>
            <g id="------图标" stroke="none" strokeWidth="1" fill="none" fillRule="evenodd">
              <g id="图标" fillRule="nonzero" transform="translate(-739, -2146)">
                <g id="icon/download" transform="translate(739, 2146)">
                  <rect id="矩形备份-18" x="0" y="0" width="38" height="38"></rect>
                  <path d="M6.55555556,19 L6.55555556,31.4444444 L31.4444444,31.4444444 L31.4444444,19 L35,19 L35,33.2222222 C35,34.2040618 34.2040618,35 33.2222222,35 L4.77777778,35 C3.79593822,35 3,34.2040618 3,33.2222222 L3,19 L6.55555556,19 Z M20.7777778,3 L20.7777778,15.4444444 L25.186389,15.4444444 C25.4318488,15.4444444 25.6308334,15.643429 25.6308334,15.8888889 C25.6308334,15.9898096 25.5964864,16.0877253 25.5334418,16.1665311 L19.3470528,23.8995173 C19.1937152,24.0911893 18.9140297,24.1222655 18.7223578,23.9689279 C18.696729,23.9484249 18.6734502,23.9251461 18.6529472,23.8995173 L12.4665582,16.1665311 C12.3132207,15.9748592 12.3442968,15.6951737 12.5359688,15.5418361 C12.6147746,15.4787914 12.7126904,15.4444444 12.813611,15.4444444 L17.2222222,15.4444444 L17.2222222,3 L20.7777778,3 Z" id="download-下载" fill="currentColor" fillRule="evenodd"></path>
                </g>
              </g>
            </g>
          </svg>
        </button>

        {messageId && (
          <button
            onClick={handleSaveImage}
            className="p-2.5 text-gray-400 hover:text-gray-700 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95"
            title="保存为图片"
          >
            <svg width="18px" height="18px" viewBox="0 0 38 38" version="1.1" xmlns="http://www.w3.org/2000/svg" xmlnsXlink="http://www.w3.org/1999/xlink">
              <title>icon/picture</title>
              <g id="------图标" stroke="none" strokeWidth="1" fill="none" fillRule="evenodd">
                <g id="图标" fillRule="nonzero" transform="translate(-1242, -1767)">
                  <g id="icon/picture" transform="translate(1242, 1767)">
                    <path d="M33.413115,5 C34.2895274,5 35,5.71685791 35,6.60047404 L35,32.399526 C35,33.2834434 34.2715111,34 33.413115,34 L4.58688498,34 C3.7104726,34 3,33.2831421 3,32.399526 L3,6.60047404 C3,5.71655664 3.72848892,5 4.58688498,5 L33.413115,5 Z M25.4025953,18.7775836 L17.8221045,29.2293356 L11.0337314,22.3938211 L6.2,27.2591111 L6.2,30.7777778 L31.8,30.7777778 L31.8,27.5813333 L25.4025953,18.7775836 Z M31.8,8.22222222 L6.2,8.22222222 L6.2,22.9300556 L11.0337314,18.0647562 L17.4611268,24.5367864 L25.400264,13.5905436 L31.8,22.3983889 L31.8,8.22222222 Z M11.4,11.4444444 C12.5045695,11.4444444 13.4,12.3460932 13.4,13.4583333 C13.4,14.5705735 12.5045695,15.4722222 11.4,15.4722222 C10.2954305,15.4722222 9.4,14.5705735 9.4,13.4583333 C9.4,12.3460932 10.2954305,11.4444444 11.4,11.4444444 Z" id="photo-图片" fill="currentColor" fillRule="evenodd"></path>
                    <rect id="矩形备份-18" x="0" y="0" width="38" height="38"></rect>
                  </g>
                </g>
              </g>
            </svg>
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
