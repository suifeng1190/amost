# 网站位置与内容

| 页面／入口 | 位置与用途 | 怎么用与注意 |
| --- | --- | --- |
| index.html | 首页、水星球、Start、MCP 入口、日夜切换与页脚 | Start 进入登录或技能页；MCP 按钮对游客可见，登录后可授权客户端或签发只读密钥 |
| library.html | 技能页：左侧分类、收藏／最近／个人文件，右侧技能卡片与搜索 | 搜中文用途／英文调用名；点卡片看说明、下载、转发、收藏；悬停 GIF 是分类示意，不能当执行录像 |
| 左栏 ClawHub Skill | 可收缩分组与中文分类，公开官网固定快照 | 87,871 条分组归属；实际原件可用状态看归档报告 |
| 左栏 Awesome OpenClaw Skill | 可收缩精选分组与中文分类 | 5,226 条分组归属；与 ClawHub 有重叠，合并外部条目 88,552 |
| 基础技能分类 01—08 | 综合视频、Logo文字、三维地图、图像特效、场景图表、字幕剪辑、开发规范、二维设计 | Remotion、剪映、OpenMotion、地图等；先确认工程、素材与输出，不把技能当模型或已安装软件 |
| 基础技能分类 09—13 | React Bits 文字动画、交互动效、界面组件、微交互、背景 | 每项说明包含变体、参数、依赖、安装脚本与参考；选 JS/TS 与 CSS/Tailwind，保留许可，接入后构建和交互验证 |
| 基础技能分类 14—15 | 网页交互与组件、暴力拆解技能 | magnetic-button、install、withwind-skill；REA 用于分析与调试，实际引擎需要单独配置 |
| resources.html | 资源转盘 | 我的草稿箱、魔法链接、通用网站、通用软件、购买渠道、游戏 MOD；滚轮／拖动选择，点卡片打开 |
| resources.html#shop | 购买渠道 | 「电脑推荐」打开装机配置表，可选择配件、调整数量和查看预算 |
| resources.html#drafts | 我的草稿箱：私人草稿与文件夹 | 从资源转盘点“我的草稿箱”；新建／导入文件、双击打开文件夹、多选与拖动揉纸删除；仅访问当前账号获准内容 |
| agent.html | 聊天、消息历史、文件／技能附件、模型状态、停止按钮 | Agent固定由云端千问提供能力，密钥未配置时明确提示；用户个人模型用于创建页，连接独立保留 |
| create.html | 左资源管理器、中编辑/标签、右AI、下运行输出与问题 | 工作AI须先通过model-connect.html接入自己的API或OpenRouter官方授权；不使用站点千问兜底；输出写入编辑区，保留保存/草稿/取消和个人文件 |
| help.html | 椭圆三维帮助转盘、具体问题页、感应侧栏与搜索 | 常见问题、改善与意见、网站搭建、游戏制作、Agent必需、VSCode环境、技能创建使用；手机保持环形布局 |
| login.html / login.html?mode=register / verify.html | 登录、注册、独立验证码 | 注册入口在 login.html 的 register 模式；密码至少8位且含字母数字，可加符号；确认密码、条款确认；验证码发送间隔60秒；验证码不能发给第三方 AI |
| legal.html | 服务条款、隐私、社区规范、AI声明、版权、Cookie与存储 | 运营代称随风，联系 picasso1234@qq.com；Cookie设置可从页脚重开 |
| 顶部导航、账号、主题 | 技能／资源／Agent／创建／帮助；账号与浅色／深色／跟随系统 | 未登录私有入口需要登录；退出前等云端同步成功 |
| mcp.withwind.cn/mcp | 登录随风后通过 OAuth 或个人密钥读取技能资料 | 不含账号管理、私人草稿、上传文件、代码执行或远程安装权限 |

路径以线上实际页面为准，客户端可从 MCP 读取更新后的地图。目录记录名称、功能、英文调用、分组、来源与版本；真实使用顺序与例子必须继续读对应 SKILL.md。大型归档和私有部署运行资料在站长桌面备份，公开 GitHub 不含完整第三方 ZIP。

创建页现用 Monaco 编辑器：语法配色、函数／名称建议、Tab 接受、自动缩进、JS/TS 类型诊断、Python 语法检查、问题面板。复用技能 `$vscode-web-editor` 位于基础分类14；其他语言完整语义检查需 LSP。

2026-12-02：创建页去除代码/SKILL.md模式，必须先新建/打开文件；文件独立撤销，Ctrl+P/Shift+P、搜索、大纲、拆分和差异；JS/HTML有浏览器隔离执行/预览，Python等完整运行时尚未接入。正式登录采用HttpOnly Secure Cookie、根路径、withwind.cn子域、365天有效，服务端同期到期，退出会撤销；同意Cookie不等于登录。

