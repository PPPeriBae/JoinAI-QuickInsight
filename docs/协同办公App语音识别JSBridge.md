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

我可以帮你整理**语音识别相关能力的调用流程清单**，方便你梳理完整的功能调用步骤，需要吗？