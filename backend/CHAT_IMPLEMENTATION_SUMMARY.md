# 统一聊天接口实现总结

## 📦 已完成的工作

### 1. 核心文件更新（v2.0.0）

#### 会话管理服务
- **文件**: `backend/app/services/chat_session_service.py`
- **更新内容**:
  - 将所有 `user_ticket` 改为 `staff_code`
  - 更新数据库字段名和索引
  - 保持原有功能不变

#### 统一聊天路由
- **文件**: `backend/app/routers/chat_router.py`
- **更新内容**:
  - 将所有 `user_ticket` 改为 `staff_code`
  - 添加 `metadata` 参数支持（JSON字符串）
  - 实现 `deepinsight` 模式（模拟版本）
  - 历史查询接口路径改为 `POST /chat/history`
  - 清空历史接口路径改为 `DELETE /chat/history`

#### 数据模型
- **文件**: `backend/app/routers/chat/models.py`
- **内容**: 保持不变

#### API文档
- **文件**: `backend/CHAT_API_DOCUMENTATION.md`
- **更新内容**:
  - 反映staffCode变更
  - 添加metadata字段文档
  - 添加deepinsight模式说明
  - 更新所有接口路径和示例

---

## 🎯 功能特性

### ✅ 已实现（v2.0.0）

1. **统一聊天接口**
   - 支持POST请求发送消息
   - 根据mode参数（report/ui/ppt/deepinsight）路由到不同模块
   - 从Authorization头提取用户staffCode作为会话标识
   - 支持文件上传（multipart/form-data）
   - 支持搜索参数（use_search、search_type）
   - **新增**: 支持metadata参数（deepinsight配置）

2. **会话管理**
   - 一个用户（staffCode）一个会话
   - 自动保存用户消息和助手回复
   - MongoDB持久化存储
   - 支持元数据存储

3. **历史消息查询**
   - POST接口查询历史消息（路径：`/chat/history`）
   - 支持按mode过滤
   - 支持限制返回数量（返回最新的N条）
   - 标准JSON响应格式

4. **会话清空**
   - DELETE接口清空用户会话（路径：`/chat/history`）
   - 删除所有历史消息记录

5. **报告生成模式（mode=report）**
   - 完全实现，复用现有报告生成逻辑
   - 支持文件上传和博查搜索
   - SSE流式响应
   - 异步图片搜索和替换
   - 自动保存生成的HTML内容到会话历史

6. **深度洞察模式（mode=deepinsight）** ✨新增
   - 模拟实现（实际功能待开发）
   - 支持metadata配置参数
   - SSE流式响应
   - 自动保存分析结果到会话历史

7. **认证与安全**
   - 从Authorization头提取用户staffCode
   - staffCode作为会话唯一标识
   - 前端已完成验证，后端只用于标识

### ⏳ 待实现

1. **UI生成模式（mode=ui）** - 返回501错误
2. **PPT生成模式（mode=ppt）** - 返回501错误
3. **深度洞察模式（mode=deepinsight）** - 实际功能待开发（当前为模拟）

---

## 📊 数据库结构

### chat_sessions 集合（已更新）

```json
{
  "_id": ObjectId,
  "staff_code": "用户staffCode标识",  // 从 user_ticket 改名
  "messages": [
    {
      "message_id": "前端生成的消息ID或后端生成的助手消息ID",
      "role": "user 或 assistant",
      "content": "消息内容（文本或HTML）",
      "mode": "report/ui/ppt/deepinsight",
      "model": "使用的模型名称",
      "timestamp": DateTime,
      "file_name": "上传的文件名（可选）",
      "metadata": {
        "session_id": "会话ID",
        "use_search": true,
        "search_type": "ai",
        "deepinsight_config": {},  // 新增：deepinsight配置
        "image_count": 3
      }
    }
  ],
  "created_at": DateTime,
  "updated_at": DateTime
}
```

### 索引（已更新）
- `staff_code` - 单字段索引（从 user_ticket 改名）
- `messages.message_id` - 单字段索引
- `updated_at` - 单字段索引

---

## 🚀 API端点（v2.0.0）

### 1. 发送消息
```
POST /agentV2/general-agent/chat
Content-Type: multipart/form-data
Authorization: Bearer <staffCode>
```

### 2. 获取历史
```
POST /agentV2/general-agent/chat/history?staffCode=<staffCode>&limit=10&mode=report
Authorization: Bearer <staffCode> (可选)
```

### 3. 清空历史
```
DELETE /agentV2/general-agent/chat/history?staffCode=<staffCode>
Authorization: Bearer <staffCode> (可选)
```

---

## 🔄 工作流程

### 用户发送消息

