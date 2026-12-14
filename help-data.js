export const chapters = [
  {
    "id": "faq",
    "title": "常见问题",
    "en": "START HERE",
    "intro": "账号、文件与技能库的几个小答案",
    "items": [
      {
        "q": "这里是怎样的网站",
        "a": "隨風是面向所有热爱创作、设计与代码的人的开源技能社区\n随风是站长和工作室的代称，个人账号的资料按各自权限隔离\n网站功能与技能目录会持续更新，公开内容的使用仍应遵循原作者许可",
        "links": [
          [
            "服务条款与隐私",
            "legal.html#terms"
          ]
        ]
      },
      {
        "q": "怎样使用我的草稿箱",
        "a": "进入资源转盘，点击「我的草稿箱」\n可以新建文件夹、导入文件或整个文件夹，双击打开或预览，支持搜索、多选、移动和 ZIP 下载\n拖向右上角垃圾桶时显示揉纸动画，停留 1.3 秒再松手，或放下后长按确认\n删除会放入回收站，可恢复；永久删除或注销账号请按隐私政策联系站长\n看到「已同步云端」后才表示保存完成",
        "links": [
          [
            "打开草稿箱",
            "resources.html#drafts"
          ],
          [
            "隐私与数据删除",
            "legal.html#privacy"
          ]
        ]
      },
      {
        "q": "怎么注册和登录",
        "a": "注册先填写邮箱并发送验证码，进入独立验证页面\n在六格输入框填写邮箱验证码，再设置密码并确认\n密码至少 8 位，同时包含英文字母与数字，可添加英文键盘符号\n验证码每 60 秒可发送一次，5 分钟内有效，注册成功后使用邮箱与密码登录",
        "links": [
          [
            "打开登录页",
            "login.html"
          ]
        ]
      },
      {
        "q": "验证码没收到怎么办",
        "a": "先确认邮箱拼写，再检查垃圾邮件或广告邮件分类\n等倒计时结束后重新发送，使用最新一封邮件里的验证码\n如果仍然失败，在 Bug 反馈中提供时间和页面报错，不要提交验证码或密码"
      },
      {
        "q": "收藏或对话重新登录后看不到怎么办",
        "a": "确认使用的是同一邮箱账号\n收藏、对话和未发送文字每次变化会自动保存，无需手动保存\n页面顶部显示「已同步云端」后，收藏、对话和设置会随账号恢复，换设备也可读取\n显示「未同步 · 重试」时，点击重试并等待同步成功；退出登录会先等待保存\n保存中断的非密钥内容会在本浏览器重新登录同一账号后继续同步\n旧版从未成功上传、也没有其他副本的内容不一定能找回"
      },
      {
        "q": "为什么注册提示 PBKDF2 迭代次数错误",
        "a": "旧版认证参数超过了云端环境限制，现已调整为兼容的加密参数\n刷新页面后重新获取验证码再注册，如果仍出现相同报错，请记录发生时间并反馈"
      },
      {
        "q": "技能目录和我上传的文件有什么区别",
        "a": "公开目录展示技能用途、分类与来源，完整第三方技能包不随公开目录分发\n你上传并通过检查的文件保存在自己的账号空间，技能库的「我的文件」可查看和下载"
      },
      {
        "q": "可以上传哪些文件，限制是多少",
        "a": "可以上传代码、文档或 ZIP，单个文件最多 8 MiB\n每个账号最多 500 个文件，总量 128 MiB\nZIP 最多 512 个条目，展开后不超过 24 MiB，不接受加密包、嵌套压缩包或不安全路径"
      },
      {
        "q": "文件报错或者账号被冻结怎么办",
        "a": "损坏文件和语法错误会显示检查结果，部分可安全修复的格式问题会自动处理\n病毒引擎命中会记录警告，第 3 次冻结账号在文件服务中的数据访问\n误报请通过 Bug 反馈提交时间、文件名和报错，不要反复上传同一文件"
      },
      {
        "q": "文件服务离线，或者换设备后看不到文件",
        "a": "先确认登录的是同一邮箱，刷新页面后重试\n文件与设置服务已迁至 Cloudflare，电脑关机不影响在线服务\n退出登录会清除当前标签页会话，重要文件建议另外备份"
      },
      {
        "q": "忘记密码怎么找回",
        "a": "登录页点击“忘记密码”，填写绑定邮箱并获取6位验证码，然后设置新密码。验证码5分钟有效，每60秒可重新发送。旧账号或同一邮箱关联多个账号时，可展开并填写账号。密码重置成功后使用新密码重新登录。",
        "links": [
          [
            "找回密码",
            "reset-password.html"
          ]
        ]
      }
    ]
  },
  {
    "id": "study",
    "title": "学习工具",
    "en": "STUDY TOOLS",
    "intro": "背词与代码练习：大学英语词汇按四、六级大纲或教材单元复习，Python 按实验章节过一遍课后练习",
    "items": [
      {
        "route": "english-vocab",
        "q": "大学英语词汇练习 · 四级、六级与教材",
        "a": "可按《新综合大学英语 1》的八个单元复习，也可选英语四级、六级完整范围或六级新增词。四六级词库收录大纲中的主词及派生、相关词，并剔除高中课标词。掌握情况和错词保存在当前浏览器。",
        "links": [
          ["开始背词", "./college-english-vocab.html"],
          ["英语四级", "./college-english-vocab.html#cet4"],
          ["英语六级", "./college-english-vocab.html#cet6"],
          ["只练六级新增词", "./college-english-vocab.html#cet6-extra"]
        ]
      }
    ,
      {
        "route": "python-review",
        "q": "Python 程序设计 · 实验复习",
        "a": "按《Python 语言程序设计基础与应用》第 1—5 章课后练习整理：基础语法与输入输出、数据类型与格式化、分支与循环、循环嵌套与列表、字典与集合，共 15 道练习与 10 道自测题\n每道练习先看目标与考点，自己写一遍再展开参考代码对照；标为“已掌握”后进度保存在当前浏览器",
        "links": [
          [
            "打开复习工具",
            "./python-review.html"
          ]
        ]
      }]
  },
  {
    "id": "bugs",
    "title": "改善与意见",
    "en": "MAKE IT BETTER",
    "intro": "把使用中的发现和创作中的想法告诉我们",
    "items": [
      {
        "q": "提交改善",
        "a": "发现页面问题、交互不顺或可以改善的细节，请发送到工作室邮箱 picasso1234@qq.com\n说明页面地址、期待的效果和实际情况，附上必要的复现步骤与截图，方便我们核对改善\n也可在站内提交意见，点击下面的邮件入口会预填主题和模板，由你确认后发送；请不要附带密码、验证码或密钥",
        "template": "改善主题：\n页面地址：\n期待的效果：\n实际情况与复现步骤：\n设备与浏览器：\n截图或不含隐私的示例：\n",
        "links": [
          [
            "站内提交意见",
            "feedback.html"
          ],
          [
            "发送改善反馈",
            "mailto:picasso1234@qq.com?subject=Withwind%20%C2%B7%20%E6%8F%90%E4%BA%A4%E6%94%B9%E5%96%84&body=%E6%94%B9%E5%96%84%E4%B8%BB%E9%A2%98%EF%BC%9A%0A%E9%A1%B5%E9%9D%A2%E5%9C%B0%E5%9D%80%EF%BC%9A%0A%E6%9C%9F%E5%BE%85%E7%9A%84%E6%95%88%E6%9E%9C%EF%BC%9A%0A%E5%AE%9E%E9%99%85%E6%83%85%E5%86%B5%E4%B8%8E%E5%A4%8D%E7%8E%B0%E6%AD%A5%E9%AA%A4%EF%BC%9A%0A%E8%AE%BE%E5%A4%87%E4%B8%8E%E6%B5%8F%E8%A7%88%E5%99%A8%EF%BC%9A%0A%E6%88%AA%E5%9B%BE%E6%88%96%E4%B8%8D%E5%90%AB%E9%9A%90%E7%A7%81%E7%9A%84%E7%A4%BA%E4%BE%8B%EF%BC%9A%0A"
          ]
        ]
      },
      {
        "q": "提交意见",
        "a": "欢迎把功能建议、创作需求和使用体验发送到工作室邮箱 picasso1234@qq.com\n写清使用场景、希望新增或调整的内容，以及它能带来什么帮助\n点击下面的邮件入口会预填主题和模板；也可以复制模板后通过自己的邮箱发送",
        "template": "意见主题：\n使用场景：\n希望新增或调整的内容：\n为什么有帮助：\n其他补充：\n",
        "links": [
          [
            "发送使用意见",
            "mailto:picasso1234@qq.com?subject=Withwind%20%C2%B7%20%E6%8F%90%E4%BA%A4%E6%84%8F%E8%A7%81&body=%E6%84%8F%E8%A7%81%E4%B8%BB%E9%A2%98%EF%BC%9A%0A%E4%BD%BF%E7%94%A8%E5%9C%BA%E6%99%AF%EF%BC%9A%0A%E5%B8%8C%E6%9C%9B%E6%96%B0%E5%A2%9E%E6%88%96%E8%B0%83%E6%95%B4%E7%9A%84%E5%86%85%E5%AE%B9%EF%BC%9A%0A%E4%B8%BA%E4%BB%80%E4%B9%88%E6%9C%89%E5%B8%AE%E5%8A%A9%EF%BC%9A%0A%E5%85%B6%E4%BB%96%E8%A1%A5%E5%85%85%EF%BC%9A%0A"
          ]
        ]
      }
    ]
  },
  {
    "id": "web",
    "title": "网站搭建",
    "en": "BUILD FOR THE WEB",
    "intro": "先分清页面、云端服务、域名与账号，再把作品公开",
    "items": [
      {
        "q": "动态网页和静态网页有什么区别",
        "a": "静态网页由服务器直接分发 HTML、CSS、JavaScript、图片等文件；也可以有动画、搜索和复杂交互，并不是“不会动的网页”\n动态功能需要服务端按请求处理数据，例如验证登录、存储文件、生成个性化结果\n两者可以组合：本站就用静态前端配云端账号与文件接口，前端公开并不代表后台数据公开"
      },
      {
        "q": "静态网页需要准备什么",
        "a": "准备页面入口 index.html、样式 CSS、脚本 JavaScript 和素材，整理好引用路径\n使用 React 等构建工具时先得到部署产物；纯 HTML 页面可直接部署。通过 HTTP 预览并检查手机适配、链接与控制台\n不要把电脑绝对路径、密码、API Key 或私人文件放进公开网页仓库",
        "links": [
          [
            "Cloudflare 静态资源指南",
            "https://developers.cloudflare.com/workers/static-assets/"
          ]
        ]
      },
      {
        "q": "怎么用 GitHub 和 Cloudflare 公开静态网页",
        "a": "先把网页源码提交到自己的 GitHub 仓库，确认部署目录里有 index.html\n可以在 Cloudflare Workers 连接 GitHub，配置生产分支、构建命令和静态资源输出目录，完成首次部署；以后推送提交可自动更新。已有 Pages 项目也可继续使用相应部署方式\n另一种方式是 GitHub Pages 托管页面、Cloudflare 管理 DNS。DNS 负责把域名指向正确服务，本身不等于已经部署网页",
        "links": [
          [
            "Cloudflare 官方 Git 自动部署",
            "https://developers.cloudflare.com/workers/ci-cd/builds/git-integration/"
          ],
          [
            "Cloudflare 静态资源",
            "https://developers.cloudflare.com/workers/static-assets/"
          ],
          [
            "GitHub Pages 官方快速开始",
            "https://docs.github.com/en/pages/quickstart"
          ]
        ]
      },
      {
        "q": "GitHub 为什么打不开，一定需要魔法吗",
        "a": "GitHub 是海外服务，部分网络的跨境链路可能不稳定；但打不开不等于所有情况都必须使用代理\n先看 GitHub 状态页，再区分 DNS 解析、连接超时、证书、浏览器扩展或代理设置问题；可以对比另一条可信网络\n如果所在网络确实无法直连，再检查你自己的网络访问方式与代理是否正常。不要关闭 HTTPS 校验，也不要在来历不明的 GitHub 镜像站输入账号密码",
        "links": [
          [
            "GitHub 官方状态页",
            "https://www.githubstatus.com/"
          ],
          [
            "GitHub 官方连接排查",
            "https://docs.github.com/en/get-started/using-github/troubleshooting-connectivity-problems"
          ]
        ]
      },
      {
        "q": "动态网站需要准备什么",
        "a": "除前端外，还要有可处理请求的后端、数据库或存储，以及部署配置、日志和备份\n可使用 Cloudflare Worker 等云端运行环境，不一定需要购买一台长期运行的传统服务器；平台能力与免费配额需单独核对\n账号验证、文件权限和模型密钥放在服务端处理。正式服务不要依赖你的电脑一直开机",
        "links": [
          [
            "Cloudflare Workers 文档",
            "https://developers.cloudflare.com/workers/"
          ]
        ]
      },
      {
        "q": "独立域名是什么，哪类网站需要",
        "a": "独立域名是你注册并管理的网址名称，例如 withwind.cn；DNS 将它指向托管服务，HTTPS 证书保护连接\n静态网页和动态网站都可以使用独立域名，也都可以先用平台分配的地址；独立域名不是动态功能的前提\n它主要改善品牌、网址稳定性与服务入口管理。网站搬家可以调整 DNS，域名与托管服务不是同一件东西",
        "links": [
          [
            "Cloudflare 域名与 DNS",
            "https://developers.cloudflare.com/dns/"
          ]
        ]
      },
      {
        "q": "动态网站设置登录有什么用",
        "a": "登录用于确认身份，把收藏、对话、草稿和文件绑定到同一个账号，并控制谁能访问或修改\n真正的权限校验必须在每个服务端接口执行；只有登录表单或前端判断，不能保护私人数据\n登录会话、过期与退出机制要和后端存储配套，保存数据时使用服务端确认的账号，不能相信客户端随意传来的账号名"
      },
      {
        "q": "沙盒是什么，登录后怎样设置沙盒",
        "a": "沙盒是限制代码或操作权限的隔离环境，不是登录本身；用户空间与执行沙盒也需要分别设计\n账号空间通过服务端鉴权与按账号分区的数据访问实现；运行陌生代码时可用隔离 iframe、Worker、容器或受限运行环境，并设置网络、时间、资源和文件边界\n例如本站浏览器运行区采用无同源权限的 iframe 与 Worker，并限制联网和执行时间。不要把完整服务器密钥、Cookie 或主页面权限交给用户代码",
        "code": "浏览器预览的最小隔离起点：\n<iframe sandbox=\"allow-scripts\" referrerpolicy=\"no-referrer\"></iframe>\n\n仍需另外设置 CSP、超时与资源限制；不能仅靠 iframe 属性保护整个后端。",
        "links": [
          [
            "MDN iframe sandbox 说明",
            "https://developer.mozilla.org/en-US/docs/Web/HTML/Reference/Elements/iframe#sandbox"
          ]
        ]
      },
      {
        "q": "邮箱密码和验证码登录需要什么",
        "a": "邮箱密码需要服务端安全保存密码校验值、登录限流、会话 Cookie 和找回机制，不能明文保存密码\n邮箱验证码还需要发信服务、已验证的发件域名、有效期、重试次数和发送间隔；短信验证码需要短信提供商，通常按消息计费\n可以先在服务商免费额度内启动，但发信、数据库和服务器是否收费分别计算；“登录免费”不代表所有配套服务永久免费",
        "links": [
          [
            "Resend 发件域名说明",
            "https://resend.com/docs/dashboard/domains/introduction"
          ]
        ]
      },
      {
        "q": "Google 和 Apple 登录分别需要什么",
        "a": "Google：创建开发者项目与 Web OAuth 客户端，配置同意页面、允许的来源或回调地址，服务端验证身份令牌并绑定本站账号\nApple：准备相应 Apple Developer 资格、启用 Sign in with Apple 的主 App ID、Services ID、网站域名和返回地址，以及服务端使用的私钥；Developer Program 通常有会员费用，按资格与地区规则核对\n两种方式都不能只添加一个图标按钮；回调验证、会话与账号绑定同样需要后端。Client ID 可公开，私钥或客户端 Secret 不能放前端",
        "links": [
          [
            "Google 官方设置指南",
            "https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid"
          ],
          [
            "Apple 官方网站登录配置",
            "https://developer.apple.com/help/account/capabilities/configure-sign-in-with-apple-for-the-web"
          ],
          [
            "Apple 开发者计划",
            "https://developer.apple.com/programs/enroll/"
          ]
        ]
      },
      {
        "q": "哪种登录最方便，怎样先降低成本",
        "a": "对新站，先做好邮箱密码登录，或在目标用户能稳定访问的情况下增加 Google 登录，通常更容易起步\n已有 Google 账号的用户可少记一个密码；Apple 的开发者与网站配置要求更多，可在确有用户需求时加入\n不要把任何托管身份平台概括为无限免费：OAuth 接入、身份平台配额、邮件、短信与后端费用要分别核对。优先利用现有免费额度，并保留邮箱恢复入口",
        "links": [
          [
            "Google Identity Services",
            "https://developers.google.com/identity/gsi/web/guides/get-google-api-clientid"
          ],
          [
            "托管身份平台费用说明",
            "https://cloud.google.com/identity-platform/pricing"
          ]
        ]
      }
    ]
  },
  {
    "id": "game",
    "title": "游戏制作",
    "en": "MAKE SOMETHING PLAYABLE",
    "intro": "从一个能玩的原型开始，走进 2D 与 3D 制作流程",
    "items": [
      {
        "q": "体验游戏",
        "route": "play",
        "a": "在《浮潮》中，从一枚打捞钩开始扩建木筏，驶向白礁灯塔。《荒境》则从雨中的灰松湖岸出发，沿栈桥寻找电池，回值守屋修复电台。",
        "demos": [
          {
            "title": "浮潮 TIDEWAKE · 木筏求生",
            "href": "./games/tidewake/",
            "image": "./games/tidewake/preview.webp",
            "alt": "浮潮实机画面，玩家站在木筏上手握打捞钩，前方海面散落漂流木和补给桶，远处是白礁灯塔。"
          },
          {
            "title": "荒境 WILDLAND",
            "href": "./games/wildland/",
            "image": "./games/wildland/preview.webp",
            "alt": "灰松湖岸值守站实机画面，湿木栈桥映着屋檐和天光，右手提着风灯。"
          }
        ],
        "links": [
          [
            "Super Smash Bros. Ultimate 网页版",
            "./games/smash-ultimate/"
          ]
        ]
      },
      {
        "q": "选择 2D 或 3D 学习路线",
        "a": "零基础先做一个小而完整的项目：有开始、有挑战、有成功和失败、有重来\n2D 路线以“世界树下的跳跃关卡”为例，从引擎、场景节点、角色子场景，到土狼时间、镜头和美术生产\n3D 路线以“世界树遗迹探险”为例，包含 Godot、Unity、Unreal，角色、相机、灯光、动画和发布\n每个章节都有可验证的小目标、代码或配置步骤、来源链接；先完成灰盒原型，再替换美术，不要求同时学三个引擎",
        "links": [
          [
            "开始 2D 游戏制作",
            "#game2d/0"
          ],
          [
            "开始 3D 游戏制作",
            "#game3d/0"
          ]
        ]
      },
      {
        "q": "教程、开源 Demo 与商业案例怎么区分",
        "a": "开源 Demo：本站核对源文件和许可，提供美术资源 ZIP 与源码位置；使用同一快照跟做更容易复现\n商业游戏：只分析开发者公开的方法，不把商业模型、关卡或贴图当成免费素材；本站复现步骤是独立教学方案，不声称拿到了商业工程\nREA 用于已发布浏览器包的静态分析，完整开源项目直接读代码更准确；分析报告会写清证据范围，不能由启动脚本推断 WASM 内部玩法实现",
        "links": [
          [
            "美术资源与分析记录",
            "./assets/game-tutorials/README.md"
          ],
          [
            "官方 Godot 在线 Demo",
            "https://godotengine.github.io/godot-demo-projects/"
          ]
        ]
      },
      {
        "q": "想找游戏交流群，不要错过 Discord",
        "a": "如果你想有个游戏交流群，一定不要错过 Discord：能按引擎、程序、美术、关卡设计、作品展示等频道交流\n从引擎官网社区页进入官方 Discord 或其列出的社区，阅读规则后再发问；不是所有服务器都提供中文支持\n提问附引擎精确版本、期待与实际结果、最小复现工程和错误日志。不要发账号密钥、未获授权的商业资源；私聊下载物也要核对来源",
        "links": [
          [
            "Godot 官方与社区入口",
            "https://godotengine.org/community/"
          ],
          [
            "Godot 官方 Discord",
            "https://discord.com/invite/godotengine"
          ],
          [
            "Unity 社区",
            "https://unity.com/community"
          ],
          [
            "Unreal 开发者社区",
            "https://dev.epicgames.com/community/"
          ]
        ]
      }
    ]
  },
  {
    "id": "agent",
    "title": "Agent 必需",
    "en": "A GOOD WORKING PARTNER",
    "intro": "从浏览器权限、模型接入，到可靠地完成工作",
    "items": [
      {
        "q": "先分清模型、Agent、Skill 和 MCP",
        "a": "模型负责理解与生成；Agent 在模型之外组织步骤和工具；Skill 提供可复用的方法；MCP 连接外部工具与资料\n会聊天不代表已经取得文件或浏览器权限。使用本站时推荐先接 MCP，登录后从 MCP 按钮生成只读密钥，在客户端设置 Bearer Token。每轮通过 Withwind Skill 做轻量检查，有任务再检索并选择技能",
        "links": [
          [
            "接入本站 MCP",
            "mcp.html"
          ]
        ]
      },
      {
        "q": "浏览器权限应该怎么设置",
        "a": "先在浏览器扩展详情里确认 Agent 扩展已启用，再按任务授予网站访问权限\nChrome 可以选点击时、特定网站或所有网站；Edge 可从扩展管理进入详情。常用站点可单独允许，任务完成后也能收回\n网站访问权限与电脑完全访问权限是两回事，允许读取一个网页并不等于授权修改所有本地文件",
        "links": [
          [
            "Chrome 官方扩展权限说明",
            "https://support.google.com/chrome/answer/2664769?hl=zh-Hans"
          ]
        ]
      },
      {
        "q": "浏览器扩展入口在哪里，怎么用",
        "a": "这里说的“扩展坞”是浏览器扩展／插件入口，不是 USB-C 硬件\n在地址栏右侧打开扩展或拼图菜单，找到对应 Agent 扩展，可固定到工具栏；点图标查看连接状态\n找不到时打开扩展管理，确认已安装并启用；安装来源优先使用客户端提供的官方入口",
        "code": "Chrome：chrome://extensions/\nEdge：edge://extensions/",
        "links": [
          [
            "Chrome 官方安装与管理说明",
            "https://support.google.com/chrome/answer/2664769?hl=zh-Hans"
          ]
        ]
      },
      {
        "q": "WorkBuddy 怎样直接操控自己的浏览器",
        "a": "打开 WorkBuddy 的设置 → 智能体 → 浏览器操控，找到 Chrome、Edge 等浏览器的“前往安装”\n安装对应官方扩展，在浏览器工具栏打开它并确认已连接，再向 Agent 指明浏览器和目标标签页\n连接成功后可通过页面元素与 DOM 完成许多点击和输入操作；画布、视觉检查等场景仍可能用到截图。不是保证全程零截图，也不需要把“完全访问电脑”当成 DOM 操控开关",
        "links": [
          [
            "WorkBuddy 官方浏览器操控说明",
            "https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Right-Sidebar"
          ]
        ]
      },
      {
        "q": "允许完全访问更方便吗，有哪些风险",
        "a": "完全访问能减少确认，但不是所有任务最好的默认选择。WorkBuddy 官方建议日常使用默认权限\n入口在输入框底部权限按钮。完全访问会扩大文件、命令和网络操作的自主范围，误解任务或恶意网页指令可能导致误删、覆盖文件或泄露资料\n需要时先用独立工作目录和备份，限定任务与网站范围，结束后恢复默认权限；浏览器敏感页面仍应自己确认关键操作",
        "links": [
          [
            "WorkBuddy 官方权限与沙箱说明",
            "https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Permission-Modes"
          ],
          [
            "Chrome 官方权限风险说明",
            "https://support.google.com/chrome_webstore/answer/186213"
          ]
        ]
      },
      {
        "q": "使用 Codex 要准备什么，必须用电脑桌面端吗",
        "a": "本站的本地文件与浏览器协作教程以电脑桌面端为推荐环境：准备兼容的电脑、可用账号、网络和项目文件夹，并按任务授予权限\nCodex 也有 IDE、CLI 与网页等使用形式，不是必须先安装桌面应用才能使用 VS Code 扩展\n登录方式与可用功能以当前客户端和账号资格为准；需要操作本机文件或浏览器时，还要完成相应客户端和浏览器连接设置",
        "links": [
          [
            "Codex 官方 IDE 指南",
            "https://learn.chatgpt.com/docs/codex/ide"
          ],
          [
            "官方认证方式",
            "https://learn.chatgpt.com/docs/auth?surface=cli"
          ]
        ]
      },
      {
        "q": "WorkBuddy 怎么更换自定义模型",
        "a": "在 WorkBuddy 设置的模型页添加或编辑自定义模型，选择提供商或 Custom，填写接口地址、模型名和 API Key，保存后从对话模型选择器选中\n优先按服务商官方参数配置；自定义协议与接口路径不匹配可能导致调用失败。密钥不要写进公开仓库\n自定义模型的额度和费用由对应服务商决定，不等于 WorkBuddy 内置模型额度",
        "links": [
          [
            "WorkBuddy 官方模型配置",
            "https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Model"
          ]
        ]
      },
      {
        "q": "换成自定义模型后，为什么发照片读不到",
        "a": "先检查所选模型是否具备视觉能力，以及接入配置中的图片输入能力是否匹配\n如果模型或当前接口没有接收图片，Agent 就不能理解发送的照片；仅填写一个模型名称不会自动增加视觉能力\n可以换回支持图片的内置模型，或使用明确支持图片输入的接口与模型。这个限制取决于模型、接口和客户端版本，不能概括为所有自定义模型都不能读图",
        "links": [
          [
            "WorkBuddy 官方模型能力与配置",
            "https://www.codebuddy.cn/docs/workbuddy/From-Beginner-to-Expert-Guide/Function-Description/Model"
          ]
        ]
      },
      {
        "q": "VS Code 怎么接入 DeepSeek",
        "a": "在 VS Code 扩展面板安装可信的 AI 编程扩展，例如 Cline；在其设置选择 DeepSeek 或 OpenAI Compatible\n填写自己在 DeepSeek 官方平台创建的 API Key，选择当前支持的模型；兼容接口按官方示例使用 https://api.deepseek.com\n先用简单问答验证连接，再授权修改项目。模型名称与支持范围会变化，以下方官方指南为准",
        "links": [
          [
            "DeepSeek 官方 Cline 接入指南",
            "https://github.com/deepseek-ai/awesome-deepseek-agent/blob/main/docs/cline.md"
          ],
          [
            "DeepSeek API Key",
            "https://platform.deepseek.com/api_keys"
          ]
        ]
      },
      {
        "q": "VS Code 怎么安装和打开 Codex",
        "a": "在 VS Code 的扩展面板搜索 Codex，核对发布者为 OpenAI，安装后打开侧栏并按提示登录\n若图标没出现，可从命令面板运行 Codex: Open Codex Sidebar；使用你已有的项目文件夹开始对话\n选择 ChatGPT 登录还是 API Key，按客户端支持方式和你的账号情况决定；不要把密钥粘贴进普通聊天",
        "code": "Ctrl+Shift+X：扩展面板\nCtrl+Shift+P：命令面板\nCodex: Open Codex Sidebar",
        "links": [
          [
            "Codex 官方 IDE 指南",
            "https://learn.chatgpt.com/docs/codex/ide"
          ],
          [
            "官方认证说明",
            "https://learn.chatgpt.com/docs/auth?surface=cli"
          ]
        ]
      },
      {
        "q": "接入 Codex 后打不开，先排查什么",
        "a": "先区分是扩展没启动、登录失败还是执行命令失败：核对官方扩展已启用，更新兼容版本并重载窗口，查看输出或错误日志\n登录问题检查浏览器认证回调、网络和实际登录方式；公司设备还可能受组织策略限制\nWindows 若日志提示原生依赖或沙箱错误，再按官方故障说明检查 C++ 运行依赖或 Windows/WSL 环境，不要一开始就删除账号凭据或盲目关闭全部安全功能",
        "code": "在 VS Code 命令面板执行：\nDeveloper: Reload Window\nCodex: Open Codex Sidebar",
        "links": [
          [
            "Windows 官方故障排查",
            "https://learn.chatgpt.com/docs/windows/windows-sandbox"
          ],
          [
            "官方登录与设备代码说明",
            "https://learn.chatgpt.com/docs/auth?surface=cli"
          ]
        ]
      },
      {
        "q": "使用 ChatGPT 必须准备外国手机号吗",
        "a": "通常不需要手机号就能创建 OpenAI 账号或使用 ChatGPT；桌面端访问 Codex 时可能另行要求手机号验证，首次创建 API Key 也有对应验证要求\n若页面确实要求验证，需要使用官方支持、由你长期控制且可正常接收验证码的手机号；并非任意境外号或临时接码号都能通过\n先确认你使用的产品、可用地区与页面提示，不要把“购买外国手机号”写成所有 ChatGPT 用户的必需步骤",
        "links": [
          [
            "OpenAI 官方手机号要求",
            "https://help.openai.com/en/articles/8983040-what-does-phone-verification-look-like"
          ]
        ]
      },
      {
        "q": "登录用什么方式更合适，推荐 Google 吗",
        "a": "如果你已经有稳定可用的 Google 账号，可以优先考虑“使用 Google 继续”，减少单独管理一个密码；也可按自身情况使用邮箱、Apple 等方式\n已有账号优先沿用最初的登录方式。相同邮箱不代表所有登录方式都能任意切换，遇到认证方式不匹配时按官方指引处理\n保证账号与恢复方式始终由自己掌握，并开启适合自己的安全验证",
        "links": [
          [
            "OpenAI 官方登录排查",
            "https://help.openai.com/en/articles/7426629-why-cant-i-log-in-to-chatgpt"
          ],
          [
            "官方更改登录方式说明",
            "https://help.openai.com/en/articles/4936824-changing-your-account-sign-in-method"
          ]
        ]
      }
    ]
  },
  {
    "id": "vscode",
    "title": "VS Code 环境搭建",
    "en": "SET UP YOUR WORKBENCH",
    "intro": "一套够用、好维护的本地开发环境",
    "items": [
      {
        "q": "让 Agent 引导配置语言环境",
        "a": "使用本站技能 $vscode-environment-setup，把配置过程交给具有本机执行权限的Agent\n第一步会列出Python、JS/TS、HTML/CSS、C/C++、C#、Java、Go、Rust、PHP、Godot等语言，提供项目指定版本、官方当前稳定版本和兼容分支供选择；不会一次安装所有语言\n之后检查已有环境，安装所选运行时/编译器与可信扩展，合并项目配置，实际运行与断点调试验证。已有工具优先复用，项目版本优先\n网页聊天本身不能越过浏览器权限直接安装电脑软件，需要本机Agent执行；不具备权限时提供官方渠道和逐步命令，不假装已经安装",
        "code": "使用 $vscode-environment-setup\n先检查我的项目，再列出适合的语言和官方可用版本让我选择\n选定后逐步安装、配置 VS Code，并验证运行和断点调试\n保留现有工具与项目设置",
        "links": [
          [
            "阅读完整安装技能",
            "./skills/vscode-environment-setup/SKILL.md"
          ],
          [
            "语言与版本选择表",
            "./skills/vscode-environment-setup/references/languages.md"
          ],
          [
            "打开技能库",
            "./library.html?search=vscode-environment-setup"
          ]
        ]
      },
      {
        "q": "Windows 上先安装哪些软件",
        "a": "从官网下载 VS Code、Node.js LTS 与 Git，按安装向导完成设置\n安装后重新打开终端，再检查版本\nPython 项目另外安装 Python，并在项目中创建虚拟环境",
        "links": [
          [
            "VS Code 官方安装指引",
            "https://code.visualstudio.com/docs/setup/windows"
          ],
          [
            "Node.js 下载",
            "https://nodejs.org/en/download"
          ],
          [
            "Git 下载",
            "https://git-scm.com/downloads/"
          ]
        ]
      },
      {
        "q": "检查环境的命令",
        "a": "在 VS Code 中打开项目文件夹，使用「终端 → 新建终端」执行下面的命令\n如果提示找不到命令，重开终端并检查安装选项与 PATH",
        "code": "node --version\nnpm --version\ngit --version"
      },
      {
        "q": "怎么启动已有网页工程",
        "a": "先阅读项目 README 和 package.json，按项目要求安装依赖\n只有存在对应脚本时才运行 npm run dev\n原生静态页面可使用编辑器的本地预览扩展，通过 HTTP 地址打开；不要直接用 file:// 测试模块脚本"
      },
      {
        "q": "扩展和版本管理怎么选",
        "a": "先装语言支持、格式化工具和你实际使用的 Agent 扩展\n用 .gitignore 排除 node_modules、虚拟环境、密钥和本机数据库\n依赖锁文件应随工程提交，避免每台电脑安装不同版本"
      },
      {
        "q": "Python 复习速查",
        "a": "按章节查 Python 内置函数、对象方法、流程语法和常用库。支持关键词搜索、类型筛选和一键复制示例，手机也能直接打开。",
        "links": [
          [
            "打开 Python 复习速查",
            "./python-guide.html"
          ]
        ]
      }
    ]
  },
  {
    "id": "skills",
    "title": "技能创建和使用",
    "en": "MAKE KNOWLEDGE REUSABLE",
    "intro": "把做成一件事的方法，变成下次能直接调用的技能",
    "items": [
      {
        "q": "怎么安装和调用技能",
        "a": "强烈推荐通过 MCP 接入本站，让 AI 使用 Withwind Skill\n每轮聊天或小型任务都先用 Withwind Skill 做轻量检查；执行任务时，按关键词和任务流程自动搜索相关技能，并核对对应的 SKILL.md\n找到匹配技能或可复用的部分流程后，AI 会先询问你是否调用，确认后再使用；普通闲聊不加载无关技能\n如果只想单独使用某个 Skill，下载对应 ZIP，按 AI 客户端要求导入或解压，把 SKILL.md 和需要的附件交给 AI，并说明任务即可参考使用；涉及脚本的技能仍需准备对应运行环境",
        "code": "{\n  \"mcpServers\": {\n    \"withwind\": {\n      \"url\": \"https://mcp.withwind.cn/mcp\"\n    }\n  }\n}",
        "links": [
          [
            "接入本站 MCP（推荐）",
            "#connect-mcp"
          ],
          [
            "阅读 Withwind Skill",
            "./skills/withwind-skill/SKILL.md"
          ]
        ]
      },
      {
        "q": "一个技能目录应该有什么",
        "a": "目录里至少有 SKILL.md，在开头用 YAML 写明 name 与 description\n正文包括适用情形、输入材料、执行步骤、验证方式和限制\n脚本放 scripts，参考资料放 references，素材放 assets；保留来源与许可",
        "code": "---\nname: my-first-skill\ndescription: 说明技能解决什么问题，以及什么时候使用\n---\n\n# 我的第一个技能\n\n1. 确认输入与目标\n2. 按步骤执行\n3. 验证输出并说明结果"
      },
      {
        "q": "怎么在本站创建和保存技能",
        "a": "在「创建」页编辑内容并生成技能包，或在技能库导入 ZIP\n上传通过 suifeng 检查后保存到自己的账号空间\n公开技能目录仅展示元数据，受限第三方组件原件不会自动公开",
        "links": [
          [
            "创建技能",
            "create.html"
          ],
          [
            "打开技能库",
            "library.html"
          ]
        ]
      },
      {
        "q": "更新技能时一起维护什么",
        "a": "同步更新 SKILL.md、相关脚本、依赖与使用示例\n技能数量或功能变化时，同步维护说明书、目录和对应压缩包\n公开发布前移除凭据与私人文件，核对第三方素材的分发许可"
      }
    ]
  },
  {
    "id": "game2d",
    "title": "2D 游戏制作",
    "en": "BUILD A 2D WORLD",
    "intro": "世界树平台跳跃：从节点到手感与美术",
    "parent": "game",
    "items": [
      {
        "q": "2D 先选 Godot、Unity，还是其他引擎",
        "a": "目标：选一条路线，只装需要的工具\nGodot：适合先学节点与场景，主教程用 Godot 4.x + GDScript；轻量、2D 工具完整。已有项目看 project.godot 的版本要求，旧 3.x 视频中的 KinematicBody2D 不直接照抄到 4.x\nUnity：适合已有 C# 基础或需要其资源生态，选择与教程匹配的编辑器版本，通过 Hub 创建 2D 项目；不要混用旧版输入教程与新版 Input System\nGameMaker / Construct：可以先走事件或可视化路线；网页小游戏也可用 Phaser。它们的授权和导出能力不同，按目标平台核对\n建议练习：只做左右走、跳上三层平台、捡一颗种子、到树门结束；完成后才加技能树和大地图",
        "links": [
          [
            "Godot 第一个 2D 游戏",
            "https://docs.godotengine.org/en/stable/getting_started/first_2d_game/index.html"
          ],
          [
            "Unity 零基础路线",
            "https://learn.unity.com/pathway/unity-essentials"
          ],
          [
            "GameMaker 官方手册",
            "https://manual.gamemaker.io/"
          ],
          [
            "Phaser 官方入门",
            "https://docs.phaser.io/phaser/getting-started/what-is-phaser"
          ]
        ]
      },
      {
        "q": "零基础视频：按什么顺序看",
        "a": "第一遍：完整跟做一个能结束的小游戏，不急着优化\n第二遍：不看视频重做人物移动、拾取物与失败重来；遇到问题再定位对应章节\n第三遍：在自己的关卡里加入土狼时间、跳跃缓冲和镜头前瞻；每次只改一个参数并试玩\n下列 B 站链接是中文配音或字幕版本，YouTube 为原作者教学。版本可能比你使用的引擎旧，节点和菜单以当前项目为准；第三方讲解用于辅助理解，API 以官方文档为准",
        "links": [
          [
            "Brackeys 原作者：第一个 Godot 2D 游戏",
            "https://www.youtube.com/watch?v=LOhfqjmasi0"
          ],
          [
            "B站中文：Brackeys 零基础 2D",
            "https://www.bilibili.com/video/BV1fs421N7TD/"
          ],
          [
            "B站：Godot 土狼时间演示",
            "https://www.bilibili.com/video/BV1tW421P7d8/"
          ],
          [
            "B站：视差图层与场景氛围",
            "https://www.bilibili.com/video/BV1yGUfBFEav/"
          ],
          [
            "Celeste 关卡设计：开发者 GDC 演讲",
            "https://www.youtube.com/watch?v=4RlpMhBKNr0"
          ]
        ]
      },
      {
        "q": "世界树是大环境，主角是可复用的小场景",
        "a": "这里的“世界树”是关卡主题，不是 Godot 的 SceneTree API\n1．新建 Node2D 场景命名 WorldTree，保存 scenes/world_tree.tscn，把它设为主场景\n2．背景树干、远景和雾属于视觉层：普通 Sprite2D 或 Parallax2D，默认不做碰撞\n3．真正踩得上的树枝用 TileMapLayer（给 TileSet 定义碰撞）或 StaticBody2D + CollisionShape2D。看得到的图片不等于能站立\n4．单独创建 CharacterBody2D 为根的 Player 场景，保存后拖到 WorldTree 中实例化；角色脚本跟着子场景复用，不在每个关卡重写\n5．Area2D 做出口、拾取与危险区，CanvasLayer 放 HUD；关卡向角色发信号，不把全部逻辑塞在一个脚本\n验收：只打开 Player 子场景能检查它的形状和动画；打开 WorldTree 运行时有地面、主角、镜头和出口",
        "code": "WorldTree (Node2D)                 scenes/world_tree.tscn\n├─ Background (Parallax2D / Sprite2D)\n├─ Ground (TileMapLayer)\n├─ TreeBranch (StaticBody2D)\n│  ├─ Sprite2D\n│  └─ CollisionShape2D\n├─ Player（player.tscn 的实例）\n├─ Seeds (Node2D)\n├─ Exit (Area2D + CollisionShape2D)\n└─ HUD (CanvasLayer)\n\nPlayer (CharacterBody2D)           scenes/player.tscn\n├─ CollisionShape2D（胶囊或矩形）\n├─ AnimatedSprite2D\n├─ Camera2D\n└─ AudioStreamPlayer2D",
        "links": [
          [
            "Godot 场景实例化",
            "https://docs.godotengine.org/en/stable/getting_started/step_by_step/instancing.html"
          ]
        ]
      },
      {
        "q": "第一次运行前：碰撞、输入和坐标",
        "a": "1．Player 的 CollisionShape2D 指定形状并调整包住躯干；地面也需要形状，不要只画贴图\n2．2D 的 x 向右、y 向下，所以跳跃速度是负 y。角色节点用默认 scale，调整碰撞尺寸，不靠不均匀缩放物理体修形\n3．项目设置 → Input Map 新建 move_left、move_right、jump，绑定 A/左、D/右、空格与可选手柄。代码字符串必须完全一致\n4．物理层例：1地形、2玩家、3敌人、4拾取。Player 的 Mask 要包含地形；拾取区的 Mask 包含玩家。Layer 是“我属于什么”，Mask 是“我检测什么”\n5．先用简单色块作为角色，按 F6 运行当前场景、F5 运行主场景；打开调试中的可见碰撞形状定位穿透\n验收：不穿地、不卡在出生点、三个动作都能触发。CharacterBody2D 的重力和移动要由脚本控制",
        "links": [
          [
            "CharacterBody2D/3D 官方说明",
            "https://docs.godotengine.org/en/stable/tutorials/physics/using_character_body_2d.html"
          ]
        ]
      },
      {
        "q": "人物手感：土狼时间、跳跃缓冲和短跳",
        "a": "土狼时间：走出平台后留一小段起跳窗口；不是让角色一直浮空。跳跃缓冲：落地前稍早按跳，落地后自动触发一次。短跳：松开跳跃键时削减上升速度\n本例两种窗口都用0.10秒作为调参起点，不是商业游戏固定参数。用户说的“一两帧”在60Hz约17—33ms，在144Hz约7—14ms，因此用秒数配置更稳定\n把下面脚本挂到 Player 根节点，输入动作按上一节设置。move_and_slide() 已按物理步长处理移动，不要再把 velocity 乘一次 delta\n先测正常跳，再在边缘晚按、落地前早按、轻点与长按；确认每次只跳一次。不要同时复制到官方 Demo 的旧脚本下面，否则会出现重复回调\n调参次序：角色宽度与关卡距离 → 移速 → 跳高/滞空时间 → 加减速 → 宽容窗口 → 动画与音效。保存一张参数表，别凭感觉一次改十项",
        "code": "extends CharacterBody2D\n\n@export var speed := 220.0\n@export var acceleration := 1400.0\n@export var gravity := 1200.0\n@export var jump_speed := 420.0\n@export var coyote_seconds := 0.10\n@export var buffer_seconds := 0.10\nvar coyote_left := 0.0\nvar buffer_left := 0.0\nvar jump_cut_pending := false\n\nfunc _physics_process(delta: float) -> void:\n    # floor 状态来自上一次 move_and_slide；跳跃后清零，防止重复跳。\n    coyote_left = coyote_seconds if is_on_floor() else maxf(0.0, coyote_left - delta)\n    buffer_left = maxf(0.0, buffer_left - delta)\n    if Input.is_action_just_pressed(\"jump\"):\n        buffer_left = buffer_seconds\n    velocity.y = minf(velocity.y + gravity * delta, 900.0)\n    velocity.x = move_toward(velocity.x, Input.get_axis(\"move_left\", \"move_right\") * speed, acceleration * delta)\n    if buffer_left > 0.0 and coyote_left > 0.0:\n        velocity.y = -jump_speed\n        coyote_left = 0.0\n        buffer_left = 0.0\n        jump_cut_pending = true\n    # 预输入后已松开按键时也产生短跳，避免松开事件早于起跳而漏掉。\n    if jump_cut_pending and not Input.is_action_pressed(\"jump\") and velocity.y < 0.0:\n        velocity.y *= 0.5\n        jump_cut_pending = false\n    if velocity.y >= 0.0:\n        jump_cut_pending = false\n    move_and_slide()\n",
        "links": [
          [
            "下载本站最小 Godot 4 练习工程",
            "./assets/game-tutorials/world-tree-practice.zip"
          ],
          [
            "Godot 物理移动",
            "https://docs.godotengine.org/en/stable/tutorials/physics/using_character_body_2d.html"
          ]
        ]
      },
      {
        "q": "镜头跟随：看得清前路，也不要晃",
        "a": "1．Camera2D 放在 Player 下，启用 enabled；先不加抖动，确认只有目标镜头有效\n2．开启 position_smoothing_enabled，先试速度5—8；设置 limit_left/right/top/bottom 不露出关卡外。不要把很慢的平滑当成高级感\n3．横向死区让角色在屏幕小范围内移动时镜头不跟着抖。视线前瞻可按朝向调整 offset.x，比如左右各60像素，平滑过渡而非瞬间跳变\n4．瞬移/复活后重置镜头平滑；像素画检查整数缩放、纹理最近邻过滤和角色/镜头更新时序，避免亚像素闪烁\n5．受击震屏仅改变镜头视觉 offset，不移动物理体；提供关闭或降低幅度的选项\n验收：连续走、急停、转身、跳跃、复活、走到地图边缘都不露黑边，角色与目标始终看得见",
        "links": [
          [
            "Camera2D 属性与限制",
            "https://docs.godotengine.org/en/stable/classes/class_camera2d.html"
          ]
        ]
      },
      {
        "q": "动画、攻击与受击：把反馈分层",
        "a": "先用 idle/run/jump/fall 四种动画，按地面状态与速度选择；攻击加前摇、有效帧、后摇，伤害只在有效帧开启 Hitbox（Area2D）\n碰撞体负责移动，Hitbox负责伤害，Hurtbox负责受击，三者不要混为一个巨型碰撞体。命中后同一次攻击记录已命中目标，避免每个物理帧重复扣血\n脚步、挥刀、命中、落地音效由明确状态或动画事件触发，不要每帧播放。受击可以加短暂停顿、颜色闪烁和轻微镜头反馈，先检查是否影响输入缓冲\n复杂后再把状态拆为 Idle/Run/Air/Attack/Hurt/Dead；小原型可先用少量条件，别为三种动作搭几十层架构\n验收：敌人一次攻击只扣一次血，死亡后不再接收移动；重来恢复输入和镜头，计分与HUD同步"
      },
      {
        "q": "开源拆解一：Brackeys First Game",
        "a": "已核对快照388257461dbd：First Game/scenes/player.tscn 是角色场景，scripts/player.gd 控制走跳和 AnimatedSprite2D；scenes/game.tscn 装关卡\nscripts/coin.gd、game_manager.gd 把拾取与计数分开；killzone.gd 处理失败，slime.gd 控制敌人。这是适合第一遍读懂的小项目，不按星数冒充完整商业游戏\n美术拆解：角色与敌人精灵表、地块、背景、字体。本站美术ZIP保留原相对路径、来源、Unlicense和README；音频不包含在美术包中\n跟做顺序：运行原工程 → 换一张地块 → 改移速 → 加一颗金币 → 改失败重来 → 在复制工程中加入上一节土狼时间。原脚本只在地面判断起跳，没有本站新增宽容窗口\n每次改完运行并对照变化；不要一次性用AI改写全部文件后再猜错在哪里",
        "links": [
          [
            "Brackeys 原始项目",
            "https://github.com/Brackeys/first-game-in-godot/tree/388257461dbd07b1e5020270c72fca48b30c493d"
          ],
          [
            "下载 Brackeys 2D 美术资源",
            "./assets/game-tutorials/brackeys-2d-art.zip"
          ]
        ]
      },
      {
        "q": "开源拆解二：Godot 官方 2D Platformer",
        "a": "已核对快照281a99f02178：入口是game_singleplayer.tscn，level/level.tscn 装关卡，player/player.gd 处理加速、跳跃、短跳、二段跳与动画选择\nplayer/gun.gd 管射击；level/coin.gd 通过 coin_collected 信号传递拾取；敌人、移动平台、暂停菜单各有自己的场景\n美术拆解：角色/敌人/地块纹理、粒子及界面图片；ZIP仅收美术扩展名，保留MIT许可、README与逐文件SHA256。README单独列出的音乐不打入美术包\n练习A：找到 WALK_SPEED 和 ACCELERATION_SPEED，只改变加速度体会急停差异\n练习B：阅读 get_new_animation，再给拾取添加视觉反馈；练习C：分析 Camera 边界。官方版本与旧README路径可能不完全一致，以本快照实际文件为准",
        "links": [
          [
            "官方 2D Platformer 源码",
            "https://github.com/godotengine/godot-demo-projects/tree/281a99f02178db944bcddef39aa694e3bfbe354a/2d/platformer"
          ],
          [
            "在线运行官方 Demo",
            "https://godotengine.github.io/godot-demo-projects/2d/platformer/"
          ],
          [
            "下载官方 2D 美术资源",
            "./assets/game-tutorials/godot-2d-art.zip"
          ]
        ]
      },
      {
        "q": "《死亡细胞》：3D 动画怎样变成 2D 像素帧",
        "a": "原始出处是美术负责人 Thomas Vasseur 在2018年发表的制作说明。其公开流程包含3D建模/骨骼、低分辨率无抗锯齿渲染、逐帧PNG和法线贴图，用于2D角色动画与光照；修改动作后可以重新输出帧。不是用现实相机拍人，也不代表游戏整体以3D实时渲染\n下面的练习是本站独立设计的复现方案，不是其内部工具或原工程。先掌握简单角色和一次挥击，不直接做整套商业资源\n为什么值得学：先在3D里反复修改关键姿势，再固定输出尺寸，能降低手工重画的成本；但低分辨率会丢细节，轮廓、时序和像素闪烁仍需人工检查",
        "links": [
          [
            "Thomas Vasseur 原始制作文章",
            "https://www.gamedeveloper.com/production/art-design-deep-dive-using-a-3d-pipeline-for-2d-animation-in-i-dead-cells-i-"
          ],
          [
            "继续：Blender 跟做练习",
            "#game2d/10"
          ]
        ]
      },
      {
        "q": "Blender 跟做：从模型输出自己的动作帧",
        "a": "本站练习，不使用《死亡细胞》角色：\n1．用立方体、球体做一个自己的小守卫，先看黑色剪影是否能分清头、手、武器；背景透明，灯光固定\n2．加简易骨骼，绑定网格。只做准备、挥击、接触、收回四个关键姿势；在时间轴调整停顿与速度，再补必要过渡，先看小尺寸下能否读懂\n3．正交相机固定角度和尺度，角色脚底保持同一基线。例：64×64像素、透明RGBA、最近邻显示；这是教学参数，不声称是商业原值\n4．输出PNG序列而不是先压成有损视频；先渲染一帧检查裁切，再渲染动作区间。不要每帧自动裁边导致角色抖动\n5．导入Godot，纹理过滤设Nearest，在AnimatedSprite2D的SpriteFrames中按序加入；给攻击另设播放速度，动作有效窗口与Hitbox同步\n6．如需法线光照，另烘焙与彩色帧严格对应的法线，保持尺寸/顺序/坐标约定一致，再用CanvasTexture和2D灯光检查朝向\n验收：轻改手臂姿势后重渲染，只替换图片就能更新动画；转身、击中与地面接触无明显跳帧。先保证剪影和动作，再加细节\n常见问题：脚底漂浮→检查基线与根位移；放大模糊→检查过滤与缩放；反光反向→检查法线坐标约定；帧太密→调整关键姿势与帧时长，不盲目追求每秒更多张",
        "links": [
          [
            "Blender 官方输出与动画文档",
            "https://docs.blender.org/manual/en/latest/render/output/index.html"
          ],
          [
            "Godot 2D 精灵动画",
            "https://docs.godotengine.org/en/stable/tutorials/2d/2d_sprite_animation.html"
          ]
        ]
      },
      {
        "q": "《Celeste》：关卡如何教玩家，手感如何验证",
        "a": "开发者Maddy Thorson的GDC演讲公开讨论了关卡设计与教学节奏。本站练习借鉴“逐步组合机制”的思路，不声称复刻其关卡和内部代码\n用同一跳跃机制做五个小房间：安全试跳 → 低风险间隙 → 加一个移动平台 → 两种机制组合 → 短小挑战；每间只引入一个新难点，失败后让玩家很快再试\n记录每次死亡位置和玩家是否理解目标；如果很多人在第一次跳就失败，先调整信息与距离，再决定是否扩大容错\n测试土狼时间、缓冲和镜头时保持同一条路线，盲测两组参数；不要只问“哪组更爽”，还要问误触、可预测性和可恢复性\n与大团队相比，个人开发最值得借鉴的是可测的小目标与快速迭代，而不是一次做出几百个房间",
        "links": [
          [
            "开发者 GDC 演讲",
            "https://www.youtube.com/watch?v=4RlpMhBKNr0"
          ],
          [
            "Celeste 官网",
            "https://www.celestegame.com/"
          ]
        ]
      },
      {
        "q": "Unity 2D 路线：同一个原型怎么搭",
        "a": "1．Hub里安装与项目兼容的编辑器，创建2D项目；按目标选择内置或URP 2D。Scenes、Scripts、Art、Audio、Prefabs分目录\n2．Player建GameObject，挂SpriteRenderer、Rigidbody2D、CapsuleCollider2D，锁定不需要的旋转；做成Prefab，对应Godot的可复用角色场景\n3．地面用Tilemap+TilemapCollider2D，按版本配置CompositeCollider2D；移动平台要有明确运动策略。2D物理与3D物理不能混用\n4．Input System里建Move(Vector2)与Jump(Button)，脚本读取输入并在物理更新中修改Rigidbody2D。所用velocity/linearVelocity等API按编辑器版本核对\n5．GroundCheck使用Overlap/Raycast并限定地面层；土狼/缓冲同样用秒和Time.fixedDeltaTime管理，角色跳起时消费窗口\n6．Cinemachine按已安装主版本创建跟随镜头、死区和边界；先让相机跟随，再加震动。Animator按速度和grounded选动画\n7．Canvas显示种子数，出口触发胜利。Build前运行完整一局，再做干净设备测试\n验收目标与Godot一致：可控移动、明确目标、失败重来；不把写C#脚本等同于安装了所有Unity模块",
        "links": [
          [
            "Unity 零基础官方路线",
            "https://learn.unity.com/pathway/unity-essentials"
          ],
          [
            "Unity 2D 官方手册",
            "https://docs.unity3d.com/Manual/Unity2D.html"
          ]
        ]
      },
      {
        "q": "发布、资源许可与排错清单",
        "a": "先锁定引擎版本并提交源码；Godot导出模板要与编辑器匹配，Unity导出模块按目标平台安装\n网页导出用HTTP/HTTPS测试，检查资源路径、大小写、加载进度与浏览器兼容；不能把能在编辑器运行当成能在所有手机运行\n资源台账记录作者、来源、许可、改动和用途，商业案例的说明文章不是素材授权。美术ZIP只有素材和许可证，不保证单独解压就能运行整款Demo\n排错顺序：报错第一行与场景路径 → 输入动作名 → 节点类型/路径 → 碰撞层 → 状态与计时 → 动画/镜头。复现时移除不相关系统，保留最小场景\n最终验收：从启动到结束至少完整玩三次；测试静音、失焦、窗口缩放、手柄/键盘、重开和存档。上传前删除本机缓存与密钥",
        "links": [
          [
            "Godot 网页导出",
            "https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html"
          ],
          [
            "下载全部教学资源说明",
            "./assets/game-tutorials/README.md"
          ]
        ]
      }
    ]
  },
  {
    "id": "game3d",
    "title": "3D 游戏制作",
    "en": "BUILD A 3D WORLD",
    "intro": "世界树遗迹：角色、镜头、光照与生产流程",
    "parent": "game",
    "items": [
      {
        "q": "3D 引擎选择：Godot、Unity、Unreal",
        "a": "Godot：本路线先用CharacterBody3D和少量几何体做可玩的原型，概念与2D节点系统相通；导出网页时渲染能力与桌面Forward+不同\nUnity：适合C#与组件工作流，先选目标平台和渲染管线。URP更适合通用设备起步；高画质不只是切到HDRP，还依赖光照、美术、后处理和性能预算\nUnreal：适合学习Blueprint、成熟角色模板和大型3D生产流程；对磁盘、显存和编译环境的要求通常更高。先用模板做一关，再研究Lumen/Nanite\n不要把三套引擎混在同一工程。选好版本、平台、操作方式与最低设备；独立开发先用5分钟体验验证，而不是先做开放世界\n验收：能启动空项目、运行默认场景、导出本机测试包；之后沿选定路线继续",
        "links": [
          [
            "Godot 第一个 3D 游戏",
            "https://docs.godotengine.org/en/stable/getting_started/first_3d_game/index.html"
          ],
          [
            "Unity Essentials",
            "https://learn.unity.com/pathway/unity-essentials"
          ],
          [
            "Unreal 官方第一款游戏",
            "https://dev.epicgames.com/documentation/en-us/unreal-engine/your-first-game-in-unreal-engine"
          ]
        ]
      },
      {
        "q": "3D 零基础视频与学习顺序",
        "a": "先学编辑器视角、坐标与变换，再搭地面与角色；随后相机、碰撞、输入、动画、灯光、UI和导出\nBrackeys的Godot视频可作为第一遍跟做，中文版本辅助理解；第二遍自己从空场景重新搭建，避免只会暂停照抄\nUnreal从官方First Game路线开始，Unity先完成Essentials再做角色控制；高级动画讲座留到角色已能走跳之后\n每段学习都保存一个可运行版本，记录“这次增加了什么、怎么验证、哪里不懂”",
        "links": [
          [
            "Brackeys 原作者：Godot 3D",
            "https://www.youtube.com/watch?v=ke5KpqcoiIU"
          ],
          [
            "B站中文：Brackeys 3D",
            "https://www.bilibili.com/video/BV1sjKjeZEfo/"
          ],
          [
            "B站：Godot VFX 制作",
            "https://www.bilibili.com/video/BV1QykYBSETc/"
          ],
          [
            "Epic 原作者：动画深度讲解",
            "https://www.youtube.com/watch?v=u9Z8CK561_Y"
          ],
          [
            "Unreal 官方第一款游戏",
            "https://dev.epicgames.com/documentation/en-us/unreal-engine/your-first-game-in-unreal-engine"
          ],
          [
            "Unity 官方零基础路线",
            "https://learn.unity.com/pathway/unity-essentials"
          ]
        ]
      },
      {
        "q": "世界树遗迹：先灰盒，再做美术",
        "a": "1．新建Node3D为根的WorldTree3D，保存主场景；一个单位先按1米理解，避免角色和环境尺度混乱\n2．用BoxMesh/CSG做树根路径、石台、门和一段坡。能站立的地面需要StaticBody3D+CollisionShape3D，纯MeshInstance3D只负责看见\n3．主角做单独player.tscn：CharacterBody3D根负责运动，VisualRoot放模型，碰撞体保持简单胶囊；镜头枢轴与模型朝向分开\n4．WorldEnvironment定环境，DirectionalLight3D定主光；一开始只用少量灯。目标物用Area3D，HUD用CanvasLayer\n5．先测一条可走通的路线：出生点→平台→种子→出口。通过后再换树干模型、石头和植被\n验收：调低贴图和特效仍能看懂路线；卡住时看碰撞体而不是只看漂亮模型",
        "code": "WorldTree3D (Node3D)\n├─ Ground (StaticBody3D + MeshInstance3D + CollisionShape3D)\n├─ TreeVisuals (Node3D：树干、枝叶、石头)\n├─ DirectionalLight3D\n├─ WorldEnvironment\n├─ Player（player.tscn 实例）\n├─ Goal (Area3D + CollisionShape3D)\n└─ HUD (CanvasLayer)\n\nPlayer (CharacterBody3D)\n├─ CollisionShape3D（CapsuleShape3D）\n├─ VisualRoot (Node3D → 模型、AnimationPlayer/AnimationTree)\n└─ CameraPivot (Node3D)\n   └─ SpringArm3D\n      └─ Camera3D",
        "links": [
          [
            "Godot 3D 场景入门",
            "https://docs.godotengine.org/en/stable/getting_started/first_3d_game/01.game_setup.html"
          ]
        ]
      },
      {
        "q": "Godot 3D 角色：相机方向移动、重力与跳跃",
        "a": "输入映射添加move_left/right/forward/back/jump，W对应forward，S对应back。3D的y向上，跳跃是正y；与2D的负y起跳不同\n把脚本挂到上一节Player根节点，相机路径保持一致。镜头放在角色后上方，看向行走区域；第一次先固定朝向，不同时加复杂鼠标控制\n角色移动在_physics_process中，用move_and_slide处理碰撞。重力由代码计算，不能期待CharacterBody3D自动下落\n本例是独立教学控制器，不是官方Platformer的原代码；它加入0.10秒宽容窗口，用胶囊验证坡与台阶。角色模型旋转应只改VisualRoot，避免顺带旋转相机\n验收：朝屏幕前后左右走、转动镜头后方向一致、离边缘后短时间仍可跳、落地前预按只触发一次。确认相机没有90度俯视导致投影方向几乎为零",
        "code": "extends CharacterBody3D\n\n@export var speed := 5.0\n@export var acceleration := 18.0\n@export var jump_speed := 6.0\n@onready var camera: Camera3D = $CameraPivot/SpringArm3D/Camera3D\nvar grace := 0.0\nvar buffered := 0.0\n\nfunc _physics_process(delta: float) -> void:\n    grace = 0.10 if is_on_floor() else maxf(0.0, grace - delta)\n    buffered = maxf(0.0, buffered - delta)\n    if Input.is_action_just_pressed(\"jump\"):\n        buffered = 0.10\n    if not is_on_floor():\n        velocity += get_gravity() * delta\n    var axis := Input.get_vector(\"move_left\", \"move_right\", \"move_forward\", \"move_back\")\n    var direction := camera.global_basis * Vector3(axis.x, 0.0, axis.y)\n    direction.y = 0.0\n    # 保留手柄小幅输入，限制长度而不把每次输入强制归一化到全速。\n    direction = direction.normalized() * axis.length()\n    velocity.x = move_toward(velocity.x, direction.x * speed, acceleration * delta)\n    velocity.z = move_toward(velocity.z, direction.z * speed, acceleration * delta)\n    if buffered > 0.0 and grace > 0.0:\n        velocity.y = jump_speed\n        grace = 0.0\n        buffered = 0.0\n    move_and_slide()\n",
        "links": [
          [
            "CharacterBody3D 官方属性",
            "https://docs.godotengine.org/en/stable/classes/class_characterbody3d.html"
          ],
          [
            "下载最小 2D/3D 练习工程",
            "./assets/game-tutorials/world-tree-practice.zip"
          ]
        ]
      },
      {
        "q": "第三人称镜头：弹簧臂、防穿墙与轻跟随",
        "a": "CameraPivot放在肩部或胸部高度，SpringArm3D朝角色后方延伸，Camera3D必须是弹簧臂直接子节点。先试长度3—5米和合适的margin\n在弹簧臂排除玩家碰撞体，Mask只检测环境；否则相机可能被自己的胶囊挤到头内。用ShapeCast式体积比单射线更容易照顾镜头近裁面\n鼠标输入只更新yaw和受限pitch，不让pitch绕到角色脚底；相机旋转与模型转向分开。过门、靠墙、窄道都要测试\n平滑用与delta相关的插值，例如权重1-exp(-速度*delta)，不要每帧固定0.1造成不同刷新率手感不同\n提供灵敏度、反转Y和震动强度选项；切换镜头或复活后清除旧平滑状态，避免飞越整张地图",
        "links": [
          [
            "SpringArm3D 官方说明",
            "https://docs.godotengine.org/en/stable/classes/class_springarm3d.html"
          ],
          [
            "官方 Platformer 镜头源码",
            "https://github.com/godotengine/godot-demo-projects/blob/281a99f02178db944bcddef39aa694e3bfbe354a/3d/platformer/player/follow_camera.gd"
          ]
        ]
      },
      {
        "q": "美术流程：建模、UV、材质、骨骼与动画",
        "a": "先做体块和比例，确认从游戏镜头看得清；再拓扑、UV、贴图、骨骼、权重与动画。导出glTF/GLB时保持单位、朝向和材质约定一致\n角色至少做Idle/Walk/Run/Jump/Fall/Land；动画树按水平速度、地面状态和动作状态混合。脚步打滑先核对动画速度与实际移动距离\n环境拆模块：树根、树干段、枝叶簇、石台、栏杆。重复对象尽量实例化，共享材质；远处减少几何和阴影\n碰撞尽量简化，移动角色不要用高面数凹网格碰撞体。透明植被、过多灯和大面积阴影可能比面数更耗时\n先在普通设备上保持清晰与稳定，再增加法线、粗糙度、粒子和后处理。保存资产来源与许可证，素材网站能下载不等于能再分发",
        "links": [
          [
            "Godot 导入 3D 场景",
            "https://docs.godotengine.org/en/stable/tutorials/assets_pipeline/importing_3d_scenes/index.html"
          ],
          [
            "Blender 官方手册",
            "https://docs.blender.org/manual/en/latest/"
          ]
        ]
      },
      {
        "q": "光照与高画质：小场景也能做出层次",
        "a": "先确定主光方向，让角色与背景在明度上分开；用环境光填暗部，再加少量重点灯，不用十几个随机彩灯遮掩结构问题\n世界树例：上方暖色穿叶主光、低饱和冷色环境、近处树根遮挡形成层次；出口提高局部对比引导视线。不是把曝光拉高就叫画质好\n按引擎/平台选择烘焙、实时GI、阴影分辨率、AO和反射；网页与手机不一定支持桌面同一效果。后处理适量，避免过曝和过强动态模糊\n性能顺序：先量CPU/GPU帧时间→定位阴影/透明/后处理/脚本瓶颈→逐项调整；目标144Hz只有约6.94ms总帧预算，60Hz约16.67ms\n验收：在目标分辨率、目标机器导出后测量，关掉任何一个特效都不影响游戏可读性。画质、包体、加载、帧率要分别记录"
      },
      {
        "q": "开源拆解：Godot 官方 3D Platformer",
        "a": "已核对快照281a99f02178：game.tscn装总场景，stage/stage.tscn装地形；player/player.gd包含相机相对移动、加减速、跳跃、转向、射击与动画树逻辑\nplayer/follow_camera.gd用中心与左右射线检查遮挡，并排除角色碰撞；这是官方Demo的具体做法，和本站用SpringArm的练习方案不同\ncoin/coin.gd只在未taken且进入者为Player时加分；enemy/enemy.gd、独立子弹和触屏摇杆各自负责一部分工作\n资源拆解：player.glb与enemy.glb、地形/材质贴图、粒子图。美术ZIP保留MIT与原README，不含音频或可执行文件；GLB可含网格、骨骼和动画\n跟做：运行原工程→替换一个平台材质→调整移动加速度→观察镜头被墙挡时响应→给硬币改外观。不要直接编辑导入缓存",
        "links": [
          [
            "官方 3D Platformer 源码",
            "https://github.com/godotengine/godot-demo-projects/tree/281a99f02178db944bcddef39aa694e3bfbe354a/3d/platformer"
          ],
          [
            "在线 Demo",
            "https://godotengine.github.io/godot-demo-projects/3d/platformer/"
          ],
          [
            "下载官方 3D 美术资源",
            "./assets/game-tutorials/godot-3d-art.zip"
          ],
          [
            "REA 静态分析与源码拆解报告",
            "./assets/game-tutorials/analysis.md"
          ]
        ]
      },
      {
        "q": "Unity 3D：从场景到可玩的关卡",
        "a": "1．通过Hub创建与教程版本匹配的3D/URP项目，检查编辑器与目标平台模块；把光照、材质、脚本与场景分目录\n2．用Plane/Cube搭灰盒并添加Collider；Player建胶囊，选择CharacterController路线或Rigidbody路线，不能同时各写一套移动互相争夺位置\n3．CharacterController路线：读取InputAction，计算相机平面方向，自己维护垂直速度与重力，调用Move；isGrounded用于落地逻辑，跳跃缓冲/土狼时间仍用秒\n4．子对象放人物模型，单独转模型朝向；Cinemachine按当前主版本做跟随、镜头碰撞与边界。相机不能跟在不断摇摆的头骨下面\n5．Animator连接Idle/Run/Air与攻击；触发器拾取后更新Canvas，出口切胜利状态，死亡重载或回检查点\n6．材质、灯光与阴影逐步添加，选择烘焙或实时方案；Build后检查输入、光照、贴图路径、分辨率和性能\n工程规模变大才分系统：角色、战斗、关卡、存档、UI、音频；先交付一条完整玩法链",
        "links": [
          [
            "Unity Essentials 官方路线",
            "https://learn.unity.com/pathway/unity-essentials"
          ],
          [
            "Unity CharacterController 手册",
            "https://docs.unity3d.com/Manual/class-CharacterController.html"
          ]
        ]
      },
      {
        "q": "Unreal 3D：Blueprint、Character 与关卡系统",
        "a": "1．Epic Launcher安装项目要求的引擎版本，先建Third Person Blueprint项目；暂不要求新手先编译整个引擎\n2．理解层级：Actor是场景实体，Pawn可被控制，Character附带适合人形移动的组件；PlayerController处理玩家控制，GameMode决定规则\n3．角色Blueprint中检查Capsule、SkeletalMesh、CharacterMovement、SpringArm和Camera；移动走CharacterMovement，模型与胶囊的偏移分别调整\n4．Enhanced Input建立Input Action与Mapping Context，确认本地玩家激活映射；Move/Look/Jump分别接角色行为。先在PIE运行确认，别把节点连线截图当成完成\n5．蓝图Area/Trigger实现拾取和终点，UMG做HUD；动画Blueprint接速度与落地状态。添加敌人后再学行为树、感知和导航\n6．理解Lumen/Nanite各自解决什么问题后再启用，核对硬件、目标平台和材质限制；不是所有网格和设备都适合相同配置\n7．在打包前清理无用引用，设置默认地图，打包Development测试，再做发布包。C++路线另配官方要求的编译工具链\n验收：空白设备上能打开、键鼠可玩、失败重来、画质设置可降低；商业模板资产遵守Epic许可，不放入本站公共素材ZIP",
        "links": [
          [
            "Epic 官方第一款游戏",
            "https://dev.epicgames.com/documentation/en-us/unreal-engine/your-first-game-in-unreal-engine"
          ],
          [
            "Epic 开发者社区",
            "https://dev.epicgames.com/community/"
          ]
        ]
      },
      {
        "q": "大型游戏案例：《Fortnite》的动画生产",
        "a": "Epic公开讲解了Fortnite中采用Motion Matching的实践。该系统按角色运动查询姿势数据库选取动画，属于动画选择技术，不等于生成模型或自动做完整游戏\n本站学习路线：先让模板角色Idle/Walk/Run/Jump正常工作→统一骨架与动画方向→按官方样例认识Pose Search→用少量可授权动作构建数据库→调试查询通道与权重→检查急转、急停、坡和台阶\n如果素材只有两段动作，先用状态机或Blend Space更容易理解；动作库不足时，切到Motion Matching不会凭空生成缺失动作\n角色移动、动画、相机与网络表现要分别验证。学习大作的生产方法不代表个人项目需要复制全部复杂性\n可做练习：记录十次急转的脚部滑动和响应时间，比较两种动画方案；此练习是本站设计，不是公开项目源码的逆向成果",
        "links": [
          [
            "Epic 原作者动画深度演讲",
            "https://www.youtube.com/watch?v=u9Z8CK561_Y"
          ],
          [
            "Epic 对 Fortnite 实践的说明",
            "https://www.unrealengine.com/blog/unreal-engine-5-4-is-now-available?lang=en"
          ],
          [
            "Motion Matching 官方配置文档",
            "https://dev.epicgames.com/documentation/en-us/unreal-engine/motion-matching-in-unreal-engine"
          ]
        ]
      },
      {
        "q": "Saltine.games：1.4MB 与高画质怎样核实",
        "a": "网址：https://saltine.games/\n截至2026-12-02，本次研究环境无法解析该域名，搜索也未取得可验证的作者技术说明。因此不能确认其实际渲染技术、完整包体或“1.4MB”统计口径；不会把猜测写成开发事实\n你可以先在可访问的浏览器打开开发者工具→Network→禁用缓存→清空记录并重载→走完一段游戏，记录总Transferred、总Resource Size、后续请求、服务Worker缓存和远程素材；初始HTML/脚本大小不等于整款游戏大小\n一般的小体积3D方案可研究：程序化几何、着色器生成材质、复用网格、少量低分辨率纹理、按需加载、压缩传输。它们是通用候选方案，尚未证明该站采用\n要复现相似观感，先用简单几何与光照做一个小场景，分别记录加载与显存，而不是先追求某个未经核实的数字。获得作者原文或可访问构建后再补实测拆解",
        "links": [
          [
            "访问 Saltine.games",
            "https://saltine.games/"
          ],
          [
            "Chrome Network 官方说明",
            "https://developer.chrome.com/docs/devtools/network/"
          ]
        ]
      },
      {
        "q": "3D 发布与性能：把结果测出来",
        "a": "原型验证后再整理项目，明确桌面、网页或移动目标；引擎版本与导出模板要匹配\n同一场景分别量磁盘包体、网络传输、首次可玩时间、内存/显存、CPU与GPU帧时间，不能只看压缩包大小或平均FPS\nGPU慢先看阴影、透明、材质和后处理；CPU慢看脚本、物理、动画、绘制提交。用Profiler找证据后再优化，不盲目合并全部网格\n测试低画质、窄屏、失焦、手柄、重生、掉出地图和资源失败；给玩家提供画质与控制设置\n分享源码保留来源/许可，下载的商业角色不随公共仓库发出；本站资源ZIP附来源快照与散列，方便你对照教程",
        "links": [
          [
            "Godot Profiler",
            "https://docs.godotengine.org/en/stable/tutorials/scripting/debug/the_profiler.html"
          ],
          [
            "2D/3D 美术下载目录",
            "./assets/game-tutorials/README.md"
          ]
        ]
      }
    ]
  }
];
