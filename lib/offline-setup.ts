/**
 * 离线环境设置工具
 * 用于验证和管理本地资源
 */

import { LOCAL_RESOURCES, ResourceConfig } from './local-resources';
import { promises as fs } from 'fs';
import path from 'path';

/**
 * 资源下载配置
 */
export const DOWNLOAD_URLS = {
  css: {
    bootstrap: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css',
    animate: 'https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css'
  },
  js: {
    tailwind: 'https://cdn.tailwindcss.com',
    chart: 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.min.js',
    chartjsAdapter: 'https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns@3.0.0/dist/chartjs-adapter-date-fns.bundle.min.js',
    echarts: 'https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js',
    echartsGl: 'https://cdn.jsdelivr.net/npm/echarts-gl@2.0.9/dist/echarts-gl.min.js',
    bootstrap: 'https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js'
  },
  fonts: {
    inter: 'https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiA.woff2',
    ptSans: 'https://fonts.gstatic.com/s/ptsans/v17/jizaRExUiTo99u79D0KExcOPIDU.woff2',
    ptSansBold: 'https://fonts.gstatic.com/s/ptsans/v17/jizfRExUiTo99u79B_mh0O6tKA.woff2',
    notoSansSC: 'https://fonts.gstatic.com/s/notosanssc/v36/k3kCo84MPvpLmixcA63oeAL7Iqp5JJXZ2Gu4naPXcA.woff2',
    notoSansSCBold: 'https://fonts.gstatic.com/s/notosanssc/v36/k3kCo84MPvpLmixcA63oeAL7IqpXJJXZ2Gu4naPXcA.woff2'
  }
};

/**
 * 检查文件是否存在
 */
export async function fileExists(filePath: string): Promise<boolean> {
  try {
    await fs.access(filePath);
    return true;
  } catch {
    return false;
  }
}

/**
 * 获取文件大小
 */
export async function getFileSize(filePath: string): Promise<number> {
  try {
    const stats = await fs.stat(filePath);
    return stats.size;
  } catch {
    return 0;
  }
}

/**
 * 格式化文件大小
 */
export function formatFileSize(bytes: number): string {
  if (bytes === 0) return '0 B';
  const k = 1024;
  const sizes = ['B', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i];
}

/**
 * 检查资源状态
 */
export interface ResourceStatus {
  name: string;
  path: string;
  exists: boolean;
  size: number;
  formattedSize: string;
  status: 'ok' | 'missing' | 'empty';
}

/**
 * 检查所有本地资源状态
 */
export async function checkResourcesStatus(): Promise<{
  css: ResourceStatus[];
  js: ResourceStatus[];
  fonts: ResourceStatus[];
  templates: ResourceStatus[];
  summary: {
    total: number;
    ok: number;
    missing: number;
    empty: number;
  };
}> {
  const results = {
    css: [] as ResourceStatus[],
    js: [] as ResourceStatus[],
    fonts: [] as ResourceStatus[],
    templates: [] as ResourceStatus[],
    summary: { total: 0, ok: 0, missing: 0, empty: 0 }
  };

  // 检查各类资源
  for (const [category, resources] of Object.entries(LOCAL_RESOURCES)) {
    const categoryResults: ResourceStatus[] = [];
    
    for (const [name, config] of Object.entries(resources)) {
      const resourceConfig = config as any;
      const fullPath = path.join(process.cwd(), 'public', resourceConfig.path);
      const exists = await fileExists(fullPath);
      const size = exists ? await getFileSize(fullPath) : 0;
      
      const status: ResourceStatus = {
        name: resourceConfig.name,
        path: resourceConfig.path,
        exists,
        size,
        formattedSize: formatFileSize(size),
        status: !exists ? 'missing' : size === 0 ? 'empty' : 'ok'
      };
      
      categoryResults.push(status);
      results.summary.total++;
      
      switch (status.status) {
        case 'ok':
          results.summary.ok++;
          break;
        case 'missing':
          results.summary.missing++;
          break;
        case 'empty':
          results.summary.empty++;
          break;
      }
    }
    
    (results as any)[category] = categoryResults;
  }

  return results;
}

