# 语言与版本选择表

每次执行先联网核对下列官方页面。以下分支是候选示例，实际列出当前支持版本与最新补丁；旧项目需要旧版本时明确兼容与支持状态。

| 语言／用途 | 询问版本时列出的选项 | 需要的环境与官方来源 |
| --- | --- | --- |
| Python | 项目指定；当前稳定分支；兼容分支，例如3.12/3.13/3.14/3.15（按官方支持表核对） | CPython、venv；https://www.python.org/downloads/ |
| JavaScript / Node.js | 项目 engines/.nvmrc；当前LTS；仍支持的LTS分支（如22/24/26，执行时核对） | Node.js+npm；https://nodejs.org/en/about/previous-releases |
| TypeScript | 项目锁定版；当前稳定版；选择所需Node LTS | 项目本地typescript，复用Node；https://www.typescriptlang.org/download/ |
| HTML / CSS | HTML Living Standard与所需CSS特性；浏览器兼容目标 | 无单独“HTML安装包”；浏览器+VS Code内置支持；https://code.visualstudio.com/docs/languages/html |
| C / C++ | C11/C17/C23；C++17/20/23；另选编译器版本 | MSVC/GCC/Clang三选一，必要时CMake；https://code.visualstudio.com/docs/languages/cpp |
| C# / .NET | 项目global.json/目标框架；官方当前LTS；仍支持的LTS | .NET SDK；Unity/Godot项目按引擎指定而非强行最新；https://dotnet.microsoft.com/download |
| Java | 项目toolchain；当前受支持LTS（如17/21/25，核对发行商） | JDK，按项目Maven/Gradle；https://adoptium.net/temurin/releases/ |
| Go | go.mod要求；官方当前稳定版及受支持分支 | Go SDK；https://go.dev/dl/ |
| Rust | stable；项目rust-toolchain；确有需求时nightly | rustup工具链，Windows按target补充MSVC；https://www.rust-lang.org/tools/install |
| PHP | composer.json约束；官方支持分支 | PHP、按需Composer；https://www.php.net/supported-versions.php |
| GDScript / Godot | 项目Godot主次版本；4.x稳定版；旧3.x单独保留 | GDScript随Godot，无独立pip安装；https://godotengine.org/download/ |
| 其他语言 | 请用户补充完整语言、用途及指定版本 | 从语言官方文档动态增加路线，不伪称本表覆盖所有语言 |

提问示例：你要 Python、JS/TS、C/C++、C#、Java、Go、Rust、PHP、HTML/CSS 或 Godot 中哪些？版本用项目指定、当前受支持稳定版，还是从官方分支列表选择？如果不确定，可先读取项目再给兼容建议。
