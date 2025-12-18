/**
 * iframe 引用标记注入代码
 *
 * 用于在报告 iframe 中：
 * 1. 将隐藏的引用标记转换为可见的引用图标
 * 2. 点击引用图标时，在 iframe 内部显示引用弹窗
 */

import { SearchSource } from '@/components/task-card/types';

// 注入到 iframe 的 CSS 样式
export const CITATION_CSS = `
/* 引用标记样式（可见，可点击） */
/* 使用与报告主题一致的颜色变量 */
.cite-ref {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  margin-left: 2px;
  padding: 0 3px;
  font-size: 0.7em;
  color: var(--accent, #0085d0);
  cursor: pointer;
  opacity: 0.7;
  transition: all 0.2s ease;
  vertical-align: super;
  font-weight: 500;
  border-radius: 2px;
  background: transparent;
  user-select: none;
}

.cite-ref:hover {
  opacity: 1;
  text-decoration: underline;
}

/* 引用弹窗样式 */
/* 使用与报告主题一致的 CSS 变量 */
.citation-popover {
  position: fixed;
  z-index: 9999;
  background: var(--bg-secondary, #ffffff);
  border: 1px solid var(--border, #e5e7eb);
  border-radius: 8px;
  box-shadow: 0 10px 25px rgba(0, 0, 0, 0.15);
  max-width: 360px;
  min-width: 280px;
  max-height: 320px;
  overflow: hidden;
  display: none;
}

.citation-popover.visible {
  display: block;
}

.citation-popover-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 10px 12px;
  border-bottom: 1px solid var(--border, #e5e7eb);
  background: var(--bg-primary, #f9fafb);
}

.citation-popover-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text-primary, #374151);
  margin: 0;
}

.citation-popover-close {
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;
  color: var(--text-muted, #9ca3af);
  border-radius: 4px;
  transition: all 0.15s;
  border: none;
  background: none;
  font-size: 16px;
  line-height: 1;
}

.citation-popover-close:hover {
  background: var(--border, #e5e7eb);
  color: var(--text-primary, #374151);
}

.citation-popover-content {
  padding: 8px;
  overflow-y: auto;
  max-height: 260px;
}

.citation-source-item {
  padding: 10px;
  border-radius: 6px;
  margin-bottom: 6px;
  background: var(--bg-primary, #f9fafb);
  transition: background 0.15s;
}

.citation-source-item:last-child {
  margin-bottom: 0;
}

.citation-source-item:hover {
  background: var(--border, #f3f4f6);
}

.citation-source-header {
  display: flex;
  align-items: flex-start;
  gap: 8px;
  margin-bottom: 6px;
}

.citation-source-num {
  flex-shrink: 0;
  width: 20px;
  height: 20px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--accent, #4A90E5);
  color: white;
  font-size: 11px;
  font-weight: 600;
  border-radius: 4px;
}

.citation-source-title {
  flex: 1;
  font-size: 13px;
  font-weight: 500;
  color: var(--text-strong, #1f2937);
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.citation-source-snippet {
  font-size: 12px;
  color: var(--text-muted, #6b7280);
  line-height: 1.5;
  margin-bottom: 8px;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}

.citation-source-link {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--accent, #4A90E5);
  text-decoration: none;
  transition: color 0.15s;
}

.citation-source-link:hover {
  opacity: 0.8;
  text-decoration: underline;
}

.citation-source-link svg {
  width: 12px;
  height: 12px;
}
`;

/**
 * 生成注入到 iframe 的 JS 代码（带 sources 数据）
 */
