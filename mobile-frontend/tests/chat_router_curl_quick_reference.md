# Chat Router 接口 curl 快速参考

## 🚀 最常用的测试命令

### 1. 基本报告生成（流式响应）
```bash
curl -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer test_user_123" \
  -F "query=生成人工智能报告" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)"
```

### 2. 深度洞察（JSON响应）
```bash
curl -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer test_user_123" \
  -F "query=研究智能体技术" \
  -F "mode=deepinsight" \
  -F "message_id=$(date +%s%3N)"
```

### 3. 文件上传
```bash
# 先创建测试文件
echo "测试文件内容" > test.txt

# 上传文件
curl -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer test_user_123" \
  -F "query=分析这个文件" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)" \
  -F "file=@test.txt"

# 清理文件
rm test.txt
```

### 4. 获取聊天历史
```bash
curl -X GET "http://localhost:8000/api/v1/chat?staff_code=test_user_123" \
  -H "Authorization: Bearer test_user_123"
```

### 5. 查询DeepInsight项目状态
```bash
curl -X GET "http://localhost:8000/api/v1/agentV2/general-agent/deepinsight/projects?project_id=test-123" \
  -H "Authorization: Bearer test_user_123"
```

## 🔧 调试命令

### 查看详细请求信息
```bash
curl -v -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer test_user_123" \
  -F "query=调试测试" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)"
```

### 格式化JSON响应
```bash
curl -s -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer test_user_123" \
  -F "mode=deepinsight" \
  -F "message_id=$(date +%s%3N)" | jq '.'
```

### 测试响应时间
```bash
time curl -s -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer test_user_123" \
  -F "query=性能测试" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)" > /dev/null
```

## ⚠️ 常见错误处理

### 401 未授权
```bash
# 测试不带认证头
curl -X POST "http://localhost:8000/api/v1/chat" \
  -F "query=测试" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)"
```

### 400 参数错误
```bash
# 测试无效模式
curl -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer test_user_123" \
  -F "query=测试" \
  -F "mode=invalid_mode" \
  -F "message_id=$(date +%s%3N)"
```

## 📝 前端JavaScript示例

### Fetch API
```javascript
// 基本报告生成
async function generateReport() {
  const formData = new FormData();
  formData.append('query', '生成AI报告');
  formData.append('mode', 'report');
  formData.append('message_id', Date.now().toString());

  const response = await fetch('http://localhost:8000/api/v1/chat', {
    method: 'POST',
    headers: {
      'Authorization': 'Bearer test_user_123'
    },
    body: formData
  });

  // 处理流式响应
  const reader = response.body.getReader();
  const decoder = new TextDecoder();
  
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    
    const chunk = decoder.decode(value);
    console.log(chunk);
  }
}
```

### Axios示例
```javascript
// 深度洞察模式
async function deepInsightResearch() {
  const formData = new FormData();
  formData.append('query', '研究智能体技术');
  formData.append('mode', 'deepinsight');
  formData.append('message_id', Date.now().toString());

  try {
    const response = await axios.post('http://localhost:8000/api/v1/chat', formData, {
      headers: {
        'Authorization': 'Bearer test_user_123'
      }
    });
    
    console.log(response.data);
  } catch (error) {
    console.error(error.response?.data || error.message);
  }
}
```

## 🔍 服务状态检查

### 检查服务是否运行
```bash
curl -s "http://localhost:8000/docs" > /dev/null && echo "✅ 服务运行正常" || echo "❌ 服务未启动"
```

### 检查健康状态
```bash
curl -s "http://localhost:8000/health" | jq '.' 2>/dev/null || echo "健康检查接口未配置"
```

## 🚀 一键测试脚本

保存以下内容到 `quick_test.sh` 并执行：

```bash
#!/bin/bash
echo "🚀 Chat Router 快速测试"
echo "======================"

# 基础测试
echo "1. 测试报告生成..."
curl -s -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer test_user_123" \
  -F "query=快速测试" \
  -F "mode=report" \
  -F "message_id=$(date +%s%3N)" | head -5

echo ""
echo "2. 测试深度洞察..."
curl -s -X POST "http://localhost:8000/api/v1/chat" \
  -H "Authorization: Bearer test_user_123" \
  -F "query=快速研究" \
  -F "mode=deepinsight" \
  -F "message_id=$(date +%s%3N)" | jq '.code'

echo ""
echo "3. 测试聊天历史..."
curl -s -X GET "http://localhost:8000/api/v1/chat?staff_code=test_user_123" \
  -H "Authorization: Bearer test_user_123" | jq '.code'

echo ""
echo "✅ 快速测试完成！"
```

运行：
```bash
chmod +x quick_test.sh
./quick_test.sh
```