```
1. 前端发送POST请求 → /agentV2/general-agent/chat
2. 后端提取用户staffCode
3. 解析metadata（如果mode=deepinsight）
4. 保存用户消息到数据库
5. 根据mode参数路由到对应处理函数
   - mode=report → _handle_report_mode
   - mode=ui → 返回501
   - mode=ppt → 返回501
   - mode=deepinsight → _handle_deepinsight_mode
6. 开始SSE流式响应
7. 生成完成后保存助手消息到数据库
```

### 深度洞察流程（mode=deepinsight）✨新增

```
1. 接收query和metadata配置
2. 发送generate_start事件
3. 流式返回分析过程：
   - 任务分析
   - 配置信息
   - 分析结果
4. 发送done事件
5. 保存完整结果到数据库
```

---

## 📝 使用注意事项

1. **前端需要生成唯一的message_id**（建议使用时间戳）
2. **SSE流式响应需要正确处理事件流**
3. **历史查询接口使用POST方法，路径为/chat/history**
4. **Authorization头格式**: `Bearer <用户staffCode>`
5. **文件上传使用multipart/form-data格式**
6. **metadata字段为JSON字符串**（deepinsight模式使用）
7. **现有的report接口（/api/report/generate_v2）保持不变**，用于PC前端

---

## 🧪 测试建议

### 1. 发送消息测试（report模式）
```bash
curl -X POST "http://localhost:8000/agentV2/general-agent/chat" \
  -H "Authorization: Bearer staff001" \
  -F "query=帮我搜索DeepSeek的最新进展" \
  -F "mode=report" \
  -F "model=qwen-max" \
  -F "message_id=1734567890123" \
  -F "use_search=true" \
  -F "search_type=ai"
```

### 2. 发送消息测试（deepinsight模式）
```bash
curl -X POST "http://localhost:8000/agentV2/general-agent/chat" \
  -H "Authorization: Bearer staff001" \
  -F "query=分析低代码平台发展趋势" \
  -F "mode=deepinsight" \
  -F "model=qwen-max" \
  -F "message_id=1734567890124" \
  -F 'metadata={"goal":"低代码","max_steps":250}'
```

### 3. 获取历史测试
```bash
curl -X POST "http://localhost:8000/agentV2/general-agent/chat/history?staffCode=staff001" \
  -H "Authorization: Bearer staff001"
```

### 4. 清空历史测试
```bash
curl -X DELETE "http://localhost:8000/agentV2/general-agent/chat/history?staffCode=staff001" \
  -H "Authorization: Bearer staff001"
```

---

## 📚 相关文件

- API文档: `backend/CHAT_API_DOCUMENTATION.md`
- 会话服务: `backend/app/services/chat_session_service.py`
- 聊天路由: `backend/app/routers/chat_router.py`
- 数据模型: `backend/app/routers/chat/models.py`
- 主应用: `backend/app/main.py`

---

## ✅ 验收清单

- [x] 统一聊天接口实现
- [x] 会话管理服务实现
- [x] 历史消息查询接口
- [x] 会话清空接口
- [x] 报告生成模式集成
- [x] MongoDB数据持久化
- [x] SSE流式响应
- [x] Authorization头认证
- [x] 文件上传支持
- [x] 搜索参数支持
- [x] message_id追踪
- [x] 将user_ticket改为staffCode
- [x] 添加metadata参数支持
- [x] 实现deepinsight模式（模拟）
- [x] 更新API文档
- [x] 代码无linter错误
- [x] 路由注册到主应用
- [ ] UI/PPT模式（待后续实现）
- [ ] DeepInsight实际功能（待后续开发）

---

## 🔄 变更日志

### v2.0.0 (2024-12-18)
- 🔄 **BREAKING CHANGE**: 将用户标识从 `ticket` 改为 `staffCode`
- ✅ 添加 `metadata` 参数支持（deepinsight配置）
- ✅ 实现 `deepinsight` 模式（模拟版本）
- 🔄 历史查询接口改为 `POST /chat/history`
- 🔄 清空历史接口改为 `DELETE /chat/history`
- 📝 更新所有API文档和代码注释

### v1.0.0 (2024-12-17)
- ✅ 实现统一聊天接口
- ✅ 实现会话管理和历史查询
- ✅ 支持report模式（报告生成）

---

## 🎉 总结

统一聊天接口已升级到v2.0.0！主要变更包括：
1. 用户标识从ticket改为staffCode
2. 添加metadata支持（deepinsight配置）
3. 实现deepinsight模式模拟版本
4. 优化接口路径结构

系统现在有两个前端接口：
1. **PC前端**: `/api/report/generate_v2`（原有接口，保持不变）
2. **App前端**: `/agentV2/general-agent/chat`（新接口，支持多模式）

后续只需实现其他模式（ui/ppt）和deepinsight的实际功能即可。
