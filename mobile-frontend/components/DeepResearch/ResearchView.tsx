import React, { useMemo } from 'react';
import { ApiResponse, NodeData } from '../../types';
import { NodeCard } from './NodeCard';
import { CollapsibleSection } from './CollapsibleSection';
import { Sparkles, Activity, LayoutList, MessageSquareQuote } from 'lucide-react';

interface ResearchViewProps {
    data: ApiResponse;
    isStreaming?: boolean;
}

export const ResearchView: React.FC<ResearchViewProps> = ({ data, isStreaming }) => {
    const project = data?.project;
    if (!project) {
        return (
            <div className="w-full bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm my-2">
                <div className="p-4 text-xs text-slate-500 dark:text-slate-400">
                    研究数据暂不可用
                </div>
            </div>
        );
    }

    // Sort nodes logic
    const sortedNodes = useMemo(() => {
        if (!data?.state?.all_nodes) return [];
        const nodes = Object.values(data.state.all_nodes) as NodeData[];
        return nodes.sort((a, b) => {
            if (a.task_id === 'root') return -1;
            if (b.task_id === 'root') return 1;
            const numA = parseInt(a.task_id.split('.')[1] || '0');
            const numB = parseInt(b.task_id.split('.')[1] || '0');
            return numA - numB;
        });
    }, [data]);

    const rootNode = sortedNodes.find(n => n.task_id === 'root');
    const childNodes = sortedNodes.filter(n => n.task_id !== 'root');

    const finalReport = (rootNode?.aux_data?.full_result && typeof rootNode.aux_data.full_result === 'string')
        ? rootNode.aux_data.full_result
        : null;

    return (
        <div className="w-full bg-slate-50 dark:bg-slate-900 rounded-xl border border-slate-200 dark:border-slate-800 overflow-hidden shadow-sm my-2">

            {/* Header */}
            {/* <div className="bg-blue-600 text-white px-4 py-3 shadow-md flex justify-between items-center">
                <div className="flex items-center gap-2">
                    <Sparkles className="w-4 h-4 text-blue-200" />
                    <h2 className="text-sm font-bold">Deep Research Agent</h2>
                </div>
                <div className="text-[10px] font-mono bg-blue-700/50 px-2 py-0.5 rounded-full border border-blue-500/30 opacity-90">
                    {data?.project.completion_status}
                </div>
            </div> */}

            {/* Main Content */}
            <div className="p-4">
                {/* Progress Overview */}
                <div className="mb-4 flex items-center justify-between text-xs text-slate-500 dark:text-slate-400 font-medium px-1">
                    <span className="text-content text-slate-700 dark:text-slate-300">研究目标: {project.goal || '未提供'}</span>
                    <span>{childNodes.filter(n => n.status === 'DONE').length} / {childNodes.length || '?'} Steps</span>
                </div>

                {/* Master Plan */}
                {/* {rootNode && (
                    <CollapsibleSection title="总体规划" icon={LayoutList} defaultOpen={isStreaming}>
                        <NodeCard node={rootNode} isRoot={true} />
                    </CollapsibleSection>
                )} */}
                {rootNode && (
                    <CollapsibleSection title="总体规划" icon={LayoutList} defaultOpen={!finalReport}>
                        <NodeCard node={rootNode} isRoot={true} />
                    </CollapsibleSection>
                )}

                {/* Execution Stream */}
                {childNodes.length > 0 && (
                    <CollapsibleSection title="执行过程" icon={Activity} count={childNodes.length} defaultOpen={!finalReport || isStreaming}>
                        <div className="relative">
                            <div className="absolute left-6 top-4 bottom-4 w-0.5 bg-slate-200 dark:bg-slate-700 z-0 hidden sm:block"></div>
                            <div className="space-y-4">
                                {childNodes.map((node) => (
                                    <NodeCard key={node.task_id} node={node} />
                                ))}
                            </div>
                        </div>
                    </CollapsibleSection>
                )}

                {/* Final Report */}

            </div>

            {/* Footer Status */}
            {isStreaming && project.completion_status === 'running' && (
                <div className="bg-slate-100 dark:bg-slate-800 px-4 py-2 border-t border-slate-200 dark:border-slate-700 flex items-center justify-center gap-2 text-xs text-blue-600 dark:text-blue-400 font-medium animate-pulse">
                    <Activity className="w-3 h-3 animate-spin" />
                    灵犀正在思考...
                </div>
            )}
        </div>
    );
};
