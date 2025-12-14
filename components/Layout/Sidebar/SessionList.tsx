import React from 'react';
import { useChatStore } from '../../../store/useChatStore';
import { MessageSquare, Trash2 } from 'lucide-react';

export const SessionList: React.FC = () => {
    const { sessions, currentSessionId, setCurrentSessionId, deleteSession, setSidebarOpen } = useChatStore();

    const handleSelect = (id: string) => {
        setCurrentSessionId(id);
        if (window.innerWidth < 768) {
            setSidebarOpen(false);
        }
    };

    const handleDelete = (e: React.MouseEvent, id: string) => {
        e.stopPropagation();
        if (confirm('Delete this chat?')) {
            deleteSession(id);
        }
    };

    return (
        <div className="flex-1 overflow-y-auto py-2 custom-scrollbar">
            {sessions.map((session) => (
                <div
                    key={session.id}
                    onClick={() => handleSelect(session.id)}
                    className={`group flex items-center gap-3 px-3 py-3 mx-2 rounded-lg cursor-pointer transition-colors relative
            ${currentSessionId === session.id
                            ? 'bg-gray-100 dark:bg-slate-800 text-gray-900 dark:text-gray-100'
                            : 'text-gray-600 dark:text-gray-400 hover:bg-gray-50 dark:hover:bg-slate-800/50'
                        }`}
                >
                    <MessageSquare size={18} className="flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                        <div className="text-sm font-medium truncate">{session.title}</div>
                        <div className="text-xs text-gray-400 truncate opacity-80">{session.preview || 'No messages yet'}</div>
                    </div>

                    <button
                        onClick={(e) => handleDelete(e, session.id)}
                        className="opacity-0 group-hover:opacity-100 p-1.5 hover:bg-gray-200 dark:hover:bg-slate-700 rounded transition-all text-gray-500 hover:text-red-500 absolute right-2 bg-gradient-to-l from-transparent group-hover:from-white group-hover:dark:from-slate-800 pl-4"
                    >
                        <Trash2 size={15} />
                    </button>
                </div>
            ))}
        </div>
    );
};
