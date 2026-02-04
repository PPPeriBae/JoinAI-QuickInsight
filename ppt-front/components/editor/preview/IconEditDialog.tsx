"use client";

import { useState, useMemo } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { toast } from "sonner";
import { TbIcons, TbSearch, TbCheck } from "react-icons/tb";

// Lucide 图标列表（按分类组织）
const ICON_CATEGORIES: Record<string, string[]> = {
  "图表数据": [
    "bar-chart-3", "pie-chart", "line-chart", "trending-up", "trending-down",
    "activity", "chart-area", "chart-bar", "chart-pie",
  ],
  "箭头导航": [
    "arrow-up", "arrow-down", "arrow-left", "arrow-right",
    "chevron-up", "chevron-down", "chevron-left", "chevron-right",
    "move", "corner-up-right", "arrow-up-right", "arrow-down-left",
  ],
  "用户人物": [
    "user", "users", "user-check", "user-plus", "user-minus",
    "user-x", "contact", "person-standing", "user-circle",
  ],
  "时间日期": [
    "clock", "calendar", "timer", "alarm-clock", "hourglass",
    "calendar-days", "calendar-check", "watch", "history",
  ],
  "文件文档": [
    "file", "file-text", "file-check", "file-plus", "folder",
    "folder-open", "clipboard", "clipboard-list", "book",
    "book-open", "notebook", "scroll",
  ],
  "通信交流": [
    "mail", "phone", "message-circle", "message-square", "send",
    "at-sign", "bell", "megaphone", "radio", "rss", "podcast",
  ],
  "安全验证": [
    "lock", "unlock", "shield", "shield-check", "key",
    "eye", "eye-off", "fingerprint", "scan", "badge-check",
  ],
  "状态标识": [
    "check", "check-circle", "x", "x-circle", "alert-triangle",
    "alert-circle", "info", "help-circle", "circle-dot", "ban",
  ],
  "操作编辑": [
    "plus", "minus", "edit", "pencil", "trash-2", "copy",
    "save", "download", "upload", "refresh-cw", "rotate-cw",
    "undo", "redo",
  ],
  "设置配置": [
    "settings", "sliders", "toggle-left", "toggle-right",
    "wrench", "cog", "filter", "list-filter",
  ],
  "网络技术": [
    "globe", "wifi", "signal", "cloud", "cloud-upload",
    "cloud-download", "server", "database", "cpu", "hard-drive",
    "monitor", "smartphone", "laptop", "tablet",
  ],
  "位置地图": [
    "map", "map-pin", "navigation", "compass", "locate",
    "home", "building", "building-2", "landmark", "store", "warehouse",
  ],
  "媒体内容": [
    "image", "video", "camera", "music", "play", "pause",
    "stop", "volume-2", "mic", "headphones", "film", "tv",
  ],
  "商业金融": [
    "dollar-sign", "credit-card", "wallet", "receipt",
    "shopping-cart", "shopping-bag", "package", "truck",
    "briefcase", "banknote", "coins", "piggy-bank",
  ],
  "社交互动": [
    "heart", "star", "thumbs-up", "thumbs-down", "share-2",
    "bookmark", "flag", "award", "trophy", "medal", "gift",
  ],
  "自然环境": [
    "sun", "moon", "cloud-sun", "umbrella", "droplet",
    "leaf", "tree", "flower", "mountain", "waves",
  ],
  "其他通用": [
    "search", "menu", "grid", "list", "layers", "link",
    "external-link", "zap", "target", "crosshair", "hash",
    "tag", "lightbulb", "rocket", "puzzle", "blocks",
    "circle", "square", "triangle", "hexagon", "octagon",
    "more-horizontal", "more-vertical", "grip-vertical",
    "maximize", "minimize", "fullscreen", "shrink",
    "log-in", "log-out", "power", "battery", "bluetooth",
    "printer", "qr-code", "barcode", "scan-line",
  ],
};

// 所有图标的扁平列表
const ALL_ICONS = Object.values(ICON_CATEGORIES).flat();

interface IconEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  currentIconName: string;
  onIconUpdate: (newIconName: string) => void;
}

// 图标预览组件 - 使用 Lucide CDN SVG
function IconPreview({ iconName, size = 24, className = "" }: { iconName: string; size?: number; className?: string }) {
  // 使用 Lucide 的 CDN 获取 SVG
  const svgUrl = `https://unpkg.com/lucide-static@latest/icons/${iconName}.svg`;
  
  return (
    <div 
      className={`flex items-center justify-center ${className}`}
      style={{ width: size, height: size }}
    >
      <img 
        src={svgUrl} 
        alt={iconName}
        className="w-full h-full"
        style={{ filter: 'var(--icon-filter, none)' }}
        onError={(e) => {
          // 图标加载失败时显示占位符
          (e.target as HTMLImageElement).style.display = 'none';
        }}
      />
    </div>
  );
}

