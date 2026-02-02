# 交互式应用生成性能优化

## 优化内容

将交互式应用的生成时机从**HTML生成完成后**提前到**HTML开始生成时**，实现并行执行。

## 修改文件

- `backend/app/routers/report_router_v2.py`

## 具体修改

### 修改位置1: 提前启动应用生成任务

**位置**: 第532-536行（`generate_start` 事件后）

```python
# ========== 立即启动交互式应用生成任务（与HTML生成并行）==========
app_task = asyncio.create_task(
    gen_app(content_material, query, model, output_dir, session_id)
)
logger.info(f"[REPORT-V3][SID:{session_id}] 交互式应用生成任务已启动（并行）")
```

### 修改位置2: 删除重复的任务启动代码

**删除**: 之前在HTML生成完成后启动任务的代码（约第701-704行）

```python
# 删除这段重复代码：
# app_task = asyncio.create_task(
#     gen_app(content_material, query, model, output_dir, session_id)
# )
```

## 性能提升

### 优化前
```
总时间 = HTML生成 + 应用生成
例如: 20秒 + 15秒 = 35秒
```

### 优化后
```
总时间 ≈ max(HTML生成, 应用生成)
例如: max(20秒, 15秒) = 20秒
```

**时间节省**: 约 **40-50%** ！

## 执行流程

```
搜索完成
    ↓
发送 generate_start
    ↓
┌───────────────────┬───────────────────┐
│  主线程            │  异步任务          │
│  ↓                │  ↓                │
│  HTML流式生成       │  gen_app()       │
│  (20秒)           │  (15秒)           │
│  ↓                │  ↓                │
│  注入占位符         │  完成              │
│  ↓                │                   │
│  等待图片搜索       │                   │
└───────────────────┴───────────────────┘
                ↓
        等待 app_task (已完成或等待0-5秒)
                ↓
        发送 app_ready 事件
                ↓
            完成 (done)
```

## 用户体验改善

1. **感知等待时间更短**: 应用生成与HTML生成同时进行
2. **占位符显示时间更短**: 当HTML显示完成时，应用通常已经生成好了
3. **整体流程更流畅**: 减少了明显的阻塞等待

## 测试验证

1. 生成包含数据/表格的报告
2. 观察控制台日志:
   ```
   [REPORT-V3][SID:xxx] 交互式应用生成任务已启动（并行）
   [REPORT-V3][SID:xxx] HTML生成完成
   [GEN_APP][SID:xxx] 开始判断是否需要生成交互应用
   [GEN_APP][SID:xxx] 交互式应用生成完成
   [REPORT-V3][SID:xxx] 交互式应用已就绪
   ```
3. 记录总时间，对比优化前后

## 注意事项

- 应用生成使用独立的LLM调用，不影响HTML生成
- 如果应用生成较慢，可能在HTML完成后还需等待几秒
- 异常处理机制保证应用生成失败不影响报告生成
