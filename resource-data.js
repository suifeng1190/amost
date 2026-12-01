// Resource destinations checked against publisher pages on 2026-12-01
export const categories = [
  {id:'magic',name:'魔法链接',en:'STAY CONNECTED',color:'#c4badf',mark:'↗',description:'连接世界，也连接下一次灵感'},
  {id:'web',name:'通用网站',en:'OPEN THE WEB',color:'#c1d4c5',mark:'◎',description:'从设计灵感到代码发布的常用入口'},
  {id:'apps',name:'通用软件',en:'YOUR DAILY KIT',color:'#b8d0da',mark:'⌘',description:'把顺手的工具放在一起'},
  {id:'shop',name:'购买渠道',en:'FIND YOUR TOOLS',color:'#e4c7ab',mark:'◇',description:'订阅与工具的购买入口'},
  {id:'mods',name:'游戏 MOD',en:'PLAY IT YOUR WAY',color:'#d3cb9e',mark:'✳',description:'给熟悉的游戏一点新可能'},
  {id:'drafts',name:'我的草稿箱',en:'MY DRAFTBOX',color:'#c4d1ae',mark:'▱',description:'文件、想法与下一次创作，放在同一个地方'}
];
const all=['Windows','macOS','iOS','Android'];
const link=(label,url,platform)=>({label,url,platform});
export const resources = [
  {category:'magic',name:'二狗 · 邀请入口',mark:'ER',description:'保留你提供的注册链接与邀请码 BtbFPshb',tag:'邀请链接',links:[link('打开注册链接','https://www.ergou168.com/#/register?code=BtbFPshb')],note:'第三方入口 · 服务与套餐以对方页面为准'},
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
  {category:'shop',name:'AIIA · AI 订阅站',mark:'AI',description:'你提供的 AI 订阅购买渠道',tag:'第三方渠道',links:[link('查看购买渠道','https://aiia.vip')],note:'下单前在商家页面核对商品、交付方式与售后条款'},
  {category:'mods',name:'Steam 创意工坊',mark:'ST',description:'浏览支持工坊的游戏内容，通过 Steam 订阅模组',tag:'游戏模组',links:[link('探索创意工坊','https://steamcommunity.com/workshop/')]},
  {category:'mods',name:'Nexus Mods',mark:'NX',description:'按游戏查找社区模组与配套管理工具',tag:'模组社区',links:[link('打开 Nexus Mods','https://www.nexusmods.com/')]},
  {category:'mods',name:'Modrinth',mark:'MD',description:'查找 Minecraft 模组、整合包、材质与光影',tag:'Minecraft',links:[link('探索 Modrinth','https://modrinth.com/')],note:'安装前核对游戏版本与模组加载器'}
];
