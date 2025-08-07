#!/bin/bash

# 资源诊断脚本 - 详细检查所有资源文件状态
# 检查文件存在性、大小、完整性等

echo "🔍 离线资源完整性诊断"
echo "======================"

# 定义预期的资源文件和最小大小（字节）
declare -A EXPECTED_FILES
EXPECTED_FILES["public/libs/css/bootstrap.min.css"]="200000"
EXPECTED_FILES["public/libs/css/animate.min.css"]="50000"
EXPECTED_FILES["public/libs/css/local-fonts.css"]="3000"
EXPECTED_FILES["public/libs/css/tailwind-base.css"]="5000"
EXPECTED_FILES["public/libs/js/tailwindcss.min.js"]="300000"
EXPECTED_FILES["public/libs/js/chart.min.js"]="150000"
EXPECTED_FILES["public/libs/js/chartjs-adapter-date-fns.min.js"]="40000"
EXPECTED_FILES["public/libs/js/echarts.min.js"]="800000"
EXPECTED_FILES["public/libs/js/echarts-gl.min.js"]="500000"
EXPECTED_FILES["public/libs/js/bootstrap.bundle.min.js"]="70000"
EXPECTED_FILES["public/fonts/inter-latin.woff2"]="15000"
EXPECTED_FILES["public/fonts/pt-sans-latin.woff2"]="8000"
EXPECTED_FILES["public/fonts/pt-sans-bold-latin.woff2"]="8000"
EXPECTED_FILES["public/fonts/noto-sans-sc-regular.woff2"]="50000"
EXPECTED_FILES["public/fonts/noto-sans-sc-bold.woff2"]="50000"
EXPECTED_FILES["public/templates/basic.html"]="5000"
EXPECTED_FILES["public/templates/chart.html"]="5000"
EXPECTED_FILES["public/offline-test.html"]="8000"

# 定义资源下载URL
declare -A RESOURCE_URLS
RESOURCE_URLS["public/libs/css/bootstrap.min.css"]="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/css/bootstrap.min.css"
RESOURCE_URLS["public/libs/css/animate.min.css"]="https://cdnjs.cloudflare.com/ajax/libs/animate.css/4.1.1/animate.min.css"
RESOURCE_URLS["public/libs/js/tailwindcss.min.js"]="https://cdn.tailwindcss.com"
RESOURCE_URLS["public/libs/js/chart.min.js"]="https://cdn.jsdelivr.net/npm/chart.js@4.4.0/dist/chart.min.js"
RESOURCE_URLS["public/libs/js/chartjs-adapter-date-fns.min.js"]="https://cdn.jsdelivr.net/npm/chartjs-adapter-date-fns@3.0.0/dist/chartjs-adapter-date-fns.bundle.min.js"
RESOURCE_URLS["public/libs/js/echarts.min.js"]="https://cdn.jsdelivr.net/npm/echarts@5.4.3/dist/echarts.min.js"
RESOURCE_URLS["public/libs/js/echarts-gl.min.js"]="https://cdn.jsdelivr.net/npm/echarts-gl@2.0.9/dist/echarts-gl.min.js"
RESOURCE_URLS["public/libs/js/bootstrap.bundle.min.js"]="https://cdn.jsdelivr.net/npm/bootstrap@5.3.2/dist/js/bootstrap.bundle.min.js"
RESOURCE_URLS["public/fonts/inter-latin.woff2"]="https://fonts.gstatic.com/s/inter/v13/UcCO3FwrK3iLTeHuS_fvQtMwCp50KnMw2boKoduKmMEVuLyfAZ9hiA.woff2"
RESOURCE_URLS["public/fonts/pt-sans-latin.woff2"]="https://fonts.gstatic.com/s/ptsans/v17/jizaRExUiTo99u79D0KExcOPIDU.woff2"
RESOURCE_URLS["public/fonts/pt-sans-bold-latin.woff2"]="https://fonts.gstatic.com/s/ptsans/v17/jizfRExUiTo99u79B_mh0O6tKA.woff2"
RESOURCE_URLS["public/fonts/noto-sans-sc-regular.woff2"]="https://fonts.gstatic.com/s/notosanssc/v36/k3kCo84MPvpLmixcA63oeAL7Iqp5JJXZ2Gu4naPXcA.woff2"
RESOURCE_URLS["public/fonts/noto-sans-sc-bold.woff2"]="https://fonts.gstatic.com/s/notosanssc/v36/k3kCo84MPvpLmixcA63oeAL7IqpXJJXZ2Gu4naPXcA.woff2"

# 统计变量
total_files=0
ok_files=0
missing_files=0
corrupted_files=0
failed_files=()
missing_files_list=()
corrupted_files_list=()

