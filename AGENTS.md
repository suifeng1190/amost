# TMY / amost 维护约定

用户指定：每次修改、添加、删除技能或修改、新增网页，都必须同步更新 GitHub 仓库 `suifeng1190/amost`。

- 用户明确选择 **公开仓库，只上传网页源码和技能目录**。不要上传完整第三方技能包、桌面原件、下载 ZIP、`.env`、凭据、本机状态或 Sites 私有 Git 历史。
- 网页源码直接放在仓库根目录：`index.html`、`library.html`、`script.js`、`style.css` 等；不再按 html/js/css 文件夹分类。`asset/` 仅保留实际素材与技能目录数据。调整页面和依赖后运行构建并验证相关行为。
- 技能变更先维护桌面库：本体与 ZIP 对应，两份说明书、分类计数和总 ZIP 同步。之后运行 `npm run sync -- --prepare-only`。
- 准备脚本在 `.sync-state/public-repo` 输出公开快照，在 `.sync-state/github-tree.json` 输出 GitHub tree entries。本机 Git 已登录时 `npm run sync` 可提交并推送；未登录时使用已连接的 GitHub 工具，以远端当前提交为父提交创建 tree/commit 并更新 main，核对提交。
- 不能把“已准备”“已提交本地”或“加入队列”报告为 GitHub 已同步。遇到远端变化应合并，不能强制覆盖。
- `npm run watch:github` 是可手动启动的变更监听器；没有本机 Git 授权时不能承诺后台自动上传。不要擅自生成或公开访问令牌。
- 本地完整技能库和公开目录是两个发布范围。公开构建无 ZIP 时要明确提示不可下载，不生成假 ZIP。
- 新按钮交互已归纳为 `$magnetic-button`；更新复用实现时同时维护对应技能本体、ZIP 与说明书。
