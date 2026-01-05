"""
后端Log工具库 v3.0
支持异步、批量写入，结构化日志架构
- 按服务分类：backend/
- 按类型分类：status/, content/
- 按日期组织：文件名包含日期
- 请求/响应分离：requests/responses文件
- v3.0: 支持生产环境日志格式规范
"""

import os
import json
import asyncio
import logging
import threading
from datetime import datetime, date
from typing import Any, Dict, List, Optional
from fastapi import Request, Response
import aiofiles

# 生产环境日志格式规范
# 格式: [DATETIME] [LEVEL] [THREADID] [THREADNAME] [CLASSNAME] [METHOD] [MESSAGE]
LOG_FORMAT = "%(asctime)s %(levelname)-5s [%(thread)d] [%(threadName)s] %(name)s:%(funcName)s:%(lineno)d: %(message)s"
LOG_DATE_FORMAT = "%Y-%m-%d %H:%M:%S"

# 配置 - 支持新的LOG_MODE配置
LOG_MODE = os.getenv('LOG_MODE', 'status')  # 'status' or 'full'
if LOG_MODE == 'full':
    LOG_LEVEL = 2
    ENABLE_CONTENT_LOG = True
else:
    LOG_LEVEL = 1
    ENABLE_CONTENT_LOG = False

# 向后兼容旧的环境变量
LOG_LEVEL = int(os.getenv('LOG_LEVEL', str(LOG_LEVEL)))
ENABLE_CONTENT_LOG = os.getenv('ENABLE_CONTENT_LOG', str(ENABLE_CONTENT_LOG).lower()).lower() == 'true'

LOG_RETENTION_DAYS = int(os.getenv('LOG_RETENTION_DAYS', '30'))
LOG_BUFFER_SIZE = int(os.getenv('LOG_BUFFER_SIZE', '100'))
LOG_FLUSH_INTERVAL = int(os.getenv('LOG_FLUSH_INTERVAL', '5'))

logger = logging.getLogger(__name__)

class LogEntry:
    def __init__(self,
                 timestamp: str,
                 session_id: str,
                 request_id: str,
                 log_type: str,
                 entry_type: str,
                 content_type: str = 'status',  # 'status' or 'content'
                 **kwargs):
        self.timestamp = timestamp
        self.session_id = session_id
        self.request_id = request_id
        self.log_type = log_type  # 'api' or 'llm'
        self.entry_type = entry_type  # 'request' or 'response'
        self.content_type = content_type  # 'status' or 'content'
        self.data = kwargs

        # 提取日期用于文件路径
        self.date = timestamp[:10]  # YYYY-MM-DD

    def to_dict(self) -> Dict[str, Any]:
        return {
            'timestamp': self.timestamp,
            'session_id': self.session_id,
            'request_id': self.request_id,
            'log_type': self.log_type,
            'entry_type': self.entry_type,
            'content_type': self.content_type,
            **self.data
        }

    def to_log_line(self) -> str:
        """
        生成符合生产环境规范的日志行
        格式: DATETIME LEVEL [THREADID] [THREADNAME] CLASSNAME:METHOD:LINE: MESSAGE
        """
        # 转换时间戳格式: ISO格式 -> 生产环境格式
        try:
            dt = datetime.fromisoformat(self.timestamp.replace('Z', '+00:00'))
            formatted_time = dt.strftime(LOG_DATE_FORMAT)
        except:
            formatted_time = self.timestamp[:19].replace('T', ' ')

        # 确定日志级别
        level = "INFO"
        if self.entry_type == 'response' and self.data.get('status_code', 200) >= 400:
            level = "ERROR"

        # 获取线程信息
        thread_id = threading.current_thread().ident or 0
        thread_name = threading.current_thread().name or "MainThread"

        # 构建类名和方法名
        class_name = f"app.logger.{self.log_type}"
        method_name = self.entry_type

        # 构建消息内容
        message_parts = [
            f"session={self.session_id}",
            f"request={self.request_id}",
            f"type={self.log_type}/{self.entry_type}"
        ]

        # 添加关键数据字段
        for key, value in self.data.items():
            if key in ['method', 'url', 'status_code', 'duration_ms', 'model',
                       'message_count', 'response_length', 'finish_reason', 'client_ip']:
                message_parts.append(f"{key}={value}")

        message = " ".join(message_parts)

        # 生成最终日志行
        log_line = f"{formatted_time} {level:<5} [{thread_id}] [{thread_name}] {class_name}:{method_name}:0: {message}"
        return log_line

    def get_file_path(self, base_dir: str) -> str:
        """生成结构化的日志文件路径"""
        # 统一架构：/app/logs/backend/status/api-requests-2025-08-27.log
        filename = f"{self.log_type}-{self.entry_type}s-{self.date}.log"
        return os.path.join(base_dir, "backend", self.content_type, filename)

