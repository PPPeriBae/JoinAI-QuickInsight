#!/bin/bash
# Mobile 前端部署状态诊断脚本

echo "========================================"
echo "聚智快览 Mobile 前端部署诊断"
echo "========================================"
echo ""

CONTAINER_NAME="joinai-quickinsight-frontend"

# 1. 检查容器是否运行
echo "📦 1. 检查容器状态..."
if docker ps | grep -q "$CONTAINER_NAME"; then
    echo "   ✅ 容器正在运行"
    CONTAINER_ID=$(docker ps --filter name="$CONTAINER_NAME" --format "{{.ID}}")
    echo "   容器 ID: $CONTAINER_ID"
else
    echo "   ❌ 容器未运行"
    echo "   请先启动容器: ./deploy-offline.sh prod-mobile-front"
    exit 1
fi

echo ""

# 2. 检查镜像版本
echo "🖼️  2. 检查使用的镜像..."
IMAGE=$(docker inspect "$CONTAINER_NAME" --format '{{.Config.Image}}')
echo "   当前镜像: $IMAGE"
if [[ "$IMAGE" == *"static"* ]]; then
    echo "   ✅ 使用生产镜像（static）"
else
    echo "   ⚠️  使用开发镜像，建议切换到生产镜像"
    echo "   执行: ./deploy-offline.sh stop-mobile-front && ./deploy-offline.sh prod-mobile-front"
fi

echo ""

# 3. 检查环境变量
echo "🔧 3. 检查环境变量..."
NODE_ENV=$(docker inspect "$CONTAINER_NAME" --format '{{range .Config.Env}}{{println .}}{{end}}' | grep NODE_ENV | head -1)
echo "   $NODE_ENV"
if [[ "$NODE_ENV" == *"production"* ]]; then
    echo "   ✅ 运行在生产模式"
else
    echo "   ⚠️  运行在开发模式，建议切换到生产模式"
    echo "   修改 .env 文件: NODE_ENV=production"
    echo "   然后执行: ./deploy-offline.sh restart"
fi

echo ""

# 4. 检查运行进程
echo "⚙️  4. 检查容器内进程..."
PROCESSES=$(docker exec "$CONTAINER_NAME" ps aux 2>/dev/null)
if echo "$PROCESSES" | grep -q "nginx"; then
    echo "   ✅ 运行 Nginx 静态服务器（生产模式）"
    echo "$PROCESSES" | grep nginx | head -3
elif echo "$PROCESSES" | grep -q "vite"; then
    echo "   ⚠️  运行 Vite 开发服务器（开发模式）"
    echo "$PROCESSES" | grep vite
    echo ""
    echo "   建议切换到生产模式："
    echo "   1. 停止容器: ./deploy-offline.sh stop-mobile-front"
    echo "   2. 启动生产模式: ./deploy-offline.sh prod-mobile-front"
else
    echo "   ❓ 无法识别的进程"
fi

echo ""

# 5. 检查错误日志
echo "📋 5. 检查容器错误日志（最近 20 行）..."
ERROR_LOGS=$(docker logs --tail 20 "$CONTAINER_NAME" 2>&1 | grep -i "error" | head -10)
if [ -z "$ERROR_LOGS" ]; then
    echo "   ✅ 无明显错误"
else
    echo "   ⚠️  发现错误："
    echo "$ERROR_LOGS"
fi

echo ""

# 6. 检查端口映射
echo "🌐 6. 检查端口映射..."
PORTS=$(docker port "$CONTAINER_NAME" 2>/dev/null)
echo "   $PORTS"
if echo "$PORTS" | grep -q "8090"; then
    echo "   ✅ 端口 8090 已映射"
else
    echo "   ⚠️  端口 8090 未映射"
fi

echo ""

# 7. 检查网络连接
echo "🔌 7. 检查网络连接..."
NETWORK=$(docker inspect "$CONTAINER_NAME" --format '{{range $k, $v := .NetworkSettings.Networks}}{{$k}}{{end}}')
echo "   网络: $NETWORK"
echo "   ✅ 容器网络正常"

echo ""

# 8. 静态文件检查（仅生产模式）
if [[ "$IMAGE" == *"static"* ]]; then
    echo "📂 8. 检查静态文件..."
    STATIC_FILES=$(docker exec "$CONTAINER_NAME" ls -lh /usr/share/nginx/html/joinai/vibe-coding/quick-insight/ 2>/dev/null | grep -E 'index.html|assets')
    if [ -z "$STATIC_FILES" ]; then
        echo "   ❌ 静态文件目录不存在或为空"
    else
        echo "   ✅ 静态文件存在"
        echo "$STATIC_FILES"

        # 检查 assets 目录大小
        ASSETS_SIZE=$(docker exec "$CONTAINER_NAME" du -sh /usr/share/nginx/html/joinai/vibe-coding/quick-insight/assets 2>/dev/null)
        echo "   Assets 大小: $ASSETS_SIZE"
    fi
else
    echo "📂 8. 静态文件检查（跳过，开发模式无静态文件）"
fi

echo ""

# 9. 总结和建议
echo "========================================"
echo "📊 诊断总结"
echo "========================================"

if [[ "$IMAGE" == *"static"* ]] && [[ "$NODE_ENV" == *"production"* ]] && echo "$PROCESSES" | grep -q "nginx"; then
    echo "✅ 所有检查通过！容器运行在生产模式。"
    echo ""
    echo "访问地址："
    echo "  本地测试: http://localhost:8090/joinai/vibe-coding/quick-insight/"
    echo "  生产访问: https://tj.moazq.chinamobile.com/joinai/vibe-coding/quick-insight/"
    echo ""
    echo "如果仍有问题，请检查："
    echo "  1. 物理机 B 的 Nginx 配置（tmp-nginx-optimized.conf）"
    echo "  2. 外部脚本加载（moaBridge.min.js）"
    echo "  3. 网络连接稳定性"
else
    echo "⚠️  发现配置问题，建议按以下步骤修复："
    echo ""
    echo "步骤 1: 停止当前容器"
    echo "  ./deploy-offline.sh stop-mobile-front"
    echo ""
    echo "步骤 2: 确保 .env 文件设置为生产模式"
    echo "  sed -i '' 's/NODE_ENV=development/NODE_ENV=production/' .env"
    echo ""
    echo "步骤 3: 启动生产模式"
    echo "  ./deploy-offline.sh prod-mobile-front"
    echo ""
    echo "步骤 4: 重新运行此诊断脚本"
    echo "  bash diagnose-mobile.sh"
fi

echo ""
echo "========================================"
