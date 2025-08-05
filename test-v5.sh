#!/bin/bash
# JoinAI Vibe Coding v5.0 - 功能测试脚本
# 测试改造后的系统功能完整性

set -e

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[TEST]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[TEST]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[TEST]${NC} $1"
}

log_error() {
    echo -e "${RED}[TEST]${NC} $1"
}

# 测试计数器
TOTAL_TESTS=0
PASSED_TESTS=0
FAILED_TESTS=0

test_result() {
    TOTAL_TESTS=$((TOTAL_TESTS + 1))
    if [ $1 -eq 0 ]; then
        PASSED_TESTS=$((PASSED_TESTS + 1))
        log_success "$2"
    else
        FAILED_TESTS=$((FAILED_TESTS + 1))
        log_error "$2"
    fi
}

log_info "🧪 JoinAI Vibe Coding v5.0 - 功能测试"
log_info "测试时间: $(date)"

# 检查服务是否运行
log_info "🔍 检查服务状态..."

# 检查前端服务
if curl -f http://localhost:3010 >/dev/null 2>&1; then
    test_result 0 "✅ 前端服务运行正常"
    
    # 检查前端健康检查
    if curl -f http://localhost:3010/api/health >/dev/null 2>&1; then
        test_result 0 "✅ 前端健康检查通过"
    else
        test_result 1 "❌ 前端健康检查失败"
    fi
else
    test_result 1 "❌ 前端服务无法访问"
fi

# 检查后端服务
if curl -f http://localhost:8000/health >/dev/null 2>&1; then
    test_result 0 "✅ 后端服务运行正常"
    
    # 检查API文档
    if curl -f http://localhost:8000/docs >/dev/null 2>&1; then
        test_result 0 "✅ API文档可访问"
    else
        test_result 1 "❌ API文档无法访问"
    fi
    
    # 测试管理员接口
    if curl -f http://localhost:8000/api/admin/stats >/dev/null 2>&1; then
        test_result 0 "✅ 管理员接口正常"
    else
        test_result 1 "❌ 管理员接口异常"
    fi
else
    test_result 1 "❌ 后端服务无法访问"
fi

# 检查MongoDB连接
log_info "🗄️ 测试数据库连接..."

# 通过后端API测试MongoDB连接
if curl -s http://localhost:8000/api/admin/stats | grep -q "sessions" 2>/dev/null; then
    test_result 0 "✅ MongoDB连接正常"
else
    test_result 1 "❌ MongoDB连接异常"
fi

# 测试会话管理
log_info "🔐 测试会话管理..."

# 创建测试会话
SESSION_RESPONSE=$(curl -s -X POST http://localhost:8000/api/sessions 2>/dev/null)
if echo "$SESSION_RESPONSE" | grep -q "session_id" 2>/dev/null; then
    test_result 0 "✅ 会话创建功能正常"
    
    # 提取会话ID进行后续测试
    SESSION_ID=$(echo "$SESSION_RESPONSE" | grep -o '"session_id":"[^"]*"' | cut -d'"' -f4)
    if [ -n "$SESSION_ID" ]; then
        log_info "会话ID: $SESSION_ID"
    fi
else
    test_result 1 "❌ 会话创建功能异常"
fi

# 测试项目管理
log_info "📁 测试项目管理..."

if [ -n "$SESSION_ID" ]; then
    # 创建测试项目
    PROJECT_DATA='{"name":"Test Project","description":"v5.0 Test","project_type":"ui"}'
    PROJECT_RESPONSE=$(curl -s -X POST http://localhost:8000/api/projects \
        -H "Content-Type: application/json" \
        -H "X-Session-ID: $SESSION_ID" \
        -d "$PROJECT_DATA" 2>/dev/null)
    
    if echo "$PROJECT_RESPONSE" | grep -q "Test Project" 2>/dev/null; then
        test_result 0 "✅ 项目创建功能正常"
        
        # 获取项目列表
        PROJECTS_RESPONSE=$(curl -s -X GET http://localhost:8000/api/projects \
            -H "X-Session-ID: $SESSION_ID" 2>/dev/null)
        
        if echo "$PROJECTS_RESPONSE" | grep -q "Test Project" 2>/dev/null; then
            test_result 0 "✅ 项目列表功能正常"
        else
            test_result 1 "❌ 项目列表功能异常"
        fi
    else
        test_result 1 "❌ 项目创建功能异常"
    fi
else
    test_result 1 "❌ 无法测试项目管理（会话ID缺失）"
fi

# 测试容器状态
log_info "🐳 检查容器状态..."

if command -v docker >/dev/null 2>&1; then
    # 检查前端容器
    if docker ps | grep -q "joinai-v5-frontend" 2>/dev/null; then
        test_result 0 "✅ 前端容器运行正常"
    else
        test_result 1 "❌ 前端容器未运行"
    fi
    
    # 检查后端容器
    if docker ps | grep -q "joinai-v5-backend" 2>/dev/null; then
        test_result 0 "✅ 后端容器运行正常"
    else
        test_result 1 "❌ 后端容器未运行"
    fi
else
    log_warning "Docker命令不可用，跳过容器检查"
fi

# 显示测试结果
log_info "📊 测试结果统计："
log_info "   总测试数: ${TOTAL_TESTS}"
log_success "   通过: ${PASSED_TESTS}"
if [ ${FAILED_TESTS} -gt 0 ]; then
    log_error "   失败: ${FAILED_TESTS}"
else
    log_success "   失败: ${FAILED_TESTS}"
fi

# 计算通过率
if [ ${TOTAL_TESTS} -gt 0 ]; then
    PASS_RATE=$((PASSED_TESTS * 100 / TOTAL_TESTS))
    log_info "   通过率: ${PASS_RATE}%"
else
    log_warning "   无测试执行"
    exit 1
fi

if [ ${FAILED_TESTS} -eq 0 ]; then
    log_success "🎉 所有功能测试通过！v5.0系统运行正常"
    log_info "📖 系统信息："
    log_info "   - 前端地址: http://localhost:3010"
    log_info "   - 后端API: http://localhost:8000"
    log_info "   - API文档: http://localhost:8000/docs"
    exit 0
else
    log_error "❌ 部分功能测试失败，请检查系统状态"
    log_info "🔧 故障排查："
    log_info "   - 检查服务是否启动: docker-compose -f docker-compose.unified.yml ps"
    log_info "   - 查看服务日志: docker-compose -f docker-compose.unified.yml logs"
    log_info "   - 重启服务: docker-compose -f docker-compose.unified.yml restart"
    exit 1
fi
