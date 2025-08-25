# PPT 服务系统

## 项目概述
这是一个基于大语言模型的PPT自动生成服务，支持上传文档（PDF、DOCX、TXT）、自动生成大纲、生成完整PPT，并提供下载功能。系统采用前后端分离架构，前端使用Next.js构建，后端提供RESTful API接口。

## 技术栈
- **前端**: Next.js, React, TypeScript, Tailwind CSS
- **后端**: Node.js, Express
- **核心功能**: 文档解析、大语言模型交互、PPT生成与转换

## 项目结构
```
ppt-service/
├── app/                 # Next.js应用目录
├── assets/              # 静态资源
├── components/          # React组件
├── docker/              # Docker相关配置
├── hooks/               # 自定义Hooks
├── lib/                 # 工具函数和API客户端
├── public/              # 公共资源
├── types/               # 类型定义
└── ...
```

## 快速开始

### 环境要求
- Node.js 18+ 
- npm 9+ 或 yarn

### 安装依赖
```bash
# 克隆仓库
git clone https://github.com/oosk-hu/joinai-vibe-coding.git
cd joinai-vibe-coding/ppt-service

# 安装依赖
npm install
```

### 启动开发服务器
```bash
# 使用脚本启动
./start-frontend.sh

# 或直接使用npm命令
npm run dev
```

### 浏览器访问前端
`http://localhost:3011/agentV2/general-agent/ppt/`

### 构建生产版本
```bash
npm run build
npm run start
```



## 主要功能
1. **文件上传**: 支持PDF、DOCX、TXT格式文件上传
2. **大纲生成**: 基于文档内容自动生成PPT大纲
3. **PPT生成**: 根据大纲生成完整的PPT演示文稿
4. **PPT下载**: 将生成的PPT转换为PPTX格式下载
5. **会话管理**: 清理临时文件和会话数据

## API 接口文档
详细API接口说明请参考 [README_PPT.md](README_PPT.md)

## 部署说明
### 本地开发环境
使用本项目提供的 `start-frontend.sh` 脚本可以快速启动前端开发服务器。


## 目前存在问题
1、ppt宽度超出预览宽度 
2、生成ppt时预览不自动向下滑动 
3、缺少预览背景样式 
4、重置按钮问题 