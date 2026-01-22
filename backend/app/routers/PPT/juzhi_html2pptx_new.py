from pathlib import Path
import requests
import json
import uuid
import time
import base64
import hashlib
import random 
import string
import os
import logging
from typing import List
import mimetypes
import math
from app.config import settings
logger = logging.getLogger(__name__)

# 根据环境变量动态导入 磐智 API 客户端
# dev: 开发环境, test: 测试环境, prod: 生产环境
if settings.app_env == "dev":
    BASE_URL = "http://172.16.251.142:9050/html2pptx/test/upload" 
    logger.info(f"使用开发环境聚智html2pptx_url:{BASE_URL}")
elif settings.app_env == "test":
    BASE_URL = "http://10.250.142.4:9050/html2pptx/test/upload"
    logger.info(f"使用测试环境聚智html2pptx_url:{BASE_URL}")
elif settings.app_env == "prod":
    BASE_URL = "http://10.246.162.200:9050/html2pptx/test/upload"
    logger.info(f"使用生产环境聚智html2pptx_url:{BASE_URL}")
else:
    # 默认使用办公环境
    BASE_URL = "http://172.16.251.142:9050/html2pptx/test/upload" 
    logger.info(f"使用开发环境聚智html2pptx_url:{BASE_URL}")

# --- 配置 ---
# BASE_URL = "http://10.246.162.200:9050/html2pptx/test/upload" # 生产
# BASE_URL = "http://172.16.251.142:9050/html2pptx/test/upload" # 本地
# BASE_URL = "http://10.250.142.4:9050/html2pptx/test/upload" # 测试
TIMEOUT_SECONDS = 300 # 有些转换可能耗时较长
appid = "mcptools"  # use your appid
appkey = "40137e7ea0461540fcebfe7a9296a7e4"  # use your appkey
capabilityname = BASE_URL.split('/')[3] # "appname"

def encode_base64(raw_text):
    return str(base64.b64encode(json.dumps(raw_text).encode("utf-8")), "utf-8")

def decode_base64(raw_text):
    return str(base64.b64decode(raw_text), "utf-8")

def cal_md5(raw_text):
    return hashlib.md5(bytes(raw_text, encoding="utf8")).hexdigest()

def create_header(appkey, appid, capability_name, content_type=None):
    capname = capability_name.ljust(24, '0')

    uuid = ''.join(random.sample(string.ascii_letters + string.digits, 32))
    csid = appid + capname + uuid
    print(csid)
    xServerParam = {"appid": appid, "csid": csid}
    xServerParam = str(base64.b64encode(json.dumps(xServerParam).encode('utf-8')), encoding="utf8")

    xCurTime = str(time.time().__round__())
    sum_ = appkey + xCurTime + str(xServerParam)

    xCheckSum = hashlib.md5(sum_.encode("utf-8")).hexdigest()

    header = {
        "X-Server-Param": str(xServerParam),
        "X-CurTime": xCurTime,
        "X-CheckSum": xCheckSum,
        # "Content-Type": "application/json;charset=utf8",
    }
    
    if content_type:
        header["Content-Type"] = content_type
    return header

def html2pptx(html_file: Path, images: List[Path], output_filename: Path):
    headers = create_header(appkey, appid, capabilityname)
    try:
        with open(html_file, 'rb') as f:
            # files_payload = [('file', (str(html_file), f, 'text/html'))]
            files_payload = [('file', ("result.html", f, 'text/html'))]
            open_handlers = []
            try:
                if images:
                    logger.info(f"上传{len(images)}张图片")
                    for im in images:
                        # 作为图片文件直接上传（images）
                        mime, _ = mimetypes.guess_type(str(im))
                        if not mime:
                            mime = 'image/png'
                        fh = open(im, 'rb')
                        open_handlers.append(fh)
                        files_payload.append(('images', (im.name, fh, mime)))       
                else:
                    logger.info(f"无图片。将仅上传HTML文件。")
                response = requests.post(BASE_URL, files=files_payload, timeout=TIMEOUT_SECONDS, headers=headers)
            finally:
                for fh in open_handlers:
                    try: fh.close()
                    except Exception: pass

        logger.info(f"HTML2PPTX服务器返回状态码: {response.status_code}")
        if response.status_code == 200:
            with open(output_filename, 'wb') as f:
                f.write(response.content)
            logger.info(f"✅ HTML2PPTX成功! 已保存为 '{output_filename}' ({os.path.getsize(output_filename)} 字节)。")
            return output_filename
        else:
            logger.error(f"HTML2PPTX服务器响应: {response.text[:200]}...")
            return None

    except requests.exceptions.RequestException as e:
        logger.error(f"HTML2PPTX请求期间发生错误: {str(e)}")
        return None

if __name__ == "__main__":
    session_id = "55a176c0-bb25-43a7-91f9-977ea03f2c6a"
    HTML_FILE = Path(f"/app/output/{session_id}") / "result.html"
    from html_parser import extract_image_references
    with open(HTML_FILE, "r") as f:
        html = f.read()
    images = extract_image_references(html)
    images = [Path(f"/app/output/{session_id}/images/{img}") for img in images]
    html2pptx(HTML_FILE, images, Path(f"result.pptx"))