class AsyncLogger:
    def __init__(self, log_dir: str = "/app/logs"):
        self.log_dir = log_dir
        self.buffer: List[LogEntry] = []
        self.is_writing = False
        self.buffer_size = LOG_BUFFER_SIZE
        self.flush_interval = LOG_FLUSH_INTERVAL
        self._periodic_task = None

        # 延迟启动定期刷新任务
        self._start_periodic_flush()

    def _start_periodic_flush(self):
        """安全地启动定期刷新任务"""
        try:
            # 尝试获取当前事件循环
            loop = asyncio.get_event_loop()
            if loop.is_running() and not self._periodic_task:
                self._periodic_task = asyncio.create_task(self._periodic_flush())
                logger.debug("Periodic flush task started successfully")
        except RuntimeError:
            # 如果没有事件循环，稍后再启动
            logger.debug("No event loop available, will start periodic flush later")
            pass

    async def _periodic_flush(self):
        """定期刷新缓冲区"""
        while True:
            await asyncio.sleep(self.flush_interval)
            await self.flush()

    async def log_api_request_status(self,
                                   request: Request,
                                   session_id: str,
                                   request_id: str):
        """记录API请求状态"""
        if LOG_LEVEL < 1:
            return

        entry = LogEntry(
            timestamp=datetime.utcnow().isoformat(),
            session_id=session_id,
            request_id=request_id,
            log_type='api',
            entry_type='request',
            content_type='status',
            method=request.method,
            url=str(request.url),
            headers=dict(request.headers) if LOG_LEVEL >= 3 else {},
            client_ip=request.client.host if request.client else None
        )

        await self._add_to_buffer(entry)

    async def log_api_request_content(self,
                                    request: Request,
                                    content: Any,
                                    session_id: str,
                                    request_id: str):
        """记录API请求内容"""
        if LOG_LEVEL < 2 or not ENABLE_CONTENT_LOG:
            return

        entry = LogEntry(
            timestamp=datetime.utcnow().isoformat(),
            session_id=session_id,
            request_id=request_id,
            log_type='api',
            entry_type='request',
            content_type='content',
            method=request.method,
            url=str(request.url),
            content=content,
            content_length=len(str(content)) if content else 0
        )

        await self._add_to_buffer(entry)

    async def log_api_response_status(self,
                                    response: Response,
                                    duration_ms: float,
                                    session_id: str,
                                    request_id: str,
                                    is_streaming: bool = False):
        """记录API响应状态"""
        if LOG_LEVEL < 1:
            return

        entry = LogEntry(
            timestamp=datetime.utcnow().isoformat(),
            session_id=session_id,
            request_id=request_id,
            log_type='api',
            entry_type='response',
            content_type='status',
            status_code=response.status_code,
            duration_ms=duration_ms,
            is_streaming=is_streaming,
            headers=dict(response.headers) if LOG_LEVEL >= 3 else {}
        )

        await self._add_to_buffer(entry)

    async def log_api_response_content(self,
                                     content: Any,
                                     session_id: str,
                                     request_id: str,
                                     content_type_hint: str = 'json'):
        """记录API响应内容"""
        if LOG_LEVEL < 2 or not ENABLE_CONTENT_LOG:
            return

        entry = LogEntry(
            timestamp=datetime.utcnow().isoformat(),
            session_id=session_id,
            request_id=request_id,
            log_type='api',
            entry_type='response',
            content_type='content',
            content=content,
            content_type_hint=content_type_hint,
            content_length=len(str(content)) if content else 0
        )

        await self._add_to_buffer(entry)

    async def log_api_request_content(self, 
                                    content: Any, 
                                    session_id: str, 
                                    request_id: str):
        """记录API请求内容"""
        if LOG_LEVEL < 2 or not ENABLE_CONTENT_LOG:
            return

        entry = LogEntry(
            timestamp=datetime.utcnow().isoformat(),
            session_id=session_id,
            request_id=request_id,
            log_type='api',
            entry_type='request_content',
            content=content,
            content_length=len(str(content)) if content else 0
        )
        
        await self._add_to_buffer(entry)

    async def log_api_response_content(self, 
                                     content: Any, 
                                     session_id: str, 
                                     request_id: str,
                                     content_type: str = 'json'):
        """记录API响应内容"""
        if LOG_LEVEL < 2 or not ENABLE_CONTENT_LOG:
            return

        entry = LogEntry(
            timestamp=datetime.utcnow().isoformat(),
            session_id=session_id,
            request_id=request_id,
            log_type='api',
            entry_type='response_content',
            content=content,
            content_type=content_type,
            content_length=len(str(content)) if content else 0
        )
        
        await self._add_to_buffer(entry)

    async def log_llm_request(self,
                            model: str,
                            messages: List[Dict],
                            session_id: str,
                            request_id: str,
                            **kwargs):
        """记录LLM请求"""
        if LOG_LEVEL < 1:
            return

        message_length = 0
        for m in messages:
            message_length += len(m["content"])
        # 状态log
        status_entry = LogEntry(
            timestamp=datetime.utcnow().isoformat(),
            session_id=session_id,
            request_id=request_id,
            log_type='llm',
            entry_type='request',
            content_type='status',
            model=model,
            message_count=len(messages),
            message_length=message_length,
            **kwargs
        )
        await self._add_to_buffer(status_entry)

        # 内容log
        if LOG_LEVEL >= 2 and ENABLE_CONTENT_LOG:
            content_entry = LogEntry(
                timestamp=datetime.utcnow().isoformat(),
                session_id=session_id,
                request_id=request_id,
                log_type='llm',
                entry_type='request',
                content_type='content',
                model=model,
                messages=messages,
                message_length=message_length,
                **kwargs
            )
            await self._add_to_buffer(content_entry)

        # 立即刷新LLM log（确保及时写入）
        await self.flush()

    async def log_llm_response(self,
                             response: Any,
                             duration_ms: float,
                             session_id: str,
                             request_id: str,
                             finish_reason: Optional[str],
                             is_stream: bool = False):
        """记录LLM响应"""
        if LOG_LEVEL < 1:
            return

        # 状态log
        status_entry = LogEntry(
            timestamp=datetime.utcnow().isoformat(),
            session_id=session_id,
            request_id=request_id,
            log_type='llm',
            entry_type='response',
            content_type='status',
            duration_ms=duration_ms,
            is_stream=is_stream,
            finish_reason=finish_reason,
            response_length=len(str(response)) if response else 0
        )
        await self._add_to_buffer(status_entry)

        # 内容log
        if LOG_LEVEL >= 2 and ENABLE_CONTENT_LOG:
            content_entry = LogEntry(
                timestamp=datetime.utcnow().isoformat(),
                session_id=session_id,
                request_id=request_id,
                log_type='llm',
                entry_type='response',
                content_type='content',
                response=response,
                finish_reason=finish_reason,
                is_stream=is_stream
            )
            await self._add_to_buffer(content_entry)

        # 立即刷新LLM log（确保及时写入）
        await self.flush()

    async def _add_to_buffer(self, entry: LogEntry):
        """添加到缓冲区"""
        # 确保定期刷新任务已启动
        if self._periodic_task is None or self._periodic_task.done():
            self._start_periodic_flush()

        self.buffer.append(entry)
        logger.debug(f"Added entry to buffer: {entry.log_type}-{entry.entry_type}, buffer size: {len(self.buffer)}")

        if len(self.buffer) >= self.buffer_size:
            logger.debug("Buffer size reached, flushing...")
            await self.flush()

    async def flush(self):
        """刷新缓冲区到文件"""
        if self.is_writing or not self.buffer:
            return

        logger.debug(f"Flushing {len(self.buffer)} entries to files")
        self.is_writing = True
        entries = self.buffer.copy()
        self.buffer.clear()

        try:
            # 按新架构分组
            grouped_entries = {}

            for entry in entries:
                # 新架构分组
                file_path = entry.get_file_path(self.log_dir)
                if file_path not in grouped_entries:
                    grouped_entries[file_path] = []
                grouped_entries[file_path].append(entry)

            # 写入新架构文件
            for file_path, file_entries in grouped_entries.items():
                await self._write_to_structured_file(file_path, file_entries)

        except Exception as e:
            logger.error(f"Failed to flush log buffer: {e}")
        finally:
            self.is_writing = False

    async def _write_to_structured_file(self, file_path: str, entries: List[LogEntry]):
        """写入结构化日志文件（使用生产环境规范格式）"""
        try:
            # 确保目录存在
            os.makedirs(os.path.dirname(file_path), exist_ok=True)

            async with aiofiles.open(file_path, 'a', encoding='utf-8') as f:
                for entry in entries:
                    # 使用生产环境规范的文本格式
                    log_line = entry.to_log_line() + '\n'
                    await f.write(log_line)

        except Exception as e:
            logger.error(f"Failed to write to structured log file {file_path}: {e}")

# 全局logger实例
api_logger = AsyncLogger()

# 导出便捷函数（保持API兼容性）
async def log_api_request_status(request: Request, session_id: str, request_id: str):
    await api_logger.log_api_request_status(request, session_id, request_id)

async def log_api_response_status(response: Response, duration_ms: float, session_id: str, request_id: str, is_streaming: bool = False):
    await api_logger.log_api_response_status(response, duration_ms, session_id, request_id, is_streaming)

async def log_api_request_content(request: Request, content: Any, session_id: str, request_id: str):
    await api_logger.log_api_request_content(request, content, session_id, request_id)

async def log_api_response_content(content: Any, session_id: str, request_id: str, content_type_hint: str = 'json'):
    await api_logger.log_api_response_content(content, session_id, request_id, content_type_hint)

async def log_llm_request(model: str, messages: List[Dict], session_id: str, request_id: str, **kwargs):
    await api_logger.log_llm_request(model, messages, session_id, request_id, **kwargs)

async def log_llm_response(response: Any, duration_ms: float, session_id: str, request_id: str, finish_reason: Optional[str], is_stream: bool = False):
    await api_logger.log_llm_response(response, duration_ms, session_id, request_id, finish_reason, is_stream)
