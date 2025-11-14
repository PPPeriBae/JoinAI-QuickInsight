import { useState, useEffect } from "react";

import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { PROVIDERS, MODELS } from "@/lib/providers";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectItem,
  SelectLabel,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useMemo } from "react";
import { useUpdateEffect } from "react-use";

export function Settings({
  open,
  onClose,
  provider,
  model,
  error,
  isFollowUp = false,
  onChange,
  onModelChange,
  disabled = false,
}: {
  open: boolean;
  provider: string;
  model: string;
  error?: string;
  isFollowUp?: boolean;
  onClose: React.Dispatch<React.SetStateAction<boolean>>;
  onChange: (provider: string) => void;
  onModelChange: (model: string) => void;
  disabled?: boolean;
}) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  const modelAvailableProviders = useMemo(() => {
    const availableProviders = MODELS.find(
      (m) => m?.value === model
    )?.providers;
    if (!availableProviders) return Object.keys(PROVIDERS);
    return Object.keys(PROVIDERS).filter((id) =>
      availableProviders.includes(id)
    );
  }, [model]);

  useUpdateEffect(() => {
    if (provider !== "auto" && !modelAvailableProviders.includes(provider)) {
      onChange("auto");
    }
  }, [model, provider]);

  // 获取当前选中模型的label
  const getModelLabel = (value: string) => {
    const modelItem = MODELS.find(m => m.value === value);
    return modelItem ? modelItem.label : "选择模型"; // 默认显示文本
  };

  return (
    <div className="">
      <Popover open={open && !disabled} onOpenChange={onClose}>
        <PopoverTrigger asChild>
          <Button 
            variant="black" 
            size="sm" 
            disabled={disabled}
            className="shadow-sm dark:shadow-none border-2 border-border/60 dark:border-border hover:border-border dark:hover:border-border hover:shadow-md dark:hover:shadow-none transition-all duration-200"
          >
            {isClient ? getModelLabel(model) : "Qwen3 235B"} {/* ✅ 直接使用 model prop，而不是 selectedModel state */}
          </Button>
        </PopoverTrigger>
        <PopoverContent
                          className="!rounded-2xl p-0 !w-66 overflow-hidden !bg-popover"
          align="center"
        >
                        <header className="flex items-center justify-center text-sm px-4 py-3 border-b gap-2 bg-slate-900 border-border font-semibold text-white">
            大模型选择
          </header>
          <main className="px-4 pt-5 pb-6 space-y-5">
            {error !== "" && (
              <p className="text-red-500 text-sm font-medium mb-2 flex items-center justify-between bg-red-500/10 p-2 rounded-md">
                {error}
              </p>
            )}
            <label className="block">
              {/* <p className="text-neutral-300 text-sm mb-2.5">
                请选择想要使用的模型
              </p> */}
              <Select value={model} onValueChange={(value) => {
                onModelChange(value); // ✅ 使用 value 替代 defaultValue，确保响应外部状态变化
              }}>
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="选择模型" />
                </SelectTrigger>
                <SelectContent>
                  <SelectGroup>
                    {MODELS.map(
                      ({
                        value,
                        label,
                        isNew = false,
                        isThinker = false,
                      }) => {
                        if (!value) return null; // Don't render if value is empty or undefined
                        return (
                          <SelectItem
                            key={value}
                            value={value}
                            className=""
                            disabled={isThinker && isFollowUp}
                          >
                            {label}
                            {isNew && (
                              <span className="text-xs bg-gradient-to-br from-sky-400 to-sky-600 text-white rounded-full px-1.5 py-0.5">
                                New
                              </span>
                            )}
                          </SelectItem>
                        );
                      }
                    )}
                  </SelectGroup>
                </SelectContent>
              </Select>
            </label>
            {/* {isFollowUp && (
              <div className="bg-amber-500/10 border-amber-500/10 p-3 text-xs text-amber-500 border rounded-lg">
                Note: You can&apos;t use a Thinker model for follow-up requests.
                We automatically switch to the default model for you.
              </div>
            )}
            <div className="flex flex-col gap-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-popover-foreground text-sm mb-1.5">
                    Use auto-provider
                  </p>
                  <p className="text-xs text-muted-foreground/70">
                    We&apos;ll automatically select the best provider for you
                    based on your prompt.
                  </p>
                </div>
                <div
                  className={classNames(
                    "bg-muted rounded-full min-w-10 w-10 h-6 flex items-center justify-between p-1 cursor-pointer transition-all duration-200",
                    {
                      "!bg-sky-500": provider === "auto",
                    }
                  )}
                  onClick={() => {
                    const foundModel = MODELS.find(
                      (m) => m?.value === model
                    );
                    if (provider === "auto" && foundModel?.autoProvider) {
                      onChange(foundModel.autoProvider);
                    } else {
                      onChange("auto");
                    }
                  }}
                >
                  <div
                    className={classNames(
                      "w-4 h-4 rounded-full shadow-md transition-all duration-200 bg-popover-foreground",
                      {
                        "translate-x-4": provider === "auto",
                      }
                    )}
                  />
                </div>
              </div>
              <label className="block">
                <p className="text-popover-foreground text-sm mb-2">
                  Inference Provider
                </p>
                <div className="grid grid-cols-2 gap-1.5">
                  {modelAvailableProviders.map((id: string) => (
                    <Button
                      key={id}
                      variant={id === provider ? "default" : "secondary"}
                      size="sm"
                      onClick={() => {
                        onChange(id);
                      }}
                    >
                      <Image
                        src={`/providers/${id}.svg`}
                        alt={PROVIDERS[id as keyof typeof PROVIDERS].name}
                        className="size-5 mr-2"
                        width={20}
                        height={20}
                      />
                      {PROVIDERS[id as keyof typeof PROVIDERS].name}
                      {id === provider && (
                        <RiCheckboxCircleFill className="ml-2 size-4 text-blue-500" />
                      )}
                    </Button>
                  ))}
                </div>
              </label>
            </div> */}
          </main>
        </PopoverContent>
      </Popover>
    </div>
  );
}
