# Report服务部署和测试指南

## 🚀 快速开始

### 一键启动（推荐）
```bash
cd /home/yjy/joinai-vibe-coding
./deploy-offline.sh dev
```

启动成功后，您将看到：
```
[DEPLOY] 🎉 服务启动完成！
[DEPLOY] 📋 服务信息：
[DEPLOY]    - 主前端: http://localhost:3010
[DEPLOY]    - 后端API: http://localhost:8079
[DEPLOY]    - API文档: http://localhost:8079/docs
[DEPLOY]    - MongoDB: localhost:27017
[PPT]    - PPT助手: http://localhost:3011
[PPT]    - Report服务: http://localhost:3012  ← 新增的Report服务
```

## 📋 服务架构

```
┌─────────────────────────────────────────────────────────┐
│                  Docker Network                          │
│            joinai-v5-network-offline                     │
│                                                           │
│  ┌──────────────┐  ┌──────────────┐  ┌──────────────┐  │
│  │   Backend    │  │  UI Frontend │  │ PPT Frontend │  │
│  │   :8079      │  │    :3010     │  │    :3011     │  │
│  └──────────────┘  └──────────────┘  └──────────────┘  │
│         │                                                 │
│         │          ┌──────────────┐                      │
│         └─────────►│Report Frontend│                     │
│                    │    :3012      │  ← 新增服务        │
│                    └──────────────┘                      │
└─────────────────────────────────────────────────────────┘
```

## 🔧 服务管理命令

### 全部服务
```bash
# 启动所有服务（开发模式）
./deploy-offline.sh dev

# 启动所有服务（生产模式）
./deploy-offline.sh prod

# 查看服务状态
./deploy-offline.sh status

# 停止所有服务
./deploy-offline.sh stop

# 重启所有服务
./deploy-offline.sh restart

# 查看所有日志
./deploy-offline.sh logs
```

### Report服务单独管理
```bash
# 仅启动Report前端
./deploy-offline.sh start-report-front

# 停止Report前端
./deploy-offline.sh stop-report-front

# 查看Report日志（实时）
./deploy-offline.sh logs-report-front

# 查看Report容器状态
docker ps | grep report
```

## 🧪 测试步骤

### 第1步：验证容器运行
```bash
# 检查所有容器
docker ps

# 应该看到4个容器：
# - joinai-v5-backend-offline
# - joinai-ui-frontend-offline
# - joinai-ppt-frontend-offline
# - joinai-report-frontend-offline  ← 新增
```

### 第2步：访问Report服务
```bash
# 浏览器打开
http://localhost:3012

# 或使用curl测试
curl http://localhost:3012
```

### 第3步：测试报告生成

1. **准备测试文件**
   ```bash
   # 使用后端测试文件
   cp backend/app/routers/report/test/input/AI\ Scientist.md ~/test-report.md
   ```

2. **在浏览器中操作**
   - 访问 http://localhost:3012
   - 点击"选择文件"
   - 选择 `test-report.md`
   - 保持默认模型（DeepSeek-V3）
   - 点击"开始生成报告"

3. **观察生成过程**
   - 第1阶段：内容精简中... (30%)
   - 第2阶段：HTML渲染中... (70%)
   - 完成：100%

4. **验证结果**
   - 右侧预览框显示完整HTML报告
   - 点击"下载HTML"按钮
   - 检查下载的文件

### 第4步：查看日志
```bash
# 实时查看Report服务日志
./deploy-offline.sh logs-report-front

# 查看后端日志（查看API调用）
./deploy-offline.sh logs-backend
```

## 📊 状态检查

### 使用部署脚本
```bash
./deploy-offline.sh status
```

输出示例：
```
📊 服务状态：

✓ 后端服务: 运行中 (8079)
✓ UI前端服务: 运行中 (3010)
✓ PPT助手前端: 运行中 (3011)
✓ Report前端: 运行中 (3012)

容器详情：
NAMES                              STATUS              PORTS
joinai-v5-backend-offline          Up 5 minutes        0.0.0.0:8079->8079/tcp
joinai-ui-frontend-offline         Up 5 minutes        0.0.0.0:3010->3010/tcp
joinai-ppt-frontend-offline        Up 5 minutes        0.0.0.0:3011->3011/tcp
joinai-report-frontend-offline     Up 5 minutes        0.0.0.0:3012->3012/tcp
```

