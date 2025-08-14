#!/bin/bash

echo "🧪 AI接口并发性能测试运行脚本"
echo "=================================="

# 检查Python环境
if ! command -v python3 &> /dev/null; then
    echo "❌ Python3 未安装"
    exit 1
fi

# 检查是否在正确的目录
if [ ! -f "concurrent_test.py" ]; then
    echo "❌ 请在backend目录下运行此脚本"
    exit 1
fi

# 检查后端服务是否运行
echo "🔍 检查后端服务状态..."
if curl -s http://localhost:8000/health > /dev/null; then
    echo "✅ 后端服务运行正常"
else
    echo "❌ 后端服务未运行，请先启动后端服务："
    echo " cd backend && conda activate test & python3 -m uvicorn app.main:app --host 0.0.0.0 --port 8000"
    exit 1
fi

# 安装依赖
echo "📦 检查并安装依赖..."
python3 -m pip install aiohttp --quiet

# 运行测试
echo "🚀 开始运行并发测试..."
echo ""
python3 concurrent_test.py

echo ""
echo "🏁 测试完成！"