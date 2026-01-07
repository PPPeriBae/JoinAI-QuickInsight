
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
    console.log("sso认证校验ticket=", ticket);
    const normalizeCode = (code: any, length: number, fallback: string) => {
        if (code === null || code === undefined) return fallback;
        const str = String(code);
        return str.length >= length ? str : str.padStart(length, '0');
    };

    try {
        const env = import.meta.env.VITE_ENV || 'test';
        const clientId = import.meta.env.VITE_SSO_CLIENT_ID || 'uni_3410_JoinAI-QuickInsight';
        const appId = import.meta.env.VITE_SSO_APP_ID || '21940';
        let ssoUrl = '';
        let clientSecret = '';
        let appKey = '';
        if (env === 'test') {
            ssoUrl = import.meta.env.VITE_SSO_URL_TEST || '/bap/gw/rest/sso/common/ticket/auth/checkticket';
            clientSecret = import.meta.env.VITE_SSO_CLIENT_SECRET_TEST || 'secret_placeholder_test';
            appKey = import.meta.env.VITE_SSO_APP_KEY_TEST || 'app_key_placeholder_test';
            console.log("sso认证测试环境ssoUrl=", ssoUrl, ",clientSecret=", clientSecret, ",appKey=", appKey);
        } else {
            ssoUrl = import.meta.env.VITE_SSO_URL_PROD || '/bap/gw/rest/sso/common/ticket/auth/checkticket';
            clientSecret = import.meta.env.VITE_SSO_CLIENT_SECRET_PROD || 'secret_placeholder_prod';
            appKey = import.meta.env.VITE_SSO_APP_KEY_PROD || 'app_key_placeholder_prod';
            console.log("sso认证生产环境ssoUrl=", ssoUrl, ",clientSecret=", clientSecret, ",appKey=", appKey);
        }


        const payload = {
            ticket,
            clientId,
            clientSecret
        };

        const response = await fetch(ssoUrl, {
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
        //     respCode: '00000',
        //     respDesc: '成功',
        //     result: {
        //         resultCode: '000000',
        //         resultDesc: '成功',
        //         staffCode: 'STAFF_001',
        //         deputyNumber: 'DEPUTY_001',
        //         outputExt: JSON.stringify({ staffName: 'User A' })
        //     }
        // }            

        // {
        //     "resultCode": "000000",
        //     "resultDesc": "成功",
        //     "staffCode": "E0023017149",
        //     "deputyNumber": "zhaopeipei@js.cmcc",
        //     "outputExt": "{\"email\":\"zhaopeipei@js.chinamobile.com\",\"preferredMobile\":\"1000000001\",\"staffName\":\"赵培培\"}"
        // }


        console.log('[Auth] Raw SSO Response:', JSON.stringify(data));

        // Compatible parsing for both Nested (Standard) and Flat structures
        let isSystemOk = true;
        let businessCode = '';
        let staffCode = '';
        let deputyNumber = '';
        let name = '';

        if (data.respCode !== undefined) {
            // Standard format: { "respCode": "00000", "result": { ... } }
            const systemCode = normalizeCode(data.respCode, 5, '');
            isSystemOk = systemCode === '00000';

            const result = data.result || {};
            businessCode = normalizeCode(result.resultCode, 6, '');
            staffCode = result.staffCode;
            deputyNumber = result.deputyNumber;

            if (result.outputExt) {
                try {
                    const ext = typeof result.outputExt === 'string' ? JSON.parse(result.outputExt) : result.outputExt;
                    if (ext.staffName) name = ext.staffName;
                } catch (e) { }
            }
        } else {
            // Flat format: { "resultCode": "000000", ... }
            businessCode = normalizeCode(data.resultCode, 6, '');
            staffCode = data.staffCode;
            deputyNumber = data.deputyNumber;

            if (data.outputExt) {
                try {
                    const ext = typeof data.outputExt === 'string' ? JSON.parse(data.outputExt) : data.outputExt;
                    if (ext.staffName) name = ext.staffName;
                } catch (e) { }
            }
        }

        const isBusinessOk = businessCode === '000000';
        if (!name) name = staffCode;

        if (isSystemOk && isBusinessOk && staffCode) {
            return {
                success: true,
                user: {
                    name: name,
                    staffCode,
                    deputyNumber
                }
            };
        }

        return {
            success: false,
            error: data.resultDesc || data.respDesc || `SSO Verification Failed (${businessCode})`
        };
    } catch (error) {
        console.error('Ticket verification failed:', error);
        return {
            success: false,
            error: String(error)
        };
    }
};
