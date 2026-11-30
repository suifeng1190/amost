# amost · 技能星球

首页、技能库、资源、suifeng 对话和创建页使用根目录的 HTML、CSS 与 JavaScript。Three.js 和 JSZip 随站提供。公开目录包含 262 个技能、14 个分类。

## 在本机启动

在 Windows 上使用 Python 3.12 或更高版本，保持本机 AMSI 杀毒提供程序可用。在仓库目录执行以下命令。

```powershell
py -3.12 -m venv .venv
.\.venv\Scripts\python -m pip install -r service/requirements.txt
.\.venv\Scripts\python service/server.py
```

在浏览器打开 `http://127.0.0.1:8846/login.html`。首次使用可点「注册新账号」，密码为 8–256 位，必须同时包含英文字母和数字，可加入英文键盘符号。已有账号使用原密码登录。每次会话有效 12 小时，点击右上角头像可以退出。旧版浏览器演示账号与新账号分别存储。旧版自己下载的 ZIP 可在新账号的技能库重新导入并接受检查。

## 私人数据

账号服务使用 Windows 当前用户的 DPAPI 保护账号名、随机盐、scrypt 密码校验值和沙盒设置。文件和数据库保存在运行服务的 Windows 用户的 `%LOCALAPPDATA%\Amost\vault-v2`。密码仅用于当次校验，浏览器接收 HttpOnly 会话 Cookie。上传文件按账号隔离，库内文件数据使用 SQLite 存储。请将此目录随 Windows 用户配置一起备份，勿将私人数据提交到仓库。已经下载的副本由持有人自行管理。

## suifeng 上传检查

- 「技能」导入 ZIP，「资源」保存文件和代码，「创建」生成技能包。三条路径均在服务端检查后才写入个人文件库。资源页列出检查结果、修复说明和下载入口。
- 原文件和 ZIP 内成员均通过 Windows AMSI 调用本机防病毒引擎。扫描服务故障时停止入库。文件内容按数据处理。建议保持本机引擎与病毒库更新。
- 病毒引擎确认命中后拦截并记一次警告。第三次警告同时封禁账号，冻结所有已保存的服务端数据及现有会话对数据的访问。重试同一请求编号只计一次。损坏、语法错误和策略拒绝不计警告。
- ZIP 校验目录、大小和 CRC。损坏的归档返回重新打包指引。JSON 可自动修复受验证的末尾逗号和 UTF-8 BOM。Python 返回语法错误位置，并标注明显的可变默认参数风险。安装 Node 后还会用只解析模式检查 JavaScript。语义不明确的错误保留给作者处理。
- 每次上传上限 8 MiB。ZIP 最多 512 项、展开总量上限 24 MiB。个人文件库最多 500 项、合计 128 MiB。文件只供所属账号下载。

## 发布前端

静态包根目录的文件可直接上传，入口为 `index.html`，构建命令留空。前端代码、资源、目录可以独立托管。要让访客注册、登录与上传，必须给访客提供可访问的 HTTPS 账号服务。

推荐在同一域名通过 HTTPS 反向代理将 `/api/*` 转发给此 Windows 服务，保留原始 Host；网页可以放在子目录。设置 `AMOST_PUBLIC_ORIGIN` 为该 HTTPS 来源后启动服务。服务默认仅监听本机回环地址。

若使用 GitHub Pages 等独立静态域名，将 `auth-client.js` 的 `API_ORIGIN` 固定为自己的 HTTPS API 来源，在服务端设置 `AMOST_PUBLIC_ORIGIN` 为 API 来源，`AMOST_WEB_ORIGIN` 为精确的前端来源（协议和域名，不带路径）。浏览器须允许该部署的跨站 Cookie。同源部署可避免第三方 Cookie 限制。服务地址只能由站长在代码中配置。

## 维护

网页和技能目录更新后同步到 GitHub 的 `suifeng1190/amost`。仅提交网站源码、配套服务、公开目录与可分发的网页依赖。完整技能包保存在个人库。服务回归检查使用 `python service/test_service.py`，测试账号与真实库隔离。
