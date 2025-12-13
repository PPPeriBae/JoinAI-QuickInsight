# 协同办公App文件处理相关能力方案
## 版本校验代码（JavaScript，适配版本3.2.20）
```javascript
const major = 3; 
const minor = 2;
const patch = 20;

if (!version) { 
    const version = moaBridge.getVersionByUA();
    // 非moa环境
    return;
}

const versionList = version.split('.').map((item) => parseInt(item));
if (versionList.length !== 3) { 
    // 版本号码有误 
    return;
}

if (!(versionList[0] >= major && versionList[1] >= minor && versionList[2] >= patch)) {
    // 版本号不符
    return;
}
```

---

## 4.1 文件相关端能力
### 4.1.1 文件预览
#### 能力说明
该能力用于点击三方附件进行预览，**能力名**为`preview`

#### 4.1.1.1 参数
| 参数名称 | 数据类型 | 是否必选(Y/N) | 描述 |
| ---- | ---- | ---- | ---- |
| url | String | Y | 文件下载地址（绝对路径），推荐使用核心区（办公网）地址；为满足安全部门监管要求，生产环境建议使用企业内网域名 |
| fileName | String | Y | 文件名称 |
| cookie | String | N | 部分文件限制越权查看，以Session方式在文件服务中管理，可按HTTP Cookie(RFC6265)定义形式设置 |

#### 4.1.1.2 示例（JavaScript）
```javascript
moaBridge.preview({ 
    url:"http://oa.hq.cmcc/fileService/download/?id=1", 
    fileName:"1个示例文件", 
    cookie:"name=zhangsan;uniqueId=10001;..."
})
```

#### 4.1.1.3 备注
需优先向基础平台部申请从协同办公平台核心区到文件服务核心区的网络策略

#### 4.1.1.4 能力支持版本
| 客户端 | 版本号 |
| ---- | ---- |
| iOS | 3.2.20 |
| Android | 3.2.20 |

---

### 4.1.2 文件下载
#### 能力说明
该能力用于文件下载，**能力名**为`download`

#### 4.1.2.1 参数
| 参数名称 | 数据类型 | 是否必选(Y/N) | 描述 |
| ---- | ---- | ---- | ---- |
| fileName | String | Y | 文件名称 |
| url | String | N | 文件下载地址（绝对路径），推荐使用核心区（办公网）地址；为满足安全部门监管要求，生产环境建议使用企业内网域名；委托协同办公平台作为代理时需设置 |
| base64 | String | N | 文件流Base64编码字符串，使用自定义下载方式时设置 |
| cookie | String | N | 部分文件限制越权查看，以Session方式在文件服务中管理，可按HTTP Cookie(RFC6265)定义形式设置 |
| uid | String | N | 文件唯一编码（如文件下载地址的HASH值），存在多个待下载资源时可设置 |
| enableUploadToKnowledgeBase | Boolean | Y | 控制是否启用向知识库上传的功能 |
| appId | String | N | 当`enableUploadToKnowledgeBase`为true时为必填项，用于验证应用身份 |
| fileSize | String | N | 文件大小，用于判断是否可实现上传 |
| fileType | String | N | 当`enableUploadToKnowledgeBase`为true时必传，5代表公文预览 |
| disableToShare | Boolean | N | 是否禁用分享 |

#### 4.1.2.2 示例（JavaScript）
```javascript
// 委托协同办公平台代理
moaBridge.download({
    uid:"hash of URL",
    fileName:"1个示例文件",
    url:"http://oa.hq.cmcc/fileService/download/?id=1",
    cookie:"name=zhangsan;uniqueId=10001;...",
    headers:{
        aaaaaa:'xxxxxxxxxxxxxxxxxx'
    }
})

// 自定义下载
moaBridge.download({ 
    uid:"unique id to file",
    fileName:"一个示例文件",
    base64:"base64 of file"
})
```

#### 4.1.2.3 备注
以委托协同办公平台作为代理方式下载文件时，需优先向基础平台部申请从协同办公平台核心区到文件服务核心区的网络策略

#### 4.1.2.4 能力支持版本
| 客户端 | 版本号 |
| ---- | ---- |
| iOS | 3.2.20 |
| Android | 3.2.20 |

---

### 4.1.3 浏览App内已下载的文件
#### 能力说明
该能力用于对已下载的文件进行预览，**能力名**为`loadFile`

#### 4.1.3.1 参数
| 参数名称 | 数据类型 | 是否必选(Y/N) | 描述 |
| ---- | ---- | ---- | ---- |
| fileName | String | Y | 文件名称，需与`download`方法输入的fileName一致 |

#### 4.1.3.2 示例（JavaScript）
```javascript
moaBridge.loadFile({ 
    fileName:"一个示例文件"
})
```

#### 4.1.3.3 能力支持版本
| 客户端 | 版本号 |
| ---- | ---- |
| iOS | 3.2.20 |

# 4.1.8 文件选择器能力
## 能力说明
该能力用于选择文件时调起文件选择器

## 能力名
fileSelector

---

## 4.1.8.1 调用参数
| 参数名称       | 数据类型 | 是否必选（Y/N） | 描述               |
|----------------|----------|-----------------|--------------------|
| callback       | Function | Y               | 回调函数           |
| --result       | object   | Y               | 返回数据           |
| ----file_size  | String   | Y               | 大小               |
| ----app_uuid   | String   | Y               | 客户端uuid         |
| ----file_hash  | String   | Y               | 根据文件生成加密值 |
| ----file_path  | String   | Y               | 文件地址           |

---

## 4.1.8.2 示例（JavaScript）
```javascript
moaBridge.fileSelector((data) => {
    console.log(data);//{
                      //    "result":
                      //    [
                      //        {
                      //            "file_size": "3733",
                      //            "app_uuid": "72068a8f8560f1b8344d54bbebd1fb1f",
                      //            "file_hash": "b7e427c1fc41f90d173d0d71ddf5ab08",
                      //            "file_path": "/var/mobile/Containers/Data/Application/3C76CFC8-FFDF-47D7-82BB-46B2C50AFC19/Documents/moa_temp_file/activitySwitch.text"
                      //        }
                      //    ]
                      //}
})
```

---

## 4.1.8.3 能力支持版本
| 客户端 | 版本号 |
|--------|--------|
| iOS    | 3.2.22 |
| Android| 3.2.22 |

