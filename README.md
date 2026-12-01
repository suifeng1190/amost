# 随风 · amost

个人技能目录网站，包含液态星球首页、技能搜索、资源页、Agent 对话和创建页。公开目录包含 262 个技能、14 个分类。

## 正式站的注册与登录

正式站为 `https://withwind.cn`，认证服务为 `https://auth.withwind.cn`，个人文件与设置服务为 `https://files.withwind.cn`。GitHub Pages 提供根目录的 HTML、CSS、JavaScript 和素材。认证请求由浏览器发送到 Cloudflare Worker。

正式站使用邮箱作为账号。注册时填写两次相同的密码，获取并输入邮箱验证码。新密码至少 8 位，同时包含英文字母和数字，可加入英文键盘符号。验证码每 60 秒可发一次，有效期 5 分钟。登录使用邮箱与密码。

`auth-client.js` 根据部署域名选择服务。正式域名使用 Worker 的 `/api/code/send`、`/api/code/verify`、`/api/password/login`、`/api/me` 和 `/api/logout`。本机 localhost 或 127.0.0.1 使用配套 Python 服务的 Cookie 会话。正式站的认证令牌保存在当前标签页的 sessionStorage，前端最长保留 12 小时。

Worker 的发信服务由 `RESEND_API_KEY` 和 `MAIL_FROM` 配置，密钥保存在 Worker Secrets。使用其他前端域名时，需要同步更新 Worker 允许的来源。Google 与 Apple 登录还需要各平台的开发者配置和前端接入。

## 账号数据与文件

正式站的文件、偏好和模型连接设置由 Cloudflare Worker amost-files 提供，元数据保存在 D1，文件和技能原件保存在 KV，不再需要 Windows 主机或 Cloudflare Tunnel 在线。旧的本机数据库仅保留作私人备份。

262 个技能包已迁入云端，按文件分块保存并记录 SHA256。可再分发的原件可通过 /api/public-skill/:id 公开下载。受限第三方组件原件仅站长账号可通过 /api/skill/:id 下载。React Bits 公开下载由浏览器直接获取官方指定提交源码并校验 SHA256，ZIP 包含源码、用途、参数、AI 安装说明和许可，不修改第三方许可。

站长上传默认公开，其他账号上传时可选公开或私密，默认私密。公开文件可转发下载链接，私密文件仍按账号隔离，分享不能绕过登录与授权。账号警告达到三次时禁止文件、偏好和模型接口访问。

当前云端上传检查包含文件类型、ZIP 目录及大小等结构与静态规则检查，不能将其等同于完整杀毒引擎。Windows AMSI 属于保留的本机版，不参与正式站运行。

模型请求通过 /api/model/chat 云端转发，只允许列出的官方 HTTPS 提供商，不跟随重定向，不记录密钥和消息内容，按账号限流。用户仍需在本站配置自己的有效模型 API Key，不能直接读取其他浏览器应用的登录态。

创建页 Enter 发送、Shift+Enter 换行，输入法候选确认不会误发送。技能卡片以中文名称为主、英文原名为辅助，调用名保持英文。

## 页面与维护

- `index.html` 和 `script.js` 提供首页与技能档案室
- `login.html`、`auth.js` 和 `auth-client.js` 提供注册与登录
- `sandbox.js` 管理会话与账号设置
- `agent.html`、`agent.js` 和 `suifeng.js` 提供站内助手与外部模型接口
- `create.html` 和 `create.js` 提供代码编辑与技能包生成
- `resources.html`、`resources.js`、`resource-directory.js` 和 `resource-data.js` 提供全屏资源转盘、点击进入分类、搜索和系统筛选
- `private-files.js` 在技能库的「我的文件」标签中提供上传、检查结果和下载，资源页不再展示私人文件区域
- `ios.css` 为卡片、按钮、输入框和弹窗统一圆角与简洁样式，支持连续曲线的浏览器使用 superellipse，其他浏览器使用圆角回退
- `resource-carousel.js` 与 `resource-carousel.css` 是通过本机 FlexCarousel 技能构建的网页依赖，包含 React、ReactDOM 与 OGL，许可保留在 `vendor/LICENSES.txt`，不包含可分发的完整组件技能包
- `resource-wheel.js` 在转盘可见时统一接收全屏滚轮输入，兼容像素、行、横向与 Shift 滚动，小幅首个输入即切换卡片，进入分类后恢复正常滚动。资源入口和模块链使用版本参数，避免旧缓存保留已修复的交互
- `help.html`、`help.js` 和 `help-data.js` 提供七类帮助主题、搜索、折叠问答与反馈模板
- `orb.js`、`liquid-material.js` 与 `vendor/` 提供液态星球
- `catalog.json` 保存公开技能用途、分类与来源

