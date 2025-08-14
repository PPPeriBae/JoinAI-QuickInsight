/**
 * URL配置管理
 * 统一管理前端和后端的URL前缀
 */

// 从环境变量获取配置，如果没有设置则使用默认值
export const URL_CONFIG = {
  // 前端页面路径前缀
  FRONTEND_BASE_PATH: process.env.NEXT_PUBLIC_FRONTEND_BASE_PATH || '/agentV2/general-agent/vibe-coding',
  
  // 后端API路径前缀
  BACKEND_BASE_PATH: process.env.NEXT_PUBLIC_BACKEND_BASE_PATH || '/agentV2/general-agent/vibe-coding/backend',
  
  // 后端服务器地址
  API_BASE_URL: process.env.NEXT_PUBLIC_API_BASE_URL || process.env.NEXT_PUBLIC_API_BASE_URL || 'http://localhost:8000',
  
  // 前端服务器地址
  FRONTEND_URL: process.env.NEXT_PUBLIC_FRONTEND_URL || 'http://localhost:3010',
} as const;

/**
 * URL工具函数
 */
export const urlUtils = {
  /**
   * 构建后端API URL
   * @param path API路径 (如: '/api/ai/ask-ai')
   * @returns 完整的API URL
   */
  buildApiUrl: (path: string): string => {
    // 移除路径开头的斜杠（如果有的话）
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    return `${URL_CONFIG.API_BASE_URL}${URL_CONFIG.BACKEND_BASE_PATH}/${cleanPath}`;
  },

  /**
   * 构建前端页面URL
   * @param path 页面路径 (如: '/projects/new')
   * @returns 带前缀的页面URL
   */
  buildPageUrl: (path: string): string => {
    if (!URL_CONFIG.FRONTEND_BASE_PATH) return path;
    // 移除路径开头的斜杠（如果有的话）
    const cleanPath = path.startsWith('/') ? path.slice(1) : path;
    return `${URL_CONFIG.FRONTEND_BASE_PATH}/${cleanPath}`;
  },

  /**
   * 构建静态资源URL
   * @param path 资源路径 (如: '/logo.png')
   * @returns 带前缀的资源URL
   */
  buildAssetUrl: (path: string): string => {
    if (!URL_CONFIG.FRONTEND_BASE_PATH) return path;
    // 确保路径以斜杠开头
    const cleanPath = path.startsWith('/') ? path : `/${path}`;
    return `${URL_CONFIG.FRONTEND_BASE_PATH}${cleanPath}`;
  },

  /**
   * 获取完整的前端URL
   * @param path 页面路径
   * @returns 完整的前端URL
   */
  buildFullFrontendUrl: (path: string): string => {
    return `${URL_CONFIG.FRONTEND_URL}${urlUtils.buildPageUrl(path)}`;
  }
};

// 导出常用的API路径构建函数
export const apiPaths = {
  // AI相关API
  askAi: () => urlUtils.buildApiUrl('api/ai/ask-ai'),
  
  // 项目相关API
  projects: () => urlUtils.buildApiUrl('api/projects'),
  projectById: (id: string) => urlUtils.buildApiUrl(`api/projects/${id}`),
  
  // 健康检查
  health: () => urlUtils.buildApiUrl('health'),
  
  // 管理员API
  admin: () => urlUtils.buildApiUrl('api/admin'),
};

// 导出常用的页面路径构建函数
export const pagePaths = {
  home: () => urlUtils.buildPageUrl('/'),
  projects: () => urlUtils.buildPageUrl('/projects'),
  newProject: () => urlUtils.buildPageUrl('/projects/new'),
  projectDetail: (namespace: string, repoId: string) => 
    urlUtils.buildPageUrl(`/projects/${namespace}/${repoId}`),
};

// 导出常用的静态资源路径构建函数
export const assetPaths = {
  logo: () => urlUtils.buildAssetUrl('/logo.png'),
  ui: () => urlUtils.buildAssetUrl('/ui.png'),
  ppt: () => urlUtils.buildAssetUrl('/ppt.png'),
  chart: () => urlUtils.buildAssetUrl('/chart.png'),
  successSound: () => urlUtils.buildAssetUrl('/success.mp3'),
  
  // 字体资源
  fonts: {
    inter: () => urlUtils.buildAssetUrl('/fonts/inter-latin.woff2'),
    notoSans: {
      regular: () => urlUtils.buildAssetUrl('/fonts/NotoSansSC-Regular.ttf'),
      medium: () => urlUtils.buildAssetUrl('/fonts/NotoSansSC-Medium.ttf'),
      bold: () => urlUtils.buildAssetUrl('/fonts/NotoSansSC-Bold.ttf'),
    },
  },
};

// 默认导出配置对象
export default URL_CONFIG;