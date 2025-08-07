/**
 * 本地资源管理系统
 * 统一管理离线环境下的CSS、JavaScript、字体等资源
 */

export interface ResourceConfig {
  name: string;
  version: string;
  path: string;
  description: string;
  integrity?: string; // 可选的完整性校验
}

export interface LocalResources {
  css: Record<string, ResourceConfig>;
  js: Record<string, ResourceConfig>;
  fonts: Record<string, ResourceConfig>;
  templates: Record<string, ResourceConfig>;
}

/**
 * 本地资源配置
 */
export const LOCAL_RESOURCES: LocalResources = {
  css: {
    tailwind: {
      name: 'Tailwind CSS',
      version: '3.4.0',
      path: '/libs/css/tailwindcss.min.css',
      description: '实用优先的CSS框架',
      integrity: 'sha384-...' // 待添加实际hash
    },
    bootstrap: {
      name: 'Bootstrap',
      version: '5.3.2',
      path: '/libs/css/bootstrap.min.css',
      description: '响应式CSS框架',
      integrity: 'sha384-...'
    },
    animate: {
      name: 'Animate.css',
      version: '4.1.1',
      path: '/libs/css/animate.min.css',
      description: 'CSS动画库'
    },
    fonts: {
      name: 'Local Fonts',
      version: '1.0.0',
      path: '/libs/css/local-fonts.css',
      description: '本地字体定义文件'
    }
  },
  js: {
    tailwind: {
      name: 'Tailwind CSS Script',
      version: '3.4.0',
      path: '/libs/js/tailwindcss.min.js',
      description: 'Tailwind CSS动态样式脚本'
    },
    chart: {
      name: 'Chart.js',
      version: '4.4.0',
      path: '/libs/js/chart.min.js',
      description: '简单灵活的图表库'
    },
    echarts: {
      name: 'Apache ECharts',
      version: '5.4.3',
      path: '/libs/js/echarts.min.js',
      description: '强大的数据可视化库'
    },
    echartsGl: {
      name: 'ECharts GL',
      version: '2.0.9',
      path: '/libs/js/echarts-gl.min.js',
      description: 'ECharts 3D扩展'
    },
    bootstrap: {
      name: 'Bootstrap Bundle',
      version: '5.3.2',
      path: '/libs/js/bootstrap.bundle.min.js',
      description: 'Bootstrap JavaScript组件'
    },
    chartjsAdapter: {
      name: 'Chart.js Date Adapter',
      version: '3.0.0',
      path: '/libs/js/chartjs-adapter-date-fns.min.js',
      description: 'Chart.js时间轴适配器'
    }
  },
  fonts: {
    inter: {
      name: 'Inter',
      version: '4.0',
      path: '/fonts/inter-latin.woff2',
      description: '现代无衬线字体'
    },
    ptSans: {
      name: 'PT Sans',
      version: '1.0',
      path: '/fonts/pt-sans-latin.woff2',
      description: '人文主义无衬线字体'
    },
    notoSansSC: {
      name: 'Noto Sans SC',
      version: '2.0',
      path: '/fonts/noto-sans-sc.woff2',
      description: '思源黑体简体中文'
    }
  },
  templates: {
    basic: {
      name: 'Basic Template',
      version: '1.0.0',
      path: '/templates/basic.html',
      description: '基础页面模板'
    },
    dashboard: {
      name: 'Dashboard Template',
      version: '1.0.0',
      path: '/templates/dashboard.html',
      description: '仪表板模板'
    },
    chart: {
      name: 'Chart Template',
      version: '1.0.0',
      path: '/templates/chart.html',
      description: '图表页面模板'
    }
  }
};

/**
 * 获取本地资源URL
 * @param type 资源类型 (css, js, fonts, templates)
 * @param name 资源名称
 * @returns 资源URL路径
 */
export function getLocalResourceUrl(type: keyof LocalResources, name: string): string {
  const resource = LOCAL_RESOURCES[type]?.[name];
  return resource?.path || '';
}

/**
 * 获取资源配置信息
 * @param type 资源类型
 * @param name 资源名称
 * @returns 资源配置对象
 */
export function getResourceConfig(type: keyof LocalResources, name: string): ResourceConfig | null {
  return LOCAL_RESOURCES[type]?.[name] || null;
}

/**
 * 生成CSS链接标签
 * @param name CSS资源名称
 * @param attributes 额外属性
 * @returns HTML link标签字符串
 */
