#!/bin/bash

# 简单的功能测试脚本

echo "🧪 JoinAI Vibe Coding 功能测试"
echo ""

BASE_URL="http://localhost:8000"
SESSION_ID="test-$(date +%s)"

echo "测试会话ID: $SESSION_ID"
echo ""

# 1. 健康检查
echo "=== 1. 健康检查 ==="
curl -s $BASE_URL/health | python3 -m json.tool
echo ""

# 2. 创建项目
echo "=== 2. 创建项目 ==="
PROJECT_RESPONSE=$(curl -s -X POST $BASE_URL/api/projects/ \
  -H "Content-Type: application/json" \
  -H "X-Session-ID: $SESSION_ID" \
  -d '{
    "name": "简单测试项目",
    "description": "这是一个简单的测试项目",
    "project_type": "website"
  }')

echo "$PROJECT_RESPONSE" | python3 -m json.tool
PROJECT_ID=$(echo "$PROJECT_RESPONSE" | python3 -c "import sys, json; print(json.load(sys.stdin)['id'])" 2>/dev/null)
echo "项目ID: $PROJECT_ID"
echo ""

# 3. 获取项目列表
echo "=== 3. 获取项目列表 ==="
curl -s -X GET $BASE_URL/api/projects/ \
  -H "X-Session-ID: $SESSION_ID" | python3 -m json.tool
echo ""

# 4. AI代码生成
echo "=== 4. AI代码生成 ==="
if [ -n "$PROJECT_ID" ]; then
    echo "发送AI生成请求..."
    curl -s -X POST $BASE_URL/api/ai/generate \
      -H "Content-Type: application/json" \
      -H "X-Session-ID: $SESSION_ID" \
      -d '{
        "prompt": "创建一个简单的HTML页面，包含标题、段落和按钮",
        "project_id": "'$PROJECT_ID'"
      }' | head -10
    echo ""
    echo "✅ AI生成请求已发送"
else
    echo "❌ 项目ID为空，跳过AI生成测试"
fi
echo ""

# 5. 验证项目更新
echo "=== 5. 验证项目更新 ==="
if [ -n "$PROJECT_ID" ]; then
    sleep 3  # 等待AI生成完成
    curl -s -X GET $BASE_URL/api/projects/$PROJECT_ID \
      -H "X-Session-ID: $SESSION_ID" | python3 -m json.tool
else
    echo "❌ 项目ID为空，跳过验证"
fi
echo ""

echo "🎉 测试完成！"
echo ""
echo "服务访问地址："
echo "  - 前端应用: http://localhost:3010"
echo "  - 后端API: http://localhost:8000"
echo "  - API文档: http://localhost:8000/docs"
