# Mobile Frontend 上线部署注意事项

## 一、构建前准备

### 1.1 环境变量配置（构建时）

**注意**: 构建时不需要配置特殊的环境变量。所有配置都通过运行时环境变量注入（见下文）。

```bash
# 测试环境代理配置
BACKEND_API_URL=http://10.188.33.201:8079
SSO_API_URL=http://10.255.82.77:8080
MOA_BRIDGE=https://tj.moazq.chinamobile.com
<script src="https://tj.moazq.chinamobile.com/resource/cmcc/group/js/common/moaBridge.min.js"></script>

# 生产环境配置
BACKEND_API_URL=http://10.188.33.186:8079
SSO_API_URL=http://10.255.82.78:8080
MOA_BRIDGE=https://zj.moazq.chinamobile.com
<script src="https://zj.moazq.chinamobile.com/resource/cmcc/group/js/common/moaBridge.min.js"></script> 
```

### 1.2 Vite 构建配置检查

检查 [vite.config.ts](vite.config.ts) 中的关键配置：

```typescript
// 确认 base 路径与部署路径一致
base: '/joinai/vibe-coding/quick-insight/',

// 确认构建目标浏览器版本
build: {
  target: 'es2015',  // 支持 iOS 12+, Android 5+
  chunkSizeWarningLimit: 600,  // KB
}
```

---

## 二、运行时环境变量配置

### 2.1 必须配置的环境变量

这些环境变量在容器启动时通过 [docker-entrypoint.sh](docker-entrypoint.sh) 注入到 `config.js`：

```bash
# 环境标识（必填）
VITE_ENV=prod  # 或dev、 test（生产环境使用 prod，测试环境使用 test）

# SSO 认证配置（必填） 测试和生产环境一样
VITE_SSO_APP_ID=21940
VITE_SSO_CLIENT_ID=uni_3410_JoinAI-QuickInsight

# 测试环境 SSO 配置
VITE_SSO_URL_TEST=/bap/gw/rest/sso/common/ticket/auth/checkticket #ticket校验服务路径
VITE_TOKEN_URL_TEST=/bap/gw/aopoauth/oauth/token #access_token获取服务路径
VITE_SSO_CLIENT_SECRET_TEST=U2FsdGVkX19IqiwL3Qvv8LdlORuC8/ScHvrlDaM1hQs/LferDklgG #秘钥
VITE_SSO_APP_KEY_TEST=014608d8773b943e054f1aee8b298f34 

# 生产环境 SSO 配置
VITE_SSO_URL_PROD=https://prod-sso.example.com 
VITE_TOKEN_URL_PROD=https://prod-token.example.com
VITE_SSO_CLIENT_SECRET_PROD=your_prod_secret
VITE_SSO_APP_KEY_PROD=your_prod_app_key

# API 前缀 === 用于访问后端服务
VITE_API_PREFIX=/joinai/vibe-coding/quick-insight
```

### 2.2 Nginx 上游服务器配置

```bash
# 测试环境 
# 后端 API 地址（必填）
BACKEND_API_URL=http://容器名称:8079 
BACKEND_API_URL=http://joinai-v5-backend-offline:8079
# 或使用 IP:PORT
BACKEND_API_URL=http://10.188.33.201:8079
# SSO 服务地址（必填）
SSO_API_URL=http://sso-service:8080
# 或使用 IP:PORT
SSO_API_URL=http://10.255.82.77:8080

# 生产环境
# 后端 API 地址（必填）
BACKEND_API_URL=http://joinai-v5-backend-offline:8079
# 或使用 IP:PORT
BACKEND_API_URL=http://10.188.33.186:8079
# SSO 服务地址（必填）
SSO_API_URL=http://sso-service:8080
# 或使用 IP:PORT
SSO_API_URL=http://10.255.82.78:8080

```

**注意**:
- `docker-entrypoint.sh` 会自动提取 `host:port` 部分（去除 `http://` 前缀）
- 如果使用 Docker Compose，建议使用服务名（如 `backend-service`）
- 如果使用 Kubernetes，使用 Service DNS 名称

