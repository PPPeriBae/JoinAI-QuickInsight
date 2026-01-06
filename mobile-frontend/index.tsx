import React from 'react';
import ReactDOM from 'react-dom/client';
import App from './App';
import VConsole from 'vconsole';

// Initialize vConsole
if (import.meta.env.DEV || import.meta.env.VITE_ENV === 'test') {
  new VConsole();
}

const rootElement = document.getElementById('root');
if (!rootElement) {
  throw new Error("Could not find root element to mount to");
}

const root = ReactDOM.createRoot(rootElement);
root.render(
  <React.StrictMode>
    <App />
  </React.StrictMode>
);