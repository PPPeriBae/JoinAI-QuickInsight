export const getRuntimeConfig = () => {
  if (typeof window === 'undefined') {
    return {};
  }

  const runtimeConfig = (window as any).__RUNTIME_CONFIG__ || {};
  
  return {
    VITE_ENV: runtimeConfig.VITE_ENV || import.meta.env.VITE_ENV || 'test',
    VITE_SSO_CLIENT_ID: runtimeConfig.VITE_SSO_CLIENT_ID || import.meta.env.VITE_SSO_CLIENT_ID || '',
    VITE_SSO_APP_ID: runtimeConfig.VITE_SSO_APP_ID || import.meta.env.VITE_SSO_APP_ID || '',
    VITE_SSO_URL_TEST: runtimeConfig.VITE_SSO_URL_TEST || import.meta.env.VITE_SSO_URL_TEST || '',
    VITE_SSO_URL_PROD: runtimeConfig.VITE_SSO_URL_PROD || import.meta.env.VITE_SSO_URL_PROD || '',
    VITE_TOKEN_URL_TEST: runtimeConfig.VITE_TOKEN_URL_TEST || import.meta.env.VITE_TOKEN_URL_TEST || '',
    VITE_TOKEN_URL_PROD: runtimeConfig.VITE_TOKEN_URL_PROD || import.meta.env.VITE_TOKEN_URL_PROD || '',
    VITE_SSO_CLIENT_SECRET_TEST: runtimeConfig.VITE_SSO_CLIENT_SECRET_TEST || import.meta.env.VITE_SSO_CLIENT_SECRET_TEST || '',
    VITE_SSO_CLIENT_SECRET_PROD: runtimeConfig.VITE_SSO_CLIENT_SECRET_PROD || import.meta.env.VITE_SSO_CLIENT_SECRET_PROD || '',
    VITE_SSO_APP_KEY_TEST: runtimeConfig.VITE_SSO_APP_KEY_TEST || import.meta.env.VITE_SSO_APP_KEY_TEST || '',
    VITE_SSO_APP_KEY_PROD: runtimeConfig.VITE_SSO_APP_KEY_PROD || import.meta.env.VITE_SSO_APP_KEY_PROD || '',
    VITE_API_PREFIX: runtimeConfig.VITE_API_PREFIX || import.meta.env.VITE_API_PREFIX || '/joinai/vibe-coding/quick-insight/agentV2',
  };
};

export const getEnvConfig = () => {
  const runtimeConfig = getRuntimeConfig();
  const env = runtimeConfig.VITE_ENV || 'test';
  console.log("当前环境模式：", env);
  return {
    env,
    ssoClientId: runtimeConfig.VITE_SSO_CLIENT_ID || 'uni_3410_JoinAI-QuickInsight',
    ssoAppId: runtimeConfig.VITE_SSO_APP_ID || '21940',
    ssoUrl: env === 'test' 
      ? (runtimeConfig.VITE_SSO_URL_TEST || '/bap/gw/rest/sso/common/ticket/auth/checkticket')
      : (runtimeConfig.VITE_SSO_URL_PROD || '/bap/gw/rest/sso/common/ticket/auth/checkticket'),
    tokenUrl: env === 'test'
      ? (runtimeConfig.VITE_TOKEN_URL_TEST || '/bap/gw/aopoauth/oauth/token')
      : (runtimeConfig.VITE_TOKEN_URL_PROD || '/bap/gw/aopoauth/oauth/token'),
    clientSecret: env === 'test'
      ? (runtimeConfig.VITE_SSO_CLIENT_SECRET_TEST || 'secret_placeholder_test')
      : (runtimeConfig.VITE_SSO_CLIENT_SECRET_PROD || 'secret_placeholder_prod'),
    appKey: env === 'test'
      ? (runtimeConfig.VITE_SSO_APP_KEY_TEST || 'app_key_placeholder_test')
      : (runtimeConfig.VITE_SSO_APP_KEY_PROD || 'app_key_placeholder_prod'),
  };
};
