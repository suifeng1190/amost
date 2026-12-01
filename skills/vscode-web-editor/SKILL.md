---
name: vscode-web-editor
description: "为静态网页、创建工具或在线代码工作台接入 VS Code 同源 Monaco 编辑器：语法配色、补全、Tab 接受、行内预览、错误标记、函数提示，并保留草稿与 AI 写入流程。"
---

# 网页代码编辑工作台

调用：`$vscode-web-editor`。用途是在现有网页接入 Monaco，保留业务的文档、保存、草稿、语言切换、AI 写入和撤销状态。不要将 Monaco 宣称为完整桌面 VS Code 或自动拥有其扩展。

## 执行顺序

1. 阅读当前工程、编辑输入和数据流。找出用户输入、程序写入、模式与语言切换、草稿恢复、离开确认及保存入口。保留一个业务文档来源，不能出现模型和表单内容各自修改。
2. 选择现有构建工具，固定依赖：`monaco-editor@0.58.0`、`esbuild@0.25.12`、`@lezer/python@1.1.18`。使用附带 `assets/workbench-editor.js` 与 `assets/python-diagnostics.worker.js`。运行 `node scripts/build.mjs <项目目录> <项目内输出目录>`；先在项目开发依赖安装上述包，脚本不自行安装或运行用户代码。
3. 把生成的 CSS 与模块真实引入页面，通过 `mountCodeEditor(textarea, getLanguage, getMode)` 接入。参考 [integration.md](references/integration.md) 对接宿主 DOM；此适配器保留隐藏 textarea 作为兼容数据桥，程序写入通过 setter 同步模型，用户编辑触发原有 input 流程。
4. JS/TS、JSON、HTML/CSS 用各自语言 Worker；Python 用独立语法 Worker，内置名、当前文件定义补全、函数签名与局部行内建议。其他语言有配色和词补全，完整语义诊断需另接对应 LSP。状态栏必须写明检查范围。
5. 开启行号、括号配对、自动缩进、建议列表、行内预览、Tab 接受、Ctrl+空格、F8、撤销重做、搜索与主题同步。保持原有保存许可，Ctrl+S 可映射保存草稿。不要自动向外部模型发送每次敲键内容。
6. 验证真实输入与接受、语法和类型错误、模式切换、恢复草稿、AI 替换与撤销、刷新保存、窄屏和亮暗主题。断网或 Worker 加载失败要保留可编辑文本与清晰状态，不能把加载失败伪装为“无错误”。

## 关键限制

- 浏览器不因显示代码而自动执行它。诊断不等于病毒扫描或运行成功。
- Python 语法解析不能代替 CPython/Pyright 的完整类型、导入与运行时检查；C++/C#/Java/Go/Rust 的编译器与 LSP 需要另行接入。
- 默认行内建议来自当前文件定义和内置名，并非 Copilot。需要模型长片段建议时单独明确选用模型和数据发送范围。
- 不覆盖已有文件，冲突先合并。生产部署保留 MIT 许可和 Worker、字体、CSS，使用 HTTPS 同源服务；file:// 无法正常运行 Worker。

## 示例

“用 $vscode-web-editor 升级我的静态代码创建页，保留个人草稿与 AI 直接写入，JS/TS 做实时诊断，Python 做语法检查并显示能力范围，按 Tab 接受内置函数建议，完成后测试草稿恢复和撤销。”

只做部分流程时仍保留它需要的数据同步、版本校验和资源加载检查。源码用于网页集成，不包含其他技能、用户文档或密钥。
