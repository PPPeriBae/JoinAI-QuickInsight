import React from 'react';
import { ChevronLeft, Sun, Moon, FlaskConical, MessagesSquare } from 'lucide-react';

interface HeaderProps {
    title: string;
    onBack: () => void;
    isDarkMode: boolean;
    onToggleTheme: () => void;
    mode?: 'chat' | 'research';
    onToggleMode?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ title, onBack, isDarkMode, onToggleTheme, mode, onToggleMode }) => {
    return (
        <header className="fixed top-0 left-0 right-0 z-40 bg-[#4A90E5] dark:bg-slate-900 border-b border-white/10 dark:border-slate-800 transition-all duration-300 safe-area-top">
            <div className="max-w-3xl mx-auto px-4 h-[44px] flex items-center justify-between relative">
                <button
                    onClick={onBack}
                    className="w-[44px] h-[44px] flex items-center justify-center -ml-4 text-white dark:text-gray-300 hover:bg-white/10 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95"
                    title="返回"
                >
                    <ChevronLeft size={24} />
                </button>

                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[18px] leading-[1.5] font-normal text-white dark:text-gray-300 tracking-tight">
                    {title}
                </div>

                <div className="flex items-center -mr-4">
                    {onToggleMode && mode && (
                        <button
                            onClick={onToggleMode}
                            className="w-[44px] h-[44px] flex items-center justify-center text-white dark:text-gray-300 hover:bg-white/10 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95"
                            title={mode === 'chat' ? "Switch to Research Mode" : "Switch to Chat Mode"}
                        >
                            {mode === 'chat' ? <FlaskConical size={20} /> : <MessagesSquare size={20} />}
                        </button>
                    )}
                    <button
                        onClick={onToggleTheme}
                        className="w-[44px] h-[44px] flex items-center justify-center text-white dark:text-gray-300 hover:bg-white/10 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95"
                        title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                    >
                        {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                    </button>
                </div>
            </div>

        </header>
    );
};
