import React, { useMemo } from 'react';
import { Sparkles, Globe, LinkIcon, Check, Aperture } from '../UI/Icons';
import { MarkdownRenderer } from '../Markdown/CustomRenderers';
import { MessageActions } from './MessageActions';
import { SearchResult } from '../../types';
import { StepsIndicator, Step } from '../UI/StepsIndicator';

interface ModelMessageProps {
  id: string;
  content: string;
  isStreaming?: boolean;
  sourceCount?: number;
  searchResults?: SearchResult[];
  onRegenerate?: () => void;
  steps?: Step[];
  images?: Record<string, string>;
}

export const ModelMessage: React.FC<ModelMessageProps> = ({
  id,
  content,
  isStreaming,
  sourceCount = 0,
  searchResults,
  onRegenerate,
  steps,
  images
}) => {

  const displayContent = useMemo(() => {
    // A simple gray placeholder with text "Image Generating..."
    const LOADING_PLACEHOLDER = "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22300%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23f1f5f9%22%2F%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20font-family%3D%22sans-serif%22%20font-size%3D%2214%22%20fill%3D%22%2394a3b8%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3EGenerating%20Image...%3C%2Ftext%3E%3C%2Fsvg%3E";

    let processed = content;

    // Replace all IMAGE_PLACEHOLDER_(\d+) occurrences
    // If the image meta has the URL, use it (and add a timestamp to force refresh if needed, usually not with unique urls)
    // If not, use the loading placeholder.
    if (!content) return '';

    processed = processed.replace(/IMAGE_PLACEHOLDER_(\d+)/g, (match, id) => {
      if (images && images[id]) {
        return images[id];
      }
      return LOADING_PLACEHOLDER;
    });

    return processed;
  }, [content, images]);

  // If content looks like HTML (starts with <div, <p, etc, or mainly tags), treat as HTML.
  // Or if we specifically know it comes from the report API.
  // For now, let's assume if 'steps' are present, it is an HTML report mode.
  const isHtmlReport = !!steps && steps.length > 0;

  return (
    <div className="w-full max-w-3xl mx-auto mb-[20px] px-4 animate-fade-in">
      {/* Meta Header */}


      {/* Step Indicator */}
      {steps && steps.length > 0 && (
        <StepsIndicator steps={steps} defaultOpen={true} />
      )}

      {/* Content Card */}
      <div className="bg-[#F2F4F7] dark:bg-slate-950 text-black dark:text-gray-100 rounded-2xl px-[12px] py-3 transition-colors duration-300">
        <div className={`prose prose-slate dark:prose-invert max-w-none prose-p:text-[16px] prose-p:leading-[1.5] prose-headings:font-serif ${isHtmlReport ? 'report-html-content' : ''}`}>
          {isHtmlReport ? (
            <div dangerouslySetInnerHTML={{ __html: displayContent }} />
          ) : (
            <MarkdownRenderer content={displayContent} />
          )}
        </div>

        {/* Blinking Cursor during streaming */}
        {isStreaming && (
          <span className="inline-block w-2 h-4 ml-1 bg-[#4A90E5] animate-pulse rounded-full align-middle"></span>
        )}
      </div>

      {/* Footer Actions */}
      {!isStreaming && <MessageActions content={content} onRegenerate={onRegenerate} />}
    </div>
  );
};