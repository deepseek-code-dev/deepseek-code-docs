# 故障排查

先记下错误原文、发生时间和 `/status` 中的会话 ID。有任务 ID 时用 `/tasks show <任务ID>` 看具体失败步骤。配置问题用 [`/doctor status`](./doctor.md)，连接问题先查 [`/status --check`](./status.md#验证模型真的可用)。要确认模型能回复，再用 `/test`。它会发送真实请求，可能计费。

## `dcl -p` 一直没有输出

脚本、IDE 或其他代理可能保持标准输入管道打开。dcl 最多等 3 秒接收首字节，**一旦收到数据就会等到输入结束**。让上游写完后关闭管道；Linux / macOS 确定不需要输入时可用 `dcl -p "任务" < /dev/null`。另请区分[等待输入](./non-interactive.md#标准输入)和[等待后台工作完成](./non-interactive.md#后台任务等待与自动唤醒)。

## 数据目录里有不认识的条目

先用 `dcl --info` 确认数据目录，再看 `/doctor status`。`data layout leftovers` 是遗留旧路径；`data layout unknown entries` 是程序不认识的条目，可以保留。不要删除 `layout.json` 或清空数据目录。

关闭所有共用实例，备份后重启可继续中断的迁移。旧副本在确认新位置的数据完整后再移走。遇到 `Layout conflict` 或布局版本过高，按[布局迁移](./data-directory.md#布局迁移)处理。

## 启动时报 Session worker startup failed

到会话 Worker 目录查看 `stderr.log`，特别是冒号后没有原因时。若 macOS 日志包含 `Session host failed: path must be shorter than SUN_LEN`，是前台和会话宿主通信的 Unix socket 路径过长。dcl 会缩短名称，系统临时目录过长时尝试更短的目录。若手工指定了很长的 `TMPDIR`，改回系统默认值或可用的短目录，再重启。其他错误请按日志中的实际原因处理。

## `-p` 报错 Tool permission interrupted the turn

先检查是否有审批宿主。没有宿主时，需要确认的调用通常会被拒绝并把原因返回给模型，模型仍可继续回答。即使脚本成功退出也要核对工具结果。旧进程若以 `Tool approval required but no approval host` 中止整轮，更新并重启后再试。需要执行时改用交互确认，或只授权必要的工具，见[非交互模式 · 权限](./non-interactive.md#权限)。

## tool_use ids were found without tool_result

Anthropic Messages 接口要求工具调用之后紧接配对的结果。并行调用后出现 HTTP 400 时，检查转换网关是否把结果拆到多条 `user` 消息。dcl 在发送前合并相邻同角色消息，将同一轮的工具结果放进一条 `user` 消息。旧客户端将结果拆开时，DeepSeek 等接口可能判定缺少后续结果。先更新并重启，再核对调用 ID 和结果 ID。

## 工具调用显示 Unknown tool:

若冒号后没有名称，先检查流式 `function.name`。有的网关只在首块给出名称，后续分片重复空字符串；dcl 会忽略空名称分片。若始终没有有效工具名，重试或换模型。若有名称，核对当前[模式](./modes.md)和[工具加载结果](#按需工具没有加载)。

## `--json-schema` 报 Structured output is not valid JSON

`Structured output is not valid JSON` 表示不是合法 JSON；`does not match JSON schema` 表示与要求的结构不符。请写清各字段含义后重试。DeepSeek 使用提示词约束并在本地校验；若遇到 `This response_format type is unavailable now`，检查客户端版本、实际模型和网关是否额外要求服务端格式。见[结构化输出](./structured-output.md)。

## auto 模式报 Auto permission denial limit reached

这是旧版按连续或累计拒绝次数停止回合的提示。现在次数只用于统计。仍看到该错误时，确认实际运行的 dcl 和 Worker 已更新并重启。先查工具结果和 `auto_permission.failure`，不要只根据最后一句断定是模型拒绝。

- `Auto classifier unavailable (InputLimit)`、`failure: "input_limit"`、`decision: null`、`elapsed_ms: 0` 表示授权上下文、工具参数和策略在本地就超过输入预算，尚未请求分类器。用 `/permissions auto-config show` 核对 `max_input_tokens`。缩短无关上下文，保留必要需求和授权约束，或在交互会话中人工确认。增加预算仍受分类器窗口限制。
- 分类器异常不算拒绝。有交互终端、已连接前台的 Worker 或 SDK 审批宿主时可转人工，无宿主不自动执行。若仍提示 `action denied by failure_policy=deny`，检查旧进程。思考块或不支持 `json_schema` 的接口也可能让旧客户端分类失败。详见[分类器配置与兼容性](./auto-mode.md#配置分类器-可选)。

## database is locked

计划模式清空上下文、多个 dcl 或 Desktop 同时写入时可能遇到 SQLite 锁争用。WAL 下先读后写的事务升级写锁失败可能立即返回，不等 `busy_timeout`；即便用即时写事务，长时间持锁仍可能超时。不能仅凭此错误判定用户取消或 Worker 崩溃。

启动时遇到写锁会重试，最多等待 60 秒。持续超时请检查共用同一数据目录的写入进程，不要删除数据库。前台目标提案心跳的写入预算只有 25 毫秒；数据库忙时保留视图和输出，后续刷新再试，不会把失败当作心跳成功、批准目标或重放工具。

`Frontend observation deferred` 表示观察端暂时无法更新。查看任务的 `stderr.log`。其他不可恢复的视图错误会另行报告。Worker 仍运行时退出视图不会取消它，可用 `/tasks attach <ID>` 重连；若 Worker 也退出，用 `/tasks show <ID>` 核对退出码和日志，分别排查。

## Windows 任务审批文件访问失败

删除或短暂独占 `pending-question.json` 时，Windows 可能报告 `Access is denied` 或共享冲突。dcl 每隔 10 毫秒重试，最多等 50 毫秒。文件已不存在时按没有待答问题处理。持续失败时按错误中的操作和路径排查权限或文件占用，不会自动批准或取消任务。打开任务输出失败也会附带路径。

## Another skills import is running

技能导入和 `MCP configuration is being edited; retry` 都可能是文件锁尚未释放，例如其他线程启动的子进程短暂继承锁文件描述符。dcl 会重试最多 500 毫秒。仍失败时先检查是否有并行导入或编辑，等待相关进程结束再试。

## 按需工具没有加载

查看 `ToolLoad` 的 `tool_result`。`unknown` 中的名称要与当前工具目录逐字匹配，注意大小写。对 `unavailable` 按原因检查工具开关、MCP 服务或代理允许范围。修正后重新提交整组名称；失败时不会只加载其中一部分。见[工具目录与加载](./tools.md#工具目录与加载)。

## TeamSpawn 报 team_name is required

检查请求详情中的实际 `input`。若模型传过 `members` 等对象数组但参数变成 `{}`，旧客户端可能误将以 `{"` 开头的增量片段当作重复片段丢弃，`TodoWrite` 的 `todos` 也可能受影响。更新客户端和网关后，按[工具参数为空](#工具参数为空)核对完整 JSON；若确实漏传字段，按当前工具定义补全。

## Remote Control 客户端一直显示"运行中"

检查每轮结束后客户端是否收到 `result` 事件。旧版可能只在断开连接时才发送。更新并重启两端后，核对[远程控制](./remote-control.md)的连接和本地任务状态，不要盲目重复提交。

## SendMessage 报 Team message access requires granted project tool permission

确认当前项目允许 `SendMessage`，并检查审批宿主是否在线。`ask` 下应能收到确认；若没有弹出就被拒绝，检查工具规则并更新旧进程。只在明确需要预授权时使用 `--allowed-tools SendMessage`。

## Output token limit reached

这是**单次输出**触顶，不等于上下文窗口已满。核对模型实际 `max_tokens`，把大文件拆成多次编辑。被截断的工具调用不会执行。自动续写仍未完成时再要求继续，或在服务允许的范围内提高预算。见[输出上限与自动续写](./output-limit.md)。

## `/provider add` 填了 Key，之后却报 API key environment variable ... is empty or unset

先核对 `--api-key-env` 和 `settings.apiKeyEnv`，在启动 dcl 的终端设置相应变量。若 Key 被识别成了变量名，用 `/provider edit <ID>` 更正。`env:` 明确表示变量名，`key:` 强制按原值明文保存。见[凭据从哪里读取](./providers.md#凭据从哪里读取)。

## OpenCode 报 model unavailable in this region

列表可见不保证能调用。`regionerror` 和 `unsupported_country_region_territory` 指向上游地区限制。请选账号所在地区可用的模型。多协议预设和自定义连接的改法不同，见[OpenCode Go 常见错误](./opencode-go.md#常见错误)。

## `/provider add` 报 The endpoint answered ... with a web page

服务返回了 HTML 而不是模型列表。核对 Base URL 是否为 API 根地址，而不是网站首页或登录页。dcl 不会把整页 HTML 打到终端。OpenCode 请用[各协议对应的地址](./opencode-go.md#协议与地址)。

## OpenCode 返回 400 MissingSessionID

检查客户端版本和中间代理是否保留了 [`x-opencode-session`](./opencode-go.md#会话头-x-opencode-session)。保留发生时间和请求 ID 以便与代理日志核对。

## `/provider add` 保存后提示 The connection test failed

**连接测试失败不等于保存失败**。运行 `/provider list` 确认，再核对地址、凭据和所选模型。自定义连接用 `/provider edit <ID>` 修正，不要用同名 ID 再运行通用新增向导。内置预设按[首次启动](./first-run.md)中的预设方式重新选择。

## 浏览历史与复制输出

用滚轮或翻页键浏览，`Ctrl+Home` 回到最早的记录，点击长消息展开全文，`Esc` 返回输入框。若最早看到的是 Agent 接到的任务，核对 `/status` 的 ID，改为恢复主会话。

- `Session restored; waiting for input`：等待输入，不是卡死。`--continue` 选择最近的会话，`/continue` 才继续处理待办通知或未完成任务。
- `[running]`：用 `/tasks show <ID>` 核对进度。已在后台执行的任务可用 `/continue` 接回，不会重发当前请求。若是 `--print` 等直接执行进程，只能观察或回到原进程操作。退出观察不会取消任务，观察期间的输入不会自动提交。任务进程已退出时，先核实中断前的工具结果，再继续。详见[恢复会话](./index.md#恢复会话)。

拖选文字后松开鼠标即可复制，包括 `!` 命令输出。右击或按 `c` 可复制并取消选中，内容区右下角显示结果。tmux 中先执行 `tmux set -g mouse on`。通过 SSH 使用时，若外层终端不支持 OSC 52，可从 tmux 缓冲区粘贴（默认按 `Ctrl+B` 后按 `]`）。想用终端原生选择，按住 `Shift` 拖动并用终端的复制快捷键。

## 恢复会话时原项目目录或 worktree 已被删除

`/resume` 按 `Ctrl+A` 查看全部项目。`[missing]` 表示目录缺失，交互恢复后只能浏览或导出历史。要继续写入，先恢复原目录或 Git worktree 后重新 `/resume <ID>`，也可切换到其他有效会话。

`Folder must be an existing absolute directory` 或 `Conversation worktree is unavailable` 仍可能出现在非交互、分支或其他严格入口。目录未信任或实际路径已变也不会降级为只读。完整限制见[恢复会话](./index.md#恢复会话)和[只读状态](./status.md#缺失目录的只读会话)。

## 计划模式下 Bash 被禁用

计划模式不等于禁止 Shell，也不保证所有会写入的命令都先询问。核对工作模式、显式规则、危险命令过滤和沙箱。直接编辑工具另有限制，见[计划期间能做什么](./plan-mode.md#计划期间能做什么)。

## LSP 报 Cannot start language server 或 not installed

检查对应服务端是否已安装且在 `PATH` 中。运行 `/lsp` 查看状态，按提示用 `/lsp install <语言>` 或系统包管理器安装，见[语言服务器](./lsp.md)。安装 Java 时若下载内容不是压缩包，检查下载站点和代理后重试。

## 构建报错 `alsa-sys` 或 `unable to find library -lxdo`

在 Debian/Ubuntu 检查 `libasound2-dev`、`libxdo-dev` 和 `pkg-config`。安装命令及无管理员权限的做法见[安装与构建](./install.md#环境要求)。

## 构建报错 `failed to create directory .../registry/cache`

检查 `CARGO_HOME` 的写权限。共享目录只读时，改用个人可写的 Cargo 目录并按需复制镜像源配置，见[没有 root 权限时的 Linux 构建](./install.md#没有-root-权限时的-linux-构建)。

## 请求失败时查看 HTTP 状态

用结束状态同一行的 `/tasks show <ID>` 查看详情，先判断失败阶段：

| 提示 | 优先检查 |
|---|---|
| `Could not connect to the model service` | 尚未建立连接，检查网络、代理和端点地址 |
| `Connection failed while sending the request` | 发送或等待响应时失败，结合原因判断是否连上 |
| `The response body transfer failed` | 响应正文传输中断 |
| `Response stream interrupted` | 流已开始但[未正常结束](#模型响应未完成) |
| HTTP 400、401、404、429、503 等 | 服务端返回了状态码，结合错误类别区分参数、认证、地址、限流、额度和临时故障 |

`tool call ID exceeds the provider length limit` 表示调用标识过长。更新并重启后可继续原会话，不必删除历史。Anthropic 的 `tool_use.id` 和 `tool_result.tool_use_id` 成对缩短以适配 64 字节限制，不改工具参数、结果正文或思考签名。转换网关还可能报 `input[n].call_id`，不能仅凭字段名推断客户端协议。

### 哪些内容会脱敏

普通失败诊断会过滤嵌套原因中的密钥和代理认证信息，清除 `Authorization`、`Proxy-Authorization`、`Cookie`、`Set-Cookie` 的整条值。URL 只留协议、主机和端口，不留路径、用户信息或查询参数。

服务端错误正文不会原样拼入诊断摘要、日志、事件或失败快照。从 `error.message`、`error.type`、`error.code` 等提取类别和已知识别码，如 `invalid_request_error`、`rate_limit_exceeded`、`insufficient_quota`、`context_length_exceeded`，不保留自由描述。纯文本可保留类别和字节数，HTML、非 JSON 或无法识别的字段会提示内容已省略。

**单独开启的[请求记录](./request-recording.md)不适用上述正文脱敏规则**。`dcl requests <会话ID>` 可定位完整逻辑请求和响应，分享前请逐份检查。

## 自动重试的范围与上限

普通模型请求遇到可恢复的连接或传输错误、超时、HTTP 408、临时限流的 429 和 5xx 时可重试。认证失败、余额或额度耗尽、参数错误、上下文超限和其他明确的 4xx 不按传输故障重复发送。[原生压缩](./context-and-cost.md#responses-原生压缩)和[上下文超限恢复](./context-and-cost.md#长任务中的自动处理)有独立处理方式。

Responses 的 WebSocket 报 400 时先看错误码。`websocket_connection_limit_reached` 表示连接到期，`previous_response_not_found` 表示找不到上次响应。两者都可以[自动恢复](./providers.md#codex-responses-自动连接)，不必因此缩短提示词或手动重发整轮。

默认连续失败后的等待依次为 2、4、8、16、32、64、128 秒，第 8 次尝试失败后结束。优先采用有效的 `Retry-After`，等待最多 300 秒，请求耗时另计。按 `Esc` 或 `Ctrl+C` 取消等待，不再发下一次。`[http]` 的 `max_retries` 和 `retry_base_backoff_ms` 可调整次数和基础间隔。内容前断流共用这份预算，内容开始后默认不重放；例外和配置位置见[流式请求超时与重试](./providers.md#流式请求超时与重试)。

重连提示跟随 `/config language`：首次为“正在重连”或 `Reconnecting`，后续为“第2次重连”或 `Reconnect #2` 等，并显示等待时间、取消提示和脱敏目标地址。代理连接或隧道失败时优先显示代理地址。

### 核对尝试次数

`after 4 attempts (3 retries)` 是首次加三次重试。不要把尝试次数当成 WebSocket 帧数或 HTTP 请求数：[Responses 自动回退](./providers.md#codex-responses-自动连接)可能在一次尝试中多次发送。用 `.meta.json` 的 [`sends`](./request-recording.md#核对增量发送) 区分。

逐次诊断在数据目录的 `diagnostics/logs/request-attempts/<会话ID>.jsonl`，不依赖是否开启跟踪日志。按[本地请求 ID](./request-recording.md#在代理日志中关联请求)对照时间、尝试次数、耗时、已知状态、阶段、类别、等待及后续动作；回合另记完成、失败或取消。`response_received` 只表示已收到响应头。日志不含请求正文或任意服务端错误原文，仅保留允许的错误码、格式通过 UUID 校验的服务端请求 ID 和脱敏原因。拿不到的字段为 `unknown`，不要猜测。

## 长会话的执行失败与恢复

- `Continuing with the existing context`：自动压缩失败，但本轮还在继续，等待下一步。
- `Resume and run /compact`：下次请求已放不下或服务端已拒绝。先看失败的压缩方式和状态码。用 `dcl --resume <会话ID>` 恢复，再输入 `/compact`，或换用实际支持更大窗口的模型。已保存的工具结果仍在。
- `Request failed. Details: /tasks show <任务ID>`：按提示查看具体原因，不一定是供应商或网络错误。若同时出现 `Engine panic` 和 `not a char boundary`，检查 UTF-8 字符截断问题，更新后重启仍在运行的旧进程。

保留原会话和任务日志，核实最后成功的操作再继续，避免重复修改或发布。历史中的 `running` 需结合当前进程与心跳核实；`shells still running` 单独统计后台命令，开发和测试服务器也计入，不等于剩余任务数，不必仅因请求失败而关闭它们。

## 音视频提示 Cannot decode media {#ffmpeg}

看到 `Install ffmpeg and ffprobe` 时，在**运行 DeepSeek Code 的机器**上安装 FFmpeg。连接远程服务器时装在服务器上。程序不自带这两个工具，探测时长、视频抽帧和音频转换会用到它们。

- **Windows**：在 PowerShell 运行 `winget install --id Gyan.FFmpeg -e`。手动安装时，从 [FFmpeg 下载页](https://ffmpeg.org/download.html)选择 Windows 构建，解压并把含 `ffmpeg.exe` 和 `ffprobe.exe` 的 `bin` 目录加入 `PATH`。
- **macOS**（Homebrew）：`brew install ffmpeg`。
- **Linux**（Debian / Ubuntu）：`sudo apt update && sudo apt install ffmpeg`。

重新打开终端，确认两条命令都能显示版本，再重启 Desktop 或服务器进程，重新添加文件：

```sh
ffmpeg -version
ffprobe -version
```

仍无法解码时，检查文件能否播放及执行端的 `PATH`。普通抽样解码限时 30 秒，[逐帧扫描](./file-mentions.md#video-scan)限时 50 秒、最多 20 万帧。超限请用 [Read 选短片段](./tools.md#read-media)。

看到 `Audio not sent` 时，检查模型和接口能否接收音频。不能直接听时，可以[配置语音转写](./file-mentions.md#audio)。看到 `Audio transcription failed` 时，用 `dcl services voice` 确认转写方式。本地模式检查[模型文件和录音](./voice.md#排查问题)，远程模式检查转写地址、凭据和片段长度。

## 图片请求与终端文字显示

图片或视频画面没有发出时，检查[模型输入类型](./providers.md#输入类型)和[图片处理方式](./ocr.md#ocr-何时会介入)。输入类型未知时默认仍会发送原图，不保证服务端接受。遇到拒绝时看状态码和脱敏原因，核对模型和接口。

- Markdown 等文本可用 `Read` 读取。`pages` 为空、纯空白或 `null` 时按未指定处理，明确指定页码范围才要求 PDF。
- 窗口缩放后，回答、错误和通知在当前视图和历史视图中按新宽度重排，旧选择会取消。行内闭合的 Markdown 代码标记不应影响后续段落。若 `--depth 1` 变成 `--depth1` 或语言标签与命令粘连，对比代理上游、下游与会话保存的文本。纯空白增量也必须保留；下游和会话一致时检查转换端。修复转换不会自动补齐历史空白。
- 交互终端底层日志默认写到数据目录的 `diagnostics/logs/cli-<进程号>.log`，不会挤占正在绘制的行。显式指定 `--debug-file` 时优先用指定文件。需要处理的请求错误仍在界面显示。

### 缩放或滚动时光标位置查询超时

在 Unix 终端调整窗口大小时，如果终端没有及时返回光标位置，dcl 会按已有位置重绘，位置未知时可从底行绘制输入框。单次查询超时不表示会话已断开。滚轮、`PageUp` 和 `Ctrl+End` 浏览记录时不需要反复查询光标。画面错位时可先按 `Ctrl+L` 重绘。

正常退出时，dcl 会关闭鼠标跟踪和粘贴模式，在交还 Shell 前清理排队的终端输入，避免迟到的位置报告或鼠标事件变成命令行文字。切换视图不会这样清空已输入的按键。强制杀进程或终端断开时不能保证完成清理。

## 查询 CPU 和内存采样

Windows 下，CLI 默认每 10 秒通过系统接口采样本进程和仍运行的后代进程，不启动 PowerShell。文件在数据目录的 `diagnostics/logs/resources/process-<PID>-<启动时间>.jsonl`。其他平台不生成。设置 `DCL_RESOURCE_SAMPLING=0` 可关闭下次启动的采样，这与[系统资源监控](./settings.md#系统资源监控)不同。

按卡顿发生的 UTC 时间查 `session`、`pid`、`parent_pid`，区分主进程、子代理和工具。未绑定会话时 `session` 可为空。首条 `cpu_percent` 为 `null`，之后以一个逻辑核满载为 100%，多核可超过 100%。还可看常驻内存、私有内存、线程数、系统可用内存和采样开销 `sample_ms`。

每次最多 128 个相关进程，短命进程可能未采到。不记录参数、环境变量、路径或消息正文。单文件约 1 MiB 时轮转，每个采样器保留当前和上一份；每分钟清理最旧文件，使总量回落到约 32 MiB。

## 工具参数为空

`file_path required` 表示 `Read` 缺少路径，与文件编码无关。参数必须是完整 JSON 对象，缺失或不可恢复时不会按空对象执行。`ListDir` 明确传入 `{}` 仍表示当前目录。

流式参数中的空增量不会覆盖非空完整对象；起始块中的空对象也可能只是占位。看请求详情中的实际输入，区分不同调用 ID。`Invalid Read arguments` 或 `Invalid Bash arguments` 表示该次工具没有执行。

## 模型响应未完成

`Model response ended before completion` 表示缺少完成标记。即使收到 HTTP 200 也可能断流。已收到的文字会保留，未完成响应中的工具不会执行。先用 `/tasks show <任务ID>` 核对每次请求，区分前一次参数校验失败与后一次断流。

如果应为 SSE 却收到 HTTP 200 的 JSON 或 HTML，客户端显示预期格式、实际状态、内容类型和安全摘要，**不会照抄 JSON 的错误消息**。按请求 ID、会话 ID 和时间对照代理日志。例如上游先返回 200 再发生 HTTP/2 `INTERNAL_ERROR`，下游可能只看到 `message_start` 和空的 `content_block_start`；代理日志中的 502 不等于客户端最初收到 502，也不能证明上下文过长。

内容前重连会暂存起始事件，不重复显示空消息，保留请求 ID、会话和已有工具结果。Responses 只返回加密推理、尚无可见内容或工具调用时，临时断流仍可[重连](./providers.md#流式请求超时与重试)。若已有有效内容、完成事件，或遇到无法安全重放的未知或不完整事件，不要假定会重试。见[自动重试](#自动重试的范围与上限)和[长会话恢复](#长会话的执行失败与恢复)。
