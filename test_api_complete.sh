#!/bin/bash

# JoinAI Vibe Coding 完整API测试脚本
# 适用于无浏览器的命令行环境

set -e  # 遇到错误立即退出

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

# 配置
BASE_URL="http://localhost:8079"
FRONTEND_URL="http://localhost:3010"
SESSION_ID="test-session-$(date +%s)"

# 日志函数
log_info() {
    echo -e "${BLUE}[INFO]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[SUCCESS]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[WARNING]${NC} $1"
}

log_error() {
    echo -e "${RED}[ERROR]${NC} $1"
}

# 检查依赖
check_dependencies() {
    log_info "检查依赖工具..."
    
    if ! command -v curl &> /dev/null; then
        log_error "curl 未安装，请先安装 curl"
        exit 1
    fi
    
    if ! command -v jq &> /dev/null; then
        log_warning "jq 未安装，JSON响应将以原始格式显示"
        JQ_AVAILABLE=false
    else
        JQ_AVAILABLE=true
    fi
    
    log_success "依赖检查完成"
}

# JSON格式化函数
format_json() {
    if [ "$JQ_AVAILABLE" = true ]; then
        echo "$1" | jq '.'
    else
        echo "$1"
    fi
}

# 提取JSON字段
extract_json_field() {
    local json="$1"
    local field="$2"
    
    if [ "$JQ_AVAILABLE" = true ]; then
        echo "$json" | jq -r ".$field"
    else
        # 简单的字段提取（不完美但可用）
        echo "$json" | grep -o "\"$field\":\"[^\"]*\"" | cut -d'"' -f4
    fi
}

# 测试函数
test_basic_connectivity() {
    log_info "=== 1. 基础连通性测试 ==="
    
    # 测试后端根路径
    log_info "测试后端根路径..."
    response=$(curl -s -w "HTTP_CODE:%{http_code}" "$BASE_URL/" || echo "CURL_ERROR")
    
    if [[ "$response" == *"CURL_ERROR"* ]]; then
        log_error "无法连接到后端服务 $BASE_URL"
        return 1
    fi
    
    http_code=$(echo "$response" | grep -o "HTTP_CODE:[0-9]*" | cut -d: -f2)
    body=$(echo "$response" | sed 's/HTTP_CODE:[0-9]*$//')
    
    if [ "$http_code" = "200" ]; then
        log_success "后端服务连接正常"
        log_info "响应内容: $(format_json "$body")"
    else
        log_error "后端服务响应异常，HTTP状态码: $http_code"
        return 1
    fi
    
    # 测试前端服务
    log_info "测试前端服务..."
    frontend_response=$(curl -L -s -w "HTTP_CODE:%{http_code}" "$FRONTEND_URL/" || echo "CURL_ERROR")
    
    if [[ "$frontend_response" == *"CURL_ERROR"* ]]; then
        log_error "无法连接到前端服务 $FRONTEND_URL"
        return 1
    fi
    
    frontend_http_code=$(echo "$frontend_response" | grep -o "HTTP_CODE:[0-9]*" | cut -d: -f2)
    
    if [ "$frontend_http_code" = "200" ]; then
        log_success "前端服务连接正常"
    else
        log_error "前端服务响应异常，HTTP状态码: $frontend_http_code"
        return 1
    fi
}

test_health_check() {
    log_info "=== 2. 健康检查测试 ==="
    
    response=$(curl -s -w "HTTP_CODE:%{http_code}" "$BASE_URL/health" || echo "CURL_ERROR")
    
    if [[ "$response" == *"CURL_ERROR"* ]]; then
        log_error "健康检查请求失败"
        return 1
    fi
    
    http_code=$(echo "$response" | grep -o "HTTP_CODE:[0-9]*" | cut -d: -f2)
    body=$(echo "$response" | sed 's/HTTP_CODE:[0-9]*$//')
    
    if [ "$http_code" = "200" ]; then
        status=$(extract_json_field "$body" "status")
        if [ "$status" = "healthy" ]; then
            log_success "健康检查通过"
            log_info "响应: $(format_json "$body")"
        else
            log_warning "健康检查状态异常: $status"
        fi
    else
        log_error "健康检查失败，HTTP状态码: $http_code"
        return 1
    fi
}