---

## 三、Nginx 配置

### 3.1 当前配置分析

查看 [nginx.conf](nginx.conf)，当前配置：

```nginx
# ✅ 已配置 SSE 流式响应支持
proxy_buffering off;           # 禁用缓冲
proxy_cache off;               # 禁用缓存
chunked_transfer_encoding on;  # 启用分块传输
proxy_read_timeout 3600s;      # 读取超时 1 小时
```

### 3.2 需要添加的生产环境配置

**建议在 [nginx.conf](nginx.conf) 中添加以下配置**：

#### 3.2.1 请求体大小限制

```nginx
http {
    # 客户端请求体最大大小（默认 1M，建议调整）
    client_max_body_size 50M;  # 根据业务需求调整（文件上传、大型请求）

    # 客户端请求头缓冲区大小
    client_header_buffer_size 4k;
    large_client_header_buffers 4 16k;
}
```

#### 3.2.2 连接和速率限制

```nginx
http {
    # 限制每个 IP 的并发连接数
    limit_conn_zone $binary_remote_addr zone=conn_limit:10m;

    # 限制每个 IP 的请求速率（每秒 10 个请求）
    limit_req_zone $binary_remote_addr zone=req_limit:10m rate=10r/s;

    server {
        # 应用连接限制（每个 IP 最多 20 个并发连接）
        limit_conn conn_limit 20;

        # 应用请求速率限制（允许突发 20 个请求）
        limit_req zone=req_limit burst=20 nodelay;
    }
}
```

#### 3.2.3 代理超时配置

```nginx
server {
    location /agentV2/ {
        proxy_pass http://backend;

        # 连接超时
        proxy_connect_timeout 60s;

        # 读取超时（SSE 需要长时间连接）
        proxy_read_timeout 3600s;  # ✅ 已配置

        # 发送超时
        proxy_send_timeout 60s;

        # 代理缓冲区大小
        proxy_buffer_size 4k;
        proxy_buffers 8 4k;
        proxy_busy_buffers_size 8k;
    }
}
```

#### 3.2.4 Gzip 压缩

```nginx
http {
    # 启用 Gzip 压缩
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript
               application/json application/javascript application/xml+rss
               application/rss+xml font/truetype font/opentype
               application/vnd.ms-fontobject image/svg+xml;
    gzip_disable "msie6";
}
```

#### 3.2.5 安全头配置

```nginx
server {
    # 安全响应头
    add_header X-Frame-Options "SAMEORIGIN" always;
    add_header X-Content-Type-Options "nosniff" always;
    add_header X-XSS-Protection "1; mode=block" always;
    add_header Referrer-Policy "no-referrer-when-downgrade" always;

    # CSP（根据实际需求调整）
    # add_header Content-Security-Policy "default-src 'self'; script-src 'self' 'unsafe-inline' 'unsafe-eval'; style-src 'self' 'unsafe-inline';" always;
}
```

### 3.3 完整优化后的 nginx.conf 示例

<details>
<summary>点击展开完整配置</summary>

