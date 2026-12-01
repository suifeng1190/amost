# Colab 免费方案

[在 Colab 打开笔记本](https://colab.research.google.com/github/suifeng1190/amost/blob/main/selfhost/suifeng-colab.ipynb)

1. 用自己的 Google 账号打开，另存到自己的 Drive；运行时选择 GPU。
2. 先运行检查与依赖安装；将 DOWNLOAD_MODEL 改成 True 后下载固定版本基础权重。
3. 运行试聊函数，再执行 load_for_chat() 和 ask_suifeng('你的问题')。暂时无训练数据也可使用基础版。
4. 有已审核样本后才开启 UPLOAD_DATASET；通过校验后，可选开启 USE_DRIVE 持久保存输出。
5. 手动打开 RUN_TRAINING，训练结束后再打开 EXPORT_ADAPTER 下载成果。生成文件不代表质量通过，需比较训练前后。

免费 Colab 仅用于交互式实验。GPU 和时长不保证，不启动公网 API、隧道、远程 Web UI 或保活。不作为 withwind.cn 的常驻后端；不会因用户少而获得在线保证。见 [官方 FAQ](https://research.google.com/colaboratory/faq.html)。

当前已生成并静态检查笔记本和训练脚本；尚未登录你的 Colab、分配 GPU、下载权重或实际训练。使用的 1.5B 蒸馏模型不是完整 Flash，四套流程不等于自动训练好的模型。笔记本自带工程快照，开源来源和许可见模型卡及工程 README；其中工作流程是适配代码，不包含完整终端 Agent 运行环境。

笔记本中只保存代码和说明，运行输出默认不保留。不把样本、权重、Drive 内容或凭据上传公开 GitHub。训练中断可能丢失尚未落盘的进度。
