import React, { useState, useEffect } from 'react';
import { ChevronDown, ChevronUp, Loader2, Check, X, FileText, Clock } from 'lucide-react';

export interface StepSource {
    title: string;
    url: string;
    snippet?: string;
}

export interface Step {
    title: string;
    status: 'pending' | 'loading' | 'done' | 'error';
    description?: string;
    timestamp?: number; // Unix timestamp in ms
    duration?: number; // Duration in seconds
    sources?: StepSource[];
}

interface StepsIndicatorProps {
    steps: Step[];
    defaultOpen?: boolean;
}

export const StepsIndicator: React.FC<StepsIndicatorProps> = ({ steps, defaultOpen = true }) => {
    const [isOpen, setIsOpen] = useState(defaultOpen);
    const [showSourcesModal, setShowSourcesModal] = useState(false);
    const [selectedSources, setSelectedSources] = useState<StepSource[]>([]);
    const [currentTime, setCurrentTime] = useState(Date.now());

    // Update current time every second to drive the relative timers
    useEffect(() => {
        const interval = setInterval(() => {
            setCurrentTime(Date.now());
        }, 1000);
        return () => clearInterval(interval);
    }, []);

    // No local elapsedTimes state needed anymore, we derive it from step.timestamp

    const getStepIcon = (status: Step['status']) => {
        switch (status) {
            case 'loading':
                return <Loader2 size={16} className="text-[#4A90E5] animate-spin" />;
            case 'done':
                return <Check size={16} className="text-green-500" />;
            case 'error':
                return <X size={16} className="text-red-500" />;
            case 'pending':
            default:
                return <div className="w-4 h-4 rounded-full border-2 border-gray-300 dark:border-slate-600" />;
        }
    };

    const getStepTextColor = (status: Step['status']) => {
        switch (status) {
            case 'loading':
                return 'text-[#4A90E5] font-medium';
            case 'done':
                return 'text-gray-700 dark:text-gray-300';
            case 'error':
                return 'text-red-500';
            case 'pending':
            default:
                return 'text-gray-400 dark:text-gray-500';
        }
    };

    const formatTime = (timestamp?: number) => {
        if (!timestamp) return '';
        const date = new Date(timestamp);
        return date.toLocaleTimeString('zh-CN', { hour: '2-digit', minute: '2-digit', second: '2-digit' });
    };

    const formatElapsedTime = (seconds: number) => {
        if (seconds < 60) {
            return `${seconds}秒`;
        }
        const mins = Math.floor(seconds / 60);
        const secs = seconds % 60;
        return `${mins}分${secs}秒`;
    };

    const handleShowSources = (sources: StepSource[]) => {
        setSelectedSources(sources);
        setShowSourcesModal(true);
    };

    // Calculate progress
    // Treat errored steps as completed so the progress bar still advances on failures
    const completedSteps = steps.filter(s => s.status === 'done' || s.status === 'error').length;
    const totalSteps = steps.length;
    const progressPercent = totalSteps > 0 ? (completedSteps / totalSteps) * 100 : 0;

    // Count total sources
    const totalSources = steps.reduce((sum, step) => sum + (step.sources?.length || 0), 0);

    return (
        <>
            <div className="mb-4 bg-[#f8fafc] dark:bg-slate-800/50 rounded-xl border border-gray-200 dark:border-slate-700 overflow-hidden">
                {/* Header */}
                <button
                    onClick={() => setIsOpen(!isOpen)}
                    className="w-full px-4 py-3 flex items-center justify-between hover:bg-gray-100 dark:hover:bg-slate-700/50 transition-colors"
                >
                    <div className="flex items-center gap-3">
                        <div className="text-sm font-medium text-gray-700 dark:text-gray-300">
                            处理进度
                        </div>
                        <div className="text-xs text-gray-500 dark:text-gray-400">
                            {completedSteps}/{totalSteps}
                        </div>
                    </div>
                    <div className="flex items-center gap-3">
                        {/* Total Sources */}
                        {totalSources > 0 && (
                            <button
                                onClick={(e) => {
                                    e.stopPropagation();
                                    const allSources = steps.flatMap(s => s.sources || []);
                                    handleShowSources(allSources);
                                }}
                                className="flex items-center gap-1 px-2 py-1 text-xs text-[#4A90E5] hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded transition-colors"
                            >
                                <FileText size={14} />
                                {totalSources} 个来源
                            </button>
                        )}
                        {/* Progress Bar */}
                        <div className="w-24 h-1.5 bg-gray-200 dark:bg-slate-700 rounded-full overflow-hidden">
                            <div
                                className="h-full bg-[#4A90E5] transition-all duration-300"
                                style={{ width: `${progressPercent}%` }}
                            />
                        </div>
                        {isOpen ? (
                            <ChevronUp size={18} className="text-gray-400" />
                        ) : (
                            <ChevronDown size={18} className="text-gray-400" />
                        )}
                    </div>
                </button>

                {/* Steps List */}
                {isOpen && (
                    <div className="px-4 pb-3 space-y-3">
                        {steps.map((step, index) => (
                            <div key={index} className="flex items-start gap-3 py-2">
                                {/* Icon */}
                                <div className="flex-shrink-0 mt-0.5">
                                    {getStepIcon(step.status)}
                                </div>

                                {/* Content */}
                                <div className="flex-1 min-w-0">
                                    <div className="flex items-center justify-between gap-2">
                                        <div className="flex items-center gap-2">
                                            <div className={`text-sm ${getStepTextColor(step.status)}`}>
                                                {step.title}
                                            </div>
                                            {/* Real-time Timer */}
                                            {/* Show if loading (live calc) or done (fixed duration) */}
                                            {((step.status === 'loading' && step.timestamp) || (step.status === 'done' && step.duration !== undefined)) && (
                                                <div className="flex items-center gap-1 text-xs text-gray-500 dark:text-gray-400">
                                                    <Clock size={12} />
                                                    {(() => {
                                                        if (step.status === 'done' && step.duration !== undefined) {
                                                            return formatElapsedTime(step.duration);
                                                        }
                                                        if (step.status === 'loading' && step.timestamp) {
                                                            const seconds = Math.max(0, Math.floor((currentTime - step.timestamp) / 1000));
                                                            return formatElapsedTime(seconds);
                                                        }
                                                        return '';
                                                    })()}
                                                </div>
                                            )}
                                        </div>
                                        <div className="flex items-center gap-2 flex-shrink-0">
                                            {/* Sources Button */}
                                            {step.sources && step.sources.length > 0 && (
                                                <button
                                                    onClick={() => handleShowSources(step.sources!)}
                                                    className="flex items-center gap-1 px-2 py-0.5 text-xs text-[#4A90E5] hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded transition-colors"
                                                >
                                                    <FileText size={12} />
                                                    {step.sources.length}
                                                </button>
                                            )}
                                        </div>
                                    </div>
                                    {/* Description */}
                                    {step.description && (
                                        <div className="text-xs text-gray-500 dark:text-gray-400 mt-1">
                                            {step.description}
                                        </div>
                                    )}
                                </div>
                            </div>
                        ))}
                    </div>
                )}
            </div>

            {/* Sources Modal */}
            {showSourcesModal && (
                <div className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/50 backdrop-blur-sm animate-fade-in">
                    <div className="bg-white dark:bg-slate-900 rounded-2xl shadow-2xl max-w-2xl w-full max-h-[80vh] overflow-hidden animate-scale-in">
                        {/* Modal Header */}
                        <div className="px-6 py-4 border-b border-gray-200 dark:border-slate-700 flex items-center justify-between">
                            <h3 className="text-lg font-semibold text-gray-900 dark:text-gray-100">
                                引用来源 ({selectedSources.length})
                            </h3>
                            <button
                                onClick={() => setShowSourcesModal(false)}
                                className="p-2 text-gray-400 hover:text-gray-600 dark:hover:text-gray-300 rounded-full hover:bg-gray-100 dark:hover:bg-slate-800 transition-colors"
                            >
                                <X size={20} />
                            </button>
                        </div>

                        {/* Modal Content */}
                        <div className="p-6 overflow-y-auto max-h-[calc(80vh-80px)]">
                            <div className="space-y-4">
                                {selectedSources.map((source, index) => (
                                    <div
                                        key={index}
                                        className="p-4 bg-gray-50 dark:bg-slate-800 rounded-xl border border-gray-200 dark:border-slate-700 hover:border-[#4A90E5] dark:hover:border-[#4A90E5] transition-colors"
                                    >
                                        <div className="flex items-start gap-3">
                                            <div className="flex-shrink-0 w-8 h-8 bg-[#4A90E5]/10 rounded-lg flex items-center justify-center">
                                                <FileText size={16} className="text-[#4A90E5]" />
                                            </div>
                                            <div className="flex-1 min-w-0">
                                                <a
                                                    href={source.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-sm font-medium text-gray-900 dark:text-gray-100 hover:text-[#4A90E5] transition-colors line-clamp-2"
                                                >
                                                    {source.title}
                                                </a>
                                                {source.snippet && (
                                                    <p className="text-xs text-gray-500 dark:text-gray-400 mt-1 line-clamp-2">
                                                        {source.snippet}
                                                    </p>
                                                )}
                                                <a
                                                    href={source.url}
                                                    target="_blank"
                                                    rel="noopener noreferrer"
                                                    className="text-xs text-[#4A90E5] hover:underline mt-1 inline-block truncate max-w-full"
                                                >
                                                    {source.url}
                                                </a>
                                            </div>
                                        </div>
                                    </div>
                                ))}
                            </div>
                        </div>
                    </div>
                </div>
            )}
        </>
    );
};
