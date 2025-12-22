import React, { useEffect, useRef, useState } from "react";
import { BarChart3, RefreshCw } from "lucide-react";
import { Tooltip, TooltipContent, TooltipTrigger } from "@/components/ui/tooltip";

// 定义数据类型
interface DailyStatsItem {
  date: string;
  ui: number;
  ppt: number;
  report: number;
  total: number;
}

interface TotalCalls {
  ui: number;
  ppt: number;
  report: number;
  total: number;
}

interface DashboardData {
  totalCalls: TotalCalls;
  dailyStats: DailyStatsItem[];
  timestamp: string;
}

// 图表数据类型
interface ChartDataItem {
  day: string;
  calls: number;
}

// 简单的折线图组件
function SimpleLineChart({ data }: { data: ChartDataItem[] }) {
  const canvasRef = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // 设置画布尺寸
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = rect.width * dpr;
    canvas.height = rect.height * dpr;
    ctx.scale(dpr, dpr);

    // 清空画布
    ctx.clearRect(0, 0, rect.width, rect.height);

    // 设置样式
    const padding = 20;
    const chartWidth = rect.width - padding * 2;
    const chartHeight = rect.height - padding * 2;

    // 获取数据范围
    const values = data.map(d => d.calls);
    const minValue = Math.min(...values);
    const maxValue = Math.max(...values);
    const valueRange = maxValue - minValue;

    // 绘制网格线
    ctx.strokeStyle = '#e5e7eb';
    ctx.lineWidth = 1;
    ctx.setLineDash([2, 2]);
    for (let i = 0; i <= 4; i++) {
      const y = padding + (chartHeight / 4) * i;
      ctx.beginPath();
      ctx.moveTo(padding, y);
      ctx.lineTo(padding + chartWidth, y);
      ctx.stroke();
    }
    ctx.setLineDash([]);

    // 绘制折线
    ctx.strokeStyle = 'hsl(262, 83%, 58%)'; // 使用主题色
    ctx.lineWidth = 2;
    ctx.beginPath();

    data.forEach((item, index) => {
      const x = padding + (index / (data.length - 1)) * chartWidth;
      const y = padding + chartHeight - ((item.calls - minValue) / valueRange) * chartHeight;
      
      if (index === 0) {
        ctx.moveTo(x, y);
      } else {
        ctx.lineTo(x, y);
      }
    });
    ctx.stroke();

    // 绘制数据点
    ctx.fillStyle = 'hsl(262, 83%, 58%)';
    data.forEach((item, index) => {
      const x = padding + (index / (data.length - 1)) * chartWidth;
      const y = padding + chartHeight - ((item.calls - minValue) / valueRange) * chartHeight;
      
      ctx.beginPath();
      ctx.arc(x, y, 3, 0, 2 * Math.PI);
      ctx.fill();
    });

    // 绘制X轴标签
    ctx.fillStyle = '#6b7280';
    ctx.font = '10px sans-serif';
    ctx.textAlign = 'center';
    data.forEach((item, index) => {
      const x = padding + (index / (data.length - 1)) * chartWidth;
      ctx.fillText(item.day, x, rect.height - 5);
    });

    // 绘制Y轴标签
    ctx.textAlign = 'right';
    for (let i = 0; i <= 4; i++) {
      const value = minValue + (valueRange / 4) * (4 - i);
      const y = padding + (chartHeight / 4) * i;
      ctx.fillText(Math.round(value).toString(), padding - 5, y + 3);
    }
  }, [data]);

  return (
    <canvas
      ref={canvasRef}
      className="w-full h-full"
      style={{ width: '100%', height: '100%' }}
    />
  );
}

