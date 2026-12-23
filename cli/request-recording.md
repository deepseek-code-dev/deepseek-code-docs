# 请求记录

请求记录把会话中的模型请求和响应保存到本机，适合排查请求失败、上下文压缩和工具调用问题。每次尝试单独保存。使用 [Responses（含 Codex）](./providers.md#codex-responses-自动连接)时，还能检查走的是 WebSocket 还是 HTTP、有没有只发送新增内容。

::: warning 隐私与分享
请求体和响应正文**不脱敏**，可能包含完整对话、发给模型的文件内容、工具参数与工具结果，以及其中的密钥和个人信息。认证请求头（例如 `Authorization`、`Proxy-Authorization`、Cookie 和 API Key）会被移除，但这不代表整份记录已经脱敏。分享或上传前，请检查所有文件，只提供排查所需的内容。
:::

## 在代理日志中关联请求

普通对话、上下文压缩和供应商原生联网搜索共用以下 HTTP 请求头。复用 WebSocket 时不会为每条消息重新握手，请结合本机记录区分各次发送。

- `user-agent`、`x-app`、`originator` 标识 dcl 或 Desktop；`x-dcl-runtime`、`x-dcl-os`、`x-dcl-arch` 描述运行环境。
- `x-dcl-session-id` 对应当前会话，恢复后不变。子代理有自己的会话 ID，能取得父 ID 时附带 `x-parent-session-id`。[Checkpoint](./orchestration.md#checkpoint) 的两个模型共用一个会话 ID，Operator 的请求附带 `x-dcl-role: operator`。
- `x-dcl-request-kind` 区分 `turn`、`compaction` 和 `web-search`。同一轮工具循环共用 `x-dcl-turn-id`，新一轮或恢复执行会生成新值。手动压缩可按会话 ID 查。
- `x-request-id` 与 `x-client-request-id` 标识一次模型请求，对应主循环请求详情中的 ID。网络重试保留它，`x-dcl-retry-count` 从 `0` 递增。

一次请求可能包含多条消息和多个工具结果。消息 ID、工具调用 ID 和供应商响应 ID 分别用于存储消息、配对工具结果和定位响应，不能代替会话 ID。区分固定示例、真实任务和压缩摘要，见 [CLI 与 Desktop 共享的主请求结构](../desktop/development/code-prompt.md#系统指令)。

## 开启与关闭

默认关闭。只为本次 CLI 启动开启：

```bash
dcl --record-requests
```

也可以用于[非交互模式](./non-interactive.md)：

```bash
dcl --record-requests -p "总结当前目录的 README"
```

### 环境变量

`DEEPSEEK_CODE_RECORD_REQUESTS` 接受 `1`、`true` 表示开启，`0`、`false` 表示关闭；不区分大小写，忽略首尾空白，其他值按未设置处理。

Linux / macOS，变量只作用于该次启动：

```bash
DEEPSEEK_CODE_RECORD_REQUESTS=1 dcl
```

Windows PowerShell，变量作用于当前终端及随后启动的进程：

```powershell
$env:DEEPSEEK_CODE_RECORD_REQUESTS = '1'
dcl
```

关闭时将值改为 `0` 或 `false`。若要恢复由配置和启动参数决定，Linux / macOS 使用 `unset DEEPSEEK_CODE_RECORD_REQUESTS`，PowerShell 使用 `Remove-Item Env:DEEPSEEK_CODE_RECORD_REQUESTS -ErrorAction SilentlyContinue`。环境变量变更后需要重新启动应用及对应 Worker。

### config/settings.json

在[数据目录](./data-directory.md)的 `config/settings.json` 中加入以下设置；已有文件时合并字段，保留其他设置：

```json
{
  "requestRecording": {
    "enabled": true
  }
}
```

设为 `false` 可显式关闭。此项只读取数据目录中的设置，不读取项目目录中的同名字段。Desktop 使用同一份配置，具体步骤见 [Desktop 请求记录](../desktop/configuration/request-recording.md)。

### 优先级与完全访问

按以下顺序决定是否记录：

1. 带 `--record-requests` 时强制开启，即使环境变量或配置为 `false`。
2. 否则，环境变量中的有效值优先。
3. 否则，使用 `settings.json` 中 `requestRecording.enabled` 的布尔值。
4. 以上均未指定时，`--full-access`（别名 `--yolo`）自动开启；普通启动关闭。

因此，环境变量为 `0`、`false` 或配置为 `false`，可以关闭完全访问模式的自动记录；环境变量仍优先于配置。排查问题只需使用 `--record-requests`，无需切换[完全访问模式](./permissions.md#完全访问)。这些启动参数不会改写 `settings.json`。

## 查看记录

命令格式是 `dcl requests <会话ID>`，需要完整会话 ID。交互会话内可以用 `/copy-session-id` 复制，也可以从 [`/status`](./status.md) 查看；在终端运行 `dcl sessions list` 可列出已保存的会话。

Linux / macOS：

```bash
printf '粘贴会话 ID: '
read -r session_id
dcl requests "$session_id"
```

Windows PowerShell：

```powershell
$sessionId = Read-Host '粘贴会话 ID'
dcl requests $sessionId
```

命令按序号列出请求用途（`purpose`）、模型（`model`）、状态（`HTTP`）、响应是否完成（`completed`）、传输方式（`transport=websocket` 或 `transport=http`），以及各文件的字节数和完整路径。旧记录缺少 `transport` 时按 HTTP 显示。`completed` 对应 `stream_completed`，不表示整个会话或压缩任务已经完成。压缩记录 `compaction-*.json` 需要在输出的目录中另行打开。

查看时必须使用记录生成时的同一个数据目录；自定义目录可用 `--data-dir` 或 `DEEPSEEK_CODE_DATA_DIR` 指定。没有记录时显示 `No request records`，不会补录历史请求，也不会为查看而创建记录目录。会话已删除但记录目录仍存在时，仍可查看。

### 查看请求体

列表中的序号加到 `--show` 后面，就会输出那次请求的完整内容：

```bash
dcl requests "$session_id" --show 12
```

输出与实际发送的内容完全相同，可以存成文件，或交给 `jq` 等工具处理。

## 保存位置与文件

记录位于[数据目录](./data-directory.md)下的 `diagnostics/request-records/<会话ID>/`。

同一次尝试的各个文件使用相同的文件名前缀 `NNNN-<请求ID>-aK`：`NNNN` 是会话内递增序号，至少四位；`K` 是尝试次数，从 `1` 开始，重试为 `a2`、`a3` 等，每次重试也分配新的会话内序号。恢复会话后继续编号，不覆盖已有文件。

- `requests.sqlite`：本会话所有请求的完整请求体。每次请求都会重复大部分历史，因此相同的消息和工具定义只存一份，仍能逐字节还原，上下文压缩后也一样。查看方法见[查看请求体](#查看请求体)。HTTP 按原始字节保存；WebSocket 即使只发送增量，也保存**完整逻辑请求**，不是原始帧。只有数据库无法写入时，才改存为单独的 `.request.json`。
- `.headers.json`：移除认证和可识别敏感信息后的请求头。
- `.response.json`：完整响应。流式响应正常结束后，各个事件合并成一份 JSON，支持 Responses、Chat Completions、Anthropic 和 Gemini 格式；`.meta.json` 的 `stream_events` 记录合并前的事件数，`other_events` 保留响应以外的事件，例如额度信息。服务端在响应中重复的系统提示和工具定义已经在请求体里，不再保存，省略的字段名列在 `omitted_echoes`。非流式响应和 HTTP 错误响应保存原始正文，错误正文可能是纯文本或 HTML，不保证是有效 JSON。
- `.sse.txt`：流式响应的原始内容，接收过程中写入，合并后删除。中断、出错或含有无法识别内容的流不合并，一直保留此文件。WebSocket 事件按 SSE 格式保存；Bedrock 是二进制事件流，不一定能当文本读。
- `.meta.json`：请求用途 `purpose`、提供商和模型、会话、回合与请求 ID、尝试次数 `attempt`、HTTP 状态 `http_status`、开始与结束时间、完成状态 `stream_completed` 和错误信息。`turn_id` 与会话库中的回合一致，可据此找出同一轮的全部请求。`duration_ms` 是该次尝试的耗时；未结束时结束时间为空。`event_timing` 按到达顺序列出流式事件的类型、数量和起止毫秒，可看出等待首个事件、思考、生成各用了多久，停顿在哪一段。元数据中的 URL 会去掉查询参数、片段和用户名密码。

请求尚未收到响应时，可能没有响应文件，HTTP 状态也可能为空。取消或断流后会保留已收到的部分内容；判断是否完整时要结合元数据，HTTP 200 本身不代表响应完整。记录写入失败会记入诊断日志，不阻止模型请求继续；响应文件写入失败时，元数据还会尽可能保存 `recording_error`。因此，即使 `stream_completed` 为 `true`，也要检查是否存在记录写入错误，不能仅据此断言本地文件完整。

### 核对增量发送

查看 `.meta.json` 的 `sends`。它按顺序列出同一次尝试中的发送，例如续接被拒后重新发送完整输入，或回退到 HTTP。顶层同名字段只描述最后一次发送：

- `transport` 是传输方式；`incremental` 表示是否只发送新增项；`previous_response_id` 指向续接的响应；`full_reason` 说明改发完整输入的原因（如有）。
- `full_reason` 为 `connection_age` 表示连接已满 55 分钟，下次发送时主动换连接；`continuation_reset` 表示连接到期或上次响应找不到，已重连并重发。这两种完整发送都可以走 WebSocket，不能据此判断已回退到 HTTP。见 [Responses 自动连接](./providers.md#codex-responses-自动连接)。
- `bytes_sent` 计算请求载荷的 UTF-8 字节数，不含 TLS、HTTP 或 WebSocket 的封装开销。不要用请求体的大小估算增量流量。

若随后看到 `purpose=suggestion`，这是独立的 [HTTP 建议请求](./suggestions.md#建议从哪里来)，不是主请求回退。对照最后一次成功主请求的请求体核对完整前缀，不要只比较 WebSocket 增量帧。前缀相同不代表缓存命中。

### 区分 WebSocket 重连、完整发送和 HTTP 回退 {#websocket-reconnect}

先看 `.meta.json` 中的 `sends`，逐次判断：

1. **连接是否复用**：WebSocket 发送的 `websocket_connection.id` 标识连接，`age_ms` 是已建立的时长，`reused` 表示是否复用。新连接看 `open_reason`：`new_connection` 是新建，`server_close` 表示对端关闭，`idle_timeout` 表示空闲超时。若有 `previous`，可查上一条连接的 `idle_ms`、`age_ms` 和收到的 `close_code`。没有关闭码时不能推断服务端的具体原因。
2. **输入是否重发**：看 `incremental` 和 `full_reason`。即使复用了连接，也可能发送完整输入。它们和提供商报告的缓存命中是不同的指标。
3. **是否回退**：最终 `transport=http` 时查看顶层 `websocket_fallback`，例如 `upgrade_timeout` 表示握手超时，`loss_cooldown` 表示连接丢失后的冷却期。顶层 `websocket_connection` 可能仍保留上次 WebSocket 尝试，不能仅凭这个字段判断最终传输方式。旧版没有记录的字段无法补推。

用 `dc-docs` 随附的 `inspect_dcl.py` 统计会话耗时时，区分主请求与建议等附加请求。首段到达后的剩余时间不等于纯生成时间；若只有部分请求报告了生成耗时，先看覆盖了几次请求，不要把未报告的部分当作零。

### 上下文压缩

开启记录后，文字摘要和 Responses 原生压缩请求都以 `purpose=compaction` 逐次保存。用 `compaction_stage`、`compaction_label` 区分分段、合并、恢复、最终摘要和原生压缩（`native`）。原生请求可与主请求对照 `prompt_cache_key`。

如果[原生压缩](./context-and-cost.md#responses-原生压缩)因连接中断而重试，会看到两条 `native` 记录。两条记录的 `request_id` 相同，`attempt` 分别是 `1` 和 `2`。第一条的 `http_status` 为空。若第一次就收到 503，原生请求只有一条，后面是文字摘要请求。

原生成功后若另做[用户输入精简](./context-and-cost.md#responses-原生压缩)，会多一条 `purpose=compaction-user-pruning`、`compaction_stage=user-pruning` 的记录，用量单独统计。只有 0 或 1 条真实候选时没有这条请求。核对原生响应的 `output` 和续接请求的 `input` 时，区分明文用户项、加密 `compaction` 项和宿主重新附上的提醒，不要按 `user` 条数判断是否漏发。

每次压缩还会生成独立编号的 `compaction-NNNN.json`，包含触发原因、压缩前消息、压缩前 token 估算、开始与结束时间、完成状态、摘要和压缩后边界。`request_sequences` 关联这次压缩实际发出的请求序号，便于对照请求和响应；提交前取消或压缩未完成时，记录保持未完成状态。

这些文件也含未脱敏内容。压缩成功后导出的 Markdown 摘要与请求记录分别保存；压缩行为和摘要导出见[上下文用量与费用](./context-and-cost.md)。

### 保留原始事件流

要查看每个事件的内容和顺序，在 `config/settings.json` 中加上 `keepStream`。之后的流式响应只保存 `.sse.txt`，不再合并：

```json
{
  "requestRecording": {
    "enabled": true,
    "keepStream": true
  }
}
```

## 自动清理

开始写入请求或压缩记录时会检查过期会话目录，检查间隔至少一小时。目录及其中直接子项的**最新修改时间超过 14 天**，且没有正在写入的记录时，整个会话记录目录会被自动删除。不是按会话创建时间计算，也不会在应用停止运行时定时清理。

需要长期保留的排查材料，请在到期前复制到其他目录，并按敏感数据保管。关闭记录只停止后续记录，不会立即删除已有文件。

## 排查时怎么用

- **模型请求失败或重试**：先用 `dcl requests <会话ID>` 找到对应序号，再对照元数据、请求体与原始响应，确认实际发送内容、HTTP 状态及各次尝试的结果。
- **上下文压缩异常**：打开 `compaction-*.json`，沿 `request_sequences` 查看摘要请求，核对压缩前消息、摘要和完成状态。
- **工具调用异常**：检查响应中模型返回的工具名称与参数，再看后续请求中的工具结果，结合[工具调用详情](./tool-calls.md)排查。

更多错误说明见[故障排查](./troubleshooting.md)。
