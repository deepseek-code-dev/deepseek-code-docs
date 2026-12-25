# DCLite 概览

DCLite（命令名 `dclite`）是 DeepSeek Code 的轻量客户端，与 [Desktop](../desktop/guide/overview.md)（dcd）、[CLI](../cli/index.md)（dcl）并列。它只有一个约 1 MB 的可执行文件，模型只能使用一个工具：Bash。适合路由器、开发板、小内存服务器，以及只想用自然语言执行几条命令的场合。

## 选哪个客户端

| | Desktop（dcd） | CLI（dcl） | DCLite（dclite） |
|---|---|---|---|
| 界面 | 图形界面 | 终端 | 终端 |
| 适合 | 日常聊天、项目和知识库 | 编码、自动化和远程开发 | 小设备上的问答和排查 |
| 工具 | 完整工具、MCP、技能 | 完整工具、MCP、技能 | 只有 Bash |
| 会话 | 保存，可恢复 | 保存，可恢复 | 只在内存里，退出即丢弃 |
| 权限 | 权限模式与规则 | 权限模式、规则与沙箱 | 默认直接执行，`--ask` 逐条确认；没有沙箱 |
| 模型配置 | 界面中设置 | `/provider` | 只读同一份配置，或用环境变量 |

三者可以单独安装，互不依赖。DCLite 不启动 Desktop，也不调用 `dcl`。在同一台机器上，三者可共用[数据目录](../cli/data-directory.md)中的模型配置。

## 系统要求

- Linux，已在 x86_64 和 ARM64 上使用。其他系统没有验证。
- `/bin/bash` 和 `curl`。OpenWrt 自带的 `ash` 不能代替 Bash，可用 `opkg install bash curl` 安装；使用 `apk` 的新版固件执行 `apk add bash curl`。
- 访问 HTTPS 接口需要 CA 证书，OpenWrt 的软件包名是 `ca-bundle`。

## 安装

目前从[应用源码](https://github.com/deepseek-code-dev/deepseek-code)构建。在含 `Cargo.toml` 的仓库根目录执行：

```bash
cargo build --locked --profile lite -p deepseek-code-cli-lite
sudo install -m 755 target/lite/dclite /usr/local/bin/dclite
dclite --version
```

### ARM64 路由器和开发板 {#arm64}

在电脑上交叉编译静态版本，不需要设备上的 Rust 或 C 库：

```bash
rustup target add aarch64-unknown-linux-musl
CARGO_TARGET_AARCH64_UNKNOWN_LINUX_MUSL_LINKER=rust-lld \
  cargo build --locked --profile lite --target aarch64-unknown-linux-musl -p deepseek-code-cli-lite
```

先在设备上用 `uname -m` 确认是 `aarch64`，再复制过去。下面的 `router` 换成设备地址；先写临时文件再改名，传输中断也不会留下损坏的程序：

```bash
ssh root@router 'cat > /usr/bin/.dclite-new && chmod 755 /usr/bin/.dclite-new && mv /usr/bin/.dclite-new /usr/bin/dclite' \
  < target/aarch64-unknown-linux-musl/lite/dclite
ssh root@router 'dclite --version'
```

升级 OpenWrt 固件可能会移除它。要保留，把 `/usr/bin/dclite` 加入 `/etc/sysupgrade.conf`。

## 开始使用

以 DeepSeek 为例，在当前终端设置后启动：

```bash
export DC_BASE_URL=https://api.deepseek.com
export DC_MODEL=deepseek-v4-pro
read -rs -p 'API Key: ' DC_API_KEY; echo; export DC_API_KEY
dclite
```

密钥不会显示，也不会进入命令历史。其他供应商和长期保存的方法见[协议与供应商配置](./providers.md)。

::: warning 命令默认直接执行
DCLite 没有沙箱，命令以当前用户的权限运行。以 root 登录设备时，建议用 `dclite --ask` 逐条确认，见[执行与确认](./usage.md#approval)。
:::
