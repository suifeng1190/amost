# 随风 · amost

个人技能目录网站，包含液态星球首页、技能搜索、资源页、Agent 对话和创建页。公开目录包含 262 个技能、14 个分类。

## 正式站的注册与登录

正式站为 `https://withwind.cn`，认证服务为 `https://auth.withwind.cn`。GitHub Pages 提供根目录的 HTML、CSS、JavaScript 和素材。认证请求由浏览器发送到 Cloudflare Worker。

正式站使用邮箱作为账号。注册时填写两次相同的密码，获取并输入邮箱验证码。新密码至少 8 位，同时包含英文字母和数字，可加入英文键盘符号。验证码每 60 秒可发一次，有效期 5 分钟。登录使用邮箱与密码。

`auth-client.js` 根据部署域名选择服务。正式域名使用 Worker 的 `/api/code/send`、`/api/code/verify`、`/api/password/login`、`/api/me` 和 `/api/logout`。本机 localhost 或 127.0.0.1 使用配套 Python 服务的 Cookie 会话。正式站的认证令牌保存在当前标签页的 sessionStorage，前端最长保留 12 小时。

Worker 的发信服务由 `RESEND_API_KEY` 和 `MAIL_FROM` 配置，密钥保存在 Worker Secrets。使用其他前端域名时，需要同步更新 Worker 允许的来源。Google 与 Apple 登录还需要各平台的开发者配置和前端接入。

## 账号数据与文件

正式站的收藏、最近查看、草稿和对话记录使用当前浏览器的 localStorage，按云端认证返回的账号分开保存。外部模型 API 密钥仅用于当前标签页，刷新后重新填写。个人文件的扫描和持久存储服务尚未连接公网，资源页会显示相应提示。完整技能包可在本机账号版管理。

本机账号版提供 SQLite 私人文件库、Windows DPAPI 加密的账号资料，以及通过 AMSI 扫描上传文件。文件按本机账号隔离。病毒引擎命中后记录警告，第 3 次冻结账号数据。本机数据保存在 `%LOCALAPPDATA%\Amost\vault-v2`。本机发信配置使用 `RESEND_API_KEY` 与 `AMOST_MAIL_FROM`。请使用对应部署的账号与密码登录。

## 页面与维护

- `index.html` 和 `script.js` 提供首页与技能档案室
- `login.html`、`auth.js` 和 `auth-client.js` 提供注册与登录
- `sandbox.js` 管理会话与账号设置
- `agent.html`、`agent.js` 和 `suifeng.js` 提供站内助手与外部模型接口
- `create.html` 和 `create.js` 提供代码编辑与技能包生成
- `resources.html` 和 `resources.js` 提供个人文件入口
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
