import { Model } from "../types";

export const PROVIDERS = {
  localQwen: {
    name: "本地Qwen3-235B",
    max_tokens: 128_000,
    id: "localQwen",
    baseUrl: "http://10.232.18.208:8008/v1", // process.env.CUSTOM_BASE_URL,
    apiKey: "EMPTY", //process.env.CUSTOM_API_KEY,
  },
  deepseek: {
    name: "DeepSeek V3",
    max_tokens: 8192,
    id: "deepseek",
    baseUrl: "https://api.deepseek.com/v1",
    apiKey: "sk-9651725c49d64c189ff2c95affbd6820", 
  },
};

export const MODELS: Model[] = [
  {
    value: "Qwen3-235B-A22B", //process.env.CUSTOM_MODEL_NAME,
    label: "Qwen3-235B-A22B",
    providers: ["localQwen"],
    autoProvider: "localQwen",
  },
  {
    value: "deepseek-chat",
    label: "DeepSeek V3",
    providers: ["deepseek"],
    autoProvider: "deepseek",
  },
];
