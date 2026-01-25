import React from 'react';
import { Clock, CheckCircle2, XCircle, Loader2, PlayCircle } from 'lucide-react';

interface StatusBadgeProps {
    status: string;
    mini?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, mini = false }) => {
    const s = status.toUpperCase();

    let icon = <Clock className="w-4 h-4" />;
    let colorClass = "bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 border-slate-200 dark:border-slate-700";
    let text = status;

    if (s === 'RUNNING' || s === 'AGGREGATING') {
        icon = <Loader2 className="w-4 h-4 animate-spin" />;
        colorClass = "bg-blue-50 dark:bg-blue-900/30 text-blue-600 dark:text-blue-400 border-blue-200 dark:border-blue-800";
    } else if (s === 'DONE' || s === 'PLAN_DONE' || s === 'COMPLETED') {
        icon = <CheckCircle2 className="w-4 h-4" />;
        colorClass = "bg-green-50 dark:bg-green-900/30 text-green-600 dark:text-green-400 border-green-200 dark:border-green-800";
    } else if (s === 'FAILED' || s === 'CANCELLED') {
        icon = <XCircle className="w-4 h-4" />;
        colorClass = "bg-red-50 dark:bg-red-900/30 text-red-600 dark:text-red-400 border-red-200 dark:border-red-800";
    } else if (s === 'READY') {
        icon = <PlayCircle className="w-4 h-4" />;
        colorClass = "bg-amber-50 dark:bg-amber-900/30 text-amber-600 dark:text-amber-400 border-amber-200 dark:border-amber-800";
    }

    if (mini) {
        return (
            <div className={`p-1 rounded-full border ${colorClass}`} title={text}>
                {icon}
            </div>
        );
    }

    return (
        <div className={`flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-medium border ${colorClass}`}>
            {icon}
            <span>{text}</span>
        </div>
    );
};
