# 语言服务器（LSP）

要找出某个函数在哪里定义、谁在调用它，或检查文件里的错误，可以让助手用 `LSP` 工具查询。dcl 内置 LSP 客户端，真正分析代码的是本机独立安装的**语言服务器**。dcl 按需启动，默认最多保留 8 个，闲置 60 秒后自动关闭。

没有语言服务器时，模型仍然可以靠读代码、搜索和编译测试完成工作，LSP 只是让它更快、更准。

## 查看状态：`/lsp`

在会话中输入 `/lsp` 或 `/lsp status`。例如，先让助手查询一个 Rust 文件，再查看状态，可能看到以下内容（节选）：

```text
❯ /lsp status
Language servers (used by the LSP tool for definitions, references and diagnostics)
  ✓ Rust                   rust-analyzer                ready: ~/.cargo/bin/rust-analyzer
  ✓ Python                 pylsp                        found: ~/.deepseek-code/resources/lsp/python/bin/pylsp
  ✗ C/C++                  clangd                       not installed · sudo apt install clangd
From plugins:
  ✓ rust-analyzer-lsp@claude-plugins-official:rust-analyzer  rust-analyzer  .rs
Session worker: 8 server limit, 60s idle timeout
  LSP 1 · pid 12345 · ready, indexing, 284 MiB RSS · idle 1s
Managed installs: ~/.deepseek-code/resources/lsp
```

上半部分回答“装好了吗”。`found` 表示找到了命令，不代表已经启动。对 Rust，dcl 还会检查 `rust-analyzer --version`，成功显示 `ready`，失败显示 `broken` 和原因。`not installed` 后面是安装建议。

下半部分回答“哪个进程在用”。`Session worker` 是执行当前会话工具的工作进程。每行列出语言服务器的进程号、状态、是否还在索引（`indexing`）和空闲秒数；Linux 上能读到常驻内存时还会显示 `RSS`。`ready, indexing` 表示已经能接收请求，但索引还没建完。

如果看到 `Frontend only`，说明这次没取到会话工作进程的状态。另开终端执行 `dcl lsp` 或 `dcl lsp status`，看到的 `This process` 只指这次命令自身。这两种情况下列表为空都不代表原会话没有运行语言服务器。

## 操作和参数 {#operations}

所有操作都要传 `operation` 和 `filePath`。`filePath` 是已有源文件的绝对路径或相对工作目录的路径。即使搜索整个工作区，也需要一个文件让 dcl 根据扩展名选择语言服务器。支持哪些操作取决于服务端。

| 要做什么 | `operation` | 必须传 `line` 和 `character` | `dc-lsp` 简写 |
|---|---|---|---|
| 跳转到定义 | `goToDefinition` | 是 | `definition` |
| 查找引用 | `findReferences` | 是 | `references` |
| 查看类型或说明 | `hover` | 是 | `hover` |
| 列出文件内的符号 | `documentSymbol` | 否 | `symbols` |
| 在工作区搜索符号 | `workspaceSymbol` | 否，用 `query` 指定搜索词 | `search` |
| 查找实现 | `goToImplementation` | 是 | `implementation` |
| 确定调用层次的起点 | `prepareCallHierarchy` | 是 | `prepare` |
| 查谁调用了它 | `incomingCalls` | 是 | `incoming` |
| 查它调用了谁 | `outgoingCalls` | 是 | `outgoing` |
| 获取文件诊断 | `diagnostics` | 否 | `diagnostics` |

