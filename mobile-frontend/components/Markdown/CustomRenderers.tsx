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
    <div className="my-6 rounded-xl overflow-hidden border border-gray-200 dark:border-slate-800 shadow-sm bg-code-bg">
      {/* Code Header */}
      <div className="flex items-center justify-between px-4 py-2 bg-code-header border-b border-gray-700">
        <span className="text-xs text-gray-400 uppercase font-mono tracking-wider">{language}</span>
        <button
          onClick={handleCopy}
          className="flex items-center gap-1 text-gray-400 hover:text-white transition-colors"
          title="Copy code"
        >
          {copied ? <Check size={14} className="text-primary" /> : <Copy size={14} />}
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
  // 1. The Big Editorial Title
  h1: ({ node, ...props }) => (
    <h1 className="text-2xl font-bold text-center text-primary mt-6 mb-4 leading-tight pb-2 border-b border-gray-200 dark:border-gray-800" {...props} />
  ),

  // 2. Section Subtitles
  h2: ({ node, ...props }) => (
    <h2 className="text-[1.4rem] font-bold text-primary mt-8 mb-4 border-b border-gray-100 dark:border-gray-800 pb-2" {...props} />
  ),

  // 3. Standard Text
  p: ({ node, ...props }) => (
    <p className="text-gray-700 dark:text-gray-300 leading-relaxed mb-4 text-[0.95rem]" {...props} />
  ),

  // 4. The "Summary/Insight Card" (Blockquote)
  blockquote: ({ node, ...props }) => (
    <blockquote className="my-4 pl-4 py-4 border-l-2 border-primary bg-gray-50 dark:bg-slate-800 text-gray-600 dark:text-gray-300 text-[0.9rem]" {...props} />
  ),
  // 4. The "Summary/Insight Card" (Blockquote)
  // blockquote: ({ node, children, ...props }) => (
  //   <div className="my-8 bg-gradient-to-br from-brand-50 to-white dark:from-slate-900 dark:to-slate-900 rounded-2xl p-6 border border-brand-100 dark:border-slate-800 shadow-[0_2px_15px_-3px_rgba(0,0,0,0.05)] dark:shadow-none relative overflow-hidden group hover:shadow-md transition-shadow duration-300">
  //     <div className="absolute top-0 right-0 w-24 h-24 bg-brand-100 dark:bg-brand-900/20 rounded-full blur-3xl opacity-20 -mr-10 -mt-10"></div>
  //     <div className="flex gap-4 relative z-10">
  //       <div className="flex-shrink-0 mt-1">
  //         <div className="w-8 h-8 rounded-full bg-brand-100 dark:bg-slate-800 flex items-center justify-center text-brand-600 dark:text-brand-400">
  //           <Info size={18} strokeWidth={2.5} />
  //         </div>
  //       </div>
  //       <div className="text-brand-900 dark:text-brand-100 italic font-medium leading-relaxed flex-1">
  //         {children}
  //       </div>
  //     </div>
  //   </div>
  // ),
  // 5. Lists
  ul: ({ node, ...props }) => (
    <ul className="list-disc list-outside ml-6 space-y-1.5 mb-4 text-gray-700 dark:text-gray-300 marker:text-primary text-[0.95rem]" {...props} />
  ),
  ol: ({ node, ...props }) => (
    <ol className="list-decimal list-outside ml-6 space-y-1.5 mb-4 text-gray-700 dark:text-gray-300 marker:text-primary font-medium text-[0.95rem]" {...props} />
  ),

  // 6. Rich Tables
  table: ({ node, ...props }) => (
    <div className="overflow-x-auto my-4 rounded-lg border border-gray-200 dark:border-slate-800 shadow-sm bg-white dark:bg-slate-900">
      <table className="min-w-full divide-y divide-gray-200 dark:divide-slate-800 border-separate border-spacing-0" {...props} />
    </div>
  ),
  thead: ({ node, ...props }) => (
    <thead className="bg-gray-50 dark:bg-slate-900" {...props} />
  ),
  th: ({ node, ...props }) => (
    <th className="px-4 py-3 text-left text-sm font-bold text-primary bg-gray-50 dark:bg-slate-900 border-b border-gray-200 dark:border-slate-800" {...props} />
  ),
  tr: ({ node, ...props }) => (
    <tr className="bg-white dark:bg-slate-950 even:bg-gray-50 dark:even:bg-slate-900 hover:bg-brand-50 dark:hover:bg-slate-800 transition-colors" {...props} />
  ),
  td: ({ node, ...props }) => (
    <td className="px-4 py-3 text-[0.9rem] text-gray-700 dark:text-gray-300 border-t border-gray-100 dark:border-slate-800 border-b border-gray-50 dark:border-transparent" {...props} />
  ),

  // 7. Images with polished styling
  img: ({ node, ...props }) => (
    <div className="my-6 group">
      <div className="overflow-hidden rounded-2xl shadow-md border border-gray-100 dark:border-slate-800 bg-gray-50 dark:bg-slate-900">
        <img
          className="w-full h-auto object-cover transform group-hover:scale-[1.02] transition-transform duration-700"
          {...props}
          alt={props.alt || "AI Generated Content"}
        />
      </div>
      {props.alt && (
        <div className="flex items-center justify-center gap-2 mt-2">
          <div className="h-px w-8 bg-gray-300 dark:bg-slate-700"></div>
          <p className="text-center text-[10px] text-gray-400 dark:text-gray-500 font-medium uppercase tracking-widest">{props.alt}</p>
          <div className="h-px w-8 bg-gray-300 dark:bg-slate-700"></div>
        </div>
      )}
    </div>
  ),

  // 8. Code Blocks with Syntax Highlighting
  code: CodeBlock,

  // 9. Citation Links
  a: ({ node, ...props }: any) => {
    const isCitation = /\[?Source\s*\d+\]?|\[\d+\]/i.test(props.children?.[0] || '');
    if (isCitation) {
      return (
        <a
          {...props}
          className="inline-flex items-center justify-center px-1.5 py-0.5 ml-1 text-[10px] font-bold text-primary bg-blue-50 dark:bg-blue-900/30 rounded-full no-underline align-super transform -translate-y-0.5 hover:bg-blue-100 dark:hover:bg-blue-900/50 transition-colors"
        >
          {props.children}
        </a>
      );
    }
    return <a className="text-primary hover:underline break-all" {...props} />;
  }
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