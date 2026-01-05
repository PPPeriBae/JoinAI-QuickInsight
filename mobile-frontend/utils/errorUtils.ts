/**
 * Core Principles & Classification Standards for Error Handling
 * 
 * Categories:
 * (1) Interface Call Failure (10)
 * (2) Business Rule Limitation (20)
 * (3) Data Exception (30)
 * (4) Intent Recognition Exception (40)
 * (5) System Level Failure (50)
 * (6) User Operation Interruption (60)
 */

export interface ErrorConfig {
    code: string;
    userMessage: string;
    actionLabel?: string;
    actionType?: 'retry' | 'refresh' | 'contact' | 'none';
}

export const ERROR_MESSAGES: Record<string, ErrorConfig> = {
    // Category 1: Interface Call Failure
    'TIMEOUT': {
        code: 'E10001',
        userMessage: '抱歉，当前服务响应超时，建议您稍后重试。',
        actionLabel: '重试',
        actionType: 'retry'
    },
    'NETWORK_ERROR': {
        code: 'E10002',
        userMessage: '系统暂时无法处理该请求，请检查您的网络连接后重新尝试。',
        actionLabel: '重试',
        actionType: 'retry'
    },
    'SERVICE_BUSY': {
        code: 'E10003',
        userMessage: '服务繁忙，正在为您全力重新连接，请保持网络通畅。',
        actionType: 'none'
    },

    // Category 2: Business Rule Limitation
    'PERMISSION_DENIED': {
        code: 'E20001',
        userMessage: '抱歉，您暂时无法使用此功能。请确认您的权限，就可以开启「快速生成」或「深度分析」之旅啦！',
        actionLabel: '联系客服',
        actionType: 'contact'
    },
    'VERSION_LOW': {
        code: 'E20002',
        userMessage: '您的客户端版本较旧，为了完美体验「深度分析」的图文报告，建议您立即升级。',
        actionLabel: '立即升级',
        actionType: 'none'
    },

    // Category 3: Data Exception
    'DATA_MISSING': {
        code: 'E30001',
        userMessage: '聚智小助手没有搜索到相关内容。建议您优化关键词，再次尝试「快速生成」或「深度分析」！',
        actionType: 'retry'
    },

    // Category 4: Intent Recognition
    'INTENT_UNKNOWN': {
        code: 'E40001',
        userMessage: '聚智小助手没太理解。您可以直接告诉我您感兴趣的话题，我将为您提供「快速生成」核心要点或「深度分析」完整报告！',
        actionType: 'none'
    },

    // Category 5: System Faults
    'SYSTEM_ERROR': {
        code: 'E50001',
        userMessage: '系统正在紧急维护，技术团队已介入处理，请您耐心等待。',
        actionType: 'none'
    },
    'CONFIG_ERROR': {
        code: 'E50002',
        userMessage: '检测到系统配置异常，故障码已自动上报，请稍后重试。',
        actionType: 'none'
    },

    // Custom for SSL/Search
    'SEARCH_FAILED': {
        code: 'E10002', // Map to network error
        userMessage: '资料搜索服务暂时无法响应，请检查网络或稍后重试。',
        actionType: 'retry'
    }
};

/**
 * Maps raw backend error messages to friendly user messages.
 */
export function getFriendlyErrorMessage(rawMessage: string): string {
    if (!rawMessage) return '遇到了一点小问题，请稍后重试。';

    const normalizedMsg = rawMessage.toLowerCase();

    // 1. Check for SSL/TLS errors (Specific user request)
    if (normalizedMsg.includes('tls/ssl connection has been closed') ||
        normalizedMsg.includes('ssl') ||
        normalizedMsg.includes('handshake operation timed out') ||
        normalizedMsg.includes('connection has been closed')) {
        return ERROR_MESSAGES['NETWORK_ERROR'].userMessage;
    }

    // 2. Check for Timeout
    if (normalizedMsg.includes('timeout') || normalizedMsg.includes('timed out')) {
        return ERROR_MESSAGES['TIMEOUT'].userMessage;
    }

    // 3. Check for specific search failures
    if (normalizedMsg.includes('search failed') || normalizedMsg.includes('搜索失败')) {
        // If it contains more specific info, usage might be better, but general failure:
        return ERROR_MESSAGES['SEARCH_FAILED'].userMessage;
    }

    // 4. Intent/Scope (Example)
    if (normalizedMsg.includes('permission') || normalizedMsg.includes('unauthorized')) {
        return ERROR_MESSAGES['PERMISSION_DENIED'].userMessage;
    }

    // 5. Bad Gateway (DeepInsight or specific service)
    if (normalizedMsg.includes('500') || normalizedMsg.includes('502') || normalizedMsg.includes('503') || normalizedMsg.includes('504')) {
        return '深度分析服务暂时不可用，请稍后重试或先尝试「快速生成」模式。';
    }

    // Default: Return the raw message if it's short and readable, otherwise generic?
    // User principle: "Convert error code to actionable suggestion"
    // If we don't recognize it, it's safer to show "System Error" or "Unknown Error" to regular users?
    // But currently, let's return raw message prepended with a friendly opening if possible,
    // OR just return a generic system error message.
    // For now, let's keep it safe and return the raw message but maybe look at length.

    // Actually, strict adherence to user principles says "Avoid negative words".
    // "Failed" -> "Not successful yet".

    return rawMessage; // Fallback
}
