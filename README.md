# TMY · Skill Orbit（静态版）

液态虹彩星球风格的个人技能目录站。纯静态：不需要构建、不需要 Node、不需要后端，任意静态托管直接可用。

## 页面

| 文件 | 说明 |
| --- | --- |
| `index.html` | 星球首页：液态 3D 星球、入口仪式、最新技能与统计 |
| `login.html` | 登录页：人机验证后的身份确认，邮箱／手机号验证码、密码、Google、Apple |
| `library.html` | 技能档案室：分类、搜索、收藏、最近查看、卡片/列表视图、ZIP 导入 |
| `catalog.json` | 技能目录数据（262 个技能 / 14 个分类） |

## 资源

```text
style.css              全站样式
script.js              主交互逻辑（前端渲染、搜索、筛选、收藏、ZIP 导入导出）
orb.js                 液态星球场景
liquid-material.js     液态形变与法线材质
magnetic-button.js     磁吸按钮（Start exploring）
magnetic-button.css    磁吸按钮样式
gate-rules.js          会话与人机验证规则
auth.css               登录 / 注册 / 找回密码样式
auth.js                登录逻辑（验证码、注册、重置、第三方登录模拟）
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

已登录用户再次点 `Start exploring` 会直接进入技能库；技能库右上角头像可查看账号并退出登录。

## 关于验证码（重要）

本站是纯静态站点，**没有后端**，因此验证码无法真实发送：

- 验证码在浏览器本机生成，5 分钟有效，会直接显示在输入框下方并自动填入；
- 账号、密码散列、登录状态只写入本浏览器的 `localStorage`；
- 第三方登录为模拟授权，不会真的连接 Google / Apple。

要换成真实登录，只需把 `auth.js` 里的 `issueCode` / `verifyCode` / `signIn` / `handleOAuth` 换成后端接口，页面与交互不用改。

## 数据与隐私

收藏、最近查看、手动导入的 ZIP 与登录状态只保存在当前浏览器本地（`localStorage` / IndexedDB），不会上传到任何服务器。密码以 SHA-256 散列存储，但仍属演示级实现，不要用于真实账号。
