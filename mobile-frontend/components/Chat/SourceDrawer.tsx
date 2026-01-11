import React, { useEffect, useState } from 'react';
import { StepSource } from '../../types';
import { X, ExternalLink } from 'lucide-react';

interface SourceDrawerProps {
    isOpen: boolean;
    onClose: () => void;
    sources: StepSource[];
}

export const SourceDrawer: React.FC<SourceDrawerProps> = ({ isOpen, onClose, sources }) => {
    const [visible, setVisible] = useState(false);

    const handleSourceClick = (event: React.MouseEvent<HTMLAnchorElement>, url: string) => {
        event.preventDefault();
        const confirmed = window.confirm('即将跳转到外部链接，是否继续？');
        if (confirmed) {
            window.open(url, '_blank', 'noopener,noreferrer');
        }
    };

    useEffect(() => {
        if (isOpen) {
            setVisible(true);
            document.body.style.overflow = 'hidden';
        } else {
            const timer = setTimeout(() => setVisible(false), 300);
            document.body.style.overflow = '';
            return () => clearTimeout(timer);
        }
    }, [isOpen]);

    if (!visible && !isOpen) return null;

    return (
        <div className="fixed inset-0 z-[100] flex justify-center items-end sm:items-center pointer-events-none">
            {/* Backdrop */}
            <div
                className={`absolute inset-0 bg-black/40 backdrop-blur-sm transition-opacity duration-300 pointer-events-auto ${isOpen ? 'opacity-100' : 'opacity-0'
                    }`}
                onClick={onClose}
            ></div>

            {/* Drawer Content */}
            <div
                className={`bg-white dark:bg-slate-900 w-full max-w-2xl sm:max-h-[80vh] h-[70vh] sm:rounded-2xl rounded-t-2xl shadow-2xl transform transition-transform duration-300 pointer-events-auto flex flex-col ${isOpen ? 'translate-y-0 sm:scale-100' : 'translate-y-full sm:scale-95'
                    }`}
            >
                {/* Header */}
                <div className="flex items-center justify-between px-4 py-3 border-b border-gray-100 dark:border-slate-800">
                    <h3 className="font-bold text-gray-800 dark:text-gray-100 text-lg flex items-center gap-2">
                        引用来源
                        <span className="bg-gray-100 dark:bg-slate-800 text-gray-600 dark:text-gray-400 text-xs px-2 py-0.5 rounded-full">
                            {sources.length}
                        </span>
                    </h3>
                    <button
                        onClick={onClose}
                        className="p-2 bg-gray-100 dark:bg-slate-800 text-gray-500 hover:bg-gray-200 dark:hover:bg-slate-700 rounded-full transition-colors"
                    >
                        <X size={18} />
                    </button>
                </div>

                {/* List Content */}
                <div className="flex-1 overflow-y-auto p-4 space-y-3">
                    {sources.map((source, idx) => {
                        let hostname = '';
                        try {
                            hostname = new URL(source.url).hostname;
                        } catch { hostname = 'Unknown Source'; }

                        return (
                            <a
                                key={idx}
                                href={source.url}
                                target="_blank"
                                rel="noopener noreferrer"
                                onClick={(event) => handleSourceClick(event, source.url)}
                                className="flex gap-3 p-3 rounded-xl border border-gray-100 dark:border-slate-800 hover:bg-gray-50 dark:hover:bg-slate-800/50 transition-colors group"
                            >
                                {/* Index */}
                                <div className="flex-shrink-0 mt-0.5">
                                    <span className="flex items-center justify-center w-5 h-5 rounded-full bg-blue-50 dark:bg-blue-900/20 text-blue-600 dark:text-blue-400 text-xs font-bold font-mono">
                                        {idx + 1}
                                    </span>
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <h4 className="text-sm font-bold text-gray-900 dark:text-gray-100 leading-snug mb-1 group-hover:text-blue-600 transition-colors line-clamp-2">
                                        {source.title}
                                    </h4>
                                    {source.snippet && (
                                        <p className="text-xs text-gray-500 dark:text-gray-400 line-clamp-2 mb-2 leading-relaxed">
                                            {source.snippet}
                                        </p>
                                    )}

                                    <div className="flex items-center gap-2 text-[10px] text-gray-400 uppercase tracking-wider font-medium">
                                        {/* Favicon if possible */}
                                        <img
                                            src={`https://www.google.com/s2/favicons?domain=${hostname}&sz=32`}
                                            className="w-3 h-3 rounded-full opacity-60"
                                            onError={(e) => (e.target as HTMLImageElement).style.display = 'none'}
                                        />
                                        <span className="truncate max-w-[150px]">{hostname}</span>
                                        <ExternalLink size={10} className="opacity-0 group-hover:opacity-100 transition-opacity" />
                                    </div>
                                </div>
                            </a>
                        );
                    })}
                </div>
            </div>
        </div>
    );
};
