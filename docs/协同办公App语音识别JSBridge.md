# 协同办公App语音识别能力方案
## 4.5.24 初始化语音识别
### 能力说明
该能力用于初始化语音识别，**能力名**为`initSpeechFloating`

### 4.5.24.1 调用参数
| 参数 | 数据类型 | 是否必选(Y/N) | 描述 |
| ---- | ---- | ---- | ---- |
| data | object | Y | 整体入参对象 |
| data.floatingType | String | Y | 1代表只可输入文字 |
| data.callback | function | Y | 按住说话发送后的回调方法 |
| callback.operationType | String | Y | 0=取消语音输入控件；1=说话时间太短；2=成功获取文字/语音信息 |
| callback.voiceMessage | object | Y | 仅operationType为2时返回，包含具体语音/文字内容 |
| voiceMessage.messageType | string | Y | 0=文字；1=音频 |
| voiceMessage.messageText | string | Y | 文本信息 |
| voiceMessage.messageVoiceFilePath | string | Y | 音频的绝对路径 |

### 4.5.24.2 示例（JavaScript）
```javascript
moaBridge.initSpeechFloating({
    floatingType: "1",
    callback: (data) => { 
        console.log(data) 
        // 返回数据格式：{operationType: 1,voiceMessage: { messageType: "", messageText: "", messageVoiceFilePath: "" }}
    }
})
```

### 4.5.24.3 能力支持版本
| 客户端 | 版本号 |
| ---- | ---- |
| iOS | 3.2.86 |
| Android | 3.2.86 |

---

## 4.5.25 显示语音识别浮窗
### 能力说明
该能力用于显示语音识别浮窗，**能力名**为`showSpeechFloatWithAnimation`

### 4.5.25.1 调用参数
无调用参数

### 4.5.25.2 示例（JavaScript）
```javascript
moaBridge.showSpeechFloatWithAnimation()
```

### 4.5.25.3 能力支持版本
支持iOS、Android客户端（无明确版本号限制）

---

## 4.5.26 隐藏语音识别浮窗
### 能力说明
该能力用于隐藏语音识别浮窗，**能力名**为`hideSpeechFloatWithAnimation`

### 4.5.26.1 调用参数
无调用参数

### 4.5.26.2 示例（JavaScript）
```javascript
moaBridge.hideSpeechFloatWithAnimation()
```

### 4.5.26.3 能力支持版本
| 客户端 | 版本号 |
| ---- | ---- |
| iOS | 3.2.86 |
| Android | 3.2.86 |

---

## 4.5.27 销毁悬浮按钮
### 能力说明
该能力用于销毁悬浮按钮，**能力名**为`dismissSpeechFloating`

### 4.5.27.1 调用参数
无调用参数

### 4.5.27.2 示例（JavaScript）
```javascript
moaBridge.dismissSpeechFloating()
```

### 4.5.27.3 能力支持版本
文档未标注具体版本号，支持iOS、Android客户端


# 4.6.28 语音转文字
## 4.6.28.1 方法
### 能力说明
该能力用于语音转文字

### 能力名
transferAudioToTxt

---

## 4.6.28.2 参数
| 参数名称       | 数据类型 | 是否必选（Y/N） | 描述                                                                 |
|----------------|----------|-----------------|----------------------------------------------------------------------|
| data           | object   | Y               | 参数集合                                                             |
| ——audioFile    | String   | Y               | 音频文件的base64串                                                   |
| callBack       | function | Y               | 回调方法                                                             |
| result         | object   | Y               | 返回值集合                                                           |
| ——success      | String   | Y               | 是否成功，"1"：成功，"0"：失败                                        |
| ——text         | String   | Y               | 语音转文字结果，success = "1"时返回结果；success = "0"时为空         |
| ——errorMsg     | function | N               | 语音转文字失败信息，success = "1"时返回空；success = "0"时为失败信息 |

---

## 4.6.28.3 示例（JavaScript）
```javascript
moaBridge.transferAudioToTxt({
    audioFile: "base64",
    callBack: function(data) {
        console.log(data);
    }
})
```

---

## 4.6.28.4 能力支持版本
| 客户端 | 版本号 |
|--------|--------|
| iOS    | 3.2.72 |
| Android| 3.2.72 |

