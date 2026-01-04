import React, { useState } from 'react';
import { Copy, Check, FileText, FileSpreadsheet, File as FileIcon } from '../UI/Icons';

interface UserMessageProps {
  content: string;
  attachment?: {
    mimeType: string;
    data: string;
    fileName?: string;
    fileSize?: string;
  };
  isLatest?: boolean;
}

export const UserMessage: React.FC<UserMessageProps> = ({ content, attachment, isLatest }) => {
  const [copied, setCopied] = useState(false);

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

  const getFileIcon = (mimeType: string, fileName?: string) => {
    const ext = fileName?.split('.').pop()?.toLowerCase() || '';
    if (mimeType.includes('pdf') || ext === 'pdf') {
      return <div className="w-10 h-10 rounded-lg bg-red-100 dark:bg-red-900/30 text-red-500 flex items-center justify-center font-bold text-xs"><FileText size={20} /></div>;
    }
    if (mimeType.includes('sheet') || mimeType.includes('excel') || ['xls', 'xlsx', 'csv'].includes(ext)) {
      return <div className="w-10 h-10 rounded-lg bg-green-100 dark:bg-green-900/30 text-green-500 flex items-center justify-center font-bold text-xs"><FileSpreadsheet size={20} /></div>;
    }
    if (mimeType.includes('word') || ['doc', 'docx'].includes(ext)) {
      return <div className="w-10 h-10 rounded-lg bg-blue-100 dark:bg-blue-900/30 text-blue-500 flex items-center justify-center font-bold text-xs"><FileText size={20} /></div>;
    }
    return <div className="w-10 h-10 rounded-lg bg-gray-100 dark:bg-gray-800 text-gray-500 flex items-center justify-center font-bold text-xs"><FileIcon size={20} /></div>;
  };

  const isImage = attachment?.mimeType.startsWith('image/');

  return (
    <div className="w-full max-w-3xl mx-auto mb-[20px] px-4 flex justify-end group">
      <div className="flex flex-col items-end gap-2 max-w-[90%] sm:max-w-[85%]">

        {/* Attachment Display */}
        {attachment && (
          <div className="mb-1">
            {isImage ? (
              <div className="rounded-xl overflow-hidden border border-gray-100 dark:border-slate-800 shadow-sm max-w-[240px]">
                <img
                  src={`data:${attachment.mimeType};base64,${attachment.data}`}
                  alt="User attachment"
                  className="w-full h-auto object-cover"
                />
              </div>
            ) : (
              <div className="bg-white dark:bg-slate-900 p-3 rounded-xl shadow-sm border border-gray-100 dark:border-slate-800 flex items-center gap-3 min-w-[200px] max-w-[260px]">
                <div className="flex-1 min-w-0 text-left">
                  <div className="text-[14px] font-medium text-gray-900 dark:text-gray-100 truncate leading-tight mb-1">
                    {attachment.fileName || 'Unknown File'}
                  </div>
                  <div className="text-[10px] text-gray-400">
                    {attachment.fileSize || 'Unknown Size'}
                  </div>
                </div>
                {getFileIcon(attachment.mimeType, attachment.fileName)}
              </div>
            )}
          </div>
        )}

        <div className="flex items-end gap-2 w-full justify-end">
          {/* Copy Button - Visible on hover (desktop) or tap/always (mobile) */}
          <button
            onClick={handleCopy}
            className={`
              p-2 rounded-full transition-all duration-200 flex-shrink-0 hidden sm:block
              ${copied ? 'text-green-500 bg-green-50 dark:bg-green-900/30' : 'text-gray-300 dark:text-gray-600 hover:text-gray-600 dark:hover:text-gray-300 hover:bg-gray-100 dark:hover:bg-slate-800 opacity-0 group-hover:opacity-100'}
            `}
            title="Copy"
            aria-label="Copy user message"
          >
            {copied ? <Check size={14} /> : <Copy size={14} />}
          </button>

          {/* Message Bubble - Only show if content is not empty */}
          {content && (
            <div className={`bg-BGBULE-0 text-gray-user-msg text-content px-[12px] py-2.5 rounded-l-lg rounded-br-lg leading-[1.5] shadow-sm transition-colors break-words ${isLatest ? 'underline underline-offset-4 decoration-white/70' : ''}`}>
              {content}
            </div>
          )}
        </div>
      </div>
    </div>
  );
};