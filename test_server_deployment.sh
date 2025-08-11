#!/bin/bash

# JoinAI Vibe Coding - 服务器部署验证脚本
# 专为无图形界面服务器设计

# 配置
BACKEND_URL="http://localhost:8079/agentV2/general-agent/vibe-coding/backend"
FRONTEND_URL="http://localhost:3010/agentV2/general-agent/vibe-coding"
SESSION_ID="server_test_$(date +%s)"

# 颜色输出
GREEN='\033[0;32m'
RED='\033[0;31m'
YELLOW='\033[1;33m'
NC='\033[0m'

echo "========================================"
echo "JoinAI Vibe Coding 服务器部署验证"
echo "========================================"
echo "测试时间: $(date)"
echo "后端URL: $BACKEND_URL"
echo "前端URL: $FRONTEND_URL"
echo "========================================"

# 测试函数
test_url() {
    local name="$1"
    local url="$2"
    local expected_status="${3:-200}"
    
    echo -n "测试 $name ... "
    
    # 使用curl测试，设置超时时间
    response=$(curl  -L -s -w "%{http_code}" -m 10 "$url" 2>/dev/null)
    status_code="${response: -3}"
    
    if [ "$status_code" = "$expected_status" ]; then
        echo -e "${GREEN}✓ 通过${NC} (状态码: $status_code)"
        return 0
    else
        echo -e "${RED}✗ 失败${NC} (状态码: $status_code)"
        return 1
    fi
}

# 测试API端点
test_api() {
    local name="$1"
    local url="$2"
    local method="$3"
    local data="$4"
    local expected_status="${5:-200}"
    
    echo -n "测试 $name ... "
    
    if [ "$method" = "POST" ]; then
        response=$(curl -L -s -w "%{http_code}" -m 10 -X POST \
            -H "Content-Type: application/json" \
            -H "X-Session-ID: $SESSION_ID" \
            -d "$data" "$url" 2>/dev/null)
    else
        response=$(curl -s -w "%{http_code}" -m 10 \
            -H "X-Session-ID: $SESSION_ID" "$url" 2>/dev/null)
    fi
    
    status_code="${response: -3}"
    
    if [ "$status_code" = "$expected_status" ]; then
        echo -e "${GREEN}✓ 通过${NC} (状态码: $status_code)"
        return 0
    else
        echo -e "${RED}✗ 失败${NC} (状态码: $status_code)"
        return 1
    fi
}

# 开始测试
echo ""
echo "1. 基础服务连通性测试"
echo "----------------------------------------"

# 后端测试
test_url "后端健康检查" "$BACKEND_URL/health"
test_url "后端根路径" "$BACKEND_URL"

# 前端测试
test_url "前端健康检查" "$FRONTEND_URL/api/health"
test_url "前端主页" "$FRONTEND_URL"

echo ""
echo "2. 静态资源测试"
echo "----------------------------------------"
test_url "Logo图片" "$FRONTEND_URL/logo.png"

echo ""
echo "3. 后端API功能测试"
echo "----------------------------------------"

# 项目管理API
test_api "获取项目列表" "$BACKEND_URL/api/projects/" "GET"

# 创建项目
PROJECT_DATA='{"name":"服务器测试项目","description":"自动化测试","project_type":"ui"}'
test_api "创建项目" "$BACKEND_URL/api/projects/" "POST" "$PROJECT_DATA"

echo ""
echo "4. AI API连通性测试"
echo "----------------------------------------"

# AI生成API测试（流式响应）
AI_DATA='{"prompt":"创建一个简单按钮","html":"","mode":"ui","model":"DeepSeek-V3"}'
echo -n "测试 AI生成API ... "

# 创建临时文件存储响应
temp_file=$(mktemp)

# 使用curl的max-time参数限制测试时间，获取前几行响应
curl -s -X POST --max-time 10 \
    -H "Content-Type: application/json" \
    -H "X-Session-ID: $SESSION_ID" \
    -d "$AI_DATA" "$BACKEND_URL/api/ai/ask-ai" > "$temp_file" 2>&1

exit_code=$?

# 检查响应内容
if [ -s "$temp_file" ]; then
    # 检查是否包含流式数据
    if grep -q "data:" "$temp_file" && grep -q "content" "$temp_file"; then
        echo -e "${GREEN}✓ 通过${NC} (流式响应正常)"
        echo "    响应示例: $(head -n 3 "$temp_file" | tr '\n' ' ' | head -c 80)..."
    elif grep -q "HTTP/1.1 200" "$temp_file"; then
        echo -e "${GREEN}✓ 通过${NC} (API连接成功)"
    else
        echo -e "${RED}✗ 失败${NC} (响应异常)"
        echo "    错误信息: $(head -n 2 "$temp_file" | tr '\n' ' ')"
    fi
