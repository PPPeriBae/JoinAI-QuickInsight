#!/bin/bash

# 离线资源下载脚本
# 下载所有必要的CSS和JavaScript库到本地

set -e

echo "🚀 开始下载离线资源..."

# 创建目录结构
mkdir -p public/libs/css
mkdir -p public/libs/js
mkdir -p public/fonts
mkdir -p public/templates

# 下载函数 - 支持多种协议和重试机制
download_file() {
    local url=$1
    local output=$2
    local description=$3

    echo "  - 下载 $description..."

    # 尝试多种下载方式
    local success=false

    # 方式1: 使用HTTP/1.1 (解决HTTP/2兼容性问题)
    if ! $success; then
        if curl --http1.1 -f -L --connect-timeout 30 --max-time 300 -o "$output" "$url" 2>/dev/null; then
            success=true
            echo "    ✅ 使用HTTP/1.1下载成功"
        fi
    fi

    # 方式2: 使用默认协议但增加重试
    if ! $success; then
        if curl -f -L --retry 3 --retry-delay 2 --connect-timeout 30 --max-time 300 -o "$output" "$url" 2>/dev/null; then
            success=true
            echo "    ✅ 使用默认协议下载成功"
        fi
    fi

    # 方式3: 使用wget作为备用
    if ! $success && command -v wget >/dev/null 2>&1; then
        if wget --timeout=300 --tries=3 -O "$output" "$url" 2>/dev/null; then
            success=true
            echo "    ✅ 使用wget下载成功"
        fi
    fi

    # 检查下载结果
    if $success && [ -f "$output" ] && [ -s "$output" ]; then
        local size=$(du -h "$output" | cut -f1)
        echo "    📦 文件大小: $size"
        return 0
    else
        echo "    ❌ $description 下载失败"
        [ -f "$output" ] && rm -f "$output"  # 删除空文件
        return 1
    fi
}

# 下载CSS框架
echo "📦 下载CSS框架..."

# Tailwind CSS (使用Play CDN版本，支持JIT)
download_file "https://cdn.tailwindcss.com" "public/libs/js/tailwindcss.min.js" "Tailwind CSS JIT脚本"

# Bootstrap CSS
download_file "https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css" "public/libs/css/bootstrap.min.css" "Bootstrap CSS"

# Animate.css
download_file "https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css" "public/libs/css/animate.min.css" "Animate.css"

# 下载JavaScript库
echo "📦 下载JavaScript库..."

# Chart.js
download_file "https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.min.js" "public/libs/js/chart.min.js" "Chart.js"

# Chart.js Date Adapter
download_file "https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns@3.0.0/dist/chartjs-adapter-date-fns.bundle.min.js" "public/libs/js/chartjs-adapter-date-fns.min.js" "Chart.js Date Adapter"

# ECharts
download_file "https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js" "public/libs/js/echarts.min.js" "ECharts"

# ECharts GL
download_file "https://cdn.jsdelivr.net/npm/echarts-gl@2.0.9/dist/echarts-gl.min.js" "public/libs/js/echarts-gl.min.js" "ECharts GL"

# Bootstrap JS
download_file "https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js" "public/libs/js/bootstrap.bundle.min.js" "Bootstrap JS"

# 下载字体文件
echo "📦 下载字体文件..."

# Inter字体
download_file "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiA.woff2" "public/fonts/inter-latin.woff2" "Inter 字体"

# PT Sans字体
download_file "https://fonts.gstatic.com/s/ptsans/v17/jizaRExUiTo99u79D0KExcOPIDU.woff2" "public/fonts/pt-sans-latin.woff2" "PT Sans 字体"
download_file "https://fonts.gstatic.com/s/ptsans/v17/jizfRExUiTo99u79B_mh0O6tKA.woff2" "public/fonts/pt-sans-bold-latin.woff2" "PT Sans Bold 字体"

# Noto Sans SC字体 (中文)
download_file "https://fonts.gstatic.com/s/notosanssc/v36/k3kCo84MPvpLmixcA63oeAL7Iqp5JJXZ2Gu4naPXcA.woff2" "public/fonts/noto-sans-sc-regular.woff2" "Noto Sans SC Regular 字体"
download_file "https://fonts.gstatic.com/s/notosanssc/v36/k3kCo84MPvpLmixcA63oeAL7IqpXJJXZ2Gu4naPXcA.woff2" "public/fonts/noto-sans-sc-bold.woff2" "Noto Sans SC Bold 字体"