# 检查单个文件
check_file() {
    local file_path=$1
    local min_size=$2
    local file_name=$(basename "$file_path")
    
    total_files=$((total_files + 1))
    
    echo -n "  检查 $file_name: "
    
    if [ ! -f "$file_path" ]; then
        echo "❌ 文件不存在"
        missing_files=$((missing_files + 1))
        missing_files_list+=("$file_path")
        return 1
    fi
    
    local actual_size=$(stat -f%z "$file_path" 2>/dev/null || stat -c%s "$file_path" 2>/dev/null || echo "0")
    
    if [ "$actual_size" -lt "$min_size" ]; then
        echo "⚠️  文件过小 (${actual_size}字节, 期望>${min_size}字节)"
        corrupted_files=$((corrupted_files + 1))
        corrupted_files_list+=("$file_path")
        return 1
    fi
    
    # 检查文件内容是否为HTML错误页面
    if [[ "$file_path" == *.js ]] || [[ "$file_path" == *.css ]]; then
        if head -n 1 "$file_path" | grep -q "<!DOCTYPE\|<html\|<HTML"; then
            echo "❌ 文件内容异常 (HTML错误页面)"
            corrupted_files=$((corrupted_files + 1))
            corrupted_files_list+=("$file_path")
            return 1
        fi
    fi
    
    local size_kb=$((actual_size / 1024))
    echo "✅ 正常 (${size_kb}KB)"
    ok_files=$((ok_files + 1))
    return 0
}

# 检查文件内容类型
check_content_type() {
    local file_path=$1
    
    if command -v file >/dev/null 2>&1; then
        local file_type=$(file "$file_path" 2>/dev/null)
        echo "    类型: $file_type"
    fi
}

echo ""
echo "📁 检查CSS文件..."
for file_path in "public/libs/css/bootstrap.min.css" "public/libs/css/animate.min.css" "public/libs/css/local-fonts.css" "public/libs/css/tailwind-base.css"; do
    if [ -n "${EXPECTED_FILES[$file_path]}" ]; then
        check_file "$file_path" "${EXPECTED_FILES[$file_path]}"
    fi
done

echo ""
echo "📁 检查JavaScript文件..."
for file_path in "public/libs/js/tailwindcss.min.js" "public/libs/js/chart.min.js" "public/libs/js/chartjs-adapter-date-fns.min.js" "public/libs/js/echarts.min.js" "public/libs/js/echarts-gl.min.js" "public/libs/js/bootstrap.bundle.min.js"; do
    if [ -n "${EXPECTED_FILES[$file_path]}" ]; then
        check_file "$file_path" "${EXPECTED_FILES[$file_path]}"
    fi
done

echo ""
echo "📁 检查字体文件..."
for file_path in "public/fonts/inter-latin.woff2" "public/fonts/pt-sans-latin.woff2" "public/fonts/pt-sans-bold-latin.woff2" "public/fonts/noto-sans-sc-regular.woff2" "public/fonts/noto-sans-sc-bold.woff2"; do
    if [ -n "${EXPECTED_FILES[$file_path]}" ]; then
        check_file "$file_path" "${EXPECTED_FILES[$file_path]}"
    fi
done

echo ""
echo "📁 检查模板文件..."
for file_path in "public/templates/basic.html" "public/templates/chart.html" "public/offline-test.html"; do
    if [ -n "${EXPECTED_FILES[$file_path]}" ]; then
        check_file "$file_path" "${EXPECTED_FILES[$file_path]}"
    fi
done

# 显示统计结果
echo ""
echo "📊 诊断结果统计"
echo "================"
echo "总文件数: $total_files"
echo "正常文件: $ok_files ✅"
echo "缺失文件: $missing_files ❌"
echo "损坏文件: $corrupted_files ⚠️"

# 显示问题文件详情
if [ ${#missing_files_list[@]} -gt 0 ]; then
    echo ""
    echo "❌ 缺失的文件:"
    for file in "${missing_files_list[@]}"; do
        echo "  - $file"
        if [ -n "${RESOURCE_URLS[$file]}" ]; then
            echo "    URL: ${RESOURCE_URLS[$file]}"
        fi
    done
fi

if [ ${#corrupted_files_list[@]} -gt 0 ]; then
    echo ""
    echo "⚠️  损坏的文件:"
    for file in "${corrupted_files_list[@]}"; do
        echo "  - $file"
        if [ -n "${RESOURCE_URLS[$file]}" ]; then
            echo "    URL: ${RESOURCE_URLS[$file]}"
        fi
    done
fi

# 生成修复建议
echo ""
echo "🔧 修复建议"
echo "==========="

if [ $missing_files -gt 0 ] || [ $corrupted_files -gt 0 ]; then
    echo "发现 $((missing_files + corrupted_files)) 个问题文件，建议执行以下操作："
    echo ""
    echo "1. 自动修复 (推荐):"
    echo "   ./scripts/fix-resources.sh"
    echo ""
    echo "2. 手动下载:"
    for file in "${missing_files_list[@]}" "${corrupted_files_list[@]}"; do
        if [ -n "${RESOURCE_URLS[$file]}" ]; then
            echo "   ./scripts/download-single.sh '${RESOURCE_URLS[$file]}' '$file'"
        fi
    done
    echo ""
    echo "3. 重新运行完整下载:"
    echo "   ./scripts/download-resources.sh"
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
