// Publisher links and explicitly identified third-party downloads.
export const categories = [
  {id:'magic',name:'魔法链接',en:'STAY CONNECTED',color:'#c4badf',mark:'↗',description:'连接世界，也连接下一次灵感'},
  {id:'tutorials',name:'各类教程',en:'STEP BY STEP',color:'#b8c9ed',mark:'▷',description:'账号、网络与钱包、银行卡和水电账单的操作示意'},
  {id:'web',name:'通用网站',en:'OPEN THE WEB',color:'#c1d4c5',mark:'◎',description:'从设计灵感到代码发布的常用入口'},
  {id:'apps',name:'通用软件',en:'YOUR DAILY KIT',color:'#b8d0da',mark:'⌘',description:'把顺手的工具放在一起'},
  {id:'shop',name:'购买渠道',en:'FIND YOUR TOOLS',color:'#e4c7ab',mark:'◇',description:'订阅与工具的购买入口'},
  {id:'mods',name:'游戏 MOD',en:'PLAY IT YOUR WAY',color:'#d3cb9e',mark:'✳',description:'给熟悉的游戏一点新可能'},
  {id:'drafts',name:'我的草稿箱',en:'MY DRAFTBOX',color:'#c4d1ae',mark:'▱',description:'文件、想法与下一次创作，放在同一个地方'}
];
const all=['Windows','macOS','iOS','Android'];
const link=(label,url,platform)=>({label,url,platform});
const uuTestFlight='https://testflight.apple.com/join/tKf1GuGw';
const flClash='https://github.com/concord-net/FlClash/releases/download/v0.9.7/FlClash-0.9.7-';
export const resources = [
  {category:'magic',name:'UU Connect VPN',mark:'UU',description:'原 UCVPN，现已更名为 UU Connect VPN',tag:'最为推荐',platforms:all,
    downloads:[{name:'UU 官方客户端',links:[
      link('Windows EXE','https://getex.uc-client.nmytb05.com/updata/2026/12/02/s6f45c4h.exe','Windows'),
      link('macOS TestFlight',uuTestFlight,'macOS'),
      link('iOS TestFlight',uuTestFlight,'iOS'),
      link('安卓 APK','https://getap.uc-client.nmytb05.com/updata/2026/12/02/d8fgf52t.apk','Android'),
      link('Google Play','https://play.google.com/store/apps/details?id=appjp.ucvpn.com','Android')
    ]}],
    links:[link('打开官网','https://uuvpn.com/'),link('官方下载页','https://uuvpn.com/zh/download.html#get-UC')],
    note:'苹果设备通过 TestFlight 安装，邀请页显示 ucChronoHull，名额以苹果页面为准。'},
  {category:'magic',name:'MESL · 网络服务',mark:'ME',description:'在 MESL 官网完成验证后，选择对应系统的客户端。',tag:'最为推荐',platforms:all,
    links:[link('MESL 官网','https://mesl.cloud/'),link('官方下载页','https://mesl.cloud/download')]},
  {category:'magic',name:'GW 树洞',mark:'GW',description:'登录树洞获取订阅，按账号内的使用说明选择客户端。',tag:'服务入口',platforms:all,
    downloads:[{name:'Streisand · 第三方客户端',links:[
      link('iOS 美区 App Store','https://apps.apple.com/us/app/streisand/id6450534064','iOS')
    ]},{name:'FlClash 0.9.7 · 第三方客户端',links:[
      link('Windows x64 EXE',flClash+'windows-amd64-setup.exe','Windows'),
      link('Windows ARM64 EXE',flClash+'windows-arm64-setup.exe','Windows'),
      link('macOS Apple 芯片 DMG',flClash+'macos-arm64.dmg','macOS'),
      link('macOS Intel DMG',flClash+'macos-amd64.dmg','macOS'),
      link('安卓 ARM64 APK',flClash+'android-arm64.apk','Android'),
      link('安卓 ARMv7 APK',flClash+'android-armv7.apk','Android')
    ]}],
    links:[link('打开 GW 树洞','https://nihao.gwshudong.com/')],
    note:'安装前请在树洞确认订阅格式与客户端兼容。'},
  {category:'magic',name:'iKuuu',mark:'iK',description:'登录 iKuuu 查看客户端和订阅方式。',tag:'服务入口',
    links:[link('登录 iKuuu','https://ikuuu.top/')],note:'量大管饱'},
  {category:'magic',name:'二狗 · 邀请入口',mark:'ER',description:'从二狗导航站进入官网，登录后查看安装说明。',tag:'邀请链接',
    links:[link('打开注册链接','https://www.ergou168.com/#/register?code=BtbFPshb'),link('二狗导航站','https://www.ergou168.com/')],
    note:'邀请码 BtbFPshb · 服务与套餐以对方页面为准。'},
  {category:'magic',name:'AdGuard VPN',mark:'AD',description:'独立的 VPN 应用，提供桌面与移动端版本',platforms:all,tag:'官方渠道',links:[link('Windows 安装包','https://github.com/AdguardTeam/AdGuardVPNForWindows/releases/download/v2.10.3/AdGuardVpn-2.10.3.2326.exe','Windows'),link('macOS 安装包','https://agrd.io/vpn_mac','macOS'),link('iOS','https://agrd.io/ios_vpn','iOS'),link('Android APK','https://agrd.io/android_vpn_apk','Android'),link('官方下载页','https://adguard-vpn.com/en/download.html')]},
  {category:'magic',name:'Steam++ / Watt Toolkit',mark:'W+',description:'Steam 等平台的网络工具，提供 Windows 与 macOS 客户端',platforms:['Windows','macOS','Linux'],tag:'官方开源',links:[link('Windows x64 安装包','https://github.com/BeyondDimension/SteamTools/releases/download/3.3.0/Steam%2B%2B_v3.3.0_win_x64_aot.exe','Windows'),link('Mac Apple 芯片','https://github.com/BeyondDimension/SteamTools/releases/download/3.3.0/Steam%2B%2B_v3.3.0_osx_arm64_aot.dmg','macOS'),link('Mac Intel','https://github.com/BeyondDimension/SteamTools/releases/download/3.3.0/Steam%2B%2B_v3.3.0_osx_x64_aot.dmg','macOS'),link('全部版本','https://github.com/BeyondDimension/SteamTools/releases/latest')],note:'收录版本 3.3.0 · 功能范围见项目说明'},
  {category:'magic',name:'Proton VPN',mark:'PR',description:'提供免费与付费方案，支持四个常用系统',platforms:all,tag:'官方渠道',links:[link('Windows x64 安装包','https://github.com/ProtonVPN/win-app/releases/download/v5.1.10/ProtonVPN_v5.1.10_x64.exe','Windows'),link('macOS 下载','https://protonvpn.com/download-macos','macOS'),link('iOS','https://protonvpn.com/download-ios','iOS'),link('Android','https://protonvpn.com/download-android','Android')],source:'https://protonvpn.com/support/download-protonvpn'},
  {category:'magic',name:'Mullvad VPN',mark:'MV',description:'提供桌面和移动端客户端，官网可查看签名与安装指南',platforms:all,tag:'官方渠道',links:[link('Windows 安装包','https://mullvad.net/en/download/installer/exe/latest','Windows'),link('macOS 下载','https://mullvad.net/en/download/vpn/macos','macOS'),link('iOS','https://mullvad.net/en/download/vpn/ios','iOS'),link('Android','https://mullvad.net/en/download/vpn/android','Android')],source:'https://mullvad.net/en/download/vpn/windows'},
  {category:'web',name:'MotionSites',mark:'MS',description:'寻找建站提示词、页面布局与动效灵感',tag:'设计灵感',links:[link('打开中文站','https://motionsites.org/zh')]},
  {category:'web',name:'React Bits',mark:'RB',description:'浏览文字、背景和交互组件，按项目选择安装方式',tag:'动效组件',links:[link('组件与安装指引','https://www.reactbits.dev/get-started/index'),link('站内相关技能','library.html?q=react-bits')]},
  {category:'web',name:'Cloudflare Dashboard',mark:'CF',description:'管理域名、DNS、Workers 与站点配置',tag:'网站部署',links:[link('打开控制台','https://dash.cloudflare.com/')]},
  {category:'web',name:'GitHub',mark:'GH',description:'存放代码、协作开发、发布项目和查找技能',tag:'代码协作',links:[link('打开 GitHub','https://github.com/'),link('本站源码','https://github.com/suifeng1190/amost')]},
  {category:'apps',name:'Pinterest',mark:'P',description:'收集视觉灵感，创建自己的参考画板',tag:'灵感画板',platforms:['Web'],links:[link('打开 Pinterest','https://www.pinterest.com/')],note:'Windows 可使用网页版 · 移动端在官方应用商店搜索 Pinterest'},
  {category:'apps',name:'Discord',mark:'DS',description:'社区交流、语音聊天与项目协作',tag:'交流协作',platforms:all,links:[link('Windows 安装包','https://discord.com/api/download?platform=win','Windows'),link('macOS 安装包','https://discord.com/api/download?platform=osx','macOS'),link('全平台下载','https://discord.com/download')]},
  {category:'apps',name:'Instagram',mark:'IG',description:'浏览视觉作品、记录和分享创作',tag:'视觉社交',platforms:['Web'],links:[link('打开 Instagram','https://www.instagram.com/')],note:'Windows 可使用网页版 · 移动端在官方应用商店下载'},
  {category:'apps',name:'Google / Chrome',mark:'G',description:'搜索资料与浏览网页的日常入口',tag:'搜索浏览',platforms:all,links:[link('Google 搜索','https://www.google.com/'),link('Chrome 官方下载','https://www.google.com/chrome/')]},
  {category:'apps',name:'Facebook',mark:'F',description:'关注社区、创作者与活动',tag:'社区社交',platforms:['Web'],links:[link('打开 Facebook','https://www.facebook.com/')],note:'Windows 可使用网页版 · 移动端在官方应用商店下载'},
  {category:'apps',name:'GitHub Desktop',mark:'GH',description:'通过桌面界面管理 Git 提交、分支与同步',tag:'开发工具',platforms:['Windows','macOS'],links:[link('官方客户端下载','https://desktop.github.com/download/'),link('GitHub 网页','https://github.com/')]},
  {category:'apps',name:'Cloudflare · 1.1.1.1 / WARP',mark:'1¹',description:'Cloudflare 的网络连接客户端，移动端与桌面均可下载',tag:'网络工具',platforms:all,links:[link('全平台官方下载','https://one.one.one.one/'),link('Cloudflare 控制台','https://dash.cloudflare.com/')],note:'管理域名用控制台 · WARP 用于网络连接'},
  {category:'shop',name:'电脑推荐',mark:'PC',description:'查看装机配件型号与报价，调整选择和数量，实时计算整机预算',tag:'装机配置',links:[link('打开装机配置表','./computer-recommendation.html')]},
  {category:'shop',name:'GPT、Gemini 订阅 · AIIA',mark:'AI',description:'GPT / Gemini 的订阅购买入口',tag:'第三方渠道',links:[link('查看购买渠道','https://aiia.vip')],note:'商品、交付方式与售后条款以商家页面为准'},
  {category:'shop',name:'国外手机号购买 · KiteSIM',mark:'SIM',description:'查看海外号码与相关通信产品',tag:'第三方渠道',links:[link('打开 KiteSIM','https://h5.kitesim.co')],note:'国家地区、号码能力、有效期与资费以商家说明为准'},
  {category:'shop',name:'Claude / Claude Code 订阅协助 · 时差商店',mark:'CL',description:'该商家自述提供 Claude 订阅协助，包含用于 Claude Code 的相关方案',tag:'第三方渠道',links:[link('查看订阅协助','https://www.shichangstore.com/claude-daichong/'),link('Claude 官方方案','https://claude.com/pricing')],note:'本站未验证商家授权、履约或售后；套餐权益以 Claude 官方规则为准'},
  {category:'apps',name:'YouTube · 视频与创作',mark:'YT',description:'观看教程、发布视频和关注创作者',tag:'视频平台',platforms:['Web','iOS','Android'],links:[link('打开 YouTube','https://www.youtube.com/'),link('官方移动端说明','https://www.youtube.com/yt/about/')],note:'Windows 与 macOS 使用网页版，也可通过支持的浏览器安装为网页应用'},
  {category:'apps',name:'Unity · 游戏引擎',mark:'U',description:'制作二维、三维游戏与交互项目，通过 Hub 管理编辑器',tag:'游戏开发',platforms:['Windows','macOS','Linux'],links:[link('Unity 编辑器下载与版本','https://unity.com/releases/editor/archive'),link('Unity 官方下载入口','https://unity.com/download')],note:'根据项目选择编辑器版本，许可与使用条件见官方说明'},
  {category:'apps',name:'Unity Hub · 项目与版本管理',mark:'UH',description:'安装 Unity 编辑器、管理项目、模块和许可证',tag:'开发工具',platforms:['Windows','macOS','Linux'],links:[link('Hub 官方下载','https://unity.com/download'),link('官方安装指南','https://docs.unity.com/en-us/hub/install-hub-win-mac')],note:'下载可能需要登录 Unity 账号，按系统与架构选择安装包'},
  {category:'apps',name:'3ds Max · 三维建模与动画',mark:'3D',description:'Autodesk 的三维建模、动画、渲染与游戏资产工具',tag:'三维创作',platforms:['Windows'],links:[link('官方下载与试用','https://www.autodesk.com/products/3ds-max/free-trial')],note:'商业软件，试用、订阅及教育资格以 Autodesk 页面为准'},
  {category:'apps',name:'DesignDoll · 人体姿势参考',mark:'DD',description:'调整三维人体比例与姿势，为绘画和构图制作参考',tag:'绘画辅助',platforms:['Windows'],links:[link('官方下载','https://terawell.net/en/page-download.php'),link('官方功能介绍','https://terawell.net/en/')],note:'下载前需接受官方许可；免费版与 Pro 版功能有所不同'},
  {category:'apps',name:'Blender · 开源三维创作',mark:'BL',description:'三维建模、雕刻、动画、渲染与视频创作',tag:'官方开源',platforms:['Windows','macOS','Linux'],links:[link('全平台官方下载','https://www.blender.org/download/')],note:'按系统、芯片与项目兼容性选择版本'},
  {category:'apps',name:'Godot · 开源游戏引擎',mark:'GD',description:'制作二维和三维游戏，支持 GDScript 与 .NET 版本',tag:'游戏开发',platforms:['Windows','macOS','Linux','Android'],links:[link('Windows 官方下载','https://godotengine.org/download/windows/','Windows'),link('macOS 官方下载','https://godotengine.org/download/macos/','macOS'),link('其他平台与版本','https://godotengine.org/download/')]},
  {category:'apps',name:'LocalSend · 局域网传文件',mark:'LS',description:'同一网络中的设备互传文件，支持多种桌面与移动系统',tag:'官方开源',platforms:[...all,'Linux'],links:[link('全平台官方下载','https://localsend.org/download'),link('官方发布页','https://github.com/localsend/localsend/releases/latest')]},
  {category:'apps',name:'WorkBuddy · AI 工作助手',mark:'WB',description:'腾讯的 AI 工作台，用于处理文件、代码与日常任务',tag:'AI 工具',platforms:['Windows','macOS'],links:[link('WorkBuddy 官方下载','https://www.workbuddy.cn/')],note:'下载时按 Windows、Mac Intel 或 Apple 芯片选择版本'},
  {category:'apps',name:'UU 远程 · 远程控制',mark:'UU',description:'网易的远程桌面工具，连接并操作已授权的设备',tag:'远程工具',platforms:all,links:[link('官方客户端下载','https://uuyc.163.com/download/'),link('UU 远程官网','https://uuyc.163.com/')],note:'系统要求、主控与被控端支持范围以官方页面为准'},
  {category:'apps',name:'Overstrike · 游戏模组管理器',mark:'OS',description:'管理受支持的 Insomniac 游戏 PC 版模组，兼容搜索名 overstike',tag:'模组工具',platforms:['Windows'],links:[link('作者发布页下载','https://github.com/Tkachov/Overstrike/releases/latest'),link('作者说明与支持游戏','https://github.com/Tkachov/Overstrike')],note:'安装模组前核对游戏、工具和模组的版本'},
  {category:'apps',name:'Photoshop / PS 2019',mark:'PS',description:'用于照片修饰、图像合成、绘画与平面设计。',tag:'图像设计',platforms:['Windows'],
    packageInfo:'Windows 64 位 · RAR · 1.65 GiB',icon:'./assets/software/photoshop.ico',
    links:[link('下载 PS 2019 · 64 位','https://github.com/suifeng1190/amost/releases/download/resources-ps2019-win64/PS2019-Win64.rar'),link('Adobe 官网','https://www.adobe.com/products/photoshop.html')],
    note:'第三方安装包 · macOS 及其他版本请前往 Adobe 官网'},
  {category:'apps',name:'Adobe Illustrator / AI · 矢量设计',mark:'Ai',description:'制作标志、插画、字体排版与可缩放矢量图形',tag:'矢量设计',platforms:['Windows','macOS'],links:[link('Adobe 官方下载与试用','https://www.adobe.com/products/illustrator.html'),link('Creative Cloud 安装器','https://www.adobe.com/creativecloud/desktop-app.html')]},
  {category:'apps',name:'CC Switch · AI 编程配置管理',mark:'CC',description:'统一管理 Claude Code、Codex、Gemini CLI 等工具的连接配置',tag:'官方开源',platforms:['Windows','macOS','Linux'],links:[link('官方客户端下载','https://github.com/farion1231/cc-switch/releases/latest'),link('官方项目网站','https://ccswitch.io/zh/')],note:'配置管理工具本身不包含模型订阅或 API 额度'},
  {category:'mods',name:'Steam 创意工坊',mark:'ST',description:'浏览支持工坊的游戏内容，通过 Steam 订阅模组',tag:'游戏模组',links:[link('探索创意工坊','https://steamcommunity.com/workshop/')]},
  {category:'mods',name:'Nexus Mods',mark:'NX',description:'按游戏查找社区模组与配套管理工具',tag:'模组社区',links:[link('打开 Nexus Mods','https://www.nexusmods.com/')]},
  {category:'mods',name:'Modrinth',mark:'MD',description:'查找 Minecraft 模组、整合包、材质与光影',tag:'Minecraft',links:[link('探索 Modrinth','https://modrinth.com/')],note:'安装前核对游戏版本与模组加载器'}
];
