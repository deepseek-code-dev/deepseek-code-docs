# 从源码运行

本章面向开发者和自行构建的使用者。只想使用现成的安装包时看[安装客户端](./installation.md)，日常配置见[模型供应商](../configuration/models.md)。

以下命令在应用源码仓库 `deepseek-code` 根目录运行。只想预览手册，见[文档站本地开发与预览](../../deployment.md#本地开发与预览)，它不启动应用或模型服务。

## 准备开发环境

Windows 开发建议准备：

- Node.js 22 与 npm。
- 当前稳定版 Rust MSVC 工具链，通过 [rustup](https://rustup.rs/) 安装。具体兼容性以当前锁文件的编译结果为准。
- Visual Studio Build Tools：C++ 桌面开发工具与 Windows SDK。
- CMake 和 LLVM（含 libclang），用于编译[本地语音识别](../configuration/services.md#语音转写)。
- Microsoft Edge WebView2 Runtime，供 Tauri 窗口使用。
- Git for Windows，包含可选用的 Git Bash。

先检查工具能否使用：

```powershell
node --version
npm.cmd --version
rustc --version
cargo --version
git --version
```

本文 Windows 命令使用 `npm.cmd`，避免 PowerShell 的脚本执行策略拦截 `npm.ps1`，无需修改系统执行策略。

## Linux 构建

Linux（以 Debian 12 为例）需要 Node.js 22+、Rust 稳定版，以及 Tauri 2 的系统开发库：

```bash
sudo apt install pkg-config libwebkit2gtk-4.1-dev libgtk-3-dev libsoup-3.0-dev \
  libjavascriptcoregtk-4.1-dev libssl-dev libayatana-appindicator3-dev librsvg2-dev \
  libasound2-dev libxdo-dev libdbus-1-dev build-essential cmake libclang-dev
```

`libdbus-1-dev` 不能省：窗口运行时和安全存储都依赖 D-Bus，缺少时编译停在 `libdbus-sys` 的构建脚本（`pkg-config` 找不到 `dbus-1`）。

没有 root 权限时，可以用 `apt-get download` 下载上述 `-dev` 包及其依赖的 `-dev` 包，解压到用户目录并设置 `PKG_CONFIG_PATH`、`PKG_CONFIG_SYSROOT_DIR` 和 `RUSTFLAGS="-L ..."`，方法与 [CLI 的无 root 构建](../../cli/install.md#没有-root-权限时的-linux-构建)相同；`libsoup-3.0` 还需要 `libsysprof-4-dev` 提供的 `sysprof-capture-4`。前提是对应的运行库已经安装。共享的 `CARGO_HOME`（如 `/usr/local/cargo`）对当前用户只读时，改用自己的目录，同样见 CLI 文档。

## 启动完整桌面开发环境

Linux / macOS：

```bash
npm ci
npm run tauri -- dev
```

Windows PowerShell：

```powershell
npm.cmd ci
npm.cmd run tauri -- dev
```

首次编译 Rust 可能较慢。Tauri 自动启动 Vite（本机端口 `5200`），随后启动桌面窗口和 Rust Bridge。不要另开一份前端开发服务。Bridge 默认端口 `30085` 不可用时会尝试 `30086` 至 `30089`，以启动日志为准。窗口打开后按[首次使用](./usage.md)验证。停止时在启动终端按 `Ctrl+C`，不要直接结束不明来源的进程。

## 只启动前端

安装依赖后运行 `npm run dev`（PowerShell：`npm.cmd run dev`）。浏览器打开 Vite 输出的本机地址，默认端口 `5200`。这适合调样式和布局，不会启动 Rust。需要业务接口时，请保持后端运行，并按[浏览器调试指南](../development/browser.md)处理鉴权。

## 构建 release 版本

需要脱离开发服务运行时，从下面三种方式中选一种。Windows PowerShell 中把 `npm` 写成 `npm.cmd`。Cargo 默认输出在仓库根目录的 `target/` 下。

### 方式一：构建脚本（推荐）

```bash
npm ci
npm run build:desktop     # 需要同时构建 CLI（dcl）时改用 npm run build:all
```

产物复制到 `artifacts/<版本>-release-<时间>/`：`desktop/dcd`（Windows 为 `dcd.exe`）、`desktop/bundle/` 下的安装包（如 Windows 的 `.msi`/`.exe`、Linux 的 `.deb`/`.rpm`/`.AppImage`、macOS 的 `.dmg`），以及记录版本和平台的 `build.json`。实际格式取决于平台和打包配置。已准备本地 OCR 包时，脚本会把它复制到解包目录，安装包本身不包含它。其他参数：

| 参数 | 作用 |
|---|---|
| `--no-bundle` | 只构建可执行文件，不打安装包，例如 `npm run build:desktop -- --no-bundle` |
| `--debug` | 构建 debug 版本 |
| `--check` | 只运行 `cargo check`，不构建 |

这个脚本内部调用 `tauri build`，会先执行 `npm run build` 构建前端。

### 方式二：Tauri CLI

```bash
npm ci
npm run tauri -- build
```

可执行文件在 `target/release/dcd`，安装包在 `target/release/bundle/`。`scripts/release.ps1`（Windows 发版：打 tag 并构建）也是用这种方式构建的。

### 方式三：直接用 Cargo

只需要可执行文件、不需要安装包时，可以直接用 Cargo 构建 release 版本：

```bash
npm ci
npm run build    # 先构建前端 dist/，它会被打包进 dcd
cargo build --locked --release -p deepseek-code-desktop --features tauri/custom-protocol
```

产物为 `target/release/dcd`（Windows 为 `target\release\dcd.exe`）。

::: warning 不要漏掉 `--features tauri/custom-protocol`
Tauri 只有在启用 `custom-protocol` 特性时才使用打包进程序的前端；`tauri build` 会自动加上它，直接用 Cargo 时要自己加。只运行 `cargo build --locked --release -p deepseek-code-desktop` 也能编译成功，但窗口会去加载本机 `5200` 端口的 Vite 开发服务，没有运行 `npm run dev` 时窗口是空白的。
:::

不加 `--release` 时得到 debug 版本 `target/debug/dcd`，同样需要 `--features tauri/custom-protocol` 才能脱离开发服务运行。

## GitHub 连接

GitHub 连接由 Bridge 提供，无需另外启动服务。打开**自定义 → 连接器 → GitHub 集成**，按服务端配置显示其中一种方式：

- 未配置 OAuth 时，在**个人访问令牌**填入带 `repo` 权限的 GitHub 令牌，点**连接**。浏览器和手机也能使用。
- 启动 `dcd` 或 `dc-server` 前设置 `GITHUB_CLIENT_ID` 和 `GITHUB_CLIENT_SECRET` 后，点**连接**打开 GitHub 授权页。OAuth 应用的回调地址填写实际访问的 Bridge 地址加 `/api/github/callback`，例如 `https://dc.example.com/api/github/callback`。反向代理要保留 `Host` 并传递 `X-Forwarded-Proto`。

令牌保存在执行端数据目录的 `config/github-token.json`，Unix 上文件权限限制为当前用户读写。在 Windows 上也请限制该目录的访问权限。
