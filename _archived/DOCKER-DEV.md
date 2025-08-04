# Docker开发环境使用指南

## 🎯 概述

这个项目提供了**代码与环境分离**的Docker开发方案，让你可以：
- 使用容器化的Node.js环境
- 本地代码修改实时同步到容器
- 避免每次代码修改都重新构建镜像
- 保持开发环境的一致性

## 🚀 快速开始

### 1. 启动开发环境

```bash
# 一键启动开发环境
./dev-docker.sh
```

这个脚本会：
- 检查Docker是否运行
- 构建开发镜像（如果不存在）
- 启动容器并挂载代码目录
- 配置端口映射和环境变量

### 2. 访问应用

启动成功后，访问：http://localhost:3010

### 3. 停止开发环境

```bash
# 停止并清理容器
./stop-docker.sh
```

## 📁 目录挂载说明

```
本地目录                    容器内目录
./                    →    /usr/src/app/
./node_modules        →    (使用容器内的node_modules)
./.next              →    (使用容器内的.next构建目录)
```

## 🔧 手动操作命令

### 构建开发镜像
```bash
docker build -f Dockerfile.dev -t joinai-vibe-coding:dev .
```

### 手动启动容器
```bash
docker run -d \
  --name joinai-dev \
  -p 3010:3010 \
  -v "$(pwd):/usr/src/app" \
  -v /usr/src/app/node_modules \
  -v /usr/src/app/.next \
  -e NODE_ENV=development \
  joinai-vibe-coding:dev
```

### 查看容器日志
```bash
docker logs -f joinai-dev
```

### 进入容器调试
```bash
docker exec -it joinai-dev sh
```

### 重启容器
```bash
docker restart joinai-dev
```

## 🔄 开发工作流程

1. **启动环境**：`./dev-docker.sh`
2. **编辑代码**：在本地使用你喜欢的编辑器
3. **实时预览**：代码修改自动同步，Next.js热重载生效
4. **调试问题**：`docker logs -f joinai-dev` 查看日志
5. **停止环境**：`./stop-docker.sh`

## 🌟 优势

### ✅ 代码与环境分离
- 本地代码修改立即生效
- 不需要重新构建镜像
- 保持Git工作流程不变

### ✅ 环境一致性
- 所有开发者使用相同的Node.js版本
- 统一的依赖版本
- 避免"在我机器上能跑"的问题

### ✅ 快速启动
- 镜像只需构建一次
- 后续启动只需几秒钟
- 支持热重载和实时预览

## 🔧 环境变量配置

编辑 `dev-docker.sh` 中的环境变量：

```bash
-e CUSTOM_BASE_URL=https://api.deepseek.com/v1 \
-e CUSTOM_API_KEY=your-real-api-key \
-e CUSTOM_MODEL_NAME=deepseek-chat \
-e MONGODB_URI=mongodb://your-mongodb-uri \
```

## 🐛 故障排除

### Docker daemon未运行
```bash
# macOS
open -a Docker

# Linux
sudo systemctl start docker
```

### 端口被占用
```bash
# 查看端口占用
lsof -i :3010

# 修改端口映射
docker run -p 3011:3010 ...
```

### 权限问题
```bash
# 确保脚本有执行权限
chmod +x dev-docker.sh stop-docker.sh
```

### 容器无法启动
```bash
# 查看详细错误信息
docker logs joinai-dev

# 重新构建镜像
docker build --no-cache -f Dockerfile.dev -t joinai-vibe-coding:dev .
```

## 📝 注意事项

1. **node_modules**: 使用容器内的node_modules，避免平台兼容性问题
2. **.next目录**: 构建文件存储在容器内，提高性能
3. **环境变量**: 在生产环境中使用真实的API密钥
4. **数据持久化**: 代码修改会保存到本地，容器重启不会丢失

## 🎯 下一步

现在你可以：
1. 修改代码并看到实时效果
2. 开发AI供应商切换功能
3. 测试不同的配置
4. 向原项目贡献代码

---

*Happy Coding! 🚀*
