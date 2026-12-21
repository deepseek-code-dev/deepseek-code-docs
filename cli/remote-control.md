# 远程控制

远程控制让你从另一台设备继续当前的交互会话：发送提示词、审批工具调用、中断任务、切换权限模式。有两种连接方式：

- **经过 Remote Control 服务**：主机主动连接兼容 Claude Code bridge 协议的服务，远程端使用服务方提供的客户端，见下文[连接](#连接)。
- **dcl 直连**：不需要中间服务，另一台机器上的 dcl 用主机地址、端口和令牌接管同一个终端界面，见[dcl 直连](#dcl-直连)。

两种方式下，命令执行和文件修改都发生在开启远程控制的这台机器上。

还有两种面向手机/Web 的入口，和上面两种的定位不同：

- **HAPI**：第三方平台，把电脑上的 dcl 会话暴露到 Web 和原生 App，会话历史由 HAPI 存储，见[用手机远程控制 dcl（HAPI）](./hapi.md)。
- **ds-harness-remote**：第三方平台，在手机上选择电脑上的工作区，由 `dcl app-server` 作为后端执行，见[用手机远程使用 dcl](./remote-phone.md)。

区别：上面两种接管的是同一个 dcl 终端会话；HAPI 和 ds-harness-remote 则在电脑上新建由平台管理的会话，终端与手机共享同一对话。

## 连接

服务要支持环境注册、会话创建、任务租约和心跳、WebSocket 连接及控制消息。模型 API、普通聊天网页或单独的 WebSocket 服务都不能替代它。请先向服务方确认客户端和登录方式，反向代理要支持 WebSocket。

除本机回环地址外，API 必须用 HTTPS，且启动 `dcl` 前要在环境变量 `CLAUDE_BRIDGE_OAUTH_TOKEN` 中提供该服务的令牌。它不是模型 API Key，dcl 不会读取 Anthropic 账号凭据。在交互模式中执行：

```text
/remote-control 我的会话 --server https://rc.example.com
```

- 地址优先级：`--server`、已保存的地址、`CLAUDE_BRIDGE_BASE_URL`。`--server URL --save` 会把地址写入数据目录的 `config/remote-control.json`，不保存令牌。
- `/remote-control server URL` 只保存地址；`/remote-control server` 查看，`/remote-control server clear` 清除。清除后仍可使用环境变量。
- 网页和 API 分开部署时，设置 `CLAUDE_BRIDGE_WEB_URL` 指向网页地址，否则链接默认使用 API 地址。
- `/rc` 是简写。

用远端客户端打开输出的链接。服务分配的会话 ID 不是本地会话 ID；看到链接时可能还在等待任务分配，用 `/remote-control status` 确认已连接。

```text
Remote Control active: https://rc.example.com/code/session_...
Remote Control connected.
```

### 启动时自动连接

和 Claude Code 一样，在[数据目录](./data-directory.md)的 `config/settings.json` 中设置：

```json
{ "remoteControlAtStartup": true }
```

之后每个交互会话启动时都会连接到已保存（`--save`）的服务端，效果和手动执行 `/remote-control` 一样。这一项只从用户设置读取，项目里提交的设置文件不能让会话连接到远程服务。连接失败时打印错误，会话照常继续。

## 连接期间

**远程发来的提示词**：在本地输入框空闲时执行，本地也会显示 `Remote prompt: ...`。

**消息同步**：只同步连接后新增的本地提示词和模型回复，不回填旧聊天；每一轮结束时发送一个 `result` 事件，失败或被中断的一轮标记为 `is_error: true`。

**工具审批**：需要审批的调用会同时在本地和远程请求确认，哪一方先回答就以哪一方为准，另一方的提示随之取消。

**远程可以执行的操作**：
- 中断当前这一轮；
- 切换权限模式（`set_permission_mode`），本地会显示 `Remote Control set permission mode to ...`；
- 切换会话模型（`set_model`）。实际可用的按钮取决于客户端。

## 断开

`/remote-control status` 查看连接状态。再次执行 `/remote-control` 会显示连接地址，并询问是否断开：

```text
Disconnect Remote Control? [y/N] y
Remote Control disconnected.
```

也可以直接执行 `/remote-control disconnect`。正常断开时会尝试归档远程会话、注销环境。退出 dcl 或切换本地会话时也会断开。

### 服务连接排障

- 没有地址或提示未授权：按上述顺序核对 API 地址、进程继承的令牌和账号权限。
- 注册返回 404 或缺字段：确认服务支持 bridge 协议。只有网页链接 404 时，检查网页端是否提供 `/code/<session-id>` 和 `CLAUDE_BRIDGE_WEB_URL`。
- 长时间等待或重连：检查工作分配、网络、WebSocket 代理和租约心跳。确认主机上的 dcl 仍在运行；网络恢复不代表任务成功。

## dcl 直连

不需要 Remote Control 服务，也不需要 SSH。机器 B 看到并操作的是机器 A 上同一个 dcl 界面，A 上能用的功能在 B 上都能用：提示词、所有斜杠命令、审批菜单、快捷键、鼠标和粘贴。

**第一步：在机器 A 上开启监听**

```text
/remote-control listen
```

主机会显示监听地址、令牌和另一台机器要运行的命令。**默认监听所有 IPv4 网卡，只在可信网络开启**。建议用 `--host` 指定受控网络上的本机数字地址。

- 当前会话随即在 A 上以 `--resume` 继续，A 的本地终端照常使用，和 B 共用同一个输入框。
- 默认端口 `30086`，用 `--port PORT` 换端口。`--host` 需要数字地址，不接受主机名。
- 同时开启多个监听实例时，给每个实例指定不同端口，或使用 `--port 0` 让系统分配空闲端口。以启动时打印的地址为准；客户端必须填写该实际端口。
- 显式指定的端口已被占用时，启动会报错，不会静默改用另一个端口。
- 每次开启都会生成新的 token，只显示这一次，也不会写入磁盘。
- 防火墙需要放行这个 TCP 端口。

也可以直接从命令行启动监听会话。测试多个实例时，在不同终端分别运行，把占位符换成本机回环地址：

```bash
dcl --data-dir ./data-a --rc listen --host "回环数字地址" --port 0
dcl --data-dir ./data-b --rc listen --host "回环数字地址" --port 0
```

每个监听会话有自己的地址和令牌。回环地址只接受本机连接；跨设备使用时需要选择另一台设备可达的监听地址，并配置防火墙。

**第二步：在机器 B 上连接**

```bash
dcl remote-control connect "主机地址:30086"
```

按提示输入令牌。也可用 `DCL_REMOTE_CONTROL_TOKEN` 或 `--token` 传入，注意命令行参数可能留在历史中。省略端口时使用 `30086`。`dcl rc connect`、`dcl --rc connect` 都是简写。

连接后，B 先收到当前终端画面和仍在缓冲区的滚动历史（最多 10,000 行），不是完整的会话存档。之后两边同步显示。命令执行和文件修改发生在 A 上。

**断开与重连**

- 在 B 上按 `Ctrl+]` 断开。会话继续在 A 上运行，包括正在进行的任务；再次执行 `dcl remote-control connect` 即可回到同一个会话。
- 网络中断后可以直接重连：新的连接会替换掉旧的。
- 客户端连接和断开时，A 上会显示提示。
- 在 A 或 B 上执行 `/remote-control disconnect`，会停止监听并断开客户端，会话继续在 A 上运行；`/remote-control listen` 重新开启，会生成新的 token。
- `/remote-control status` 显示监听地址和当前客户端。
- 在任一端执行 `/exit` 会结束会话，B 会显示 `The session ended on the host.`。

**终端大小**：A 和 B 的终端大小不同时，界面按较小的一方显示。

**安全**

连接使用 Noise 协议（`Noise_NNpsk0_25519_ChaChaPoly_BLAKE2s`）加密，token 作为预共享密钥：token 不在网络上传输，token 错误时握手直接失败。同一时间只有一个客户端。拿到 token 的人可以在 A 上执行任意命令，请只通过可信渠道传递；不用时执行 `/remote-control disconnect`。

## 开发与测试

仓库里的模拟服务端只用于本机协议测试，没有生产网页客户端。下面不设令牌，在未设置 `CLAUDE_BRIDGE_OAUTH_TOKEN` 的本机终端测试：

```bash
cargo run -p deepseek-code-core --example remote_control_mock -- 38090
```

```text
/remote-control test --server http://localhost:38090
```

扮演远程客户端：

| 请求 | 作用 |
|---|---|
| `POST /mock/send` | 发送一个消息帧，例如用户提示词、审批结果、中断请求 |
| `GET /mock/state` | 查看 dcl 发来的全部事件 |
| `POST /mock/drop` | 断开所有客户端连接 |
| `POST /mock/fail` | 让接下来的若干次轮询失败，例如 `{"status":503,"count":2}` |

## Windows 开发 macOS 程序

远程构建、SSH 文件传输与 Mac 会话接入的完整步骤见[Windows 远程开发 macOS](./windows-macos-development.md)。
