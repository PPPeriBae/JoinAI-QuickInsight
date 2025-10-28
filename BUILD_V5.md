# JoinAI Vibe Coding v5.0 构建指南

## 📋 版本说明

**版本号**: v5.0.0  
**发布日期**: 2025-01-28  
**主要更新**: 修复30个安全漏洞

---

## 🔒 安全漏洞修复清单

### Python包升级 (16个漏洞)
- ✅ `fastapi`: 0.104.1 → 0.109.1
- ✅ `python-multipart`: 0.0.6 → 0.0.18
- ✅ `cryptography`: 3.4.8 → 42.0.0 (修复11个CVE)
- ✅ `setuptools`: 59.6.0 → 70.0.0
- ✅ `wheel`: 0.37.1 → 0.38.1
- ✅ `pip`: 22.0.2 → 23.3
- ✅ `PyJWT`: 2.3.0 → 2.4.0
- ✅ `oauthlib`: 3.2.0 → 3.2.1
- ✅ `zipp`: 1.0.0 → 3.19.1

### Node.js包升级 (14个漏洞)
- ✅ `npm`: 升级到最新版本
- ✅ `path-to-regexp`: 强制升级到 8.0.0
- ✅ `resolve`: 强制升级到 1.22.8
- ✅ 删除测试文件 (修复jquery漏洞)

---

## 🚀 构建步骤

### 前置准备

1. **确认当前目录**
```bash
cd /Users/chrisliu/Desktop/Workplace/Projects/ChatUI/joinai-vibe-coding
```

2. **检查修改的文件**
```bash
git status
```

应该看到以下文件被修改：
- `backend/requirements.txt`
- `ui-front/package.json`
- `ppt-front/package.json`
- `docker/Dockerfile.offline`
- `deploy-offline.sh`
- `CHANGELOG.md`

---

### 构建ARM64镜像 (Apple M系列芯片)

```bash
# 1. 构建镜像
docker build \
  -f docker/Dockerfile.offline \
  -t joinai-offline:arm64-v5 \
  --platform linux/arm64 \
  .

# 2. 验证镜像
docker images | grep joinai-offline

# 3. 查看镜像大小
docker images joinai-offline:arm64-v5
```

**预计构建时间**: 15-30分钟  
**预计镜像大小**: 2.8-2.9GB

---

### 构建AMD64镜像 (Intel/AMD处理器)

```bash
# 1. 修改Dockerfile第3行
# FROM ubuntu:22.04-arm64
# 改为:
# FROM ubuntu:22.04-amd64

# 2. 构建镜像
docker build \
  -f docker/Dockerfile.offline \
  -t joinai-offline:amd64-v5 \
  --platform linux/amd64 \
  .

# 3. 验证镜像
docker images joinai-offline:amd64-v5
```

---

### 多架构构建 (可选)

如果需要同时构建两个架构的镜像：

```bash
# 1. 创建buildx构建器
docker buildx create --name multiarch --use

# 2. 构建并加载ARM64镜像
docker buildx build \
  -f docker/Dockerfile.offline \
  -t joinai-offline:arm64-v5 \
  --platform linux/arm64 \
  --load \
  .

# 3. 修改Dockerfile为amd64基础镜像后，构建AMD64镜像
docker buildx build \
  -f docker/Dockerfile.offline \
  -t joinai-offline:amd64-v5 \
  --platform linux/amd64 \
  --load \
  .
```

---

## ✅ 构建验证

### 1. 检查镜像是否创建成功

```bash
docker images | grep joinai-offline
```

应该看到：
```
joinai-offline   arm64-v5   <IMAGE_ID>   刚刚   2.8GB
joinai-offline   arm64-v4   <IMAGE_ID>   2个月前  2.82GB
```

### 2. 测试启动容器

```bash
# 停止旧容器
./deploy-offline.sh stop

# 启动新容器
./deploy-offline.sh start

# 查看日志
./deploy-offline.sh logs
```

### 3. 验证服务是否正常