```nginx
worker_processes auto;

events {
    worker_connections 1024;
}

http {
    include /etc/nginx/mime.types;
    default_type application/octet-stream;

    sendfile on;
    keepalive_timeout 65;

    # ========== 请求体大小限制 ==========
    client_max_body_size 50M;
    client_header_buffer_size 4k;
    large_client_header_buffers 4 16k;

    # ========== Gzip 压缩 ==========
    gzip on;
    gzip_vary on;
    gzip_proxied any;
    gzip_comp_level 6;
    gzip_types text/plain text/css text/xml text/javascript
               application/json application/javascript application/xml+rss
               application/rss+xml font/truetype font/opentype
               application/vnd.ms-fontobject image/svg+xml;
    gzip_disable "msie6";

    # ========== 速率限制 ==========
    limit_conn_zone $binary_remote_addr zone=conn_limit:10m;
    limit_req_zone $binary_remote_addr zone=req_limit:10m rate=10r/s;

    # ========== 上游服务器配置 ==========
    upstream backend {
        server ${BACKEND_UPSTREAM};
        keepalive 32;  # 保持连接池
    }

    upstream sso {
        server ${SSO_UPSTREAM};
        keepalive 16;
    }

    server {
        listen 8090;
        server_name _;

        root /usr/share/nginx/html;

        # ========== 速率限制应用 ==========
        limit_conn conn_limit 20;
        limit_req zone=req_limit burst=20 nodelay;

        # ========== 安全头 ==========
        add_header X-Frame-Options "SAMEORIGIN" always;
        add_header X-Content-Type-Options "nosniff" always;
        add_header X-XSS-Protection "1; mode=block" always;
        add_header Referrer-Policy "no-referrer-when-downgrade" always;

        # ========== 静态资源路由 ==========
        location = /joinai/vibe-coding/quick-insight {
            return 301 /joinai/vibe-coding/quick-insight/;
        }

        location /joinai/vibe-coding/quick-insight/ {
            try_files $uri $uri/ /joinai/vibe-coding/quick-insight/index.html;

            # 静态资源缓存
            location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
                expires 1y;
                add_header Cache-Control "public, immutable";
            }
        }

        # ========== 后端 API 转发（带前缀） ==========
        location /joinai/vibe-coding/quick-insight/agentV2/ {
            proxy_pass http://backend/agentV2/;

            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;

            # SSE 流式响应支持
            proxy_buffering off;
            proxy_cache off;
            chunked_transfer_encoding on;

            # 超时配置
            proxy_connect_timeout 60s;
            proxy_read_timeout 3600s;
            proxy_send_timeout 60s;
        }

        # ========== 后端 API 转发（无前缀） ==========
        location /agentV2/ {
            proxy_pass http://backend;

            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
            proxy_set_header X-Forwarded-Proto $scheme;
            proxy_set_header Connection "";  # 支持 keepalive
            proxy_http_version 1.1;

            # SSE 流式响应支持
            proxy_buffering off;
            proxy_cache off;
            chunked_transfer_encoding on;

            # 超时配置
            proxy_connect_timeout 60s;
            proxy_read_timeout 3600s;
            proxy_send_timeout 60s;
        }

        # ========== SSO 接口转发 ==========
        location /bap/ {
            proxy_pass http://sso;

            proxy_set_header Host $host;
            proxy_set_header X-Real-IP $remote_addr;
            proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;

            proxy_connect_timeout 30s;
            proxy_read_timeout 30s;
            proxy_send_timeout 30s;
        }

        location / {
            return 404;
        }
    }
}
```

</details>

---

## 四、部署流程

### 4.1 构建镜像

```bash
# 1. 确认当前分支
git branch  # 应该在 mobile 分支

# 2. 拉取最新代码
git pull origin mobile

# 3. 检查环境变量文件（如果需要）
cat .env

# 4. 执行构建脚本
./deploy-offline.sh prod-mobile-front

# 5. 查看构建日志
# 构建过程会显示：
# - npm install 依赖安装
# - npm run build 构建输出
# - Docker 镜像构建进度
```

### 4.2 启动容器

```bash
# 方式一：使用 docker run（单容器）
docker run -d \
  --name mobile-frontend \
  -p 8090:8090 \
  -e VITE_ENV=prod \
  -e VITE_SSO_CLIENT_ID=your_client_id \
  -e VITE_SSO_APP_ID=your_app_id \
  -e BACKEND_API_URL=http://backend:8079 \
  -e SSO_API_URL=http://sso:8080 \
  your-registry/mobile-frontend:latest

# 方式二：使用 docker-compose（推荐）
# 创建 docker-compose.yml 文件（见下文）
docker-compose up -d
```

### 4.3 脚本启动

```bash
./deploy-offline.sh prod-mobile-front

```



### 4.4 验证部署

