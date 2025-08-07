#!/bin/bash

# 实时日志监控脚本
# 同时监控多个日志源

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
CYAN='\033[0;36m'
NC='\033[0m'

# 容器名称
CONTAINER_NAME="joinai-prod"

echo -e "${GREEN}🔍 JoinAI日志实时监控${NC}"
echo -e "${BLUE}容器: ${CONTAINER_NAME}${NC}"
echo -e "${YELLOW}按 Ctrl+C 退出监控${NC}"
echo ""

# 检查容器是否运行
if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo -e "${RED}❌ 容器 ${CONTAINER_NAME} 未运行${NC}"
    echo -e "${YELLOW}请先启动容器: ./prod-docker.sh${NC}"
    exit 1
fi

# 创建命名管道用于多路日志输出
TEMP_DIR=$(mktemp -d)
DOCKER_PIPE="${TEMP_DIR}/docker.pipe"
APP_PIPE="${TEMP_DIR}/app.pipe"
ERROR_PIPE="${TEMP_DIR}/error.pipe"

mkfifo "$DOCKER_PIPE" "$APP_PIPE" "$ERROR_PIPE"

# 清理函数
cleanup() {
    echo -e "\n${YELLOW}🛑 停止日志监控...${NC}"
    kill $(jobs -p) 2>/dev/null || true
    rm -rf "$TEMP_DIR"
    exit 0
}

trap cleanup SIGINT SIGTERM

# 启动日志收集进程
echo -e "${CYAN}启动日志收集进程...${NC}"

# Docker日志
(
    docker logs -f --tail=0 "$CONTAINER_NAME" 2>&1 | \
    while IFS= read -r line; do
        echo -e "${BLUE}[DOCKER]${NC} $(date '+%H:%M:%S') $line"
    done > "$DOCKER_PIPE"
) &

# 应用日志
if [ -f "./logs/app.log" ]; then
    (
        tail -f ./logs/app.log | \
        while IFS= read -r line; do
            echo -e "${GREEN}[APP]${NC} $(date '+%H:%M:%S') $line"
        done > "$APP_PIPE"
    ) &
fi

# 错误日志
if [ -f "./logs/error.log" ]; then
    (
        tail -f ./logs/error.log | \
        while IFS= read -r line; do
            echo -e "${RED}[ERROR]${NC} $(date '+%H:%M:%S') $line"
        done > "$ERROR_PIPE"
    ) &
fi

# 容器内部进程输出
(
    docker exec "$CONTAINER_NAME" sh -c "tail -f /proc/1/fd/1 2>/dev/null" | \
    while IFS= read -r line; do
        echo -e "${PURPLE}[STDOUT]${NC} $(date '+%H:%M:%S') $line"
    done
) &

# 容器内部错误输出
(
    docker exec "$CONTAINER_NAME" sh -c "tail -f /proc/1/fd/2 2>/dev/null" | \
    while IFS= read -r line; do
        echo -e "${RED}[STDERR]${NC} $(date '+%H:%M:%S') $line"
    done
) &

# 系统状态监控 (每30秒)
(
    while true; do
        sleep 30
        
        # 获取容器状态
        if docker ps --format '{{.Names}}\t{{.Status}}' | grep -q "$CONTAINER_NAME.*Up"; then
            # 获取资源使用情况
            stats=$(docker stats "$CONTAINER_NAME" --no-stream --format '{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}' 2>/dev/null)
            if [ -n "$stats" ]; then
                cpu=$(echo "$stats" | cut -f1)
                mem_usage=$(echo "$stats" | cut -f2)
                mem_perc=$(echo "$stats" | cut -f3)
                
                echo -e "${CYAN}[STATS]${NC} $(date '+%H:%M:%S') CPU: $cpu, Memory: $mem_usage ($mem_perc)"
            fi
            
            # 健康检查
            health=$(docker inspect --format='{{.State.Health.Status}}' "$CONTAINER_NAME" 2>/dev/null || echo "unknown")
            if [ "$health" != "healthy" ] && [ "$health" != "unknown" ]; then
                echo -e "${YELLOW}[HEALTH]${NC} $(date '+%H:%M:%S') Status: $health"
            fi
        else
            echo -e "${RED}[SYSTEM]${NC} $(date '+%H:%M:%S') 容器已停止"
            break
        fi
    done
) &

echo -e "${GREEN}✅ 日志监控已启动${NC}"
echo -e "${CYAN}日志源说明:${NC}"
echo -e "  ${BLUE}[DOCKER]${NC}  - Docker管理的日志"
echo -e "  ${GREEN}[APP]${NC}     - 应用日志文件"
echo -e "  ${RED}[ERROR]${NC}   - 错误日志文件"
echo -e "  ${PURPLE}[STDOUT]${NC}  - 容器标准输出"
echo -e "  ${RED}[STDERR]${NC}  - 容器标准错误"
echo -e "  ${CYAN}[STATS]${NC}   - 系统资源统计"
echo -e "  ${YELLOW}[HEALTH]${NC}  - 健康检查状态"
echo ""

# 合并所有日志输出
(
    cat "$DOCKER_PIPE" &
    cat "$APP_PIPE" &
    cat "$ERROR_PIPE" &
    wait
) | sort -k2

# 等待所有后台进程
wait
