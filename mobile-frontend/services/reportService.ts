

import { getRuntimeConfig } from '../src/utils/runtimeConfig';

export interface ReportGenerationOptions {
    model?: string;
    useSearch?: boolean; // Kept for interface compatibility, maybe unused in new API or mapped to metadata
    searchType?: 'ai' | 'web';
    prompt?: string;
}

export type ReportEventType =
    | 'init'
    | 'search_start'
    | 'search_done'
    | 'generate_start'
    | 'content'
    | 'image_ready'
    | 'done'
    | 'error';

export interface ReportEvent {
    event: ReportEventType;
    data: any;
}

export const generateReport = async (
    query: string,
    file: File | null,
    options: ReportGenerationOptions = {},
    ticket: string,
    onEvent: (event: ReportEvent) => void
) => {
    const formData = new FormData();
    formData.append('query', query);
    formData.append('mode', 'report');
    formData.append('model', options.model || 'qwen-max');
    formData.append('message_id', Date.now().toString());

    // If we need to pass extra config, we might need a metadata field, 
    // but the doc only shows metadata for deepinsight. 
    // We will stick to the basic fields for now.

    if (file) formData.append('file', file);

    try { 
        const runtimeConfig = getRuntimeConfig();
        const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
        const response = await fetch(`${apiPrefix}/general-agent/chat`, {
            method: 'POST',
            headers: {
                'Authorization': `Bearer ${ticket}`
            },
            body: formData,
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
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
                const eventMatch = line.match(/^event: (.*?)\ndata: (.*)/s);
                if (eventMatch) {
                    const eventType = eventMatch[1].trim() as ReportEventType;
                    try {
                        const data = JSON.parse(eventMatch[2].trim());
                        onEvent({ event: eventType, data });
                    } catch (e) {
                        console.error('Error parsing SSE json data:', e);
                        // In case of error but we want to show raw text? 
                        // Usually backend sends valid JSON.
                    }
                }
            }
        }
    } catch (error) {
        console.error('Report generation failed:', error);
        onEvent({ event: 'error', data: { message: String(error) } });
    }
};
