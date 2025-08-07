import { Model } from "../types";

// 客户端安全的provider信息（不包含API密钥和服务端配置）
export const PROVIDERS = {
  deepseek: {
    name: "DeepSeek V3",
    max_tokens: 8192,
  },
  qwen_coder: {
    name: "Qwen3 Coder", 
    max_tokens: 8192,
  },
};

// 前端模型选择配置
export const MODELS: Model[] = [
  {
    value: "deepseek-chat",
    label: "DeepSeek V3",
    providers: ["deepseek"],
    autoProvider: "deepseek",
  },
  {
    value: "qwen-plus",
    label: "Qwen3 Coder",
    providers: ["qwen_coder"],
    autoProvider: "qwen_coder",
  },
];
