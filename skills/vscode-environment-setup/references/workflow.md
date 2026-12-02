# 安装与验证路线

先完成 SKILL.md 的语言／版本选择，不照抄所有行执行。版本命令是检测，不代表每台机器已具备这些工具。项目文件新建前检查同名文件；不覆盖用户代码。

## Windows 与跨平台安装

Windows：`winget search <产品>`、`winget show --id <精确ID> --exact --versions` 核对后，用 `winget install --id <ID> --exact --version <已选版本> --scope user`（仅在包支持该范围时）。例如 Microsoft.VisualStudioCode、OpenJS.NodeJS.LTS 等ID仍须当前核对；不能因为包名像官网就信任。需要MSVC时使用微软Build Tools并只选所需C++工作负载，不能用Python包替代编译器。

macOS：复用已授权Homebrew或官方安装器，确认Apple Silicon/Intel；C++可按官方安装Xcode Command Line Tools。Linux：按发行版/语言官方包源选版本，不混装多个来源。没有包管理器时不为了便利自动安装另一套管理器。

## 按语言执行

| 选择 | 安装与项目准备 | VS Code扩展（核对发布者） | 最小验证 |
| --- | --- | --- | --- |
| Python | 指定CPython；`py -<主.次> -m venv .venv`；无需激活也可直接用`.venv/Scripts/python.exe` | ms-python.python、ms-python.vscode-pylance、按需ms-python.debugpy | `print("hello")`；VS Code选择.venv；断点停在打印处 |
| JS | 已选Node；已有锁文件用项目规定命令，如npm ci；不要在未知项目先npm init覆盖元数据 | 内置JS/调试；按项目选择格式化扩展 | `node hello.cjs`；launch配置复用现有；断点验证 |
| TS | 复用Node；读取项目typescript版本，按项目包管理器安装；新空目录才初始化 | VS Code内置TS，选择workspace版本 | `npx tsc --noEmit`检查，再按项目构建运行；不要把类型检查称为运行 |
| C/C++ | 选MSVC或GCC/Clang及标准；Windows MSVC用开发者终端；按需CMake | ms-vscode.cpptools；若用CMake再选ms-vscode.cmake-tools | 编译最小main并运行；核对F5调试器路径；错误不靠改全局PATH猜测 |
| C# | 安装兼容.NET SDK；新目录`dotnet new console`，现有工程直接restore/build | ms-dotnettools.csdevkit（核对适用许可） | `dotnet build`、`dotnet run`和断点 |
| Java | JDK；按pom.xml/build.gradle选择构建工具，不同时装全套 | vscjava.vscode-java-pack | javac/java或项目wrapper编译运行；确认项目JDK不是仅语言服务器所需JDK |
| Go | 指定Go；新空工程`go mod init <module>` | golang.go | `go run .`、`go test ./...`，Delve按扩展提示安装 |
| Rust | rustup指定toolchain；新目录cargo init | rust-lang.rust-analyzer | cargo check、cargo run、cargo test；调试器按平台补齐 |
| PHP | 已选PHP；项目需要才Composer | 选可信PHP语言服务，核对免费/商业范围 | php -l hello.php、php hello.php；Xdebug另按调试需求配置 |
| HTML/CSS | VS Code内置语言支持；项目模块用HTTP本地预览 | 无必需第三方扩展 | 浏览器检查样式与控制台；file://不能代替模块服务器 |
| Godot | 匹配项目版本，引擎内指定外部编辑器 | geequlim.godot-tools（核对兼容版） | 引擎运行场景；LSP端口只本机，Godot打开项目后验证补全 |

Python解释器设置、tasks/launch均尽量在项目范围内；更改已有JSON应解析后合并并保留原键。首次下载运行依赖前核对工程脚本，不能把终端“安装完成”当成项目能运行。完成记录可保存到用户指定的项目文档，不含私密路径之外的凭据。

官方参考：https://code.visualstudio.com/docs/python/python-tutorial 、https://code.visualstudio.com/docs/cpp/config-msvc 、https://code.visualstudio.com/docs/java/java-tutorial 、https://code.visualstudio.com/docs/csharp/get-started 、https://code.visualstudio.com/docs/nodejs/nodejs-tutorial
