import React from 'react';

interface SuggestionCardProps {
    onSelect: (text: string) => void;
}

export const SuggestionCard: React.FC<SuggestionCardProps> = ({ onSelect }) => {
    const suggestions = [
        "人工智能未来五年会怎么发展？",
        "请介绍智能体的含义。"
    ];

    return (
        <div className="w-full max-w-3xl mx-auto px-4 mb-4">
            <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-sm border border-gray-100 dark:border-slate-800 p-4">
                <h3 className="text-ask text-gray-ask dark:text-gray-200 mb-3">
                    您可以问我：
                </h3>
                <div className="flex flex-col gap-[8px]">
                    {suggestions.map((suggestion, index) => (
                        <button
                            key={index}
                            onClick={() => onSelect(suggestion)}
                            className="text-left w-full px-[12px] py-3 bg-BGBLUE-1 text-ask text-gray-ask dark:bg-slate-800 text-gray-800 dark:text-gray-200 rounded-lg text-[16px] hover:bg-blue-50 dark:hover:bg-slate-700 transition-colors truncate"
                        >
                            <span className="mr-2 text-blue-300 ">•</span>
                            {suggestion}
                        </button>
                    ))}
                </div>
            </div>
        </div>
    );
};