export function generateCssLink(name: string, attributes: Record<string, string> = {}): string {
  const resource = LOCAL_RESOURCES.css[name];
  if (!resource) return '';
  
  const attrs = Object.entries(attributes)
    .map(([key, value]) => `${key}="${value}"`)
    .join(' ');
  
  const integrity = resource.integrity ? `integrity="${resource.integrity}" crossorigin="anonymous"` : '';
  
  return `<link rel="stylesheet" href="${resource.path}" ${integrity} ${attrs}>`;
}

/**
 * 生成JavaScript脚本标签
 * @param name JS资源名称
 * @param attributes 额外属性
 * @returns HTML script标签字符串
 */
export function generateScriptTag(name: string, attributes: Record<string, string> = {}): string {
  const resource = LOCAL_RESOURCES.js[name];
  if (!resource) return '';
  
  const attrs = Object.entries(attributes)
    .map(([key, value]) => `${key}="${value}"`)
    .join(' ');
  
  const integrity = resource.integrity ? `integrity="${resource.integrity}" crossorigin="anonymous"` : '';
  
  return `<script src="${resource.path}" ${integrity} ${attrs}></script>`;
}

/**
 * 生成完整的HTML头部资源引用
 * @param options 资源选项
 * @returns HTML头部字符串
 */
export function generateHtmlHead(options: {
  includeTailwind?: boolean;
  includeBootstrap?: boolean;
  includeAnimate?: boolean;
  includeChart?: boolean;
  includeECharts?: boolean;
  includeFonts?: boolean;
  customCss?: string[];
  customJs?: string[];
}): string {
  const {
    includeTailwind = true,
    includeBootstrap = false,
    includeAnimate = false,
    includeChart = false,
    includeECharts = false,
    includeFonts = true,
    customCss = [],
    customJs = []
  } = options;

  const cssLinks: string[] = [];
  const jsScripts: string[] = [];

  // 添加字体
  if (includeFonts) {
    cssLinks.push(generateCssLink('fonts'));
  }

  // 添加CSS框架
  if (includeTailwind) {
    cssLinks.push(generateCssLink('tailwind'));
  }
  if (includeBootstrap) {
    cssLinks.push(generateCssLink('bootstrap'));
  }
  if (includeAnimate) {
    cssLinks.push(generateCssLink('animate'));
  }

  // 添加自定义CSS
  customCss.forEach(name => {
    const link = generateCssLink(name);
    if (link) cssLinks.push(link);
  });

  // 添加JavaScript库
  if (includeChart) {
    jsScripts.push(generateScriptTag('chart'));
    jsScripts.push(generateScriptTag('chartjsAdapter'));
  }
  if (includeECharts) {
    jsScripts.push(generateScriptTag('echarts'));
    jsScripts.push(generateScriptTag('echartsGl'));
  }
  if (includeBootstrap) {
    jsScripts.push(generateScriptTag('bootstrap'));
  }
  if (includeTailwind) {
    jsScripts.push(generateScriptTag('tailwind'));
  }

  // 添加自定义JS
  customJs.forEach(name => {
    const script = generateScriptTag(name);
    if (script) jsScripts.push(script);
  });

  return `
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    ${cssLinks.join('\n    ')}
    ${jsScripts.join('\n    ')}
  `.trim();
}

/**
 * 检查资源是否存在
 * @param type 资源类型
 * @param name 资源名称
 * @returns 是否存在
 */
export function hasResource(type: keyof LocalResources, name: string): boolean {
  return !!LOCAL_RESOURCES[type]?.[name];
}

/**
 * 获取所有可用资源列表
 * @param type 资源类型
 * @returns 资源名称数组
 */
export function getAvailableResources(type: keyof LocalResources): string[] {
  return Object.keys(LOCAL_RESOURCES[type] || {});
}

/**
 * 资源版本管理
 */
export const RESOURCE_VERSIONS = {
  lastUpdated: '2025-01-30',
  compatibilityCheck: '1.0.0',
  minimumNodeVersion: '18.0.0'
};

/**
 * 导出常用的资源组合
 */
export const RESOURCE_PRESETS = {
  basic: {
    css: ['fonts', 'tailwind'],
    js: ['tailwind']
  },
  dashboard: {
    css: ['fonts', 'tailwind', 'animate'],
    js: ['tailwind', 'chart']
  },
  advanced: {
    css: ['fonts', 'tailwind', 'bootstrap', 'animate'],
    js: ['tailwind', 'bootstrap', 'chart', 'echarts']
  }
};
