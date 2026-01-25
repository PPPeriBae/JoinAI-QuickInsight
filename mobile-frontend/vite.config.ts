import path from 'path';
import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, '.', '');
  const isProduction = mode === 'prod';

  return {
    base: '/joinai/vibe-coding/quick-insight/',

    server: {
      port: 8090,
      host: '0.0.0.0',
      allowedHosts: true,
      proxy: {
        //测试环境：'http://10.188.33.201:8079', 生产环境：'http://10.188.33.186:8079'
        '/agentV2': {
          target: env.BACKEND_API_URL || 'http://10.188.33.186:8079',
          changeOrigin: true,
          secure: false,
        },
        //测试环境：'http://10.188.33.201:8079', 生产环境：'http://10.188.33.186:8079'
        '/joinai/vibe-coding/quick-insight/agentV2': {
          target: env.BACKEND_API_URL || 'http://10.188.33.186:8079',
          changeOrigin: true,
          secure: false,
          rewrite: (path) => path.replace(/^\/joinai\/vibe-coding\/quick-insight/, ''),
        },
        //测试环境：http://10.255.82.77:8080 ，生产环境：'http://10.255.82.78:8080'
        '/bap': {
          target: env.SSO_API_URL || 'http://10.255.82.78:8080',
          changeOrigin: true,
          secure: false,
        },
        // 代理中国移动资源文件（moaBridge.min.js 依赖），测试环境：'https://tj.moazq.chinamobile.com'，生产环境：'https://zj.moazq.chinamobile.com'
        '/resource': {
          target: env.MOA_BRIDGE || 'https://zj.moazq.chinamobile.com', 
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
      // 移除 legacy 插件 - 现代浏览器不需要（iOS 12+, Android 5+）

      // 🔧 修复 Script error：为所有脚本添加 crossorigin 属性
      {
        name: 'add-crossorigin',
        transformIndexHtml(html) {
          // 为所有 script 标签添加 crossorigin="anonymous"
          return html.replace(
            /<script\s+([^>]*?)>/gi,
            (match, attrs) => {
              // 如果已经有 crossorigin 属性，跳过
              if (/crossorigin/i.test(attrs)) {
                return match;
              }
              // 添加 crossorigin="anonymous"
              return `<script ${attrs} crossorigin="anonymous">`;
            }
          );
        },
      },
    ],

    resolve: {
      alias: {
        '@': path.resolve(__dirname, '.'),
      }
    },

    // ========== 关键优化：构建配置 ==========
    build: {
      target: 'es2015', // 现代浏览器目标
      minify: 'terser',
      terserOptions: {
        compress: {
          drop_console: isProduction, // 生产环境移除 console
          drop_debugger: true,
        },
      },

      // ========== 修复 Script error：启用 crossorigin ==========
      // Vite 会为动态导入的模块添加 crossorigin 属性
      modulePreload: {
        polyfill: true,
      },

      // 代码分割配置
      rollupOptions: {
        output: {
          // 手动分割 chunks
          manualChunks: {
            // React 核心库
            'react-vendor': ['react', 'react-dom'],

            // Markdown 相关（较大）
            'markdown': ['react-markdown', 'remark-gfm', 'unist-util-visit'],

            // 代码高亮（最大的依赖）
            'syntax-highlighter': ['react-syntax-highlighter'],

            // 图标库
            'icons': ['lucide-react', 'react-icons'],

            // 工具库
            'utils': ['html2canvas'],
          },

          // Chunk 文件命名
          chunkFileNames: 'assets/[name]-[hash].js',
          entryFileNames: 'assets/[name]-[hash].js',
          assetFileNames: 'assets/[name]-[hash].[ext]',
        },
      },

      // 增加 chunk 大小警告阈值（因为我们已经分割了）
      chunkSizeWarningLimit: 600, // KB

      // 启用 CSS 代码分割
      cssCodeSplit: true,
    },

    // 优化依赖预构建
    optimizeDeps: {
      include: [
        'react',
        'react-dom',
        'react-markdown',
        'lucide-react',
      ],
      exclude: [
        'vconsole', // 开发工具不预构建
      ],
    },
  };
});
