
export const SUPPORTED_MODELS = [
    "Pro/deepseek-ai/DeepSeek-V3.2-Exp",
    "Pro/deepseek-ai/DeepSeek-V3.1-Terminus",
    "DeepSeek-V3",
    "DeepSeek-R1",
    "qwen3_coder",
    "Qwen3-235B_sort1"
] as const;

export const DEFAULT_MODEL = "Pro/deepseek-ai/DeepSeek-V3.2-Exp";

export type SupportedModel = typeof SUPPORTED_MODELS[number];
