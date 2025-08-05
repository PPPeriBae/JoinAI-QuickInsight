#!/bin/bash
# JoinAI Vibe Coding v5.0 - 验证脚本
# 验证改造后的系统功能完整性

set -e

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[VERIFY]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[VERIFY]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[VERIFY]${NC} $1"
}

log_error() {
    echo -e "${RED}[VERIFY]${NC} $1"
}

# 验证计数器
TOTAL_CHECKS=0
PASSED_CHECKS=0
FAILED_CHECKS=0

check_result() {
    TOTAL_CHECKS=$((TOTAL_CHECKS + 1))
    if [ $1 -eq 0 ]; then
        PASSED_CHECKS=$((PASSED_CHECKS + 1))
        log_success "$2"
    else
        FAILED_CHECKS=$((FAILED_CHECKS + 1))
        log_error "$2"
    fi
}

log_info "🔍 JoinAI Vibe Coding v5.0 - 系统验证"
log_info "验证时间: $(date)"

# 1. 验证文件结构
log_info "📁 验证文件结构..."

# 检查删除的文件
if [ ! -f "lib/prompts.ts" ]; then
    check_result 0 "✅ 前端提示词文件已删除"
else
    check_result 1 "❌ 前端提示词文件仍存在"
fi

if [ ! -d "components/login-modal" ]; then
    check_result 0 "✅ 认证组件已删除"
else
    check_result 1 "❌ 认证组件仍存在"
fi

if [ -f "pages/api/health.js" ]; then
    check_result 0 "✅ 前端健康检查端点存在"
else
    check_result 1 "❌ 前端健康检查端点缺失"
fi

# 检查新增的文件
if [ -f "docker/Dockerfile.unified" ]; then
    check_result 0 "✅ 统一Docker镜像配置存在"
else
    check_result 1 "❌ 统一Docker镜像配置缺失"
fi

if [ -f "docker/scripts/start.sh" ]; then
    check_result 0 "✅ 主启动脚本存在"
else
    check_result 1 "❌ 主启动脚本缺失"
fi

if [ -f "docker-compose.unified.yml" ]; then
    check_result 0 "✅ 统一部署配置存在"
else
    check_result 1 "❌ 统一部署配置缺失"
fi

if [ -f "ARCHITECTURE-MIGRATION-v5.0.md" ]; then
    check_result 0 "✅ 架构迁移文档存在"
else
    check_result 1 "❌ 架构迁移文档缺失"
fi

# 2. 验证后端提示词
log_info "🐍 验证后端提示词..."

if [ -f "backend/app/prompts.py" ]; then
    if grep -q "INITIAL_SYSTEM_PROMPT" backend/app/prompts.py; then
        check_result 0 "✅ 后端提示词定义完整"
    else
        check_result 1 "❌ 后端提示词定义不完整"
    fi
else
    check_result 1 "❌ 后端提示词文件缺失"
fi

# 3. 验证脚本权限
log_info "🔧 验证脚本权限..."

if [ -x "docker/scripts/start.sh" ]; then
    check_result 0 "✅ 主启动脚本可执行"
else
    check_result 1 "❌ 主启动脚本不可执行"
fi

if [ -x "build-unified.sh" ]; then
    check_result 0 "✅ 构建脚本可执行"
else
    check_result 1 "❌ 构建脚本不可执行"
fi

if [ -x "deploy-v5.sh" ]; then
    check_result 0 "✅ 部署脚本可执行"
else
    check_result 1 "❌ 部署脚本不可执行"
fi

# 4. 验证配置文件语法
log_info "📋 验证配置文件语法..."

# 检查Docker Compose语法
if docker-compose -f docker-compose.unified.yml config >/dev/null 2>&1; then
    check_result 0 "✅ Docker Compose配置语法正确"
else
    check_result 1 "❌ Docker Compose配置语法错误"
fi

# 5. 验证前端代码清理
log_info "🌐 验证前端代码清理..."

# 检查前端是否还有提示词引用
if grep -r "INITIAL_SYSTEM_PROMPT\|FOLLOW_UP_SYSTEM_PROMPT" --include="*.ts" --include="*.tsx" --include="*.js" --include="*.jsx" . --exclude-dir=backend --exclude-dir=node_modules --exclude-dir=.next 2>/dev/null; then
    check_result 1 "❌ 前端代码仍包含提示词引用"
else
    check_result 0 "✅ 前端代码已清理提示词引用"
fi

# 6. 验证CHANGELOG更新
log_info "📝 验证CHANGELOG更新..."

if grep -q "\[5.0.0\]" CHANGELOG.md; then
    check_result 0 "✅ CHANGELOG已更新v5.0记录"
else
    check_result 1 "❌ CHANGELOG缺少v5.0记录"
fi

# 显示验证结果
log_info "📊 验证结果统计："
log_info "   总检查项: ${TOTAL_CHECKS}"
log_success "   通过: ${PASSED_CHECKS}"
if [ ${FAILED_CHECKS} -gt 0 ]; then
    log_error "   失败: ${FAILED_CHECKS}"
else
    log_success "   失败: ${FAILED_CHECKS}"
fi

# 计算通过率
PASS_RATE=$((PASSED_CHECKS * 100 / TOTAL_CHECKS))
log_info "   通过率: ${PASS_RATE}%"

if [ ${FAILED_CHECKS} -eq 0 ]; then
    log_success "🎉 所有验证项目通过！v5.0改造成功完成"
    log_info "📖 下一步操作："
    log_info "   1. 构建统一镜像: ./build-unified.sh"
    log_info "   2. 部署v5.0服务: ./deploy-v5.sh"
    log_info "   3. 访问应用: http://localhost:3010"
    exit 0
else
    log_error "❌ 验证失败，请检查并修复上述问题"
    exit 1
fi
