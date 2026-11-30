# amost · TMY Skill Orbit

液态虹彩星球风格的个人技能目录网站，包含可形变的三维星球、磁吸 Start 按钮与技能浏览交互。

## 文件结构

```text
index.html           首页 HTML 代码
library.html         技能库 HTML 代码
script.js            主交互 JavaScript 代码
style.css            页面 CSS 代码
orb.js               液态星球场景代码
liquid-material.js   液态形变与法线代码
magnetic-button.js   磁吸按钮代码
magnetic-button.css  磁吸按钮样式
gate-rules.js        通行校验逻辑
asset/               实际素材与公开技能目录
scripts/  构建、技能目录导出和 GitHub 同步工具
skills/   本项目原创的磁吸按钮技能说明及复用代码
```

当前目录包含 **262 个技能、14 类**。按用户选择，公开仓库只保存网页源码与技能目录，不上传私人技能原件和完整第三方组件包。目录中的官方来源可用于自行安装。

## 运行

```sh
npm ci
npm run dev
npm run build
```

入口顺序：Start → 页面明示并输入 `tmy真帅` → 随机星球对齐关卡 → 技能库。口令与图形关卡是趣味交互，不是安全认证或专业反机器人服务。公开源码可以阅读入口逻辑；不要据此存放机密。

支持分类、搜索、收藏、最近查看、随机探索、卡片/列表视图和本地 ZIP 导入。收藏与导入文件只存于当前浏览器。公开目录不含原始 ZIP；用户自行导入的 ZIP 仍可本地下载。

## 磁吸按钮 skill

`skills/magnetic-button/SKILL.md` 包含复用方法。鼠标靠近按钮时，按钮按距离吸附；移开后以弹簧连续回归。使用固定锚点测量，避免追逐抖动；触屏和减少动态效果模式自动保持普通按钮。

## 修改后同步 GitHub

修改技能库、新增技能、修改网页或新增页面后，都要更新本仓库。维护要求见 `AGENTS.md`。

原作者本机可执行 `npm run sync`：读取桌面技能库，生成公开目录快照，提交并推送。首次运行需要安装 Python 3、Git，并完成本机 Git 的 GitHub 登录；可用 `AMOST_SKILL_LIBRARY` 指定库路径、`AMOST_PYTHON` 指定 Python。外部克隆没有个人技能库时，直接修改现有公开目录与网页即可，不需要运行个人导出脚本。

`npm run watch:github` 可监听修改并在安静 8 秒后同步，需要本机 Git 授权。Git 未登录时会明确报告尚未推送，Codex 可使用其 GitHub 连接器完成同步。这里不会保存任何令牌。

GitHub 同步不等于自动部署其他托管平台；构建产物位于 `dist/`，可部署到自己的静态托管服务。

本站自行编写的交互与第三方 npm 依赖分开维护，依赖分别遵守其原始许可。React Bits 等技能仅列出用途和官方来源，不提供受限组件包下载。
