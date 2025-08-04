import requests
import uuid
import time
import base64
import json
import hashlib

def encode_base64(raw_text):
#     return base64.b64encode(json.dumps(raw_text, sort_keys=True).encode("utf-8"))
    return str(base64.b64encode(json.dumps(raw_text, sort_keys=True).encode('utf-8')), encoding="utf8")

def decode_base64(raw_text):
    return str(base64.b64decode(raw_text), "utf-8")

def cal_md5(raw_text_list):
    return hashlib.md5(bytes(raw_text_list, encoding="utf8")).hexdigest()

def get_capability_name_24(raw_capabilityname):
    """
    capabilityname需24位，不足补0.
    """
    capabilityname_list = list(raw_capabilityname)
    while len(capabilityname_list) < 24:
        capabilityname_list.append("0")
    capabilityname = "".join(capabilityname_list)
    return capabilityname


# url = "http://172.16.251.142:9050/qwen3-32b/ascend/v1/chat/completions"
# url = "http://172.16.251.142:9050/qwen3-14b/ascend/v1/chat/completions"
# url = "http://172.16.251.142:9050/qwen3-14b/ascend/v1/chat/completions"
# url = "http://10.255.131.60:9050/qwen2.5-72b-instruct"

#容器内
url = "http://172.16.251.142:9050/qwen3_coder/v1/chat/completions"

# base64编码相关参数
# appid = ""
# appkey = ""
appid = "zntyqmod"  # 使用您的appid
appkey = "b21d361995c2e84aac68c72910197da1"  # 使用您的appkey
capabilityname = "longshortmem"
_uuid = "".join(str(uuid.uuid4()).split('-'))

capabilityname = get_capability_name_24(capabilityname)

# 设置请求头参数c
X_Server_Param = {
    "appid": f"{appid}",
    "csid": f"{appid}{capabilityname}{_uuid}",
}

# X_Server_Param = {"csid":"jfoutseaarchWebBot00000000000000Hdacdb7c74854c20a1c2251386b31779","appid":"jfoutsea"}
X_Server_Param = encode_base64(X_Server_Param)
X_CurTime = str(int(time.time()))
# X_CheckSum = "b48fbaf9c252881151e623b9b3b6a442"
X_CheckSum = cal_md5(appkey+X_CurTime+X_Server_Param)
headers = {
    "Content-Type": "application/json; charset=utf-8",
    "X-Server-Param": X_Server_Param,
    "X-CurTime": X_CurTime,
    "X-CheckSum": X_CheckSum
}


tools = [
    {
        "type": "function",
        "function": {
            # "name": "get_weather",  # 函数名称
            "name": "获取天气信息",  # 函数名称
            "description": "Get the current weather for a location",
            "parameters": {
                "type": "object",
                "properties": {
                    "location": {  # 参数元信息
                        "type": "string",
                        "description": "The city and state, e.g. San Francisco, CA",  # 参数含义
                    },
                    "unit": {
                        "type": "string",
                        "enum": ["celsius", "fahrenheit"],
                        "description": "The unit of temperature to return"
                    },
                },
                "required": ["location"],  # 需要的参数
            },
        }
    }
]


data = {
  # "model": "qwen3",
  "model": "qwen3_coder",
  "messages": [
      {
          "role": "user",
          "content": "给我写三国演义观后感30字"
        },
  ],
  # 'tool_choice': "auto",
  # 'tools': tools,
  "stream": False
    # 'tools': tools,
    # 'tool_choice': "auto"
}
data = json.dumps(data)

import time

# while 1:
res = requests.post(url, headers=headers, data=data, stream=True)
response_headers = res.headers

for i in res.iter_lines():
    print(i.decode("utf8"))

