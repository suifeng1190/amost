# 集成参考

适配器接口：`mountCodeEditor(area, getLanguage, getMode)`，返回 `{editor, monaco, activateFile, syncLanguage, dispose}`。`getMode()` 返回 `skillmd` 时使用 Markdown。`getLanguage()` 返回 Monaco 标识，例如 python/javascript/typescript/html/json。

宿主准备：原 `<textarea id="code">`、状态 `<span id="editor-meta">` 和 `<button id="save-draft">`。新建容器 `.withwind-code-editor` 应有明确高度、min-height 和 min-width。业务仍监听 textarea 的 input 保存文档；程序写入 area.value 会同步 Monaco，但业务的状态更新仍由调用者完成。切换模式或语言后调用 syncLanguage()。组件卸载调用 dispose()。

```js
const {mountCodeEditor} = await import('./editor/workbench-editor.js');
const editor = mountCodeEditor(document.querySelector('#code'), () => state.language, () => state.mode);
// 用户修改会触发现有 input；AI/草稿替换：
state.code = generatedCode;
document.querySelector('#code').value = generatedCode;
// 业务照常触发保存或未保存状态，不自动提交。
```

默认源码中的状态栏与草稿按钮 ID 可按项目改成显式参数；移植前核对相关查询。输出的 vendor/monaco Worker 与字体路径相对 workbench-editor.js，同源部署。添加 CSS：workbench-editor.css 与宿主布局样式。Monaco 菜单与输入器需要避免被全站 textarea/button CSS 误覆盖；使用范围限定的规则。

能力核验例：Python 输入 pri，Ctrl+空格看 print，再按 Tab；定义 def greet(name) 后检查 greet 出现在建议；错误 def broken(: 应标记结构错误；TypeScript const n: number = "wrong" 应显示类型错误。用 Worker 返回的文档版本丢弃过期诊断。行内建议和函数提示不能作为已执行的证据。

多文件工作台使用 activateFile(id,text,language) 维护独立模型、撤销与位置。仅改语言时调用 syncLanguage()，不得触发业务模式切换。Python诊断校验URI和版本。