前端文件可直接上传静态空间，构建命令留空。GitHub Pages 使用 main 分支根目录，CNAME 为 withwind.cn。

本机账号服务在 Windows 上运行。安装 Python 3.12 或更高版本后执行以下命令。

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python -m pip install -r service/requirements.txt
.\.venv\Scripts\python service/server.py
```

浏览器打开 `http://127.0.0.1:8846/login.html`。维护者可通过 `python service/test_service.py` 验证本机账号与文件服务。

修改网页或技能目录后同步到 `suifeng1190/amost`。公开仓库保存网页、服务源码与目录元数据。私人密钥、数据库、上传内容和完整第三方技能包存放在本机或服务端的私人存储中。

2026-12-01：站内品牌统一为「隨風」。资源区收录 20 个入口，按魔法链接、通用网站、通用软件、购买渠道、游戏 MOD 分类。下载安装包使用发布者官方服务器，第三方购买与邀请入口单独标明。帮助文档会随站点功能和限制变化一同维护。认证 Worker 使用 PBKDF2-SHA256 的 100000 次迭代，并保存密码参数；成功处理密码后才消耗验证码，避免云端参数错误导致注册失败。

界面更新：资源首屏去掉标题说明、外框与分类按钮，转盘填满导航下方的可用屏幕。滚轮、触控拖动或键盘方向键切换卡片，点击任意可见卡片或按 Enter 进入分类，返回按钮与浏览器后退恢复转盘。转盘着色器使用四次超椭圆角遮罩，网页控件同步使用连续圆角。私人文件入口移至技能库，账号隔离与服务端检查流程保留。

React Bits 的本机摘要采用 Windows CRLF 行尾；从 GitHub raw 获取源码时同时校验原始字节与 CRLF 规范化摘要，拒绝正文不一致的文件。

## 卡片效果预览

全部 262 个目录卡片包含预览：220 个直接使用 React Bits 官方同名预览图片与无声 MP4，来源和上游版本记录在 catalog.json；ShapeGrid 使用已安装的官方组件录制为 GIF。其余 41 个为本站按用途制作的 GIF 示意，卡片标记「示意预览」，不代表技能的实际完整输出。

card-previews.js 按悬停、键盘焦点或触屏预览按钮播放，离开、切页或滚出屏幕暂停，同一时间只播放一个。预览动效按需加载，减少动态效果偏好只显示静态图。assets/previews 保存本站生成的静态 WebP 与 GIF，官方素材仍从 React Bits 网站加载，不随技能 ZIP 分发。

## 创建页与云端草稿

创建页使用大尺寸编辑区和等高的聊天区，长对话在聊天区内滚动。代码与 SKILL.md 模式均可选择语言；Markdown 包内附 create-settings.json 记录所选运行环境，代码文件扩展名仍按示例代码识别。

更换语言、模式、模板、导入草稿或站内离开时，未保存内容提供「保存 / 草稿 / 取消」。保存提交技能 ZIP；草稿以 amost-draft/1 JSON 存入账号的「技能库 → 我的文件」，服务端强制私密，站长账号也不例外。创建页支持云端或本地 JSON 导入，个人文件的「继续编辑」可恢复。浏览器刷新、关闭及后退使用浏览器原生未保存提示；账号设置中的恢复副本不替代明确保存的草稿文件。

已接入模型收到构建或修改请求时，读取当前编辑区并将完整生成文件写回，可撤销。等待期间有手动修改则保留手动内容，提供「应用生成代码」；普通提问只显示回答。模型输出以文本编辑，不自动执行。多文件回答仅写入主文件，其他文件保留在回答说明中。
