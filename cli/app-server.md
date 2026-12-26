# Codex 协议服务（dcl app-server）

`dcl app-server` 在标准输入输出上实现 `codex app-server` 的一组 JSON-RPC 方法。客户端可新建和恢复线程、发送消息、查看工具调用、审批和中断。接入前请按下方列表检查客户端需要的方法，不能假定全部 Codex 功能都可用。

例如 ds-harness-remote 的 CodeX 后端会执行 `<程序> app-server`，把它的 codex 命令配置为 `dcl` 即可，Remote 端不需要改动。从安装到在手机上使用的完整步骤见[用手机远程使用 dcl](./remote-phone.md)。

每个线程复用一个非交互 dcl 子进程，不必每轮重启 MCP 服务器；切换模型、思考强度、权限模式、沙箱或目录时换一个新进程，空闲 10 分钟后关闭。一个线程对应一个 dcl 会话，使用同一执行端和数据目录才能在 `dcl --resume` 和 Desktop 中查看。

需要标准 ACP 的编辑器请使用 [ACP 服务](./acp.md)。

## 启动

```bash
dcl app-server
```

客户端负责启动这个进程，每行一条 JSON 消息。与 Codex 相同，消息里没有 `jsonrpc` 字段。常用的启动参数放在 `app-server` 之前：

- `--data-dir <目录>`：使用指定的数据目录，默认与 dcl 相同。
- `--permission-mode <模式>`：所有回合固定使用这个权限模式，忽略客户端的审批策略。

逐行发送，等前一个请求成功再继续。把 `cwd` 换成已有绝对目录（Windows 例如 `C:/work/demo`），把 `THREAD_ID` 换成 `thread/start` 返回的 `result.thread.id`。

```jsonl
{"id":1,"method":"initialize","params":{"clientInfo":{"name":"example","version":"1"}}}
{"method":"initialized","params":{}}
{"id":2,"method":"thread/start","params":{"cwd":"/work/demo","approvalPolicy":"untrusted"}}
{"id":3,"method":"turn/start","params":{"threadId":"THREAD_ID","input":[{"type":"text","text":"总结 README"}]}}
```

## 支持的方法

