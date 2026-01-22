import { Model } from "../types";

// 客户端安全的provider信息（不包含API密钥和服务端配置）
export const PROVIDERS = {
  deepseek: {
    name: "DeepSeek V3",
    max_tokens: 16384,
  },
  qwen_coder: {
    name: "Qwen3 Coder", 
    max_tokens: 16384,
  },
  qwen3_235B: {
    name: "Qwen3 235B", 
    max_tokens: 16384,
  },
};

// 前端模型选择配置
export const MODELS: Model[] = [
  {
    value: "DeepSeek-V3",
    label: "DeepSeek V3",
    providers: ["local"],
    autoProvider: "local",
  },
  // {
  //   value: "DeepSeek-R1",
  //   label: "DeepSeek R1",
  //   providers: ["local"],
  //   autoProvider: "local",
  // },
  {
    value: "qwen3_coder",
    label: "Qwen3 Coder",
    providers: ["local"],
    autoProvider: "local",
  },
  {
    value: "Qwen3-235B_sort1",
    label: "Qwen3 235B",
    providers: ["local"],
    autoProvider: "local",
  },
  // ========== 公网 API：SiliconFlow ==========
  // {
  //   value: "Pro/deepseek-ai/DeepSeek-V3.2-Exp",
  //   label: "DeepSeek V3.2（SiliconFlow）",
  //   providers: ["siliconflow"],
  //   autoProvider: "siliconflow",
  //   isNew: true,
  // },
  // {
  //   value: "Pro/deepseek-ai/DeepSeek-V3.1-Terminus",
  //   label: "DeepSeek V3.1 Terminus（SiliconFlow）",
  //   providers: ["siliconflow"],
  //   autoProvider: "siliconflow",
  //   isNew: true,
  // },
];
