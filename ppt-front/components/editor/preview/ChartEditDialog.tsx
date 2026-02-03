"use client";

import { useState } from "react";
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogFooter,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { toast } from "sonner";
import { TbChartBar, TbSparkles, TbLoader2 } from "react-icons/tb";
import { createPPTApiClient } from "@/lib/ppt-api";

interface ChartEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  sessionDir: string;
  chartId: string;
  chartContainerHtml: string;
  onChartUpdate: (chartCode: string) => void;
}

export function ChartEditDialog({
  open,
  onOpenChange,
  sessionDir,
  chartId,
  chartContainerHtml,
  onChartUpdate,
}: ChartEditDialogProps) {
  const [editPrompt, setEditPrompt] = useState("");
  const [isGenerating, setIsGenerating] = useState(false);

  // 处理AI编辑
  const handleEdit = async () => {
    if (!editPrompt.trim()) {
      toast.warning("请输入修改需求");
      return;
    }

    setIsGenerating(true);

    try {
      const apiClient = createPPTApiClient();

      // 先获取当前图表代码
      const chartCodeResult = await apiClient.getChartCode(sessionDir, chartId);
      const currentChartCode = chartCodeResult.found
        ? chartCodeResult.chart_code
        : "";

      // 调用编辑接口
      const result = await apiClient.editChart(
        sessionDir,
        chartId,
        currentChartCode,
        chartContainerHtml,
        editPrompt.trim()
      );

      // 通知父组件更新图表
      onChartUpdate(result.chart_code);

    //   toast.success("图表修改成功！刷新页面后生效");
      setEditPrompt("");
      onOpenChange(false);
    } catch (error: unknown) {
      const errorMessage = error instanceof Error ? error.message : "未知错误";
      toast.error(`编辑失败: ${errorMessage}`);
    } finally {
      setIsGenerating(false);
    }
  };

  // 重置状态当对话框关闭时
  const handleOpenChange = (newOpen: boolean) => {
    if (!newOpen) {
      setEditPrompt("");
    }
    onOpenChange(newOpen);
  };

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-[500px]">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <TbChartBar className="w-5 h-5" />
            编辑图表
            {chartId && (
              <span className="text-sm font-normal text-muted-foreground">
                ({chartId})
              </span>
            )}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* 修改需求输入 */}
          <div className="space-y-2">
            <label className="text-sm font-medium flex items-center gap-2">
              <TbSparkles className="w-4 h-4" />
              修改需求
            </label>
            <Textarea
              placeholder="描述你想要的修改，例如：&#10;- 把柱状图改成折线图&#10;- 将颜色改为蓝色渐变&#10;- 添加2024年的数据&#10;- 修改标题为「年度销售趋势」"
              value={editPrompt}
              onChange={(e) => setEditPrompt(e.target.value)}
              disabled={isGenerating}
              className="min-h-[120px] resize-none placeholder:text-gray-400"
            />
            <div className="text-xs text-muted-foreground">
              提示：AI会基于当前图表进行修改，只需描述您想要的变更即可。
            </div>
          </div>
        </div>

        <DialogFooter>
          <Button
            variant="outline"
            onClick={() => onOpenChange(false)}
            disabled={isGenerating}
          >
            取消
          </Button>
          <Button
            variant="outline"
            onClick={handleEdit}
            disabled={isGenerating || !editPrompt.trim()}
          >
            {isGenerating ? (
              <TbLoader2 className="w-4 h-4 mr-2 animate-spin" />
            ) : (
              <TbSparkles className="w-4 h-4 mr-2" />
            )}
            {isGenerating ? "编辑中..." : "AI编辑图表"}
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