/**
 * 生成资源状态报告
 */
export async function generateResourceReport(): Promise<string> {
  const status = await checkResourcesStatus();
  
  let report = '# 离线资源状态报告\n\n';
  report += `## 总览\n`;
  report += `- 总资源数: ${status.summary.total}\n`;
  report += `- 正常: ${status.summary.ok} ✅\n`;
  report += `- 缺失: ${status.summary.missing} ❌\n`;
  report += `- 空文件: ${status.summary.empty} ⚠️\n\n`;

  // 各类资源详情
  const categories = [
    { key: 'css', name: 'CSS 文件' },
    { key: 'js', name: 'JavaScript 文件' },
    { key: 'fonts', name: '字体文件' },
    { key: 'templates', name: '模板文件' }
  ];

  for (const category of categories) {
    report += `## ${category.name}\n\n`;
    const resources = status[category.key as keyof typeof status] as ResourceStatus[];
    
    for (const resource of resources) {
      const statusIcon = resource.status === 'ok' ? '✅' : 
                        resource.status === 'missing' ? '❌' : '⚠️';
      report += `- ${statusIcon} **${resource.name}**\n`;
      report += `  - 路径: \`${resource.path}\`\n`;
      report += `  - 大小: ${resource.formattedSize}\n`;
      report += `  - 状态: ${resource.status}\n\n`;
    }
  }

  return report;
}

/**
 * 创建必要的目录结构
 */
export async function createDirectories(): Promise<void> {
  const directories = [
    'public/libs/css',
    'public/libs/js',
    'public/fonts',
    'public/templates'
  ];

  for (const dir of directories) {
    const fullPath = path.join(process.cwd(), dir);
    try {
      await fs.mkdir(fullPath, { recursive: true });
    } catch (error) {
      console.error(`创建目录失败: ${dir}`, error);
    }
  }
}

/**
 * 验证资源完整性
 */
export async function validateResources(): Promise<{
  valid: boolean;
  errors: string[];
  warnings: string[];
}> {
  const result = {
    valid: true,
    errors: [] as string[],
    warnings: [] as string[]
  };

  const status = await checkResourcesStatus();

  // 检查关键资源
  const criticalResources = [
    'libs/css/local-fonts.css',
    'libs/css/tailwind-base.css',
    'templates/basic.html'
  ];

  for (const resourcePath of criticalResources) {
    const fullPath = path.join(process.cwd(), 'public', resourcePath);
    if (!await fileExists(fullPath)) {
      result.valid = false;
      result.errors.push(`关键资源缺失: ${resourcePath}`);
    }
  }

  // 检查可选资源
  if (status.summary.missing > 0) {
    result.warnings.push(`${status.summary.missing} 个资源文件缺失，可能影响某些功能`);
  }

  if (status.summary.empty > 0) {
    result.warnings.push(`${status.summary.empty} 个资源文件为空，需要重新下载`);
  }

  return result;
}

/**
 * 生成离线环境配置信息
 */
export function generateOfflineConfig(): {
  resourcesAvailable: boolean;
  availableFeatures: string[];
  missingFeatures: string[];
  recommendations: string[];
} {
  return {
    resourcesAvailable: true, // 这里应该基于实际检查结果
    availableFeatures: [
      'Tailwind CSS 样式框架',
      '本地字体支持',
      '基础 HTML 模板',
      '响应式设计'
    ],
    missingFeatures: [
      'Chart.js 图表库 (需要下载)',
      'ECharts 数据可视化 (需要下载)',
      'Bootstrap 组件库 (需要下载)',
      'Animate.css 动画库 (需要下载)'
    ],
    recommendations: [
      '运行 ./scripts/download-resources.sh 下载缺失资源',
      '检查网络连接后重试下载',
      '验证下载的文件完整性',
      '测试生成的 HTML 页面显示效果'
    ]
  };
}

/**
 * 导出工具函数
 */
export const OfflineSetup = {
  checkResourcesStatus,
  generateResourceReport,
  createDirectories,
  validateResources,
  generateOfflineConfig,
  fileExists,
  getFileSize,
  formatFileSize
};
