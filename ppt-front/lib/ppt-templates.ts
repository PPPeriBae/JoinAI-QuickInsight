/**
 * PPT模板配置
 */

export interface PPTTemplate {
  id: string;
  name: string;
  description: string;
  previewImage: string;
  enabled: boolean;
}

export const PPT_TEMPLATES: PPTTemplate[] = [
  {
    id: "cmit",
    name: "中国移动经典模板",
    description: "经典专业的PPT模板，适合各类演示场景",
    previewImage: "/agentV2/general-agent/ppt/ppt-templates/cmit/cmit.png",
    enabled: true,
  },
  {
    id: "beta",
    name: "聚智beta模板",
    description: "智能优化PPT，支持图表、表格等多样化内容",
    previewImage: "/agentV2/general-agent/ppt/ppt-templates/beta/beta.png",
    enabled: true,
  },
  {
    id: "tech",
    name: "中国移动科技模板",
    description: "现代科技感设计，适合科技类演示",
    previewImage: "/agentV2/general-agent/ppt/ppt-templates/tech/tech.png",
    enabled: true,
  },
  {
    id: "simple",
    name: "中国移动简约模板",
    description: "简洁商务风格，适合正式场合",
    previewImage: "/agentV2/general-agent/ppt/ppt-templates/simple/simple.png",
    enabled: true,
  },
];

/**
 * 获取默认模板
 */
export const getDefaultTemplate = (): PPTTemplate => {
  return PPT_TEMPLATES.find((t) => t.id === "cmit") || PPT_TEMPLATES[0];
};

/**
 * 根据ID获取模板
 */
export const getTemplateById = (id: string): PPTTemplate | undefined => {
  return PPT_TEMPLATES.find((t) => t.id === id);
};

