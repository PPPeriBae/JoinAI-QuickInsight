import { useState, useEffect } from "react";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Button } from "@/components/ui/button";
import { PPT_TEMPLATES, getDefaultTemplate, type PPTTemplate } from "@/lib/ppt-templates";
import { cn } from "@/lib/utils";

export function TemplateSelector({
  open,
  onClose,
  selectedTemplate,
  onTemplateChange,
  disabled = false,
}: {
  open: boolean;
  onClose: React.Dispatch<React.SetStateAction<boolean>>;
  selectedTemplate: string;
  onTemplateChange: (templateId: string) => void;
  disabled?: boolean;
}) {
  const [isClient, setIsClient] = useState(false);

  useEffect(() => {
    setIsClient(true);
  }, []);

  // 获取当前选中模板的名称
  const getTemplateName = (templateId: string) => {
    const template = PPT_TEMPLATES.find((t) => t.id === templateId);
    return template ? template.name : "CMIT经典模板";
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
            {isClient ? getTemplateName(selectedTemplate) : "CMIT经典模板"}
          </Button>
        </PopoverTrigger>
        <PopoverContent
          className="!rounded-2xl p-0 !w-[520px] overflow-hidden !bg-popover"
          align="center"
        >
          <header className="flex items-center justify-center text-sm px-4 py-3 border-b gap-2 bg-slate-900 border-border font-semibold text-white">
            模板选择
          </header>
          <main className="px-4 pt-5 pb-6">
            {/* 模板预览横向滚动 */}
            <div className="flex gap-4 overflow-x-auto pb-2" style={{
              scrollbarWidth: 'thin',
              scrollbarColor: '#94a3b8 #e2e8f0'
            }}>
              {PPT_TEMPLATES.map((template) => (
                <div
                  key={template.id}
                  className={cn(
                    "relative cursor-pointer rounded-lg border-2 transition-all duration-200 overflow-hidden flex-shrink-0 w-[150px]",
                    {
                      "border-indigo-500 ring-2 ring-indigo-500/20":
                        selectedTemplate === template.id,
                      "border-border hover:border-indigo-300":
                        selectedTemplate !== template.id && template.enabled,
                      "opacity-50 cursor-not-allowed": !template.enabled,
                    }
                  )}
                  onClick={() => {
                    if (template.enabled) {
                      onTemplateChange(template.id);
                      onClose(false);
                    }
                  }}
                >
                  {/* 模板预览图 */}
                  <div className="aspect-[16/9] bg-muted relative overflow-hidden">
                    <img
                      src={template.previewImage}
                      alt={template.name}
                      className="w-full h-full object-cover"
                    />
                    {/* 禁用遮罩 */}
                    {!template.enabled && (
                      <div className="absolute inset-0 bg-black/50 flex items-center justify-center">
                        <span className="text-white text-sm font-medium">
                          敬请期待
                        </span>
                      </div>
                    )}
                    {/* 选中标记 */}
                    {selectedTemplate === template.id && (
                      <div className="absolute top-2 right-2 bg-indigo-500 text-white rounded-full p-1">
                        <svg
                          className="size-4"
                          fill="none"
                          viewBox="0 0 24 24"
                          stroke="currentColor"
                        >
                          <path
                            strokeLinecap="round"
                            strokeLinejoin="round"
                            strokeWidth={2}
                            d="M5 13l4 4L19 7"
                          />
                        </svg>
                      </div>
                    )}
                  </div>
                  {/* 模板信息 */}
                  <div className="p-3">
                    <h3 className="font-medium text-sm text-foreground mb-1">
                      {template.name}
                    </h3>
                    <p className="text-xs text-muted-foreground line-clamp-2">
                      {template.description}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </main>
        </PopoverContent>
      </Popover>
    </div>
  );
}

