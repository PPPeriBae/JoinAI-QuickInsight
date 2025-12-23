import React, { useState } from 'react';
import { NodeData } from '../../types';
import { StatusBadge } from './StatusBadge';
import { ChevronDown, ChevronUp, Bot, FileText, Link as LinkIcon, Calendar, Box, Layers } from 'lucide-react';
import { MarkdownRenderer } from '../Markdown/CustomRenderers';

interface NodeCardProps {
    node: NodeData;
    isRoot?: boolean;
}

export const NodeCard: React.FC<NodeCardProps> = ({ node, isRoot = false }) => {
    const [isExpanded, setIsExpanded] = useState(isRoot);

    const executionDetails = node.aux_data?.execution_details;
    let fullResult = node.aux_data?.full_result;
    let citations: any[] = [];
    let outputText = '';

    // Handle both Object and String types for full_result
    if (typeof fullResult === 'string') {
        outputText = fullResult;
    } else if (fullResult && typeof fullResult === 'object') {
        outputText = fullResult.output_text || '';
        citations = fullResult.citations || [];
    }

    // Construct a display string for the model if available
    const modelDisplay = executionDetails?.model_info
        ? `${executionDetails.model_info.model_provider} / ${executionDetails.model_info.model_name}`
        : null;

    const duration = (node.timestamp_completed && node.timestamp_created)
        ? ((new Date(node.timestamp_completed).getTime() - new Date(node.timestamp_created).getTime()) / 1000).toFixed(1) + 's'
        : null;

    return (
        <div className={`
      relative
      bg-white dark:bg-slate-900
      rounded-xl 
      border 
      transition-all
      duration-200
      overflow-hidden
      my-2
      ${isRoot ? 'border-blue-200 dark:border-blue-800 shadow-md ring-4 ring-blue-50/50 dark:ring-blue-900/30' : 'border-slate-200 dark:border-slate-800 shadow-sm'}
    `}>
            {/* Header Section - Clickable area for expanding */}
            <div
                onClick={() => setIsExpanded(!isExpanded)}
                className="p-4 cursor-pointer active:bg-slate-50 dark:active:bg-slate-800 transition-colors"
            >
                {/* Top Row: Type Badges & Status */}
                <div className="flex justify-between items-start mb-3">
                    <div className="flex flex-wrap gap-2">
                        <span className={`
              text-[10px] font-bold px-2 py-0.5 rounded text-white uppercase tracking-wide
              ${node.task_type === 'THINK' ? 'bg-purple-500' :
                                node.task_type === 'SEARCH' ? 'bg-blue-500' :
                                    node.task_type === 'WRITE' ? 'bg-emerald-500' : 'bg-slate-500'}
            `}>
                            {node.task_type}
                        </span>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 uppercase tracking-wide flex items-center gap-1">
                            <Layers className="w-3 h-3" />
                            {node.node_type}
                        </span>
                    </div>
                    <StatusBadge status={node.status} />
                </div>

                {/* Goal Title */}
                <div className="mb-3">
                    <h3 className={`font-semibold text-slate-800 dark:text-slate-200 leading-snug ${isRoot ? 'text-lg' : 'text-base'}`}>
                        {node.goal}
                    </h3>
                </div>

                {/* Meta Info Row */}
                <div className="flex items-center gap-4 text-xs text-slate-500 dark:text-slate-400 mb-2">
                    <div className="flex items-center gap-1.5">
                        <Bot className="w-3.5 h-3.5" />
                        <span className="truncate max-w-[150px] font-medium">{node.agent_name || 'System'}</span>
                    </div>
                    {duration && (
                        <div className="flex items-center gap-1.5">
                            <Calendar className="w-3.5 h-3.5" />
                            <span>{duration}</span>
                        </div>
                    )}
                </div>

                {/* Explicit Expand/Collapse Action */}
                <div className="flex justify-center mt-3 pt-2 border-t border-slate-50">
                    {isExpanded ? (
                        <div className="flex items-center gap-1 text-xs text-slate-400 dark:text-slate-500 font-bold uppercase tracking-wider">
                            <ChevronUp className="w-3 h-3" /> Hide Details
                        </div>
                    ) : (
                        <div className="flex items-center gap-1 text-xs text-blue-600 dark:text-blue-400 font-bold uppercase tracking-wider group-hover:text-blue-700 dark:group-hover:text-blue-300">
                            <ChevronDown className="w-3 h-3" /> View Result & Details
                        </div>
                    )}
                </div>
            </div>

            {/* Expanded Details Section */}
            {isExpanded && (
                <div className="bg-slate-50/50 dark:bg-slate-800/20 border-t border-slate-100 dark:border-slate-800 px-4 py-4 animate-in slide-in-from-top-2 duration-200">

                    {/* Main Output / Text Result */}
                    {outputText ? (
                        <div className="mb-5">
                            <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2 flex items-center gap-1.5">
                                <FileText className="w-4 h-4 text-blue-500" />
                                Execution Result
                            </div>
                            <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm">
                                <div className="prose prose-sm max-w-none text-slate-700 dark:text-slate-300 prose-headings:text-slate-900 dark:prose-headings:text-slate-100 prose-a:text-blue-600 dark:prose-a:text-blue-400 text-xs leading-relaxed">
                                    <MarkdownRenderer content={outputText} />
                                </div>
                            </div>
                        </div>
                    ) : (
                        node.output_summary && (
                            <div className="mb-5">
                                <div className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2 flex items-center gap-1.5">
                                    <FileText className="w-4 h-4 text-blue-500" />
                                    Summary
                                </div>
                                <div className="bg-white dark:bg-slate-900 p-3 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm text-sm text-slate-600 dark:text-slate-300">
                                    <div className="prose prose-sm max-w-none dark:prose-invert">
                                        <MarkdownRenderer content={node.output_summary!} />
                                    </div>
                                </div>
                            </div>
                        )
                    )}

                    {/* Citations / Links */}
                    {citations.length > 0 && (
                        <div className="mb-5">
                            <h4 className="text-xs font-bold text-slate-700 dark:text-slate-300 uppercase mb-2 flex items-center gap-1.5">
                                <LinkIcon className="w-4 h-4 text-emerald-500" />
                                References
                            </h4>
                            <div className="bg-white dark:bg-slate-900 rounded-lg border border-slate-200 dark:border-slate-700 shadow-sm overflow-hidden">
                                <ul className="divide-y divide-slate-100 dark:divide-slate-800">
                                    {citations.map((cit, idx) => (
                                        <li key={idx} className="p-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors">
                                            <a href={cit.url} target="_blank" rel="noopener noreferrer" className="flex items-center gap-2.5 group">
                                                <div className="bg-blue-50 dark:bg-blue-900/40 text-blue-600 dark:text-blue-400 p-1 rounded flex-shrink-0">
                                                    <LinkIcon className="w-3 h-3" />
                                                </div>
                                                <span className="text-xs text-slate-600 dark:text-slate-300 group-hover:text-blue-700 dark:group-hover:text-blue-300 group-hover:underline truncate flex-1">
                                                    {cit.title || cit.url}
                                                </span>
                                            </a>
                                        </li>
                                    ))}
                                </ul>
                            </div>
                        </div>
                    )}

                    {/* Technical / Model Info */}
                    {modelDisplay && (
                        <div className="flex items-center gap-2 text-[10px] text-slate-500 dark:text-slate-400 font-mono bg-slate-100 dark:bg-slate-800 py-2 px-3 rounded border border-slate-200 dark:border-slate-700 mt-2">
                            <Box className="w-3 h-3 text-slate-400 dark:text-slate-500" />
                            <span className="font-bold uppercase tracking-wider text-slate-400 dark:text-slate-500">Model:</span>
                            <span className="truncate flex-1" title={modelDisplay}>{modelDisplay}</span>
                        </div>
                    )}
                </div>
            )}
        </div>
    );
};
