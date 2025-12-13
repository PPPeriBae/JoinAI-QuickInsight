import React from 'react';

interface SuggestionCardProps {
    onSelect: (text: string) => void;
}

export const SuggestionCard: React.FC<SuggestionCardProps> = ({ onSelect }) => {
    const suggestions = [
        "人工智能未来五年会怎么发展？",
        "根据文件内容生成报告。"
    ];

    return (
        <div className="w-full max-w-3xl mx-auto px-4 mb-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-4">
                <h3 className="text-[16px] font-medium text-gray-800 dark:text-gray-200 mb-3">
                    您可以问我：
                </h3>
                <div className="flex flex-col gap-[8px]">
                    {suggestions.map((suggestion, index) => (
                        <button
                            key={index}
                            onClick={() => onSelect(suggestion)}
                            className="text-left w-full px-[12px] py-3 bg-[#f0f5ff] dark:bg-slate-800 text-[#4A90E5] dark:text-blue-400 rounded-lg text-[16px] hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors truncate"
                        >
                            <span className="mr-2 text-blue-300">•</span>
                            {suggestion}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
