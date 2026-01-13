import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';
import legacy from '@vitejs/plugin-legacy';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  return {
    base: '/joinai/vibe-coding/quick-insight/',
    server: {
      port: 8090,
      host: '0.0.0.0',
      allowedHosts: true,
      proxy: {
        '/agentV2': {
          target: env.BACKEND_API_URL || 'http://10.188.33.201:8079',
          changeOrigin: true,
          secure: false,
        },
        '/joinai/vibe-coding/quick-insight/agentV2': {
          target: env.BACKEND_API_URL || 'http://10.188.33.201:8079',
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/joinai\/vibe-coding\/quick-insight/, ''),
        },
        '/bap': {
          target: env.SSO_API_URL_TEST || 'http://10.255.82.77:8080',
          changeOrigin: true,
          secure: false,
        }
      },
      watch: {
        usePolling: process.env.CHOKIDAR_USEPOLLING === 'true',
        interval: parseInt(process.env.CHOKIDAR_INTERVAL || '100'),
      },
      // hmr: {
      //   overlay: false, // 禁止全屏报错遮罩，防止这玩意自己崩了
      // },
    },
    plugins: [
      react(),
      legacy({
        targets: ['defaults', 'not IE 11'],
        additionalLegacyPolyfills: ['regenerator-runtime/runtime']
      })
    ],
    define: {
      'process.env.API_KEY': JSON.stringify(env.GEMINI_API_KEY),
      'process.env.GEMINI_API_KEY': JSON.stringify(env.GEMINI_API_KEY)
    },
    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    }
  };
});
