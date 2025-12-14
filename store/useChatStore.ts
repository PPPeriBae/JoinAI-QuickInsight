import { create } from 'zustand';
import { Session, User } from '../types';

interface ChatStore {
    sessions: Session[];
    currentSessionId: string | null;
    currentUser: User | null;
    isSidebarOpen: boolean;

    setSessions: (sessions: Session[]) => void;
    setCurrentSessionId: (id: string | null) => void;
    setCurrentUser: (user: User | null) => void;
    toggleSidebar: () => void;
    setSidebarOpen: (isOpen: boolean) => void;
    addSession: (session: Session) => void;
    updateSession: (id: string, updates: Partial<Session>) => void;
    deleteSession: (id: string) => void;
}

// Mock initial sessions
const MOCK_SESSIONS: Session[] = [
    { id: '1', title: 'DeepSeek Research', updatedAt: Date.now(), preview: 'Searching for DeepSeek v3...', mode: 'report' },
    { id: '2', title: 'Weekly Report', updatedAt: Date.now() - 86400000, preview: 'Drafting the weekly summary...', mode: 'chat' },
];

export const useChatStore = create<ChatStore>((set) => ({
    sessions: MOCK_SESSIONS,
    currentSessionId: '1',
    currentUser: {
        id: 'gugu',
        name: 'Gugu',
        avatarUrl: 'https://ui-avatars.com/api/?name=Gugu&background=random'
    },
    isSidebarOpen: false,

    setSessions: (sessions) => set({ sessions }),
    setCurrentSessionId: (id) => set({ currentSessionId: id }),
    setCurrentUser: (user) => set({ currentUser: user }),
    toggleSidebar: () => set((state) => ({ isSidebarOpen: !state.isSidebarOpen })),
    setSidebarOpen: (isOpen) => set({ isSidebarOpen: isOpen }),

    addSession: (session) => set((state) => ({
        sessions: [session, ...state.sessions],
        currentSessionId: session.id
    })),

    updateSession: (id, updates) => set((state) => ({
        sessions: state.sessions.map((s) => (s.id === id ? { ...s, ...updates } : s))
    })),

    deleteSession: (id) => set((state) => ({
        sessions: state.sessions.filter((s) => s.id !== id),
        currentSessionId: state.currentSessionId === id ? null : state.currentSessionId
    })),
}));