test_project_management() {
    log_info "=== 3. 项目管理测试 ==="
    log_info "使用会话ID: $SESSION_ID"
    
    # 创建项目
    log_info "创建测试项目..."
    create_response=$(curl -L -s -w "HTTP_CODE:%{http_code}" -X POST "$BASE_URL/api/projects" \
        -H "Content-Type: application/json" \
        -H "X-Session-ID: $SESSION_ID" \
        -d '{
            "name": "API测试项目",
            "description": "通过API测试脚本创建的项目",
            "project_type": "ui"
        }' || echo "CURL_ERROR")
    
    if [[ "$create_response" == *"CURL_ERROR"* ]]; then
        log_error "创建项目请求失败"
        return 1
    fi
    
    create_http_code=$(echo "$create_response" | grep -o "HTTP_CODE:[0-9]*" | cut -d: -f2)
    create_body=$(echo "$create_response" | sed 's/HTTP_CODE:[0-9]*$//')
    
    if [ "$create_http_code" = "200" ]; then
        PROJECT_ID=$(extract_json_field "$create_body" "id")
        log_success "项目创建成功，ID: $PROJECT_ID"
        log_info "项目详情: $(format_json "$create_body")"
    else
        log_error "创建项目失败，HTTP状态码: $create_http_code"
        log_error "响应: $create_body"
        return 1
    fi
    
    # 获取项目列表
    log_info "获取项目列表..."
    list_response=$(curl -L -s -w "HTTP_CODE:%{http_code}" -X GET "$BASE_URL/api/projects" \
        -H "X-Session-ID: $SESSION_ID" || echo "CURL_ERROR")
    
    if [[ "$list_response" == *"CURL_ERROR"* ]]; then
        log_error "获取项目列表请求失败"
        return 1
    fi
    
    list_http_code=$(echo "$list_response" | grep -o "HTTP_CODE:[0-9]*" | cut -d: -f2)
    list_body=$(echo "$list_response" | sed 's/HTTP_CODE:[0-9]*$//')
    
    if [ "$list_http_code" = "200" ]; then
        log_success "获取项目列表成功"
        log_info "项目列表: $(format_json "$list_body")"
    else
        log_error "获取项目列表失败，HTTP状态码: $list_http_code"
        return 1
    fi
    
    # 获取特定项目
    if [ -n "$PROJECT_ID" ] && [ "$PROJECT_ID" != "null" ]; then
        log_info "获取特定项目..."
        get_response=$(curl -L -s -w "HTTP_CODE:%{http_code}" -X GET "$BASE_URL/api/projects/$PROJECT_ID" \
            -H "X-Session-ID: $SESSION_ID" || echo "CURL_ERROR")
        
        if [[ "$get_response" == *"CURL_ERROR"* ]]; then
            log_error "获取特定项目请求失败"
            return 1
        fi
        
        get_http_code=$(echo "$get_response" | grep -o "HTTP_CODE:[0-9]*" | cut -d: -f2)
        get_body=$(echo "$get_response" | sed 's/HTTP_CODE:[0-9]*$//')
        
        if [ "$get_http_code" = "200" ]; then
            log_success "获取特定项目成功"
            log_info "项目详情: $(format_json "$get_body")"
        else
            log_error "获取特定项目失败，HTTP状态码: $get_http_code"
        fi
    fi
}

test_ai_generation() {
    log_info "=== 4. AI代码生成测试 ==="
    
    log_info "测试AI代码生成（流式响应）..."
    
    # 使用timeout防止长时间等待
    ai_response=$(timeout 30 curl -s -X POST "$BASE_URL/api/ai/ask-ai" \
        -H "Content-Type: application/json" \
        -d '{
            "prompt": "创建一个简单的红色按钮",
            "mode": "ui",
            "model": "DeepSeek-V3"
        }' || echo "TIMEOUT_OR_ERROR")
    
    if [[ "$ai_response" == *"TIMEOUT_OR_ERROR"* ]]; then
        log_error "AI生成请求超时或失败"
        return 1
    fi
    
    # 检查是否包含流式数据
    if [[ "$ai_response" == *"data:"* ]]; then
        log_success "AI生成接口响应正常（流式数据）"
        log_info "响应前10行:"
        echo "$ai_response" | head -10
    else
        log_warning "AI生成响应格式异常"
        log_info "响应内容: $ai_response"
    fi
}

