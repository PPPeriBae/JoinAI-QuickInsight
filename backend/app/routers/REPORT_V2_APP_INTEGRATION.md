# Report V2 交互式应用集成 - 修改说明

## 修改概览

本次修改为 `report_router_v2.py` 添加了异步生成交互式应用的功能，参考了 `report_router_with_app.py` 的实现。

## 主要修改

### 1. 新增导入和常量

**文件**: `backend/app/routers/report_router_v2.py`

- 新增导入: `os`, `FileResponse`, `Template`
- 新增常量:
  - `REPORT_API_BASE_URL`: 报告服务的base URL
  - `APP_PLACEHOLDER_HTML`: 交互式应用占位符HTML
  - `IFRAME_HTML_TEMPLATE`: iframe HTML模板（带展开/全屏功能）
  - `GEN_APP_SYSTEM_PROMPT`: 生成应用的系统提示词

### 2. 新增 gen_app 函数

**位置**: 第270-319行

```python
async def gen_app(
    content: str,
    query: str,
    model: str,
    output_dir: Path,
    session_id: str
) -> bool
```

**功能**:
- 判断内容是否适合生成交互式应用
- 如果适合，调用LLM生成app.html
- 返回True表示生成成功，False表示无需生成

### 3. 修改 generate_stream 函数

**关键修改点**:

#### 3.1 创建输出目录 (第282-287行)
```python
# 创建输出目录（用于保存 app.html）
output_base_dir = current_file.parent.parent.parent.parent / "data" / "output" / "reports"
output_base_dir.mkdir(parents=True, exist_ok=True)
output_dir = output_base_dir / session_id
output_dir.mkdir(exist_ok=True)
```

#### 3.2 立即启动应用生成任务 (第532-536行)
- 在 `generate_start` 事件之后**立即**启动
- 与HTML生成**并行执行**，不阻塞流式输出
- 使用 `asyncio.create_task` 创建异步任务

#### 3.3 注入占位符 (第677-697行)
- 在HTML流式生成完成后
- 在 `</body>` 之前注入 `APP_PLACEHOLDER_HTML`
- 通过SSE发送占位符内容给前端

#### 3.4 等待app生成并发送事件 (第731-754行)
- 等待 `app_task` 完成
- 如果生成成功: 发送 `app_ready` 事件 + `app_url` + `iframe_template`
- 如果无需生成或失败: 发送 `app_ready` 事件 + `app_url: None`

### 4. 新增路由

**文件**: `backend/app/routers/report_router_v2.py` (第1940-1970行)

```python
@router.get("/app/{session_id}")
async def get_app_html(session_id: str):
```

**功能**: 返回生成的 `app.html` 文件

### 5. 新增SSE事件类型

**文件**: `backend/app/routers/report/models.py` (第82行)

```python
APP_READY = "app_ready"  # 交互式应用生成完成（或无需生成）
```

## 流程说明

### 完整流程

1. **搜索/文件解析** → 获取 `content_material`
2. **开始生成报告** → 发送 `generate_start` 事件
3. **立即启动异步任务** → `gen_app(content_material, query, model, output_dir, session_id)` **（并行执行，不阻塞）**
4. **HTML流式生成** → 实时检测图片占位符并异步搜索
5. **HTML生成完成** → 注入 `APP_PLACEHOLDER_HTML` 到 `</body>` 前
6. **等待图片搜索** → 完成剩余图片搜索任务
7. **等待app生成** → 等待 `app_task` 完成（通常比图片搜索快）
8. **发送app_ready事件**:
   - 成功: `{ "app_url": "/api/report/app/{session_id}", "iframe_template": "..." }`
   - 失败: `{ "app_url": None }`
9. **发送done事件** → 报告生成完成

**关键优化**: 交互式应用与HTML生成**并行执行**，大幅缩短总等待时间！

### SSE事件序列

```
search_start → search_done
↓
generate_start → content (流式) → content (占位符)
↓
image_ready / image_failed (并行)
↓
app_ready
↓
done
```

