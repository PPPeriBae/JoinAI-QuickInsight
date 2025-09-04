#!/bin/bash
# JoinAI Vibe Coding v5.0 - Log清理脚本
# 自动清理过期的log文件，避免磁盘空间耗尽

set -e

# 颜色输出函数
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

log_info() {
    echo -e "${BLUE}[LOG-CLEANUP]${NC} $1"
}

log_success() {
    echo -e "${GREEN}[LOG-CLEANUP]${NC} $1"
}

log_warning() {
    echo -e "${YELLOW}[LOG-CLEANUP]${NC} $1"
}

log_error() {
    echo -e "${RED}[LOG-CLEANUP]${NC} $1"
}

# 配置参数
LOG_RETENTION_DAYS=${LOG_RETENTION_DAYS:-30}  # 默认保留30天
LOG_DIR="/app/logs"

log_info "🧹 开始清理过期log文件..."
log_info "保留天数: ${LOG_RETENTION_DAYS} 天"
log_info "Log目录: ${LOG_DIR}"

# 检查log目录是否存在
if [ ! -d "$LOG_DIR" ]; then
    log_warning "Log目录不存在: $LOG_DIR"
    exit 0
fi

# 统计清理前的文件数量和大小
BEFORE_COUNT=$(find $LOG_DIR -name "*.log" -type f | wc -l)
BEFORE_SIZE=$(du -sh $LOG_DIR 2>/dev/null | cut -f1 || echo "0")

log_info "清理前: $BEFORE_COUNT 个log文件，总大小: $BEFORE_SIZE"

# 清理超过保留期的log文件
DELETED_FILES=$(find $LOG_DIR -name "*.log" -type f -mtime +$LOG_RETENTION_DAYS -print)
DELETED_COUNT=$(echo "$DELETED_FILES" | grep -c . || echo "0")

if [ "$DELETED_COUNT" -gt 0 ]; then
    log_info "发现 $DELETED_COUNT 个过期文件，开始清理..."
    echo "$DELETED_FILES" | while read -r file; do
        if [ -n "$file" ]; then
            log_info "删除: $file"
            rm -f "$file"
        fi
    done
else
    log_info "没有发现过期的log文件"
fi

# 清理空目录
find $LOG_DIR -type d -empty -delete 2>/dev/null || true

# 统计清理后的文件数量和大小
AFTER_COUNT=$(find $LOG_DIR -name "*.log" -type f | wc -l)
AFTER_SIZE=$(du -sh $LOG_DIR 2>/dev/null | cut -f1 || echo "0")

log_success "清理完成!"
log_info "清理后: $AFTER_COUNT 个log文件，总大小: $AFTER_SIZE"
log_info "已删除 $DELETED_COUNT 个过期文件"

# 记录清理日志
echo "$(date '+%Y-%m-%d %H:%M:%S') - Log cleanup completed: deleted $DELETED_COUNT files, retention: ${LOG_RETENTION_DAYS} days" >> $LOG_DIR/cleanup.log
