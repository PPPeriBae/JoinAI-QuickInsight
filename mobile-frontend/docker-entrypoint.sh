#!/bin/sh

# 运行时配置注入脚本
# 在容器启动时执行，将环境变量注入到静态文件中

set -e

echo "[Config] 开始注入运行时配置..."

# 配置文件路径
CONFIG_FILE="/usr/share/nginx/html/joinai/vibe-coding/quick-insight/config.js"
CONFIG_FILE_GZ="${CONFIG_FILE}.gz"

# 从环境变量生成配置
cat > "${CONFIG_FILE}" << 'EOFCONFIG'
window.__RUNTIME_CONFIG__ = {
EOFCONFIG

# 添加各个配置项
if [ -n "${VITE_ENV}" ]; then
    echo "  VITE_ENV: '${VITE_ENV}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_SSO_CLIENT_ID}" ]; then
    echo "  VITE_SSO_CLIENT_ID: '${VITE_SSO_CLIENT_ID}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_SSO_APP_ID}" ]; then
    echo "  VITE_SSO_APP_ID: '${VITE_SSO_APP_ID}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_SSO_URL_TEST}" ]; then
    echo "  VITE_SSO_URL_TEST: '${VITE_SSO_URL_TEST}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_SSO_URL_PROD}" ]; then
    echo "  VITE_SSO_URL_PROD: '${VITE_SSO_URL_PROD}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_TOKEN_URL_TEST}" ]; then
    echo "  VITE_TOKEN_URL_TEST: '${VITE_TOKEN_URL_TEST}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_TOKEN_URL_PROD}" ]; then
    echo "  VITE_TOKEN_URL_PROD: '${VITE_TOKEN_URL_PROD}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_SSO_CLIENT_SECRET_TEST}" ]; then
    echo "  VITE_SSO_CLIENT_SECRET_TEST: '${VITE_SSO_CLIENT_SECRET_TEST}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_SSO_CLIENT_SECRET_PROD}" ]; then
    echo "  VITE_SSO_CLIENT_SECRET_PROD: '${VITE_SSO_CLIENT_SECRET_PROD}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_SSO_APP_KEY_TEST}" ]; then
    echo "  VITE_SSO_APP_KEY_TEST: '${VITE_SSO_APP_KEY_TEST}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_SSO_APP_KEY_PROD}" ]; then
    echo "  VITE_SSO_APP_KEY_PROD: '${VITE_SSO_APP_KEY_PROD}'," >> "${CONFIG_FILE}"
fi

if [ -n "${VITE_API_PREFIX}" ]; then
    echo "  VITE_API_PREFIX: '${VITE_API_PREFIX}'," >> "${CONFIG_FILE}"
fi

cat >> "${CONFIG_FILE}" << 'EOFCONFIG'
};
EOFCONFIG

echo "[Config] 配置文件已生成: ${CONFIG_FILE}"

# 显示注入的配置（隐藏敏感信息）
echo "[Config] 已注入配置项:"
if [ -n "${VITE_ENV}" ]; then
    echo "  - VITE_ENV: ${VITE_ENV}"
fi
if [ -n "${VITE_SSO_CLIENT_ID}" ]; then
    echo "  - VITE_SSO_CLIENT_ID: ${VITE_SSO_CLIENT_ID}"
fi
if [ -n "${VITE_SSO_APP_ID}" ]; then
    echo "  - VITE_SSO_APP_ID: ${VITE_SSO_APP_ID}"
fi
if [ -n "${VITE_SSO_URL_TEST}" ]; then
    echo "  - VITE_SSO_URL_TEST: ${VITE_SSO_URL_TEST}"
fi
if [ -n "${VITE_SSO_URL_PROD}" ]; then
    echo "  - VITE_SSO_URL_PROD: ${VITE_SSO_URL_PROD}"
fi
if [ -n "${VITE_TOKEN_URL_TEST}" ]; then
    echo "  - VITE_TOKEN_URL_TEST: ${VITE_TOKEN_URL_TEST}"
fi
if [ -n "${VITE_TOKEN_URL_PROD}" ]; then
    echo "  - VITE_TOKEN_URL_PROD: ${VITE_TOKEN_URL_PROD}"
fi

echo "[Config] 配置注入完成"

# 处理 nginx 配置文件中的环境变量
echo "[Config] 处理 nginx 配置文件..."

# 从完整URL中提取 host:port
BACKEND_API_URL=${BACKEND_API_URL:-http://joinai-v5-backend-offline:8079}
SSO_API_URL=${SSO_API_URL:-http://10.255.82.77:8080}

# 移除 http:// 或 https:// 前缀，只保留 host:port
BACKEND_UPSTREAM=$(echo "$BACKEND_API_URL" | sed 's|^https\?://||')
SSO_UPSTREAM=$(echo "$SSO_API_URL" | sed 's|^https\?://||')

echo "[Config] 后端配置:"
echo "  - BACKEND_API_URL: ${BACKEND_API_URL}"
echo "  - BACKEND_UPSTREAM: ${BACKEND_UPSTREAM}"
echo "  - SSO_API_URL: ${SSO_API_URL}"
echo "  - SSO_UPSTREAM: ${SSO_UPSTREAM}"

# 使用 envsubst 替换 nginx 配置中的环境变量
if [ -f /etc/nginx/nginx.conf ]; then
    echo "[Config] 替换 nginx 配置文件中的环境变量..."
    export BACKEND_UPSTREAM SSO_UPSTREAM
    envsubst '${BACKEND_UPSTREAM} ${SSO_UPSTREAM}' < /etc/nginx/nginx.conf > /etc/nginx/nginx.conf.tmp
    mv /etc/nginx/nginx.conf.tmp /etc/nginx/nginx.conf
    echo "[Config] nginx 配置文件处理完成"
fi

# 启动 nginx
echo "[Config] 启动 nginx..."
exec nginx -g "daemon off;"
