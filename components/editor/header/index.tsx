import { Eye, MessageCircleCode, RefreshCcw, BotMessageSquare, Monitor, RotateCcw } from "lucide-react";

import Logo from "@/assets/logo.png";

import { Button } from "@/components/ui/button";
import classNames from "classnames";
import Image from "next/image";
import { FiMonitor } from "react-icons/fi";
import { MdOutlineSmartphone } from "react-icons/md";

const TABS = [
  {
    value: "chat",
    label: "Agent",
    icon: BotMessageSquare,
  },
  {
    value: "preview",
    label: "预览",
    icon: Eye,
  },
];

const DEVICES = [
  {
    name: "desktop",
    icon: FiMonitor,
  },
  {
    name: "mobile",
    icon: MdOutlineSmartphone,
  },
];

export function Header({
  tab,
  onNewTab,
  device,
  setDevice,
  onRefresh,
  mode,
  onModeChange,
  onReset,
}: {
  tab: string;
  onNewTab: (tab: string) => void;
  device: "desktop" | "mobile";
  setDevice: (device: "desktop" | "mobile") => void;
  onRefresh: () => void;
  mode: "ui" | "ppt";
  onModeChange: (mode: "ui" | "ppt") => void;
  onReset: () => void;
}) {
  return (
    <header className="border-b bg-slate-200 border-slate-300 dark:bg-neutral-950 dark:border-neutral-800 px-3 lg:px-6 py-2 flex items-center max-lg:gap-3 justify-between lg:grid lg:grid-cols-3 z-20">
      <div className="flex items-center justify-start gap-3">
        <h1 className="text-neutral-900 dark:text-white text-lg lg:text-xl font-bold flex items-center justify-start">
          <Image
            src={Logo}
            alt="JoinAI Logo"
            className="size-6 lg:size-8 mr-2 invert-100 dark:invert-0"
          />
          <p className="max-md:hidden flex items-center justify-start">
            聚智
          </p>
        </h1>
        {/* 模式切换按钮 */}
        <div className="flex items-center gap-0.5 bg-neutral-50 dark:bg-neutral-900 rounded-lg p-1 ml-6">
          <Button
            size="xs"
            variant="ghost"
            className={classNames(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-all duration-200",
              mode === "ui"
                ? "bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm"
                : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-neutral-800/50"
            )}
            onClick={() => onModeChange("ui")}
          >
            UI助手
          </Button>
          <Button
            size="xs"
            variant="ghost"
            className={classNames(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-all duration-200",
              mode === "ppt"
                ? "bg-white dark:bg-neutral-700 text-neutral-900 dark:text-white shadow-sm"
                : "text-neutral-600 dark:text-neutral-400 hover:text-neutral-900 dark:hover:text-white hover:bg-white/50 dark:hover:bg-neutral-800/50"
            )}
            onClick={() => onModeChange("ppt")}
          >
            PPT助手
          </Button>
        </div>
        <Button size="sm" variant="outline" onClick={onReset}>
          <RotateCcw className="size-3.5" />
          <span className="max-lg:hidden">重置</span>
        </Button>
      </div>
      <div className="flex items-center justify-center gap-3 max-lg:pl-3 flex-1 max-lg:border-l max-lg:border-l-neutral-800">
        {/* 原有tab按钮 */}
        <div className="flex items-center gap-1">
          {TABS.map((item) => (
            <Button
              key={item.value}
              variant={tab === item.value ? "secondary" : "ghost"}
              className={classNames("", {
                "opacity-60": tab !== item.value,
              })}
              size="sm"
              onClick={() => onNewTab(item.value)}
            >
              <item.icon className="size-4" />
              <span className="hidden md:inline">{item.label}</span>
            </Button>
          ))}
        </div>
      </div>
      <div className="flex items-center justify-end gap-3">
        <Button size="sm" variant="outline" onClick={onRefresh}>
          <RefreshCcw className="size-3.5" />
          <span className="max-lg:hidden">刷新</span>
        </Button>
        <div className="flex items-center rounded-full p-0.5 bg-neutral-700/70 relative overflow-hidden z-0 max-lg:hidden gap-0.5">
          <div
            className={classNames(
              "absolute left-0.5 top-0.5 rounded-full bg-white size-7 -z-[1] transition-all duration-200",
              {
                "translate-x-[calc(100%+2px)]": device === "mobile",
              }
            )}
          />
          {DEVICES.map((deviceItem) => (
            <button
              key={deviceItem.name}
              className={classNames(
                "rounded-full text-neutral-300 size-7 flex items-center justify-center cursor-pointer",
                {
                  "!text-black": device === deviceItem.name,
                  "hover:bg-neutral-800": device !== deviceItem.name,
                }
              )}
              onClick={() => setDevice(deviceItem.name as "desktop" | "mobile")}
            >
              <deviceItem.icon className="text-sm" />
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
