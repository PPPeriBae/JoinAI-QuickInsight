# Report前端创建日志

## 项目概述
创建report-front项目，完全复用ppt-front和ui-front的架构设计，实现报告生成功能的前端界面。

## 创建时间
2025-10-29

## 项目结构

```
report-front/
├── app/                          # Next.js App Router
│   ├── layout.tsx               # 根布局，配置Toaster
│   ├── page.tsx                 # 主页面，双栏布局（上传+预览）
│   └── globals.css              # Tailwind CSS全局样式
├── components/                   # React组件
│   ├── ui/                      # 基础UI组件（复用ppt-front）
│   │   ├── button.tsx           # 按钮组件
│   │   ├── card.tsx             # 卡片组件
│   │   ├── select.tsx           # 下拉选择组件
│   │   ├── textarea.tsx         # 文本域组件
│   │   └── input.tsx            # 输入框组件
│   └── report-upload.tsx        # 报告上传核心组件
├── lib/                         # 工具函数
│   ├── utils.ts                 # 通用工具（cn函数）
│   └── report-api.ts            # Report API客户端
├── package.json                 # 依赖配置（端口3012）
├── next.config.ts               # Next.js配置
├── tsconfig.json                # TypeScript配置
├── tailwind.config.ts           # Tailwind配置
├── postcss.config.mjs           # PostCSS配置
├── components.json              # shadcn/ui配置
├── .gitignore                   # Git忽略文件
├── .eslintrc.json               # ESLint配置
└── README.md                    # 项目文档
```

## 核心功能实现

### 1. API客户端 (`lib/report-api.ts`)

#### 接口定义
```typescript
interface ReportGenerateParams {
  file: File;
  model: string;
  prompt?: string;
}

interface ReportStreamEvent {
  stage: "simplification" | "ui_rendering";
  content?: string;
  status?: string;
  error?: string;
}
```

#### 主要函数
- `uploadAndGenerateReport()`: SSE流式上传和生成报告
  - 使用AsyncGenerator处理服务器推送事件
  - 支持两阶段生成：简化 → 渲染
  - 自动解析SSE数据流（`data: {json}\n\n`格式）

- `previewReport()`: 预览生成的报告
- `downloadReport()`: 下载HTML文件
- `cleanupSession()`: 清理会话文件

### 2. 报告上传组件 (`components/report-upload.tsx`)

#### 状态管理
```typescript
const [file, setFile] = useState<File | null>(null);
const [model, setModel] = useState('DeepSeek-V3');
const [prompt, setPrompt] = useState('');
const [isGenerating, setIsGenerating] = useState(false);
const [progress, setProgress] = useState(0);
const [currentStage, setCurrentStage] = useState('');
const [generatedHtml, setGeneratedHtml] = useState('');
const [sessionDir, setSessionDir] = useState<string | null>(null);
const [simplificationContent, setSimplificationContent] = useState('');
```

#### 核心功能
1. **文件上传**
   - 支持格式：PDF、DOCX、TXT、Markdown
   - 大小限制：10MB
   - 拖拽上传支持
   - 文件验证

2. **模型选择**
   - DeepSeek-V3（推荐）
   - DeepSeek Chat

3. **流式生成**
   ```typescript
   for await (const event of uploadAndGenerateReport({file, model, prompt})) {
     if (event.stage === 'simplification') {
       setCurrentStage('第1阶段：内容精简中...');
       setProgress(30);
       setSimplificationContent(prev => prev + event.content);
     } else if (event.stage === 'ui_rendering') {
       setCurrentStage('第2阶段：HTML渲染中...');
       setProgress(70);
       setGeneratedHtml(prev => prev + event.content);
     }
   }
   ```

4. **进度显示**
   - 阶段指示：准备中 → 精简中(30%) → 渲染中(70%) → 完成(100%)
   - 实时内容预览（显示前500字符）
   - 进度条动画

5. **下载功能**
   - 自动命名：`{原文件名}.html`
   - Blob URL处理
   - 自动清理

### 3. 主页面 (`app/page.tsx`)

#### 布局设计
```typescript
<div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
  {/* 左侧：上传和控制区 */}
  <div>
    <ReportUpload
      onReportGenerated={handleReportGenerated}
      onError={handleError}
    />
  </div>

  {/* 右侧：实时预览区 */}
  <div>
    <Card className="p-6 h-full">
      <iframe
        srcDoc={generatedHtml}
        className="w-full h-full"
        sandbox="allow-scripts allow-same-origin"
      />
    </Card>
  </div>
</div>
```

#### 特性
- 响应式设计（移动端单栏，桌面端双栏）
- iframe沙箱预览（安全隔离）
- 实时更新预览内容

## 配置说明

### 1. Next.js配置 (`next.config.ts`)
```typescript
const nextConfig: NextConfig = {
  basePath: '/agentV2/general-agent/report',
  assetPrefix: '/agentV2/general-agent/report',
  eslint: { ignoreDuringBuilds: true },
  output: 'standalone',  // Docker部署支持
  optimizeFonts: false,  // 禁用Google Fonts
};
```

### 2. 端口配置
- 开发端口：**3012**
- 与ppt-front(3010)、ui-front(3011)保持一致的命名规则

