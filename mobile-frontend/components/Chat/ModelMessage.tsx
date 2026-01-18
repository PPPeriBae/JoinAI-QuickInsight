import React, { useMemo, useEffect, useState, useRef } from 'react';
import { SourceDrawer } from './SourceDrawer';
import { Sparkles, Globe, LinkIcon, Check, Aperture } from '../UI/Icons';
import { getIcon } from './HeroIcon';
import { MarkdownRenderer } from '../Markdown/CustomRenderers';
import { MessageActions } from './MessageActions';
import { SearchResult, StepSource, ImageMeta } from '../../types';
import { StepsIndicator, Step } from '../UI/StepsIndicator';
import './report.css';

interface ModelMessageProps {
  id: string;
  content: string;
  isStreaming?: boolean;
  sourceCount?: number;
  searchResults?: SearchResult[];
  onRegenerate?: () => void;
  steps?: Step[];
  images?: Record<string, ImageMeta>;
  mode?: string;
}

export const ModelMessage: React.FC<ModelMessageProps> = ({
  id,
  content,
  isStreaming,
  sourceCount = 0,
  searchResults,
  onRegenerate,
  steps,
  images,
  mode
}) => {

  const [failedUrlCounts, setFailedUrlCounts] = useState<Record<string, number>>({});

  // Track processed images to avoid re-processing on every render
  const processedImagesRef = useRef<Set<string>>(new Set());

  const displayContent = useMemo(() => {
    // A simple gray placeholder with text "Image Generating..."
    const LOADING_PLACEHOLDER = "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%22400%22%20height%3D%22300%22%20viewBox%3D%220%200%20400%20300%22%3E%3Crect%20width%3D%22100%25%22%20height%3D%22100%25%22%20fill%3D%22%23f1f5f9%22%2F%3E%3Ctext%20x%3D%2250%25%22%20y%3D%2250%25%22%20font-family%3D%22sans-serif%22%20font-size%3D%2214%22%20fill%3D%22%2394a3b8%22%20text-anchor%3D%22middle%22%20dy%3D%22.3em%22%3EGenerating%20Image...%3C%2Ftext%3E%3C%2Fsvg%3E";
    // Transparent placeholder to hide failed images (avoid showing error red box)
    const ERROR_PLACEHOLDER = "data:image/svg+xml;charset=utf-8,%3Csvg%20xmlns%3D%22http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%22%20width%3D%221%22%20height%3D%221%22%20viewBox%3D%220%200%201%201%22%3E%3C%2Fsvg%3E";

    let processed = content;

    // 1. Image Placeholders
    // Replace placeholder strings with either real image (if ready) or loading SVG + hash for tracking.
    processed = processed.replace(/IMAGE_PLACEHOLDER_(\d+)/g, (match, pid) => {
      const imgInfo = images?.[pid];
      if (imgInfo?.url) {
        // Check if this URL has failed too many times
        if ((failedUrlCounts[imgInfo.url] || 0) >= 3) {
          return `${ERROR_PLACEHOLDER}#id=${pid}`;
        }
        // Return original URL even if failed - setupImage will handle hiding
        return imgInfo.url;
      }
      return `${LOADING_PLACEHOLDER}#id=${pid}`;
    });

    // 2. Citation Badges: Convert [n] or [n, m] to interactive badges
    // Matches [1], [1, 2], [1,2,3] etc.
    processed = processed.replace(/\[\s*((?:\d+\s*,\s*)*\d+)\s*\]/g, '<sup class="citation-badge cursor-pointer text-blue-600 hover:text-blue-800" data-id="$1">[$1]</sup>');

    // 2. Replace <i class="mini-icon" data-lucide="iconName"></i> with actual SVG
    // Regex matches the i tag and captures the icon name

    // We need to import getIcon in the file, but let's assume I will add the import or it is globally available. 
    // Actually, I should use the function from props or import it.
    // The previous code didn't import getIcon, so I will need to make sure I add the import line in a separate step or assume it works.
    // Let's rely on the module import added in previous step or add it now.
    // Wait, I can't add import here easily without changing top of file. 
    // I will write the replacement logic here and ensure I add the import at the top in a separate edit if needed, 
    // BUT replace_file_content can handle multiple chunks if I use multi_replace.
    // However, I am using single replace here. I will just do the replacement logic and then check imports.

    processed = processed.replace(/<i\s+[^>]*data-lucide=["']([^"']+)["'][^>]*>\s*<\/i>/g, (match, iconName) => {
      // Use the getIcon helper. We need to make sure it's available.
      // If it's not imported, I will need to fix that.
      // Assuming getIcon is imported from './HeroIcon'
      const svg = getIcon(iconName, 'mini-icon');
      return svg || match; // Fallback to original if icon not found
    });

    // 3. Remove TITLE: prefix content if present
    // Matches "TITLE: <any text>" at the start or inside content, usually it's at start. 
    // We replace it with nothing.
    processed = processed.replace(/^TITLE:.*\n?/gm, '');

    // 4. Fallback: Replaced logic merged into Step 1.

    return processed;
  }, [content, images, failedUrlCounts]); // depend on images so we can swap to real URL on next render

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedSources, setSelectedSources] = useState<StepSource[]>([]);

  // Imperative Image Update Effect to prevent flickering
  useEffect(() => {
    if (!images) return;
    const handleImageError = (img: HTMLImageElement) => {
      // Track error count
      const src = img.getAttribute('src');
      if (src && !src.startsWith('data:')) {
        setFailedUrlCounts(prev => {
          const count = prev[src] || 0;
          if (count >= 3) return prev;
          return { ...prev, [src]: count + 1 };
        });
      }

      // Hide the image
      img.style.display = 'none';
      img.classList.add('hidden'); // Ensure hidden class is added if available

      // Hide the wrapper if it exists (covers image + caption)
      // Check for both .image-wrapper and .image-container
      const wrapper = img.closest('.image-wrapper, .image-container');
      if (wrapper) {
        (wrapper as HTMLElement).style.display = 'none';
      }

      // Hide the caption if it exists (try multiple selectors)
      const caption = img.nextElementSibling;
      if (caption && (caption.classList.contains('img-caption') || caption.tagName.toLowerCase() === 'figcaption')) {
        (caption as HTMLElement).style.display = 'none';
      }
      
      // Additional attempt to hide caption by looking for elements with common caption classes
      const captionSelector = '.img-caption, figcaption, .image-caption, .caption';
      const potentialCaptions = img.parentNode?.querySelectorAll(captionSelector) || [];
      potentialCaptions.forEach((cap: Element) => {
        if (cap !== img) {
          (cap as HTMLElement).style.display = 'none';
        }
      });
    };

    const container = document.getElementById(`message-content-${id}`);
    if (!container) return;

    // Global Error Listener for this message container (Capture Phase)
    // This catches errors for images rendered by Markdown or strictly via React
    const globalErrorHandler = (e: Event) => {
      if ((e.target as HTMLElement).tagName === 'IMG') {
        handleImageError(e.target as HTMLImageElement);
      }
    };
    container.addEventListener('error', globalErrorHandler, true);

    const replaceOne = (placeholderId: string, info: ImageMeta) => {
      if (!info?.url) return;

      const setupImage = (img: HTMLImageElement) => {
        // Check if this URL has already failed 3+ times
        if ((failedUrlCounts[info.url] || 0) >= 3) {
          // Don't retry, hide the image instead
          img.style.display = 'none';
          img.classList.add('hidden');

          // Try to hide wrapper first (covers image + caption)
          const wrapper = img.closest('.image-wrapper, .image-container');
          if (wrapper) {
            (wrapper as HTMLElement).style.display = 'none';
          }

          // Hide the caption if it exists (try multiple selectors)
          const caption = img.nextElementSibling;
          if (caption && (caption.classList.contains('img-caption') || caption.tagName.toLowerCase() === 'figcaption')) {
            (caption as HTMLElement).style.display = 'none';
          }
          
          // Additional attempt to hide caption by looking for elements with common caption classes
          const captionSelector = '.img-caption, figcaption, .image-caption, .caption';
          const potentialCaptions = img.parentNode?.querySelectorAll(captionSelector) || [];
          potentialCaptions.forEach((cap: Element) => {
            if (cap !== img) {
              (cap as HTMLElement).style.display = 'none';
            }
          });
          return;
        }

        // Reset display in case it was hidden previously (e.g. retrial)
        img.style.display = '';
        img.classList.remove('hidden');

        const wrapper = img.closest('.image-wrapper, .image-container');
        if (wrapper) {
          (wrapper as HTMLElement).style.display = '';
        }

        // Show the caption if it exists (try multiple selectors)
        const caption = img.nextElementSibling;
        if (caption && (caption.classList.contains('img-caption') || caption.tagName.toLowerCase() === 'figcaption')) {
          (caption as HTMLElement).style.display = '';
        }
        
        // Additional attempt to show caption by looking for elements with common caption classes
        const captionSelector = '.img-caption, figcaption, .image-caption, .caption';
        const potentialCaptions = img.parentNode?.querySelectorAll(captionSelector) || [];
        potentialCaptions.forEach((cap: Element) => {
          if (cap !== img) {
            (cap as HTMLElement).style.display = '';
          }
        });

        // Attach specific error handler for this update
        img.onerror = () => handleImageError(img);

        if (img.src !== info.url) {
          img.src = info.url;
        }

        if (info.alt || info.originalAlt) {
          img.alt = info.alt || info.originalAlt || img.alt;
          const caption = img.nextElementSibling;
          if (caption && caption.classList.contains('img-caption')) {
            caption.textContent = info.alt || info.originalAlt || caption.textContent || '';
          }
        }
        img.classList.remove('img-loading', 'img-placeholder', 'animate-pulse');
        img.removeAttribute('data-placeholder-id');
      };

      // 优先通过 data-placeholder-id（兼容 iframe 版本的占位符）
      const byDataId = container.querySelector(`img[data-placeholder-id="${placeholderId}"]`) as HTMLImageElement | null;
      if (byDataId) {
        setupImage(byDataId);
        return;
      }

      // 兼容 src 中的占位符（带 hash 的 data-uri 或直接 IMAGE_PLACEHOLDER_X）
      const imgs = container.querySelectorAll('img');
      imgs.forEach(img => {
        let rawSrc = img.getAttribute('src') || '';
        try { rawSrc = decodeURIComponent(rawSrc); } catch { }
        const hashMatch = rawSrc.match(/#id=(\d+)/);
        const placeholderMatch = rawSrc.match(/IMAGE_P[LA]*CE?H?O?L?DER_(\d+)/i);
        const matchedId = hashMatch?.[1] || placeholderMatch?.[1];
        if (matchedId && matchedId === placeholderId) {
          setupImage(img);
        }
      });
    };

    // Only process new images to avoid flickering
    Object.entries(images).forEach(([pid, info]) => {
      const key = `${pid}-${info.url}`;
      // Only process if this image hasn't been processed yet
      if (!processedImagesRef.current.has(key)) {
        replaceOne(pid, info);
        processedImagesRef.current.add(key);
      }
    });

    return () => {
    };
  }, [images, id, content, failedUrlCounts]); // include content so late-arriving placeholders get replaced when HTML streams in

  // Citation Click Handling
  useEffect(() => {
    const container = document.getElementById(`message-content-${id}`);
    if (!container) return;

    const handleCitationClick = (e: Event) => {
      const target = e.target as HTMLElement;
      // Support both my generated .citation-badge and upstream .cite-ref
      const badge = target.closest('.citation-badge, .cite-ref');
      if (badge) {
        e.stopPropagation();
        // data-id from my regex, data-refs from upstream HTML
        const indexStr = badge.getAttribute('data-id') || badge.getAttribute('data-refs');
        if (indexStr) {
          // Split by comma and trim
          const ids = indexStr.split(/[,\s]+/).map(s => s.trim()).filter(Boolean);

          // Find candidates. Prefer searchResults which have canonical IDs.
          // Cast steps sources to any to access potentially existing ID at runtime, or rely on searchResults.
          let candidates: any[] = searchResults || [];
          if (candidates.length === 0 && steps) {
            candidates = steps.flatMap(s => s.sources || []);
          }

          // Filter
          const matched = candidates.filter(s => ids.includes(String(s.id)));

          if (matched.length > 0) {
            // Map to StepSource format for Drawer
            const drawerSources: StepSource[] = matched.map(s => ({
              title: s.name || s.title || 'Unknown Source',
              url: s.url,
              snippet: s.snippet
            }));
            setSelectedSources(drawerSources);
            setIsDrawerOpen(true);
          } else {
            console.warn('No sources found for IDs:', ids);
          }
        }
      }
    };

    container.addEventListener('click', handleCitationClick);
    return () => container.removeEventListener('click', handleCitationClick);
  }, [id, searchResults, steps]);

  // If content looks like HTML (starts with <div, <p, etc, or mainly tags), treat as HTML.
  // Or if we specifically know it comes from the report API.
  // If mode is 'report', force HTML view.
  const isHtmlReport = (mode === 'report') || (!!steps && steps.length > 0);

  return (
    <div className="w-full max-w-3xl mx-auto mb-[20px] px-4 animate-fade-in">
      {/* Meta Header */}


      {/* Step Indicator */}
      {steps && steps.length > 0 && (
        <StepsIndicator steps={steps} defaultOpen={true} />
      )}

      {/* Content Card */}
      <div
        id={`message-content-${id}`}
        className="bg-BGGRAY-0 text-gray-assistant-msg text-content rounded-lg rounded-tl-none dark:bg-slate-950 dark:text-gray-100 px-[12px] py-3 transition-colors duration-300"
      >
        <div className={`prose prose-slate dark:prose-invert max-w-none prose-p:text-[16px] prose-p:leading-[1.5] prose-headings:font-serif ${isHtmlReport ? 'report-html-content' : ''}`}>
          {isHtmlReport ? (
            <div dangerouslySetInnerHTML={{ __html: displayContent }} />
          ) : (
            <MarkdownRenderer content={displayContent} />
          )}
        </div>

        {/* Blinking Cursor during streaming */}
        {isStreaming && (
          <div className="flex items-center text-content">
            {/* {isStreaming && (
            <span className="inline-block w-2 h-4 ml-1 bg-primary animate-pulse rounded-full align-middle"></span>
            )} */}
            <span className="text-content ">灵犀正在思考</span>
            <div className="flex space-x-1 mt-1 ml-2">
              <div className="w-1.5 h-1.5 bg-BGBLUE-0 rounded-full animate-bounce [animation-delay:-0.3s]"></div>
              <div className="w-1.5 h-1.5 bg-BGBLUE-0 rounded-full animate-bounce [animation-delay:-0.15s]"></div>
              <div className="w-1.5 h-1.5 bg-BGBLUE-0 rounded-full animate-bounce"></div>
            </div>
          </div>
        )}
      </div>

      {/* Footer Actions */}
      {!isStreaming && <MessageActions content={content} onRegenerate={onRegenerate} messageId={id} />}

      {/* Source Drawer */}
      <SourceDrawer
        isOpen={isDrawerOpen}
        onClose={() => setIsDrawerOpen(false)}
        sources={selectedSources}
      />
    </div>
  );
};
