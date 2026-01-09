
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
            console.log("sso认证测试环境ssoUrl=", ssoUrl,);
        } else {
            ssoUrl = import.meta.env.VITE_SSO_URL_PROD || '/bap/gw/rest/sso/common/ticket/auth/checkticket';
            clientSecret = import.meta.env.VITE_SSO_CLIENT_SECRET_PROD || 'secret_placeholder_prod';
            appKey = import.meta.env.VITE_SSO_APP_KEY_PROD || 'app_key_placeholder_prod';
            console.log("sso认证生产环境ssoUrl=", ssoUrl,);
        }

        // Helper to generate yyyyMMddHHmmss
        const getTimestamp = () => {
            const now = new Date();
            const pad = (n: number) => n.toString().padStart(2, '0');
            return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
        };

        const timestamp = getTimestamp();
        // Generate random 32-char busiSerial
        const busiSerial = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

        // System Parameters (Header/Query)
        // Usually BAP Gateway takes these as Query Parameters


        // Business Parameters (Body)
        const businessParams = {
            ticket: ticket,
            clientId: clientId,
            clientSecret: clientSecret,
            // Optional fields
            // ip: '', 
            // pageSize: 10,
            // currentPage: 1
        };
        // Helper to get cookie by name
        const getCookie = (name: string) => {
            if (typeof document === 'undefined') return '';
            const value = `; ${document.cookie}`;
            const parts = value.split(`; ${name}=`);
            if (parts.length === 2) return parts.pop()?.split(';').shift() || '';
            return '';
        };

        const accessToken = getCookie('MOAAppToken') || '';
        console.log('[Auth] Retrieved AccessToken from cookie:', accessToken ? '***' : 'empty');

        const systemParams: Record<string, string> = {
            method: 'M_ABILITY_UNIUSER_200000021',
            format: JSON.stringify(businessParams),
            appId: appId,
            version: '1.0.0', // Default version
            accessToken: accessToken, // OAuth token from Cookie
            sign: 'placeholder_sign', // TODO: Implement MD5 signature if required (appKey + sorted params)
            timestamp: timestamp,
            busiSerial: busiSerial
        };

        // Construct Query String
        console.log('[Auth] Request URL:', ssoUrl);
        console.log('[Auth] Request Body:', JSON.stringify(systemParams));

        const response = await fetch(ssoUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json;charset=UTF-8'
            },
            body: JSON.stringify(systemParams)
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