2026-12-02：创建页与Agent输入栏右下角支持GlideSelect滑动切换已保存AI，实际发送模型随之切换。帮助桌面转盘正面略俯视、空闲巡航、鼠标靠近微动，手动操作后短暂停转。帮助“改善与意见”分为提交改善、提交意见，统一邮件联系picasso1234@qq.com。每轮聊天和小任务都先轻量调用Withwind Skill，相关技能仍须先取得用户选择。

新增基础技能 `$vscode-environment-setup`：语言与版本选择→只读检查→所选工具链和扩展安装→运行与断点验证。入口帮助 VS Code 环境搭建首项，中文卡片“VS Code 环境引导安装”，所有4份自有技能文件可下载。基础267项，外部去重88,552项，共88,819项。
游戏制作有独立2D/3D子话题；素材和分析在 assets/game-tutorials/，包含许可保留的3份美术ZIP与本站原创灰盒练习。商业案例是开发者方法说明，不含商业游戏原件；Saltine包体未核实。

## 帮助主题的精确位置（2026-12-02）

### 常见问题

- `help.html#faq/0`：这里是怎样的网站
- `help.html#faq/1`：怎样使用我的草稿箱
- `help.html#faq/2`：怎么注册和登录
- `help.html#faq/3`：验证码没收到怎么办
- `help.html#faq/4`：收藏或对话重新登录后看不到怎么办
- `help.html#faq/5`：为什么注册提示 PBKDF2 迭代次数错误
- `help.html#faq/6`：技能目录和我上传的文件有什么区别
- `help.html#faq/7`：可以上传哪些文件，限制是多少
- `help.html#faq/8`：文件报错或者账号被冻结怎么办
- `help.html#faq/9`：文件服务离线，或者换设备后看不到文件

### 改善与意见

- `help.html#bugs/0`：提交改善
- `help.html#bugs/1`：提交意见

### 网站搭建

- `help.html#web/0`：动态网页和静态网页有什么区别
- `help.html#web/1`：静态网页需要准备什么
- `help.html#web/2`：怎么用 GitHub 和 Cloudflare 公开静态网页
- `help.html#web/3`：GitHub 为什么打不开，一定需要魔法吗
- `help.html#web/4`：动态网站需要准备什么
- `help.html#web/5`：独立域名是什么，哪类网站需要
- `help.html#web/6`：动态网站设置登录有什么用
- `help.html#web/7`：沙盒是什么，登录后怎样设置沙盒
- `help.html#web/8`：邮箱密码和验证码登录需要什么
- `help.html#web/9`：Google 和 Apple 登录分别需要什么
- `help.html#web/10`：哪种登录最方便，怎样先降低成本

### 游戏制作

- `help.html#game/play`：体验游戏，包括 `games/smash-ultimate/` 的单游戏入口。
- `help.html#game/0`：选择 2D 或 3D 学习路线
- `help.html#game/1`：教程、开源 Demo 与商业案例怎么区分
- `help.html#game/2`：想找游戏交流群，不要错过 Discord

### Agent 必需

- `help.html#agent/0`：先分清模型、Agent、Skill 和 MCP
- `help.html#agent/1`：浏览器权限应该怎么设置
- `help.html#agent/2`：浏览器扩展入口在哪里，怎么用
- `help.html#agent/3`：WorkBuddy 怎样直接操控自己的浏览器
- `help.html#agent/4`：允许完全访问更方便吗，有哪些风险
- `help.html#agent/5`：使用 Codex 要准备什么，必须用电脑桌面端吗
- `help.html#agent/6`：WorkBuddy 怎么更换自定义模型
- `help.html#agent/7`：换成自定义模型后，为什么发照片读不到
- `help.html#agent/8`：VS Code 怎么接入 DeepSeek
- `help.html#agent/9`：VS Code 怎么安装和打开 Codex
- `help.html#agent/10`：接入 Codex 后打不开，先排查什么
- `help.html#agent/11`：使用 ChatGPT 必须准备外国手机号吗
- `help.html#agent/12`：登录用什么方式更合适，推荐 Google 吗

### VS Code 环境搭建

- `help.html#vscode/0`：让 Agent 引导配置语言环境
- `help.html#vscode/1`：Windows 上先安装哪些软件
- `help.html#vscode/2`：检查环境的命令
- `help.html#vscode/3`：怎么启动已有网页工程
- `help.html#vscode/4`：扩展和版本管理怎么选
- `help.html#vscode/5`：Python 复习速查，打开 `python-guide.html` 搜索用法并复制示例