# 统计下载结果
echo ""
echo "📊 下载结果统计..."

total_files=0
success_files=0
failed_files=0

check_file() {
    local file=$1
    local name=$2
    total_files=$((total_files + 1))

    if [ -f "$file" ] && [ -s "$file" ]; then
        local size=$(du -h "$file" | cut -f1)
        echo "  ✅ $name ($size)"
        success_files=$((success_files + 1))
    else
        echo "  ❌ $name (缺失或为空)"
        failed_files=$((failed_files + 1))
    fi
}

echo ""
echo "CSS文件:"
check_file "public/libs/css/bootstrap.min.css" "Bootstrap CSS"
check_file "public/libs/css/animate.min.css" "Animate.css"
check_file "public/libs/css/local-fonts.css" "本地字体CSS"
check_file "public/libs/css/tailwind-base.css" "Tailwind基础样式"

echo ""
echo "JavaScript文件:"
check_file "public/libs/js/tailwindcss.min.js" "Tailwind CSS脚本"
check_file "public/libs/js/chart.min.js" "Chart.js"
check_file "public/libs/js/chartjs-adapter-date-fns.min.js" "Chart.js Date Adapter"
check_file "public/libs/js/echarts.min.js" "ECharts"
check_file "public/libs/js/echarts-gl.min.js" "ECharts GL"
check_file "public/libs/js/bootstrap.bundle.min.js" "Bootstrap JS"

echo ""
echo "字体文件:"
check_file "public/fonts/inter-latin.woff2" "Inter字体"
check_file "public/fonts/pt-sans-latin.woff2" "PT Sans字体"
check_file "public/fonts/pt-sans-bold-latin.woff2" "PT Sans Bold字体"
check_file "public/fonts/noto-sans-sc-regular.woff2" "Noto Sans SC Regular"
check_file "public/fonts/noto-sans-sc-bold.woff2" "Noto Sans SC Bold"

echo ""
echo "模板文件:"
check_file "public/templates/basic.html" "基础页面模板"
check_file "public/templates/chart.html" "图表页面模板"
check_file "public/offline-test.html" "离线测试页面"

# 显示最终统计
echo ""
echo "📈 下载统计:"
echo "  总文件数: $total_files"
echo "  成功下载: $success_files ✅"
echo "  下载失败: $failed_files ❌"

if [ $failed_files -eq 0 ]; then
    echo ""
    echo "🎉 所有资源下载完成！项目已完全支持离线环境。"
    echo ""
    echo "✅ 下一步:"
    echo "1. 运行 npm run dev 启动开发服务器"
    echo "2. 访问 http://localhost:3010/offline-test.html 测试功能"
    echo "3. 测试AI生成功能是否正常工作"
    echo "4. 验证生成的HTML页面在离线环境下的显示效果"
elif [ $success_files -gt 0 ]; then
    echo ""
    echo "⚠️  部分资源下载成功，但有 $failed_files 个文件下载失败。"
    echo ""
    echo "🔧 故障排除建议:"
    echo "1. 检查网络连接是否稳定"
    echo "2. 尝试使用VPN或更换网络环境"
    echo "3. 手动下载失败的文件"
    echo "4. 重新运行此脚本: ./scripts/download-resources.sh"
    echo ""
    echo "📝 基础功能仍然可用:"
    echo "- Tailwind CSS基础样式"
    echo "- 本地字体支持"
    echo "- HTML模板系统"
else
    echo ""
    echo "❌ 大部分资源下载失败，请检查网络连接。"
    echo ""
    echo "🔧 故障排除:"
    echo "1. 确认网络连接正常"
    echo "2. 检查防火墙设置"
    echo "3. 尝试手动访问CDN链接"
    echo "4. 考虑使用代理或VPN"
    echo ""
    echo "💡 备用方案:"
    echo "项目仍可使用基础功能（Tailwind基础样式和本地字体）"
fi

echo ""
echo "📚 相关文档:"
echo "- 离线部署指南: OFFLINE-DEPLOYMENT.md"
echo "- 优化方案详情: offline-optimization-plan.md"
echo "- 测试页面: http://localhost:3010/offline-test.html"
