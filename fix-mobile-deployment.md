# Mobile 前端部署问题修复方案

## 问题诊断结果

**根本原因**: 容器以开发模式运行，而非生产模式
- 当前镜像: `joinai-quickinsight:amd64-v0109` (开发镜像)
- 应使用镜像: `joinai-quickinsight:amd64-v0112-static` (生产镜像)
- 当前环境: `NODE_ENV=development` (Vite 开发服务器)
- 应设置为: `NODE_ENV=production` (Nginx 静态服务)

## 解决步骤

### 步骤 1: 停止当前容器

```bash
cd /Users/gugu/Desktop/work/AICoding/JoinAI-QuickInsight
./deploy-offline.sh stop-mobile-front
```

### 步骤 2: 修改 .env 文件

将 `.env` 文件中的 `NODE_ENV` 改为 `production`:

```bash
# 编辑 .env 文件
# 将 NODE_ENV=development 改为 NODE_ENV=production
```

或者直接执行（备份后修改）：

```bash
cp .env .env.backup
sed -i '' 's/NODE_ENV=development/NODE_ENV=production/' .env
```

### 步骤 3: 使用生产模式重新部署

```bash
# 方式 1: 使用 prod-mobile-front 命令（推荐）
./deploy-offline.sh prod-mobile-front

# 方式 2: 如果修改了 .env，可以使用
./deploy-offline.sh start-mobile-front
```

### 步骤 4: 验证部署

```bash
# 检查容器状态
docker ps | grep joinai-quickinsight-frontend

# 查看容器使用的镜像（应该是 amd64-v0112-static）
docker inspect joinai-quickinsight-frontend --format '{{.Config.Image}}'

# 查看容器环境变量（应该是 production）
docker inspect joinai-quickinsight-frontend --format '{{range .Config.Env}}{{println .}}{{end}}' | grep NODE_ENV

# 查看容器进程（应该是 nginx，而不是 vite）
docker exec joinai-quickinsight-frontend ps aux | grep -E 'nginx|vite'
```

预期输出：
- 镜像: `joinai-quickinsight:amd64-v0112-static`
- 环境: `NODE_ENV=production`
- 进程: `nginx` (master + worker processes)

### 步骤 5: 测试访问

在移动设备上访问：
```
https://tj.moazq.chinamobile.com/joinai/vibe-coding/quick-insight/?ticket=<YOUR_TICKET>
```

## 额外优化：Nginx 配置调优

如果问题依然存在，可以优化物理机 B 的 Nginx 配置，增加缓冲区大小：

```nginx
location ^~ /joinai/vibe-coding/quick-insight/ {
  proxy_pass http://10.188.33.201:8090;
  proxy_http_version 1.1;
  proxy_set_header Host $host;
  proxy_set_header X-Real-IP $remote_addr;
  proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
  proxy_set_header X-Forwarded-Proto $scheme;

  # 增加缓冲区大小，防止大文件写入临时文件
  proxy_buffer_size 128k;           # 从 64k 增加到 128k
  proxy_buffers 64 128k;            # 从 32*64k 增加到 64*128k
  proxy_busy_buffers_size 256k;     # 从 128k 增加到 256k
  proxy_temp_file_write_size 128k;  # 从 64k 增加到 128k

  # 添加 gzip 压缩支持（如果上游没有压缩）
  gzip on;
  gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
  gzip_min_length 1000;

  # ========== 静态资源缓存：减少重复请求 ==========
  # 仅缓存成功响应，避免缓存错误页面
  proxy_cache_valid 200 304 1h;      # HTML/CSS/JS 缓存 1 小时
  proxy_cache_bypass $http_pragma $http_authorization;
  proxy_no_cache $http_pragma $http_authorization;

  # ========== 错误处理：避免上游错误导致白屏 ==========
  proxy_intercept_errors off;        # 不拦截上游错误，让前端处理

  # Vite HMR WebSocket 支持（如果使用开发模式，生产环境可注释）
  # proxy_set_header Upgrade $http_upgrade;
  # proxy_set_header Connection "upgrade";
}
```

## 验证清单

- [ ] 容器镜像为 `amd64-v0112-static`（生产镜像）
- [ ] 容器环境变量 `NODE_ENV=production`
- [ ] 容器运行 nginx 进程，而非 vite
- [ ] 页面能稳定加载，无 "script error"
- [ ] Nginx error 日志无 "buffered to temporary file" 警告
- [ ] 移动端访问流畅，无间歇性白屏

## 预期效果

生产模式部署后：
- ✅ JS 文件已压缩优化，体积更小
- ✅ Nginx 直接服务静态文件，性能更好
- ✅ 无 Vite 代理层，减少 socket hang up 错误
- ✅ 移动网络下更稳定，加载速度更快
- ✅ 生产级别的缓存策略和压缩
