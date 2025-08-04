# 持久卷部署和日志管理详细指南

## 📋 问题解答

### 1. 日志文件的确切存储路径

基于我们的生产环境Docker配置，日志文件存储在以下路径：

#### 容器内部路径：
```bash
# 主要应用日志目录
/usr/src/app/logs/          # 应用日志主目录
├── app.log                 # 应用主日志
├── error.log               # 错误日志
├── access.log              # 访问日志 (如果配置)
└── debug.log               # 调试日志 (开发模式)

# 系统日志目录 (备用)
/var/log/app/               # 系统级日志目录
├── app.log                 # 应用日志副本
└── error.log               # 错误日志副本

# 进程输出 (Docker管理)
/proc/1/fd/1                # 标准输出 (stdout)
/proc/1/fd/2                # 标准错误 (stderr)
```

#### 宿主机映射路径：
```bash
# 当前配置的挂载点
./logs/                     # 宿主机日志目录
├── app.log                 # 映射到容器内 /usr/src/app/logs/app.log
├── error.log               # 映射到容器内 /usr/src/app/logs/error.log
└── ...                     # 其他日志文件
```

### 2. 持久卷挂载下的日志写入确认

**✅ 是的，日志文件会正确写入到容器内的指定路径**

原因：
1. **Dockerfile.prod** 中已创建了日志目录：
   ```dockerfile
   RUN mkdir -p /usr/src/app/logs /var/log/app && \
       chown -R nextjs:nodejs /usr/src/app /var/log/app
   ```

2. **prod-docker.sh** 中配置了卷挂载：
   ```bash
   -v "${CURRENT_DIR}/logs:/usr/src/app/logs"
   -v "${CURRENT_DIR}/logs:/var/log/app"
   ```

3. **权限设置正确**：容器内的 `nextjs` 用户有写入权限

### 3. 所有可能包含应用日志的路径

```bash
# 应用级日志
/usr/src/app/logs/          # 主要日志目录 ⭐
/var/log/app/               # 备用日志目录
/usr/src/app/.next/         # Next.js构建日志
/tmp/                       # 临时日志文件

# 系统级日志
/var/log/                   # 系统日志目录
/proc/1/fd/                 # 进程文件描述符

# Docker管理的日志
# (通过 docker logs 命令查看)
```

## 🚀 持久卷部署解决方案

### 方案1: 代码和日志分离的持久卷部署

#### 创建持久卷部署Dockerfile
```dockerfile
# Dockerfile.persistent
FROM node:20-alpine

# 安装必要的系统工具
RUN apk add --no-cache \
    curl \
    tini \
    git \
    && rm -rf /var/cache/apk/*

# 创建非root用户
RUN addgroup -g 1001 -S nodejs && \
    adduser -S nextjs -u 1001

# 设置工作目录
WORKDIR /usr/src/app

# 创建必要的目录并设置权限
RUN mkdir -p /usr/src/app/logs /var/log/app /usr/src/app/node_modules && \
    chown -R nextjs:nodejs /usr/src/app /var/log/app

# 切换到非root用户
USER nextjs

# 暴露端口
EXPOSE 3010

# 设置环境变量
ENV NODE_ENV=production
ENV PORT=3010
ENV HOSTNAME="0.0.0.0"

# 健康检查
HEALTHCHECK --interval=30s --timeout=10s --start-period=5s --retries=3 \
    CMD curl -f http://localhost:3010/api/health || exit 1

# 使用tini作为init进程
ENTRYPOINT ["/sbin/tini", "--"]

# 启动脚本 (将在持久卷中)
CMD ["sh", "-c", "cd /usr/src/app && npm install --production && npm run build && npm start"]
```

