#!/bin/bash

# 简化版资源诊断脚本
echo "🔍 离线资源状态检查"
echo "==================="

total_files=0
ok_files=0
missing_files=0
corrupted_files=0

# 检查单个文件
check_file() {
    local file_path=$1
    local min_size=$2
    local description=$3
    local url=$4
    
    total_files=$((total_files + 1))
    
    echo -n "  检查 $description: "
    
    if [ ! -f "$file_path" ]; then
        echo "❌ 文件不存在"
        missing_files=$((missing_files + 1))
        if [ -n "$url" ]; then
            echo "    下载命令: ./scripts/download-single.sh '$url' '$file_path' '$description'"
        fi
        return 1
    fi
    
    local actual_size=$(stat -f%z "$file_path" 2>/dev/null || stat -c%s "$file_path" 2>/dev/null || echo "0")
    
    if [ "$actual_size" -lt "$min_size" ]; then
        echo "⚠️  文件过小 (${actual_size}字节, 期望>${min_size}字节)"
        corrupted_files=$((corrupted_files + 1))
        if [ -n "$url" ]; then
            echo "    重新下载: ./scripts/download-single.sh '$url' '$file_path' '$description'"
        fi
        return 1
    fi
    
    # 检查文件内容是否为HTML错误页面
    if [[ "$file_path" == *.js ]] || [[ "$file_path" == *.css ]]; then
        if head -n 1 "$file_path" 2>/dev/null | grep -q "<!DOCTYPE\|<html\|<HTML"; then
            echo "❌ 文件内容异常 (HTML错误页面)"
            corrupted_files=$((corrupted_files + 1))
            if [ -n "$url" ]; then
                echo "    重新下载: ./scripts/download-single.sh '$url' '$file_path' '$description'"
            fi
            return 1
        fi
    fi
    
    local size_kb=$((actual_size / 1024))
    echo "✅ 正常 (${size_kb}KB)"
    ok_files=$((ok_files + 1))
    return 0
}

echo ""
echo "📁 检查CSS文件..."
check_file "public/libs/css/bootstrap.min.css" 200000 "Bootstrap CSS" "https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css"
check_file "public/libs/css/animate.min.css" 50000 "Animate.css" "https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css"
check_file "public/libs/css/local-fonts.css" 3000 "本地字体CSS" ""
check_file "public/libs/css/tailwind-base.css" 5000 "Tailwind基础样式" ""

echo ""
echo "📁 检查JavaScript文件..."
check_file "public/libs/js/tailwindcss.min.js" 300000 "Tailwind CSS脚本" "https://cdn.tailwindcss.com"
check_file "public/libs/js/chart.min.js" 150000 "Chart.js" "https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.min.js"
check_file "public/libs/js/chartjs-adapter-date-fns.min.js" 40000 "Chart.js Date Adapter" "https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns@3.0.0/dist/chartjs-adapter-date-fns.bundle.min.js"
check_file "public/libs/js/echarts.min.js" 800000 "ECharts" "https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"
check_file "public/libs/js/echarts-gl.min.js" 500000 "ECharts GL" "https://cdn.jsdelivr.net/npm/echarts-gl@2.0.9/dist/echarts-gl.min.js"
check_file "public/libs/js/bootstrap.bundle.min.js" 70000 "Bootstrap JS" "https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"

echo ""
echo "📁 检查字体文件..."
check_file "public/fonts/inter-latin.woff2" 15000 "Inter字体" "https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiA.woff2"
check_file "public/fonts/pt-sans-latin.woff2" 8000 "PT Sans字体" "https://fonts.gstatic.com/s/ptsans/v17/jizaRExUiTo99u79D0KExcOPIDU.woff2"
check_file "public/fonts/pt-sans-bold-latin.woff2" 8000 "PT Sans Bold字体" "https://fonts.gstatic.com/s/ptsans/v17/jizfRExUiTo99u79B_mh0O6tKA.woff2"
check_file "public/fonts/noto-sans-sc-regular.woff2" 50000 "Noto Sans SC Regular" "https://fonts.gstatic.com/s/notosanssc/v36/k3kCo84MPvpLmixcA63oeAL7Iqp5JJXZ2Gu4naPXcA.woff2"
check_file "public/fonts/noto-sans-sc-bold.woff2" 50000 "Noto Sans SC Bold" "https://fonts.gstatic.com/s/notosanssc/v36/k3kCo84MPvpLmixcA63oeAL7IqpXJJXZ2Gu4naPXcA.woff2"

echo ""
echo "📁 检查模板文件..."
check_file "public/templates/basic.html" 5000 "基础页面模板" ""
check_file "public/templates/chart.html" 5000 "图表页面模板" ""
check_file "public/offline-test.html" 8000 "离线测试页面" ""

# 显示统计结果
echo ""
echo "📊 诊断结果统计"
echo "================"
echo "总文件数: $total_files"
echo "正常文件: $ok_files ✅"
echo "缺失文件: $missing_files ❌"
echo "损坏文件: $corrupted_files ⚠️"

# 计算成功率
if [ $total_files -gt 0 ]; then
    success_rate=$(( (ok_files * 100) / total_files ))
    echo "成功率: ${success_rate}%"
fi

echo ""
echo "🔧 修复建议"
echo "==========="

if [ $missing_files -gt 0 ] || [ $corrupted_files -gt 0 ]; then
    echo "发现 $((missing_files + corrupted_files)) 个问题文件"
    echo ""
    echo "快速修复选项:"
    echo "1. 重新运行完整下载: ./scripts/download-resources.sh"
    echo "2. 使用上面显示的单文件下载命令"
    echo "3. 运行自动修复脚本: ./scripts/fix-resources.sh"
    echo ""
    echo "关键资源优先级:"
    echo "- 🔥 高优先级: Tailwind CSS, Chart.js, ECharts"
    echo "- 🔶 中优先级: Bootstrap, 字体文件"
    echo "- 🔷 低优先级: 动画库, 模板文件"
else
    echo "🎉 所有资源文件状态正常！"
    echo ""
    echo "✅ 下一步:"
    echo "1. 启动测试服务器: python3 -m http.server 8080"
    echo "2. 访问测试页面: http://localhost:8080/offline-test.html"
    echo "3. 验证所有功能正常工作"
fi

# 返回错误码
if [ $missing_files -gt 0 ] || [ $corrupted_files -gt 0 ]; then
    exit 1
else
    exit 0
fi
