# 安装与构建

## 安装现成版本

v1.0.0 起提供现成的 `dcl`，不需要 Rust，也不需要安装 Desktop。

macOS（Apple 芯片）和 Linux（x64）：

```bash
curl -fsSL https://deepseek-code.dev/install.sh | sh
```

Windows（x64），在 PowerShell 中：

```powershell
irm https://deepseek-code.dev/install.ps1 | iex
```

脚本从 [GitHub Releases](https://github.com/deepseek-code-dev/deepseek-code/releases/latest) 下载，核对 SHA-256 后才安装。再运行一次就会更新到最新版本。

| 系统 | 默认位置 | 要求 |
|---|---|---|
| macOS、Linux | `~/.local/bin/dcl` | Linux 需要 glibc 2.35 或更高版本（如 Ubuntu 22.04、Debian 12），以及 `libasound2` 和 `libxdo3` |
| Windows | `%LOCALAPPDATA%\Programs\dcl\dcl.exe` | 脚本会把目录加入用户的 `PATH`，新开的终端生效 |

在 macOS 和 Linux 上可以指定版本和目录：

```bash
curl -fsSL https://deepseek-code.dev/install.sh | DCL_VERSION=v1.0.0 DCL_INSTALL_DIR=/opt/dcl sh
```

脚本提示目录不在 `PATH` 时，按提示添加。之后见[首次启动](./first-run.md)。其他系统和架构需要从源码构建。

## 从源码构建

以下从[应用源码](https://github.com/deepseek-code-dev/deepseek-code)构建独立的 `dcl`，不需要启动 Desktop。请在含 `Cargo.toml` 的应用仓库根目录执行，不是在文档仓库里执行。

### 环境要求

- Rust 稳定版工具链（`cargo`、`rustc`）。
- 构建[本地语音识别](./voice.md)需要 C++ 编译器、CMake 和 libclang。模型在首次配置时下载，不随编译下载。
- Linux 需要 C/C++ 编译和链接工具以及系统开发库（Debian/Ubuntu 包名）：
  - `pkg-config`。
  - `libasound2-dev`：`dcl voice` 的麦克风采集（`cpal`）。
  - `libxdo-dev`：引擎的计算机操作能力（`enigo`）。
- Windows 使用 MSVC 工具链时需要 Visual Studio 的 C++ 构建工具；macOS 需要 Xcode 命令行工具。
- 只构建 CLI 不需要 Node.js；[构建 Desktop](../desktop/guide/quick-start.md)、运行部分插件或 MCP 服务才需要。

在 Debian 或 Ubuntu 上，构建前执行：

```bash
sudo apt install build-essential cmake libclang-dev pkg-config libasound2-dev libxdo-dev
```

### 构建

```bash
cargo build --locked -p deepseek-code-cli          # 调试版：target/debug/dcl
cargo build --locked --release -p deepseek-code-cli # 发布版：target/release/dcl
./target/debug/dcl --version
```

Windows PowerShell 构建并检查发布版：

```powershell
cargo build --locked --release -p deepseek-code-cli
.\target\release\dcl.exe --version
```

默认产物在仓库的 `target/release/`。将该目录加入 `PATH` 或把可执行文件复制到已有的程序目录，再运行 `dcl --info`。下一步见[首次启动](./first-run.md)。

## macOS：安装或原子升级 CLI

构建发布版后，在应用仓库根目录执行。若 `/usr/local/bin` 已存在且可写，去掉下面的 `sudo`。先在目标目录写入临时文件，核对内容后再原子改名；前面的步骤失败就不会替换旧版。这里只更新 CLI，不需要重装 Computer Use Helper。

```bash
(
  set -e
  src=target/release/dcl
  dst=/usr/local/bin/dcl
  test -x "$src"
  sudo mkdir -p /usr/local/bin
  test ! -d "$dst"
  tmp=$(sudo mktemp /usr/local/bin/.dcl.XXXXXXXX)
  sudo install -m 0755 "$src" "$tmp"
  cmp "$src" "$tmp"
  sudo mv -f "$tmp" "$dst"
  actual=$(command -v dcl)
  echo "$actual"
  test "$actual" = "$dst"
  shasum -a 256 "$src" "$actual"
)
```

确认输出路径为 `/usr/local/bin/dcl` 且两行 SHA-256 相同；仅凭版本号相同不能确认升级。路径不对时先检查别名和 `PATH` 顺序。

替换文件不会更新已运行的进程。在原交互终端输入 `/restart`，按原路径重启并恢复会话；需要自动继续一次时用 `/restart --continue`。普通 `dcl --resume` 只恢复会话，不触发下面的 worker 升级检查。

在 macOS 上，显式重启只检查本会话由同一安装路径启动的常驻 worker，不接管 Desktop 或其他路径的 worker，也不会因重启而创建原本不存在的 worker。新终端进程比较自身与 worker 监督进程、引擎进程实际加载的 Mach-O 构建 UUID。两者都一致就复用；不一致时，确认空闲后才替换，再核验新进程并恢复供应商绑定。

已接收或正在执行的回合、未结束的受管任务或后台 Hook、仅在旧进程内有效的 Bash 或编辑授权都会阻止替换。若无法确认进程身份、供应商绑定或升级结果，终端提示 `Worker upgrade not confirmed`，不会提交自动继续。用 `/tasks` 检查任务，按提示处理授权，空闲后再试 `/restart`。

## 没有 root 权限时的 Linux 构建

如果系统缺少上面的 `-dev` 包而又无法使用 `sudo`，可以只下载包并解压到用户目录，再让 `pkg-config` 和链接器指向那里：

```bash
sysroot=$(mktemp -d)
(cd "$sysroot" && apt-get download libasound2-dev libxdo-dev) || exit 1
for d in "$sysroot"/*.deb; do dpkg -x "$d" "$sysroot" || exit 1; done

# -dev 包里的 .so 是相对符号链接，改为指向系统已安装的运行库
arch=$(dpkg-architecture -qDEB_HOST_MULTIARCH)
L="$sysroot/usr/lib/$arch"
ln -sfn "/usr/lib/$arch/libasound.so.2" "$L/libasound.so"
ln -sfn "/usr/lib/$arch/libxdo.so.3" "$L/libxdo.so"

export PKG_CONFIG_PATH="$L/pkgconfig"
export PKG_CONFIG_SYSROOT_DIR="$sysroot"
export RUSTFLAGS="-L $L"
```

前提是 `dpkg-architecture`、`pkg-config` 和上述路径中的运行库已经安装。解压目录只供当前终端构建使用，回到上面的构建步骤即可。

如果 `/usr/local/cargo` 等共享 `CARGO_HOME` 对当前用户只读（报错 `failed to create directory .../registry/cache ... Permission denied`），改用用户自己的目录，并复制镜像源配置：

```bash
mkdir -p "$HOME/.cargo"
cp -n /usr/local/cargo/config.toml "$HOME/.cargo/"
export CARGO_HOME="$HOME/.cargo"
```

## 可选：运行源码测试

```bash
cargo test --locked -p deepseek-code-cli
cargo test --locked -p deepseek-code-core --lib --tests
```