```bash
# 1. 检查容器状态
docker ps | grep mobile-frontend

# 2. 查看容器日志
docker logs -f mobile-frontend

# 3. 检查配置注入是否成功
docker exec mobile-frontend cat /usr/share/nginx/html/joinai/vibe-coding/quick-insight/config.js

# 4. 检查 nginx 配置
docker exec mobile-frontend cat /etc/nginx/nginx.conf

# 5. 测试健康检查
curl http://localhost:8090/joinai/vibe-coding/quick-insight/

# 6. 测试 API 转发
curl http://localhost:8090/agentV2/health  # 如果后端有健康检查接口
```

---

## 五、常见问题排查

### 5.1 配置未生效

**症状**: 前端无法连接后端，或 SSO 认证失败

**排查步骤**:

```bash
# 1. 检查环境变量是否传入容器
docker exec mobile-frontend env | grep VITE

# 2. 检查 config.js 是否生成
docker exec mobile-frontend cat /usr/share/nginx/html/joinai/vibe-coding/quick-insight/config.js

# 3. 检查 nginx upstream 配置
docker exec mobile-frontend cat /etc/nginx/nginx.conf | grep upstream -A 2

# 4. 查看 entrypoint 日志
docker logs mobile-frontend | grep "\[Config\]"
```

**解决方案**:
- 确认环境变量名称正确（必须以 `VITE_` 开头）
- 确认 `docker-entrypoint.sh` 有执行权限
- 重启容器: `docker restart mobile-frontend`

### 5.2 Nginx 502 Bad Gateway

**症状**: 访问 `/agentV2/` 返回 502 错误

**排查步骤**:

```bash
# 1. 检查后端服务是否可达
docker exec mobile-frontend curl -v http://backend:8079/agentV2/health

# 2. 检查 nginx 错误日志
docker exec mobile-frontend cat /var/log/nginx/error.log

# 3. 检查 upstream 配置
docker exec mobile-frontend cat /etc/nginx/nginx.conf | grep "server.*BACKEND"
```

**解决方案**:
- 确认 `BACKEND_API_URL` 格式正确（包含 `http://`）
- 确认后端服务在同一 Docker 网络中
- 检查后端服务是否正常运行

### 5.3 SSE 流式响应中断

**症状**: AI 对话流式输出中途断开

**排查步骤**:

```bash
# 1. 检查 nginx 配置
docker exec mobile-frontend cat /etc/nginx/nginx.conf | grep -A 5 "proxy_buffering"

# 2. 检查超时配置
docker exec mobile-frontend cat /etc/nginx/nginx.conf | grep "proxy_read_timeout"

# 3. 测试长连接
curl -N http://localhost:8090/agentV2/stream-endpoint
```

**解决方案**:
- 确认 `proxy_buffering off` 已配置
- 确认 `proxy_read_timeout 3600s` 已配置
- 检查前端是否正确处理 SSE 事件

### 5.4 静态资源 404

**症状**: 访问 `/joinai/vibe-coding/quick-insight/` 返回 404

**排查步骤**:

```bash
# 1. 检查静态文件是否存在
docker exec mobile-frontend ls -la /usr/share/nginx/html/joinai/vibe-coding/quick-insight/

# 2. 检查 nginx root 配置
docker exec mobile-frontend cat /etc/nginx/nginx.conf | grep "root"

# 3. 检查 vite base 配置
cat mobile-frontend/vite.config.ts | grep "base:"
```

**解决方案**:
- 确认 `vite.config.ts` 中的 `base` 路径与 nginx 配置一致
- 确认 Dockerfile 中的 COPY 路径正确
- 重新构建镜像

### 5.5 请求体过大被拒绝

**症状**: 上传文件或发送大型请求时返回 413 错误

**解决方案**:

在 [nginx.conf](nginx.conf) 中添加：

```nginx
http {
    client_max_body_size 50M;  # 根据需求调整
}
```

重新构建镜像并部署。

---

## 六、性能优化建议

### 6.1 CDN 加速

如果使用 CDN，建议配置：

```nginx
location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
    expires 1y;
    add_header Cache-Control "public, immutable";
    add_header Access-Control-Allow-Origin "*";  # 如果 CDN 跨域
}
```

### 6.2 HTTP/2 支持

