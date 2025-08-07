import { Model } from "../types";

export const PROVIDERS = {
  deepseek: {
    name: "DeepSeek V3",
    max_tokens: 8192,
    id: "deepseek",
    baseUrl: "https://api.deepseek.com/v1",
    apiKey: "sk-9651725c49d64c189ff2c95affbd6820", 
  },
  localQwen: {
    name: "Qwen3-235B",
    max_tokens: 128_000,
    id: "localQwen",
    baseUrl: "http://10.232.18.208:8008/v1", 
    apiKey: "EMPTY",
  },
};

export const MODELS: Model[] = [
  {
    value: "DeepSeek-V3",
    label: "DeepSeek V3",
    providers: ["local"],
    autoProvider: "local",
  },
  {
    value: "DeepSeek-R1",
    label: "DeepSeek R1",
    providers: ["local"],
    autoProvider: "local",
  },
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

];
