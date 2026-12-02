# 文件工作台集成

`mountFileWorkspace({host,read,activate,editorReady,toast,storage,confirmLeave})` 返回 hasFile/capture/persist/changed/ready/importDocument/sync/save/dispose。host使用当前创建页 editor-card DOM；完整可运行宿主见公开仓库 create.html/create.js/create-files.css。移植前核对查询ID，而不是凭空创建相同外观按钮。

read返回当前文档；activate切换业务状态；editorReady返回 mountCodeEditor API；storage.read/write只能访问用户授权的私人偏好；confirmLeave用于未保存文件关闭。页面先挂载文件管理器，再异步加载Monaco，加载成功调用ready。新文件激活调用activateFile(id,text,language)，AI写入通过textarea桥并记录dirty，不切换其他文件。

本地打开需用户手势与 File System Access 授权。无此API时使用文件输入/导出回退；工作区重命名不静默改本地原文件，下一次保存另存。目录最多300项、6层，跳过隐藏/依赖/构建目录；单编辑文件1MiB、恢复缓存450KB，搜索6MiB/200结果。保存本地文件与账号草稿分别反馈。

运行只在用户点击后发生。create-runtime.js 禁止联网、Cookie和父页面访问；5秒终止；HTML不携带同源权限。不要宣称已经拥有桌面VSCode所有能力。
