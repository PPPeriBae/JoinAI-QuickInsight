import requests
import os
import time
import json
from typing import Optional

import base64
import hashlib
import math
import uuid
from datetime import datetime
import logging

logger = logging.getLogger(__name__)

# --- 配置 ---
# BASE_URL = "http://10.246.162.200:9050/qw" # 生产
BASE_URL = "http://172.16.251.142:9050/qw" # 本地
# BASE_URL = "http://10.250.142.4:9050/qw" # 测试

def create_task(data: dict):
    """创建任务"""
    url = f"{BASE_URL}/create"
    httpParam = Http_Param(URL=url,
                           APPID='generimg', 
                           APPKey='3ccb8fc193602f4dd378d9e32a4e6f27')
    httpHeader = httpParam.create_header()

    prompt = data.get("input")
    width = str(data.get("width") or 1024)
    height = str(data.get("height") or 768)

    payload = {
        "input": prompt,
        "width": width,
        "height": height,
        "passData": ""
    }
    
    try:
        response = requests.post(url, headers=httpHeader, json=payload)
        response.raise_for_status()
        result = response.json()
        
        if result.get("code") == "2000":
            task_info = result.get("data", {})
            print(f"任务创建成功，task_info: {task_info}")
            return task_info
        else:
            print(f"任务创建失败: {result.get('msg')}")
            return None
    except requests.exceptions.RequestException as e:
        print(f"创建任务请求失败: {e}")
        return None
    except json.JSONDecodeError as e:
        print(f"解析响应失败: {e}")
        return None

def check_task_status(task_info):
    """轮询检查任务状态"""
    if not task_info:
        print("无效的task_info")
        return False
    
    # 将task_info转换为查询参数
    if isinstance(task_info, dict):
        task_info_str = json.dumps(task_info)
    else:
        task_info_str = str(task_info)
    
    url = f"{BASE_URL}/jindu"
    params = {
        "task_info": task_info_str
    }
    
    httpParam = Http_Param(URL=url,
                           APPID='generimg', 
                           APPKey='3ccb8fc193602f4dd378d9e32a4e6f27')
    httpHeader = httpParam.create_header()
    
    max_attempts = 60  # 最大尝试次数，避免无限循环
    attempt = 0
    
    while attempt < max_attempts:
        try:
            response = requests.get(url, params=params, headers=httpHeader)
            response.raise_for_status()
            result = response.json()
            
            code = result.get("code")
            msg = result.get("msg", "")
            data = result.get("data", "")
            
            print(f"检查状态 [{attempt + 1}/{max_attempts}]: code={code}, data={data}")
            
            if code == "2000":
                print("任务生成完成!")
                return True
            elif code == "2001":
                print(f"任务生成中: {data}")
            else:
                print(f"任务状态异常: {msg}")
                return False
                
            # 等待5秒后再次检查
            time.sleep(5)
            attempt += 1
            
        except requests.exceptions.RequestException as e:
            print(f"检查状态请求失败: {e}")
            return False
        except json.JSONDecodeError as e:
            print(f"解析状态响应失败: {e}")
            return False
    
    print("任务超时，未在预期时间内完成")
    return False

def download_image(task_info, output_path: str):
    """下载生成的图片"""
    if not task_info:
        print("无效的task_info")
        return False
    
    # 构建下载URL
    download_url = f"{BASE_URL}/download"
    httpParam = Http_Param(URL=download_url,
                           APPID='generimg', 
                           APPKey='3ccb8fc193602f4dd378d9e32a4e6f27')
    httpHeader = httpParam.create_header()
    
    # 确保task_info是字典格式
    if isinstance(task_info, str):
        try:
            task_info = json.loads(task_info)
        except json.JSONDecodeError:
            print("task_info格式错误")
            return False
    
    params = {
        "task_info": json.dumps(task_info)
    }
    
    try:
        response = requests.get(download_url, params=params, headers=httpHeader, stream=True)
        response.raise_for_status()
        
        # 检查响应内容类型，确保是图片
        content_type = response.headers.get('content-type', '')
        if 'image' not in content_type:
            print(f"响应不是图片类型: {content_type}")
            return False
        
        # 保存图片
        with open(output_path, "wb") as f:
            for chunk in response.iter_content(chunk_size=8192):
                f.write(chunk)
        
        print(f"图片下载成功: {output_path}")
        return True
        
    except requests.exceptions.RequestException as e:
        print(f"下载图片失败: {e}")
        return False

def generate_image(data: dict, output_dir: str, filename: Optional[str] = None) -> str:
    """
    图像生成入口

    Args:
        data: 输入数据，必须包含提示词（data["input"]）
        output_dir: 输出目录
        filename: 输出文件名（可选）

    Returns:
        str: 生成的图片文件名
    """
    if not filename:
        filename = f"{uuid.uuid4().hex}.png"

    os.makedirs(output_dir, exist_ok=True)
    output_path = f"{output_dir.rstrip('/')}/{filename}"

    task_info = create_task(data)
    if not task_info:
        raise RuntimeError("创建任务失败")

    if not check_task_status(task_info):
        raise RuntimeError("任务状态检查失败")

    if not download_image(task_info, output_path):
        raise RuntimeError("图片下载失败")

    return filename


def main():
    """主函数"""
    print("=== 开始创建任务 ===")

    data = {
        "input": "Help me design a hot pot shop publicity map, the style of the picture is cartoon.",
        "width": "1024",
        "height": "768",
        "passData": ""
    }

    try:
        filename = generate_image(data, ".", "re.png")
        print(f"所有操作完成: {filename}")
    except Exception as e:
        print(f"生成失败: {e}")
        
class Http_Param(object):
    # 初始化
    def __init__(self, URL, APPID, APPKey):
        self.URL = URL
        self.APPID = APPID
        self.APPKey = APPKey

    # 生成url
    def create_header(self):
        appid = self.APPID
        appKey = self.APPKey
        uuid = getUUID()
        # 24 + 32 + 8
        appName = self.URL.split('/')[3]
        for i in range(24 - len(appName)):
            appName += "0"
        capabilityname = appName
        # print(len(capabilityname))
        csid = appid + capabilityname + uuid
        print(f'csid:{csid}')
        tmp_xServerParam = {
            "appid": appid,
            "csid": csid
        }
        xCurTime = str(math.floor(time.time()))
        xServerParam = str(base64.b64encode(json.dumps(tmp_xServerParam).encode('utf-8')), encoding="utf8")
        # turn to bytes
        xCheckSum = hashlib.md5(bytes(appKey + xCurTime + xServerParam, encoding="utf8")).hexdigest()

        header = {
            "appKey": appKey,
            "X-Server-Param": xServerParam,
            "X-CurTime": xCurTime,
            "X-CheckSum": xCheckSum,
            "content-type": "application/json"
        }
        return header


def getUUID():
    return "".join(str(uuid.uuid4()).split("-"))

if __name__ == "__main__":
    main()