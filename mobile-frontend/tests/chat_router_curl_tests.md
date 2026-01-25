# Chat Router 接口 curl 测试命令

## 🚀 快速开始

### 基础配置
```bash
# 设置基础变量
BASE_URL="http://localhost:8000"
API_PREFIX="/api/v1"
AUTH_HEADER="Bearer test_user_123"
MESSAGE_ID=$(date +%s%3N)  # 生成消息ID
```

## 📋 主要接口测试

### 1. 报告生成模式（流式响应）
```bash
# 基本报告生成测试
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=请帮我生成一份关于人工智能发展趋势的报告" \
  -F "mode=report" \
  -F "model=qwen-max" \
  -F "message_id=${MESSAGE_ID}" \
  -F "use_search=true" \
  -F "search_type=ai"
```

### 2. 深度洞察模式（JSON响应）
```bash
# 深度洞察测试
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=请帮我研究一下智能体技术的发展现状和趋势" \
  -F "mode=deepinsight" \
  -F "model=qwen-max" \
  -F "message_id=$(date +%s%3N)" \
  -F "metadata={\"project_id\":\"test-project-123\",\"task_type\":\"research\",\"max_iterations\":5}"
```

### 3. 文件上传测试
```bash
# 创建测试文件
echo "这是一个测试文件内容，用于测试文件上传功能。" > /tmp/test_upload.txt

# 文件上传测试
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=请分析这个文件的内容" \
  -F "mode=report" \
  -F "model=qwen-max" \
  -F "message_id=$(date +%s%3N)" \
  -F "use_search=false" \
  -F "file=@/tmp/test_upload.txt"

# 清理测试文件
rm -f /tmp/test_upload.txt
```

### 4. 聊天历史查询
```bash
# 获取聊天历史
curl -X GET "${BASE_URL}${API_PREFIX}/chat?staff_code=test_user_123" \
  -H "Authorization: ${AUTH_HEADER}"

# 获取指定模式的聊天历史
curl -X GET "${BASE_URL}${API_PREFIX}/chat?staff_code=test_user_123&mode=report" \
  -H "Authorization: ${AUTH_HEADER}"

# 限制返回数量
curl -X GET "${BASE_URL}${API_PREFIX}/chat?staff_code=test_user_123&limit=10" \
  -H "Authorization: ${AUTH_HEADER}"
```

### 5. 清除聊天历史
```bash
# 清除聊天历史
curl -X DELETE "${BASE_URL}${API_PREFIX}/chat?staff_code=test_user_123" \
  -H "Authorization: ${AUTH_HEADER}"
```

### 6. DeepInsight 项目状态查询
```bash
# 查询项目状态
curl -X GET "${BASE_URL}${API_PREFIX}/agentV2/general-agent/deepinsight/projects?project_id=test-project-123" \
  -H "Authorization: ${AUTH_HEADER}"
```

## ⚠️ 错误处理测试

### 1. 未授权访问测试
```bash
# 不带Authorization头
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -F "query=测试未授权访问" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)"

# 错误的Authorization格式
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: InvalidToken" \
  -F "query=测试无效token" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)"
```

### 2. 无效参数测试
```bash
# 无效模式
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=测试无效模式" \
  -F "mode=invalid_mode" \
  -F "message_id=$(date +%s%3N)"

# 缺少必填参数
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "mode=report"
```

### 3. 搜索类型测试
```bash
# AI搜索类型
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=AI搜索测试" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)" \
  -F "use_search=true" \
  -F "search_type=ai"

# Web搜索类型
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=Web搜索测试" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)" \
  -F "use_search=true" \
  -F "search_type=web"

# 禁用搜索
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=无搜索测试" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)" \
  -F "use_search=false"
```

## 🎯 前端集成示例