如果使用 HTTPS，启用 HTTP/2：

```nginx
server {
    listen 8090 ssl http2;
    # ... SSL 证书配置
}
```

### 6.3 连接池优化

在 upstream 配置中启用 keepalive：

```nginx
upstream backend {
    server ${BACKEND_UPSTREAM};
    keepalive 32;
    keepalive_timeout 60s;
    keepalive_requests 100;
}
```

---

## 七、安全检查清单

- [ ] 所有敏感环境变量（SECRET、KEY）已配置且不在代码中硬编码
- [ ] Nginx 安全响应头已配置（X-Frame-Options、X-Content-Type-Options 等）
- [ ] 请求速率限制已启用（防止 DDoS）
- [ ] 客户端请求体大小已限制（防止资源耗尽）
- [ ] 生产环境已禁用调试工具（vim、curl 可在生产镜像中移除）
- [ ] HTTPS 已启用（如果对外暴露）
- [ ] CSP（内容安全策略）已根据业务需求配置
- [ ] 后端 API 已实现认证和授权
- [ ] 日志中不包含敏感信息

---

## 八、监控和日志

### 8.1 日志收集

```bash
# 实时查看日志
docker logs -f mobile-frontend

# 导出日志到文件
docker logs mobile-frontend > mobile-frontend.log 2>&1

# 使用 ELK/Loki 等日志系统
# 在 docker-compose.yml 中配置 logging driver
```

### 8.2 监控指标

建议监控以下指标：

- Nginx 请求数、响应时间、错误率
- 容器 CPU、内存使用率
- 网络流量（入站/出站）
- 磁盘使用率

可使用 Prometheus + Grafana 或云服务商的监控工具。

---

## 九、回滚方案

如果部署出现问题，快速回滚：

```bash
# 1. 停止当前容器
docker stop mobile-frontend

# 2. 启动上一个版本的镜像
docker run -d \
  --name mobile-frontend \
  -p 8090:8090 \
  -e ... \
  your-registry/mobile-frontend:previous-tag

# 3. 或使用 docker-compose
docker-compose down
# 修改 docker-compose.yml 中的镜像标签
docker-compose up -d
```

**建议**: 使用镜像标签管理版本（如 `v1.0.0`、`v1.0.1`），避免使用 `latest`。

---

## 十、前置 Nginx 配置（物理机B）

### 10.1 架构说明

本服务部署在**物理机B**，通过前置 Nginx（端口 9000）接收来自**物理机A**（tj.moazq.chinamobile.com）的请求：

```
用户 → 物理机A (tj.moazq.chinamobile.com)
     → 物理机B (Nginx:9000)
     → 容器前端 (8090) / 容器后端 (8079)
```

### 10.2 前置 Nginx 配置要点

#### 10.2.1 API 转发配置

```nginx
location /joinai/vibe-coding/quick-insight/agentV2/ {
    proxy_pass http://10.188.33.201:8079/agentV2/;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;  # ⚠️ 必须添加

    # SSE 流式响应支持
    proxy_buffering off;
    proxy_cache off;
    chunked_transfer_encoding on;
    proxy_read_timeout 3600s;

    # ⚠️ 超时配置（防止长时间请求中断）
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
}
```

#### 10.2.2 前端静态资源转发配置