- `initialize`，以及随后的 `initialized` 通知。
- `account/read`：不需要 OpenAI 登录，返回 `requiresOpenaiAuth: false`。模型凭据来自 dcl 自己的 provider 配置。
- `model/list`：列出已启用 provider 中已启用且未明确排除文本输入的模型，ID 形如 `provider::model`。`isDefault` 标出 dcl 的默认模型。`inputModalities` 是模型生效的[输入类型](./providers.md#输入类型)，未知时为 `null`，不代表 `turn/start` 接受同名内容块。`supportedReasoningEfforts` 只列该模型支持的思考强度，不能调整的模型为空列表；`defaultReasoningEffort` 是新线程的默认强度，已换算成该模型支持的级别，没有设置默认值时为 `default`。
- `permissionMode/list`：dcl 扩展方法，列出 `permissionMode` 可用的[权限模式](#mode)，每项含 `id`、`displayName`、`description` 和 `isDefault`。
- `project/list`、`project/create`：列出 dcl 项目的目录，以及已有会话所在、不属于任何项目的目录。新建项目会在 dcl 中创建同名项目并信任该目录，同一目录重复创建会返回已有的项目。
- `thread/start`、`thread/resume`、`thread/fork`：新建、恢复或复制线程。`thread/start` 立即在会话存储中创建一个空会话，之后读取会得到存在的线程和空的回合列表；第一个用户消息才产生回合记录。
- `thread/list`：按更新时间列出会话，支持 `cwd`、`archived`、`searchTerm`（按标题）、排序和分页。
- `thread/read`、`thread/turns/list`：读取线程和保存的回合。每条用户消息开始一个回合，回合 ID 是该用户消息的 ID。正在运行的回合使用实时的回合 ID。回放的思考和工具输出每条最多约 8 KiB，超出时保留开头和结尾并注明省略的字数；会话里保存的完整内容不变。
- `thread/name/set`、`thread/archive`、`thread/unarchive`、`thread/unsubscribe`、`thread/settings/update`。`thread/unsubscribe` 之后会收到 `thread/closed` 通知；有回合在运行时，回合结束后才发。
- `thread/goal/get`、`thread/goal/set`、`thread/goal/clear`：查看、设定或清除[目标](#目标)。
- `thread/queue/list`、`thread/queue/add`、`thread/queue/update`、`thread/queue/delete`、`thread/queue/reorder`、`thread/queue/start`：管理线程的待发输入队列，见[输入队列](#queue)。队列变化时发送 `thread/queue/changed` 通知。
- `turn/start`：同一线程一次只运行一个回合。响应中的 `turn.id` 只表示已开始，最终状态看 `turn/completed`。`input` 数组支持 `text.text`、`image.url`（内嵌 Base64 data URL）、`localImage.path`（服务端本机 PNG、JPEG、GIF、WebP）、`mention.path`（转成 `@路径`）和 `skill.name`（转成 `/名称`）。
- `turn/steer`：向正在运行的回合追加 `input`。可带 `expectedTurnId`，与活动回合不符时拒绝。返回 `turnId`。
- `turn/interrupt`：按 `threadId` 中断当前回合，不校验 `turnId`。回合记为已中断，用户消息保留，线程可继续使用。不要重发过期的中断请求。

`turn/start` 和 `turn/steer` 都会检查整组图片。网络 URL、无效的内嵌数据、读不到或扩展名不支持的本地图片都会使整次请求返回 `-32600`，同一条消息的文字也不会提交。遇到不支持的输入类型（如 `audio`）时同样返回 `-32600`。请改用服务端可读的图片路径或内嵌数据，大小限制见 [SDK 输入](./sdk.md#宿主发送的消息)。

`thread/read` 默认不带回合，需传 `includeTurns: true`；`thread/resume` 和 `thread/fork` 可用 `excludeTurns: true` 跳过历史。线程和回合列表用 `limit`（默认 25，限制在 1–100）、字符串 `cursor` 和返回的 `nextCursor` 分页，`sortDirection: "asc"` 可从旧到新读取。

线程或回合请求可带 `model`、`effort`（或 `reasoningEffort`）、`approvalPolicy`、[`permissionMode`](#mode) 和沙箱设置。思考强度 `none` 对应 `off`，另有 `minimal`、`low`、`medium`、`high`、`xhigh`、`max`；模型不支持的级别会换成最接近的一档。传 `default` 换回 dcl 保存的默认强度。选择的强度随会话保存，服务重启后仍然有效。新线程没有指定强度时使用 dcl 保存的默认强度，之后修改默认值不影响已有线程。

## 监听地址 {#listen}

默认在标准输入输出上服务。`--listen` 可改为本地监听，供其他本机进程连接：

- `unix:///绝对路径`：私有目录中的 Unix socket（推荐）。
- `ws://127.0.0.1:端口`：回环 WebSocket。TCP/WebSocket 监听必须同时提供 `--ws-auth capability-token --ws-token-sha256 <十六进制 SHA-256>`，值为 Bearer 令牌的 SHA-256，不接受令牌原文，也不接受 `?token=` 查询参数。非回环地址、零端口和相对 socket 路径都会拒绝。

HAPI 用这个能力在每次 `hapi dcl` 启动时创建私有的 `dcl app-server` 引擎，见[用手机远程控制 dcl（HAPI）](./hapi.md)。

## 输入队列 {#queue}

队列按线程保存待发输入，支持 `thread/queue/list`、`add`、`update`、`delete`、`reorder` 和 `start`：

- 最多 100 条提交；并发修改用版本号和进程锁保护，开始执行前还有领取校验，旧版本的写回会被拒绝。
- 普通提交在回合领取前可以编辑；`turn/steer` 把消息直接送进正在运行的回合。
- 回合失败或被中断时，队列保序暂停，等处理后再继续；正常派发后该条提交出队。队列属于线程本身，`thread/fork` 不继承队列。
- 命令、fork 和可执行技能等提交开始执行后不再保证只执行一次，外部副作用需要自己设计幂等。

队列、会话 Git 信息和输入身份以 `app-server.*` 设置保存在该会话的 `session.db` 中；`dcl sessions restore-app-server` 可以按导出的档案恢复这些设置，见[数据目录](./data-directory.md)。

## 目标

目标与终端里的 `/goal` 是同一份数据：设定后 dcl 会一个回合接一个回合地做下去，直到检查认为目标已达成。

```json
{"id":4,"method":"thread/goal/set","params":{"threadId":"THREAD_ID","objective":"所有测试通过"}}
{"id":5,"method":"thread/goal/set","params":{"threadId":"THREAD_ID","status":"paused"}}
{"id":6,"method":"thread/goal/clear","params":{"threadId":"THREAD_ID"}}
```

- `objective` 为 1–4000 个字符。线程空闲时立即开始一个回合；有回合在运行时，等它结束后再按新目标检查。
- `status` 可设为 `paused` 或 `active`。暂停不会中断正在运行的回合，要停下还需调用 `turn/interrupt`；设回 `active` 会继续。没有目标时只传 `status` 会返回 `-32600`。
- 返回的 `status` 为 `active`、`paused`、`blocked`（需要你处理后才能继续）或 `complete`，并带 `tokensUsed` 和 `timeUsedSeconds`。不支持 `tokenBudget`。
- 回合被中断或失败、检查出错，或连续 8 次检查仍未达成时，目标自动暂停。给暂停的目标发一条新消息也会让它继续。
- 目标变化时发送 `thread/goal/updated`，清除后发送 `thread/goal/cleared`。自动开始的回合没有 `userMessage` 条目。

## 回合中的通知

- 线程操作另有 `thread/started`、`thread/name/updated`、`thread/settings/updated`、`thread/archived`、`thread/unarchived`。
- `turn/started`、`turn/completed`：回合开始和结束。结束状态为 `completed`、`interrupted` 或 `failed`。
- `thread/status/changed`：回合运行时为 `active`，等待审批时带 `waitingOnApproval`，结束后为 `idle`。
- `item/started`、`item/completed`：每个条目开始和完成。
- `item/agentMessage/delta`、`item/reasoning/textDelta`：回复正文和思考内容的增量。

dcl 的输出按以下方式转换为 Codex 条目：

- 回复正文为 `agentMessage`，思考内容为 `reasoning`；读取历史时，每次模型请求的思考单独成一条，排在它引出的工具调用之前。
- Bash 为 `commandExecution`，带输出和退出码。
- Edit、MultiEdit、Write、NotebookEdit、ApplyPatch 为 `fileChange`，带文件路径和改动内容。
- MCP 工具为 `mcpToolCall`，其他工具为 `dynamicToolCall`。

## 沙箱

客户端在 `thread/start`、`thread/resume` 或 `turn/start` 中设置的 `sandbox`（或 `sandboxPolicy`）按以下方式传给该会话的 dcl 子进程：

- `read-only`：以 `--sandbox read-only` 启动，命令只能写系统临时目录，dcl 的写文件工具一律拒绝；
- `danger-full-access`，或 `sandboxPolicy` 为 `externalSandbox`：以 `--sandbox danger-full-access` 启动，命令不进 dcl 的沙箱；
- `workspace-write`，或客户端没有设置：不传参数，按 dcl 自己的[沙箱设置](./sandbox.md)运行（默认就是 `workspace-write`）。客户端通常默认发送这个值，不显式传递，是为了在没有沙箱后端的平台（例如 Windows）上命令照常运行。

对象形式按 `sandboxPolicy.type` 映射模式，不会把 `writableRoots`、`networkAccess` 等字段逐项传给子进程。会话中途改变沙箱选择时，下一轮会启动新的子进程并恢复同一会话。

## 审批

客户端设置的审批策略按以下方式对应 dcl 的权限模式：

- `never`：使用 dcl 的 `bypass` 权限模式，工具不经确认直接执行，`workspace-write` 不额外限制写入目录。只读沙箱（`read-only`）配合 `never` 时，需要确认的工具会被拒绝。
- `on-request` 或未设置策略：使用 dcl 的 [`auto` 权限模式](./auto-mode.md)。普通文件读写、非危险命令、公网标准端口 HTTPS 通常直接放行；危险命令、受保护路径、本机或内网取页仍需审批。未配置分类器不代表所有未知调用都会转给客户端。
- 其他策略（例如 `untrusted`）：使用 `ask` 权限模式，需要确认的工具都会发给客户端审批。哪些工具需要确认，取决于 dcl 的[权限规则](./permissions.md)。

### 直接选择权限模式 {#mode}

`thread/start`、`thread/resume`、`thread/fork`、`thread/settings/update` 和 `turn/start` 都可以带 `permissionMode`，值为 `ask`、`accept-edits`、`plan`、`auto`、`dont-ask` 或 `bypass`：

```json
{"id":8,"method":"thread/settings/update","params":{"threadId":"THREAD_ID","permissionMode":"plan"}}
```

- 同一请求里 `permissionMode` 优先于 `approvalPolicy`。分开发送时以最后一次为准，所以只发 `approvalPolicy` 会取消之前选的模式。
- `thread/start`、`thread/resume`、`thread/fork` 的响应和 `thread/settings/updated` 通知都带 `permissionMode`，即实际生效的模式。计划获批后，它会变成批准时选定的模式。
- 未知的模式返回 `-32600`，设置不变。服务以 `--permission-mode` 启动时，`permissionMode/list` 只列这一个模式，选择其他模式也会返回 `-32600`。
- 选择的模式不写入会话。服务重启后恢复线程时要重新发送，否则按审批策略决定。

文件工具的审批请求为 `item/fileChange/requestApproval`，其他工具为 `item/commandExecution/requestApproval`。用原请求 `id` 回复，例如 `{"id":7,"result":{"decision":"accept"}}` 只允许这一次。`acceptForSession` 尝试添加会话规则：

- `WebFetch`：同一个网站；`WebFetchHttp` 单独按 `http_once` 或 `http_session` 授权；
- `Bash`、`PowerShell`、`Monitor`：完全相同的简单命令。含有管道、重定向、`;`、`&&`、`$`、括号或换行的命令只允许这一次，因为 dcl 的命令规则不匹配这类命令；含有 `*` 或 `\` 的命令也只允许这一次，因为它们在规则中有通配和转义含义；
- `Python`、`Node` 和文件修改（`Write`、`Edit`、`MultiEdit`、`NotebookEdit`、`ApplyPatch`）：只允许这一次。对文件工具整体放行会连带放行受保护路径（`.git`、shell 配置文件等）的修改，代码工具整类放行则等于允许任意代码，所以不这样做；在 `auto` 模式下普通文件修改本来就不需要确认；
- 其他工具（例如 MCP 工具）：同一个工具。

这些规则只对当前会话生效，不写入设置文件。回复 `decline` 时拒绝，条目状态为 `declined`。回复 `cancel` 时拒绝并中断回合。审批结束或回合先结束时，服务会发送 `serverRequest/resolved`。

## 在 Rust 程序里复用 ACP 和 app-server {#rust}

接入自己的引擎时，不必启动 `dcl` 子进程。[ACP 服务](./acp.md)用 `deepseek-code-acp`，Codex 兼容服务用 `deepseek-code-app-server`。两者都需要实现 `deepseek-code-headless` 的 `Engine`，再把引擎和 Tokio 输入、输出流传给 `serve(engine, options, input, output)`。

只写 app-server 客户端时，用 `deepseek-code-app-server-protocol` 即可。它提供消息类型、方法名和错误码，不依赖服务端或 Tokio。

在应用源码仓库根目录运行示例。前三条分别演示引擎、ACP 对话和 app-server 审批，最后一条测试客户端握手：

```sh
cargo run -p deepseek-code-headless --example engine
cargo run -p deepseek-code-acp --example embed_acp
cargo run -p deepseek-code-app-server --example embed_app_server
cargo test -p deepseek-code-app-server-protocol --example client
```

## 快速验证

应用源码仓库的 `scripts/app_server_smoke.py` 会请求模型，默认自动接受审批。建议先在测试项目中拒绝审批：

```bash
APP_DECLINE=1 APP_APPROVAL=untrusted python3 -u scripts/app_server_smoke.py dcl "$PWD" "用 Bash 执行 echo hi" "上一步结果如何？"
```

```powershell
$env:APP_DECLINE = '1'; $env:APP_APPROVAL = 'untrusted'
py -3 -u scripts/app_server_smoke.py dcl $PWD.Path "用 Bash 执行 echo hi" "上一步结果如何？"
```

脚本在同一线程中依次执行每条消息，自动接受审批，然后列出该目录的线程，重启服务并恢复线程，打印保存的回合。设置 `APP_DECLINE=1` 改为拒绝审批。设置 `APP_INTERRUPT=8` 会在最后一个回合开始 8 秒后中断它。`APP_APPROVAL` 设置线程的审批策略，默认为 `on-request`。`DCL_APP_ARGS` 用于传入额外的 dcl 参数，例如 `--data-dir`。
