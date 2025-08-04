# FastAPI后端Dockerfile - Alpine基础镜像
FROM node:20-alpine as base

# 设置工作目录
WORKDIR /app

# 安装系统依赖和Python
RUN apk add --no-cache \
    python3 \
    py3-pip \
    python3-dev \
    gcc \
    musl-dev \
    curl \
    wget \
    ca-certificates \
    build-base \
    linux-headers

# 创建Python符号链接
RUN ln -sf /usr/bin/python3 /usr/bin/python
RUN ln -sf /usr/bin/pip3 /usr/bin/pip

# 复制依赖文件
COPY requirements.txt .

# 安装Python依赖
RUN pip install --no-cache-dir -r requirements.txt

# 开发阶段
FROM base as development

# 安装开发依赖
RUN pip install --no-cache-dir uvicorn[standard] watchfiles

# 复制应用代码
COPY . .

# 暴露端口
EXPOSE 8000

# 开发模式启动命令（支持热重载）
CMD ["python", "-m", "uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--reload"]

# 生产阶段
FROM base as production

# 复制应用代码
COPY . .

# 暴露端口
EXPOSE 8000

# 生产模式启动命令
CMD ["python", "start.py"]
