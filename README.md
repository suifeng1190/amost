# TMY · Skill Orbit（静态版）

液态虹彩星球风格的个人技能目录站。纯静态：不需要构建、不需要 Node、不需要后端，任意静态托管直接可用。

## 页面

| 文件 | 说明 |
| --- | --- |
| `index.html` | 星球首页：液态 3D 星球、入口仪式、最新技能与统计 |
| `login.html` | 登录页：人机验证后的身份确认，邮箱／手机号验证码、密码、Google、Apple |
| `library.html` | 技能档案室：分类、搜索、收藏、最近查看、卡片/列表视图、ZIP 导入 |
| `resources.html` | 资源（预留空白页） |
| `agent.html` | suifeng：站内 Agent 对话 + 接入其他智能体 |
| `create.html` | 创建：写代码 / 选运行时 / 提交两份到沙盒 / VS Code 工作区 |
| `help.html` | 帮助（预留空白页） |
| `catalog.json` | 技能目录数据（262 个技能 / 14 个分类） |

顶部导航固定五项：**技能 · 资源 · Agent · 创建 · 帮助**，首页、技能库与所有独立页共用同一份实现（`nav.js`）。

## 账号沙盒

每个账号一个独立命名空间，与站点源码、技能目录完全隔离：

- 站点文件是只读的，账号产生的数据永远不写回源码；
- localStorage 键形如 `tmy.sbx.v1.<沙盒编号>.favorites`，编号由账号哈希得到，账号之间互不可见；
- 技能包（ZIP Blob）存在 IndexedDB `tmy-skill-vault`，记录带 `owner`，读取时按 `owner` 过滤；
- 沙盒可整包导出为 JSON（Agent 页 → 导出沙盒）。

> 纯静态站没有服务器，「隔离」是浏览器内的命名空间隔离。接上后端后，把 `sandbox.js` 的读写换成服务端租户接口即可。

## 长期登录

登录状态写入 `localStorage`（`tmy-session`），**永久有效**，不是关掉标签页就消失的 `sessionStorage`：

- 同一浏览器再打开站点，会直接认出账号，跳过人机验证与验证码；
- 只有手动「退出登录」才会清除；
- 换浏览器 / 换设备 / 无痕窗口等于换了一台机器，需要重新登录（账号目前只存在本机）。

## 创建：一次提交，两份产物

在 `create.html` 提交代码后：

1. **沙盒副本** —— 标准 ZIP（`SKILL.md` + `main.<ext>` + `README.md`），进「我的新技能」，可下载、可再次导入；
2. **识别副本** —— suifeng 读代码生成的语言/运行时/分类/能力/风险/置信度与标准 `SKILL.md` 元数据，作为技能索引。

运行时可选：Python、JavaScript、TypeScript、C++、C#、Java、Go、Rust、HTML/CSS、Shell、SQL、JSON/YAML。

本地编写：可下载带 `.vscode` 配置的工程包，或用 `vscode://file/...` 协议直接打开本地目录，写完贴回来提交。

## suifeng：站内 Agent

- **识别**：本地规则引擎读代码，判断语言、用途、依赖与风险，生成 `SKILL.md`（不联网、不上传）；
- **对话**：技能检索、沙盒/登录机制解释、创建建议；
- **接入外部智能体**：API 直连（OpenAI 兼容协议，可测试连接）或插件记录（Cursor / Copilot / VS Code / Claude Code / Coze / Dify 等）。

密钥只写入当前账号的沙盒。浏览器直连第三方 API 可能被 CORS 拦，被拦时自动退回本地引擎回答。

## 资源清单

```text
style.css              全站样式
app.css                顶部导航 + 资源 / Agent / 创建 / 帮助页样式
script.js              首页与技能库的主逻辑（渲染、搜索、收藏、ZIP 导入导出）
nav.js                 五项顶部导航、账号弹窗、登录守卫
sandbox.js             账号沙盒：会话、命名空间读写、IndexedDB owner 隔离
suifeng.js             站内 Agent：代码识别、SKILL.md 生成、对话、外部接入
shell.js               独立页统一外壳
agent.js / agent.html  Agent 页
create.js / create.html 创建页
orb.js                 液态星球场景
liquid-material.js     液态形变与法线材质
magnetic-button.js     磁吸按钮（Start exploring）
gate-rules.js          人机验证规则
auth.css / auth.js     登录 / 注册 / 找回密码
vendor/three.module.js three.js（ESM，本地化，不走 CDN）
vendor/three.core.js   three.js 核心
vendor/jszip.esm.js    JSZip（ZIP 导入导出）
```

所有依赖已本地化，无外部 CDN 依赖，可离线运行。

## 本地预览

浏览器直接双击 `index.html` 无法加载 ES Module 与 `catalog.json`（受 `file://` 限制），请起一个静态服务：

```sh
python -m http.server 8123
# 打开 http://127.0.0.1:8123/
```

或 `npx serve .`。

## 发布

仓库根目录即为站点根目录，可直接用于 GitHub Pages / Netlify / Vercel / 对象存储等任意静态托管。

GitHub Pages：Settings → Pages → Source 选 `Deploy from a branch` → 分支 `main`、目录 `/ (root)`。
本项目使用相对路径，因此部署在子路径（如 `https://<user>.github.io/amost/`）也能正常工作。

## 入口流程

`Start exploring` → **人机验证**（拖动滑块把星球对齐轨道）→ **登录页** → 进入技能库。

登录页支持：

- **邮箱** 或 **手机号** 获取 6 位验证码登录，60 秒重发冷却；
- **密码登录**（与验证码登录可互相切换）；
- **Google / Apple** 第三方登录（当前为本地模拟授权）；
- **注册**：账号 + 验证码 + 设置密码；
- **忘记密码**：账号 + 验证码 + 新密码，重置后回到密码登录并回填账号。

已登录用户再点 `Start exploring` 会直接进入技能库；技能库右上角头像可查看账号、沙盒编号并退出登录。从导航进入需要登录的页面时，登录后会回到原本要去的页面（`?next=`）。

## 关于验证码（重要）

默认是**演示模式**：纯静态站点没有后端，验证码在浏览器本机生成，5 分钟有效，会直接显示在输入框下方并自动填入；账号、密码散列、登录状态只写入本浏览器的 `localStorage`；第三方登录为模拟授权。

要变成**真实发送**，接上仓库外的 `worker/orbit-auth.js`（Cloudflare Worker，见 `worker/README.md`），然后只改 `auth-client.js` 顶部两行：

```js
export const AUTH_API = 'https://orbit-auth.<你的>.workers.dev';
export const GOOGLE_CLIENT_ID = 'xxxx.apps.googleusercontent.com';
```

改完刷新登录页：角标 `DEMO MODE → LIVE MODE`，验证码真的发到邮箱/手机，输错 5 次锁定，Google 凭据由 Worker 验签后签发会话。留空则一切照旧，退不回坏状态。

- 手机短信需要 Twilio（国内个人难开短信签名）；
- Apple 登录需要开发者账号与自定义域名，后端已就绪，前端暂留演示。

## 数据与隐私

收藏、最近查看、草稿、创建/导入的技能包、Agent 设置与登录状态只保存在当前浏览器本地（`localStorage` / IndexedDB），不会上传到任何服务器。密码以 SHA-256 散列存储，但仍属演示级实现，不要用于真实账号；接入 Worker 后密码改为 PBKDF2 存服务端，本地不再保留。
