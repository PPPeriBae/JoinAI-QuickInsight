# -*- coding: utf-8 -*-
"""
In-memory chat task runtime manager (single-instance)
"""
import asyncio
from dataclasses import dataclass, field
from typing import Dict, Optional, Set, Tuple


@dataclass
class ChatTaskRuntimeState:
    task_id: str
    staff_code: str
    user_message_id: str
    assistant_message_id: str
    mode: str
    model: str
    status: str = "running"
    stop_requested: bool = False
    stop_reason: Optional[str] = None
    content: str = ""
    steps: list = field(default_factory=list)
    search_results: dict = field(default_factory=dict)
    images: dict = field(default_factory=dict)
    subscribers: Set[asyncio.Queue] = field(default_factory=set)
    task: Optional[asyncio.Task] = None


class ChatTaskRuntimeManager:
    def __init__(self) -> None:
        self._tasks: Dict[str, ChatTaskRuntimeState] = {}
        self._lock = asyncio.Lock()

    async def get_or_create(self, task_id: str, **kwargs) -> Tuple[ChatTaskRuntimeState, bool]:
        async with self._lock:
            if task_id in self._tasks:
                return self._tasks[task_id], False
            state = ChatTaskRuntimeState(task_id=task_id, **kwargs)
            self._tasks[task_id] = state
            return state, True

    def get(self, task_id: str) -> Optional[ChatTaskRuntimeState]:
        return self._tasks.get(task_id)

    def subscribe(self, state: ChatTaskRuntimeState) -> asyncio.Queue:
        queue: asyncio.Queue = asyncio.Queue(maxsize=200)
        state.subscribers.add(queue)
        return queue

    def unsubscribe(self, state: ChatTaskRuntimeState, queue: asyncio.Queue) -> None:
        state.subscribers.discard(queue)

    def publish(self, state: ChatTaskRuntimeState, payload: str) -> None:
        if not state.subscribers:
            return
        for queue in list(state.subscribers):
            try:
                queue.put_nowait(payload)
            except asyncio.QueueFull:
                continue

    def close(self, state: ChatTaskRuntimeState) -> None:
        for queue in list(state.subscribers):
            try:
                queue.put_nowait(None)
            except asyncio.QueueFull:
                pass
        state.subscribers.clear()

    def request_stop(self, state: ChatTaskRuntimeState, reason: str = "user") -> None:
        state.stop_requested = True
        state.stop_reason = reason

    async def remove(self, task_id: str) -> None:
        async with self._lock:
            self._tasks.pop(task_id, None)


runtime_manager = ChatTaskRuntimeManager()
