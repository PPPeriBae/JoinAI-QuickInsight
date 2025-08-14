"""
流式传输监控模块
提供详细的错误监控、性能统计和健康检查功能
"""

import time
import logging
from typing import Dict, Any, Optional
from dataclasses import dataclass, field
from datetime import datetime, timedelta
import json

logger = logging.getLogger(__name__)

@dataclass
class StreamMetrics:
    """流式传输指标"""
    request_id: str
    start_time: float
    end_time: Optional[float] = None
    chunk_count: int = 0
    error_count: int = 0
    retry_count: int = 0
    total_characters: int = 0
    first_chunk_time: Optional[float] = None
    success: bool = False
    error_messages: list = field(default_factory=list)
    
    @property
    def duration(self) -> float:
        """获取总持续时间"""
        if self.end_time:
            return self.end_time - self.start_time
        return time.time() - self.start_time
    
    @property
    def characters_per_second(self) -> float:
        """获取字符传输速度"""
        if self.duration > 0:
            return self.total_characters / self.duration
        return 0.0
    
    @property
    def time_to_first_byte(self) -> Optional[float]:
        """首字节时间"""
        if self.first_chunk_time:
            return self.first_chunk_time - self.start_time
        return None

class StreamMonitor:
    """流式传输监控器"""
    
    def __init__(self):
        self.active_streams: Dict[str, StreamMetrics] = {}
        self.completed_streams: list = []
        self.max_history = 100  # 保留最近100个完成的流
        
    def start_stream(self, request_id: str) -> StreamMetrics:
        """开始监控一个流"""
        metrics = StreamMetrics(
            request_id=request_id,
            start_time=time.time()
        )
        self.active_streams[request_id] = metrics
        logger.info(f"[STREAM-MONITOR] Started monitoring stream {request_id}")
        return metrics
    
    def record_chunk(self, request_id: str, chunk_size: int):
        """记录数据块"""
        if request_id in self.active_streams:
            metrics = self.active_streams[request_id]
            metrics.chunk_count += 1
            metrics.total_characters += chunk_size
            
            # 记录首字节时间
            if metrics.chunk_count == 1:
                metrics.first_chunk_time = time.time()
    
    def record_error(self, request_id: str, error_msg: str, error_type: str = "unknown"):
        """记录错误"""
        if request_id in self.active_streams:
            metrics = self.active_streams[request_id]
            metrics.error_count += 1
            metrics.error_messages.append({
                "timestamp": time.time(),
                "message": error_msg,
                "type": error_type
            })
            logger.warning(f"[STREAM-MONITOR] Error in stream {request_id}: {error_type} - {error_msg}")
    
    def record_retry(self, request_id: str):
        """记录重试"""
        if request_id in self.active_streams:
            metrics = self.active_streams[request_id]
            metrics.retry_count += 1
            logger.info(f"[STREAM-MONITOR] Retry #{metrics.retry_count} for stream {request_id}")
    
    def complete_stream(self, request_id: str, success: bool = True):
        """完成流监控"""
        if request_id in self.active_streams:
            metrics = self.active_streams[request_id]
            metrics.end_time = time.time()
            metrics.success = success
            
            # 移到完成列表
            self.completed_streams.append(metrics)
            del self.active_streams[request_id]
            
            # 保持历史记录在限制内
            if len(self.completed_streams) > self.max_history:
                self.completed_streams = self.completed_streams[-self.max_history:]
            
            # 记录完成日志
            status = "SUCCESS" if success else "FAILED"
            logger.info(f"[STREAM-MONITOR] Stream {request_id} completed - {status}")
            logger.info(f"[STREAM-MONITOR] Metrics: Duration={metrics.duration:.2f}s, "
                       f"Chunks={metrics.chunk_count}, Characters={metrics.total_characters}, "
                       f"Speed={metrics.characters_per_second:.0f}chars/s, "
                       f"Errors={metrics.error_count}, Retries={metrics.retry_count}")
    
    def get_metrics(self, request_id: str) -> Optional[StreamMetrics]:
        """获取流指标"""
        if request_id in self.active_streams:
            return self.active_streams[request_id]
        
        # 在完成的流中查找
        for metrics in self.completed_streams:
            if metrics.request_id == request_id:
                return metrics
        
        return None
    
    def get_health_stats(self) -> Dict[str, Any]:
        """获取健康统计"""
        total_streams = len(self.completed_streams)
        if total_streams == 0:
            return {
                "total_streams": 0,
                "success_rate": 0.0,
                "avg_duration": 0.0,
                "avg_speed": 0.0,
                "active_streams": len(self.active_streams)
            }
        
        successful_streams = [s for s in self.completed_streams if s.success]
        success_count = len(successful_streams)
        
        # 计算平均值
        avg_duration = sum(s.duration for s in successful_streams) / max(success_count, 1)
        avg_speed = sum(s.characters_per_second for s in successful_streams) / max(success_count, 1)
        avg_ttfb = sum(s.time_to_first_byte or 0 for s in successful_streams if s.time_to_first_byte) / max(success_count, 1)
        
        # 最近15分钟的统计
        recent_time = time.time() - 900  # 15分钟前
        recent_streams = [s for s in self.completed_streams if s.start_time > recent_time]
        recent_success = len([s for s in recent_streams if s.success])
        recent_total = len(recent_streams)
        
        return {
            "total_streams": total_streams,
            "success_rate": (success_count / total_streams) * 100,
            "avg_duration": avg_duration,
            "avg_speed": avg_speed,
            "avg_ttfb": avg_ttfb,
            "active_streams": len(self.active_streams),
            "recent_15min": {
                "total": recent_total,
                "success": recent_success,
                "success_rate": (recent_success / max(recent_total, 1)) * 100
            }
        }
    
    def get_error_summary(self) -> Dict[str, Any]:
        """获取错误摘要"""
        error_types = {}
        total_errors = 0
        
        for stream in self.completed_streams:
            for error in stream.error_messages:
                error_type = error["type"]
                if error_type not in error_types:
                    error_types[error_type] = 0
                error_types[error_type] += 1
                total_errors += 1
        
        return {
            "total_errors": total_errors,
            "error_types": error_types,
            "most_common_error": max(error_types.items(), key=lambda x: x[1]) if error_types else None
        }

# 全局监控实例
stream_monitor = StreamMonitor()