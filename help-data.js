// Update this guide with changes to registration, upload limits or deployment
export const chapters=[
 {id:'faq',title:'常见问题',en:'START HERE',intro:'账号、文件与技能库的几个小答案',items:[
  {q:'这里是怎样的网站',a:'隨風是面向所有热爱创作、设计与代码的人的开源技能社区\n随风是站长和工作室的代称，个人账号的资料按各自权限隔离\n网站功能与技能目录会持续更新，公开内容的使用仍应遵循原作者许可',links:[['服务条款与隐私','legal.html#terms']]},
  {q:'怎样使用我的草稿箱',a:'进入资源转盘，点击「我的草稿箱」\n可以新建文件夹、导入文件或整个文件夹，双击打开或预览，支持搜索、多选、移动和 ZIP 下载\n拖向右上角垃圾桶时显示揉纸动画，停留 1.3 秒再松手，或放下后长按确认\n删除会放入回收站，可恢复；永久删除或注销账号请按隐私政策联系站长\n看到「已同步云端」后才表示保存完成',links:[['打开草稿箱','resources.html#drafts'],['隐私与数据删除','legal.html#privacy']]},
  {q:'怎么注册和登录',a:'注册先填写邮箱并发送验证码，进入独立验证页面\n在六格输入框填写邮箱验证码，再设置密码并确认\n密码至少 8 位，同时包含英文字母与数字，可添加英文键盘符号\n验证码每 60 秒可发送一次，5 分钟内有效，注册成功后使用邮箱与密码登录',links:[['打开登录页','login.html']]},
  {q:'验证码没收到怎么办',a:'先确认邮箱拼写，再检查垃圾邮件或广告邮件分类\n等倒计时结束后重新发送，使用最新一封邮件里的验证码\n如果仍然失败，在 Bug 反馈中提供时间和页面报错，不要提交验证码或密码'},
  {q:'收藏或对话重新登录后看不到怎么办',a:'确认使用的是同一邮箱账号\n收藏、对话和未发送文字每次变化会自动保存，无需手动保存\n页面顶部显示「已同步云端」后，收藏、对话和设置会随账号恢复，换设备也可读取\n显示「未同步 · 重试」时，点击重试并等待同步成功；退出登录会先等待保存\n保存中断的非密钥内容会在本浏览器重新登录同一账号后继续同步\n旧版从未成功上传、也没有其他副本的内容不一定能找回'},
  {q:'为什么注册提示 PBKDF2 迭代次数错误',a:'旧版认证参数超过了云端环境限制，现已调整为兼容的加密参数\n刷新页面后重新获取验证码再注册，如果仍出现相同报错，请记录发生时间并反馈'},
  {q:'技能目录和我上传的文件有什么区别',a:'公开目录展示技能用途、分类与来源，完整第三方技能包不随公开目录分发\n你上传并通过检查的文件保存在自己的账号空间，技能库的「我的文件」可查看和下载'},
  {q:'可以上传哪些文件，限制是多少',a:'可以上传代码、文档或 ZIP，单个文件最多 8 MiB\n每个账号最多 500 个文件，总量 128 MiB\nZIP 最多 512 个条目，展开后不超过 24 MiB，不接受加密包、嵌套压缩包或不安全路径'},
  {q:'文件报错或者账号被冻结怎么办',a:'损坏文件和语法错误会显示检查结果，部分可安全修复的格式问题会自动处理\n病毒引擎命中会记录警告，第 3 次冻结账号在文件服务中的数据访问\n误报请通过 Bug 反馈提交时间、文件名和报错，不要反复上传同一文件'},
  {q:'文件服务离线，或者换设备后看不到文件',a:'先确认登录的是同一邮箱，刷新页面后重试\n文件与设置服务已迁至 Cloudflare，电脑关机不影响在线服务\n退出登录会清除当前标签页会话，重要文件建议另外备份'}
 ]},
 {id:'bugs',title:'Bug 反馈',en:'MAKE IT BETTER',intro:'能复现的问题，更容易修好',items:[
  {q:'怎样提交一个有效的反馈',a:'写清问题出现在哪个页面、做了什么、期待发生什么、实际发生什么\n附上系统、浏览器版本、发生时间和必要截图\n公开 Issue 不要粘贴密码、验证码、API Key、Cookie 或登录令牌',links:[['到 GitHub 提交 Issue','https://github.com/suifeng1190/amost/issues/new']]},
  {q:'一键准备反馈模板',a:'点击下方按钮复制模板，填写后到 GitHub Issue 提交\n复制只发生在你的浏览器，不会自动发送反馈',template:true},
  {q:'上传文件失败时，反馈哪些信息',a:'记录文件名、后缀、大小、操作时间与完整报错\n如果能构造一个不含隐私的最小示例，单独附上\n遇到账号数据异常或安全问题时，先说明现象，敏感内容不要发到公开讨论区'}
 ]},
 {id:'web',title:'网站搭建',en:'BUILD FOR THE WEB',intro:'先做能打开的页面，再添加交互与服务',items:[
  {q:'最小网站需要什么',a:'创建 index.html、style.css、app.js 三个文件，分别负责结构、样式和交互\n通过本地 HTTP 服务预览，检查桌面、手机与键盘操作\n把图片、字体和脚本放进项目，避免引用自己电脑上的绝对路径',links:[['GitHub Pages 官方指南','https://docs.github.com/en/pages/getting-started-with-github-pages/creating-a-github-pages-site']]},
  {q:'怎么部署自己的域名与 HTTPS',a:'把静态页面上传 GitHub Pages，或选择支持静态资源的托管平台\n按平台说明配置域名 DNS，等待证书签发后检查 HTTPS\n登录、验证码与文件存储需要后端，API Key 保存在服务器环境变量或 Secret 中',links:[['Cloudflare 文档','https://developers.cloudflare.com/'],['Cloudflare 控制台','https://dash.cloudflare.com/']]},
  {q:'给网站添加动效组件',a:'先在技能库搜索需要的效果，阅读对应 SKILL.md 的依赖和参数\nReact 组件接入 React 工程后构建成静态文件，原生页面可加载构建后的脚本\n完成后检查移动端、加载失败、键盘操作和减少动态效果偏好',links:[['React Bits 指引','https://www.reactbits.dev/get-started/index'],['查找网页技能','library.html?q=react-bits']]}
 ]},
 {id:'game',title:'游戏制作',en:'MAKE SOMETHING PLAYABLE',intro:'先把一个有趣的小玩法做完整',items:[
  {q:'第一款小游戏从哪里开始',a:'先做一个 2D 原型，例如躲避障碍、收集物品或简单解谜\n写清输入方式、目标、失败条件和一局时长，再加入计分、暂停、重开与声音\n先用简单图形完成玩法，再替换为你有使用权的美术和音乐',links:[['Godot 第一款 2D 游戏','https://docs.godotengine.org/en/stable/getting_started/first_2d_game/index.html']]},
  {q:'怎样让 Agent 帮忙做游戏',a:'给它一个明确的小任务，例如「角色只能左右移动，碰到障碍后显示重开按钮」\n提供工程文件、运行方式、期望效果与验收条件\n每次只增加一个主要机制，运行测试后保存 Git 提交，方便回退'},
  {q:'MOD 安装前要注意什么',a:'核对游戏版本、模组加载器、依赖和作者的安装说明\n先备份存档，在独立配置中测试，出现冲突时逐个停用排查\n从工坊或模组作者的发布页下载，遵守游戏与模组许可',links:[['游戏 MOD 资源','resources.html#mods']]}
 ]},
 {id:'agent',title:'Agent 必需',en:'A GOOD WORKING PARTNER',intro:'给 Agent 清楚的上下文，也给它可验证的结果',items:[
  {q:'开始任务前，准备哪四样东西',a:'目标：最后希望做成什么\n材料：项目文件、参考图和已有技能\n约束：系统、预算、隐私边界与允许修改的范围\n验收：怎样运行，做到什么算完成'},
  {q:'模型、工具、技能分别是什么',a:'模型负责理解与生成，工具负责读写文件、运行命令和访问服务\n技能提供针对特定任务的流程、示例和注意事项\n安装技能不会自动获得模型额度或 API Key，需要在宿主 Agent 中配置相应能力'},
  {q:'怎么在本站接入自己的模型',a:'进入 Agent 页面，查看模型连接设置，填写服务提供方要求的地址、模型名与 API Key\n先用短问题测试连接，再处理复杂任务\n密钥不要写进前端源码、公开仓库、技能包或反馈截图',links:[['打开 Agent','agent.html']]},
  {q:'如何让 Agent 更容易完成任务',a:'先让它阅读项目说明和现有实现，提供真实错误信息而非只说「不行」\n要求先完成一个可运行的最小版本，再逐步改进\n运行项目检查、审阅差异并保存版本，避免把未验证的输出直接当成结果'}
 ]},
 {id:'vscode',title:'VS Code 环境搭建',en:'SET UP YOUR WORKBENCH',intro:'一套够用、好维护的本地开发环境',items:[
  {q:'Windows 上先安装哪些软件',a:'从官网下载 VS Code、Node.js LTS 与 Git，按安装向导完成设置\n安装后重新打开终端，再检查版本\nPython 项目另外安装 Python，并在项目中创建虚拟环境',links:[['VS Code 官方安装指引','https://code.visualstudio.com/docs/setup/windows'],['Node.js 下载','https://nodejs.org/en/download'],['Git 下载','https://git-scm.com/downloads/']]},
  {q:'检查环境的命令',a:'在 VS Code 中打开项目文件夹，使用「终端 → 新建终端」执行下面的命令\n如果提示找不到命令，重开终端并检查安装选项与 PATH',code:'node --version\nnpm --version\ngit --version'},
  {q:'怎么启动已有网页工程',a:'先阅读项目 README 和 package.json，按项目要求安装依赖\n只有存在对应脚本时才运行 npm run dev\n原生静态页面可使用编辑器的本地预览扩展，通过 HTTP 地址打开；不要直接用 file:// 测试模块脚本'},
  {q:'扩展和版本管理怎么选',a:'先装语言支持、格式化工具和你实际使用的 Agent 扩展\n用 .gitignore 排除 node_modules、虚拟环境、密钥和本机数据库\n依赖锁文件应随工程提交，避免每台电脑安装不同版本'}
 ]},
 {id:'skills',title:'技能创建和使用',en:'MAKE KNOWLEDGE REUSABLE',intro:'把做成一件事的方法，变成下次能直接调用的技能',items:[
  {q:'怎么安装和调用技能',a:'先查看来源仓库、许可、SKILL.md 和脚本内容\n使用 skills CLI 安装时选择你实际使用的 Agent，完成后按宿主要求刷新技能\n对 Agent 说明任务并指定技能名，安装本身不会自动执行整个任务',code:'npx skills find\nnpx skills add vercel-labs/skills --skill find-skills',links:[['Skills 官方文档','https://skills.sh/docs']]},
  {q:'一个技能目录应该有什么',a:'目录里至少有 SKILL.md，在开头用 YAML 写明 name 与 description\n正文包括适用情形、输入材料、执行步骤、验证方式和限制\n脚本放 scripts，参考资料放 references，素材放 assets；保留来源与许可',code:'---\nname: my-first-skill\ndescription: 说明技能解决什么问题，以及什么时候使用\n---\n\n# 我的第一个技能\n\n1. 确认输入与目标\n2. 按步骤执行\n3. 验证输出并说明结果'},
  {q:'怎么在本站创建和保存技能',a:'在「创建」页编辑内容并生成技能包，或在技能库导入 ZIP\n上传通过 suifeng 检查后保存到自己的账号空间\n公开技能目录仅展示元数据，受限第三方组件原件不会自动公开',links:[['创建技能','create.html'],['打开技能库','library.html']]},
  {q:'更新技能时一起维护什么',a:'同步更新 SKILL.md、相关脚本、依赖与使用示例\n技能数量或功能变化时，同步维护说明书、目录和对应压缩包\n公开发布前移除凭据与私人文件，核对第三方素材的分发许可'}
 ]}
];
