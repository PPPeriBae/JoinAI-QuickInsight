# 前端交互式应用集成 - 修改说明

## 问题诊断

**问题**: 后端成功生成交互式应用并发送 `app_ready` 事件，但前端占位符没有被替换，一直显示"交互式应用正在生成中"。

**原因**: 前端缺少对 `app_ready` 事件的处理逻辑。

## 修改内容

### 1. 添加 SSE 事件类型定义

**文件**: `report-front/components/task-card/types.ts`

- ✅ 在 `SSEEventType` 中添加 `'app_ready'` 事件类型
- ✅ 在 `SSEPayload` 中添加字段：
  - `app_url?: string | null` - 应用URL
  - `iframe_template?: string` - iframe HTML模板
- ✅ 在 `updateTasksByEvent` 中添加 `app_ready` 分支处理

### 2. 添加 iframe 操作方法

**文件**: `report-front/components/editor/preview/index.tsx`

- ✅ 在 `ReportIframeHandle` 接口中添加方法：
  - `replaceAppPlaceholder: (iframeTemplate: string) => void`
  - `removeAppPlaceholder: () => void`
- ✅ 实现 `replaceAppPlaceholder` 方法 (第373-388行)
  - 查找 `APP_PLACEHOLDER` 元素
  - 解析 iframe 模板并替换占位符
- ✅ 实现 `removeAppPlaceholder` 方法 (第390-403行)
  - 查找并删除 `APP_PLACEHOLDER` 元素
- ✅ 在 `useEffect` 中将新方法添加到接口

### 3. 添加事件处理逻辑

**文件**: `report-front/components/editor/ask-ai/index.tsx`

- ✅ 在 SSE 事件处理 switch 中添加 `app_ready` 分支 (第837-880行)
- ✅ 如果 `app_url` 存在：
  - 调用 `reportIframeHandle.replaceAppPlaceholder(iframe_template)`
  - 更新 `receivedContent` 中的占位符（用于导出）
- ✅ 如果 `app_url` 为 `null`：
  - 调用 `reportIframeHandle.removeAppPlaceholder()`
  - 从 `receivedContent` 中删除占位符

## 实现逻辑

### 占位符替换流程

1. **后端生成占位符**:
   ```html
   <div id="APP_PLACEHOLDER" class="app-placeholder">
     <p>正在生成交互式应用...</p>
   </div>
   ```

2. **前端接收 content 事件**:
   - 占位符随 HTML 流式输出显示在 iframe 中
   - 用户看到"正在生成交互式应用..."

3. **后端发送 app_ready 事件**:
   ```json
   {
     "app_url": "/api/report/app/{session_id}",
     "iframe_template": "<style>...</style><section>...</section><script>...</script>"
   }
   ```

4. **前端处理 app_ready 事件**:
   - 调用 `replaceAppPlaceholder(iframe_template)`
   - 在 iframe 中查找 `#APP_PLACEHOLDER`
   - 将占位符替换为完整的 iframe HTML（包含样式、脚本、展开/全屏按钮）
   - 同时更新 `receivedContent`（用于最终导出）

### 代码示例

**preview/index.tsx - replaceAppPlaceholder 实现**:
```typescript
const replaceAppPlaceholder = useCallback((iframeTemplate: string) => {
  if (!iframeRef?.current?.contentDocument) return;

  const doc = iframeRef.current.contentDocument;
  const placeholder = doc.getElementById('APP_PLACEHOLDER');
  
  if (placeholder) {
    // 创建临时容器解析 iframe 模板
    const tempDiv = doc.createElement('div');
    tempDiv.innerHTML = iframeTemplate;
    
    // 替换占位符为实际内容
    placeholder.replaceWith(...Array.from(tempDiv.childNodes));
    console.log('[Report-Iframe] 交互式应用占位符已替换为 iframe');
  }
}, [iframeRef]);
```

**ask-ai/index.tsx - app_ready 事件处理**:
```typescript
case 'app_ready':
  if (eventData.app_url && eventData.iframe_template) {
    // 应用生成成功，替换占位符
    console.log('[V3] 交互式应用生成完成');
    
    // 替换 iframe 中的占位符
    if (reportIframeHandle) {
      reportIframeHandle.replaceAppPlaceholder(eventData.iframe_template);
    }

    // 同时更新 receivedContent（用于导出）
    receivedContent = receivedContent.replace(
      /<div id="APP_PLACEHOLDER"[^>]*>[\s\S]*?<\/div>/gi,
      eventData.iframe_template
    );
  } else {
    // 无需生成或失败，删除占位符
    console.log('[V3] 无需生成交互式应用，移除占位符');
    
    if (reportIframeHandle) {
      reportIframeHandle.removeAppPlaceholder();
    }

    receivedContent = receivedContent.replace(
      /<div id="APP_PLACEHOLDER"[^>]*>[\s\S]*?<\/div>/gi,
      ''
    );
  }
  break;
```

## 测试验证

### 验证步骤

1. **启动前端服务**:
   ```bash
   cd report-front
   npm run dev
   ```

2. **生成包含数据的报告**:
   - 输入包含表格、数据、计算公式的查询
   - 观察占位符是否显示
   - 等待 `app_ready` 事件
   - 验证占位符是否被替换为 iframe

3. **检查控制台日志**:
   ```
   [V3] 交互式应用生成完成，准备替换占位符: /api/report/app/{session_id}
   [Report-Iframe] 交互式应用占位符已替换为 iframe
   [V3] 交互式应用占位符替换完成
   ```

4. **测试占位符移除**:
   - 输入纯文字内容（不适合生成应用）
   - 验证占位符是否被删除

### 可能的问题

1. **占位符未找到**:
   - 检查后端是否正确注入了 `APP_PLACEHOLDER`
   - 检查 `id` 属性是否正确（大小写敏感）

2. **iframe 模板未正确解析**:
   - 检查 `iframe_template` 是否包含完整的 HTML
   - 检查是否有特殊字符需要转义

3. **CORS 问题**:
   - 检查 `/api/report/app/{session_id}` 路由的 CORS 配置
   - 确保前端可以加载 iframe 内容

## 完整流程图

```
用户发起报告生成
    ↓
后端搜索/文件解析
    ↓
后端流式生成 HTML
    ↓
前端实时显示内容
    ↓
后端注入 APP_PLACEHOLDER
    ↓
前端显示"正在生成交互式应用..."
    ↓
后端异步调用 gen_app
    ↓
    ├─ 生成成功 → app.html 保存
    │   ↓
    │   发送 app_ready (app_url, iframe_template)
    │   ↓
    │   前端替换占位符为 iframe
    │
    └─ 无需生成/失败
        ↓
        发送 app_ready (app_url: null)
        ↓
        前端删除占位符
    ↓
后端发送 done 事件
    ↓
报告生成完成
```

## 后续优化建议

1. **加载动画**: 为占位符添加更友好的加载动画
2. **错误提示**: 当应用生成失败时显示更详细的错误信息
3. **重试机制**: 允许用户手动重新生成失败的应用
4. **预览功能**: 在报告编辑器中支持预览交互式应用
