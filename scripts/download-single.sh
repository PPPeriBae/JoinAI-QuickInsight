#!/bin/bash

# 单文件下载脚本 - 用于手动下载失败的资源
# 使用方法: ./scripts/download-single.sh <URL> <输出文件路径> [描述]

if [ $# -lt 2 ]; then
    echo "使用方法: $0 <URL> <输出文件路径> [描述]"
    echo ""
    echo "示例:"
    echo "  $0 'https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.min.js' 'public/libs/js/chart.min.js' 'Chart.js'"
    echo ""
    echo "常用资源URL:"
    echo "  Chart.js:     https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.min.js"
    echo "  ECharts:      https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"
    echo "  Bootstrap:    https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css"
    echo "  Animate.css:  https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css"
    exit 1
fi

URL=$1
OUTPUT=$2
DESCRIPTION=${3:-"文件"}

echo "🔄 开始下载 $DESCRIPTION..."
echo "📍 URL: $URL"
echo "📁 输出: $OUTPUT"

# 创建输出目录
mkdir -p "$(dirname "$OUTPUT")"

# 下载函数 - 多种方式尝试
download_with_methods() {
    local url=$1
    local output=$2
    
    echo ""
    echo "🚀 尝试不同的下载方法..."
    
    # 方法1: HTTP/1.1 + 详细输出
    echo "方法1: 使用HTTP/1.1协议..."
    if curl --http1.1 -f -L -v --connect-timeout 30 --max-time 300 \
            --user-agent "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" \
            -o "$output" "$url"; then
        echo "✅ HTTP/1.1 下载成功"
        return 0
    fi
    echo "❌ HTTP/1.1 下载失败"
    
    # 方法2: HTTP/2 + 重试
    echo ""
    echo "方法2: 使用HTTP/2协议 + 重试..."
    if curl --http2 -f -L --retry 3 --retry-delay 5 --connect-timeout 30 --max-time 300 \
            --user-agent "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" \
            -o "$output" "$url"; then
        echo "✅ HTTP/2 下载成功"
        return 0
    fi
    echo "❌ HTTP/2 下载失败"
    
    # 方法3: 默认协议 + 不验证SSL
    echo ""
    echo "方法3: 跳过SSL验证..."
    if curl -k -f -L --connect-timeout 30 --max-time 300 \
            --user-agent "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" \
            -o "$output" "$url"; then
        echo "✅ 跳过SSL验证下载成功"
        return 0
    fi
    echo "❌ 跳过SSL验证下载失败"
    
    # 方法4: 使用wget
    if command -v wget >/dev/null 2>&1; then
        echo ""
        echo "方法4: 使用wget..."
        if wget --timeout=300 --tries=3 --no-check-certificate \
                --user-agent="Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" \
                -O "$output" "$url"; then
            echo "✅ wget 下载成功"
            return 0
        fi
        echo "❌ wget 下载失败"
    else
        echo "⚠️  wget 未安装，跳过此方法"
    fi
    
    # 方法5: 分块下载
    echo ""
    echo "方法5: 分块下载..."
    if curl --http1.1 -f -L --range 0- --connect-timeout 30 --max-time 600 \
            --user-agent "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36" \
            -o "$output" "$url"; then
        echo "✅ 分块下载成功"
        return 0
    fi
    echo "❌ 分块下载失败"
    
    return 1
}

# 执行下载
if download_with_methods "$URL" "$OUTPUT"; then
    # 验证下载结果
    if [ -f "$OUTPUT" ] && [ -s "$OUTPUT" ]; then
        size=$(du -h "$OUTPUT" | cut -f1)
        echo ""
        echo "🎉 下载完成！"
        echo "📦 文件大小: $size"
        echo "📁 保存位置: $OUTPUT"
        
        # 检查文件类型
        if command -v file >/dev/null 2>&1; then
            file_type=$(file "$OUTPUT")
            echo "📄 文件类型: $file_type"
        fi
        
        echo ""
        echo "✅ $DESCRIPTION 下载成功"
    else
        echo ""
        echo "❌ 下载失败：文件为空或不存在"
        [ -f "$OUTPUT" ] && rm -f "$OUTPUT"
        exit 1
    fi
else
    echo ""
    echo "❌ 所有下载方法都失败了"
    echo ""
    echo "🔧 故障排除建议:"
    echo "1. 检查网络连接"
    echo "2. 尝试在浏览器中打开URL验证可访问性"
    echo "3. 检查防火墙或代理设置"
    echo "4. 尝试使用VPN"
    echo "5. 联系网络管理员"
    echo ""
    echo "🌐 测试网络连接:"
    echo "  ping google.com"
    echo "  curl -I $URL"
    exit 1
fi