export function generateCitationJS(sources: SearchSource[]): string {
  const sourcesJson = JSON.stringify(sources);

  return `
(function() {
  // 防止在同一个文档中重复执行（通过检查 DOM 标记而不是 window 属性）
  if (document.body.hasAttribute('data-citation-initialized')) {
    console.log('[Citation] 已初始化，跳过重复执行');
    return;
  }
  document.body.setAttribute('data-citation-initialized', 'true');

  // 来源数据
  var sources = ${sourcesJson};

  // 当前弹窗
  var currentPopover = null;

  // 创建弹窗 DOM
  function createPopover() {
    var popover = document.createElement('div');
    popover.className = 'citation-popover';
    popover.id = 'citation-popover';
    popover.innerHTML = \`
      <div class="citation-popover-header">
        <span class="citation-popover-title">参考来源</span>
        <button class="citation-popover-close" title="关闭">×</button>
      </div>
      <div class="citation-popover-content"></div>
    \`;
    document.body.appendChild(popover);

    // 关闭按钮事件
    popover.querySelector('.citation-popover-close').addEventListener('click', function(e) {
      e.stopPropagation();
      hidePopover();
    });

    return popover;
  }

  // 显示弹窗
  function showPopover(refs, anchorRect) {
    if (!currentPopover) {
      currentPopover = createPopover();
    }

    // 根据 refs 过滤来源
    var filteredSources = sources.filter(function(s) {
      return refs.indexOf(s.id) !== -1;
    });

    if (filteredSources.length === 0) {
      return;
    }

    // 生成来源列表 HTML
    var contentHtml = filteredSources.map(function(source) {
      return \`
        <div class="citation-source-item">
          <div class="citation-source-header">
            <span class="citation-source-num">\${source.id}</span>
            <span class="citation-source-title">\${escapeHtml(source.title || '未知标题')}</span>
          </div>
          <div class="citation-source-snippet">\${escapeHtml(source.snippet || '')}</div>
          <a class="citation-source-link" href="\${escapeHtml(source.url)}" target="_blank" rel="noopener noreferrer">
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2">
              <path d="M18 13v6a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V8a2 2 0 0 1 2-2h6"/>
              <polyline points="15 3 21 3 21 9"/>
              <line x1="10" y1="14" x2="21" y2="3"/>
            </svg>
            \${escapeHtml(source.site_name || new URL(source.url).hostname)}
          </a>
        </div>
      \`;
    }).join('');

    currentPopover.querySelector('.citation-popover-content').innerHTML = contentHtml;
    currentPopover.querySelector('.citation-popover-title').textContent = '参考来源 (' + filteredSources.length + ')';

    // 计算位置
    var popoverWidth = 320;
    var popoverHeight = Math.min(280, 80 + filteredSources.length * 100);

    var left = anchorRect.left + anchorRect.width / 2 - popoverWidth / 2;
    var top = anchorRect.bottom + 8;

    // 边界检测
    var viewportWidth = window.innerWidth;
    var viewportHeight = window.innerHeight;

    // 水平边界
    if (left < 10) left = 10;
    if (left + popoverWidth > viewportWidth - 10) {
      left = viewportWidth - popoverWidth - 10;
    }

    // 垂直边界：如果下方空间不足，显示在上方
    if (top + popoverHeight > viewportHeight - 10) {
      top = anchorRect.top - popoverHeight - 8;
      if (top < 10) top = 10;
    }

    currentPopover.style.left = left + 'px';
    currentPopover.style.top = top + 'px';
    currentPopover.classList.add('visible');
  }

  // 隐藏弹窗
  function hidePopover() {
    if (currentPopover) {
      currentPopover.classList.remove('visible');
    }
  }

  // HTML 转义
  function escapeHtml(text) {
    if (!text) return '';
    var div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
  }

  // 给所有引用标记添加点击事件
  function attachClickEvents() {
    document.querySelectorAll('.cite-ref').forEach(function(ref) {
      // 检查是否已经添加过点击事件
      if (ref.dataset.clickAttached === 'true') {
        return;
      }

      ref.dataset.clickAttached = 'true';
      ref.title = '点击查看参考来源';

      // 点击事件 - 在 iframe 内部显示弹窗
      ref.addEventListener('click', function(e) {
        e.preventDefault();
        e.stopPropagation();

        var refs = this.dataset.refs;
        if (!refs) return;

        var refsArray = refs.split(',').map(function(n) {
          return parseInt(n.trim(), 10);
        }).filter(function(n) { return !isNaN(n); });

        var rect = this.getBoundingClientRect();
        showPopover(refsArray, rect);
      });
    });
  }

  // 点击其他地方关闭弹窗
  document.addEventListener('click', function(e) {
    if (currentPopover && !currentPopover.contains(e.target) && !e.target.classList.contains('cite-icon')) {
      hidePopover();
    }
  });

  // ESC 键关闭弹窗
  document.addEventListener('keydown', function(e) {
    if (e.key === 'Escape') {
      hidePopover();
    }
  });

  // 初始处理：给现有的引用标记添加点击事件
  attachClickEvents();

  // 监听 DOM 变化，为新添加的引用标记添加点击事件
  // 这样在流式生成过程中，新出现的引用标记也能点击
  var observer = new MutationObserver(function(mutations) {
    var hasNewNodes = mutations.some(function(mutation) {
      return mutation.addedNodes.length > 0;
    });
    if (hasNewNodes) {
      attachClickEvents();
    }
  });

  observer.observe(document.body, {
    childList: true,
    subtree: true
  });
})();
`;
}

/**
 * 向 iframe 注入引用处理代码（带 sources 数据）
 * @param iframeDoc iframe 的 contentDocument
 * @param sources 搜索来源列表
 */
export function injectCitationCode(iframeDoc: Document, sources: SearchSource[] = []): void {
  // 检查是否已经注入
  if (iframeDoc.getElementById('citation-styles')) {
    return;
  }

  // 注入 CSS
  const style = iframeDoc.createElement('style');
  style.id = 'citation-styles';
  style.textContent = CITATION_CSS;
  iframeDoc.head.appendChild(style);

  // 注入 JS（带 sources 数据）
  const script = iframeDoc.createElement('script');
  script.id = 'citation-script';
  script.textContent = generateCitationJS(sources);
  iframeDoc.body.appendChild(script);
}