## 前端集成说明

### 需要处理的SSE事件

1. **content事件** (包含占位符):
   ```javascript
   if (data.content.includes('APP_PLACEHOLDER')) {
     // 占位符已插入，等待 app_ready 事件
   }
   ```

2. **app_ready事件**:
   ```javascript
   if (data.app_url) {
     // 生成成功，替换占位符为 iframe
     const placeholder = document.getElementById('APP_PLACEHOLDER');
     placeholder.outerHTML = data.iframe_template;
   } else {
     // 无需生成或失败，删除占位符
     const placeholder = document.getElementById('APP_PLACEHOLDER');
     placeholder?.remove();
   }
   ```

## 输出目录结构

```
data/output/reports/{session_id}/
├── app.html         # 交互式应用（如果生成）
└── (其他文件)
```

## 测试建议

1. **测试场景1**: 适合生成应用的内容（如数据表格、计算公式）
   - 验证 `app.html` 是否生成
   - 验证 `app_ready` 事件包含 `app_url`
   - 验证占位符被正确替换为iframe

2. **测试场景2**: 不适合生成应用的内容（如纯文字叙述）
   - 验证 `app.html` 未生成
   - 验证 `app_ready` 事件 `app_url` 为 `None`
   - 验证占位符被删除

3. **测试场景3**: app生成失败（如LLM异常）
   - 验证不影响报告主体生成
   - 验证 `app_ready` 事件 `app_url` 为 `None`
   - 验证占位符被删除

## 注意事项

1. **输出目录**: 使用 `data/output/reports/{session_id}/` 而非 `test/output/`
2. **只生成一个应用**: 每个报告只支持一个交互式应用
3. **不影响主流程**: app生成失败不会影响报告生成
4. **异步执行**: app生成与图片搜索并行执行，不阻塞报告输出
5. **占位符位置**: 固定在HTML底部（`</body>` 之前）

## 兼容性

- 向后兼容: 前端不处理 `app_ready` 事件时，仍可正常显示报告（只是占位符不会被处理）
- 优雅降级: app生成失败时自动删除占位符，不影响用户体验

## 性能优化（重要更新）

### 并行执行策略

**优化前**: HTML生成完成后才开始生成交互式应用
```
总时间 = HTML生成时间 + 应用生成时间
例如: 20秒 + 15秒 = 35秒
```

**优化后**: HTML生成与应用生成并行执行
```
总时间 ≈ max(HTML生成时间, 应用生成时间)
例如: max(20秒, 15秒) = 20秒
```

**性能提升**: 约 **40-50%** 的时间节省！

### 实现细节

1. **启动时机**: 在 `generate_start` 事件后立即启动应用生成任务
2. **执行方式**: 使用 `asyncio.create_task` 创建异步任务，不阻塞主流程
3. **等待时机**: 在HTML生成完成、图片搜索完成后再等待应用任务
4. **用户体验**: 用户感知不到应用生成的额外等待时间

### 流程对比

**优化前**:
```
搜索 → HTML生成(20s) → 注入占位符 → 应用生成(15s) → done (总计35s+)
```

**优化后**:
```
搜索 → 启动应用任务 ──┐
          ↓            │
    HTML生成(20s)       │ 应用生成(15s)
          ↓            │
    注入占位符 ←────────┘
          ↓
    等待应用完成(0-5s) → done (总计20-25s)
```

### 代码位置

**启动任务** (第532-536行):
```python
# ========== 立即启动交互式应用生成任务（与HTML生成并行）==========
app_task = asyncio.create_task(
    gen_app(content_material, query, model, output_dir, session_id)
)
logger.info(f"[REPORT-V3][SID:{session_id}] 交互式应用生成任务已启动（并行）")
```

**等待完成** (第733-754行):
```python
# ========== 等待交互式应用生成完成 ==========
app_generated = await app_task
# 发送 app_ready 事件
```
