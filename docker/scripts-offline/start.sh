#!/bin/bash
# JoinAI Vibe Coding v5.0 - 主启动脚本（离线版本）
# 根据环境变量决定启动前端还是后端服务

set -e

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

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

# 显示启动信息
log_info "JoinAI Vibe Coding v5.0 - 离线部署统一容器启动"
log_info "当前时间: $(date)"
log_info "服务模式: ${SERVICE_MODE:-未设置}"
log_info "部署模式: 离线生产环境"

# 检查必要的环境变量
if [ -z "${SERVICE_MODE}" ]; then
    log_error "未指定SERVICE_MODE环境变量"
    log_info "请设置 SERVICE_MODE=frontend、SERVICE_MODE=ppt-frontend、SERVICE_MODE=report-frontend 或 SERVICE_MODE=backend"
    log_info "示例："
    log_info "  docker run -e SERVICE_MODE=frontend joinai-offline:latest"
    log_info "  docker run -e SERVICE_MODE=ppt-frontend joinai-offline:latest"
    log_info "  docker run -e SERVICE_MODE=report-frontend joinai-offline:latest"
    log_info "  docker run -e SERVICE_MODE=backend joinai-offline:latest"
    exit 1
fi

# 显示系统信息
log_info "🖥️  系统信息："
log_info "   - 操作系统: $(uname -s)"
log_info "   - 内核版本: $(uname -r)"
log_info "   - Node.js版本: $(node --version)"
log_info "   - Python版本: $(python3.11 --version)"
log_info "   - MongoDB版本: $(mongod --version | head -1)"

# 根据服务模式启动相应服务
case "${SERVICE_MODE}" in
    "frontend")
        log_info "🚀 启动主前端服务模式（离线）..."
        exec /usr/local/bin/joinai/start-frontend.sh
        ;;
    "ppt-frontend")
        log_info "🎨 启动PPT前端服务模式（离线）..."
        exec /usr/local/bin/joinai/start-ppt-frontend.sh
        ;;
    "report-frontend")
        log_info "📊 启动Report前端服务模式（离线）..."
        exec /usr/local/bin/joinai/start-report-frontend.sh
        ;;
    "backend")
        log_info "🚀 启动后端服务模式（离线）..."
        exec /usr/local/bin/joinai/start-backend.sh
        ;;
    *)
        log_error "无效的SERVICE_MODE: ${SERVICE_MODE}"
        log_info "支持的模式: frontend, ppt-frontend, report-frontend, backend"
        exit 1
        ;;
esac
