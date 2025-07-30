# 聚智氛围编程助手

## 目录
- [运行](#运行)
- [代码结构](#代码结构)
  - [后端](#后端appapi)
  - [前端](#前端componentseditor)
  - [提示词模板](#提示词模板)
  - [静态文件](#静态文件public)
- [功能](#功能)
    - [UI 助手](#ui-助手)
    - [PPT 助手](#ppt-助手)

## 运行

参考 `.env.example` 创建  `.env`，填写大模型 API
```
npm install & npm run dev
```
默认端口 3010


## 代码结构

### 后端（`./app/api`）

- `ask-ai/`
  - POST：首次生成页面
  - PUT：编辑修改页面
- `re-design/`
  - PUT：根据 URL 获取已有页面

### 前端（`./components/editor`）

- `ask-ai/`：HTML 元素编辑器 + 对话框生成界面
- `preview/`：页面预览组件

### 提示词模板

- `./lib/prompts.ts`：封装所有提示词

### 静态文件(`./public`)
- 图标、字体等，可直接通过 URL 访问

## 功能

### UI 助手

- **一键生成**：
    在对话框中描述需求，即可一键生成页面。  
  - 生成过程实时渲染，支持随时预览页面效果    
    ![一键生成-1](./readme-images/一键生成-1.png)
    ![一键生成-2](./readme-images/一键生成-2.png)

- **编辑模式**：若生成效果不满意，可开启编辑模式，轻松修改页面内容。  
  - 只需点击需修改的元素并描述修改意见，AI 将自动完成调整  
    ![编辑模式-1](./readme-images/编辑模式-1.png)
    ![编辑模式-2](./readme-images/编辑模式-2.png)
    ![编辑模式-3](./readme-images/编辑模式-3.png)
  - **局部修改模式**：勾选后，仅对局部区域生成代码，避免全量覆盖，使修改更精准高效
    ![局部修改-1](./readme-images/局部修改-1.png)
    ![局部修改-2](./readme-images/局部修改-2.png)

- **检查点回溯**：每次修改均自动记录为一个检查点，支持随时回溯至任意历史版本

    ![检查点](./readme-images/检查点.png)
    
- **基于已有网页修改**：复制网页HTML，通过自然语言、元素选择等方式修改
    - 以中国移动官方网页为例 https://www.10086.cn/aboutus/news/bj/
    
    - （即将上线）支持 URL 访问，支持文件上传
    
      原有网页![网页修改-0](./readme-images/网页修改-0.png)
    
      导入助手![网页修改-1](./readme-images/网页修改-1.png)
    
      修改效果![网页修改-2](./readme-images/网页修改-2.png)


- **多端预览**：点击上方“预览模式”可进入全屏浏览页面，右上角支持切换小屏/大屏显示效果
    ![预览-1](./readme-images/预览-1.png)
    ![预览-2](./readme-images/预览-2.png)


---

### PPT 助手

- **一键生成**  ：输入 PPT 参考文档
    ![PPT生成](./readme-images/PPT生成.png)
  - （即将上线）支持上传文件作为参考文档

- **编辑模式**：支持对生成的PPT进行内容编辑、文本样式修改
    ![PPT修改-1](./readme-images/PPT修改-1.png)
    ![PPT修改-2](./readme-images/PPT修改-2.png)

