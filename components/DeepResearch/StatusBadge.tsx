import React from 'react';
import { Clock, CheckCircle2, XCircle, Loader2, PlayCircle } from 'lucide-react';

interface StatusBadgeProps {
    status: string;
    mini?: boolean;
}

export const StatusBadge: React.FC<StatusBadgeProps> = ({ status, mini = false }) => {
    const s = status.toUpperCase();

    let icon = <Clock className="w-4 h-4" />;
    let colorClass = "bg-slate-100 text-slate-500 border-slate-200";
    let text = status;

    if (s === 'RUNNING' || s === 'AGGREGATING') {
        icon = <Loader2 className="w-4 h-4 animate-spin" />;
        colorClass = "bg-blue-50 text-blue-600 border-blue-200";
    } else if (s === 'DONE' || s === 'PLAN_DONE' || s === 'COMPLETED') {
        icon = <CheckCircle2 className="w-4 h-4" />;
        colorClass = "bg-green-50 text-green-600 border-green-200";
    } else if (s === 'FAILED' || s === 'CANCELLED') {
        icon = <XCircle className="w-4 h-4" />;
        colorClass = "bg-red-50 text-red-600 border-red-200";
    } else if (s === 'READY') {
        icon = <PlayCircle className="w-4 h-4" />;
        colorClass = "bg-amber-50 text-amber-600 border-amber-200";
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