```bash
# 检查容器状态
docker ps | grep joinai

# 测试后端健康检查
curl http://localhost:8079/agentV2/general-agent/vibe-coding/backend/health

# 测试UI前端
curl http://localhost:3010/agentV2/general-agent/vibe-coding/

# 测试PPT前端
curl http://localhost:3011/agentV2/general-agent/ppt/
```

### 4. 验证依赖版本

```bash
# 进入容器
docker exec -it joinai-v5-backend-offline bash

# 检查Python包版本
/app/venv/bin/pip list | grep -E "fastapi|cryptography|setuptools|wheel|pip"

# 检查npm版本
npm --version

# 退出容器
exit
```

预期输出：
```
fastapi                   0.109.1
cryptography              42.0.0
setuptools                70.0.0
wheel                     0.38.1
pip                       23.3
```

---

## 🧪 功能测试清单

### UI界面生成测试
- [ ] 访问 http://localhost:3010/agentV2/general-agent/vibe-coding/
- [ ] 创建新项目
- [ ] 输入需求，生成UI代码
- [ ] 实时预览是否正常
- [ ] 编辑模式是否正常
- [ ] 检查点保存和恢复

### PPT制作测试
- [ ] 访问 http://localhost:3011/agentV2/general-agent/ppt/
- [ ] 上传文档（PDF/DOCX）
- [ ] AI大纲生成
- [ ] 大纲编辑
- [ ] PPT生成和下载
- [ ] 编辑模式测试
- [ ] 检查点功能

### 后端API测试
- [ ] 健康检查接口
- [ ] AI流式响应
- [ ] 文件上传
- [ ] 数据库连接
- [ ] MongoDB数据持久化

---

## 📦 镜像导出和分发

### 导出镜像

```bash
# 导出ARM64镜像
docker save joinai-offline:arm64-v5 | gzip > joinai-offline-arm64-v5.tar.gz

# 导出AMD64镜像
docker save joinai-offline:amd64-v5 | gzip > joinai-offline-amd64-v5.tar.gz
```

### 导入镜像

```bash
# 在目标机器上导入
docker load < joinai-offline-arm64-v5.tar.gz

# 或者
gunzip -c joinai-offline-arm64-v5.tar.gz | docker load
```

---

## 🔧 常见问题

### Q1: 构建失败，提示网络错误
**A**: 检查网络连接，或使用国内镜像源：
```dockerfile
# 在Dockerfile中添加
RUN sed -i 's/archive.ubuntu.com/mirrors.aliyun.com/g' /etc/apt/sources.list
```

### Q2: npm install 超时
**A**: 设置npm镜像源：
```dockerfile
RUN npm config set registry https://registry.npmmirror.com
```

### Q3: pip install 失败
**A**: 使用国内PyPI镜像：
```dockerfile
RUN /app/venv/bin/pip config set global.index-url https://pypi.tuna.tsinghua.edu.cn/simple
```

### Q4: 构建时间过长
**A**: 
- 使用Docker BuildKit加速：`export DOCKER_BUILDKIT=1`
- 使用缓存：不要删除旧镜像，Docker会利用缓存层

### Q5: 镜像体积过大
**A**: 
- 已经在Dockerfile中清理了缓存和测试文件
- 可以进一步使用`docker-slim`工具压缩镜像

---

## 📝 构建日志

记录你的构建信息：

```
构建日期: _______________
构建机器: _______________
架构类型: [ ] ARM64  [ ] AMD64
构建时间: _______________
镜像大小: _______________
测试结果: [ ] 通过  [ ] 失败
备注: ___________________
```

---

## 🎯 下一步

构建和测试完成后：

1. ✅ 提交代码到Git仓库
2. ✅ 打标签 `git tag v5.0.0`
3. ✅ 推送到远程仓库
4. ✅ 上传镜像到生产平台
5. ✅ 部署到生产环境
6. ✅ 运行漏洞扫描验证

---

## 📞 支持

如有问题，请参考：
- CHANGELOG.md - 详细更新日志
- README.md - 项目文档
- 漏洞扫描整理.md - 漏洞详情

---

**祝构建顺利！** 🚀