#### 创建持久卷部署脚本
```bash
#!/bin/bash
# persistent-deploy.sh

set -e

# 颜色定义
RED='\033[0;31m'
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
BLUE='\033[0;34m'
NC='\033[0m'

echo -e "${GREEN}🚀 启动持久卷部署环境...${NC}"

# 检查Docker是否运行
if ! docker info > /dev/null 2>&1; then
    echo -e "${RED}❌ Docker daemon未运行${NC}"
    exit 1
fi

# 停止现有容器
if docker ps -a --format '{{.Names}}' | grep -q "joinai-persistent"; then
    echo -e "${YELLOW}🔄 停止现有容器...${NC}"
    docker stop joinai-persistent > /dev/null 2>&1 || true
    docker rm joinai-persistent > /dev/null 2>&1 || true
fi

# 创建必要的目录
echo -e "${BLUE}📁 创建目录结构...${NC}"
mkdir -p ./logs
mkdir -p ./persistent-data
chmod 755 ./logs ./persistent-data

# 构建持久卷镜像
echo -e "${YELLOW}🔨 构建持久卷镜像...${NC}"
docker build -f Dockerfile.persistent -t joinai-vibe-coding:persistent . || {
    echo -e "${RED}❌ 镜像构建失败${NC}"
    exit 1
}

# 获取当前目录的绝对路径
CURRENT_DIR=$(pwd)

echo -e "${GREEN}📁 挂载点配置:${NC}"
echo -e "  代码目录: ${CURRENT_DIR} -> /usr/src/app"
echo -e "  日志目录: ${CURRENT_DIR}/logs -> /usr/src/app/logs"
echo -e "  数据目录: ${CURRENT_DIR}/persistent-data -> /var/lib/app"

# 启动持久卷容器
echo -e "${BLUE}🚀 启动持久卷容器...${NC}"
docker run -d \
    --name joinai-persistent \
    -p 3010:3010 \
    -v "${CURRENT_DIR}:/usr/src/app" \
    -v "${CURRENT_DIR}/logs:/usr/src/app/logs" \
    -v "${CURRENT_DIR}/persistent-data:/var/lib/app" \
    -v /usr/src/app/node_modules \
    -e NODE_ENV=production \
    -e CUSTOM_BASE_URL=https://your-api-endpoint.com/v1 \
    -e CUSTOM_API_KEY=your-api-key-here \
    -e CUSTOM_MODEL_NAME=your-model-name \
    --restart=unless-stopped \
    --log-driver=json-file \
    --log-opt max-size=100m \
    --log-opt max-file=3 \
    --memory=2g \
    --cpus=2.0 \
    joinai-vibe-coding:persistent

# 等待容器启动
echo -e "${YELLOW}⏳ 等待容器启动...${NC}"
sleep 10

# 检查容器状态
if docker ps --format '{{.Names}}\t{{.Status}}' | grep -q "joinai-persistent.*Up"; then
    echo -e "${GREEN}✅ 持久卷部署成功！${NC}"
    echo -e "${GREEN}🌐 访问地址: http://localhost:3010${NC}"
else
    echo -e "${RED}❌ 容器启动失败${NC}"
    docker logs joinai-persistent
    exit 1
fi

echo ""
echo -e "${GREEN}🔧 持久卷管理命令:${NC}"
echo -e "  进入容器: ${YELLOW}docker exec -it joinai-persistent sh${NC}"
echo -e "  查看日志: ${YELLOW}docker exec -it joinai-persistent tail -f /usr/src/app/logs/app.log${NC}"
echo -e "  容器内日志: ${YELLOW}docker exec -it joinai-persistent ls -la /usr/src/app/logs/${NC}"
echo -e "  宿主机日志: ${YELLOW}ls -la ./logs/${NC}"
echo -e "  实时监控: ${YELLOW}./scripts/monitor-persistent.sh${NC}"
```

### 方案2: 使用Docker Compose的持久卷部署

#### docker-compose.persistent.yml
```yaml
version: '3.8'

services:
  app:
    build:
      context: .
      dockerfile: Dockerfile.persistent
    container_name: joinai-persistent
    ports:
      - "3010:3010"
    environment:
      - NODE_ENV=production
      - CUSTOM_BASE_URL=https://your-api-endpoint.com/v1
      - CUSTOM_API_KEY=your-api-key-here
      - CUSTOM_MODEL_NAME=your-model-name
    volumes:
      # 代码目录挂载 (持久卷)
      - .:/usr/src/app
      # 日志目录挂载
      - ./logs:/usr/src/app/logs
      # 数据目录挂载
      - ./persistent-data:/var/lib/app
      # node_modules 匿名卷 (避免覆盖)
      - /usr/src/app/node_modules
    restart: unless-stopped
    logging:
      driver: "json-file"
      options:
        max-size: "100m"
        max-file: "3"
    deploy:
      resources:
        limits:
          memory: 2G
          cpus: '2.0'
    healthcheck:
      test: ["CMD", "curl", "-f", "http://localhost:3010/api/health"]
      interval: 30s
      timeout: 10s
      retries: 3
      start_period: 40s

volumes:
  node_modules:
```

## 🔍 日志验证和测试

