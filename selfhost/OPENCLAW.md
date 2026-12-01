# 隨風 Agent · OpenClaw 运行框架

网页的聊天和创建通过账号服务访问 `/api/agent/chat`，业务网关校验账号后调用该账号专属的 OpenClaw Gateway，最后由自己的开源模型推理服务回答。OpenClaw 版本固定为 `2026.11.13`；已使用这个版本的真实配置校验器和真实 Gateway 测试聊天／工作协议。连通测试的模型是受控夹具，不能视为 GPU 模型效果或训练成功。

```text
网页 → Cloudflare 账号校验 → 隨風业务网关
                              ├─ 账号经验与训练样本
                              ├─ 技能目录检索与有界参考资料
                              └─ 本账号 OpenClaw（chat / work）→ 自托管开源模型
```

## 安装与运行

运行 OpenClaw 需要满足上游版本要求的 Node.js。本工程验证使用 Node.js 26.13.1。安装固定版本到源码以外的私人运行目录，不执行第三方技能安装脚本：

```powershell
npm install --prefix "$env:LOCALAPPDATA/Withwind/OpenClawRuntime" --ignore-scripts --save-exact openclaw@2026.11.13
```

Python 业务网关使用 `requirements.txt`。下面命令在 `selfhost` 目录执行。先在自己的模型服务器启动 OpenAI 兼容的推理服务，再生成本账号实例；推理令牌通过本机环境变量设置，不能写进公开工程。`--root` 应放在源码之外：

```powershell
python prepare_openclaw.py --account "你的登录邮箱" --root "D:/suifeng-private/openclaw" --port 19001 --inference-url "http://127.0.0.1:8000/v1" --model suifeng
```

命令只打印私人实例路径，不打印令牌；重复创建同一账号或占用已分配端口会被拒绝。保存返回的目录，然后启动：

```powershell
python prepare_openclaw.py --start "返回的私人实例目录" --entry "$env:LOCALAPPDATA/Withwind/OpenClawRuntime/node_modules/openclaw/openclaw.mjs"
```

另一个进程运行业务网关：

```powershell
$env:SUIFENG_OPENCLAW_ROOT='D:/suifeng-private/openclaw'
$env:SUIFENG_DATA_DIR='D:/suifeng-private/experience'
$env:SUIFENG_SKILL_INDEX='D:/suifeng-private/skill-catalog.json'
$env:SUIFENG_SKILL_DOCUMENTS_ROOT='D:/suifeng-private/skill-data'
python -m uvicorn gateway:app --host 127.0.0.1 --port 8080 --no-access-log
```

还需按 `.env.example` 设置独立业务网关令牌和推理令牌。`GET /health` 需要业务网关凭据及经过验证的账号摘要，只在 OpenClaw 和模型均可用时返回 `ready: true`。浏览器看不到 OpenClaw 令牌、私人地址或模型令牌。

## 公网部署

现有静态站与普通 Cloudflare Worker 不运行 OpenClaw 常驻进程或 GPU 权重。业务网关和 OpenClaw 应部署在持续运行的自有云服务器上；GPU 推理可以位于另一台受控服务器。配置 `SUIFENG_URL` 为业务网关的 HTTPS 根地址及 `SUIFENG_GATEWAY_TOKEN` 后，Cloudflare 只转发经过登录校验的请求。未部署时应明确显示“OpenClaw · 待部署”，不能用本机临时服务冒充云端服务。

OpenClaw 的兼容 HTTP 接口拥有实例管理权限，因此只监听回环地址，不作为网站公共 API。每个公开网站账号使用不同实例、令牌、会话库和工作目录；为互不信任的用户提供正式执行能力时，还应使用不同 OS 账号或容器。会话键和不同文件夹本身不是操作系统沙盒。本版本不开放命令执行、文件写入、浏览器控制或跨会话消息；工作结果写入网页编辑器，由用户保存和审核。

Google Colab 免费会话可用于临时训练与推理实验，不作为全天在线网站后端。当前工程没有购买云服务器、下载 GPU 权重或执行新的训练。

Cloudflare 业务转发模块需要启用 `enable_request_signal`（使用旧兼容日期时），以转发浏览器停止信号。部署时继承现有绑定，不把实例令牌写进公开源码或日志。该信号会取消转发请求；底层 GPU 已开始的计算能否立即停止取决于推理服务。

## 技能加载与资料归档

ClawHub 与 Awesome OpenClaw 分别保存来源、分类、原作者、版本和下载状态。两组存在重复条目：界面可以在各自分组找到，底层按作者／技能标识复用。

业务网关先检索目录，每次最多加载 3 份、合计最多 16,000 字符的本地技能参考资料。第三方技能不拥有额外工具权限，文档里的安装命令不会因为导入而自动执行。密钥、付费账号、平台依赖及原生工具应按具体任务另行配置；下载原件不表示所有技能已可运行。

浏览器左侧两个分组可以展开／收起；大目录按分片按需加载。每张卡片提供分类封面、GIF 和英文调用名。预览是分类示意，非实际执行录像。原件下载指向 ClawHub 官方指定作者和版本，完整第三方 ZIP 不上传公开 GitHub；私人备份含原 ZIP、来源与校验记录。

## 验证

```powershell
python -m unittest test_core.py test_openclaw.py
```

另有项目工作区测试：真实 OpenClaw Gateway → 受控自托管协议夹具，验证 chat/work 两个 Agent；网页测试覆盖停止、创建代码写入、分组折叠、分类筛选、中文／英文搜索、GIF 与移动端。

参考：[OpenClaw 官方仓库](https://github.com/openclaw/openclaw)、[兼容 HTTP API](https://docs.openclaw.ai/gateway/openai-http-api)、[隔离边界](https://docs.openclaw.ai/gateway/security)、[Awesome OpenClaw](https://github.com/VoltAgent/awesome-openclaw-skills)、[ClawHub](https://clawhub.ai)。

## 容器模板

`compose.yaml` 的业务容器内置固定版本 OpenClaw 与 Node；`run_gateway.py` 为 `SUIFENG_OPENCLAW_ACCOUNTS` 中显式配置的账号分别准备并启动实例。配置值只放在私有环境变量中。容器通过持久卷保存账号状态，模型容器需要现有 GPU 和已下载模型。此模板尚未在 GPU 云服务器实机部署；同容器实例仍共享 OS 用户，不是针对敌对代码执行的强隔离。正式开放执行工具前须采用独立容器／用户。

上下文窗口通过 `SUIFENG_CONTEXT_WINDOW` 同时配置 OpenClaw、Transformers 开发服务和 Compose 推理端，默认 32768。使用其他权重或更少显存时应设为模型与显存能支持的相同值。输入与最大输出的总量超过窗口时会明确拒绝；调整现有私有账号配置后需重启对应实例。未对真实 GPU 权重进行推理效果验证。

## 私有检索资料包

全量归档完成后，桌面另有“随风运行资料.zip”，包含基础库和两组扩展目录的去重索引、可取得的 SKILL.md 检索副本与许可声明。参考副本会脱敏常见密钥和联系方式，原件 ZIP 不改动。这不是完整工具安装包或训练成果，不上传公开 GitHub。将它解压到云服务器私有目录，通过 SKILL_DATA_DIRECTORY 只读挂入 /skills；Compose 自动设置索引与文档根路径。缺少已配置索引时容器会拒绝启动，避免无声忽略技能。个人上传文件和各账号经验不加入这份共享公开资料索引。
