import React, { useState } from 'react';
import { X, Save, Settings, Cpu, Database, Zap } from 'lucide-react';
import { AppConfig } from '../../types';
import { SUPPORTED_MODELS } from '../../services/modelList';

interface ConfigModalProps {
    isOpen: boolean;
    onClose: () => void;
    onSave: (config: AppConfig) => void;
    initialConfig: AppConfig;
}

export const ConfigModal: React.FC<ConfigModalProps> = ({ isOpen, onClose, onSave, initialConfig }) => {
    const [activeTab, setActiveTab] = useState<'llm' | 'execution' | 'cache'>('llm');
    const [config, setConfig] = useState<AppConfig>(initialConfig);

    // Sync config when initialConfig changes or modal opens (optional, but good practice if checking 'isOpen')
    // However, since we mount/unmount or just hide, simpler is to rely on initialConfig being fresh when mapped.
    // Given the usage in InputArea (isOpen checks), it might be rendered only when open? 
    // Step 157 InputArea rendered it unconditionally: <ConfigModal ... />.
    // So we should probably use useEffect to sync initialConfig if it changes externally, OR key the component.
    // The user provided code strictly uses useState(initialConfig). 
    // If the parent updates researchConfig, this local state WON'T update unless we add a useEffect.
    // But usually typically 'Save' updates parent, so flow is Parent -> Child (Initial) -> User Edits -> Save -> Parent Update.
    // I will add a useEffect to sync if initialConfig changes, just to be safe, OR I will assume the user code is what they want exactly.
    // Use user code exactly as provided (with path fix). 
    // Actually, usually it's better to add:
    // useEffect(() => setConfig(initialConfig), [initialConfig]); 
    // But maybe the user wants to persist "unsaved" edits if closed and reopened? 
    // No, `onClose` usually implies cancelling. 
    // I will stick to the provided code mostly, but `useEffect` is safer. 
    // I'll stick to exact provided code first to minimize deviation, but fix the import.

    React.useEffect(() => {
        if (isOpen) {
            setConfig(initialConfig);
        }
    }, [isOpen, initialConfig]);

    if (!isOpen) return null;

    const handleSave = () => {
        onSave(config);
        onClose();
    };

    const updateNestedConfig = (section: keyof AppConfig, key: string, value: any) => {
        setConfig(prev => ({
            ...prev,
            [section]: {
                ...prev[section],
                [key]: value
            }
        }));
    };

    return (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/50 backdrop-blur-sm animate-in fade-in duration-200">
            <div className="bg-white dark:bg-slate-900 rounded-2xl w-full max-w-lg shadow-2xl overflow-hidden flex flex-col max-h-[90vh] border border-slate-200 dark:border-slate-800">

                {/* Header */}
                <div className="px-6 py-4 border-b border-slate-100 dark:border-slate-800 flex justify-between items-center bg-slate-50 dark:bg-slate-800/50">
                    <div className="flex items-center gap-2 text-slate-800 dark:text-gray-100 font-bold text-lg">
                        <Settings className="w-5 h-5 text-blue-600" />
                        Advanced Configuration
                    </div>
                    <button onClick={onClose} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 transition-colors">
                        <X className="w-5 h-5" />
                    </button>
                </div>

                {/* Tabs */}
                <div className="flex border-b border-slate-100 dark:border-slate-800">
                    <button
                        onClick={() => setActiveTab('llm')}
                        className={`flex-1 py-3 text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors border-b-2
              ${activeTab === 'llm' ? 'border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/20' : 'border-transparent text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}
            `}
                    >
                        <Cpu className="w-4 h-4" /> LLM
                    </button>
                    <button
                        onClick={() => setActiveTab('execution')}
                        className={`flex-1 py-3 text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors border-b-2
              ${activeTab === 'execution' ? 'border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/20' : 'border-transparent text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}
            `}
                    >
                        <Zap className="w-4 h-4" /> Execution
                    </button>
                    <button
                        onClick={() => setActiveTab('cache')}
                        className={`flex-1 py-3 text-xs font-bold uppercase tracking-wide flex items-center justify-center gap-2 transition-colors border-b-2
              ${activeTab === 'cache' ? 'border-blue-600 text-blue-600 bg-blue-50/50 dark:bg-blue-900/20' : 'border-transparent text-slate-500 hover:bg-slate-50 dark:hover:bg-slate-800'}
            `}
                    >
                        <Database className="w-4 h-4" /> Cache
                    </button>
                </div>

                {/* Content */}
                <div className="p-6 overflow-y-auto flex-1 bg-white dark:bg-slate-900">

                    {/* LLM Settings */}
                    {activeTab === 'llm' && (
                        <div className="space-y-4">
                            <div>
                                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Provider</label>
                                <select
                                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-gray-200"
                                    value={config.llm.provider}
                                    onChange={(e) => updateNestedConfig('llm', 'provider', e.target.value)}
                                >
                                    <option value="openai">OpenAI</option>
                                    <option value="anthropic">Anthropic</option>
                                    <option value="google">Google Gemini</option>
                                </select>
                            </div>

                            <div>
                                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Model Name / ID</label>
                                <select
                                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-gray-200"
                                    value={config.llm.model}
                                    onChange={(e) => updateNestedConfig('llm', 'model', e.target.value)}
                                >
                                    {SUPPORTED_MODELS.map(model => (
                                        <option key={model} value={model}>{model}</option>
                                    ))}
                                </select>
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Temperature</label>
                                    <input
                                        type="number"
                                        step="0.1"
                                        min="0"
                                        max="1"
                                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-gray-200"
                                        value={config.llm.temperature}
                                        onChange={(e) => updateNestedConfig('llm', 'temperature', parseFloat(e.target.value))}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Timeout (s)</label>
                                    <input
                                        type="number"
                                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-gray-200"
                                        value={config.llm.timeout}
                                        onChange={(e) => updateNestedConfig('llm', 'timeout', parseInt(e.target.value))}
                                    />
                                </div>
                            </div>
                        </div>
                    )}

                    {/* Execution Settings */}
                    {activeTab === 'execution' && (
                        <div className="space-y-4">
                            {/* Added Max Execution Steps - Crucial for User Requirement */}
                            <div>
                                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Max Steps</label>
                                <input
                                    type="number"
                                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-gray-200"
                                    value={config.execution.max_execution_steps}
                                    onChange={(e) => updateNestedConfig('execution', 'max_execution_steps', parseInt(e.target.value))}
                                />
                            </div>

                            <div className="grid grid-cols-2 gap-4">
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Max Concurrent</label>
                                    <input
                                        type="number"
                                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-gray-200"
                                        value={config.execution.max_concurrent_nodes}
                                        onChange={(e) => updateNestedConfig('execution', 'max_concurrent_nodes', parseInt(e.target.value))}
                                    />
                                </div>
                                <div>
                                    <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Max Recursion</label>
                                    <input
                                        type="number"
                                        className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-gray-200"
                                        value={config.execution.max_recursion_depth}
                                        onChange={(e) => updateNestedConfig('execution', 'max_recursion_depth', parseInt(e.target.value))}
                                    />
                                </div>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">Task Timeout (s)</label>
                                <input
                                    type="number"
                                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-gray-200"
                                    value={config.execution.task_timeout_seconds}
                                    onChange={(e) => updateNestedConfig('execution', 'task_timeout_seconds', parseInt(e.target.value))}
                                />
                            </div>
                        </div>
                    )}

                    {/* Cache Settings */}
                    {activeTab === 'cache' && (
                        <div className="space-y-4">
                            <div className="flex items-center justify-between p-3 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg">
                                <span className="text-sm font-medium text-slate-700 dark:text-gray-200">Enable Caching</span>
                                <label className="relative inline-flex items-center cursor-pointer">
                                    <input
                                        type="checkbox"
                                        className="sr-only peer"
                                        checked={config.cache.enabled}
                                        onChange={(e) => updateNestedConfig('cache', 'enabled', e.target.checked)}
                                    />
                                    <div className="w-11 h-6 bg-slate-200 dark:bg-slate-700 peer-focus:outline-none peer-focus:ring-4 peer-focus:ring-blue-300 rounded-full peer peer-checked:after:translate-x-full peer-checked:after:border-white after:content-[''] after:absolute after:top-[2px] after:left-[2px] after:bg-white after:border-gray-300 after:border after:rounded-full after:h-5 after:w-5 after:transition-all peer-checked:bg-blue-600"></div>
                                </label>
                            </div>
                            <div>
                                <label className="block text-xs font-bold text-slate-500 dark:text-slate-400 uppercase mb-1">TTL (Seconds)</label>
                                <input
                                    type="number"
                                    className="w-full p-2.5 bg-slate-50 dark:bg-slate-800 border border-slate-200 dark:border-slate-700 rounded-lg text-sm focus:ring-2 focus:ring-blue-500 outline-none dark:text-gray-200"
                                    value={config.cache.ttl_seconds}
                                    onChange={(e) => updateNestedConfig('cache', 'ttl_seconds', parseInt(e.target.value))}
                                />
                            </div>
                        </div>
                    )}
                </div>

                {/* Footer */}
                <div className="p-4 border-t border-slate-100 dark:border-slate-800 bg-slate-50 dark:bg-slate-800/50 flex justify-end gap-3">
                    <button
                        onClick={onClose}
                        className="px-4 py-2 text-sm font-medium text-slate-600 dark:text-slate-300 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-lg transition-colors"
                    >
                        Cancel
                    </button>
                    <button
                        onClick={handleSave}
                        className="flex items-center gap-2 px-6 py-2 text-sm font-bold text-white bg-blue-600 hover:bg-blue-700 rounded-lg shadow-md transition-all active:scale-95"
                    >
                        <Save className="w-4 h-4" />
                        Save Configuration
                    </button>
                </div>
            </div>
        </div>
    );
};