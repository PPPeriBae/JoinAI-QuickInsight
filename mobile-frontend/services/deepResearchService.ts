import { ApiResponse, Project, StartRequest } from '../types';
import { getRuntimeConfig } from '../src/utils/runtimeConfig';


interface StartOptions {
    staffCode: string;
    messageId: string;
    model: string;
    file?: File | null;
}

interface ApiEnvelope<T> {
    code: number | string;
    message: string;
    data?: T;
}

export const startProject = async (
    request: StartRequest,
    options: StartOptions
): Promise<Project> => {
    if (!options.staffCode) {
        throw new Error('Missing staffCode for deepinsight request');
    }

    const formData = new FormData();
    formData.append('query', request.goal);
    formData.append('mode', 'deepinsight');
    formData.append('model', options.model);
    formData.append('message_id', options.messageId);
    formData.append('metadata', JSON.stringify(request));

    if (options.file) {
        formData.append('file', options.file);
    }
    const runtimeConfig = getRuntimeConfig();
    const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
    const response = await fetch(`${apiPrefix}/general-agent/chat`, {
        method: 'POST',
        headers: {
            'Authorization': `Bearer ${options.staffCode}`
        },
        body: formData,
    });

    if (!response.ok) {
        let errorMsg = `HTTP error! status: ${response.status}`;
        try {
            const errorData = await response.json();
            //if (errorData.detail) errorMsg += `: ${errorData.detail}`;
            //优先使用 message 字段（后端标准格式），其次使用 detail 字段（FastAPI 默认格式）
            if (errorData.message) {
                errorMsg = errorData.message;
            } else if (errorData.detail) {
                errorMsg += `: ${errorData.detail}`;
            }
        } catch (e) {
            // Ignore json parse error
        }
        throw new Error(errorMsg);
    }

    const resData = await response.json() as ApiEnvelope<{ project: Project }>;
    if (resData.code !== 0 && resData.code !== '0' && resData.code !== '000000') {
        throw new Error(resData.message || 'Failed to start deepinsight project');
    }

    if (!resData.data?.project?.id) {
        throw new Error('Missing project.id in deepinsight response');
    }

    return resData.data.project;
};

export const fetchProjectData = async (projectId: string, staffCode: string): Promise<ApiResponse> => {
    if (!staffCode) {
        throw new Error('Missing staffCode for deepinsight query');
    }
    console.log('查询项目数据:', projectId);
    const runtimeConfig = getRuntimeConfig();
    const apiPrefix = runtimeConfig.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2';
    const response = await fetch(`${apiPrefix}/general-agent/deepinsight/projects?project_id=${encodeURIComponent(projectId)}`, {
        method: 'GET',
        headers: {
            'Authorization': `Bearer ${staffCode}`
        },
    });

    if (!response.ok) {
        let errorMsg = `HTTP error! status: ${response.status}`;
        try {
            const errorData = await response.json();
            //if (errorData.message) errorMsg += `: ${errorData.message}`;
            // 优先使用 message 字段（后端标准格式），其次使用 detail 字段（FastAPI 默认格式）
            if (errorData.message) {
                errorMsg = errorData.message;
            } else if (errorData.detail) {
                errorMsg += `: ${errorData.detail}`;
            }
        } catch (e) {
            // Ignore json parse error
        }
        throw new Error(errorMsg);
    }

    const resData = await response.json() as ApiEnvelope<ApiResponse>;
    if (resData.code !== 0 && resData.code !== '0' && resData.code !== '000000') {
        throw new Error(resData.message || 'Failed to fetch deepinsight project');
    }

    if (!resData.data) {
        throw new Error('Missing project data in deepinsight response');
    }

    return resData.data;
};