### 验证脚本
```bash
#!/bin/bash
# verify-persistent-logs.sh

echo "🔍 验证持久卷日志配置"
echo "======================"

CONTAINER_NAME="joinai-persistent"

# 检查容器是否运行
if ! docker ps --format '{{.Names}}' | grep -q "^${CONTAINER_NAME}$"; then
    echo "❌ 容器未运行"
    exit 1
fi

echo ""
echo "📁 容器内日志目录结构:"
docker exec "$CONTAINER_NAME" sh -c "ls -la /usr/src/app/logs/ 2>/dev/null || echo '目录不存在'"

echo ""
echo "📁 宿主机日志目录结构:"
ls -la ./logs/ 2>/dev/null || echo "目录不存在"

echo ""
echo "🔍 测试日志写入:"
# 在容器内创建测试日志
docker exec "$CONTAINER_NAME" sh -c "echo 'Test log entry at $(date)' >> /usr/src/app/logs/test.log"

# 检查宿主机是否能看到
if [ -f "./logs/test.log" ]; then
    echo "✅ 日志写入成功 - 宿主机可见"
    echo "最新内容: $(tail -1 ./logs/test.log)"
else
    echo "❌ 日志写入失败 - 宿主机不可见"
fi

echo ""
echo "📊 日志目录权限:"
docker exec "$CONTAINER_NAME" sh -c "ls -ld /usr/src/app/logs/"

echo ""
echo "👤 容器内用户信息:"
docker exec "$CONTAINER_NAME" sh -c "whoami && id"

echo ""
echo "🔧 进入容器查看日志的命令:"
echo "  docker exec -it $CONTAINER_NAME sh"
echo "  cd /usr/src/app/logs && ls -la"
echo "  tail -f /usr/src/app/logs/app.log"
```

## 📋 最佳实践建议

### 1. 目录结构建议
```
项目根目录/
├── logs/                   # 日志目录 (挂载到容器)
│   ├── app.log            # 应用主日志
│   ├── error.log          # 错误日志
│   └── access.log         # 访问日志
├── persistent-data/        # 持久数据目录
│   ├── uploads/           # 上传文件
│   └── cache/             # 缓存文件
├── Dockerfile.persistent   # 持久卷部署Dockerfile
├── persistent-deploy.sh    # 部署脚本
└── docker-compose.persistent.yml
```

### 2. 日志配置建议

#### 在Next.js应用中配置日志
```javascript
// lib/logger.js
const winston = require('winston');
const path = require('path');

// 确保日志目录存在
const logDir = '/usr/src/app/logs';

const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'info',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  defaultMeta: { service: 'joinai-vibe-coding' },
  transports: [
    // 控制台输出
    new winston.transports.Console({
      format: winston.format.combine(
        winston.format.colorize(),
        winston.format.simple()
      )
    }),

    // 文件输出 - 确保写入到挂载的日志目录
    new winston.transports.File({
      filename: path.join(logDir, 'error.log'),
      level: 'error',
      maxsize: 50 * 1024 * 1024, // 50MB
      maxFiles: 5
    }),
    new winston.transports.File({
      filename: path.join(logDir, 'app.log'),
      maxsize: 100 * 1024 * 1024, // 100MB
      maxFiles: 3
    })
  ]
});

module.exports = logger;
```

### 3. 容器内日志查看命令

```bash
# 进入容器
docker exec -it joinai-persistent sh

# 查看日志目录
ls -la /usr/src/app/logs/

# 实时查看应用日志
tail -f /usr/src/app/logs/app.log

# 查看错误日志
tail -f /usr/src/app/logs/error.log

# 查看最近的日志
tail -100 /usr/src/app/logs/app.log

# 搜索特定内容
grep "error" /usr/src/app/logs/app.log

# 查看进程输出
tail -f /proc/1/fd/1
```

## 🎯 总结

### ✅ 确认回答你的问题：

1. **日志文件确切路径**: `/usr/src/app/logs/` ✅
2. **持久卷下日志写入**: 会正确写入 ✅
3. **容器内直接查看**: 可以直接查看 ✅

### 📁 所有可能的日志路径：
- `/usr/src/app/logs/` (主要) ⭐
- `/var/log/app/` (备用)
- `/proc/1/fd/1` (stdout)
- `/proc/1/fd/2` (stderr)
- `/tmp/` (临时日志)

### 🚀 推荐使用：
- **持久卷部署脚本**: `persistent-deploy.sh`
- **Docker Compose**: `docker-compose.persistent.yml`
- **日志验证脚本**: `verify-persistent-logs.sh`

这种配置确保了代码和日志的完全分离，同时保持了日志的持久性和可访问性。
