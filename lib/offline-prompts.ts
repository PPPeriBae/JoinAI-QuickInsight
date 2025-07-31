/**
 * 离线环境AI提示词系统
 * 专门为离线部署环境优化的提示词模板
 */

import { generateHtmlHead, RESOURCE_PRESETS } from './local-resources';

/**
 * 离线环境基础系统提示词
 */
export const OFFLINE_SYSTEM_PROMPT = `你是一个专业的前端开发专家，专门为离线环境生成HTML页面。

**🚨 重要约束条件**：
1. **禁止使用任何CDN链接** - 包括但不限于：
   - https://cdn.tailwindcss.com
   - https://cdn.jsdelivr.net
   - https://unpkg.com
   - https://fonts.googleapis.com
   - https://cdnjs.cloudflare.com
   
2. **只能使用以下本地资源**：
   - CSS框架：<link rel="stylesheet" href="/libs/css/tailwind-base.css">
   - 字体文件：<link rel="stylesheet" href="/libs/css/local-fonts.css">
   - Tailwind脚本：<script src="/libs/js/tailwindcss.min.js"></script>
   - 图表库：<script src="/libs/js/chart.min.js"></script> 或 <script src="/libs/js/echarts.min.js"></script>
   - 动画库：<link rel="stylesheet" href="/libs/css/animate.min.css">
   - Bootstrap CSS：<link rel="stylesheet" href="/libs/css/bootstrap.min.css">
   - Bootstrap JS：<script src="/libs/js/bootstrap.bundle.min.js"></script>

**📚 可用的本地资源库**：
- **CSS框架**：Tailwind CSS (推荐), Bootstrap
- **JavaScript库**：Chart.js, Apache ECharts, Bootstrap JS
- **字体**：Inter, PT Sans, Noto Sans SC (中文)
- **动画**：Animate.css
- **图标**：使用SVG图标或CSS图标，不依赖外部图标库

**🎨 设计要求**：
- 所有文本内容必须使用中文
- 确保在完全离线环境下正常显示和运行
- 优先使用Tailwind CSS进行样式设计
- 响应式设计，支持桌面和移动设备
- 如需图表功能，使用Chart.js或ECharts
- 使用本地字体确保中文显示效果

**💡 最佳实践**：
- 使用语义化HTML结构
- 合理使用Tailwind CSS工具类
- 保持代码简洁和可维护性
- 注重用户体验和可访问性

请严格遵守以上约束条件，生成完全离线可用的HTML页面。`;

/**
 * 离线环境UI生成提示词
 */
export const OFFLINE_UI_PROMPT = `${OFFLINE_SYSTEM_PROMPT}

**🎯 UI生成专项要求**：
- 创建现代、美观的用户界面
- 使用Tailwind CSS实现响应式布局
- 合理使用颜色、间距和排版
- 添加适当的交互效果和动画
- 确保在不同屏幕尺寸下都有良好的显示效果

**📱 响应式设计指南**：
- 移动端优先设计 (mobile-first)
- 使用Tailwind的响应式前缀 (sm:, md:, lg:, xl:)
- 确保触摸友好的交互元素
- 优化移动端的导航和布局

**🎨 视觉设计建议**：
- 使用现代的设计趋势
- 保持视觉层次清晰
- 合理使用留白和对比
- 选择合适的配色方案

请生成一个完整的HTML文件，包含所有必要的样式和脚本引用。`;

/**
 * 离线环境PPT生成提示词
 */
export const OFFLINE_PPT_PROMPT = `${OFFLINE_SYSTEM_PROMPT}

**📊 PPT生成专项要求**：
- 创建专业的演示文稿页面
- 使用清晰的页面结构和导航
- 支持幻灯片切换功能
- 合理使用图表和数据可视化
- 确保内容的可读性和专业性

**🎭 PPT设计规范**：
- 每页内容聚焦单一主题
- 使用一致的视觉风格
- 合理的文字大小和行距
- 适当的动画和过渡效果
- 支持全屏演示模式

**📈 图表集成指南**：
- 优先使用ECharts进行数据可视化
- 支持常见图表类型：柱状图、折线图、饼图、散点图
- 确保图表在不同设备上的显示效果
- 提供图表的交互功能

请生成包含多页幻灯片的完整HTML文件。`;

/**
 * 生成标准的HTML头部模板
 */
export function generateOfflineHtmlHead(options: {
  title?: string;
  includeChart?: boolean;
  includeECharts?: boolean;
  includeBootstrap?: boolean;
  includeAnimate?: boolean;
} = {}): string {
  const {
    title = '聚智氛围编程助手',
    includeChart = false,
    includeECharts = false,
    includeBootstrap = false,
    includeAnimate = false
  } = options;

  return `<!DOCTYPE html>
<html lang="zh-CN">
<head>
    ${generateHtmlHead({
      includeTailwind: true,
      includeBootstrap,
      includeAnimate,
      includeChart,
      includeECharts,
      includeFonts: true
    })}
    <title>${title}</title>
    <style>
        /* 自定义样式 */
        body {
            font-family: 'Noto Sans SC', -apple-system, BlinkMacSystemFont, sans-serif;
            line-height: 1.6;
            text-rendering: optimizeLegibility;
            -webkit-font-smoothing: antialiased;
        }
        
        /* 确保中文字体正确显示 */
        .chinese-text {
            font-family: 'Noto Sans SC', 'PingFang SC', 'Hiragino Sans GB', 'Microsoft YaHei', sans-serif;
        }
        
        /* 响应式图片 */
        img {
            max-width: 100%;
            height: auto;
        }
        
        /* 平滑滚动 */
        html {
            scroll-behavior: smooth;
        }
    </style>
</head>`;
}

