import React from 'react';
import { useChatStore } from '../../../store/useChatStore';
import { Settings } from 'lucide-react';

export const UserProfile: React.FC = () => {
    const { currentUser } = useChatStore();

    if (!currentUser) return null;

    return (
        <div className="p-4 border-t border-gray-100 dark:border-slate-800">
            <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gray-200 overflow-hidden flex-shrink-0">
                    {currentUser.avatarUrl ? (
                        <img src={currentUser.avatarUrl} alt={currentUser.name} className="w-full h-full object-cover" />
                    ) : (
                        <div className="w-full h-full flex items-center justify-center text-gray-500 font-bold bg-gray-300">
                            {currentUser.name.charAt(0)}
                        </div>
                    )}
                </div>
                <div className="flex-1 min-w-0">
                    <div className="text-sm font-medium text-gray-900 dark:text-gray-100 truncate">{currentUser.name}</div>
                    <div className="text-xs text-gray-500 truncate">{currentUser.email || 'Free Plan'}</div>
                </div>
                <button className="text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 p-2 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors">
                    <Settings size={18} />
                </button>
            </div>
        </div>
    );
};
