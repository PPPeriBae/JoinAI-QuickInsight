import React from 'react';
import { useChatStore } from '../../../store/useChatStore';
import { SessionList } from './SessionList';
import { UserProfile } from './UserProfile';
import { Plus, X } from 'lucide-react';

export const Sidebar: React.FC = () => {
    const { isSidebarOpen, setSidebarOpen, addSession } = useChatStore();

    const handleNewChat = () => {
        const newSession = {
            id: Date.now().toString(),
            title: 'New Chat',
            updatedAt: Date.now(),
            mode: 'chat' as const
        };
        addSession(newSession);
        if (window.innerWidth < 768) {
            setSidebarOpen(false);
        }
    };

    return (
        <>
            {/* Mobile Overlay */}
            {isSidebarOpen && (
                <div
                    className="fixed inset-0 bg-black/50 z-[90] md:hidden animate-fade-in"
                    onClick={() => setSidebarOpen(false)}
                />
            )}

            {/* Sidebar Container */}
            <aside
                className={`fixed md:relative top-0 left-0 h-full w-[260px] bg-white dark:bg-slate-950 border-r border-gray-200 dark:border-slate-800 z-[100] transform transition-transform duration-300 ease-in-out flex flex-col
          ${isSidebarOpen ? 'translate-x-0' : '-translate-x-full md:translate-x-0'}
        `}
            >
                {/* Header */}
                <div className="p-4 flex items-center justify-between">
                    <div className="flex items-center gap-2 font-bold text-lg text-gray-800 dark:text-white">
                        <span className="text-[#4A90E5]">DeepInsight</span>
                    </div>
                    <button
                        onClick={() => setSidebarOpen(false)}
                        className="md:hidden text-gray-500 hover:text-gray-700 dark:hover:text-gray-300"
                    >
                        <X size={20} />
                    </button>
                </div>

                {/* Create New Chat */}
                <div className="px-3 mb-2">
                    <button
                        onClick={handleNewChat}
                        className="w-full flex items-center gap-2 px-4 py-3 bg-[#4A90E5] hover:bg-[#357abd] text-white rounded-lg transition-colors shadow-sm font-medium"
                    >
                        <Plus size={20} />
                        <span>New Chat</span>
                    </button>
                </div>

                {/* Sessions List */}
                <div className="flex-1 overflow-hidden flex flex-col">
                    <div className="px-5 py-2 text-xs font-semibold text-gray-400 uppercase tracking-wider">
                        Recent
                    </div>
                    <SessionList />
                </div>

                {/* User Profile */}
                <UserProfile />
            </aside>
        </>
    );
};