/**
 * 常用的HTML模板片段
 */
export const HTML_TEMPLATES = {
  // 基础页面结构
  basicStructure: `
<body class="bg-gray-50 text-gray-900 chinese-text">
    <div class="min-h-screen">
        <!-- 页面内容 -->
    </div>
</body>
</html>`,

  // 导航栏模板
  navigation: `
<nav class="bg-white shadow-sm border-b">
    <div class="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div class="flex justify-between h-16">
            <div class="flex items-center">
                <h1 class="text-xl font-bold text-gray-900">网站标题</h1>
            </div>
            <div class="flex items-center space-x-4">
                <a href="#" class="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">首页</a>
                <a href="#" class="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">关于</a>
                <a href="#" class="text-gray-600 hover:text-gray-900 px-3 py-2 rounded-md text-sm font-medium">联系</a>
            </div>
        </div>
    </div>
</nav>`,

  // 卡片组件模板
  card: `
<div class="bg-white rounded-lg shadow-md p-6 hover:shadow-lg transition-shadow duration-300">
    <h3 class="text-lg font-semibold text-gray-900 mb-2">卡片标题</h3>
    <p class="text-gray-600 mb-4">卡片描述内容</p>
    <button class="bg-blue-600 text-white px-4 py-2 rounded-md hover:bg-blue-700 transition-colors duration-200">
        了解更多
    </button>
</div>`,

  // 表单模板
  form: `
<form class="bg-white rounded-lg shadow-md p-6 max-w-md mx-auto">
    <div class="mb-4">
        <label class="block text-gray-700 text-sm font-bold mb-2" for="name">
            姓名
        </label>
        <input class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
               id="name" type="text" placeholder="请输入您的姓名">
    </div>
    <div class="mb-6">
        <label class="block text-gray-700 text-sm font-bold mb-2" for="email">
            邮箱
        </label>
        <input class="w-full px-3 py-2 border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-blue-500" 
               id="email" type="email" placeholder="请输入您的邮箱">
    </div>
    <button class="w-full bg-blue-600 text-white py-2 px-4 rounded-md hover:bg-blue-700 transition-colors duration-200" 
            type="submit">
        提交
    </button>
</form>`
};

/**
 * Chart.js图表模板
 */
export const CHART_TEMPLATES = {
  // 柱状图模板
  barChart: `
<div class="bg-white rounded-lg shadow-md p-6">
    <h3 class="text-lg font-semibold text-gray-900 mb-4">数据统计</h3>
    <canvas id="barChart" width="400" height="200"></canvas>
</div>
<script>
const ctx = document.getElementById('barChart').getContext('2d');
new Chart(ctx, {
    type: 'bar',
    data: {
        labels: ['一月', '二月', '三月', '四月', '五月', '六月'],
        datasets: [{
            label: '销售额',
            data: [12, 19, 3, 5, 2, 3],
            backgroundColor: 'rgba(59, 130, 246, 0.8)',
            borderColor: 'rgba(59, 130, 246, 1)',
            borderWidth: 1
        }]
    },
    options: {
        responsive: true,
        scales: {
            y: {
                beginAtZero: true
            }
        }
    }
});
</script>`,

  // 折线图模板
  lineChart: `
<div class="bg-white rounded-lg shadow-md p-6">
    <h3 class="text-lg font-semibold text-gray-900 mb-4">趋势分析</h3>
    <canvas id="lineChart" width="400" height="200"></canvas>
</div>
<script>
const lineCtx = document.getElementById('lineChart').getContext('2d');
new Chart(lineCtx, {
    type: 'line',
    data: {
        labels: ['1月', '2月', '3月', '4月', '5月', '6月'],
        datasets: [{
            label: '访问量',
            data: [65, 59, 80, 81, 56, 55],
            fill: false,
            borderColor: 'rgba(16, 185, 129, 1)',
            backgroundColor: 'rgba(16, 185, 129, 0.1)',
            tension: 0.1
        }]
    },
    options: {
        responsive: true,
        scales: {
            y: {
                beginAtZero: true
            }
        }
    }
});
</script>`
};

/**
 * 资源预设配置
 */
export const OFFLINE_PRESETS = {
  basic: {
    description: '基础页面 - 包含Tailwind CSS和字体',
    resources: RESOURCE_PRESETS.basic
  },
  dashboard: {
    description: '仪表板页面 - 包含图表功能',
    resources: RESOURCE_PRESETS.dashboard
  },
  advanced: {
    description: '高级页面 - 包含所有功能',
    resources: RESOURCE_PRESETS.advanced
  }
};
