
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
        // Business Params (clientId)
        const clientId = import.meta.env.VITE_SSO_CLIENT_ID || 'uni_3410_JoinAI-QuickInsight';
        // System Params (appId) & OAuth (app_id)
        const appId = import.meta.env.VITE_SSO_APP_ID || '21940';

        let ssoUrl = '';
        let tokenUrl = '';
        let clientSecret = '';
        let appKey = '';

        if (env === 'test') {
            ssoUrl = import.meta.env.VITE_SSO_URL_TEST || '/bap/gw/rest/sso/common/ticket/auth/checkticket';
            tokenUrl = import.meta.env.VITE_TOKEN_URL_TEST || '/bap/gw/aopoauth/oauth/token';
            clientSecret = import.meta.env.VITE_SSO_CLIENT_SECRET_TEST || 'secret_placeholder_test';
            appKey = import.meta.env.VITE_SSO_APP_KEY_TEST || 'app_key_placeholder_test';
        } else {
            ssoUrl = import.meta.env.VITE_SSO_URL_PROD || '/bap/gw/rest/sso/common/ticket/auth/checkticket';
            tokenUrl = import.meta.env.VITE_TOKEN_URL_PROD || '/bap/gw/aopoauth/oauth/token';
            clientSecret = import.meta.env.VITE_SSO_CLIENT_SECRET_PROD || 'secret_placeholder_prod';
            appKey = import.meta.env.VITE_SSO_APP_KEY_PROD || 'app_key_placeholder_prod';
        }

        // 1. Try to get AccessToken from Cookie
        // const getCookie = (name: string) => {
        //     if (typeof document === 'undefined') return '';
        //     const value = `; ${document.cookie}`;
        //     const parts = value.split(`; ${name}=`);
        //     if (parts.length === 2) return parts.pop()?.split(';').shift() || '';
        //     return '';
        // };

        // let accessToken = getCookie('MOAAppToken') || '';
        // console.log('[Auth] AccessToken from Cookie:', accessToken ? '***' : 'empty');

        let accessToken = '';
        // 2. If no Cookie, Fetch Access Token from API
        if (!accessToken) {
            const fetchAccessToken = async (): Promise<string> => {
                const params = new URLSearchParams({
                    grant_type: 'client_credentials',
                    app_id: appId,
                    app_key: appKey
                });
                // Note: tokenUrl is relative, ensuring it goes through proxy (dev) or nginx (prod)
                // Target: http://uampuat.hq.cmcc:8080/bap/gw/aopoauth/oauth/token
                const fullTokenUrl = `${tokenUrl}?${params.toString()}`;
                console.log('[Auth] Fetching Access Token from:', fullTokenUrl);

                const res = await fetch(fullTokenUrl, { method: 'POST' });
                if (!res.ok) {
                    console.error(`[Auth] OAuth failed: ${res.status}`);
                    throw new Error(`Failed to fetch access token: ${res.status}`);
                }
                const data = await res.json();
                if (data.access_token) return data.access_token;
                if (data.accessToken) return data.accessToken;
                return '';
            };

            try {
                accessToken = await fetchAccessToken();
                console.log('[Auth] Fetched AccessToken from API:', accessToken ? '***' : 'empty');
            } catch (e) {
                console.error('[Auth] Token fetch error:', e);
            }
        }

        // 2. Verify Ticket
        // Helper to generate yyyyMMddHHmmss
        const getTimestamp = () => {
            const now = new Date();
            const pad = (n: number) => n.toString().padStart(2, '0');
            return `${now.getFullYear()}${pad(now.getMonth() + 1)}${pad(now.getDate())}${pad(now.getHours())}${pad(now.getMinutes())}${pad(now.getSeconds())}`;
        };

        const timestamp = getTimestamp();
        const busiSerial = Array.from({ length: 32 }, () => Math.floor(Math.random() * 16).toString(16)).join('');

        const systemParams: Record<string, string> = {
            method: 'M_ABILITY_UNIUSER_200000021',
            format: 'json',
            appId: appId,
            version: 'V1.0',
            accessToken: accessToken,
            sign: 'placeholder_sign',
            timestamp: timestamp,
            busiSerial: busiSerial
        };

        const businessParams = {
            ticket: ticket,
            clientId: clientId,
            clientSecret: clientSecret,
        };

        // Construct Request
        // System params in URL, Business params in Body
        const queryString = new URLSearchParams(systemParams).toString();
        const fullUrl = `${ssoUrl}?${queryString}`;

        console.log('[Auth] Verify URL:', ssoUrl);
        console.log('[Auth] Business Params:', JSON.stringify(businessParams));

        const response = await fetch(fullUrl, {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json;charset=UTF-8'
            },
            body: JSON.stringify(businessParams)
        });

        if (!response.ok) {
            throw new Error(`HTTP error! status: ${response.status}`);
        }

        const data = await response.json();
        console.log('[Auth] Raw SSO Response:', JSON.stringify(data));

        // Result Parsing (Compatible with Nested/Flat)
        let isSystemOk = true;
        let businessCode = '';
        let staffCode = '';
        let deputyNumber = '';
        let name = '';

        if (data.respCode !== undefined) {
            // Standard format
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
            // Flat format fallback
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
