#!/bin/bash
# 自动复制Monaco Editor文件到shared目录
# 用于支持离线环境下的Monaco Editor加载

set -e

# 颜色输出
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
NC='\033[0m'

echo -e "${GREEN}📦 开始复制Monaco Editor文件...${NC}"

# 检查是否在项目根目录
if [ ! -f "package.json" ] && [ ! -d "ui-front" ]; then
    echo -e "${RED}❌ 错误: 请在项目根目录执行此脚本${NC}"
    exit 1
fi

# 源目录和目标目录
SOURCE_UI="ui-front/node_modules/monaco-editor/min/vs"
SOURCE_PPT="ppt-front/node_modules/monaco-editor/min/vs"
TARGET="shared/public/monaco-editor/vs"

# 检查源目录是否存在
if [ ! -d "$SOURCE_UI" ] && [ ! -d "$SOURCE_PPT" ]; then
    echo -e "${RED}❌ 错误: Monaco Editor源文件不存在${NC}"
    echo -e "${YELLOW}请先运行: cd ui-front && npm install${NC}"
    exit 1
fi

# 选择源目录（优先使用ui-front）
if [ -d "$SOURCE_UI" ]; then
    SOURCE="$SOURCE_UI"
    echo -e "${GREEN}✓ 使用UI前端的Monaco Editor文件${NC}"
elif [ -d "$SOURCE_PPT" ]; then
    SOURCE="$SOURCE_PPT"
    echo -e "${GREEN}✓ 使用PPT前端的Monaco Editor文件${NC}"
fi

# 创建目标目录
echo -e "${GREEN}📁 创建目标目录: $TARGET${NC}"
mkdir -p "$TARGET"

# 复制文件
echo -e "${GREEN}📋 复制Monaco Editor文件...${NC}"
cp -r "$SOURCE"/* "$TARGET/"

# 检查复制结果
if [ -f "$TARGET/loader.js" ]; then
    echo -e "${GREEN}✅ Monaco Editor文件复制成功！${NC}"
    echo ""
    echo -e "${GREEN}📊 文件统计:${NC}"
    echo -e "  目标位置: $TARGET"
    echo -e "  文件数量: $(find "$TARGET" -type f | wc -l | tr -d ' ')"
    echo -e "  目录大小: $(du -sh "$TARGET" | cut -f1)"
    echo ""
    echo -e "${GREEN}🎉 Monaco Editor离线化准备完成！${NC}"
    echo -e "${YELLOW}💡 提示: 现在可以在离线环境下使用Monaco Editor了${NC}"
else
    echo -e "${RED}❌ 复制失败: loader.js文件不存在${NC}"
    exit 1
fi

