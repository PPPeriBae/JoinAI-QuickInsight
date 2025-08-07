#!/bin/bash

# 日志分析脚本
# 分析应用日志，生成统计报告

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
PURPLE='\033[0;35m'
NC='\033[0m'

# 容器名称
CONTAINER_NAME="joinai-prod"

# 时间范围参数
TIME_RANGE="${1:-1h}"  # 默认1小时

echo -e "${GREEN}📊 JoinAI日志分析报告${NC}"
echo -e "${BLUE}时间范围: 最近 ${TIME_RANGE}${NC}"
echo -e "${BLUE}分析时间: $(date)${NC}"
echo ""

# 检查容器是否存在
if ! docker ps -a --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo -e "${RED}❌ 容器 ${CONTAINER_NAME} 不存在${NC}"
    exit 1
fi

# 获取Docker日志
echo -e "${YELLOW}正在收集日志数据...${NC}"
DOCKER_LOGS=$(docker logs "$CONTAINER_NAME" --since="$TIME_RANGE" 2>&1)

# 基本统计
echo -e "${GREEN}=== 基本统计 ===${NC}"
total_lines=$(echo "$DOCKER_LOGS" | wc -l)
echo -e "总日志行数: ${BLUE}$total_lines${NC}"

# 错误统计
error_count=$(echo "$DOCKER_LOGS" | grep -i -E "(error|exception|failed|fatal)" | wc -l)
echo -e "错误日志数: ${RED}$error_count${NC}"

# 警告统计
warn_count=$(echo "$DOCKER_LOGS" | grep -i -E "(warn|warning)" | wc -l)
echo -e "警告日志数: ${YELLOW}$warn_count${NC}"

# 信息统计
info_count=$(echo "$DOCKER_LOGS" | grep -i -E "(info|information)" | wc -l)
echo -e "信息日志数: ${GREEN}$info_count${NC}"

echo ""

# 错误分析
if [ "$error_count" -gt 0 ]; then
    echo -e "${RED}=== 错误分析 ===${NC}"
    echo -e "${RED}最近5条错误:${NC}"
    echo "$DOCKER_LOGS" | grep -i -E "(error|exception|failed|fatal)" | tail -5 | \
    while IFS= read -r line; do
        echo -e "  ${RED}•${NC} $line"
    done
    echo ""
    
    # 错误类型统计
    echo -e "${RED}错误类型统计:${NC}"
    echo "$DOCKER_LOGS" | grep -i -E "(error|exception|failed|fatal)" | \
    sed -E 's/.*([Ee]rror|[Ee]xception|[Ff]ailed|[Ff]atal).*/\1/' | \
    sort | uniq -c | sort -nr | head -5 | \
    while read count type; do
        echo -e "  ${RED}$type${NC}: $count 次"
    done
    echo ""
fi

# 警告分析
if [ "$warn_count" -gt 0 ]; then
    echo -e "${YELLOW}=== 警告分析 ===${NC}"
    echo -e "${YELLOW}最近3条警告:${NC}"
    echo "$DOCKER_LOGS" | grep -i -E "(warn|warning)" | tail -3 | \
    while IFS= read -r line; do
        echo -e "  ${YELLOW}•${NC} $line"
    done
    echo ""
fi

# 性能分析
echo -e "${BLUE}=== 性能分析 ===${NC}"

# 响应时间分析 (如果日志中包含响应时间)
response_times=$(echo "$DOCKER_LOGS" | grep -o -E "[0-9]+ms|[0-9]+\.[0-9]+s" | head -10)
if [ -n "$response_times" ]; then
    echo -e "${BLUE}响应时间样本:${NC}"
    echo "$response_times" | while IFS= read -r time; do
        echo -e "  ${BLUE}•${NC} $time"
    done
    echo ""
fi

# 内存使用分析
memory_logs=$(echo "$DOCKER_LOGS" | grep -i -E "(memory|heap|gc)" | tail -3)
if [ -n "$memory_logs" ]; then
    echo -e "${BLUE}内存相关日志:${NC}"
    echo "$memory_logs" | while IFS= read -r line; do
        echo -e "  ${BLUE}•${NC} $line"
    done
    echo ""
fi

# 访问模式分析
echo -e "${PURPLE}=== 访问模式分析 ===${NC}"

