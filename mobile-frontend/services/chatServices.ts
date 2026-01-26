import { Message, Role } from '../types';
import { DEFAULT_MODEL } from './modelList';
import { getRuntimeConfig } from '../src/utils/runtimeConfig';

export interface DeepInsightConfig {
    goal: string;
    max_steps: number;
    config: {
        llm: {
            provider: string;
            model: string;
            temperature: number;
            timeout: number;
            max_retries: number;
        };
        execution: {
            max_concurrent_nodes: number;
            max_execution_steps: number;
            max_recursion_depth: number;
            task_timeout_seconds: number;
        };
        cache: {
            enabled: boolean;
            ttl_seconds: number;
            max_size: number;
            cache_type: string;
        };
        project: {
            goal: string;
            max_steps: number;
        };
    };
}

export interface ChatRequest {
    query: string;
    mode: 'report' | 'ui' | 'ppt' | 'deepinsight';
    model?: string;
    message_id?: string;
    use_search?: boolean;
    search_type?: 'ai' | 'web';
    metadata?: DeepInsightConfig | any;
    file?: File | null;
}

export interface ChatEvent {
    event: string;
    data: any;
}

export interface ChatTaskRuntime {
    content_partial?: string;
    steps?: any[];
    search_results?: any;
    images?: Record<string, any>;
}

export interface ChatTaskItem {
    task_id: string;
    mode: 'report' | 'ui' | 'ppt' | 'deepinsight';
    status: string;
    stop_reason?: string;
    assistant_message_id?: string;
    user_message_id?: string;
    user_query?: string;
    use_search?: boolean;
    search_type?: string;
    file_name?: string;
    model?: string;
    project_id?: string;
    updated_at?: string;
    runtime?: ChatTaskRuntime;
}