### JavaScript/Fetch API 示例
```javascript
// 报告生成（流式响应）
async function testReportGeneration() {
  const formData = new FormData();
  formData.append('query', '请帮我生成一份关于人工智能的报告');
  formData.append('mode', 'report');
  formData.append('model', 'qwen-max');
  formData.append('message_id', Date.now().toString());
  formData.append('use_search', 'true');
  formData.append('search_type', 'ai');

  const response = await fetch('/api/v1/chat', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test_user_123'
    },
    body: formData
  });

  if (response.ok) {
    const reader = response.body.getReader();
    const decoder = new TextDecoder();
    
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      
      const chunk = decoder.decode(value);
      console.log('收到数据:', chunk);
    }
  }
}

// 深度洞察（JSON响应）
async function testDeepInsight() {
  const formData = new FormData();
  formData.append('query', '研究智能体技术发展趋势');
  formData.append('mode', 'deepinsight');
  formData.append('model', 'qwen-max');
  formData.append('message_id', Date.now().toString());
  
  const metadata = {
    project_id: 'test-project-123',
    task_type: 'research',
    max_iterations: 5
  };
  formData.append('metadata', JSON.stringify(metadata));

  const response = await fetch('/api/v1/chat', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test_user_123'
    },
    body: formData
  });

  const result = await response.json();
  console.log('响应:', result);
}
```

### Axios 示例
```javascript
// 使用 Axios
import axios from 'axios';

// 报告生成
async function testReportWithAxios() {
  const formData = new FormData();
  formData.append('query', '生成技术报告');
  formData.append('mode', 'report');
  formData.append('message_id', Date.now().toString());

  try {
    const response = await axios.post('/api/v1/chat', formData, {
      headers: {
        'Authorization': 'Bearer test_user_123',
        'Content-Type': 'multipart/form-data'
      },
      responseType: 'stream' // 对于流式响应
    });

    console.log('成功:', response.data);
  } catch (error) {
    console.error('错误:', error.response?.data || error.message);
  }
}
```

## 📊 响应格式说明

### 流式响应（SSE格式）
```
data: {"event": "search_start", "data": {"message": "正在搜索...", "type": "search"}}
data: {"event": "content", "data": {"content": "生成的内容...", "message_id": "123456"}}
data: {"event": "done", "data": {"message": "完成"}}
```

### JSON响应格式
```json
{
  "code": 200,
  "message": "成功",
  "data": {
    // 具体数据
  }
}
```

### 错误响应格式
```json
{
  "code": 500,
  "message": "服务器内部错误: 具体错误信息",
  "data": null
}
```

## 🔧 调试技巧

### 1. 查看完整响应
```bash
# 添加 -v 参数查看详细请求信息
curl -v -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=测试查询" \
  -F "mode=report" \
  -F "message_id=${MESSAGE_ID}"
```

### 2. 保存响应到文件
```bash
# 流式响应保存
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=测试查询" \
  -F "mode=report" \
  -F "message_id=${MESSAGE_ID}" > response.txt

# JSON响应格式化保存
curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "mode=deepinsight" \
  -F "message_id=${MESSAGE_ID}" | jq '.' > response.json
```

### 3. 性能测试
```bash
# 测试响应时间
time curl -X POST "${BASE_URL}${API_PREFIX}/chat" \
  -H "Authorization: ${AUTH_HEADER}" \
  -F "query=性能测试" \
  -F "mode=report" \
  -F "message_id=${MESSAGE_ID}" > /dev/null
```

## 🚨 注意事项

1. **消息ID**: 必须是唯一的，建议使用时间戳
2. **文件上传**: 确保文件存在且有读取权限
3. **流式响应**: 需要正确处理SSE格式
4. **错误处理**: 总是检查HTTP状态码
5. **超时设置**: 流式响应可能需要较长超时时间

## 📚 相关文档

- [FastAPI文档](https://fastapi.tiangolo.com/)
- [cURL文档](https://curl.se/docs/)
- [SSE(Server-Sent Events)](https://developer.mozilla.org/en-US/docs/Web/API/Server-sent_events)
- [Fetch API](https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API)