# HTTP请求统计
http_requests=$(echo "$DOCKER_LOGS" | grep -E "(GET|POST|PUT|DELETE|PATCH)" | wc -l)
if [ "$http_requests" -gt 0 ]; then
    echo -e "HTTP请求总数: ${PURPLE}$http_requests${NC}"
    
    # 请求方法统计
    echo -e "${PURPLE}请求方法统计:${NC}"
    echo "$DOCKER_LOGS" | grep -o -E "(GET|POST|PUT|DELETE|PATCH)" | \
    sort | uniq -c | sort -nr | \
    while read count method; do
        echo -e "  ${PURPLE}$method${NC}: $count 次"
    done
    echo ""
fi

# 状态码分析
status_codes=$(echo "$DOCKER_LOGS" | grep -o -E " [1-5][0-9][0-9] " | sort | uniq -c | sort -nr)
if [ -n "$status_codes" ]; then
    echo -e "${PURPLE}HTTP状态码统计:${NC}"
    echo "$status_codes" | while read count code; do
        case ${code// /} in
            2*) color=$GREEN ;;
            3*) color=$YELLOW ;;
            4*|5*) color=$RED ;;
            *) color=$NC ;;
        esac
        echo -e "  ${color}${code// /}${NC}: $count 次"
    done
    echo ""
fi

# 容器健康状态
echo -e "${GREEN}=== 容器状态 ===${NC}"

if docker ps --format '{{.Names}}\t{{.Status}}' | grep -q "$CONTAINER_NAME.*Up"; then
    echo -e "容器状态: ${GREEN}运行中${NC}"
    
    # 运行时间
    uptime=$(docker ps --format '{{.Status}}' --filter "name=$CONTAINER_NAME" | grep -o "Up.*")
    echo -e "运行时间: ${GREEN}$uptime${NC}"
    
    # 资源使用
    stats=$(docker stats "$CONTAINER_NAME" --no-stream --format '{{.CPUPerc}}\t{{.MemUsage}}\t{{.MemPerc}}\t{{.NetIO}}\t{{.BlockIO}}' 2>/dev/null)
    if [ -n "$stats" ]; then
        cpu=$(echo "$stats" | cut -f1)
        mem_usage=$(echo "$stats" | cut -f2)
        mem_perc=$(echo "$stats" | cut -f3)
        net_io=$(echo "$stats" | cut -f4)
        block_io=$(echo "$stats" | cut -f5)
        
        echo -e "CPU使用率: ${BLUE}$cpu${NC}"
        echo -e "内存使用: ${BLUE}$mem_usage ($mem_perc)${NC}"
        echo -e "网络I/O: ${BLUE}$net_io${NC}"
        echo -e "磁盘I/O: ${BLUE}$block_io${NC}"
    fi
    
    # 健康检查
    health=$(docker inspect --format='{{.State.Health.Status}}' "$CONTAINER_NAME" 2>/dev/null || echo "unknown")
    case $health in
        "healthy") echo -e "健康状态: ${GREEN}健康${NC}" ;;
        "unhealthy") echo -e "健康状态: ${RED}不健康${NC}" ;;
        "starting") echo -e "健康状态: ${YELLOW}启动中${NC}" ;;
        *) echo -e "健康状态: ${YELLOW}未知${NC}" ;;
    esac
else
    echo -e "容器状态: ${RED}已停止${NC}"
fi

echo ""

# 建议和警告
echo -e "${YELLOW}=== 建议和警告 ===${NC}"

if [ "$error_count" -gt 10 ]; then
    echo -e "${RED}⚠️  错误日志过多 ($error_count 条)，建议检查应用状态${NC}"
fi

if [ "$warn_count" -gt 20 ]; then
    echo -e "${YELLOW}⚠️  警告日志较多 ($warn_count 条)，建议关注潜在问题${NC}"
fi

# 检查日志文件大小
if [ -f "./logs/app.log" ]; then
    log_size=$(du -h ./logs/app.log | cut -f1)
    echo -e "应用日志文件大小: ${BLUE}$log_size${NC}"
    
    # 如果日志文件过大，建议清理
    log_size_bytes=$(du -b ./logs/app.log | cut -f1)
    if [ "$log_size_bytes" -gt 104857600 ]; then  # 100MB
        echo -e "${YELLOW}⚠️  日志文件过大，建议执行日志清理: ./scripts/cleanup-logs.sh${NC}"
    fi
fi

echo ""
echo -e "${GREEN}📊 分析完成${NC}"
echo -e "${BLUE}如需查看实时日志: ./scripts/monitor-logs.sh${NC}"
echo -e "${BLUE}如需清理日志: ./scripts/cleanup-logs.sh${NC}"