```nginx
location ^~ /joinai/vibe-coding/quick-insight/ {
    proxy_pass http://10.188.33.201:8090;
    proxy_http_version 1.1;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # ========== 🔴 关键：CORS 跨域配置 ==========
    # 如果从 tj.moazq.chinamobile.com 访问，必须添加 CORS 头
    add_header Access-Control-Allow-Origin "https://tj.moazq.chinamobile.com" always;
    add_header Access-Control-Allow-Methods "GET, POST, OPTIONS" always;
    add_header Access-Control-Allow-Headers "Origin, X-Requested-With, Content-Type, Accept, Authorization" always;
    add_header Access-Control-Allow-Credentials "true" always;

    # 处理 OPTIONS 预检请求
    if ($request_method = 'OPTIONS') {
        return 204;
    }

    # ========== 🔴 关键：缓冲区配置 ==========
    proxy_buffer_size 128k;
    proxy_buffers 64 128k;
    proxy_busy_buffers_size 256k;
    proxy_temp_file_write_size 128k;

    # ========== 🔴 关键：缓存策略（谨慎配置）==========
    # ⚠️ 注意：不要缓存 HTML 文件，避免缓存错误响应
    proxy_cache_bypass $http_pragma $http_authorization $http_cache_control;
    proxy_no_cache $http_pragma $http_authorization;

    # 仅缓存静态资源（JS/CSS/图片）
    location ~* \.(js|css|png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://10.188.33.201:8090;
        proxy_cache_valid 200 304 1h;
        add_header Cache-Control "public, max-age=3600";
        add_header X-Cache-Status $upstream_cache_status;
    }

    # HTML 文件不缓存
    location ~* \.(html)$ {
        proxy_pass http://10.188.33.201:8090;
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Pragma "no-cache";
        add_header Expires "0";
    }

    # ========== 🔴 关键：Gzip 压缩 ==========
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
    gzip_min_length 1000;
    gzip_comp_level 6;

    # ========== 🔴 关键：错误处理 ==========
    proxy_intercept_errors off;  # 让前端处理错误

    # ========== 🔴 关键：超时配置 ==========
    proxy_connect_timeout 30s;
    proxy_read_timeout 60s;
    proxy_send_timeout 60s;
}
```

### 10.3 常见问题：白屏 / Script Error

#### 问题描述
- 前端页面有时正常显示
- 过一会就白屏，显示 "js error" 或 "script error"

#### 原因分析

| 原因 | 症状 | 解决方案 |
|------|------|----------|
| **1. 跨域问题** | 浏览器控制台显示 CORS 错误 | 在前置 Nginx 添加 CORS 头（见上文） |
| **2. 静态资源缓存错误** | 刷新后正常，过一会又白屏 | 禁用 HTML 缓存，仅缓存 JS/CSS |
| **3. JS 文件路径错误** | 控制台显示 404 错误 | 检查 `vite.config.ts` 的 `base` 路径 |
| **4. CSP 阻止脚本** | 控制台显示 CSP 错误 | 调整 CSP 策略或移除过严格的限制 |
| **5. 代理超时** | 大文件加载失败 | 增加 `proxy_read_timeout` |
| **6. 缓冲区不足** | 大型 JS 文件加载失败 | 增加 `proxy_buffers` 配置 |

#### 排查步骤

**步骤1：检查浏览器控制台**

```javascript
// 打开浏览器开发者工具（F12），查看：
// 1. Console 标签：查看具体错误信息
// 2. Network 标签：查看哪些资源加载失败（红色）
// 3. 检查失败资源的 Response Headers
```

**步骤2：检查 Nginx 错误日志**

```bash
# 物理机B上查看 Nginx 错误日志
tail -f /var/log/nginx/error.log

# 查看访问日志，检查是否有 404/502 错误
tail -f /var/log/nginx/access.log | grep -E "404|502|500"
```

**步骤3：检查静态资源路径**

```bash
# 在容器内检查静态文件是否存在
docker exec mobile-frontend ls -la /usr/share/nginx/html/joinai/vibe-coding/quick-insight/assets/

# 检查 index.html 中的资源引用路径
docker exec mobile-frontend cat /usr/share/nginx/html/joinai/vibe-coding/quick-insight/index.html | grep -E "src=|href="
```

**步骤4：测试跨域请求**

```bash
# 从物理机A测试跨域请求
curl -H "Origin: https://tj.moazq.chinamobile.com" \
     -H "Access-Control-Request-Method: GET" \
     -H "Access-Control-Request-Headers: Content-Type" \
     -X OPTIONS \
     http://物理机B:9000/joinai/vibe-coding/quick-insight/ -v

# 检查响应头中是否包含：
# Access-Control-Allow-Origin: https://tj.moazq.chinamobile.com
```

#### 解决方案

**方案1：修复跨域问题**

