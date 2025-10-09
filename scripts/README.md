# Scripts 使用说明

本目录包含项目维护和管理的实用脚本。

---

## 📋 脚本列表

### `copy-monaco.sh` - Monaco Editor文件复制工具

**用途**: 从Docker容器或node_modules复制Monaco Editor文件到项目中

**何时使用**:
- ✅ **升级Monaco Editor版本** - 升级npm包后需要更新本地文件
- ✅ **文件损坏或删除** - 恢复Monaco Editor文件
- ❌ **日常开发** - 不需要，文件已在git仓库中
- ❌ **首次clone项目** - 不需要，文件已包含在代码中
- ❌ **npm install时** - 不需要，已移除postinstall钩子

---

## 🚀 使用方法

### 基本用法

```bash
# 在项目根目录执行
bash scripts/copy-monaco.sh
```

### 升级Monaco Editor完整流程

```bash
# 1. 升级npm包
cd ui-front
npm install monaco-editor@latest @monaco-editor/react@latest

# 2. 返回项目根目录
cd ..

# 3. 复制新版本文件
bash scripts/copy-monaco.sh

# 4. 验证文件
ls -lh shared/public/monaco-editor/vs/loader.js

# 5. 提交更新
git add shared/public/monaco-editor/
git commit -m "chore: 升级Monaco Editor到最新版本"
```

### 修复损坏的Monaco文件

```bash
# 1. 删除旧文件
rm -rf shared/public/monaco-editor/

# 2. 重新复制
bash scripts/copy-monaco.sh

# 3. 验证
ls -lh shared/public/monaco-editor/vs/
```

---

## 📊 脚本功能

### `copy-monaco.sh` 详细说明

**功能特性**:
- ✅ 自动检测Monaco Editor源文件位置
- ✅ 支持从UI前端或PPT前端的node_modules复制
- ✅ 完整的错误检查和状态反馈
- ✅ 彩色输出，易于阅读
- ✅ 文件统计和大小显示

**源文件位置**（按优先级）:
1. `ui-front/node_modules/monaco-editor/min/vs/`
2. `ppt-front/node_modules/monaco-editor/min/vs/`

**目标位置**:
- `shared/public/monaco-editor/vs/`

**输出示例**:
```
📦 开始复制Monaco Editor文件...
✓ 使用UI前端的Monaco Editor文件
📁 创建目标目录: shared/public/monaco-editor/vs
📋 复制Monaco Editor文件...
✅ Monaco Editor文件复制成功！

📊 文件统计:
  目标位置: shared/public/monaco-editor/vs
  文件数量: 110
  目录大小: 13M

🎉 Monaco Editor离线化准备完成！
💡 提示: 现在可以在离线环境下使用Monaco Editor了
```

---

## ⚠️ 注意事项

### 1. 执行前提条件
- 确保已运行 `npm install` 安装依赖
- 确保Docker容器正在运行（如果从容器复制）
- 在项目根目录执行脚本

### 2. Git管理
- Monaco文件已包含在git仓库中
- 升级后需要提交更新的文件
- 文件大小约13MB，会增加仓库体积

### 3. 版本一致性
- 确保ui-front和ppt-front使用相同版本的monaco-editor
- 升级时同时更新两个前端的package.json

---

## 🔍 故障排查

### 问题1: "Monaco Editor源文件不存在"

**原因**: node_modules中没有monaco-editor

**解决方案**:
```bash
cd ui-front
npm install
cd ..
bash scripts/copy-monaco.sh
```

### 问题2: "复制失败: loader.js文件不存在"

**原因**: 复制过程中断或源文件损坏

**解决方案**:
```bash
# 清理并重新安装
cd ui-front
rm -rf node_modules
npm install
cd ..
bash scripts/copy-monaco.sh
```

### 问题3: 权限错误

**原因**: 脚本没有执行权限

**解决方案**:
```bash
chmod +x scripts/copy-monaco.sh
bash scripts/copy-monaco.sh
```

---

## 📚 相关文档

- **CHANGELOG.md** - 查看v1.1.0版本的Monaco离线化详细说明
- **ui-front/lib/monaco-config.ts** - Monaco配置模块
- **ppt-front/lib/monaco-config.ts** - Monaco配置模块

---

## 💡 最佳实践

### 开发流程
1. ✅ Clone项目后直接使用，无需执行脚本
2. ✅ 日常开发无需关注Monaco文件
3. ✅ 仅在升级Monaco时执行脚本

### 升级流程
1. ✅ 先升级npm包
2. ✅ 再执行复制脚本
3. ✅ 测试验证功能
4. ✅ 提交git更新

### 团队协作
1. ✅ Monaco文件已在git中，团队成员无需手动复制
2. ✅ 升级Monaco时通知团队成员
3. ✅ 在PR中说明Monaco版本变更

---

## 🎯 总结

**记住**: 
- 📦 Monaco文件已在git仓库中
- 🚫 不需要每次npm install时复制
- ✅ 仅在升级或修复时手动执行
- 🎉 大多数情况下你不需要使用这个脚本！