### 使用Docker命令
```bash
# 查看Report容器
docker ps | grep report

# 查看Report容器详情
docker inspect joinai-report-frontend-offline

# 查看Report容器日志
docker logs joinai-report-frontend-offline

# 进入Report容器
docker exec -it joinai-report-frontend-offline /bin/bash
```

## 🐛 故障排查

### 问题1：Report容器未启动

**症状**：`docker ps` 看不到 `joinai-report-frontend-offline`

**排查步骤**：
```bash
# 1. 检查容器是否存在但已停止
docker ps -a | grep report

# 2. 查看容器日志
docker logs joinai-report-frontend-offline

# 3. 检查镜像是否存在
docker images | grep joinai-offline

# 4. 检查report-front目录
ls -la report-front/

# 5. 手动启动
./deploy-offline.sh start-report-front
```

### 问题2：无法访问3012端口

**症状**：浏览器无法打开 `http://localhost:3012`

**排查步骤**：
```bash
# 1. 检查端口是否被占用
lsof -i:3012
netstat -tuln | grep 3012

# 2. 检查容器端口映射
docker port joinai-report-frontend-offline

# 3. 检查防火墙
sudo ufw status

# 4. 测试容器内部
docker exec joinai-report-frontend-offline curl http://localhost:3012
```

### 问题3：报告生成失败

**症状**：上传文件后生成报告失败

**排查步骤**：
```bash
# 1. 查看Report前端日志
./deploy-offline.sh logs-report-front

# 2. 查看后端日志（API调用）
./deploy-offline.sh logs-backend

# 3. 检查网络连接
docker network inspect joinai-v5-network-offline

# 4. 测试后端API
curl http://localhost:8079/agentV2/general-agent/vibe-coding/backend/api/report/preview

# 5. 检查模型配置
docker exec joinai-v5-backend-offline cat /app/backend/.env | grep DEEPSEEK
```

### 问题4：代码修改不生效

**症状**：修改 `report-front` 代码后，浏览器刷新无变化

**解决方案**：
```bash
# 1. 确认是开发模式启动
./deploy-offline.sh dev  # 而不是 prod

# 2. 检查容器挂载
docker inspect joinai-report-frontend-offline | grep -A 10 Mounts

# 3. 重启容器
./deploy-offline.sh stop-report-front
./deploy-offline.sh start-report-front

# 4. 清理缓存
docker volume rm joinai-report-frontend-cache
./deploy-offline.sh start-report-front
```

### 问题5：依赖安装失败

**症状**：容器启动时报 `npm install` 错误

**解决方案**：
```bash
# 1. 进入容器手动安装
docker exec -it joinai-report-frontend-offline /bin/bash
cd /app
npm install

# 2. 或重新构建镜像
./deploy-offline.sh build

# 3. 检查package.json
cat report-front/package.json
```

## 🔄 热重载说明

### 开发模式（支持热重载）
```bash
./deploy-offline.sh dev
```

- ✅ 修改代码自动重新编译
- ✅ 浏览器自动刷新
- ✅ 无需重启容器

### 生产模式（不支持热重载）
```bash
./deploy-offline.sh prod
```

- ❌ 代码修改不会自动生效
- ✅ 性能更好
- ✅ 适合生产环境

## 📦 容器详情

### Report容器配置
```yaml
容器名称: joinai-report-frontend-offline
镜像: joinai-offline:amd64-v4
网络: joinai-v5-network-offline
端口: 3012:3012
重启策略: unless-stopped

挂载卷:
  - ./report-front:/app                    # 代码目录
  - /app/node_modules                      # node_modules保护
  - joinai-report-frontend-cache:/app/.next  # Next.js缓存

环境变量:
  - SERVICE_MODE=report-frontend
  - NODE_ENV=development/production
  - PORT=3012
```