在物理机B的前置 Nginx 配置中添加：

```nginx
location ^~ /joinai/vibe-coding/quick-insight/ {
    # 🔴 必须添加 CORS 头
    add_header Access-Control-Allow-Origin "https://tj.moazq.chinamobile.com" always;
    add_header Access-Control-Allow-Credentials "true" always;

    # 如果需要支持多个域名
    # set $cors_origin "";
    # if ($http_origin ~* "^https://(tj\.moazq\.chinamobile\.com|other-domain\.com)$") {
    #     set $cors_origin $http_origin;
    # }
    # add_header Access-Control-Allow-Origin $cors_origin always;
}
```

**方案2：修复缓存问题**

```nginx
location ^~ /joinai/vibe-coding/quick-insight/ {
    # 🔴 HTML 文件不缓存
    location ~* \.(html)$ {
        proxy_pass http://10.188.33.201:8090;
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        expires -1;
    }

    # 🔴 JS/CSS 文件使用版本化缓存
    location ~* \.(js|css)$ {
        proxy_pass http://10.188.33.201:8090;
        # Vite 构建的文件名包含 hash，可以长期缓存
        add_header Cache-Control "public, max-age=31536000, immutable";
    }
}
```

**方案3：修复路径问题**

确保 `vite.config.ts` 的 `base` 路径与 Nginx 配置一致：

```typescript
// mobile-frontend/vite.config.ts
export default defineConfig({
  base: '/joinai/vibe-coding/quick-insight/',  // ✅ 必须与 Nginx location 一致
});
```

**方案4：增加缓冲区和超时**

```nginx
location ^~ /joinai/vibe-coding/quick-insight/ {
    # 🔴 增加缓冲区（处理大型 JS 文件）
    proxy_buffer_size 256k;
    proxy_buffers 128 256k;
    proxy_busy_buffers_size 512k;

    # 🔴 增加超时时间
    proxy_connect_timeout 60s;
    proxy_read_timeout 120s;
    proxy_send_timeout 120s;
}
```

**方案5：禁用过严格的 CSP**

如果容器内的 Nginx 配置了 CSP，可能需要调整：

```nginx
# 容器内的 nginx.conf（如果配置了 CSP）
# 移除或调整过严格的 CSP 策略
# add_header Content-Security-Policy "default-src 'self' 'unsafe-inline' 'unsafe-eval';" always;
```

### 10.4 完整的前置 Nginx 配置示例

<details>
<summary>点击展开完整配置</summary>

