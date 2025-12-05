import { Eye, MessageCircleCode, RefreshCcw, BotMessageSquare, Monitor, RotateCcw } from "lucide-react";

import Logo from "@/assets/logo.png";

import { Button } from "@/components/ui/button";
import { ThemeToggle } from "@/components/ui/theme-toggle";
import { TooltipProvider } from "@/components/ui/tooltip";
import { VersionInfo } from "./version-info";
import { DashboardInfo } from "./dashboard-info";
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
  mode: "ui" | "ppt" | "report";
  onModeChange: (mode: "ui" | "ppt" | "report") => void;
  onReset: () => void;
}) {
  return (
    <header className="border-b bg-gradient-to-r from-indigo-300 to-blue-300 dark:!bg-neutral-950 dark:bg-gradient-to-none border-border px-3 lg:px-6 py-2 flex items-center max-lg:gap-3 justify-between lg:grid lg:grid-cols-3 z-20">
      <div className="flex items-center justify-start gap-3">
        <h1 className="text-primary-foreground dark:text-foreground text-lg lg:text-xl font-bold flex items-center justify-start">
          <Image
            src={Logo}
            alt="JoinAI Logo"
            className="size-6 lg:size-8 mr-2 filter drop-shadow-[0_0_10px_rgba(80,90,200,1)]"
            priority
          />
          <p className="max-md:hidden flex items-center justify-start filter drop-shadow-[0_0_8px_rgba(99,102,241,1)]">
            聚智
          </p>
        </h1>
        {/* 模式切换按钮 */}
        <div className="flex items-center gap-0.5 bg-primary-foreground/20 dark:bg-muted rounded-lg p-1 ml-6">
          <Button
            size="xs"
            variant="ghost"
            className={classNames(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-all duration-200",
              mode === "ui"
                ? "bg-indigo-400 bolder text-white dark:bg-neutral-700 dark:text-white shadow-sm"
                : "bg-transparent text-white dark:text-muted-foreground hover:bg-indigo-700/20 dark:hover:bg-neutral-700/50 hover:text-white dark:hover:text-foreground"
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
                ? "bg-indigo-400 text-white dark:bg-neutral-700 dark:text-white shadow-sm"
                : "bg-transparent text-white dark:text-muted-foreground hover:bg-indigo-700/20 dark:hover:bg-neutral-700/50 hover:text-white dark:hover:text-foreground"
            )}
            onClick={() => onModeChange("ppt")} //上线PPT助手功能后开启此按钮。
            // onClick={(e: React.MouseEvent) => {
            //   e.preventDefault();
            //   alert("PPT助手功能正在紧张开发中，敬请期待！");
            // }}
          >
            PPT助手
          </Button>
          <Button
            size="xs"
            variant="ghost"
            className={classNames(
              "rounded-md px-4 py-1.5 text-sm font-medium transition-all duration-200",
              mode === "report"
                ? "bg-indigo-400 text-white dark:bg-neutral-700 dark:text-white shadow-sm"
                : "bg-transparent text-white dark:text-muted-foreground hover:bg-indigo-700/20 dark:hover:bg-neutral-700/50 hover:text-white dark:hover:text-foreground"
            )}
            onClick={() => onModeChange("report")}
          >
            报告助手
          </Button>
        </div>
        <Button size="sm" variant="outline" onClick={onReset} title="重置页面内容">
          <RotateCcw className="size-3.5" />
          <span className="max-lg:hidden">重置</span>
        </Button>
      </div>
      <div className="flex items-center justify-center gap-3 max-lg:pl-3 flex-1 max-lg:border-l max-lg:border-l-border">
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
        <TooltipProvider>
          <VersionInfo />
          <DashboardInfo />
        </TooltipProvider>

        <ThemeToggle />
        <Button size="sm" variant="outline" className="dark:border-border border-primary-foreground/20" onClick={onRefresh}>
          <RefreshCcw className="size-3.5" />
          <span className="max-lg:hidden">刷新</span>
        </Button>
        <div className="flex items-center rounded-full p-0.5 bg-primary-foreground/20 dark:bg-muted relative overflow-hidden z-0 max-lg:hidden gap-0.5">
          <div
            className={classNames(
              "absolute left-0.5 top-0.5 rounded-full bg-primary-foreground dark:bg-background size-7 -z-[1] transition-all duration-200",
              {
                "translate-x-[calc(100%+2px)]": device === "mobile",
              }
            )}
          />
          {DEVICES.map((deviceItem) => (
            <button
              key={deviceItem.name}
              className={classNames(
                "rounded-full text-primary-foreground/70 dark:text-muted-foreground size-7 flex items-center justify-center cursor-pointer",
                {
                  "!text-primary dark:!text-foreground": device === deviceItem.name,
                  "hover:bg-primary-foreground/10 dark:hover:bg-accent": device !== deviceItem.name,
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
