
interface AuthResponse {
    success: boolean;
    user?: {
        name?: string;
        staffCode: string;
        deputyNumber?: string;
    };
    error?: string;
}

export const verifyTicket = async (ticket: string): Promise<AuthResponse> => {
    const normalizeCode = (code: any, length: number, fallback: string) => {
        if (code === null || code === undefined) return fallback;
        const str = String(code);
        return str.length >= length ? str : str.padStart(length, '0');
    };

    try {
        const clientId = import.meta.env.VITE_SSO_CLIENT_ID || 'uni_juzhi_oa';
        const clientSecret = import.meta.env.VITE_SSO_CLIENT_SECRET || 'secret_placeholder';

        const payload = {
            ticket,
            clientId,
            clientSecret
        };

        const response = await fetch('/agentV2/general-agent/login/sso/verify', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();

        // 接口文档格式：
        // {
        //   "instanceId":"",
        //   "respCode":"00000",
        //   "respDesc":"成功",
        //   "result":{ "resultCode":"000000","resultDesc":"成功","staffCode":"STAFF0001","deputyNumber":"" }
        // }
        const systemCode = normalizeCode(data.respCode, 5, '');
        const result = data.result || {};
        const businessCode = normalizeCode(result.resultCode, 6, '');
        const staffCode = result.staffCode;
        const deputyNumber = result.deputyNumber;

        const isSystemOk = systemCode === '00000';
        const isBusinessOk = businessCode === '000000';

        if (isSystemOk && isBusinessOk && staffCode) {
            return {
                success: true,
                user: {
                    name: staffCode,
                    staffCode,
                    deputyNumber
                }
            };
        }

        return {
            success: false,
            error: result.resultDesc || data.respDesc || `SSO Verification Failed (${businessCode || systemCode || 'unknown'})`
        };
    } catch (error) {
        console.error('Ticket verification failed:', error);
        return {
            success: false,
            error: String(error)
        };
    }
};