export function IconEditDialog({
  open,
  onOpenChange,
  currentIconName,
  onIconUpdate,
}: IconEditDialogProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedIcon, setSelectedIcon] = useState(currentIconName);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // 过滤图标
  const filteredIcons = useMemo(() => {
    let icons: string[] = [];
    
    if (selectedCategory) {
      icons = ICON_CATEGORIES[selectedCategory] || [];
    } else {
      icons = ALL_ICONS;
    }
    
    if (searchQuery.trim()) {
      const query = searchQuery.toLowerCase();
      icons = icons.filter(icon => icon.includes(query));
    }
    
    return icons;
  }, [searchQuery, selectedCategory]);

  // 处理图标选择
  const handleSelectIcon = (iconName: string) => {
    setSelectedIcon(iconName);
  };

  // 确认选择
  const handleConfirm = () => {
    if (!selectedIcon) {
      toast.warning("请选择一个图标");
      return;
    }
    
    onIconUpdate(selectedIcon);
    onOpenChange(false);
  };

  // 重置状态当对话框打开/关闭时
  const handleOpenChange = (newOpen: boolean) => {
    if (newOpen) {
      setSelectedIcon(currentIconName);
      setSearchQuery("");
      setSelectedCategory(null);
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[700px] max-h-[85vh] flex flex-col">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TbIcons className="w-5 h-5" />
            编辑图标
            {currentIconName && (
              <span className="text-sm font-normal text-muted-foreground">
                (当前: {currentIconName})
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4 flex-1 overflow-hidden flex flex-col">
          {/* 当前图标预览 */}
          <div className="flex items-center gap-4 p-4 bg-muted rounded-lg">
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs text-muted-foreground">当前图标</span>
              <div className="w-16 h-16 flex items-center justify-center bg-background rounded-lg border">
                {currentIconName ? (
                  <IconPreview iconName={currentIconName} size={40} />
                ) : (
                  <span className="text-muted-foreground text-xs">无</span>
                )}
              </div>
            </div>
            <div className="text-2xl text-muted-foreground">→</div>
            <div className="flex flex-col items-center gap-2">
              <span className="text-xs text-muted-foreground">选中图标</span>
              <div className="w-16 h-16 flex items-center justify-center bg-background rounded-lg border-2 border-purple-500">
                {selectedIcon ? (
                  <IconPreview iconName={selectedIcon} size={40} />
                ) : (
                  <span className="text-muted-foreground text-xs">未选</span>
                )}
              </div>
            </div>
            {selectedIcon && (
              <div className="ml-4 text-sm">
                <span className="text-muted-foreground">图标名: </span>
                <code className="bg-background px-2 py-1 rounded">{selectedIcon}</code>
              </div>
            )}
          </div>

          {/* 搜索框 */}
          <div className="relative">
            <TbSearch className="absolute left-3 top-1/2 transform -translate-y-1/2 text-muted-foreground w-4 h-4" />
            <Input
              placeholder="搜索图标..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="pl-10 placeholder:text-gray-400"
            />
          </div>

          {/* 分类选择 */}
          <div className="flex flex-wrap gap-2">
            <Button
              variant="outline"
              size="sm"
              onClick={() => setSelectedCategory(null)}
              className={selectedCategory === null ? "bg-purple-100 dark:bg-purple-900" : ""}
            >
              全部
            </Button>
            {Object.keys(ICON_CATEGORIES).map((category) => (
              <Button
                key={category}
                variant="outline"
                size="sm"
                onClick={() => setSelectedCategory(category)}
                className={selectedCategory === category ? "bg-purple-100 dark:bg-purple-900" : ""}
              >
                {category}
              </Button>
            ))}
          </div>

          {/* 图标网格 - 使用 flex-1 让其自适应高度 */}
          <div className="flex-1 border rounded-lg p-2 overflow-y-auto min-h-0">
            {filteredIcons.length > 0 ? (
              <div className="grid grid-cols-8 gap-2">
                {filteredIcons.map((iconName) => (
                  <button
                    key={iconName}
                    className={`
                      relative p-3 rounded-lg border-2 transition-all duration-150
                      hover:bg-purple-50 hover:border-purple-300
                      dark:hover:bg-purple-950 dark:hover:border-purple-700
                      ${selectedIcon === iconName 
                        ? 'bg-purple-100 border-purple-500 dark:bg-purple-900 dark:border-purple-500' 
                        : 'bg-background border-transparent'
                      }
                    `}
                    onClick={() => handleSelectIcon(iconName)}
                    title={iconName}
                  >
                    <IconPreview iconName={iconName} size={24} className="mx-auto" />
                    {selectedIcon === iconName && (
                      <TbCheck className="absolute top-1 right-1 w-3 h-3 text-purple-600" />
                    )}
                  </button>
                ))}
              </div>
            ) : (
              <div className="flex items-center justify-center h-full text-muted-foreground">
                没有找到匹配的图标
              </div>
            )}
          </div>

          <div className="text-xs text-muted-foreground text-center flex-shrink-0">
            共 {filteredIcons.length} 个图标 | 图标来自 Lucide Icons 库
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
          >
            取消
          </Button>
          <Button
            onClick={handleConfirm}
            disabled={!selectedIcon || selectedIcon === currentIconName}
            className="bg-purple-600 hover:bg-purple-700"
          >
            <TbCheck className="w-4 h-4 mr-2" />
            确认选择
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