```nginx
# 物理机B的前置 Nginx 配置（端口 9000）

# ========== API 转发 ==========
location /joinai/vibe-coding/quick-insight/agentV2/ {
    proxy_pass http://10.188.33.201:8079/agentV2/;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # CORS 跨域支持
    add_header Access-Control-Allow-Origin "https://tj.moazq.chinamobile.com" always;
    add_header Access-Control-Allow-Methods "GET, POST, OPTIONS" always;
    add_header Access-Control-Allow-Headers "Origin, X-Requested-With, Content-Type, Accept, Authorization" always;
    add_header Access-Control-Allow-Credentials "true" always;

    if ($request_method = 'OPTIONS') {
        return 204;
    }

    # SSE 流式响应支持
    proxy_buffering off;
    proxy_cache off;
    chunked_transfer_encoding on;
    proxy_read_timeout 3600s;
    proxy_connect_timeout 60s;
    proxy_send_timeout 60s;
}

# ========== 前端静态资源转发（重定向） ==========
location = /joinai/vibe-coding/quick-insight {
    return 301 /joinai/vibe-coding/quick-insight/?$args;
}

# ========== 前端静态资源转发 ==========
location ^~ /joinai/vibe-coding/quick-insight/ {
    proxy_pass http://10.188.33.201:8090;
    proxy_http_version 1.1;

    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Proto $scheme;

    # CORS 跨域支持
    add_header Access-Control-Allow-Origin "https://tj.moazq.chinamobile.com" always;
    add_header Access-Control-Allow-Methods "GET, POST, OPTIONS" always;
    add_header Access-Control-Allow-Headers "Origin, X-Requested-With, Content-Type, Accept, Authorization" always;
    add_header Access-Control-Allow-Credentials "true" always;

    if ($request_method = 'OPTIONS') {
        return 204;
    }

    # 增加缓冲区大小
    proxy_buffer_size 256k;
    proxy_buffers 128 256k;
    proxy_busy_buffers_size 512k;
    proxy_temp_file_write_size 256k;

    # Gzip 压缩
    gzip on;
    gzip_types text/plain text/css application/json application/javascript text/xml application/xml application/xml+rss text/javascript;
    gzip_min_length 1000;
    gzip_comp_level 6;

    # 错误处理
    proxy_intercept_errors off;

    # 超时配置
    proxy_connect_timeout 60s;
    proxy_read_timeout 120s;
    proxy_send_timeout 120s;

    # ========== 子 location：静态资源缓存策略 ==========

    # HTML 文件不缓存
    location ~ ^/joinai/vibe-coding/quick-insight/.*\.html$ {
        proxy_pass http://10.188.33.201:8090;
        add_header Cache-Control "no-cache, no-store, must-revalidate";
        add_header Pragma "no-cache";
        add_header Expires "0";
        add_header Access-Control-Allow-Origin "https://tj.moazq.chinamobile.com" always;
    }

    # JS/CSS 文件长期缓存（Vite 构建的文件名包含 hash）
    location ~ ^/joinai/vibe-coding/quick-insight/assets/.*\.(js|css)$ {
        proxy_pass http://10.188.33.201:8090;
        add_header Cache-Control "public, max-age=31536000, immutable";
        add_header Access-Control-Allow-Origin "https://tj.moazq.chinamobile.com" always;
        expires 1y;
    }

    # 图片/字体文件长期缓存
    location ~ ^/joinai/vibe-coding/quick-insight/.*\.(png|jpg|jpeg|gif|ico|svg|woff|woff2|ttf|eot)$ {
        proxy_pass http://10.188.33.201:8090;
        add_header Cache-Control "public, max-age=31536000, immutable";
        add_header Access-Control-Allow-Origin "https://tj.moazq.chinamobile.com" always;
        expires 1y;
    }
}
```

</details>

### 10.5 验证配置

**1. 重新加载 Nginx 配置**

```bash
# 物理机B上执行
nginx -t  # 测试配置文件语法
nginx -s reload  # 重新加载配置
```

**2. 清除浏览器缓存**

```
Ctrl + Shift + Delete（Windows/Linux）
Cmd + Shift + Delete（Mac）
勾选"缓存的图片和文件"，清除缓存
```

**3. 测试访问**

```bash
# 从物理机A或浏览器访问
https://tj.moazq.chinamobile.com/joinai/vibe-coding/quick-insight/

# 检查浏览器控制台：
# - 无 CORS 错误
# - 所有资源加载成功（绿色）
# - Response Headers 包含 Access-Control-Allow-Origin
```

### 10.6 监控和日志

**实时监控 Nginx 日志**

```bash
# 物理机B上执行
tail -f /var/log/nginx/access.log | grep "joinai/vibe-coding/quick-insight"
tail -f /var/log/nginx/error.log
```

**查看容器日志**

```bash
# 查看前端容器日志
docker logs -f mobile-frontend

# 查看后端容器日志
docker logs -f backend-container
```

---

位置：DeepInsight机器(10.188.33.201和10.188.33.186) 
端口：9000
职责：反向代理 + 前置网关
DeepInsight机器 Nginx (9000)
├── 接收来自物理机MOA的请求
├── 转发到容器前端(10.188.33.201:8090)
├── 转发到容器后端 (10.188.33.201:8079)
├── 处理 CORS 跨域
└── 缓存静态资源

**完整请求链路**
用户浏览器↓
物理机A (tj.moazq.chinamobile.com)
    ↓
物理机B Nginx (9000端口)← 第十章配置
    ↓
容器内 Nginx (8090端口) ← 第三章配置
    ↓
静态文件 or 后端API