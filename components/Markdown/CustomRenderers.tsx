import React, { useState } from 'react';
import ReactMarkdown, { Components } from 'react-markdown';
import remarkGfm from 'remark-gfm';
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';
import { Info, Copy, Check } from '../UI/Icons';

// Separate component for Code Blocks to handle "Copy" state
const CodeBlock = ({ className, children, ...props }: any) => {
  const [copied, setCopied] = useState(false);
  const match = /language-(\w+)/.exec(className || '');
  const isInline = !match;
  const language = match ? match[1] : 'text';
  const codeString = String(children).replace(/\n$/, '');

  const handleCopy = () => {
    navigator.clipboard.writeText(codeString);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  if (isInline) {
    return (
      <code className="bg-gray-100 dark:bg-slate-800 text-pink-600 dark:text-pink-400 px-1.5 py-0.5 rounded text-sm font-mono break-all" {...props}>
        {children}
      </code>
    );
  }

  return (
    <div className="my-6 rounded-xl overflow-hidden border border-gray-200 dark:border-slate-800 shadow-sm bg-[#282c34]">
      {/* Code Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-[#21252b] border-b border-gray-700">
        <span className="text-xs text-gray-400 uppercase font-mono tracking-wider">{language}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
          title="Copy code"
        >
          {copied ? <Check size={14} className="text-green-400" /> : <Copy size={14} />}
          <span className="text-[10px] uppercase font-medium">{copied ? 'Copied' : 'Copy'}</span>
        </button>
      </div>

      {/* Syntax Highlighter */}
      <SyntaxHighlighter
        {...props}
        style={oneDark}
        language={language}
        PreTag="div"
        customStyle={{ margin: 0, borderRadius: 0, padding: '1.25rem', fontSize: '0.875rem', lineHeight: '1.6' }}
      >
        {codeString}
      </SyntaxHighlighter>
    </div>
  );
};

// This is the core engine that transforms Gemini's text into the beautiful UI
export const MarkdownComponents: Components = {
  // 1. Title - Deep Blue/Cyan tone, large and bold
  h1: ({ node, ...props }) => (
    <h1 className="text-3xl font-sans font-extrabold text-[#1e293b] dark:text-gray-100 mt-8 mb-6 pb-2 border-b border-gray-200 dark:border-slate-800" {...props} />
  ),

  // 2. Subtitle - Decorative left border
  h2: ({ node, ...props }) => (
    <h2 className="text-xl font-bold text-[#334155] dark:text-gray-200 mt-8 mb-4 flex items-center before:content-[''] before:block before:w-1 before:h-5 before:bg-[#4A90E5] before:mr-3 before:rounded-full" {...props} />
  ),

  h3: ({ node, ...props }) => (
    <h3 className="text-lg font-bold text-[#475569] dark:text-gray-300 mt-6 mb-3" {...props} />
  ),

  // 3. Standard Text - Better line height and spacing
  p: ({ node, ...props }) => (
    <p className="text-[#374151] dark:text-gray-300 leading-8 mb-4 text-[16px] text-justify" {...props} />
  ),

  // 4. Strong/Bold - Highlight color
  strong: ({ node, ...props }) => (
    <strong className="font-bold text-[#1e293b] dark:text-white" {...props} />
  ),

  // 5. The "Info Card" (Blockquote) - Linguang style
  blockquote: ({ node, children, ...props }) => (
    <div className="my-6 bg-[#F8FAFC] dark:bg-slate-800/60 rounded-xl p-5 border border-[#E2E8F0] dark:border-slate-700 relative overflow-hidden">
      {/* Decorative Icon Background */}
      <div className="absolute -right-4 -top-4 text-gray-100 dark:text-slate-700/50 opacity-50 transform rotate-12">
        <Info size={80} strokeWidth={1.5} />
      </div>

      <div className="flex gap-3 relative z-10">
        {/* Left Accent Icon */}
        <div className="flex-shrink-0 mt-0.5 text-[#4A90E5]">
          <div className="w-6 h-6 rounded-full bg-[#4A90E5]/10 flex items-center justify-center">
            <Info size={14} strokeWidth={2.5} />
          </div>
        </div>
        <div className="text-gray-600 dark:text-gray-300 text-sm leading-relaxed">
          {children}
        </div>
      </div>
    </div>
  ),

  // 6. Lists - Polished markers
  ul: ({ node, ...props }) => (
    <ul className="list-none ml-2 space-y-2 mb-6" {...props} />
  ),
  li: ({ node, ...props }) => (
    <li className="relative pl-6 text-[#4b5563] dark:text-gray-300 leading-7">
      <span className="absolute left-0 top-2.5 w-1.5 h-1.5 bg-[#4A90E5] rounded-full"></span>
      {props.children}
    </li>
  ),
  ol: ({ node, ...props }) => (
    <ol className="list-decimal list-outside ml-6 space-y-2 mb-6 text-[#4b5563] dark:text-gray-300 marker:text-[#4A90E5] marker:font-bold leading-7" {...props} />
  ),

  // 7. Rich Tables - Modern, cleaner look
  table: ({ node, ...props }) => (
    <div className="overflow-hidden my-6 rounded-lg border border-gray-200 dark:border-slate-700 shadow-sm">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-700" {...props} />
    </div>
  ),
  thead: ({ node, ...props }) => (
    <thead className="bg-[#F8FAFC] dark:bg-slate-800" {...props} />
  ),
  th: ({ node, ...props }) => (
    <th className="px-5 py-3 text-left text-xs font-semibold text-gray-600 dark:text-gray-300 uppercase tracking-wider" {...props} />
  ),
  tr: ({ node, ...props }) => (
    <tr className="bg-white dark:bg-slate-900 border-b border-gray-100 dark:border-slate-800 last:border-0 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors" {...props} />
  ),
  td: ({ node, ...props }) => (
    <td className="px-5 py-3.5 whitespace-nowrap text-sm text-gray-600 dark:text-gray-300" {...props} />
  ),

  // 8. Images with polished styling
  img: ({ node, ...props }) => (
    <div className="my-6">
      <div className="overflow-hidden rounded-xl border border-gray-200 dark:border-slate-700 bg-gray-50 dark:bg-slate-900">
        <img
          className="w-full h-auto object-cover"
          {...props}
          alt={props.alt || "Image"}
        />
      </div>
      {props.alt && (
        <p className="text-center text-xs text-gray-400 mt-2">{props.alt}</p>
      )}
    </div>
  ),

  // 9. Code Blocks with Syntax Highlighting
  code: CodeBlock
};

interface MarkdownRendererProps {
  content: string;
}

export const MarkdownRenderer: React.FC<MarkdownRendererProps> = ({ content }) => {
  return (
    <ReactMarkdown
      remarkPlugins={[remarkGfm]}
      components={MarkdownComponents}
    >
      {content}
    </ReactMarkdown>
  );
};