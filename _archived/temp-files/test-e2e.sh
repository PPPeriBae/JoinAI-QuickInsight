#!/bin/bash

# JoinAI Vibe Coding 端到端功能测试脚本

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${GREEN}🧪 JoinAI Vibe Coding 端到端功能测试${NC}"
echo ""

# 测试变量
BASE_URL="http://localhost:8000"
SESSION_ID="test-e2e-$(date +%s)"
PROJECT_ID=""

# 测试函数
test_api() {
    local method=$1
    local endpoint=$2
    local data=$3
    local expected_status=${4:-200}
    
    echo -e "${BLUE}测试: $method $endpoint${NC}"
    
    if [ -n "$data" ]; then
        response=$(curl -s -w "\n%{http_code}" -X $method "$BASE_URL$endpoint" \
            -H "Content-Type: application/json" \
            -H "X-Session-ID: $SESSION_ID" \
            -d "$data")
    else
        response=$(curl -s -w "\n%{http_code}" -X $method "$BASE_URL$endpoint" \
            -H "X-Session-ID: $SESSION_ID")
    fi
    
    http_code=$(echo "$response" | tail -1)
    body=$(echo "$response" | head -n -1)
    
    if [ "$http_code" -eq "$expected_status" ]; then
        echo -e "${GREEN}✅ 通过 (HTTP $http_code)${NC}"
        echo "$body"
        return 0
    else
        echo -e "${RED}❌ 失败 (HTTP $http_code, 期望 $expected_status)${NC}"
        echo "$body"
        return 1
    fi
}

# 1. 健康检查
echo -e "${YELLOW}=== 1. 健康检查 ===${NC}"
test_api "GET" "/health"
echo ""

# 2. 创建项目
echo -e "${YELLOW}=== 2. 创建项目 ===${NC}"
project_data='{
    "name": "E2E测试项目",
    "description": "端到端测试项目",
    "project_type": "website"
}'
response=$(test_api "POST" "/api/projects/" "$project_data")
PROJECT_ID=$(echo "$response" | python3 -c "import sys, json; print(json.load(sys.stdin)['id'])" 2>/dev/null || echo "")
echo "项目ID: $PROJECT_ID"
echo ""

# 3. 获取项目列表
echo -e "${YELLOW}=== 3. 获取项目列表 ===${NC}"
test_api "GET" "/api/projects/"
echo ""

# 4. 获取单个项目
echo -e "${YELLOW}=== 4. 获取单个项目 ===${NC}"
if [ -n "$PROJECT_ID" ]; then
    test_api "GET" "/api/projects/$PROJECT_ID"
else
    echo -e "${RED}❌ 跳过：项目ID为空${NC}"
fi
echo ""

# 5. AI代码生成
echo -e "${YELLOW}=== 5. AI代码生成 ===${NC}"
if [ -n "$PROJECT_ID" ]; then
    ai_data='{
        "prompt": "创建一个响应式的HTML页面，包含导航栏、主要内容区域和页脚",
        "project_id": "'$PROJECT_ID'"
    }'
    echo "发送AI生成请求..."
    curl -s -X POST "$BASE_URL/api/ai/generate" \
        -H "Content-Type: application/json" \
        -H "X-Session-ID: $SESSION_ID" \
        -d "$ai_data" | head -20
    echo -e "\n${GREEN}✅ AI生成请求已发送${NC}"
else
    echo -e "${RED}❌ 跳过：项目ID为空${NC}"
fi
echo ""

# 6. 验证项目更新
echo -e "${YELLOW}=== 6. 验证项目更新 ===${NC}"
if [ -n "$PROJECT_ID" ]; then
    sleep 2  # 等待AI生成完成
    test_api "GET" "/api/projects/$PROJECT_ID"
else
    echo -e "${RED}❌ 跳过：项目ID为空${NC}"
fi
echo ""

# 7. 更新项目
echo -e "${YELLOW}=== 7. 更新项目 ===${NC}"
if [ -n "$PROJECT_ID" ]; then
    update_data='{
        "name": "E2E测试项目 - 已更新",
        "description": "端到端测试项目 - 已通过AI生成更新"
    }'
    test_api "PUT" "/api/projects/$PROJECT_ID" "$update_data"
else
    echo -e "${RED}❌ 跳过：项目ID为空${NC}"
fi
echo ""

# 8. 管理员统计
echo -e "${YELLOW}=== 8. 管理员统计 ===${NC}"
test_api "GET" "/api/admin/stats"
echo ""

# 测试总结
echo -e "${GREEN}🎉 端到端测试完成！${NC}"
echo ""
echo -e "${BLUE}测试会话ID: $SESSION_ID${NC}"
echo -e "${BLUE}测试项目ID: $PROJECT_ID${NC}"
echo ""
echo -e "${YELLOW}请检查以下服务是否正常：${NC}"
echo -e "  - 前端应用: http://localhost:3010"
echo -e "  - 后端API: http://localhost:8000"
echo -e "  - API文档: http://localhost:8000/docs"
echo -e "  - MongoDB: mongodb://admin:password123@localhost:27017"
