
export interface ReportGenerationOptions {
    model?: string;
    useSearch?: boolean;
    searchType?: 'ai' | 'web';
    prompt?: string;
}

export type ReportEventType =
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
    onEvent: (event: ReportEvent) => void
) => {
    const formData = new FormData();
    formData.append('query', query);
    if (options.model) formData.append('model', options.model);
    if (options.useSearch !== undefined) formData.append('use_search', String(options.useSearch));
    if (options.searchType) formData.append('search_type', options.searchType);
    if (options.prompt) formData.append('prompt', options.prompt);
    if (file) formData.append('file', file);

    try {
        const response = await fetch('/agentV2/general-agent/vibe-coding/backend/api/report/generate_v2', {
            method: 'POST',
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
                    }
                }
            }
        }
    } catch (error) {
        console.error('Report generation failed:', error);
        onEvent({ event: 'error', data: { message: String(error) } });
    }
};