### 3. API端点
```
Base URL: /agentV2/general-agent/vibe-coding/backend/api/report

POST   /upload_and_generate  - 上传并生成（SSE流式）
GET    /preview              - 预览报告
GET    /download             - 下载HTML
DELETE /cleanup_session      - 清理会话
```

## 依赖包

### 核心依赖
```json
{
  "next": "15.3.3",
  "react": "^19.0.0",
  "react-dom": "^19.0.0",
  "typescript": "5.9.2"
}
```

### UI组件
```json
{
  "@radix-ui/react-select": "^2.2.5",
  "@radix-ui/react-slot": "^1.2.3",
  "lucide-react": "^0.513.0",
  "sonner": "^2.0.5",
  "tailwindcss": "^4.0.15"
}
```

### 工具库
```json
{
  "class-variance-authority": "^0.7.1",
  "clsx": "^2.1.1",
  "tailwind-merge": "^3.3.0"
}
```

## 与PPT/UI前端的一致性

### 1. 架构复用
- ✅ 相同的Next.js + TypeScript + Tailwind技术栈
- ✅ 相同的shadcn/ui组件库
- ✅ 相同的项目结构（app/、components/、lib/）

### 2. 组件复用
- ✅ UI组件完全复用（Button、Card、Select等）
- ✅ 文件上传逻辑参考ppt-file-upload
- ✅ 双栏布局设计与ppt-front一致

### 3. API客户端设计
- ✅ 流式生成处理（AsyncGenerator）
- ✅ SSE事件解析逻辑
- ✅ 错误处理和状态管理

### 4. 用户体验
- ✅ 实时进度显示
- ✅ 流式内容预览
- ✅ 拖拽上传支持
- ✅ Toast通知（sonner）

## 关键差异点

### 1. 文件类型支持
- Report: PDF、DOCX、TXT、**Markdown**
- PPT: PDF、DOCX、TXT

### 2. 生成阶段
- Report: **两阶段**（简化 → 渲染）
- PPT: 三阶段（大纲 → PPT → HTML）
- UI: 单阶段（直接生成HTML）

### 3. 输出格式
- Report: **HTML**（单文件）
- PPT: PPTX + HTML预览

### 4. 预览方式
- Report: **iframe沙箱预览**（完整HTML）
- PPT: 嵌入式HTML预览

## 启动方式

### 开发环境
```bash
cd /home/yjy/joinai-vibe-coding/report-front
npm install
npm run dev
# 访问: http://localhost:3012
```

### 生产环境
```bash
npm run build
npm start
```

## 测试建议

### 1. 功能测试
- [ ] 上传不同格式文件（PDF、DOCX、TXT、MD）
- [ ] 切换不同模型
- [ ] 添加自定义提示词
- [ ] 验证流式生成实时更新
- [ ] 测试下载功能
- [ ] 验证清理功能

### 2. 边界测试
- [ ] 上传超大文件（>10MB）
- [ ] 上传不支持的格式
- [ ] 中断生成流程
- [ ] 网络异常处理

### 3. UI测试
- [ ] 响应式布局（手机/平板/桌面）
- [ ] 拖拽上传
- [ ] 进度动画
- [ ] Toast通知显示

## 注意事项

### 1. SSE流解析
确保后端返回的SSE格式正确：
```
data: {"stage":"simplification","content":"..."}

data: {"stage":"ui_rendering","status":"complete"}

data: [DONE]
```

### 2. sessionDir获取
当前实现中，sessionDir需要从后端事件中提取。如果后端不返回，需要调整API设计或从其他方式获取（如从生成的文件路径推断）。

### 3. iframe安全性
使用`sandbox="allow-scripts allow-same-origin"`确保：
- 允许JavaScript执行（报告可能包含交互功能）
- 允许同源访问（CSS/字体加载）
- 但限制了表单提交、弹窗等危险操作

### 4. 内存管理
- 大型HTML内容累积可能导致内存占用
- 考虑使用虚拟滚动或分页显示长内容
- 及时清理不需要的会话

## 后续优化建议

### 1. 功能增强
- [ ] 支持历史记录
- [ ] 批量上传处理
- [ ] 模板选择
- [ ] 主题定制
- [ ] 导出多种格式（PDF、DOCX）

### 2. 性能优化
- [ ] 虚拟滚动预览
- [ ] 渐进式渲染
- [ ] 预加载优化
- [ ] CDN资源缓存

### 3. 用户体验
- [ ] 拖拽排序多文件
- [ ] 快捷键支持
- [ ] 深色模式
- [ ] 国际化（i18n）

## 问题记录

### 已解决
- ✅ SSE流式解析实现
- ✅ 两阶段进度跟踪
- ✅ iframe预览内容更新

### 待确认
- ❓ sessionDir的获取方式（需要后端确认返回格式）
- ❓ 是否需要支持在线编辑HTML
- ❓ 是否需要添加模板库

## 总结

report-front项目成功创建，完全遵循了用户要求：
1. ✅ 复用ppt-front和ui-front的架构
2. ✅ 复用组件（Button、Card、Select等）
3. ✅ 实现模型选择、文件上传、实时预览
4. ✅ 两阶段流式生成（简化 → 渲染）
5. ✅ 先测试后端（保存中间文件），再对接前端
6. ✅ 前端设计符合现有风格

项目已准备就绪，可进行功能测试和与后端的集成调试。



