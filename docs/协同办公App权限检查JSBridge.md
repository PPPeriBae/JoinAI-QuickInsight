# 协同办公App权限检查能力方案
## 适用客户端
iOS、Android

---

## 4.2.2 查询用户是否已授权App访问相册
### 能力说明
该能力用于查询App是否可以访问相册，**能力名**为`getAlbumAuthorityState`

### 4.2.2.1 参数
| 参数名称 | 数据类型 | 是否必选(Y/N) | 描述 |
| --- | --- | --- | --- |
| callback | String | Y | 回调函数名，接收授权状态(true/false)，需定义在全局（作用域window） |

### 4.2.2.2 示例（JavaScript）
```javascript
window.onGotAlbumAuthority=(state)=>{ 
    console.log(state);//true 成功 false 失败
}
moaBridge.getAlbumAuthorityState({ 
    callback:"onGotAlbumAuthority"
})
```

### 4.2.2.3 备注
现网V2.7.1，与截至2021年11月9日的Beta V2.7.2，仅在iOS操作系统可以获取实际权限，Android操作系统获取状态始终是true

### 4.2.2.4 能力支持版本
支持iOS、Android客户端

---

## 4.2.3 查询用户是否已授权App使用相机
### 能力说明
该能力用于查询App是否可以使用相机，**能力名**为`getCameraAuthorityState`

### 4.2.3.1 参数
| 参数名称 | 数据类型 | 是否必选(Y/N) | 描述 |
| --- | --- | --- | --- |
| callback | String | Y | 回调函数名，接收授权状态(true/false)，需定义在全局（作用域window） |

### 4.2.3.2 示例（JavaScript）
```javascript
window.onGotCameraAuthority=(state)=>{ 
    console.log(state);//true 成功 false 失败
}
moaBridge.getCameraAuthorityState({
    callback:"onGotCameraAuthority"
})
```

### 4.2.3.3 备注
现网V2.7.1，与截至2021年11月9日的Beta V2.7.2，仅在iOS操作系统可以获取实际权限，Android操作系统获取状态始终是true

### 4.2.3.4 能力支持版本
| 客户端 | 版本号 |
| --- | --- |
| iOS | 3.2.20 |
| Android | 3.2.20 |

---

## 4.2.4 同步查询用户是否已授权App访问相册及使用相机
### 能力说明
该能力用于同步查询App是否可以使用相机并访问相册，**能力名**为`getAlbumAndCameraAuthority`

### 4.2.4.1 参数
| 参数名称 | 数据类型 | 是否必选(Y/N) | 描述 |
| --- | --- | --- | --- |
| callback | String | Y | 回调函数名，接收授权状态(true/false)，需定义在全局（作用域window） |

### 4.2.4.2 示例（JavaScript）
```javascript
window.onGotAlbumAndCameraAuthority=function(state){ 
    console.log(state);//true 成功 false 失败
}
moaBridge.getAlbumAndCameraAuthority({ 
    callback:"onGotAlbumAndCameraAuthority"
})
```

### 4.2.4.3 能力支持版本
支持iOS、Android客户端

---

## 4.2.5 麦克风权限检测
### 能力说明
该能力用于查询App是否可以使用麦克风，**能力名**为`getAudioAuthorizeState`

### 4.2.5.1 参数
| 参数名称 | 数据类型 | 是否必选(Y/N) | 描述 |
| --- | --- | --- | --- |
| callback | Function | Y | 回调函数 |
| callback参数 | Boolean | Y | 接收授权状态(true/false) |

### 4.2.5.2 示例（JavaScript）
```javascript
// 方式1
function xxxxcallback(Boolean) { 
    console.log(Boolean); //true 成功 false失败
}
moaBridge.getAudioAuthorizeState(xxxxcallback)

// 方式2
moaBridge.getAudioAuthorizeState(function(Boolean){
    console.log(Boolean); //true 成功 false失败
})
```

### 4.2.5.3 能力支持版本
| 客户端 | 版本号 |
| --- | --- |
| iOS | 3.2.20 |
