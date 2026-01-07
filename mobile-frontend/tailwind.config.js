/** @type {import('tailwindcss').Config} */
export default {
    content: [
        './index.html',
        './App.tsx',
        './index.tsx',
        './components/**/*.{js,ts,jsx,tsx}',
        './services/**/*.{js,ts,jsx,tsx}',
        './utils/**/*.{js,ts,jsx,tsx}',
        './deepresearch/**/*.{js,ts,jsx,tsx}'
    ],
    darkMode: 'class',
    theme: {
        extend: {
            colors: {
                brand: {
                    50: 'rgb(var(--brand-50) / <alpha-value>)',
                    100: 'rgb(var(--brand-100) / <alpha-value>)',
                    500: 'rgb(var(--brand-500) / <alpha-value>)',
                    600: 'rgb(var(--brand-600) / <alpha-value>)',
                    800: 'rgb(var(--brand-800) / <alpha-value>)',
                    900: 'rgb(var(--brand-900) / <alpha-value>)',
                },
                primary: {
                    DEFAULT: 'rgb(var(--primary-main) / <alpha-value>)',
                },
                code: {
                    bg: 'rgb(var(--code-bg) / <alpha-value>)',
                    header: 'rgb(var(--code-header) / <alpha-value>)',
                },
                'gray-title': '',//聚智快览 
                'gray-header': '#666666',//我是xxx小助手 18px
                'gray-hint': '#a2a2a2',//以上为历史消息 10px
                'gray-ask': '#333333', //你可以问我16px
                'gray-content': '#000000', //问答内容16px
                'gray-return': '#000000',//正在生成，开启新问题，回到最新消息 14px
                'gray-input': '#000000',//输入框 16px
                'gray-input-placeholder': '#bbbbbb',//输入框占位符
                'gray-user-msg': '#ffffff',
                'gray-assistant-msg': '#000000',
                'gray-333': '#333333',
                'BGWHITE-0': '#ffffff', // 白色 
                'BGBLACK-0': '#000000', // 黑色
                'BGGRAY-0': '#F7F7F7',//对话内容背景
                'BGGRAY-1': '#F5F5F5',//深灰背景
                'BGBULE-0': '#4A90E5', // 商务蓝
                'BGBLUE-1': '#f4f9ff', // 你可以问我背景色

            },
            fontSize: {
                'title': '18px',
                'header': '18px',
                'hint': '10px',
                'ask': '16px',
                'content': '16px',
                'return': '14px',
                'input': '16px',
            },
            fontFamily: {
                sans: ['system-ui', '-apple-system', 'BlinkMacSystemFont', 'Segoe UI', 'Roboto', 'sans-serif'],
                serif: ['Georgia', 'Cambria', 'Times New Roman', 'Times', 'serif'],
            },
            boxShadow: {
                'float': '0 4px 20px -2px rgba(0, 0, 0, 0.1)',
            }
        }
    },
    plugins: [],
}
