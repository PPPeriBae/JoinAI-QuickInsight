## PPT 接口文档


### 1. 文件上传接口

**接口地址**: `POST /upload`

**功能说明**: 上传PPT相关文件（PDF、DOCX、TXT），提取文本和图片内容，为后续PPT生成做准备

**请求参数**:
- **file** (UploadFile, 必填): 要上传的文件
  - 支持格式: `.pdf`, `.docx`, `.txt`
- **prompt** (str, 可选): 用户提示词，透传至生成大纲接口`/generate_outline`，默认为空字符串

**请求方式**: `multipart/form-data`

**响应数据**:
```json
{
  "message": "文件上传并处理成功",
  "session_dir": "/app/output/{session_id}",
  "prompt": "用户提示词"
}
```

**功能流程**:
1. 验证文件类型和文件名
2. 创建唯一的会话ID和目录
3. 保存上传的文件
4. 提取文件中的文本和图片
5. 将提取的文本保存为 `input.txt`
6. 将提取的图片保存到 `images/`

**错误响应**:
- `400`: 文件名为空或文件类型不支持
- `500`: 文件处理失败

### 2. 生成大纲接口

**接口地址**: `POST /generate_outline`

**功能说明**: 基于上传的文件内容和用户提示词，使用大语言模型生成PPT大纲

**请求参数**:
- **session_dir** (str, 必填): 会话目录路径
- **model** (str, 必填): 使用的大语言模型名称
- **prompt** (str, 可选): 用户额外的提示要求，由上传文件接口`/upload`透传，默认为空字符串

**请求方式**: `multipart/form-data`

**响应方式**: `text/event-stream` (服务器发送事件流)

**响应数据格式**:
```
数据流格式:
data: {"content": "流式内容片段"}

完成信号:
data: {"done": true}

错误信号:
data: {"ok": false, "error": true, "message": "错误信息"}
```

**功能流程**:
1. 读取会话目录中的 `input.txt` 文件
2. 使用大纲生成提示词模板
3. 调用大语言模型API进行流式生成
4. 将完整的大纲保存为 `outline.json`
5. 最多重试3次以确保生成成功

**错误响应**:
- `400`: `input.txt` 文件不存在
- `500`: 大模型生成大纲失败
Ran tool
### 3. 生成PPT接口

**接口地址**: `POST /generate_ppt`

**功能说明**: 基于生成的大纲和原始内容，使用大语言模型生成完整的PPT HTML内容

**请求参数**:
- **session_dir** (str, 必填): 会话目录路径
- **model** (str, 必填): 使用的大语言模型名称
- **prompt** (str, 可选): 用户额外的提示要求，默认为空字符串

**请求方式**: `multipart/form-data`

**响应方式**: `text/event-stream` (服务器发送事件流)

**响应数据格式**:
```
数据流格式:
data: {"content": "HTML内容片段"}

完成信号:
data: {"done": true}

错误信号:
data: {"ok": false, "error": true, "message": "错误信息"}
```

**生成内容结构**:
1. **封面页**: 包含标题、发言人、日期
2. **内容页**: 基于大纲逐页生成，包含具体内容
3. **结束页**: PPT结束页面

**功能流程**:
1. 读取 `outline.json` 大纲文件
2. 读取 `input.txt` 原始内容
3. 生成封面页HTML并流式输出
4. 逐页生成内容页HTML并流式输出
5. 生成结束页HTML并流式输出
6. 将完整HTML保存为 `result.html`
7. 每个页面生成最多重试3次

**错误响应**:
- `400`: `outline.json` 文件不存在
- `500`: 读取PPT大纲失败或PPT生成失败
Ran tool
### 4. 下载PPT接口

**接口地址**: `POST /download`

**功能说明**: 下载由HTML代码转换得到的PPTX文件

**请求参数**:
- **session_dir** (str, 必填): 会话目录路径

**请求方式**: `multipart/form-data`

**响应方式**: `FileResponse` (文件下载响应)

**响应内容**: 返回生成的 `.pptx` 文件供用户下载

