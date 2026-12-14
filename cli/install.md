# 安装与构建

以下从[应用源码](https://github.com/litongjava/deepseek-code)构建独立的 `dcl`，不需要启动 Desktop。请在含 `Cargo.toml` 的应用仓库根目录执行，不是在文档仓库里执行。

## 环境要求

- Rust 稳定版工具链（`cargo`、`rustc`）。
- Linux 需要 C/C++ 编译和链接工具以及系统开发库（Debian/Ubuntu 包名）：
  - `pkg-config`。
  - `libasound2-dev`：`dcl voice` 的麦克风采集（`cpal`）。
  - `libxdo-dev`：引擎的计算机操作能力（`enigo`）。
- Windows 使用 MSVC 工具链时需要 Visual Studio 的 C++ 构建工具；macOS 需要 Xcode 命令行工具。
- 只构建 CLI 不需要 Node.js；[构建 Desktop](../desktop/guide/quick-start.md)、运行部分插件或 MCP 服务才需要。

在 Debian 或 Ubuntu 上，构建前执行：

```bash
sudo apt install build-essential pkg-config libasound2-dev libxdo-dev
```

## 构建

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

已从该路径启动的交互 CLI 仍运行旧程序。在其输入框输入 `/restart --continue`，按原启动路径重启、恢复会话并自动继续一次。只恢复、不继续任务用 `/restart`。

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
