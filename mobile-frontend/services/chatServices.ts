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

        // Transform DeepInsight project_data to researchState for frontend compatibility
        if (msg.mode === 'deepinsight' && msg.metadata?.project_data) {
            meta.researchState = msg.metadata.project_data;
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

        return {
            id: msg.message_id || msg.id || String(timestamp),
            role,
            content,
            mode: msg.mode,
            timestamp: timestamp,
            meta: meta
        };
    });
};

export const stopChatRequest = async (messageId: string, staffCode: string) => {
    if (!staffCode) {
        throw new Error('Missing staffCode for stop request');
    }

    const runtimeConfig = getRuntimeConfig();
    const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
    const response = await fetch(`${apiPrefix}/general-agent/chat/stop`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${staffCode}`,
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ message_id: messageId })
    });

    if (!response.ok) {
        let errorMsg = `HTTP error! status: ${response.status}`;
        try {
            const errorData = await response.json();
            if (errorData.message) errorMsg += `: ${errorData.message}`;
        } catch {
            // ignore
        }
        throw new Error(errorMsg);
    }

    return response.json();
};
