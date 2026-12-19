# SDK 与 stream-json 协议

宿主程序以子进程启动 `dcl`，在 stdin/stdout 上逐行交换 JSON（NDJSON），可连续对话并处理工具审批、Hook 回调和宿主 MCP 工具。只想提交一次任务、单向读取事件时，用[非交互模式](./non-interactive.md)。接入其他 SDK 前，先核对下文支持的控制请求和字段。

Java 项目可以使用 [agent-cli-sdk](https://github.com/litongjava/deepseek-code-java-sdk)，见下文 [Java SDK](#java-sdk)。

## 启动

```bash
dcl --input-format stream-json --output-format stream-json --permission-mode ask --permission-prompt-tool stdio
```

先配置模型，即使只运行 `/help`，会话启动也可能因缺少凭据而失败。宿主需要持续读取 stdout，单独收集 stderr，不能等子进程退出才处理回调。先发 `initialize`，等同一 `request_id` 的响应，再发 `user`。每行发送后刷新管道。

- `--input-format stream-json` 要求 `--output-format stream-json`。
- `--include-partial-messages`：额外输出 `stream_event` 增量事件。
- `--replay-user-messages`：回显收到的每条用户消息（带 `uuid`）；回合进行中发送的消息在交付给模型时才回显，见下文“回合进行中发送的消息”。
- `--permission-prompt-tool stdio`：工具审批交给宿主（SDK 模式下默认如此，参数用于兼容）。
- 其它参数（`--model`、`--system-prompt`、`--allowedTools`、`--max-turns`、`--max-requests`、`--json-schema`、`--resume` 等）与非交互模式相同。

stdin 关闭后，`dcl` 处理完已排队的消息再退出。如果当前会话仍持有受管后台工作（`Bash(run_in_background: true)`、`Monitor` 或后台 `Agent`），即使上游已经关闭 `stdin`，`dcl` 也会继续在本地零请求等待，待任务完成后按 `<task-notification>` 自动运行通知回合、输出后续 `assistant`/`result` 帧，全部收尾后再退出；`Bash(detach: true)` 启动的非受管常驻服务不会阻塞退出。通知回合同样受 `--max-turns` 约束，并在执行期间继续响应 `interrupt`、`set_permission_mode` 与只读查询控制请求（`mcp_status`、`get_context_usage`、`get_settings`）。

## 宿主发送的消息

用户消息：

```json
{"type":"user","message":{"role":"user","content":"列出 src 下的文件"},"parent_tool_use_id":null,"uuid":"6f0c…"}
```

`content` 可以是非空字符串，或 1–64 个内容块组成的数组。单行输入最多 32 MiB，包含信封、Base64 和换行符。回合中待处理的用户消息（包括引导消息）合计最多 32 条，超限会报错，不是流量控制信号。

- `text` 用 `text` 字段；`image` 用 `source: {"type":"base64","media_type":"image/png","data":"…"}`，`image_url` 用 `image_url.url` 中的 Base64 data URL。只接收 PNG、JPEG、GIF、WebP，每张解码后最多 20 MiB（GIF 5 MiB），不下载远程 URL。
- 文本或代码文件用 `attachment`，要有 `fileName`、与解码字节数相等的 `size` 和内嵌 Base64 `source`（含 `media_type`），最多 5 MiB。传路径不能代替文件内容。
- `uuid` 可省略；若要撤销排队消息或回退文件，建议宿主自行生成并保存。`session_id` 省略、为空或为 `"default"` 时都视为当前会话；其他值须与当前会话一致，不能用它切换会话。

发送 [PDF、音频或视频](./file-mentions.md#media)时直接内嵌文件内容，不传下载链接。音视频每个解码后最多 16 MiB。下面每行是一条消息，把 `BASE64` 换成对应文件的编码：

```jsonl
{"type":"user","message":{"role":"user","content":[{"type":"text","text":"解读图表"},{"type":"input_file","filename":"report.pdf","file_data":"data:application/pdf;base64,BASE64"}]}}
{"type":"user","message":{"role":"user","content":[{"type":"text","text":"转写录音"},{"type":"input_audio","input_audio":{"format":"wav","data":"BASE64"}}]}}
{"type":"user","message":{"role":"user","content":[{"type":"text","text":"描述画面"},{"type":"video","source":{"type":"base64","media_type":"video/mp4","data":"BASE64"}}]}}
```

### 本地斜杠命令

SDK 的纯文本 `user` 消息和 `dcl -p` 支持下列内置命令。dcl 在本地解析命令，成功结果的 `num_turns` 和 `num_requests` 为 `0`。压缩本身仍会向会话的提供商发送压缩请求。

| 输入 | 用途 |
|---|---|
| `/compact [focus]` | 压缩当前会话，可在命令后写明摘要应保留什么 |
| `/help` | 查看命令目录 |
| `/alias` | 列出当前项目的别名及无效文件 |
| `/status` | 查看会话状态 |
| `/context` | 查看上下文用量 |
| `/cost`、`/cost local` | 查看本地费用统计 |
| `/history` | 读取当前会话的历史记录 |
| `/model`、`/model list` | 查看当前模型或列出可用模型 |
| `/im`、`/im status`、`/im 渠道` | 查看 IM 状态或对应渠道指南，不启动登录 |
| `/doctor skill`、`/skill-doctor` | 查看技能统计 |
| `/doctor experience`、`/experience-doctor` | 查看经验统计 |

例如，向已有历史的会话发送：

```json
{"type":"user","message":{"role":"user","content":"/compact 保留接口设计的决定"}}
```

手动压缩沿用 [CLI 的重试与摘要回退规则](./context-and-cost.md#responses-原生压缩)。成功时只提交一个压缩边界，SDK 收到带 `reason: "manual_compact"` 和 `boundary_id` 的 `context_reset`、完成提示 `compaction_notice`，最后收到一个 `result`。摘要生成失败时保留原历史，最后的 `result` 带有 `is_error: true`、`subtype: "error_during_execution"` 和说明原因的 `error`。

这些名称优先匹配内置命令。目录中的其他名称若与已安装、可由用户调用的技能同名，会按平常的技能流程执行；否则返回错误，例如 `/debug is not available in SDK mode`。未知的斜杠文本（如 `/foo`）以及含图片的用户帧仍进入普通模型回合。

`/alias`、`/status`、`/context`、`/cost` 和 `/history` 使用表中形式以外的参数时返回 `Unsupported arguments for a headless inspection command`。用 `/model` 尝试切换模型会收到 `Model changes require the set_model control request or the --model option`。

### 回合进行中的用户消息

上一轮还没结束时（工具正在运行、模型正在回答，或正在等待审批）再发送一条普通用户消息，`dcl` 不会打断当前工具。它把消息放进与交互式模式相同的持久队列，在下一个安全边界——当前工具批次全部结束、工具结果记录完成之后，发出下一次模型请求之前——交给模型。模型的下一轮请求同时包含工具结果和这条消息，并把它当作本轮的用户指示继续处理。

- 判断规则与交互式输入一致：纯文本会被引导；以 `/`、`!` 或 `# ` 开头的命令、控制帧、带初始 Hook 的消息、指定其它会话的消息和后台任务通知仍按下一轮处理。
- 多条消息按到达顺序交付，每条只交付一次。若本轮在没有下一个工具边界时结束（例如模型直接给出最终回答），尚未交付的消息作为下一轮的用户消息运行，既不丢失也不重复。
- 取消或中断本轮（`interrupt`）不会丢弃未交付的消息，它们在下一轮运行；`cancel_async_message` 只能取消尚未交付的引导消息，已经交给模型的返回 `cancelled: false`。
- 只有带文本的消息会被引导；`content` 仅为图片的消息仍按下一轮处理。等待工具审批或 Hook 回调时发送的消息同样排队，等审批结束后的工具边界再交付。
- 交付的消息写入会话记录，`--resume` 后的历史包含它，并且不会作为工具结果的附注重复保存。
- 交付时输出事件：`{"type":"queued_input","text":"…","content":"…","origin":"queue-input-<id>"}`。`origin` 是该持久队列项在交接时生成的标识。
- 使用 `--replay-user-messages` 时，引导消息在**交付时**（而不是收到时）以原始信封回显，`uuid` 为宿主发送时提供的值；交付前不会出现在 stdout。
- 宿主关闭 stdin 且本轮仍需要 Hook 或 MCP 回调时，排队中的引导消息与其它待处理消息一起丢弃，只返回一个错误 `result`。

### 控制请求和响应信封

```json
{"type":"control_request","request_id":"req_1","request":{"subtype":"initialize"}}
```

宿主可在 `initialize` 请求的子代理定义中预加载技能，例如在 `request.agents` 下指定 `{"coordinator":{"description":"分派任务","prompt":"为队员准备任务说明","skills":["task-template"]}}`。dcl 将技能正文放入该子代理的上下文。见 [Java 子代理配置](/sdk/java/tools-agents#子-agent-与结构化输出)。

`dcl` 用 `control_response` 回答：

```json
{"type":"control_response","response":{"subtype":"success","request_id":"req_1","response":{}}}
```

上面省略了内层结果。请求顶层 `request_id` 是非空字符串；响应在 `response.request_id` 回传它。失败看 `response.subtype: "error"` 和 `response.error`，不是顶层 `is_error`。

## dcl 输出的消息

- `system`（`subtype: init`）：每个进程一次，含 `session_id`、`cwd`、`model`、`tools`（含 MCP 与宿主 MCP 工具）、`mcp_servers`、`permissionMode`、`slash_commands`、`agents`。
- `assistant`：每个内容块一条，`message.content` 是包含 `text`、`thinking` 或 `tool_use` 块的数组；同一轮模型请求的块共享 `message.id`。
- `user`：除用户回显外，工具结果也走这个类型。用 `message.content[].type: "tool_result"` 区分，块的 `tool_use_id` 对应 `tool_use.id`；MCP 工具的结果可保留为内容块数组。
  dcl 的前台 `Bash` 事件保留原始结果文本，成功时通常是包含 `stdout`、`stderr`、`exit_code` 的 JSON 字符串；工具失败时也可能是带 `Error: ` 前缀的文本。长 Base64 在模型预览中折叠，stream-json 仍保留原始工具结果。用 `tool_use_id` 关联调用，用 `is_error` 判断调用是否报错。普通后台 Shell 的 `TaskGet` 返回快照，其中的 `output` 和 `result` 是精简文本；控制台任务的终态仍是 JSON 字符串。见 [Java 读取示例](/sdk/java/sessions#读取-shell-任务结果)。
- `stream_event`：仅在 `--include-partial-messages` 时输出，`event` 为 `message_start`、`content_block_start`、`content_block_delta`（`text_delta`、`thinking_delta`、`input_json_delta`）、`content_block_stop`、`message_delta`、`message_stop`。
- `notice`：媒体未能全部发送时，`message` 说明原因。提示不代表整轮失败，仍要读取 `result`。
- `result`：每轮一条，含 `subtype`（`success`、`error_max_requests`、`error_during_execution`）、`is_error`、`result`（本轮最后一次工具调用之后的回复文本；本轮没有工具调用或最后一段为空时是本轮全部文本）、`num_turns`（这次提交已运行的轮数）、`num_requests`（已请求模型的次数）、`duration_ms`、`total_cost_usd`（会话累计）、`usage`、`structured_output`，以及 `permission_denials`（本轮被规则、模式、Hook 或宿主拒绝的工具调用）。
- `prompt_suggestion`：`initialize` 打开 `promptSuggestions` 后，符合缓存条件时可在回合结束后发出。恢复会话时也可收到仍有效的建议，`suggestion` 是文本，`session_id` 是所属会话。
- `request_attempt`：请求尝试诊断，包含 `requestId` 和 `outcome`。`retry_wait` 表示正在等待常规重试，例如收到 HTTP 503 后等待重连，`requestId` 是同一请求各次常规尝试共用的 ID。`post_content_retry` 仅在[开启内容后超时恢复](./providers.md#流式请求超时与重试)时出现，表示即将重新请求当前尚未提交的模型步骤，`requestId` 是将被替换的原超时请求的 ID。两种通知都无需开启 `--include-partial-messages`，此时回合仍在进行。
- `checkpoint_role`：[Checkpoint](./orchestration.md#checkpoint) 会话中，接下来的模型调用由谁来做。`role` 为 `supervisor` 或 `operator`，每轮开始和每次切换时各发一次。
- `compaction_notice`：`message` 是可向用户显示的压缩提示。回合开始前达到压缩阈值、工具调用之间发生自动压缩，或请求超出上下文限制后压缩重试时，开始提示和完成报告各有自己的帧。宿主按收到的 `message` 显示一次；对应的 `context_reset` 带有 `reason: "auto_compact"` 和新边界 ID。自动压缩失败但下一次请求仍能发出时，宿主可显示警告并继续读取，直到本轮的 `result`。
- `context_reset`：上下文已重置，含 `session_id`、`boundary_id` 和 `reason`。自动压缩失败后继续使用原上下文时，无需等待此帧。
- `resource_alert`：内置宿主机资源监控在活动回合触发告警时发出，包含 `kind`（`cpu`、`memory` 或 `disk`）、`summary`（单行摘要）和 `details`（详细指标），同时会在下一个模型安全边界以 `<task-notification>` 告知模型。空闲会话不会发送该事件；配置与开关见[系统资源监控](./settings.md#系统资源监控)。

以 Chat Completions 为例，如果超时最终导致本轮失败，`result` 帧包含 `is_error: true` 和 `subtype: "error_during_execution"`。等待响应头超时时，dcl 返回 `stop_reason: "error"`。如果在收到内容后因正文读取超时而失败，dcl 可返回 `stop_reason: "stream_error"`，`result` 可包含保留的部分文本。SDK 输入保持可用，宿主仍可发送下一轮。`stop_reason` 由 CLI 提供，可以为 `null` 或省略，例如宿主发起的取消可能只在 `turn.status` 中标记为 `cancelled`。

超限恢复、摘要失败或恢复取消时，最终 `result` 仍使用相同字段结构。已获得的各次尝试用量、模型轮数和工具拒绝会保留并汇总；同一次尝试内按请求 ID 汇总不同模型请求，同一请求的多次累积报告只保留最新已知值，后续缺失或 null 字段不擦除已报告计数。上下文重置后的新消息段也继续计入本轮；未知用量保留为空对象或未报告字段，不当作精确零。`total_cost_usd` 是收尾时读取的会话累计费用，不按尝试相加。最终错误反映实际结束原因；附属诊断日志保存失败会提示，但不会阻断压缩恢复。

不要把增量和完整消息重复拼接。会话消息带 `session_id` 和 `uuid`，但不是每种诊断行都有这两个字段。还会看到 `text`、`thinking`、`tool_start`、`tool_result`、`usage`、`ocr_progress`、`agent_progress`、`turn_timing` 等事件。工具的旧式事件用 `id` 关联；`turn_timing` 从 `turn.status` 读状态。忽略不认识的事件类型。

### 回合结果与进程退出码

每轮读到 `result` 才结算。`error_max_turns` 表示达到回合预算，其他执行错误或中断通常是 `error_during_execution`。本地命令和启动失败的帧可能没有用量、`structured_output` 或 `subtype`。一次工具被拒绝不等于整轮失败。

控制请求被拒绝只返回 `control_response` 错误，不一定使进程失败。某轮 `is_error: true` 后仍可继续发送消息，但只要有回合失败或被中断，即使下一轮成功，正常读完输入后进程仍以 `1` 退出；全部回合成功通常为 `0`。无效帧可能直接终止进程。另见[启动和参数错误](./non-interactive.md#退出码、中断与请求超时)。

## 宿主可以发送的控制请求

会话初始化：

- `initialize`：注册 `hooks`（回调 ID）、`sdkMcpServers`（宿主 MCP 服务器名）、`agents`（子 agent 定义）、`agent`（主线程使用的 agent）、`systemPrompt`/`appendSystemPrompt`（各最多 1 MiB）、`jsonSchema`、`promptSuggestions`、`agentProgressSummaries`。`canUseTool: false` 关闭宿主工具审批，不等于允许所有调用。只能初始化一次，不认识的键会报错。成功返回命令、agent、模型和输出风格列表。

回合控制：

- `interrupt`：先确认收到控制请求，再等活动回合收尾，单独读取 `error_during_execution` 结果。空闲时只确认，不产生额外回合。结果保留中断前按请求 ID 收集的最后已知用量、模型轮数、工具拒绝和实际耗时，轮次状态为 `cancelled`，终态计时事件也只发送一次；未知用量不填成零。压缩恢复期间同样适用，已提交的摘要仍报告保存位置，取消后不继续发送重试请求。
- `cancel_async_message`（`message_uuid`）：取消尚未开始的排队消息，返回 `cancelled`。

宿主要中断回合时，使用 `interrupt`，再读取该轮的 `result`。如果直接给 dcl 发送 `SIGINT`，被当前回合处理的信号只中断这一轮。回合结束后才收到的信号仍可中断 SDK 的输入等待，空闲时收到信号可能使进程退出并报告 `SDK input interrupted`。

会话设置：

- `set_permission_mode`（`mode`）：`default`（即 `ask`，不是新会话的默认值）、`acceptEdits`、`plan`、`auto`、`bypassPermissions`、`dontAsk`。不支持 `ultraplan: true`。
- `set_model`（`model`）：后续回合使用的模型。
- `set_max_thinking_tokens`（`max_thinking_tokens`）：映射为思考强度——`0` 关闭，≤4096 为 low，≤16384 为 medium，≤32768 为 high，更大为 max，`null` 恢复默认。
- `apply_flag_settings`（`settings`）：支持 `model`、`effortLevel`、`permissions.defaultMode`，其它键报错。
- `get_settings`：返回合并后的 `effective`、按优先级排列的 `sources`（user → project → local → flag）和实际生效的 `applied.model`、`applied.effort`。

状态查询：

- `mcp_status`：所有 MCP 服务器及状态（`connected`、`pending`、`failed`、`disabled`）。
- `get_context_usage`：上一次请求的上下文占用，按系统提示、工具定义、消息、输出 Schema 分类，含 `totalTokens`、`maxTokens`、`percentage`。

资源操作：

- `mcp_toggle`（`serverName`、`enabled`）、`mcp_reconnect`（`serverName`）：启停或重启已配置的 MCP 服务器。
- `reload_plugins`：重新加载插件，返回命令、agent、插件和 MCP 状态。
- `stop_task`（`task_id`）：停止后台 shell 或后台任务。
- `rewind_files`（`user_message_id`、`dry_run`）：把文件恢复到这条用户消息之前，`user_message_id` 用发送时的 `uuid`。返回 `canRewind`、`filesChanged`、`insertions`、`deletions`；之后有人改过同一文件时拒绝。检查点只在 Git 工作区中记录，见[回退](./rewind.md)。
- `seed_read_state`：只校验非空字符串 `path` 和数值 `mtime`，返回空对象；不会预读文件，不能替代编辑前的 `Read`。

普通模型回合进行中可以发送 `interrupt`、`cancel_async_message`、`set_permission_mode` 和所有查询类请求；`set_model` 等其他修改需要等回合结束。启动 Hook 或本地命令执行期间可响应回调或中断，不要并发修改设置。`mcp_set_servers` 不支持：MCP 服务器请用 `dcl mcp add` 配置，或通过 `initialize.sdkMcpServers` 由宿主提供。

## dcl 发给宿主的控制请求

- `can_use_tool`：工具审批，含 `tool_name`、`input`、`tool_use_id`。宿主回答 `{"behavior":"allow","updatedInput":{…}}` 或 `{"behavior":"deny","message":"…"}`，可附带 `updatedPermissions`（规则写入会话或设置文件）。
  - `AskUserQuestion` 的 `updatedInput` 必须保留原问题和选项，只新增 `answers`，以本次问题原文为唯一键，值是非空回答字符串（最多 64 KiB）。
  - `WebFetchHttp` 放行必须指定 `httpScope`，不能修改输入或追加规则，见[明文 HTTP 授权](./web-fetch.md#明文-http-的四档授权)。
- `hook_callback`：执行宿主注册的 Hook，含 `callback_id`、`input`、`tool_use_id`，回答 Hook 输出对象。
- `mcp_message`：转发给宿主 MCP 服务器的 JSON-RPC 消息，回答 `{"mcp_response":{…}}`。
- `elicitation`：MCP 服务器请求用户输入，回答 `{"action":"accept","content":{…}}`、`decline` 或 `cancel`。

拒绝一次工具调用的完整回复如下。`success` 表示宿主成功处理了请求，不代表同意执行。审批或回调不再需要时（例如回合被中断），`dcl` 发送 `control_cancel_request`，宿主按 `request_id` 丢弃对应请求。

```json
{"type":"control_response","response":{"subtype":"success","request_id":"req_2","response":{"behavior":"deny","message":"此操作未获批准"}}}
```

## 完整示例

下面只用本地命令核对接线，不需要回答审批。Bash：

```bash
printf '%s\n' \
  '{"type":"control_request","request_id":"i1","request":{"subtype":"initialize"}}' \
  '{"type":"user","message":{"role":"user","content":"/help"}}' \
  | dcl --input-format stream-json --output-format stream-json
```

PowerShell：

```powershell
@(
  '{"type":"control_request","request_id":"i1","request":{"subtype":"initialize"}}'
  '{"type":"user","message":{"role":"user","content":"/help"}}'
) | dcl --input-format stream-json --output-format stream-json
```

检查 `control_response` 的 `response.request_id` 为 `i1`、`response.subtype` 为 `success`，随后是 `system/init` 和 `num_turns: 0` 的成功 `result`。实际模型回合中，`permission_denials` 的每项用 `tool_name`、`tool_use_id`、`tool_input` 标识拒绝的调用。初始化工具清单不代表每次模型请求都带有完整定义；[按需加载和结果解析](/sdk/java/tools-agents#进程内-mcp-工具)同样用调用 ID 关联。

## Java SDK

从 [Java SDK 安装和第一个程序](/sdk/java/)开始。按需查看[提供商与模型](/sdk/java/#选择提供商与模型)、[权限回调](/sdk/java/permissions-hooks)、[传递 dcl 参数](/sdk/java/control#选项)和 [HTTP 服务示例](/sdk/java/testing#示例应用)。