- **输入位置**：`line` 和 `character` 都从 1 开始。`character` 按 UTF-16 代码单元计数，不是字节数或屏幕宽度。例如 `a😀b` 中 `b` 的位置是 4。`pythonEnv` 可指定 [Python 虚拟环境](#python-env)。
- **返回位置**：默认 `position_base: 1`，`position_encoding: "utf-16"`。常见的文件位置会整理成 `path`、`line`、`character`、`end_line`、`end_character`。设 `raw: true` 后，`result` 保留协议原始结构，位置从 0 开始；输入仍从 1 开始。
- **结果是否完整**：服务端仍在索引时，查询会等它完成再取一次结果，最多等到超时时间的四分之三。`indexing: true`、`complete: false` 表示仍在索引。尤其是引用或实现列表为空时，先等索引完成再查，不要据此删除代码。`complete: true` 只表示没有观察到正在索引，不保证服务端能解析所有依赖。

## 三种调用方式 {#entry-points}

**直接调用 `LSP`。** 模型可以传下面的 JSON，每行是一次独立调用。若 `LSP` 只列在按需目录里，直接调用前先用 [ToolLoad](./tools.md#工具目录与加载) 加载。在交互会话中，也可自己输入 `/ide lsp src/main.rs documentSymbol` 试查文件符号。

```jsonl
{"operation":"goToDefinition","filePath":"src/main.rs","line":12,"character":9}
{"operation":"workspaceSymbol","filePath":"src/main.rs","query":"Config"}
{"operation":"diagnostics","filePath":"src/main.rs"}
```

工具行会显示 `LSP(goToDefinition, src/main.rs:12:9)`，搜索时会显示 `query`。窄屏优先保留文件名和位置。完成后可看到目标位置、引用数和涉及的文件数等摘要；展开[调用记录](./tool-calls.md#lsp-results)可查看参数和结果。

**在前台 `Bash` 中用 `dc-lsp`。** 这是 dcl 会话提供的命令，不是需要另行安装的系统程序。路径相对这次 Shell 的工作目录，标准输出是 JSON，可以接管道。支持表中的简写和完整操作名，`search` 必须提供搜索词。

```bash
dc-lsp --help
dc-lsp symbols src/main.rs
dc-lsp references src/main.rs 12 9
dc-lsp search src/main.rs Config
dc-lsp --json '{"operation":"hover","filePath":"src/main.rs","line":12,"character":9,"raw":true}'
```

**在 `ToolScript` 中用 `tools.lsp`。** 例如，先查看索引状态，只在结果完整时取出符号名：

```js
const reply = await tools.lsp({ operation: 'documentSymbol', filePath: 'src/main.rs' });
if (!reply.complete) return { indexing: reply.indexing };
return (reply.result ?? []).map(symbol => symbol.name);
```

当会话允许使用 LSP 时，`dc-lsp`、`tools.lsp(...)` 和 `tools.call('LSP', ...)` 不要求预先加载 `LSP`。这些调用仍受工具开关和[权限规则](./permissions.md#nested-tools)限制，启动服务端可能需要审批。相同工作区和服务端配置下，三种入口可以复用同一会话的语言服务器。组合查询示例见 [ToolScript：读取、编辑和查询代码](./toolscript.md#files)。

## 资源限制与排错 {#resources}

在启动 dcl 前设置以下环境变量。超过范围或不能解析为整数时使用默认值。

| 环境变量 | 默认值 | 用途 |
|---|---|---|
| `DEEPSEEK_CODE_LSP_MAX_SERVERS` | `8` | 语言服务器数量上限，1–32 |
| `DEEPSEEK_CODE_LSP_IDLE_TIMEOUT_SECS` | `60` | 空闲多久后关闭，1–3600 秒 |
| `DEEPSEEK_CODE_LSP_MIN_FREE_MB` | `512` | Linux 可用内存或 cgroup 剩余额度低于此值时回收空闲服务，单位 MiB，0–1048576，0 关闭此检查 |

- **找到 Rust 命令却启动失败**：在项目目录运行 `rust-analyzer --version`、`rustup show active-toolchain` 和 `rustup which rust-analyzer`。若当前工具链缺组件，用 `/lsp install rust`。若 `rustup which` 指向的程序能运行而 `PATH` 中的同名程序失败，检查 `PATH` 顺序及启动 dcl 时的 Rust 工具链环境。
- **内存不足或索引拖慢构建**：先看 `/lsp status` 的 `RSS` 和 `low memory`，按需降低服务器上限或缩短空闲时间。dcl 默认给 `rust-analyzer` 设置 `numThreads: 2`，另用 `cargo.extraEnv.CARGO_BUILD_JOBS: "1"` 限制它启动的 Cargo，不改变你在终端运行的 Cargo。默认关闭构建脚本、过程宏和保存时检查；需要这些功能时可在插件的 `initializationOptions` 中显式配置。显式配置会替代整组默认选项。由查引用、查实现、查调用方或搜索工作区符号启动 `rust-analyzer` 时，若内存充足，dcl 会先用四分之一的 CPU 线程（最多 4 个）并行预热，缩短首次查询；跳转定义等查询不预热，占用内存较少。
- **查到一半断开或超时**：先看错误里的启动或内存提示，再核对服务端路径和项目配置。查询默认超时 30 秒，`rust-analyzer` 的上述四类全项目查询为 90 秒。若服务端报告文件在查询中发生变化（`ContentModified`），dcl 会在原时限内重读并重试一次；仍失败时等文件稳定后再查。

## 支持的语言

| 语言 | 文件 | 服务端 | 一键安装方式 | 前提 |
|---|---|---|---|---|
| Rust | `.rs` | rust-analyzer | `rustup component add rust-analyzer` | rustup |
| Python | `.py` | pylsp | 独立虚拟环境中安装 python-lsp-server | uv 或 Python 3（含 venv） |
| TypeScript / JavaScript / React | `.ts` `.tsx` `.js` `.jsx` `.mts` `.cts` `.mjs` `.cjs` | typescript-language-server | npm | Node.js |
| HTML | `.html` `.htm` | vscode-html-language-server | npm（vscode-langservers-extracted） | Node.js |
| CSS / SCSS / Less | `.css` `.scss` `.less` | vscode-css-language-server | npm（同上） | Node.js |
| Vue | `.vue` | vue-language-server | npm（@vue/language-server 和 typescript） | Node.js |
| Go | `.go` | gopls | `go install` | Go |
| Java | `.java` | jdtls | 从 open-vsx.org 下载 Red Hat Java 支持包（约 140 MB） | 无，自带 Java 运行时 |
| C# | `.cs` | csharp-ls | `dotnet tool install` | .NET SDK |
| C / C++ | `.c` `.h` `.cpp` `.cc` `.cxx` `.hpp` `.hh` | clangd | 不支持，按提示用系统包管理器安装 | |

React 的 JSX/TSX 由 TypeScript 语言服务器负责。

TypeScript 固定安装 6.x：7.x 不再带 `tsserver.js`，语言服务器无法启动。旧版 dcl 装到 7.x 时会显示为未安装，重新执行一次安装命令即可。

Vue 使用 2.x 版本的语言服务器：3.x 只能通过 TypeScript 服务器插件工作，普通 LSP 客户端用不了。dcl 会自动传入它需要的 TypeScript 路径。

## 一键安装：`/lsp install <语言>`

```text
❯ /lsp install typescript
Install typescript-language-server for TypeScript/JavaScript?
  This installs typescript@6 and typescript-language-server from npm.
  Location: ~/.deepseek-code/resources/lsp
Continue? [y/N] y
Installing typescript-language-server for TypeScript/JavaScript... (Ctrl+C to cancel)
  …
Installed TypeScript/JavaScript (4.2s).
  Command: ~/.deepseek-code/resources/lsp/node/node_modules/.bin/typescript-language-server
  Use /lsp list to check availability.
```

- **先说明再确认**：安装前会说明要下载什么、装到哪里，确认后才执行。命令行中用 `dcl lsp install java --yes` 跳过确认。
- **装在哪里**：托管安装在[数据目录](./data-directory.md)的 `resources/lsp/` 下。Rust 例外：执行 `rustup component add rust-analyzer`，会改变当前 Rust 工具链。`clangd` 则需要自己安装。
- **安装失败**：会显示具体原因和下一步，例如 `dotnet was not found on PATH; install the .NET SDK first`。下载的文件不是压缩包（比如服务器维护时返回了网页）时会拒绝安装，已有的安装保持可用。
- **重新安装**：再执行一次 `/lsp install` 即可覆盖。

语言名可以用别名：`js`、`ts`、`py`、`c#`、`cs`、`c++` 等。

## 查找顺序

模型对某个文件使用 LSP 时，dcl 按下面的顺序找服务端：

1. dcl 插件声明的语言服务器；
2. 在 Claude Code 里安装的 LSP 插件（见下一节）；
3. 内置列表：先找 `PATH`，再找 `resources/lsp/` 下的托管安装。

都找不到时，`LSP` 工具会说明缺哪个服务端和安装命令。模型可以自己运行 `dcl lsp install <语言> --yes`，按正常的[权限规则](./permissions.md)确认，装好后重试即可，不用重启会话：

```text
The Java language server (jdtls) is not installed, so LSP features are unavailable for these files.
Install it by running `dcl lsp install java --yes` in Bash, which needs no administrator rights, ...
```

模型用 `ToolLoad` 加载 `LSP` 时，会看到当前项目主要语言的安装状态，并收到加载内置技能 `dc-lsp-docs` 的提醒。该技能说明如何安装、验证和排查语言服务器。

## Python 虚拟环境 {#python-env}

要跳转到第三方库的定义，Python 语言服务器需要知道项目使用哪个虚拟环境。dcl 按以下顺序选择：

1. 插件配置中的 `VIRTUAL_ENV`，或启动 `dcl` 前已激活的虚拟环境；
2. 从文件所在目录逐级向上到工作目录，最近一级的 `.venv` 或 `venv`；同一级没有这两个目录时，使用其他含 `pyvenv.cfg` 的目录，例如 `my-project-venv`。

同一级有多个其他名称的虚拟环境时，dcl 不会猜测，而是在结果的 `note` 中列出路径，模型再用 `pythonEnv` 参数指定。语言服务器会运行所选环境中的 Python，请只在可信的项目中使用。

## 使用 Claude Code 里安装的 LSP 插件

如果你在 Claude Code 中安装过官方 LSP 插件（例如 `rust-analyzer-lsp@claude-plugins-official`），dcl 会直接使用它们，不需要重新安装：

- 读取 `~/.claude/plugins/installed_plugins.json` 中的插件；
- 服务端配置依次从插件目录的 `.lsp.json`、插件清单的 `lspServers` 字段、市场清单中该插件的条目里读取；
- 在 `~/.claude/settings.json` 的 `enabledPlugins` 中被禁用的插件会跳过。

这些插件只是配置，服务端程序本身仍需安装好。`/lsp` 的 "From plugins" 一节会标出它们的命令能否找到。

插件方式也能接入内置列表之外的语言，例如官方市场中的 Kotlin、Lua、PHP、Ruby、Swift 插件。

列表、安装进度和完成信息会保留在本地屏幕历史中，便于滚动查看和鼠标复制。此显示缓存不会自动作为对话消息发送给模型。
