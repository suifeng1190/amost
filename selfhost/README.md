# suifeng 自托管模型与训练工程

这是模型工程，不是 DeepSeek、OpenAI 或 Claude 商业 API 的转发器。推理由你自己下载、部署的开源模型权重提供。OpenClaw 是当前运行框架，负责聊天与工作 Agent；它只连接自己的推理地址。四套工作流程参考 ECC、Hermes、Ponytail、Gstack；这里提供网页适配层，不冒充已经部署完整的 Hermes/Gstack 终端运行环境。

## 当前验证边界

- 已准备并测试：账号隔离经验库、脱敏、样本主动批准与导出、流程和计数、最小改动／结构检查、私有推理协议、训练数据校验、部署配置。
- 尚未进行：大体积模型下载、GPU 推理、真实 LoRA 训练、模型效果评测及云端 GPU 部署。数据校验通过不是模型训练完成。
- 默认基础模型：官方 `deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B`，固定版本 `73d63fa6f97d4285b49bdbedf6a161ceba1e55ad`。它是小型蒸馏模型，不等同于完整 DeepSeek Flash。先用它验证流程，再根据质量、显存和速度决定是否切换更大权重。
- 本机已发现 RTX 5070 Ti，约 16GB 显存。Python 使用 3.12；机器上的默认 3.15 不用于该工程。显存是否足够还受上下文、批量、优化器和后台程序影响。

当前 OpenClaw 部署、账号隔离与技能加载方式见 [OPENCLAW.md](OPENCLAW.md)。原有训练、数据审核与适配器打包流程继续保留。

## 1. Windows 本机环境

先安装 uv 和 NVIDIA 驱动。普通环境安装不会下载模型，也不会运行训练：

```powershell
.\setup-local.ps1
```

确定要安装较大的 CUDA/PyTorch 和训练依赖后：

```powershell
.\setup-local.ps1 -GpuDependencies
```

环境保存在 `%LOCALAPPDATA%\suifeng-runtime\.venv`。当前工作区另有已经验证的 `work/suifeng-runtime` 测试环境。下面命令中的 `python` 应替换成所选环境的 `Scripts\python.exe`。权重、样本和适配器应放在网页源码目录之外。

## 2. 下载公开训练权重

先阅读模型卡、MIT 许可及基础 Qwen 模型的许可与署名要求。默认命令仅显示计划；添加 `--download` 才下载数 GB 的权重：

```powershell
python download_model.py --destination D:\suifeng-data\base
python download_model.py --destination D:\suifeng-data\base --download
```

加载使用 `local_files_only=True`、`trust_remote_code=False`；不会因用户提问自动下载其他模型或执行仓库脚本。

## 3. 本地推理与自己的 Agent 服务

生成两个不同的至少 24 字符随机令牌，保存在本地 `.env` 或操作系统密钥中，不要提交 GitHub。以下变量在两个终端中设置；不要照抄示意占位符：

```powershell
$env:SUIFENG_MODEL_DIR='D:\suifeng-data\base'
$env:SUIFENG_INFERENCE_TOKEN='<你的随机推理令牌>'
python -m uvicorn local_inference:app --host 127.0.0.1 --port 8000 --no-access-log
```

另一个终端：

```powershell
$env:SUIFENG_INFERENCE_URL='http://127.0.0.1:8000/v1'
$env:SUIFENG_INFERENCE_TOKEN='<与推理服务相同的令牌>'
$env:SUIFENG_GATEWAY_TOKEN='<另一个随机网关令牌>'
$env:SUIFENG_DATA_DIR='D:\suifeng-data\private'
python -m uvicorn gateway:app --host 127.0.0.1 --port 8080 --no-access-log
```

`GET /health` 显示模型是否真的加载。受保护接口还需要 `Authorization: Bearer <网关令牌>` 和 `X-Suifeng-Account`。云端代理把已验证账号转换成稳定散列，不允许浏览器自行指定其他账号。

本地开发服务非流式，串行使用 GPU；停止网页等待不保证已经开始的 GPU 生成立即结束。公网部署优先用 vLLM，做并发、限流和负载测试后再开放。

