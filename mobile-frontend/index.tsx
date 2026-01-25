// ========== 优先加载错误监控（必须在最前面）==========
import './src/utils/errorMonitor';

import $ from 'jquery';
// @ts-ignore
window.jQuery = window.$ = $;
import ReactDOM from 'react-dom/client';
import App from './App';
import './index.css';
import { getRuntimeConfig } from './src/utils/runtimeConfig';

const markJsLoaded = () => {
  if (typeof window === 'undefined') return;
  const markerId = '__js_loaded_marker__';
  if (document.getElementById(markerId)) return;

  const marker = document.createElement('div');
  marker.id = markerId;
  marker.textContent = 'JS LOADED';
  marker.style.position = 'fixed';
  marker.style.bottom = '8px';
  marker.style.right = '8px';
  marker.style.zIndex = '2147483647';
  marker.style.background = '#10b981';
  marker.style.color = '#ffffff';
  marker.style.padding = '4px 8px';
  marker.style.borderRadius = '6px';
  marker.style.fontSize = '10px';
  marker.style.fontFamily = 'Menlo, Consolas, monospace';
  marker.style.boxShadow = '0 2px 8px rgba(0,0,0,0.2)';
  marker.style.opacity = '0.9';

  document.body.appendChild(marker);
};

// if (document.readyState === 'loading') {
//   window.addEventListener('DOMContentLoaded', markJsLoaded);
// } else {
//   markJsLoaded();
// }

const initVConsole = async () => {
  if (typeof window === 'undefined') return;
  if ((window as any).__vconsole) return;
  const mod = await import('vconsole');
  const VConsoleCtor =
    (window as any).VConsole ??
    (mod as any).default?.VConsole ??
    (mod as any).default?.default ??
    (mod as any).default ??
    (mod as any).VConsole ??
    mod;
  if (typeof VConsoleCtor !== 'function') return;
  (window as any).__vconsole = new VConsoleCtor();
};

const attachGlobalErrorOverlay = () => {
  if (typeof window === 'undefined') return;
  if ((window as any).__globalErrorOverlay) return;

  const overlay = document.createElement('div');
  overlay.style.position = 'fixed';
  overlay.style.top = '0';
  overlay.style.left = '0';
  overlay.style.right = '0';
  overlay.style.zIndex = '2147483647';
  overlay.style.background = 'rgba(0, 0, 0, 0.85)';
  overlay.style.color = '#fff';
  overlay.style.padding = '12px 16px';
  overlay.style.fontSize = '12px';
  overlay.style.fontFamily = 'Menlo, Consolas, monospace';
  overlay.style.whiteSpace = 'pre-wrap';
  overlay.style.display = 'none';

  const title = document.createElement('div');
  title.textContent = 'JS Error';
  title.style.fontWeight = '600';
  title.style.marginBottom = '6px';

  const body = document.createElement('div');
  body.textContent = '';

  overlay.appendChild(title);
  overlay.appendChild(body);
  document.body.appendChild(overlay);

  const show = (text: string) => {
    body.textContent = text;
    overlay.style.display = 'block';
  };

  window.addEventListener('error', (event) => {
    const err = event.error;
    const message = err?.stack || err?.message || event.message || 'Unknown error';
    show(message);
  });

  window.addEventListener('unhandledrejection', (event) => {
    const reason = event.reason;
    const message = reason?.stack || reason?.message || String(reason || 'Unknown rejection');
    show(message);
  });

  (window as any).__globalErrorOverlay = true;
};

// if (document.readyState === 'loading') {
//   window.addEventListener('DOMContentLoaded', attachGlobalErrorOverlay);
// } else {
//   attachGlobalErrorOverlay();
// }

if (typeof window !== 'undefined') {
  // 只在 dev 或 test 环境下初始化 VConsole，prod 环境不显示
  const runtimeConfig = getRuntimeConfig();
  const env = runtimeConfig.VITE_ENV || 'test';

  if (env !== 'prod') {
    if (document.readyState === 'loading') {
      window.addEventListener('DOMContentLoaded', initVConsole);
    } else {
      initVConsole();
    }
  }
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(<App />);
