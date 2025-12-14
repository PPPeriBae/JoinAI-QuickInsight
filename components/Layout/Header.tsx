import React from 'react';
import { ChevronLeft, Sun, Moon, Menu } from 'lucide-react';

interface HeaderProps {
    title: string;
    onBack: () => void;
    isDarkMode: boolean;
    onToggleTheme: () => void;
    onSidebarToggle?: () => void;
}

export const Header: React.FC<HeaderProps> = ({ title, onBack, isDarkMode, onToggleTheme, onSidebarToggle }) => {
    return (
        <header className="fixed top-0 left-0 right-0 z-40 bg-[#4A90E5] dark:bg-slate-900 border-b border-white/10 dark:border-slate-800 transition-all duration-300 safe-area-top md:hidden">
            <div className="max-w-3xl mx-auto px-4 h-[44px] flex items-center justify-between relative">
                <div className="flex items-center -ml-4">
                    {onSidebarToggle && (
                        <button
                            onClick={onSidebarToggle}
                            className="w-[44px] h-[44px] flex items-center justify-center text-white dark:text-gray-300 hover:bg-white/10 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95 md:hidden"
                            title="Menu"
                        >
                            <Menu size={24} />
                        </button>
                    )}
                </div>

                <div className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 text-[18px] leading-[1.5] font-normal text-white dark:text-gray-300 tracking-tight">
                    {title}
                </div>

                <button
                    onClick={onToggleTheme}
                    className="w-[44px] h-[44px] flex items-center justify-center -mr-4 text-white dark:text-gray-300 hover:bg-white/10 dark:hover:bg-slate-800 rounded-full transition-colors active:scale-95"
                    title={isDarkMode ? "Switch to Light Mode" : "Switch to Dark Mode"}
                >
                    {isDarkMode ? <Sun size={20} /> : <Moon size={20} />}
                </button>
            </div>

        </header>
    );
};