### 技能创建和使用

- `help.html#skills/0`：怎么安装和调用技能
- `help.html#skills/1`：一个技能目录应该有什么
- `help.html#skills/2`：怎么在本站创建和保存技能
- `help.html#skills/3`：更新技能时一起维护什么

### 2D 游戏制作

- `help.html#game2d/0`：2D 先选 Godot、Unity，还是其他引擎
- `help.html#game2d/1`：零基础视频：按什么顺序看
- `help.html#game2d/2`：世界树是大环境，主角是可复用的小场景
- `help.html#game2d/3`：第一次运行前：碰撞、输入和坐标
- `help.html#game2d/4`：人物手感：土狼时间、跳跃缓冲和短跳
- `help.html#game2d/5`：镜头跟随：看得清前路，也不要晃
- `help.html#game2d/6`：动画、攻击与受击：把反馈分层
- `help.html#game2d/7`：开源拆解一：Brackeys First Game
- `help.html#game2d/8`：开源拆解二：Godot 官方 2D Platformer
- `help.html#game2d/9`：《死亡细胞》：3D 动画怎样变成 2D 像素帧
- `help.html#game2d/10`：Blender 跟做：从模型输出自己的动作帧
- `help.html#game2d/11`：《Celeste》：关卡如何教玩家，手感如何验证
- `help.html#game2d/12`：Unity 2D 路线：同一个原型怎么搭
- `help.html#game2d/13`：发布、资源许可与排错清单

### 3D 游戏制作

- `help.html#game3d/0`：3D 引擎选择：Godot、Unity、Unreal
- `help.html#game3d/1`：3D 零基础视频与学习顺序
- `help.html#game3d/2`：世界树遗迹：先灰盒，再做美术
- `help.html#game3d/3`：Godot 3D 角色：相机方向移动、重力与跳跃
- `help.html#game3d/4`：第三人称镜头：弹簧臂、防穿墙与轻跟随
- `help.html#game3d/5`：美术流程：建模、UV、材质、骨骼与动画
- `help.html#game3d/6`：光照与高画质：小场景也能做出层次
- `help.html#game3d/7`：开源拆解：Godot 官方 3D Platformer
- `help.html#game3d/8`：Unity 3D：从场景到可玩的关卡
- `help.html#game3d/9`：Unreal 3D：Blueprint、Character 与关卡系统
- `help.html#game3d/10`：大型游戏案例：《Fortnite》的动画生产
- `help.html#game3d/11`：Saltine.games：1.4MB 与高画质怎样核实
- `help.html#game3d/12`：3D 发布与性能：把结果测出来


2026-12-02模型接入：`model-connect.html`保存用户API或OpenRouter OAuth PKCE授权；`create.active`是创建页当前模型。Agent固定调用站点千问，个人模型不会影响Agent；千问服务Secret由站长在Cloudflare配置，不返回浏览器。模型登录不是ChatGPT/Claude消费版订阅通用授权。

## 游客、精选和站务

游客在 library.html 可搜索六项试用技能。discover.html 是可分享的入口，六个 example-*.html 各有使用示例。完整库、个人文件和收藏须登录。登录后在精选实例页签查看二十项经 JS/CSS 安装检查的组件。mcp.html 提供浏览器授权、npx 配置和个人密钥。Agent 可按千问实际返回的工具调用推荐技能和教程、准备下载，或将需求带入创建对话框，最终动作由用户点击。feedback.html 接收站内意见；desk.html 仅站长访问，查看运行计数、处理意见或取消公开展示。GitHub 继续公开目录源码与第三方官方出处。


2026-12-04 新增基础分类 18「Codex 必装 Skill」，包含 Bright Data、Playwright CLI、grilling、Impeccable、Superpowers、caveman 六项。基础技能共 273 项，外部去重 88,552 项，共 88,825 项。卡片提供官方来源、安装方法、调用示例和可下载指引。


MCP 接入提示词包含缺失或失效密钥时的聊天引导。复制成功后按钮与提示条同时显示状态。


2026-12-04 删除 Smash Ultimate 简化浏览器试玩及帮助页体验入口。原生源码移植重新开始，当前没有可公开游玩的替代版本。


2026-12-04 登录页新增“忘记密码”入口，reset-password.html 使用绑定邮箱验证码重置密码，可补充旧账号或区分同邮箱多个账号。验证码5分钟有效、发送间隔60秒，成功后需重新登录。


`mcp.html` 展示远程 MCP、OAuth 授权及 npx 本地桥接配置。`mcp.withwind.cn/connections` 用于撤销当前账号的 OAuth 授权。`mcp-oauth-return.html` 仅在客户端授权的登录流程中使用。
