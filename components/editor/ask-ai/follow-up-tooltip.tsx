import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { Info } from "lucide-react";

export const FollowUpTooltip = () => {
  return (
    <Popover>
      <PopoverTrigger asChild>
        <Info className="size-3 text-neutral-300 cursor-pointer" />
      </PopoverTrigger>
      <PopoverContent
        align="start"
        className="!rounded-2xl !p-0 min-w-xs text-center overflow-hidden"
      >
        <header className="bg-card px-4 py-3 border-b border-border">
          <p className="text-base text-card-foreground font-semibold">
            局部修改模式
          </p>
        </header>
        <main className="p-4">
          <p className="text-card-foreground text-sm">
            基于现有代码进行增量修改，保持整体结构和风格一致。仅对局部进行修改，相比重写整个代码，更快、更高效！
          </p>
        </main>
      </PopoverContent>
    </Popover>
  );
};