**功能流程**:
1. 验证会话目录中 `result.html` 文件是否存在
2. 如果文件存在，返回文件下载响应
3. 如果文件不存在，返回错误响应

**错误响应**:
- `400`: `result.html` 文件不存在
- `500`: 下载PPT失败

### 5. 修改大纲接口

**接口地址**: `POST /modify_outline`

**功能说明**: 修改已生成的PPT大纲内容

**请求参数**:  
- **session_dir** (str, 必填): 会话目录路径
- **outline** (str, 必填): 新的大纲内容（JSON字符串格式）

**请求方式**: `multipart/form-data`

**响应数据**:  
```json
{
  "status": "success", 
  "message": "outline修改成功", 
  "outline": {"title": "演示文稿标题", "sections": [...]}
}
```

**功能流程**:  
1. 验证会话目录中 `outline.json` 文件是否存在
2. 校验传入的大纲是否为合法的JSON格式
3. 覆盖写入 `outline.json` 文件
4. 返回修改结果和更新后的大纲内容

**错误响应**:  
- `400`: `outline.json` 文件不存在或无效的JSON格式
- `500`: 修改PPT大纲失败

### 6. 清理Session接口

**接口地址**: `DELETE /cleanup_session`

**功能说明**: 清理指定的session文件夹，删除所有相关文件和目录

**请求参数**:
- **session_dir** (str, 必填): 要清理的会话目录路径（作为查询参数传递）

**请求方式**: `Query Parameters`

**响应数据**:
```json
{
  "message": "会话文件夹已成功删除",
  "session_dir": "/app/output/{session_id}"
}
```

**功能流程**:
1. 验证session目录路径是否在允许的output目录下
2. 检查目录是否存在
3. 如果存在，则删除整个session目录及其所有内容
4. 返回清理结果

**错误响应**:
- `400`: 无效的session目录路径
- `500`: 删除会话文件夹失败

**使用场景**:
- 前端页面刷新或关闭时清理临时session
- 手动清理不需要的session文件夹
- 释放磁盘空间

**请求示例**:
```
DELETE /cleanup_session?session_dir=/app/output/abc-123-def
```

---

## 接口调用流程

### 标准PPT生成流程
1. **第一步**: 调用**文件上传接口** `/upload` 接口上传文件，获取 `session_dir`
2. **第二步**: 调用**生成大纲接口** `/generate_outline` 接口基于上传的文件内容生成PPT大纲
3. **第三步**: (可选) 调用**修改大纲接口** `/modify_outline` 接口修改已生成的PPT大纲
4. **第四步**: 调用**生成PPT接口** `/generate_ppt` 接口生成完整PPT内容
5. **第五步**: 调用**下载PPT接口** `/download` 接口下载生成的PPT文件
6. **第六步**: (可选) 调用**清理Session接口** `/cleanup_session` 清理临时文件

### Session管理建议
- **前端页面刷新/关闭时**: 调用 `/cleanup_session` 清理当前session
- **（TODO）定期清理**: 后端自动清理超过7*24小时的旧session文件夹


## 测试样例

### 测试文件说明
- 参考测试脚本：`/app/backend/ppt_test_api.py`
- 该脚本提供了完整的API接口测试用例，包括文件上传、大纲生成、PPT生成、Session清理等功能

### 使用测试文件的步骤

#### 1. 获取后端容器信息
```bash
docker ps
```
找到后端容器ID

#### 2. 进入容器环境
```bash
docker exec -it [后端容器ID] /bin/bash
```

#### 3. 准备测试目录
```bash
mkdir -p /app/output/test_files
```

#### 4. 复制测试文件到容器
在本地终端执行：
```bash
docker cp [本地测试文件路径] [后端容器ID]:/app/output/test_files/
```

#### 5. 运行测试脚本
在容器内执行：
```bash
cd /app/backend
python ppt_test_api.py
```

### 支持的测试文件格式
- PDF文件（如：演示文档.pdf）
- DOCX文件（如：Word文档.docx）  
- TXT文件（如：纯文本.txt）
