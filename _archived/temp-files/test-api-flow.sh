#!/bin/bash

echo "🚀 开始测试AI代码生成API流程..."
echo "=================================="

# 测试后端健康检查
echo ""
echo "1️⃣ 测试后端健康检查..."
HEALTH_RESPONSE=$(curl -s -w "%{http_code}" -o /tmp/health_response.json http://localhost:8000/health)
HEALTH_CODE="${HEALTH_RESPONSE: -3}"

if [ "$HEALTH_CODE" = "200" ]; then
    echo "✅ 后端健康检查通过 (HTTP $HEALTH_CODE)"
    echo "   响应内容: $(cat /tmp/health_response.json)"
else
    echo "❌ 后端健康检查失败 (HTTP $HEALTH_CODE)"
    exit 1
fi

# 测试前端访问
echo ""
echo "2️⃣ 测试前端访问..."
FRONTEND_RESPONSE=$(curl -s -w "%{http_code}" -o /dev/null http://localhost:3010)
FRONTEND_CODE="${FRONTEND_RESPONSE: -3}"

if [ "$FRONTEND_CODE" = "200" ] || [ "$FRONTEND_CODE" = "307" ]; then
    echo "✅ 前端访问正常 (HTTP $FRONTEND_CODE)"
else
    echo "❌ 前端访问失败 (HTTP $FRONTEND_CODE)"
fi

# 测试AI生成API - 正确的端点
echo ""
echo "3️⃣ 测试AI生成API (正确端点: /api/ai/generate)..."

# 创建测试请求数据
TEST_DATA='{
  "prompt": "创建一个红色按钮",
  "project_type": "website"
}'

echo "   请求数据: $TEST_DATA"
echo "   发送请求到: http://localhost:8000/api/ai/generate"

# 发送请求并保存响应
curl -s -X POST \
  -H "Content-Type: application/json" \
  -H "X-Session-ID: test-session-$(date +%s)" \
  -d "$TEST_DATA" \
  -w "\n响应状态码: %{http_code}\n响应时间: %{time_total}s\n" \
  http://localhost:8000/api/ai/generate > /tmp/ai_response.txt

AI_RESPONSE_CODE=$(tail -n 2 /tmp/ai_response.txt | head -n 1 | grep -o '[0-9]*')

echo ""
echo "   AI API响应分析:"
echo "   状态码: $AI_RESPONSE_CODE"

if [ "$AI_RESPONSE_CODE" = "200" ]; then
    echo "   ✅ AI API调用成功"
    
    # 分析响应内容
    RESPONSE_CONTENT=$(head -n -2 /tmp/ai_response.txt)
    RESPONSE_LENGTH=${#RESPONSE_CONTENT}
    
    echo "   响应内容长度: $RESPONSE_LENGTH 字符"
    
    if [ $RESPONSE_LENGTH -gt 0 ]; then
        echo "   ✅ 收到响应内容"
        echo "   响应内容预览:"
        echo "   $(echo "$RESPONSE_CONTENT" | head -c 200)..."
        
        # 检查是否包含HTML内容
        if echo "$RESPONSE_CONTENT" | grep -q "<.*>"; then
            echo "   ✅ 响应包含HTML内容"
        else
            echo "   ⚠️  响应不包含HTML内容"
        fi
        
        # 检查是否是流式响应格式
        if echo "$RESPONSE_CONTENT" | grep -q "data:"; then
            echo "   ✅ 检测到流式响应格式 (Server-Sent Events)"
        else
            echo "   ⚠️  不是标准的流式响应格式"
        fi
        
    else
        echo "   ❌ 响应内容为空"
    fi
    
else
    echo "   ❌ AI API调用失败 (HTTP $AI_RESPONSE_CODE)"
    echo "   错误响应:"
    cat /tmp/ai_response.txt
fi

# 测试错误的API端点（如果前端还在使用）
echo ""
echo "4️⃣ 测试错误的API端点 (/api/ask-ai)..."

WRONG_API_RESPONSE=$(curl -s -w "%{http_code}" -o /tmp/wrong_api_response.txt \
  -X POST \
  -H "Content-Type: application/json" \
  -d '{"prompt": "test", "mode": "ui"}' \
  http://localhost:3010/api/ask-ai)

WRONG_API_CODE="${WRONG_API_RESPONSE: -3}"

echo "   状态码: $WRONG_API_CODE"

if [ "$WRONG_API_CODE" = "200" ]; then
    echo "   ⚠️  错误的API端点仍然可用，前端可能在使用错误的接口"
    echo "   响应内容: $(cat /tmp/wrong_api_response.txt | head -c 200)..."
elif [ "$WRONG_API_CODE" = "404" ]; then
    echo "   ✅ 错误的API端点已不可用，这是正确的"
else
    echo "   ❓ 错误的API端点返回状态码: $WRONG_API_CODE"
fi

# 测试MongoDB连接（通过后端API）
echo ""
echo "5️⃣ 测试数据库连接（通过项目API）..."

PROJECT_TEST_DATA='{
  "name": "测试项目",
  "description": "API测试项目",
  "project_type": "website"
}'

PROJECT_RESPONSE=$(curl -s -w "%{http_code}" -o /tmp/project_response.json \
  -X POST \
  -H "Content-Type: application/json" \
  -H "X-Session-ID: test-session-$(date +%s)" \
  -d "$PROJECT_TEST_DATA" \
  http://localhost:8000/api/projects)

PROJECT_CODE="${PROJECT_RESPONSE: -3}"

echo "   创建项目状态码: $PROJECT_CODE"

if [ "$PROJECT_CODE" = "200" ] || [ "$PROJECT_CODE" = "201" ]; then
    echo "   ✅ 数据库连接正常，项目创建成功"
    echo "   项目响应: $(cat /tmp/project_response.json)"
else
    echo "   ❌ 数据库连接可能有问题 (HTTP $PROJECT_CODE)"
    echo "   错误响应: $(cat /tmp/project_response.json)"
fi

# 生成测试报告
echo ""
echo "📊 测试报告总结"
echo "=================================="

TOTAL_TESTS=5
PASSED_TESTS=0

# 统计通过的测试
[ "$HEALTH_CODE" = "200" ] && ((PASSED_TESTS++))
[ "$FRONTEND_CODE" = "200" ] || [ "$FRONTEND_CODE" = "307" ] && ((PASSED_TESTS++))
[ "$AI_RESPONSE_CODE" = "200" ] && ((PASSED_TESTS++))
[ "$WRONG_API_CODE" = "404" ] && ((PASSED_TESTS++))
[ "$PROJECT_CODE" = "200" ] || [ "$PROJECT_CODE" = "201" ] && ((PASSED_TESTS++))

echo "通过测试: $PASSED_TESTS/$TOTAL_TESTS"

if [ $PASSED_TESTS -eq $TOTAL_TESTS ]; then
    echo "🎉 所有测试通过！API流程正常工作"
    exit 0
elif [ $PASSED_TESTS -ge 3 ]; then
    echo "⚠️  大部分测试通过，但有一些问题需要修复"
    exit 1
else
    echo "❌ 多个测试失败，需要检查服务配置"
    exit 2
fi

# 清理临时文件
rm -f /tmp/health_response.json /tmp/ai_response.txt /tmp/wrong_api_response.txt /tmp/project_response.json
