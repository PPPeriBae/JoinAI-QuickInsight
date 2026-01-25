# Mobile 前端 Bundle 优化指南

## 当前问题
- Bundle 大小: 3.6MB (太大！)
- 主要文件: index.js (1.7MB) + index-legacy.js (1.7MB)
- 目标: 减少到 < 1MB

## 快速优化（3步）

### 步骤 1: 替换配置文件

```bash
cd mobile-frontend
cp vite.config.ts vite.config.ts.backup
cp vite.config.optimized.ts vite.config.ts
```

### 步骤 2: 移除生产环境不需要的依赖

编辑 `index.tsx` 或主入口文件，条件导入 vconsole：

```typescript
// 只在开发环境加载 vconsole
if (import.meta.env.DEV) {
  import('vconsole').then(({ default: VConsole }) => {
    new VConsole();
  });
}
```

### 步骤 3: 重新构建

```bash
# 本地构建测试
npm run build

# 查看构建产物大小
ls -lh dist/assets/*.js

# 构建新的 Docker 镜像
cd ..
./deploy-offline.sh stop-mobile-front
docker build -t joinai-quickinsight:amd64-v0114-static mobile-frontend
```

## 预期效果

优化后的 bundle 结构：
```
react-vendor-[hash].js      ~150KB  (React 核心)
markdown-[hash].js           ~200KB  (Markdown 渲染)
syntax-highlighter-[hash].js ~400KB  (代码高亮)
icons-[hash].js              ~100KB  (图标库)
utils-[hash].js              ~80KB   (工具库)
index-[hash].js              ~200KB  (业务代码)
-------------------------------------------
总计                         ~1.1MB  (减少 70%)
```

## 进一步优化（可选）

### 1. 按需导入图标

**当前（全量导入）：**
```typescript
import { FiSend, FiUser } from 'react-icons/fi';
```

**优化后（按需导入）：**
```typescript
import FiSend from 'react-icons/fi/FiSend';
import FiUser from 'react-icons/fi/FiUser';
```

### 2. 优化 react-syntax-highlighter

只导入需要的语言：

```typescript
// 不要这样（全量导入）
import SyntaxHighlighter from 'react-syntax-highlighter';

// 应该这样（按需导入）
import { Prism as SyntaxHighlighter } from 'react-syntax-highlighter';
import { oneDark } from 'react-syntax-highlighter/dist/esm/styles/prism';

// 只注册需要的语言
import javascript from 'react-syntax-highlighter/dist/esm/languages/prism/javascript';
import python from 'react-syntax-highlighter/dist/esm/languages/prism/python';
SyntaxHighlighter.registerLanguage('javascript', javascript);
SyntaxHighlighter.registerLanguage('python', python);
```

### 3. 移除 jQuery（如果不需要）

检查代码中是否使用了 jQuery，如果没有：

```bash
npm uninstall jquery
```

## 验证优化效果

```bash
# 1. 构建
npm run build

# 2. 查看 bundle 大小
du -sh dist/assets/

# 3. 详细分析
ls -lh dist/assets/*.js | awk '{print $5, $9}'

# 4. 部署测试
cd ..
./deploy-offline.sh prod-mobile-front
bash diagnose-mobile.sh
```

## 监控指标

- [ ] Bundle 总大小 < 1.5MB
- [ ] 最大单文件 < 500KB
- [ ] 首屏加载时间 < 3秒（4G网络）
- [ ] Nginx 无 "buffered to temporary file" 警告
