
### 1.上传文件
```mermaid
sequenceDiagram
    participant User as 用户
    participant UI as 前端 UI
    participant FE as 前端(fetch上传)
    participant BE as FastAPI(upload接口)
    participant FS as 文件系统/存储

    User->>UI: 选择文件
    UI->>FE: 调用 fetch("/upload")
    FE->>BE: 上传文件 (multipart/form-data)
    BE->>FS: 保存文件到 session_dir
    BE-->>FE: 返回 {"ok": true, "session_dir": ...}
    FE-->>UI: 显示“上传成功”
```

### 2.生成大纲
```mermaid
sequenceDiagram
    participant User as 用户
    participant UI as 前端 UI
    participant FE as 前端(fetch + SSE解析)
    participant BE as FastAPI(generate_outline)
    participant LLM as 大模型(流式输出)

    User->>UI: 点击“生成大纲”
    UI->>FE: 调用 fetch("/generate_outline")
    FE->>BE: 建立 SSE 长连接 (StreamingResponse)

    BE->>LLM: 请求大纲生成
    LLM-->>BE: 逐步返回 token

    loop 流式生成
        BE-->>FE: yield SSE: data: {chunk}\n\n
        FE-->>UI: onChunk(chunk) → UI 渐进显示
    end

    LLM-->>BE: [END]
    BE-->>FE: yield SSE: data: {"done": true}\n\n
    BE-->>FE: 关闭 SSE 连接
    FE-->>UI: 渲染完整大纲

    Note over FE,BE: ⚡ 没有 AbortController，前端不会主动中断
    Note over UI: UI 渐进显示直至服务端结束
```

### 3.修改大纲
```mermaid
sequenceDiagram
    participant User as 用户
    participant UI as 前端 UI
    participant FE as 前端(fetch请求)
    participant BE as FastAPI(modify_outline)
    participant FS as 文件系统/存储

    User->>UI: 编辑大纲内容
    UI->>FE: fetch("/modify_outline", {outline})
    FE->>BE: 提交修改后的大纲(JSON)
    BE->>FS: 覆盖写入 outline.json
    BE-->>FE: 返回 {"ok": true}
    FE-->>UI: 更新UI显示“修改成功”
```

### 4.生成PPT
```mermaid
sequenceDiagram
    participant User as 用户
    participant UI as 前端 UI
    participant FE as 前端(fetch+SSE解析)
    participant BE as FastAPI(generate_ppt)
    participant Engine as PPT生成引擎(内部逻辑)

    User->>UI: 点击“生成PPT”
    UI->>FE: fetch("/generate_ppt") 建立 SSE
    FE->>BE: 建立长连接 (StreamingResponse)

    BE->>Engine: 调用PPT生成逻辑
    loop 逐步进度
        Engine-->>BE: 返回进度状态(step)
        BE-->>FE: yield SSE data: {"progress": step}
        FE-->>UI: onChunk(step) → 显示进度条
    end
    Engine-->>BE: PPT生成完成
    BE-->>FE: yield data: {"done": true}
    BE-->>FE: 关闭 SSE
    FE-->>UI: 显示“生成完成，可下载”
```

### 5.下载PPT
```mermaid
sequenceDiagram
    participant User as 用户
    participant UI as 前端 UI
    participant FE as 前端(fetch下载)
    participant BE as FastAPI(download接口)
    participant FS as 文件系统/存储

    User->>UI: 点击“下载PPT”
    UI->>FE: fetch("/download")
    FE->>BE: 请求文件下载
    BE->>FS: 读取生成的PPT文件
    BE-->>FE: 返回文件流 (.pptx)
    FE-->>UI: 触发浏览器保存
```

### 6.整体流程(上传文件 → 生成大纲 → 修改大纲 → 生成PPT → 下载PPT)
```mermaid
sequenceDiagram
    participant User as 用户
    participant UI as 前端 UI
    participant FE as 前端(fetch+SSE)
    participant BE as FastAPI(后端接口)
    participant FS as 文件系统/存储
    participant LLM as 大模型
    participant Engine as PPT生成引擎

    User->>UI: 上传文件
    UI->>FE: fetch("/upload")
    FE->>BE: 上传文件
    BE->>FS: 保存文件
    BE-->>FE: 返回session_dir

    User->>UI: 点击“生成大纲”
    UI->>FE: fetch("/generate_outline") SSE
    BE->>LLM: 调用大模型生成大纲
    loop 流式大纲
        LLM-->>BE: token
        BE-->>FE: yield SSE {chunk}
        FE-->>UI: onChunk(chunk)
    end
    BE-->>FE: done

    User->>UI: 修改大纲
    UI->>FE: fetch("/modify_outline", {outline})
    FE->>BE: 提交修改后的JSON
    BE->>FS: 更新 outline.json
    BE-->>FE: 返回 {"ok": true}
    FE-->>UI: 显示“修改成功”

    User->>UI: 点击“生成PPT”
    UI->>FE: fetch("/generate_ppt") SSE
    BE->>Engine: 调用PPT生成
    loop 流式进度
        Engine-->>BE: 进度状态
        BE-->>FE: yield SSE {progress}
        FE-->>UI: onChunk(progress)
    end
    BE-->>FE: done

    User->>UI: 点击“下载PPT”
    UI->>FE: fetch("/download")
    BE->>FS: 读取PPT
    BE-->>FE: 返回文件流
    FE-->>UI: 触发保存对话框
```