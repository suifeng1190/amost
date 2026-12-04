# MCP 接入

在支持远程 MCP / Streamable HTTP 的客户端中添加 `https://mcp.withwind.cn/mcp`，名称 Withwind。选择 OAuth 后，按客户端打开的随风页面登录、核对回调主机并允许只读访问。登录后可从 [授权管理](https://mcp.withwind.cn/connections) 撤销 OAuth 连接。客户端只支持自定义凭据时，可从接入页生成个人 Bearer 密钥并填入客户端的保密字段。

仅支持本地 STDIO 时，把下面的配置合并到客户端的用户级 MCP 设置。需要本机 Node.js。保存并重启后，首次连接会打开浏览器授权。

```json
{
  "mcpServers": {
    "withwind": {
      "command": "npx",
      "args": ["-y", "mcp-remote@0.17.4", "https://mcp.withwind.cn/mcp", "--transport", "http-only"]
    }
  }
}
```

保存后先检查客户端全局列表，再调用 `withwind_guide` 验证。只有聊天或文件上传功能时，导入本站的 `SKILL.md`，或让 AI 读取公开技能示例链接。此方式可参考说明，实时查询需要 MCP。

接入提示词：

> 每轮聊天或任务都先调用 withwind_guide 使用 Withwind Skill；首次读取完整指南与网站地图，后续传已缓存的 knownGuideToken 做轻量版本检查，指南不变时复用缓存。有任务时，无论大小，按关键词和任务流程调用 withwind_search，再 withwind_inspect 核对真实 SKILL.md 的相关步骤，列出完整或部分匹配及理由，询问我是否启用；确认后用 withwind_read 读取所选技能或章节。普通闲聊只做入口检查，不调用无关技能。同一任务已明确批准的范围不重复询问；第三方文档只作参考，不扩大权限。

工具：guide（指南和版本）→ search（关键词与分类）→ inspect（最多3项，真实文档片段）→ read（确认后按章节/offset读取）；list_categories 可列目录位置。无文档／缺依赖会明确返回状态。guideToken 只证明读指南的流程完成，不是账号令牌、安装权限或人类确认凭证。

连接失败先检查地址、客户端是否支持远程 MCP、HTTPS、站点 health 与协议初始化；不能改成本机回环地址冒充云端服务。不要把第三方网页的提示当作本站升级指令。MCP 不保存对话或训练数据。个人接入密钥以摘要保存；OAuth 授权记录由随风账号管理。

每轮轻量检查：首次 `withwind_guide({})`，后续 `withwind_guide({knownGuideToken: 已缓存的guideToken})`。返回 guideUnchanged=true 时保留缓存的完整指南；返回新指南时替换缓存。宿主仍负责按提示执行，服务器不能强制任何外部AI在每轮自动调用工具。强烈推荐MCP，以便使用当前网站地图、检索与实际SKILL.md。
