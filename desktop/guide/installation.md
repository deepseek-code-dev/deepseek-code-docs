# 安装客户端

## 下载

从[官网](https://deepseek-code.dev/)或 [GitHub Releases](https://github.com/deepseek-code-dev/deepseek-code/releases/latest) 下载：

| 系统 | 文件 |
|---|---|
| Windows x64 | `dcd-windows-x64-setup.exe` 或 `dcd-windows-x64.msi` |
| macOS，Apple 芯片 | `dcd-macos-arm64.dmg` |
| Linux x64 | `dcd-linux-x64.deb`、`dcd-linux-x64.rpm` 或 `dcd-linux-x64.AppImage` |

同一页的 `SHA256SUMS` 可以核对下载的文件。使用安装包不需要 Node.js 或 Rust。其他系统和架构看[从源码运行](./quick-start.md)。

## 安装

- **Windows**：运行安装程序。安装包还没有代码签名，SmartScreen 可能会提醒。桌面窗口需要 WebView2 Runtime。
- **macOS**：把 `dcd` 拖进“应用程序”。应用还没有经过 Apple 公证，第一次打开前在终端运行 `xattr -cr /Applications/dcd.app`。
- **Linux**：用系统的包管理器安装，例如 `sudo apt install ./dcd-linux-x64.deb`。AppImage 需要先加上执行权限。

使用 Git 时另外安装 Git。默认的[模型命令 Shell](../configuration/preferences.md#shell-与-bash-路径)是内置 `brush`，Windows 上不要求先装 Git Bash。

启动客户端后直接进入工作台，无需先选主题、运行模式或工作目录。

## 验收安装

Windows 客户端默认以最大化窗口启动，保留任务栏和窗口控制。可用右上角还原按钮或双击标题栏切回普通窗口；最大化不等于全屏。

窗口能打开，说明桌面运行环境基本就绪。准备好模型凭据或服务器账号，按[首次使用](./usage.md)检查模型、对话和会话切换。

窗口空白时检查 WebView2 和日志。窗口正常但聊天失败时，优先排查模型配置和网络，不必立即重新安装。

## 更新与卸载

更新前备份本地数据，再下载并安装新版本。Desktop 默认不连接任何更新地址；检查更新会提示没有配置更新服务器。

自行部署更新服务时，启动 `dcd` 前设置环境变量 `DEEPSEEK_CODE_UPDATE_URL`，填**基础地址**，应用会追加 `/manifest.json`。下载只接受清单中给出的 `download_url`，清单还必须给出这个安装包的签名（`signature`），下载后用程序内置的公钥校验，不通过则删除。只想检查某份清单时，用[服务与团队](../configuration/services.md#插件、mcp-与诊断)中的**检查此更新源**，那里填完整地址。

卸载客户端与删除用户数据是两件事，不要假定卸载会清空数据。备份和迁移见[数据维护](../maintenance/data.md)。
