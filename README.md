# TMY · Skill Orbit（静态版）

液态虹彩星球风格的个人技能目录站。纯静态：不需要构建、不需要 Node、不需要后端，任意静态托管直接可用。

## 页面

| 文件 | 说明 |
| --- | --- |
| `index.html` | 星球首页：液态 3D 星球、入口仪式、最新技能与统计 |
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
gate-rules.js          通行校验规则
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

`Start exploring` → 输入通行暗号 `tmy真帅` → 拖动滑块把星球对齐轨道 → 进入技能库。

口令与滑块是趣味交互，不是安全认证。会话有效期为 12 小时，只存在当前浏览器的 `sessionStorage` 中；直接访问 `library.html` 会被送回首页。

## 数据与隐私

收藏、最近查看与手动导入的 ZIP 只保存在当前浏览器本地（`localStorage` / IndexedDB），不会上传到任何服务器。