else
    if [ $exit_code -eq 28 ]; then  # curl超时错误码是28
        echo -e "${YELLOW}⚠ 超时${NC} (但API可能正常，生成时间较长)"
    else
        echo -e "${RED}✗ 失败${NC} (无法连接API)"
    fi
fi

# 清理临时文件
rm -f "$temp_file"

# 额外的AI API详细测试
echo -n "测试 AI编辑API ... "
AI_EDIT_DATA='{"prompt":"添加红色背景","html":"<div>Hello</div>","mode":"ui","model":"DeepSeek-V3"}'

edit_response=$(curl -s -X PUT --max-time 8 \
    -H "Content-Type: application/json" \
    -H "X-Session-ID: $SESSION_ID" \
    -d "$AI_EDIT_DATA" "$BACKEND_URL/api/ai/ask-ai" 2>/dev/null)

if echo "$edit_response" | grep -q '"ok".*true'; then
    echo -e "${GREEN}✓ 通过${NC} (编辑功能正常)"
    # 提取并显示部分HTML内容
    html_content=$(echo "$edit_response" | grep -o '"html":"[^"]*"' | head -c 60)
    if [ -n "$html_content" ]; then
        echo "    生成内容: $html_content..."
    fi
elif echo "$edit_response" | grep -q '"ok".*false'; then
    echo -e "${YELLOW}⚠ 部分成功${NC} (API响应但处理失败)"
    echo "    响应: $(echo "$edit_response" | head -c 100)..."
else
    echo -e "${RED}✗ 失败${NC} (编辑API异常)"
fi

echo ""
echo "5. 端口检查"
echo "----------------------------------------"

# 检查端口是否开放
echo -n "检查后端端口8079 ... "
if command -v nc >/dev/null 2>&1; then
    if nc -z localhost 8079 2>/dev/null; then
        echo -e "${GREEN}✓ 开放${NC}"
    else
        echo -e "${RED}✗ 未开放${NC}"
    fi
else
    echo -e "${YELLOW}⚠ nc命令不可用，跳过端口检查${NC}"
fi

echo -n "检查前端端口3010 ... "
if command -v nc >/dev/null 2>&1; then
    if nc -z localhost 3010 2>/dev/null; then
        echo -e "${GREEN}✓ 开放${NC}"
    else
        echo -e "${RED}✗ 未开放${NC}"
    fi
else
    echo -e "${YELLOW}⚠ nc命令不可用，跳过端口检查${NC}"
fi

echo ""
echo "6. 系统资源检查"
echo "----------------------------------------"

# 检查Docker容器状态
echo -n "检查Docker容器状态 ... "
if command -v docker >/dev/null 2>&1; then
    running_containers=$(docker ps --filter "name=joinai-v5" --format "{{.Names}}" | wc -l)
    if [ "$running_containers" -ge 2 ]; then
        echo -e "${GREEN}✓ 容器运行正常${NC} ($running_containers 个容器)"
    else
        echo -e "${RED}✗ 容器状态异常${NC} ($running_containers 个容器)"
    fi
else
    echo -e "${YELLOW}⚠ Docker命令不可用${NC}"
fi

# 检查内存使用
echo -n "检查系统内存 ... "
if command -v free >/dev/null 2>&1; then
    mem_usage=$(free | grep Mem | awk '{printf "%.1f", $3/$2 * 100.0}')
    echo -e "${GREEN}✓ 内存使用率: ${mem_usage}%${NC}"
elif command -v vm_stat >/dev/null 2>&1; then
    echo -e "${GREEN}✓ macOS系统${NC}"
else
    echo -e "${YELLOW}⚠ 无法检查内存状态${NC}"
fi

echo ""
echo "========================================"
echo "部署验证完成"
echo "========================================"
echo ""
echo "如果所有测试都通过，说明部署成功！"
echo ""
echo "访问地址："
echo "- 前端应用: $FRONTEND_URL"
echo "- 后端API文档: $BACKEND_URL/docs"
echo ""
echo "故障排除命令："
echo "- 查看容器状态: docker ps"
echo "- 查看前端日志: docker logs joinai-v5-frontend-offline"
echo "- 查看后端日志: docker logs joinai-v5-backend-offline"
echo "- 重启服务: ./deploy-offline.sh restart"
echo ""
