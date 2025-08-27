# 配置Nginx指南

## 步骤

1. 修改`nginx.conf`内容
2. 检查配置内容是否正确，命令：`nginx -t`，确认输出内容如下，有ok及successful。
```bash
nginx: the configuration file /etc/nginx/nginx.conf syntax is ok
nginx: configuration file /etc/nginx/nginx.conf test is successful
```
3. 重启nginx，命令：`nginx -s reload`

## 注意事项

- 因nginx无法读取环境变量动态配置，故其中的内容需固定写死。因此默认转发ip、port为生产环境的配置。测试环境需手动修改

## DeepResearch的nginx.conf配置

```conf
# DeepResearch-前端
location /agentV2/general-agent/deep-research {
    proxy_pass http://<ip>:<port>; # 此处需根据实际情况修改
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Host $host:$remote_port;
    proxy_set_header Origin $scheme://$host:$remote_port;
    proxy_set_header Via "nginx";
    proxy_buffering off; # 禁用缓冲，确保实时传输
    proxy_cache off; # 禁用缓存，避免流式数据被缓存
    proxy_request_buffering off; # 禁用请求缓冲
    charset utf-8;
    proxy_set_header Accept-Encoding ""; # 禁用压缩，避免特殊字符被破坏
    proxy_http_version 1.1; # 支持长连接和流式传输
}

# DeepResearch-后端
location /agentV2/general-agent/deep-research/backend {
    proxy_pass http://<ip>:<port>; # 此处需根据实际情况修改
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Host $host:$remote_port;
    proxy_set_header Origin $scheme://$host:$remote_port;
    proxy_set_header Via "nginx";
    proxy_buffering off; # 禁用缓冲，确保实时传输
    proxy_cache off; # 禁用缓存，避免流式数据被缓存
    proxy_request_buffering off; # 禁用请求缓冲
    charset utf-8;
    gzip off;
    client_max_body_size 100M;
    proxy_set_header Cache-Control no-cache;
    proxy_read_timeout 600s;
    proxy_send_timeout 600s;
    proxy_set_header Accept-Encoding ""; # 禁用压缩，避免特殊字符被破坏
    proxy_http_version 1.1; # 支持长连接和流式传输
}
```

## Assistant Api的nginx.conf配置

```conf
# Assistant API-前端
location /agentV2/general-agent/assistant-api {
    proxy_pass http://<ip>:<port>; # 此处需根据实际情况修改
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Host $host:$remote_port;
    proxy_set_header Origin $scheme://$host:$remote_port;
    proxy_set_header Via "nginx";
    proxy_buffering off; # 禁用缓冲，确保实时传输
    proxy_cache off; # 禁用缓存，避免流式数据被缓存
    proxy_request_buffering off; # 禁用请求缓冲
    charset utf-8;
    proxy_set_header Accept-Encoding ""; # 禁用压缩，避免特殊字符被破坏
    proxy_http_version 1.1; # 支持长连接和流式传输
}

# Assistant API-后端
location /agentV2/general-agent/assistant-api/backend {
    proxy_pass http://<ip>:<port>; # 此处需根据实际情况修改
    proxy_set_header Host $host;
    proxy_set_header X-Real-IP $remote_addr;
    proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
    proxy_set_header X-Forwarded-Host $host:$remote_port;
    proxy_set_header Origin $scheme://$host:$remote_port;
    proxy_set_header Via "nginx";
    proxy_buffering off; # 禁用缓冲，确保实时传输
    proxy_cache off; # 禁用缓存，避免流式数据被缓存
    proxy_request_buffering off; # 禁用请求缓冲
    charset utf-8;
    gzip off;
    client_max_body_size 100M;
    proxy_set_header Cache-Control no-cache;
    proxy_read_timeout 600s;
    proxy_send_timeout 600s;
    proxy_set_header Accept-Encoding ""; # 禁用压缩，避免特殊字符被破坏
    proxy_http_version 1.1; # 支持长连接和流式传输
}
```