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
          target: env.BACKEND_API_URL || 'http://localhost:8079',
          changeOrigin: true,
          secure: false,
        },
        '/bap': {
          target: 'http://10.255.82.77:8080',
          changeOrigin: true,
          secure: false,
        }
      },
      watch: {
        usePolling: process.env.CHOKIDAR_USEPOLLING === 'true',
        interval: parseInt(process.env.CHOKIDAR_INTERVAL || '100'),
      },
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
