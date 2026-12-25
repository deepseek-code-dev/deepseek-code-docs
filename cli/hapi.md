# 用手机远程控制 dcl（HAPI）

DeepSeek Code 命令行工具（CLI，`dcl`）可以直接运行在电脑上，由 HAPI 把同一个会话暴露到 Web 和手机：发一句话，电脑上的 dcl 去读代码、跑命令、改文件，手机上实时看到过程，需要确认的操作在手机上审批。电脑关机或断网后，会话就不可用。

HAPI 是独立项目，不属于 DeepSeek Code。本文描述的是 HAPI 的一个 fork（`litongjava/hapi`）新增的 DeepSeek Code 集成：**这个功能没有进入上游 `tiann/hapi`**，上游发行版没有 `hapi dcl`。要使用本文的功能，必须自行构建并安装这个 fork；只用上游安装包时，本文内容不适用。

另一种手机远程方式是第三方项目 ds-harness-remote，见[用手机远程使用 dcl](./remote-phone.md)。两种方式的区别见[远程控制](./remote-control.md)。

## 它是怎么工作的

链路有三方：

- **你的电脑**：同时运行 HAPI 的 Hub（会话存储与 API）、Runner（在手机上创建会话用）和 dcl。命令执行和文件修改都发生在这台电脑上。
- **Hub 的访问入口**：手机通过 HTTPS 访问 Hub。最简方式是用 HAPI 自带的公网中继（`hapi hub --relay`），不需要公网 IP 或自建服务器；也可以用反向代理或隧道自建入口，见下文[限制](#限制)。
- **你的手机**：浏览器打开 Web 界面，或安装 HAPI 原生 App。手机不直接连接 dcl，只连接 Hub。

HAPI 启动 `dcl app-server` 子进程并走[共享 App Server 协议](./app-server.md)：每次 `hapi dcl` 启动一个私有的 dcl 引擎进程（Linux/macOS 用本机 Unix socket，Windows 用回环端口加令牌），终端、Web 和手机作为并发前端连接同一个引擎。模型和会话数据都来自 dcl 自己的数据目录（`DEEPSEEK_CODE_DATA_DIR`，默认 `~/.deepseek-code`），不需要安装 Codex，也不需要 DeepSeek Harness（`dsh`）。

## 准备

- 一台保持开机的电脑，能上网。
- 这台电脑上已[安装 dcl](./install.md) 并[配置好模型](./first-run.md)，终端里能正常对话。
- 一部能访问 Hub 的手机。
- fork 版 HAPI：按[安装文档](https://github.com/litongjava/hapi)自行构建安装，或从自己的 fork 分发。上游 npm 包没有 `hapi dcl`；配套客户端使用同一个 fork 构建的版本。

## 第 1 步：确认 dcl 能用

在电脑终端运行：

```bash
dcl --version
dcl app-server --help
```

第一条确认已安装；第二条应输出 app-server 服务说明。如果提示没有这个命令，说明 dcl 版本太旧，请更新。再用普通 `dcl` 会话确认模型已配置。

## 第 2 步：安装并启动 Hub 和 Runner

```bash
hapi hub --relay
```

首次运行会生成访问令牌并保存到 `~/.hapi/settings.json`，终端打印 Web 地址和两个二维码（Web 登录、原生 App 配对）。`--relay` 通过 HAPI 的公网中继提供 HTTPS 入口，电脑不需要公网 IP；连接问题可设 `HAPI_RELAY_FORCE_TCP=true` 改用 TCP。不想经过公网中继时，可以自建 HTTPS 反向代理或隧道，但必须支持 SSE 实时推送。

手机要创建新会话时，在同一个电脑上再运行：

```bash
hapi runner start
```

## 第 3 步：启动 dcl 会话

```bash
hapi dcl --permission-mode read-only --effort high
```

- 权限模式只有 `default`、`read-only`、`yolo` 三种。从 Codex 的 YOLO 习惯切过来时用 `default`，不会继承 Codex 的权限或服务层设置。`yolo` 跳过全部审批，只在可信目录使用。
- `--effort` 取值 `none`、`low`、`medium`、`high`、`xhigh`、`max`，对应 dcl 自己的思考强度。
- 会话出现在 Web 和手机上后，终端与手机共享同一个会话；终端里 `/history` 查看对话，`/exit` 脱离终端但会话保留。

恢复和继续：

```bash
hapi dcl resume <dcl-thread-id>   # 按 dcl 线程 ID 恢复
hapi resume <hapi-session-id>     # 按 HAPI 会话 ID 恢复
hapi resume                       # 交互选择这台电脑上的会话
```

## 第 4 步：在手机上使用

- **Web/PWA**：打开 Hub 终端打印的 Web 地址，或扫二维码，输入访问令牌。之后可在设置里添加 passkey。
- **原生 App（iOS/Android）**：安装后扫描配对二维码，或手动输入 **HTTPS** 的 Hub 地址和访问令牌。Android 拒绝明文 HTTP；iOS 手动输入默认 HTTPS，明文 HTTP 有警告且受系统网络策略限制。两端都建议统一用 HTTPS。

注意填 **Hub 地址**，不是官方 Web 前端地址。配对后新建会话时选择这台在线电脑、目录和 DeepSeek Code，即可发消息。

## 日常使用

- **审批**：需要确认的操作同时出现在终端和手机，哪边先回答以哪边为准。
- **继续输入**：运行中的回合可以追加消息（steer）；空闲会话直接发消息继续。
- **回到电脑**：在电脑上用 `hapi resume` 或直接 `dcl --resume <线程ID>`（同一数据目录），不要把同一个会话同时放进两个进程写入。
- **模型**：手机上可切换的模型来自电脑上 dcl 已配置的提供商。

## 限制

- **fork 专属**：功能来自 `litongjava/hapi` fork。官方 `app.hapi.run`、App Store / Google Play 的官方 App 是否兼容这个 fork 的 Hub，本文未验证；本文采用自建 Hub + 自编译客户端的路径。
- **电脑必须在线**：Hub、Runner 和 dcl 都运行在你的电脑上。电脑休眠或断网，手机会话即不可用。
- **两种“中继”不要混淆**：`hapi hub --relay` 是网络隧道，让手机找到你的 Hub；原生 App 的推送通知另走加密推送中继（默认 `https://push.hapi.run`），只转发密文通知。官方商店 App 无需在 Hub 上配置推送凭据；自建或自编译的 App 需要按 HAPI 文档自行配置。
- **推送不是必需**：收不到推送不影响会话功能，打开 App 或 Web 即可看到状态。

## 了解更多

- [远程控制](./remote-control.md)：dcl 自带的远程控制方式，含 Claude Code bridge、dcl 直连与 HAPI 的对比。
- [Codex 协议服务（dcl app-server）](./app-server.md)：HAPI 使用的协议子集和技术细节。
- [用手机远程使用 dcl](./remote-phone.md)：第三方 ds-harness-remote 方案。