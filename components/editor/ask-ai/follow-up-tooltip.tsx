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
        <header className="bg-neutral-950 px-4 py-3 border-b border-neutral-700/70">
          <p className="text-base text-neutral-200 font-semibold">
            局部修改模式
          </p>
        </header>
        <main className="p-4">
          <p className="text-neutral-300 text-sm">
            基于现有代码进行增量修改，保持整体结构和风格一致。未勾选时可进行大范围重构。
          </p>
        </main>
      </PopoverContent>
    </Popover>
  );
};
