import React, { useMemo, useEffect, useState } from 'react';
import { SourceDrawer } from './SourceDrawer';
import { Sparkles, Globe, LinkIcon, Check, Aperture } from '../UI/Icons';
import { getIcon } from './HeroIcon';
import { MarkdownRenderer } from '../Markdown/CustomRenderers';
import { MessageActions } from './MessageActions';
import { SearchResult, StepSource } from '../../types';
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

    // 1. Replace entire <img> tags with placeholders if the image isn't ready.
    // This regex looks for <img ... src="IMAGE_PLACEHOLDER_id" ... />
    // It captures attributes before and after src to ensure we match the whole tag.
    // Note: This relies on the format being somewhat standard HTML.
    processed = processed.replace(/<img[^>]+src=["']IMAGE_PLACEHOLDER_(\d+)["'][^>]*>/g, (match, id) => {
      if (images && images[id]) {
        // Image is ready, replace just the SRC in the original match (preserving other attributes if needed)
        // Or simpler: return a standard clean image tag with the new URL.
        // Using a reconstruction assumes we don't need original attributes like width/height if they weren't set.
        // But let's try to be safe: replace the src inside the match.
        return match.replace(/IMAGE_PLACEHOLDER_\d+/, images[id]);
      }
      // Image not ready: Return a nice DIV placeholder
      return `
            <div class="image-gen-placeholder">
                <div class="placeholder-icon">
                    <svg width="32" height="32" viewBox="0 0 24 24" fill="none" class="animate-pulse" stroke="currentColor" stroke-width="2">
                       <path stroke-linecap="round" stroke-linejoin="round" d="M2.25 15.75l5.159-5.159a2.25 2.25 0 013.182 0l5.159 5.159m-1.5-1.5l1.409-1.409a2.25 2.25 0 013.182 0l2.909 2.909m-18 3.75h16.5a1.5 1.5 0 001.5-1.5V6a1.5 1.5 0 00-1.5-1.5H3.75A1.5 1.5 0 002.25 6v12a1.5 1.5 0 001.5 1.5zm10.5-11.25h.008v.008h-.008V8.25zm.375 0a.375.375 0 11-.75 0 .375.375 0 01.75 0z" />
                    </svg>
                </div>
                <div class="placeholder-text">Generating Image...</div>
            </div>
    `;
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

    // 3. Fallback: If strict regex didn't match (e.g. non-standard HTML attributes), 
    // run the simple text replacement just in case, using the old SVG data URI.
    processed = processed.replace(/IMAGE_PLACEHOLDER_(\d+)/g, (match, id) => {
      if (images && images[id]) {
        return images[id];
      }
      return LOADING_PLACEHOLDER;
    });

    return processed;
  }, [content]); // Removed 'images' dependency to avoid re-renders causing flicker

  const [isDrawerOpen, setIsDrawerOpen] = useState(false);
  const [selectedSources, setSelectedSources] = useState<StepSource[]>([]);

  // Imperative Image Update Effect to prevent flickering
  useEffect(() => {
    if (!images) return;
    const container = document.getElementById(`message-content-${id}`);
    if (!container) return;

    Object.entries(images).forEach(([placeholderId, realUrl]) => {
      // Find by data attribute
      const img = container.querySelector(`img[data-placeholder-id="${placeholderId}"]`);
      if (img) {
        const imgEl = img as HTMLImageElement;
        // Check src to avoid redundant updates
        if (imgEl.getAttribute('src') !== realUrl) {
          imgEl.setAttribute('src', realUrl);
          imgEl.removeAttribute('data-placeholder-id');
          imgEl.classList.remove('img-loading', 'img-placeholder', 'animate-pulse');

          const wrapper = imgEl.closest('.image-wrapper');
          if (wrapper) wrapper.classList.remove('loading');

          const caption = wrapper?.querySelector('.img-caption');
          if (caption) {
            caption.textContent = '生成完成';
            setTimeout(() => caption.remove(), 2000);
          }
        }
      }
    });
  }, [images, id]);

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
      <div
        id={`message-content-${id}`}
        className="bg-[#f8fafc] dark:bg-slate-950 text-black dark:text-gray-100 rounded-2xl px-[12px] py-3 transition-colors duration-300"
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
          <span className="inline-block w-2 h-4 ml-1 bg-[#4A90E5] animate-pulse rounded-full align-middle"></span>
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