export function DashboardInfo() {
  const [dashboardData, setDashboardData] = useState<DashboardData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [isTooltipOpen, setIsTooltipOpen] = useState(false);
  const [lastUpdated, setLastUpdated] = useState<Date | null>(null);

  // 从后端API获取数据
  const fetchDashboardData = async (silentRefresh = false) => {
    try {
      if (!silentRefresh) {
        setLoading(true);
      }
      setError(null);

      // API基础URL - 支持前后端分离部署
      // 优先使用环境变量，如果未设置则使用默认的相对路径
      const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || '/agentV2/general-agent/vibe-coding/backend';
      
      const response = await fetch(
        `${API_BASE_URL}/api/stats/dashboard`
      );
      
      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      
      const data: DashboardData = await response.json();
      setDashboardData(data);
      setLastUpdated(new Date());
    } catch (err) {
      console.error('Failed to fetch dashboard data:', err);
      setError(err instanceof Error ? err.message : '获取数据失败');
    } finally {
      if (!silentRefresh) {
        setLoading(false);
      }
    }
  };

  // 初始加载和定时刷新
  useEffect(() => {
    // 立即获取一次数据
    fetchDashboardData();

    // 设置定时器，每30秒刷新一次数据（仅在页面可见时）
    const interval = setInterval(() => {
      // 检查页面是否可见，避免不必要的请求
      if (!document.hidden) {
        fetchDashboardData(true); // 静默刷新，不显示loading
      }
    }, 30000); // 30秒

    // 监听页面可见性变化，当页面重新可见时立即刷新
    const handleVisibilityChange = () => {
      if (!document.hidden) {
        fetchDashboardData(true); // 静默刷新
      }
    };
    
    document.addEventListener('visibilitychange', handleVisibilityChange);

    // 清理定时器和事件监听器
    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  // 当Tooltip打开时，立即刷新数据
  useEffect(() => {
    if (isTooltipOpen) {
      fetchDashboardData();
    }
  }, [isTooltipOpen]);

  // 转换API数据为图表格式
  const chartData: ChartDataItem[] = dashboardData?.dailyStats.map(item => ({
    day: item.date,
    calls: item.total
  })) || [];

  const totalCalls = dashboardData?.totalCalls.total || 0;

  return (
    <Tooltip onOpenChange={setIsTooltipOpen}>
      <TooltipTrigger asChild>
        <button className="text-foreground dark:text-muted-foreground hover:bg-accent hover:text-accent-foreground dark:hover:bg-accent/50 transition-colors p-2 rounded-full">
          <BarChart3 className="h-4 w-4" strokeWidth={2.5} />
        </button>
      </TooltipTrigger>
      <TooltipContent side="bottom" className="p-4 w-80 bg-white dark:bg-white text-black border border-gray-200">
        <div className="space-y-3">
          <div className="flex justify-between items-center">
            <div className="font-semibold">数据看板</div>
            <button
              onClick={() => fetchDashboardData()}
              disabled={loading}
              className="p-1 hover:bg-gray-100 rounded-full transition-colors disabled:opacity-50"
              title="刷新数据"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? 'animate-spin' : ''}`} />
            </button>
          </div>
          
          {lastUpdated && (
            <div className="flex justify-between items-center text-xs text-gray-500">
              <span>最后更新：{lastUpdated?.toLocaleTimeString()}</span>
              <span className="flex items-center gap-1">
                <div className="w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
                自动刷新
              </span>
            </div>
          )}
          
          {loading && (
            <div className="text-center text-gray-500">加载中...</div>
          )}
          
          {error && (
            <div className="text-center text-red-500 text-sm">
              {error}
              <button
                onClick={() => fetchDashboardData()}
                className="ml-2 text-blue-500 hover:underline"
              >
                重试
              </button>
            </div>
          )}
          
          {!loading && !error && dashboardData && (
            <>
              {/* 总调用量 */}
              <div className="flex justify-between items-center p-2 bg-gray-100 rounded-md">
                <span className="text-sm font-medium text-gray-700">总调用量</span>
                <span className="text-lg font-bold text-indigo-600">{totalCalls.toLocaleString()}</span>
              </div>

              {/* 模式分布 */}
              <div className="grid grid-cols-3 gap-2">
                <div className="text-center p-2 bg-blue-50 rounded-md">
                  <div className="text-xs text-gray-600">UI助手</div>
                  <div className="font-bold text-blue-600">{dashboardData?.totalCalls.ui.toLocaleString()}</div>
                </div>
                <div className="text-center p-2 bg-purple-50 rounded-md">
                  <div className="text-xs text-gray-600">PPT助手</div>
                  <div className="font-bold text-purple-600">{dashboardData?.totalCalls.ppt.toLocaleString()}</div>
                </div>
                <div className="text-center p-2 bg-green-50 rounded-md">
                  <div className="text-xs text-gray-600">聚智快览</div>
                  <div className="font-bold text-green-600">{dashboardData?.totalCalls.report.toLocaleString()}</div>
                </div>
              </div>

              {/* 近7天调用量折线图 */}
              <div>
                <div className="text-sm font-medium mb-2 text-gray-700">近7天调用量</div>
                <div className="h-32 w-full">
                  {chartData.length > 0 ? (
                    <SimpleLineChart data={chartData} />
                  ) : (
                    <div className="flex items-center justify-center h-full text-gray-400">
                      暂无数据
                    </div>
                  )}
                </div>
              </div>
            </>
          )}
        </div>
      </TooltipContent>
    </Tooltip>
  );
}
