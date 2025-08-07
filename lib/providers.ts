import { Model } from "../types";

// 客户端安全的provider信息（不包含API密钥）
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

export function getServerProviderConfig(providerId: string) {
  const baseConfig = PROVIDERS[providerId as keyof typeof PROVIDERS];
  if (!baseConfig) {
    throw new Error(`Provider ${providerId} not found`);
  }

  const configs = {
    deepseek: {
      ...baseConfig,
      baseUrl: process.env.DEEPSEEK_BASE_URL || "https://api.deepseek.com/v1",
      apiKey: process.env.DEEPSEEK_API_KEY || "",
    },
    qwen_coder: {
      ...baseConfig,
      baseUrl: process.env.QWEN_CODER_BASE_URL || "https://dashscope.aliyuncs.com/compatible-mode/v1",
      apiKey: process.env.QWEN_CODER_API_KEY || "",
    },
  };

  return configs[providerId as keyof typeof configs];
}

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