test_ai_editing() {
    log_info "=== 5. AI代码编辑测试 ==="
    
    log_info "测试AI代码编辑..."
    
    edit_response=$(curl -s -w "HTTP_CODE:%{http_code}" -X PUT "$BASE_URL/api/ai/ask-ai" \
        -H "Content-Type: application/json" \
        -d '{
            "prompt": "添加一个蓝色背景",
            "html": "<div>测试内容</div>",
            "mode": "ui",
            "model": "DeepSeek-V3"
        }' || echo "CURL_ERROR")
    
    if [[ "$edit_response" == *"CURL_ERROR"* ]]; then
        log_error "AI编辑请求失败"
        return 1
    fi
    
    edit_http_code=$(echo "$edit_response" | grep -o "HTTP_CODE:[0-9]*" | cut -d: -f2)
    edit_body=$(echo "$edit_response" | sed 's/HTTP_CODE:[0-9]*$//')
    
    if [ "$edit_http_code" = "200" ]; then
        ok_status=$(extract_json_field "$edit_body" "ok")
        if [ "$ok_status" = "true" ]; then
            log_success "AI编辑成功"
            log_info "编辑结果: $(format_json "$edit_body")"
        else
            log_warning "AI编辑返回失败状态"
            log_info "响应: $(format_json "$edit_body")"
        fi
    else
        log_error "AI编辑失败，HTTP状态码: $edit_http_code"
        log_error "响应: $edit_body"
        return 1
    fi
}

cleanup_test_data() {
    log_info "=== 6. 清理测试数据 ==="
    
    if [ -n "$PROJECT_ID" ] && [ "$PROJECT_ID" != "null" ]; then
        log_info "删除测试项目..."
        delete_response=$(curl -L -s -w "HTTP_CODE:%{http_code}" -X DELETE "$BASE_URL/api/projects/$PROJECT_ID" \
            -H "X-Session-ID: $SESSION_ID" || echo "CURL_ERROR")
        
        if [[ "$delete_response" == *"CURL_ERROR"* ]]; then
            log_error "删除项目请求失败"
            return 1
        fi
        
        delete_http_code=$(echo "$delete_response" | grep -o "HTTP_CODE:[0-9]*" | cut -d: -f2)
        delete_body=$(echo "$delete_response" | sed 's/HTTP_CODE:[0-9]*$//')
        
        if [ "$delete_http_code" = "200" ]; then
            log_success "测试项目删除成功"
        else
            log_warning "删除测试项目失败，HTTP状态码: $delete_http_code"
        fi
    else
        log_info "没有需要清理的测试项目"
    fi
}

# 主测试流程
main() {
    echo "========================================"
    echo "  JoinAI Vibe Coding API 完整测试"
    echo "========================================"
    echo "测试时间: $(date)"
    echo "会话ID: $SESSION_ID"
    echo "========================================"
    
    # 检查依赖
    check_dependencies
    
    # 执行测试
    local failed_tests=0
    
    test_basic_connectivity || ((failed_tests++))
    echo
    
    test_health_check || ((failed_tests++))
    echo
    
    test_project_management || ((failed_tests++))
    echo
    
    test_ai_generation || ((failed_tests++))
    echo
    
    test_ai_editing || ((failed_tests++))
    echo
    
    cleanup_test_data
    echo
    
    # 测试总结
    echo "========================================"
    echo "           测试结果总结"
    echo "========================================"
    
    if [ $failed_tests -eq 0 ]; then
        log_success "所有测试通过！系统运行正常。"
        exit 0
    else
        log_error "有 $failed_tests 个测试失败，请检查系统状态。"
        exit 1
    fi
}

# 运行主函数
main "$@"