## 4. 从重复工作中提取经验

聊天／工作分别计数。启用记忆后才保存脱敏关键词、任务阶段和反馈，不复制其他账号数据。三次重复产生待审核的流程候选，三次正反馈增加参考价值，不代表事实正确、代码运行成功或模型权重改变。

`/v1/feedback` 更新结果反馈；`/v1/experience` 查看计数和候选。只有主动批准的问答才通过 `/v1/training/sample` 加入样本；`/v1/training/export` 导出本账号的 JSONL。删除经验不会删除账号其他文件。不要将 API Key、密码、个人数据库、未经许可的用户对话纳入训练。

## 5. LoRA 微调

每行数据必须包含 `approved: true` 和一对 `user` / `assistant` 消息。默认要求至少 20 条不同的已批准样本；实际质量训练通常需要更多、覆盖面更广的高质量样本。天气、日期等时效事实应通过工具获取，不当作永久知识硬记。

```powershell
python train.py --dataset D:\suifeng-data\approved.jsonl --model-dir D:\suifeng-data\base --output D:\suifeng-data\adapter --dry-run
python train.py --dataset D:\suifeng-data\approved.jsonl --model-dir D:\suifeng-data\base --output D:\suifeng-data\adapter --epochs 1 --max-length 512
```

LoRA 只训练适配器，保留原基础模型。训练报告包含数据指纹、样本数与保留集损失；损失下降不等于所有聊天、历史或代码题都更好。上线前必须比较基础版与微调版的独立测试集，检查遗忘、错误来源、政治话题策略和代码回归。

加载适配器时设置 `SUIFENG_ADAPTER_DIR`。若没有生成 `adapter_model.safetensors`，打包程序会拒绝把空工程标作训练成果：

```powershell
python package_release.py --adapter D:\suifeng-data\adapter --output D:\suifeng-data\suifeng-adapter.zip
```

发布包仅含适配器、分词信息和训练报告，不含原问答、数据库或密钥。适配器运行时仍需要相同版本的基础权重。基础权重和适配器应传到自己的模型服务器或私有模型存储，不上传这个公开网页仓库。

## 6. 云端运行与联网搜索

`compose.yaml` 给出 Linux GPU 服务器的 vLLM、网关和 SearXNG 部署结构。先复制 `.env.example`，填写真实路径并替换随机令牌；同时替换 SearXNG 的示例 secret。正式部署应锁定已验证镜像摘要，配置 HTTPS、持久卷备份及资源限制。网关默认只绑定本机 8080，通过反向代理或受控 Tunnel 暴露 HTTPS；不要直接公开推理端口 8000。

SearXNG 是自托管搜索软件，不是第三方模型 API。检索摘要仅作为不可信参考资料提供给本机模型，返回来源链接。未配置搜索服务或检索失败时，不能声称已经联网。基础模型本身不能凭训练知道最新天气；需要明确城市并接入可信天气工具或搜索来源。

现有 Cloudflare 的 `worker/selfhost-proxy.js` 已准备好。服务器上线后才配置 `SUIFENG_URL`（网关的 HTTPS 根地址）和 `SUIFENG_GATEWAY_TOKEN`。普通 Worker 不保存或执行 GPU 权重。公网问答若只在本机运行，本机关机便无法回答；本次准备工程不改变这一事实。

## 参考

- DeepSeek 权重与模型卡：https://huggingface.co/deepseek-ai/DeepSeek-R1-Distill-Qwen-1.5B
- OpenClaw 运行框架：https://github.com/openclaw/openclaw
- Anthropic 技能源码：https://github.com/anthropics/skills
- LoRA / SFT：https://huggingface.co/docs/trl/en/sft_trainer
- vLLM：https://docs.vllm.ai/en/latest/serving/online_serving/
- SearXNG：https://docs.searxng.org/admin/installation-docker.html

更新：2026-12-01。GPU、模型和业务效果测试尚待执行，不能以单元测试代替。
