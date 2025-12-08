# SearchSummarizeService 内部调用说明文档

## 1. 服务概述

`SearchSummarizeService` 是一个搜索总结服务类，提供了从搜索到内容生成的完整流程，支持流式和非流式两种响应模式。

## 2. 快速使用

### 2.1 直接使用全局实例

```python
from app.services.search_and_summarize import search_summarize_service
from app.models import SearchSummarizeRequest

# 创建请求对象
request = SearchSummarizeRequest(
    query="长期吃外卖会引发什么问题",
    model="Qwen/Qwen2.5-7B-Instruct",
    temperature=0.6,
    target_words=2000,
    top_k=10,
    freshness="noLimit",
    stream=False
)

# 调用服务
result = await search_summarize_service.handle(request)
```

### 2.2 自定义实例

```python
from app.services.search_and_summarize import SearchSummarizeService
from app.models import SearchSummarizeRequest

# 创建自定义实例
service = SearchSummarizeService(
    api_key="your_api_key",
    api_url="https://api.siliconflow.cn/v1"
)

# 创建请求并调用
request = SearchSummarizeRequest(...)
result = await service.handle(request)
```

## 3. 核心接口

### 3.1 handle方法

**签名**：`async handle(request: SearchSummarizeRequest)`

**功能**：处理搜索总结请求，返回生成的内容

**参数**：`request` - `SearchSummarizeRequest` 对象

**返回值**：
- 非流式：字典格式的完整响应
- 流式：`StreamingResponse` 对象

## 4. 请求参数 (SearchSummarizeRequest)

| 参数名 | 类型 | 必填 | 描述 |
|--------|------|------|------|
| query | str | 是 | 搜索查询语句 |
| model | str | 是 | 使用的模型名称，如 "Qwen/Qwen2.5-7B-Instruct" |
| temperature | float | 否 | 生成温度，0-1之间，默认0.6 |
| target_words | int | 否 | 目标生成字数，默认4096 |
| top_k | int | 否 | 搜索结果数量，默认10 |
| freshness | str | 否 | 搜索结果时效性，如 "noLimit"、"1m"(1个月) |
| stream | bool | 否 | 是否使用流式响应，默认False |

## 5. 响应格式

### 5.1 非流式响应（占位符已替换为真实链接）

```python
{
    "query": "查询内容",
    "search_results": {
        "count": 搜索结果数量
    },
    "markdown_content": "生成的Markdown内容（IMAGE_PLACEHOLDER_* 已替换为图片真实 URL）",
    "word_count": 实际生成字数,
    "generation_time_ms": 生成耗时(毫秒),
    "finish_reason": "完成原因(stop/timeout)"
}
```

### 5.2 流式响应 (SSE)

流式响应通过 Server-Sent Events (SSE) 发送，包含以下阶段：

1. **搜索阶段**：
   ```json
   {"stage": "search", "query": "查询内容", "source_count": 来源数量}
   ```

2. **生成阶段**：
   ```json
   {"stage": "generating", "message": "正在生成深度内容..."}
   ```

3. **内容阶段**：
   ```json
   {"stage": "content", "content": "生成的内容片段"}
   ```

4. **图片就绪阶段**（可能出现 1~2 次，最多返回两张图片）：
   ```json
   {
     "stage": "image_ready",
     "image_count": 返回的图片数量,
     "images": [
       {"title": "图片标题", "url": "图片直链"},
       ...
     ]
   }
   ```
   - 首次：在检测到占位符后并行图片搜索完成即推送。
   - 结束补发：流式结束后会用全文占位符再补搜一次，若拿到更多图片会再次推送。

5. **完成阶段**：
   ```json
   {"stage": "done", "word_count": 实际生成字数, "generation_time_ms": 生成耗时, "finish_reason": "完成原因"}
   ```

6. **错误阶段**：
   ```json
   {"stage": "error", "error": true, "message": "错误信息"}
   ```

## 6. 调用示例

### 6.1 非流式调用示例

```python
from app.services.search_and_summarize import search_summarize_service
from app.models import SearchSummarizeRequest

async def example_non_stream():
    # 创建请求对象
    request = SearchSummarizeRequest(
        query="长期吃外卖会引发什么问题",
        model="Qwen/Qwen2.5-7B-Instruct",
        temperature=0.6,
        target_words=2000,
        top_k=10,
        stream=False
    )
    
    # 调用服务
    try:
        result = await search_summarize_service.handle(request)
        print(f"生成内容: {result['markdown_content']}")
        print(f"字数统计: {result['word_count']}")
        print(f"耗时: {result['generation_time_ms']}ms")
        return result
    except Exception as e:
        print(f"调用失败: {e}")
        raise
```

### 6.2 流式调用示例

```python
from app.services.search_and_summarize import search_summarize_service
from app.models import SearchSummarizeRequest
import json

async def example_stream():
    # 创建请求对象
    request = SearchSummarizeRequest(
        query="长期吃外卖会引发什么问题",
        model="Qwen/Qwen2.5-7B-Instruct",
        temperature=0.6,
        target_words=2000,
        top_k=10,
        stream=True
    )
    
    try:
        result = await search_summarize_service.handle(request)
        full_content = ""
        
        # 处理流式响应
        async for chunk in result.body_iterator:
            chunk_str = chunk
            lines = chunk_str.strip().split('\n')
            
            for line in lines:
                if line.startswith('data: '):
                    try:
                        data = json.loads(line[6:])
                        
                        if data.get('stage') == 'content':
                            content = data.get('content', '')
                            full_content += content
                            print(f"接收到内容: {content[:50]}...")
                        elif data.get('stage') == 'done':
                            print(f"生成完成，总字数: {data.get('word_count')}")
                            print(f"耗时: {data.get('generation_time_ms')}ms")
                    except json.JSONDecodeError:
                        continue
        
        return full_content
    except Exception as e:
        print(f"调用失败: {e}")
        raise
```

## 7. 注意事项

1. **异步调用**：`handle` 方法是异步的，必须在异步函数中使用 `await` 调用

2. **模型选择**：确保使用的模型名称在 SiliconFlow 平台上可用

3. **目标字数**：设置合理的 `target_words`，建议不超过 8000，避免生成超时

4. **流式响应处理**：流式响应返回的是 `StreamingResponse` 对象，需要通过 `body_iterator` 迭代获取内容

5. **错误处理**：调用时需要捕获可能的异常，如搜索失败、生成失败等

6. **环境依赖**：确保已配置正确的 SiliconFlow API 密钥和 URL

## 8. 相关模块

- 请求模型：`app.models.SearchSummarizeRequest`
- 搜索服务：`app.services.bocha_search`
- 统计服务：`app.services.stats_service`

## 9. 测试代码

可参考文件末尾的 `test_search_summarize` 函数获取更详细的使用示例。