### 资源占用
```bash
# 查看容器资源使用
docker stats joinai-report-frontend-offline

# 预期资源占用：
# CPU: 0.5-2%（空闲时）
# 内存: 100-300MB
# 网络: 取决于使用情况
```

## 🧹 清理和维护

### 停止服务
```bash
# 停止所有服务
./deploy-offline.sh stop

# 仅停止Report服务
./deploy-offline.sh stop-report-front
```

### 清理资源
```bash
# 清理所有容器、网络、数据卷
./deploy-offline.sh clean

# 手动清理Report相关资源
docker stop joinai-report-frontend-offline
docker rm joinai-report-frontend-offline
docker volume rm joinai-report-frontend-cache
```

### 重新部署
```bash
# 完全重新部署
./deploy-offline.sh clean
./deploy-offline.sh dev
```

## 📈 性能优化

### 1. 使用缓存卷
```bash
# 缓存卷已自动配置
docker volume ls | grep report
# joinai-report-frontend-cache
```

### 2. 调整资源限制
```bash
# 如需限制资源，编辑 deploy-offline.sh
# 在 docker run 命令中添加：
--memory="512m"
--cpus="1.0"
```

### 3. 监控性能
```bash
# 实时监控
docker stats joinai-report-frontend-offline

# 查看日志性能
time docker logs joinai-report-frontend-offline
```

## 🎯 最佳实践

### 开发流程
1. 启动开发模式：`./deploy-offline.sh dev`
2. 修改代码：编辑 `report-front/` 下的文件
3. 自动重载：保存后自动生效
4. 查看日志：`./deploy-offline.sh logs-report-front`
5. 测试功能：浏览器访问 http://localhost:3012

### 生产部署
1. 测试完成后切换到生产模式
2. 使用 `./deploy-offline.sh prod`
3. 配置反向代理（Nginx/Caddy）
4. 启用HTTPS
5. 配置监控和日志收集

### 备份和恢复
```bash
# 备份配置
cp .env .env.backup
cp deploy-offline.sh deploy-offline.sh.backup

# 备份代码
tar -czf report-front-backup.tar.gz report-front/

# 恢复
tar -xzf report-front-backup.tar.gz
./deploy-offline.sh restart
```

## 📚 相关文档

- [Report后端API文档](http://localhost:8079/docs)
- [Report前端测试指南](report-front/TESTING_GUIDE.md)
- [Report修复日志](backend/report_fix_log.md)
- [部署脚本说明](./deploy-offline.sh) - 运行 `./deploy-offline.sh` 查看帮助

## 🆘 获取帮助

### 查看帮助信息
```bash
./deploy-offline.sh
# 或
./deploy-offline.sh --help
```

### 常用命令速查
```bash
# 启动
./deploy-offline.sh dev              # 开发模式
./deploy-offline.sh start-report-front  # 仅Report

# 状态
./deploy-offline.sh status           # 查看状态
./deploy-offline.sh logs-report-front   # 查看日志

# 停止
./deploy-offline.sh stop             # 停止所有
./deploy-offline.sh stop-report-front   # 仅Report

# 清理
./deploy-offline.sh clean            # 清理所有
```

## ✅ 验收清单

部署完成后，请确认以下项目：

- [ ] 容器成功启动（`docker ps` 可见）
- [ ] 服务可访问（http://localhost:3012）
- [ ] 页面正常加载（无404/500错误）
- [ ] 文件上传功能正常
- [ ] 报告生成功能正常
- [ ] 实时预览功能正常
- [ ] 下载功能正常
- [ ] 日志可查看（`./deploy-offline.sh logs-report-front`）
- [ ] 热重载生效（开发模式）
- [ ] 后端API连接正常

## 🎉 总结

Report服务已完全集成到容器化部署系统：

✅ **一键启动** - `./deploy-offline.sh dev`  
✅ **自动部署** - 检测到 `report-front` 目录自动启动  
✅ **热重载支持** - 开发模式下代码修改实时生效  
✅ **统一管理** - 与其他服务使用相同的管理命令  
✅ **生产就绪** - 支持生产模式部署  

**现在您可以开始使用Report服务了！** 🚀

