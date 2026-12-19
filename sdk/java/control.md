# 会话控制与选项

## 会话控制

`connect()` 发起初始化，`getServerInfo()` 读取返回的能力信息。普通模型回合中可查状态、切换权限模式、取消尚未交付的消息或中断。其余修改等 `ResultMessage` 后再发。控制请求失败或超时会抛出 `AgentException`，**不代表回合已停止**。

- `interrupt()`：中断正在运行的回合。
- `setPermissionMode(mode)`：枚举包括 `DEFAULT`（对应 `ask`）、`ACCEPT_EDITS`、`PLAN`、`BYPASS_PERMISSIONS`、`DONT_ASK`。要切到 dcl 的 `auto`，用 `client.control(JsonMaps.of("subtype", "set_permission_mode", "mode", "auto"))`，`JsonMaps` 来自 `nexus.io.agent.sdk.json`。
- `setModel(model)`：切换后续回合的模型，需要在空闲时调用。
- `setMaxThinkingTokens(n)`：设置思考预算，`null` 恢复默认，`0` 关闭。
- `mcpStatus()`、`mcpToggle(name, enabled)`、`mcpReconnect(name)`：MCP 服务器状态、启停和重连。
- `getContextUsage()`：上下文窗口用量。
- `getSettings()`、`applyFlagSettings(settings)`：读取合并后的设置；dcl 的会话级设置只接受 `model`、`effortLevel` 和嵌套的 `permissions.defaultMode`。
- `rewindFiles(uuid, dryRun)`：回退某条用户消息之后的文件改动，`query` 的返回值就是该消息的 uuid。
- `cancelQueuedMessage(uuid)`：取消尚未交付的排队消息，已交付或未找到时返回 `false`。
- `stopTask(id)`：停止后台任务。
- `reloadPlugins()`：在空闲时刷新当前连接的插件，返回 `commands`、`agents`、`plugins` 和 `mcpServers` 等字段。
- `control(request)`：传含 `subtype` 的请求体，SDK 生成外层信封和 ID。只可使用 [dcl 支持的控制请求](/cli/sdk#宿主可以发送的控制请求)。

安装或修改 dcl 的 MCP 服务、插件和技能后，可以在同一连接上发起下一轮请求。等当前回合返回 `ResultMessage` 后再调用 `mcpToggle()`、`mcpReconnect()` 或 `reloadPlugins()`；执行中请求变更会收到控制错误，Java 端抛出 `AgentException`。

使用 `interrupt()` 取消 dcl 回合后，可继续读取该轮的 `ResultMessage`，再发送下一轮。直接发送 `SIGINT` 时，空闲的 dcl 进程也可能退出，见 [stream-json 控制请求](/cli/sdk#宿主可以发送的控制请求)。

## 选项

`AgentOptions` 的方法可以链式调用：

- `cliPath(path)`：CLI 路径。省略时读取环境变量 `AGENT_CLI_PATH`。
- `cwd(directory)`、`addDir(directory)`：工作目录和额外目录，参数都是 `File`。
- `provider(id)`、`model(id)`：提供商和模型。
- `maxTurns(n)`、`maxRequests(n)`：每次提交最多运行几轮、最多请求模型几次，默认都不限。
- `systemPrompt(text)`、`appendSystemPrompt(text)`：替换或追加系统提示。`jsonSchema(schema)` 指定[结构化输出](/cli/structured-output)。
- `permissionMode(mode)`、`allowedTools(...)`、`disallowedTools(...)`：权限模式、预先允许和拒绝规则。`canUseTool(...)`、`hook(...)` 见[工具权限与 Hook](./permissions-hooks)。
- `mcpServer(...)`、`agent(...)` 注册[进程内工具和子代理](./tools-agents)。`elicitationHandler(...)` 处理 MCP 向用户索取信息的请求；未配置或返回 `null` 时回复 `cancel`。
- `controlTimeoutMillis(n)`：等待控制响应的时间，默认 60,000 毫秒，不限制整个模型回合。
- `includePartialMessages(true)`：接收增量事件 `StreamEvent`。
- `includeRawFrames(true)`：接收 `RawMessage`，例如 dcl 的 `request_attempt` 重连通知。
- `extraArg("flag", "value")`：传递 CLI 参数（不带前导 `--`），例如 `extraArg("api-format", "anthropic")`、`extraArg("data-dir", "/work/data")`。无值开关传 `null`。
- `env(name, value)`：为 CLI 进程设置环境变量，适合传入密钥。
- `stderr(consumer)`：接收 CLI 的标准错误输出，便于接入日志。
- `resume(sessionId)`、`continueConversation(true)`、`forkSession(true)`：恢复或分叉会话。
- `initializeField(name, value)`：向 `initialize` 请求添加字段，例如 `promptSuggestions`。

`ResultMessage.getStopReason()` 读取 CLI 提供的停止原因，`stop_reason` 为 `null` 或省略时返回 `null`。以 dcl 的 Chat Completions 请求为例，等待响应头超时导致本轮失败时，停止原因为 `error`。如果在收到内容后因正文读取超时而失败，可返回 `stream_error`，并在 `getResult()` 中保留部分回复。多轮会话可以继续发送下一条消息。超时与恢复的配置见[流式请求超时与重试](/cli/providers#流式请求超时与重试)。

协议细节见 [SDK 与 stream-json 协议](/cli/sdk)。
