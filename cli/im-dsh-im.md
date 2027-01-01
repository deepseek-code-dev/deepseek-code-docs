# 通过 `dsh-im` 扩展其余渠道

只想用 Discord 收发消息或转写通话？请用[内置 Discord](./im.md#discord)，不需要 `dsh-im`。本文只介绍可选的外部适配器。它的权限、白名单和线程行为与内置渠道不同，不要让两者同时监听同一个机器人。

[微信、飞书、Lark、钉钉、Telegram、Slack、Discord、QQ 和 HuLa](./im.md) 可用内置渠道。需要 WhatsApp（Baileys）、Matrix、iMessage、企业微信、企业微信应用或 Email 时，可使用 [litongjava/dsh-im](https://github.com/litongjava/dsh-im) 的 `deepseek-code` 后端。此时同时运行 `dc-server` 和 `dsh-im`：前者负责会话、模型和工具，后者收发消息。不需要启动交互式 `dcl`，也不需要把 `dc-server` 暴露到公网。以下用 Discord 举例，另附 QQ 独立启动方法。

## 1. 准备适配器，选择启动方式

这些脚本不随 `dcl` 安装。准备 Node.js **22.19 或更新版本**、npm 和 Git。已有本地仓库时，进入仓库根目录运行 `npm ci`，跳过克隆。

```bash
git clone https://github.com/litongjava/dsh-im.git
cd dsh-im
npm ci
```

| 入口 | 用途 | 是否持续监听 Discord |
|---|---|---|
| `bin/dsh-im-standalone.mjs --check` | 检查 `dc-server` 连接、工作区和模型列表 | 否，去掉 `--check` 也不会启动渠道 |
| DSH 插件 | 由 DeepSeek Harness（DSH）加载插件，在设置页绑定机器人 | 是，需保持宿主运行 |
| `bin/dsh-im-discord-standalone.mjs` | 直接启动 Discord 渠道，不需要 DSH | 是，需保持 Node.js 进程运行 |

[litongjava/dsh-im 的 `e17c471d` 版本](https://github.com/litongjava/dsh-im/tree/e17c471d7efdaf6d0b224e9dca42966b9b1cd96c) 包含后端适配器、连接检查脚本和 QQ 启动器，**不包含下文的 Discord 独立启动器**。它是本地新增的脚本。新克隆该版本请用方式 A；仅在 `bin/` 下已有该脚本时选方式 B。不要同时用两种方式监听同一个机器人。

两种方式都通过 `src/backends/create-harness-connection.mjs` 创建连接，复用 `src/backends/deepseek-code-api-proxy.mjs`。后者把渠道的会话调用转换成 `dc-server` 的 HTTP 请求，并解析返回的事件流。它不是需要单独启动的服务。

## 2. 启动服务器并检查连接

**终端一**：准备好[独立服务器](../desktop/guide/web-and-mobile.md#启动服务器)，确认对应数据目录已配置可用模型。只用 API 时不需要网页文件：

```bash
dc-server --port 30085 --no-web
```

默认只监听 `127.0.0.1:30085`。保持进程运行；已启动的实例可以直接复用。首次启动可能打印[服务器所有者的访问令牌](../desktop/guide/accounts.md#访问令牌)，不要分享启动日志。

**终端二**：在 `dsh-im` 根目录设置连接参数。若自定义了 `DEEPSEEK_CODE_DATA_DIR`，两个终端应使用相同的值。若服务器用了 `--token-file`，把下面的 `dc-server --print-token` 换成 `dc-server --token-file "/path/to/server-token" --print-token`，用启动时的同一文件。这个命令读取本地文件，不是向运行中的服务查询；路径写错可能生成另一枚令牌。

Linux / macOS（Bash）：

```bash
export DCD_BASE_URL=http://127.0.0.1:30085
export DCD_AUTH_TOKEN="$(dc-server --print-token)"
node bin/dsh-im-standalone.mjs --check
```

Windows PowerShell：

```powershell
$env:DCD_BASE_URL = "http://127.0.0.1:30085"
$env:DCD_AUTH_TOKEN = (dc-server --print-token)
node bin/dsh-im-standalone.mjs --check
```

看到 `Connected to deepseek-code`、`Workspaces` 和 `Model groups` 后进程退出是正常的。**这只表示后端可达，不会创建聊天，也不验证模型能否回答或 Discord 能否收发消息。**

![运行 --check 后终端显示已连接到 deepseek-code，列出 1 个工作区、0 个模型组](../assets/im/discord/check.png)

如果模型组数量也为 0，先检查 `dc-server` 所用数据目录中的模型配置。下文在终端二启动所选渠道，让它继承环境变量。`DCD_AUTH_TOKEN` 只用于访问 `dc-server`，不能拿它登录 Discord，也不要把 Discord Bot Token 填到这里。

## 3. 接入 Discord

以下适配器会尝试自行创建公开线程。要在已有线程用 `@机器人 join` 转写通话，请改用[内置渠道的邀请权限和登录步骤](./im.md#discord)，不要照搬下图的权限。

### 配置机器人

在 [Discord Developer Portal](https://discord.com/developers/applications) 的 **Applications** 页面选择已有应用，或点击 **New Application** 新建应用。

![Discord 开发者门户的 Applications 页面和 New Application 按钮](../assets/im/discord/portal.png)

新建时，在 **Create a new app** 对话框中输入应用名（例如 `DSH Demo`）。请本人阅读条款，同意后再勾选确认并点击 **Create**。

![Create a new app 对话框，应用名为 DSH Demo，下方有条款确认框和 Create 按钮](../assets/im/discord/new-application.png)

1. 个人私测时，先在 **Installation → Install Link** 选择 **None** 并保存，再到 **Bot** 关闭 **Public Bot**，只允许应用所有者安装。不要为安装机器人而开启公开访问。
2. 在 **Bot → Privileged Gateway Intents** 打开 **Message Content Intent**，保存设置。若 Discord 要求审核，先取得批准。
3. 在 **OAuth2 → URL Generator** 的 **Scopes** 中勾选 `bot`。在 **Bot Permissions** 中只选下图五项：**View Channels**、**Send Messages**、**Send Messages in Threads**、**Create Public Threads** 和 **Read Message History**。不需要 **Administrator**。
4. 用应用所有者账号打开生成的授权链接，选择自己的测试服务器，点击 **Continue**。核对应用名、服务器名和五项权限，确认无误后点击 **Authorize**。这一步不需要改回公开安装链接。

![Discord 安装授权页：将 DSH Demo 加入 DSH Demo Private Test，已勾选查看频道、发消息、在线程中发消息、创建公开线程和读取消息历史，底部为 Back 和 Authorize 按钮](../assets/im/discord/authorize.png)

安装后，在目标频道核对机器人的实际权限。服务器角色和频道权限覆盖可能影响授权结果。状态表情还需要 **Add Reactions**，发送附件需要 **Attach Files**。

连接时使用 **Bot** 页的 **Bot Token**，不是用户密码、用户令牌、`dc-server` 访问令牌、Application ID 或 Client Secret。令牌生成时只显示一次，请立即存入密码管理器，不要发到聊天或写进仓库。

已有可用令牌就直接使用，无需重置。首次取用时若只有 **Reset Token** 入口，或令牌已遗失、泄露，可在此生成新令牌。重置可能要求本人完成多因素验证；成功后旧令牌立即失效，使用它的程序都要更新令牌。

::: warning 先限制谁能触发任务
本地 Discord 独立启动器没有配置发送者白名单，也不读取 `dcl im` 的 `allowed_senders`。能私信机器人或在可见频道触发它的人，可能以服务器所有者的权限使用模型和工具。同一线程的参与者共享会话。只在可信环境使用，限制频道和私信访问；`--workspace` 指定项目目录，不是安全沙箱。
:::

### 方式 A：由 DSH Web 加载插件

需要已安装的 `dsh` 和兼容的 pnpm。在**未设置令牌的终端**进入 `litongjava/dsh-im` 根目录，从源码重新构建并把当前目录安装到 Web 配置中。这样宿主加载的才是带 `deepseek-code` 适配器的插件，而不是上游 npm 包。

```bash
npm run build:full
dsh plugin --profile web add --save-exact "$PWD"
```

回到终端二，停止旧的 `dsh web` 后，用以下环境启动宿主：

```bash
export DSH_IM_BACKEND=deepseek-code
dsh web
```

PowerShell 用 `$env:DSH_IM_BACKEND = "deepseek-code"`，再运行 `dsh web`。

刷新页面，打开 **设置 → IM机器人 → Discord → 手动接入**。列表为空时也可以点击 **填写 Bot Token**。

![Discord 手动接入页面，机器人列表为空，显示「填写 Bot Token」入口](../assets/im/discord/manual.png)

输入 **Discord Bot Token**，点击 **绑定并连接**。输入框为空时，按钮不可用。

![Discord Bot Token 输入框为空，「绑定并连接」按钮处于禁用状态](../assets/im/discord/bind.png)

绑定后选择工作区和模型。绑定成功不代表消息收发正常，请按下文「分步验证收发」测试。

`DSH_IM_BACKEND` 影响这个宿主中使用同一后端选择逻辑的渠道，不只影响 Discord。渠道配置中的 `backend: 'deepseek-code'` 优先于环境变量；两者都未设置时默认使用 `dsh`。修改变量后要重启宿主，单独运行 `--check` 不会切换后端。

### 方式 B：使用已有的 Discord 独立启动器

仅当本地有 `bin/dsh-im-discord-standalone.mjs` 时使用。它直接选择 `deepseek-code`，不需要 `DSH_IM_BACKEND`。把示例路径换成 `dc-server` 上已存在、已信任的项目目录，优先使用项目登记的绝对路径。

Linux / macOS（Bash，输入令牌时不回显）：

```bash
read -r -s -p 'Discord Bot Token: ' DISCORD_BOT_TOKEN
printf '\n'
export DISCORD_BOT_TOKEN
node bin/dsh-im-discord-standalone.mjs --workspace "/path/to/project"
```

Windows PowerShell：

```powershell
$secret = Read-Host "Discord Bot Token" -AsSecureString
$env:DISCORD_BOT_TOKEN = [System.Net.NetworkCredential]::new('', $secret).Password
node bin/dsh-im-discord-standalone.mjs --workspace "D:\projects\demo"
```

- 不传 `--workspace` 时使用当前工作目录，在仓库根目录启动就会选中 `dsh-im` 本身。默认模型可用 `DCD_DEFAULT_MODEL` 指定，`--model` 优先。两者都未指定且会话未选模型时，适配器尝试使用模型列表的第一项，取不到时回退到 `deepseek-chat`。
- `--url`、`--token`、`--bot-token` 分别覆盖 `DCD_BASE_URL`、`DCD_AUTH_TOKEN`、`DISCORD_BOT_TOKEN`。示例不把令牌放进命令行参数。环境变量仍会传给子进程，请在可信终端操作。
- `Discord runtime ready: true` 表示已连接 Gateway，不代表模型已回复。按 Ctrl+C 断开，`dc-server` 不会随之停止。退出后关闭终端或清除令牌环境变量。

### 分步验证收发

如果提及列表里有同名角色，在服务器成员列表中右键点击带 **APP** 标记的目标机器人，选择 **Mention**（提及），不要选角色或手打名称。

1. **检查状态。** 私信机器人发送纯文本 `/status`。若客户端拦截斜杠命令，可在测试频道发送 `@机器人 /status`。它检查后端与当前绑定，不调用模型。回复里的「DeepSeek Harness」是固定文案，不能据此判断当前用了哪个后端。
2. **验证回答。** 在服务器文字或公告频道中 @ 机器人提问，例如「只回复蓝莓」。机器人会尝试从这条消息创建线程（Thread）。进入该线程查看本次问题的最终答案，不能把 Gateway 就绪、创建线程或「处理中」当作回答成功。
3. **验证会话复用。** 在该机器人创建的同一线程里，不用 @，直接问「上轮让你回复的词是什么？」并核对答案。在其他人创建的线程里仍要 @ 机器人。

创建线程明确失败时，机器人可能退回原频道并提示。结果不确定时，先检查原消息下是否已有线程，不要重复提交任务。

## 4. 一条 Discord 消息如何往返

```text
Discord Gateway ── WebSocket：MESSAGE_CREATE ──→ dsh-im
dsh-im          ── HTTP：POST /api/chat ──────→ dc-server
dsh-im          ←─ 同一请求的 SSE 响应 ───────── dc-server
dsh-im          ── HTTPS：创建或编辑消息 ──────→ Discord REST API
```

1. **接收和路由。** `DiscordRuntime` 用 Bot Token 访问 Discord REST API，向 `users/@me` 查询机器人身份，向 `gateway/bot` 获取网关地址，再主动连接 Gateway v10。收到消息后按消息 ID 去重，忽略机器人消息，确定回复的私信、频道或线程。这条链路不使用 `dc-server` 的 IM Webhook。
2. **绑定会话。** `DiscordHarnessBridge` 按聊天类型和频道或线程 ID 查找会话。没有绑定时，`DiscordHarnessClient` 通过适配器查询 `GET /api/projects`，按工作区路径匹配项目；找不到时尝试 `POST /api/projects`，传入 `folders: [path]`。取得项目 ID 后，调用 `POST /api/projects/{id}/conversations` 创建 Code 会话。
3. **提交问题。** 适配器用服务器令牌设置 `Authorization: Bearer …` 和 `X-API-Key`。普通文字提问通过 `POST /api/chat` 发送 `conversation_id`、`messages` 和 `model`，有供应商信息时附带 `provider_id`。`session_origin.surface` 为 `dsh-im`；渠道和发送者等字段取决于上游是否提供，不能用它们代替访问控制。
4. **流式回复。** `dc-server` 在本次 HTTP 响应中通过 SSE（服务器发送事件）返回数据。适配器把 `content_block_delta` 转成正文增量，把 `tool_use_start`、`tool_use_done` 转成工具事件，收到 `message_stop` 后结束本轮。`dsh-im` 通过 Discord REST API 创建占位消息，合并更新后用 `PATCH` 编辑它，长回复分条发送。回复不走 Gateway，也不是 `dc-server` 直接调用 Discord。

Discord 线程还在，不代表后端还保留着历史。重启后要复用原会话，需同时保留独立启动器的绑定文件 `~/.dsh-im-standalone/discord_<机器人用户ID>-state.json` 和 `dc-server` 数据目录中的对应会话。更改 `--workspace` 不会搬迁已有会话。绑定文件还记录已处理的消息 ID，可能含待处理消息，请限制读取权限。

### 审批、问答和会话命令

生成中途需要交互时，适配器按请求 ID 把决定或答案交回原会话，不作为新问题发送。下表的 `{id}` 是 `dc-server` 会话 ID，不是 Discord 频道 ID。

| 事件或操作 | 适配器向 `dc-server` 发出的请求 |
|---|---|
| `tool_permission`：在 Discord 处理审批，按钮点击通过 Gateway 的 `INTERACTION_CREATE` 返回 | `POST /api/conversations/{id}/permission` |
| `ask_user`：按提示回答问题 | `POST /api/conversations/{id}/answer` |
| `/stop`：请求停止本聊天发起的当前任务 | `POST /api/conversations/{id}/stop-generation` |
| `/compact`：请求压缩已绑定会话的上下文 | `POST /api/conversations/{id}/compact` |

这里用的是 `dsh-im` 的文字命令。`/cancel` 用来取消私聊中尚未提交的批量输入，不是停止当前生成。

## 5. 可选：独立启动 QQ 渠道

只用 QQ 建议直接[扫码登录内置渠道](./im-qq.md)。要使用外部适配器，在第 2 步的终端二运行以下命令，不要同时让内置渠道监听同一个机器人。

```bash
node bin/dsh-im-qq-standalone.mjs --workspace "/path/to/project"
```

```powershell
node bin/dsh-im-qq-standalone.mjs --workspace "D:\projects\demo"
```

首次运行用手机 QQ 扫码。启动器把凭据保存在 `~/.dsh-im-standalone/qq-credentials.json`，与内置渠道分开；`--reset` 可重新绑定。看到 `QQ runtime ready: true` 后，发消息验证回复。`--workspace` 指定会话的项目目录。

## 6. 按症状排查

| 现象 | 先检查什么 |
|---|---|
| `--check` 连接失败或返回 401 | 确认端口、数据目录和 `--token-file` 一致。`DCD_BASE_URL` 不带 `/api`。用 `curl` 排查本机代理时可加 `--noproxy 127.0.0.1,localhost`。 |
| `--check` 通过，但 Discord 没反应 | 确认插件或独立启动器仍在运行。Gateway 关闭码 `4004` 先查 Bot Token，`4013`、`4014` 先查申请的 Intents 和 Message Content Intent 授权。若私信正常，检查频道权限、@ 对象和新线程。 |
| `/status` 正常，普通问题失败 | 用 `GET /api/providers/models` 核对模型 ID 和供应商配置。看到 `Select a project before sending messages in Code mode`、`workspaceId` 错误或 `INTERNAL_UNKNOWN` 时，检查 `GET /api/projects` 中的 `workspace_path`、目录信任状态和会话归属。必要时先在服务器上建好项目，再在新线程中验证。 |
| 消息停在处理中 | 查看原会话是否等待审批或问答。可用 `GET /api/conversations/{id}/messages` 核对历史；若服务器已有答案，检查 Discord 的发言、线程和编辑消息请求是否报错。 |
| 回答多选问题时 `/answer` 返回 HTTP 400 | 当前适配器把答案合并成字符串，原生引擎的多选请求要求按问题名提交答案。先核对请求格式，不要把它当作 Discord 登录失败。 |

临时设置 `DSH_IM_DEBUG=1` 后重启适配器可查看事件流。日志可能含会话文本和工具参数，不要公开日志、令牌或状态文件，排查后取消该变量。要分别检查适配器、Discord 和 QQ 渠道，在 `dsh-im` 根目录运行：

```bash
node --test test/deepseek-code-api-proxy.test.mjs
node --test test/channels/discord/discord.test.mjs
node --test test/channels/qq/*.test.mjs
```

适配器测试使用本机模拟服务器，Discord 测试使用模拟的 API 和 Gateway。这些测试不能替代真实机器人的收发验证。
