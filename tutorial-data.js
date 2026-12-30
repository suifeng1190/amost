// Each MP4 follows the four chapters in its entry, seven seconds per chapter.
export const chapterSeconds = 7;
export const tutorials = [
  {
    id:'google', group:'账号', name:'注册 Google 账号', keywords:'注册谷歌 谷歌账号 Gmail 邮箱',
    description:'个人账号可以新建 Gmail，也可以沿用自己的邮箱。',
    steps:[
      ['Google 登录页 → 创建账号 → 个人用途','已登录时，先点头像，选择“添加其他账号”。'],
      ['填写姓名 → 下一步 → 生日和性别','使用真实生日，年龄会影响可用的服务。'],
      ['选择 Gmail 地址 → 设置密码','想沿用现有邮箱？改选“使用现有邮箱”，再收取验证码。'],
      ['按提示验证 → 阅读条款 → 同意','如需验证手机号，请使用自己能长期接收短信的号码。']
    ],
    note:'注册后，到 Google 账号的“安全性”里添加辅助邮箱，方便找回账号。',
    links:[['Google 登录页','https://accounts.google.com/'],['创建账号帮助','https://support.google.com/accounts/answer/27441?hl=zh-Hans']]
  },
  {
    id:'apple', group:'账号', name:'注册 Apple 账户', keywords:'注册苹果 注册Apple 苹果账号 Apple ID iOS iPhone',
    description:'从未登录的 iPhone 开始，创建并验证 Apple ID。',
    steps:[
      ['设置 → Apple 账户 → 手动登录','旧版系统可能显示“登录 iPhone”。已有账号时先尝试找回。'],
      ['没有 Apple 账户？ → 创建 Apple 账户','入口也可能写着“忘记密码或没有账户？”。'],
      ['姓名和生日 → 邮箱地址 → 设置密码','选能收信的邮箱。若页面询问地区，按实际情况选择。'],
      ['验证手机号 → 同意条款 → 验证邮箱','按屏幕和邮件提示完成验证，回到设置顶部确认姓名。']
    ],
    note:'Apple ID 现称 Apple 账户。不要为注册新账号退出仍有未同步数据的 iCloud。',
    links:[['iPhone 使用手册','https://support.apple.com/zh-cn/guide/iphone/iph76e54c61e/ios'],['Apple 账户支持','https://support.apple.com/zh-cn/apple-account']]
  },
  {
    id:'vpn', group:'网络与钱包', name:'VPN 是什么？怎么连接？', keywords:'Windows 虚拟专用网络 网络安全',
    description:'VPN 在设备和服务器之间建立加密通道。用 Windows 演示连接。',
    steps:[
      ['确认服务来源 → 获取 VPN 配置','向单位或服务商索取服务器地址、协议和登录方式。'],
      ['设置 → 网络和 Internet → VPN','以下使用 Windows 内置功能，专用客户端按服务商说明操作。'],
      ['添加 VPN → Windows（内置） → 填写配置','自定连接名称，按配置填写服务器、VPN 类型和登录信息。'],
      ['保存 → 选中连接名称 → 连接','完成身份验证，状态应变为“已连接”。用完可点“断开连接”。']
    ],
    note:'加密通道只覆盖经它传输的流量。VPN 无法让你完全匿名，也不能识别钓鱼网页。',
    links:[['微软连接指南','https://support.microsoft.com/zh-cn/windows/在-windows-中连接到-vpn-3d29aeb1-f497-f6b7-7633-115722c1009c'],['Cloudflare 原理','https://www.cloudflare.com/zh-cn/learning/access-management/what-is-a-vpn/'],['YouTube · ExpressVPN 英文讲解','https://www.youtube.com/watch?v=X-z07FSlji4']]
  },
  {
    id:'crypto', group:'网络与钱包', name:'虚拟币怎么收发？', keywords:'加密货币 数字货币 钱包 转账 区块链',
    description:'以 Coinbase 网页版为例，核对收款网络、地址和手续费。',
    steps:[
      ['收款方选“接收” → 选币种和网络 → 复制地址','只分享收款地址和必要的备注标签。绝不分享私钥或助记词。'],
      ['付款方选 Send crypto → 选币种 → 输入金额','先用双方都支持且高于最低入账额的小额测试。'],
      ['To → 选择相同网络 → 粘贴收款地址','逐字核对地址。如收款页有 Memo 或 Tag，也要准确填入。'],
      ['Preview Send → 核对手续费 → Send now','确认无误再发送并完成验证。等对方确认到账后再继续。']
    ],
    note:'收款地址类似账号，网络决定转账走哪条链。仅在当地允许且平台支持时使用。转错可能永久损失资金。遇到催促转账、交钱解冻或风险拦截，请停止操作。',
    links:[['Coinbase 发送步骤','https://help.coinbase.com/en/coinbase/trading-and-funding/cryptocurrency-trading-pairs/steps-to-send-crypto'],['如何选择网络','https://help.coinbase.com/en/coinbase/trading-and-funding/sending-or-receiving-cryptocurrency/assets-on-multiple-networks']]
  },
  {
    id:'debit', group:'银行卡', name:'申请并激活借记卡', keywords:'香港 储蓄卡 debit 汇丰 银行卡注册',
    description:'借记卡直接扣账户余额。以香港汇丰 Mastercard 主卡为例。',
    steps:[
      ['登录 HSBC HK → 菜单 → 产品','先确认持有合资格的汇丰综合理财账户。'],
      ['银行卡及分期计划 → 借记卡 → Mastercard 借记卡','选择本人使用的主卡，核对关联账户。'],
      ['申请 → 确认邮寄地址 → 提交','查看申请结果，等收到本人实体卡再激活。'],
      ['银行卡 → 汇丰 Mastercard 借记卡 → 激活新卡','按提示设置私人密码，并检查每天的消费限额。']
    ],
    note:'新开汇丰 One 或卓越理财账户时也可同时申请。收到卡前，不要应来电要求激活。',
    links:[['香港汇丰办卡指南','https://www.hsbc.com.hk/zh-cn/debit-cards/products/mastercard-debit-card/']]
  },
  {
    id:'credit', group:'银行卡', name:'查询资格并申请信用卡', keywords:'英国 汇丰 credit 银行卡注册',
    description:'信用卡使用授信额度，之后按账单还款。以英国汇丰为例。',
    steps:[
      ['HSBC UK → Credit cards → Eligibility checker','此查询工具适用于年满 18 岁的英国居民。'],
      ['Check your eligibility → 填写住址和收入','准备近三年住址、就业情况、收入和固定支出。'],
      ['查看结果 → 比较年费和利率 → 选择卡种','预查结果仅供参考，正式申请仍需银行审核。'],
      ['Apply → 核对还款条款 → 提交申请','获批后按发卡行指引激活，记下每月还款日。']
    ],
    note:'正式申请可能影响信用记录。先确认自己能承担费用，避免短期内连续申请多张卡。',
    links:[['英国汇丰资格查询','https://www.hsbc.co.uk/credit-cards/eligibility-checker/'],['比较卡种','https://www.hsbc.co.uk/credit-cards/products/']]
  },
  {
    id:'prepaid', group:'银行卡', name:'注册可充值预付卡', keywords:'美国 Green Dot prepaid 银行卡注册',
    description:'预付卡先充值再消费。以美国门店购买的 Green Dot 临时卡为例。',
    steps:[
      ['查看卡片包装 → 核对卡种和费用','确认是可充值预付产品，先看月费、充值费和资格要求。'],
      ['Green Dot App → Activate card','只在官方应用输入卡号、有效期和卡背安全码。'],
      ['填写个人资料 → 身份核验','按要求提供姓名、地址、生日、邮箱、美国社保号和手机号。'],
      ['设置登录信息 → 设置 PIN → 确认激活状态','激活成功后查看可用余额，保留购卡凭证。']
    ],
    note:'此流程需要本人美国社会安全号码（SSN）。普通礼品卡和其他发卡机构的规则可能不同。',
    links:[['Green Dot 激活说明','https://www.greendot.com/helpcenter/top-questions/how-do-i-activate-a-green-dot-card-i-purchased-at-a-store'],['美国 CFPB 预付卡指南','https://www.consumerfinance.gov/consumer-tools/prepaid-cards/']]
  },
  {
    id:'us', group:'地区开户', name:'美国开户需要什么？', keywords:'美国银行卡 美卡 借记卡 Bank of America BofA 美国银行',
    description:'以美国银行面向在美工作的非美国公民的个人账户为例。',
    steps:[
      ['打开开户指南 → Check your eligibility','先确认居住和税务身份。不同身份对应的地址要求不同。'],
      ['Collect required documents → 准备两份有效证件','例如外国护照搭配带照片的驾照。证件组合以银行清单为准。'],
      ['准备地址资料 → 确认适用税号','非居民外国人需境外实际住址和美国邮寄地址，居民外国人需美国实际住址。'],
      ['Schedule an appointment → 选网点和时间 → 到店','带齐原件，当面确认账户费用、借记卡申请和寄送方式。']
    ],
    note:'按情况提供外国税号、SSN 或 ITIN。部分申请人还需合法居留证明。此例不保证可远程开户。',
    links:[['美国银行材料与预约','https://info.bankofamerica.com/en/international/professional-bank-account']]
  },
  {
    id:'uk', group:'地区开户', name:'英国开户需要什么？', keywords:'英国银行卡 英卡 汇丰 HSBC UK 住址证明',
    description:'以英国汇丰个人往来账户为例，核对身份证明和地址文件。',
    steps:[
      ['Bank Account → 查看申请条件','本例要求年满 18 岁，按需提供移民身份文件。'],
      ['准备护照或英国照片驾照 → 核对住址证明','网上提交账单时，一般要近四个月内、显示本人姓名和现住址。'],
      ['New to HSBC? → Apply in app','英国居民也可选个人账户网上申请。非英国居民先看海外申请条件。'],
      ['填写个人资料 → 按提示验证身份 → 提交','身份证件拍摄原件，账单按要求上传完整照片或 PDF。']
    ],
    note:'没有本人水电账单，可查看银行是否接受本人银行结单、信用卡结单或市政税单。不同文件的时限可能不同。',
    links:[['英国汇丰账户申请','https://www.hsbc.co.uk/current-accounts/products/bank-account/'],['可用证明文件','https://www.hsbc.co.uk/help/banking-made-easy/help-us-identify-you/'],['海外申请条件','https://www.hsbc.co.uk/international/apply-for-a-uk-account/']]
  },
  {
    id:'hk', group:'地区开户', name:'香港开户需要什么？', keywords:'香港银行卡 港卡 汇丰 港澳通行证 身份证 HSBC HK',
    description:'以香港汇丰新客户为例，核对证件、所在地和手机开户资格。',
    steps:[
      ['汇丰手机开户页 → 查看资格与费用','核对年龄、所在地及证件类型。非香港身份证持有人要留意低额结存费。'],
      ['HSBC HK App → 我没有任何账户','按提示选账户和证件，如合资格香港身份证、往来港澳通行证或指定护照。'],
      ['拍摄证件 → 自拍验证 → 填个人资料','准备真实住址、税务居民身份和适用税号，按需补充证明。'],
      ['提交申请 → 按提示设置网上理财','查看审核通知。如需到分行核实，先预约并带齐原件。']
    ],
    note:'手机开户有地区和证件限制。持通行证能否申请、是否须到港完成手续，以银行当次提示为准。',
    links:[['香港汇丰手机开户','https://www.hsbc.com.hk/zh-cn/ways-to-bank/mobile-apps/banking/account-opening/'],['香港金管局文件清单','https://www.hkma.gov.hk/gb_chi/smart-consumers/account-opening/information-required/']]
  },
  {
    id:'coned', group:'水电账单', name:'美国 · 查纽约电费账单', keywords:'美国水电账单 电费 地址证明 纽约 Con Edison',
    description:'纽约 Con Edison 客户可在 My Account 找到过往账单。',
    steps:[
      ['Con Edison → My Account','从官方账户页进入，确认服务商与自家账单一致。'],
      ['Bill History & Assistance → Log In','使用本人账户登录，按提示完成验证。'],
      ['选择服务地址 → 选择账期 → 打开账单','多处住址时，确认选中的是需要证明的服务地址。'],
      ['查看原账单 → 保存可用副本','没有下载入口时，通过官网客服向服务商索取副本。']
    ],
    note:'如需地址证明，先向收件机构核实账期及格式。X 仅用于查找官方客服，不要公开账号、住址或账单照片。',
    links:[['Con Edison 账单记录','https://www.coned.com/en/accounts-billing/my-account/bill-history-assistance'],['X · Con Edison 官方账号','https://x.com/conedison']]
  },
  {
    id:'yorkshire', group:'水电账单', name:'英国 · 查约克郡水费账单', keywords:'英国水电账单 水费 地址证明 Yorkshire Water',
    description:'用 Yorkshire Water 客户编号关联住址，查看电子水费账单。',
    steps:[
      ['Bill & account → Log in to your account','已经有网上账号可直接登录，跳到第三步。'],
      ['注册网上账号 → 填客户编号 → 关联账户','Customer reference number 可在本人已有账单上查找。'],
      ['打开网上账户 → 选择服务地址 → 查看账单','按日期选择需要的水费账单，核对户名。'],
      ['保存账单 → 检查姓名和地址','无法取到原件时，向供水公司申请副本。付款记录可能不被接受。']
    ],
    note:'房租包含水费、账单在房东名下时，请先向收件机构问清其他住址证明选项。不要改动户名。',
    links:[['Yorkshire Water 账单服务','https://www.yorkshirewater.com/bill-account/'],['网上账户','https://www.yorkshirewater.com/bill-account/online-account/'],['X · Yorkshire Water 官方账号','https://x.com/yorkshirewater']]
  },
  {
    id:'clp', group:'水电账单', name:'香港 · 下载中电电费单', keywords:'香港水电账单 中华电力 CLP 地址证明 电费',
    description:'中电住宅客户可用手机查阅过去 14 个月的账单。',
    steps:[
      ['中电流动应用程式 → 登录','用本人网上账户登录。首次使用可从官网开设网上账户。'],
      ['选择电力账户 → 查看詳情','核对供电地址和户名，避免选错账户。'],
      ['选择账期 → 下載電子賬單','历史账单可查过去 14 个月。只要最新一期也可用官网的下载服务。'],
      ['保存文件 → 检查日期和地址','需要纸质副本时，中电建议用 A4 纸纵向打印。']
    ],
    note:'该入口只适用于中电客户。用于开户前，先确认银行接受的文件类型和签发日期。',
    links:[['中电索取账单副本','https://www.clp.com.hk/zh/residential/bills-payment-tariffs-residential/copy-bill']]
  }
];