export const sendChatRequest = async (
    request: ChatRequest,
    staffCode: string,
    onEvent: (event: ChatEvent) => void,
    signal?: AbortSignal
) => {
    if (!staffCode) {
        throw new Error('Missing staffCode for chat request');
    }

    const formData = new FormData();
    formData.append('query', request.query);
    formData.append('mode', request.mode);
    formData.append('model', request.model || DEFAULT_MODEL);
    formData.append('message_id', request.message_id || Date.now().toString());
    formData.append('use_search', String(request.use_search ?? true));
    formData.append('search_type', request.search_type || 'ai');

    if (request.metadata) {
        formData.append('metadata', JSON.stringify(request.metadata));
    }

    if (request.file) {
        formData.append('file', request.file);
    }

    try {
        const runtimeConfig = getRuntimeConfig();
        const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
        const response = await fetch(`${apiPrefix}/general-agent/chat`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${staffCode}`
            },
            body: formData,
            signal
        });

        if (!response.ok) {
            let errorMsg = `HTTP error! status: ${response.status}`;
            try {
                const errorData = await response.json();
                if (errorData.detail) errorMsg += `: ${errorData.detail}`;
            } catch (e) {
                // Ignore json parse error
            }
            throw new Error(errorMsg);
        }

        if (!response.body) {
            throw new Error('Response body is null');
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder();
        let buffer = '';

        while (true) {
            const { done, value } = await reader.read();
            if (done) break;

            buffer += decoder.decode(value, { stream: true });
            const lines = buffer.split('\n\n');
            buffer = lines.pop() || '';

            for (const line of lines) {
                // SSE format: event: <type>\ndata: <json>
                const eventMatch = line.match(/^event: (.*?)\ndata: (.*)/s);
                if (eventMatch) {
                    const eventType = eventMatch[1].trim();
                    try {
                        const data = JSON.parse(eventMatch[2].trim());
                        onEvent({ event: eventType, data });
                    } catch (e) {
                        console.error('Error parsing SSE json data:', e);
                    }
                }
            }
        }
    } catch (error: any) {
        if (error.name === 'AbortError') {
            return;
        }

        // Ignore vConsole internal errors to prevent blocking the UI
        if (error.stack && error.stack.includes('vconsole')) {
            console.warn('Ignored vConsole internal error:', error);
            return;
        }

        console.error('Chat request failed:', error);
        onEvent({ event: 'error', data: { message: String(error) } });
    }
};

export const getChatHistory = async (staffCode: string): Promise<Message[]> => {
    if (!staffCode) {
        throw new Error('Missing staffCode for chat history');
    }

    const runtimeConfig = getRuntimeConfig();
    const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
    const response = await fetch(`${apiPrefix}/general-agent/chat?staff_code=${encodeURIComponent(staffCode)}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${staffCode}`
        },
    });

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    const resData = await response.json();

    // Success codes: "0" for history API
    if (resData.code !== '0' && resData.code !== 0 && resData.code !== '000000') {
        throw new Error(resData.message || 'Failed to fetch history');
    }

    const rawMessages = Array.isArray(resData.data) ? resData.data : (resData.data?.list || []);

    return rawMessages.map((msg: any) => {
        const role = msg.role === 'assistant'
            ? Role.MODEL
            : (msg.role === 'user' ? Role.USER : Role.SYSTEM);

        // Handle string timestamp like "2025-12-25T13:16:00.202000"
        let timestamp = Date.now();
        if (msg.timestamp) {
            timestamp = new Date(msg.timestamp).getTime();
            if (isNaN(timestamp)) timestamp = Date.now();
        } else if (msg.created_at) {
            timestamp = new Date(msg.created_at).getTime();
        }

        // Merge backend metadata if user provides specific fields
        const meta = msg.metadata || {};
        if (msg.rich_content) {
            Object.assign(meta, {
                ...msg.rich_content,
                steps: msg.rich_content.steps,
                searchResults: msg.rich_content.searchResults
            });
        }

        if (Array.isArray(meta.steps)) {
            const searchSources = Array.isArray(meta.search_results?.sources)
                ? meta.search_results.sources.map((item: any) => ({
                    title: item.title,
                    url: item.url,
                    snippet: item.snippet
                }))
                : [];
            meta.steps = meta.steps.map((step: any) => {
                const durationMs = typeof step.duration_ms === 'number' ? step.duration_ms : undefined;
                const updatedAt = step.updated_at ? new Date(step.updated_at).getTime() : undefined;
                return {
                    ...step,
                    sources: step.id === 'search' && searchSources.length > 0 ? searchSources : step.sources,
                    duration: typeof durationMs === 'number' ? Math.floor(durationMs / 1000) : step.duration,
                    timestamp: updatedAt || step.timestamp
                };
            });
        }

        if (meta.search_results && Array.isArray(meta.search_results.sources)) {
            meta.searchResults = meta.search_results.sources.map((item: any) => ({
                id: item.id,
                name: item.title,
                url: item.url,
                snippet: item.snippet,
                siteName: item.site_name
            }));
        }

        // Transform DeepInsight project_data to researchState for frontend compatibility
        if (msg.mode === 'deepinsight' && msg.metadata?.project_data) {
            meta.researchState = msg.metadata.project_data;
        }
        if (msg.status) {
            meta.taskStatus = msg.status;
        }
        if (msg.stop_reason) {
            meta.stopReason = msg.stop_reason;
        }

        // Improved content extraction for DeepInsight mode
        let content = msg.content || msg.rich_content?.full_result?.output_text || '';
        if (!content && msg.mode === 'deepinsight' && meta.researchState) {
            const nodes = Object.values(meta.researchState.state?.all_nodes || {});
            const rootNode: any = nodes.find((n: any) => n.task_id === 'root');
            if (rootNode) {
                const fr = rootNode.aux_data?.full_result ?? rootNode.full_result;
                if (typeof fr === 'string') {
                    content = fr;
                } else if (fr && typeof fr === 'object' && fr.output_text) {
                    content = fr.output_text;
                } else if (rootNode.output_summary) {
                    content = rootNode.output_summary;
                }
            }
        }
        if (msg.mode === 'deepinsight') {
            const projectError = meta.researchState?.project?.error;
            if (!content && msg.status === 'stopped') {
                content = '灵犀已停止思考';
            } else if (!content && (msg.status === 'failed' || projectError)) {
                content = projectError || '服务器繁忙，请稍后尝试';
            }
        }

        const isStreaming = msg.status === 'running';
        return {
            id: msg.message_id || msg.id || String(timestamp),
            role,
            content,
            mode: msg.mode,
            timestamp: timestamp,
            isStreaming: isStreaming,
            meta: meta
        };
    });
};

export const getChatTasks = async (
    staffCode: string,
    params?: { status?: string; mode?: string; limit?: number }
): Promise<ChatTaskItem[]> => {
    if (!staffCode) {
        throw new Error('Missing staffCode for chat tasks');
    }

    const runtimeConfig = getRuntimeConfig();
    const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
    const searchParams = new URLSearchParams();
    searchParams.set('staff_code', staffCode);
    if (params?.status) searchParams.set('status', params.status);
    if (params?.mode) searchParams.set('mode', params.mode);
    if (params?.limit) searchParams.set('limit', String(params.limit));

    const response = await fetch(`${apiPrefix}/general-agent/chat/tasks?${searchParams.toString()}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${staffCode}`
        },
    });

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    const resData = await response.json();
    if (resData.code !== '0' && resData.code !== 0 && resData.code !== '000000') {
        throw new Error(resData.message || 'Failed to fetch tasks');
    }

    return Array.isArray(resData.data) ? resData.data : [];
};

export const getChatTaskSnapshot = async (
    staffCode: string,
    taskId: string,
    includeRuntime = false,
    runtimeContentLimit = 2000
): Promise<ChatTaskItem | null> => {
    if (!staffCode) {
        throw new Error('Missing staffCode for chat task snapshot');
    }

    const runtimeConfig = getRuntimeConfig();
    const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
    const searchParams = new URLSearchParams();
    searchParams.set('task_id', taskId);
    if (includeRuntime) searchParams.set('include_runtime', 'true');
    searchParams.set('runtime_content_limit', String(runtimeContentLimit));

    const response = await fetch(`${apiPrefix}/general-agent/chat/task?${searchParams.toString()}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${staffCode}`
        },
    });

    if (!response.ok) {
        if (response.status === 404) return null;
        throw new Error(`HTTP error! status: ${response.status}`);
    }

    const resData = await response.json();
    if (resData.code !== '0' && resData.code !== 0 && resData.code !== '000000') {
        throw new Error(resData.message || 'Failed to fetch task snapshot');
    }

    return resData.data || null;
};

export const stopChatTask = async (staffCode: string, taskId: string): Promise<void> => {
    if (!staffCode) {
        throw new Error('Missing staffCode for stop task');
    }
    if (!taskId) return;

    const runtimeConfig = getRuntimeConfig();
    const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
    const formData = new FormData();
    formData.append('task_id', taskId);

    const response = await fetch(`${apiPrefix}/general-agent/chat/stop`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${staffCode}`
        },
        body: formData
    });

    if (!response.ok) {
        throw new Error(`HTTP error! status: ${response.status}`);
    }
};
