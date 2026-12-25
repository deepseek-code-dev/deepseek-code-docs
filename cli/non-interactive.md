# 非交互模式与自动化

`-p`（`--print`）提交一次任务，处理完受管后台工作后退出，适合脚本和 CI。也可用 `dcl query "提示词"`。需要连续对话或让程序审批工具时，改用 [SDK 双向协议](./sdk.md)。

## 基本用法

```bash
dcl -p "总结 README 的安装步骤" < /dev/null
```

先[配置默认模型](./first-run.md)。PowerShell 中直接运行 `dcl -p "总结 README 的安装步骤"`，不要使用 Bash 的 `< /dev/null`。

常用参数：

| 参数 | 作用 |
|---|---|
| `-C, --path <dir>` | 项目目录，默认当前目录 |
| `--output-format text\|json\|stream-json` | 输出格式；`json` 输出单个 JSON 文档，`stream-json` 每行一个事件 |
| `--verbose` | 增加诊断输出；不必打开它才能收到 `stream-json` 事件。要额外接收 `stream_event`，用 `--include-partial-messages` |
| `--max-turns <n>` | 每次提交最多运行几轮，默认不限。从提交到回答结束是一轮，目标或后台任务完成后自动继续的轮次也算 |
| `--max-requests <n>` | 每次提交最多请求模型几次，默认不限。一轮里每调用一次模型算一次，常用来控制费用 |
| `--json-schema <schema>` | 要求最终回复是符合该 JSON Schema 的 JSON，结果在 `json` 输出的 `structured_output` 字段；见[结构化输出](./structured-output.md) |
| `--permission-mode <mode>` | 权限模式，见[权限模式与工具审批](./permissions.md) |
| `--allowed-tools <规则>`、`--disallowed-tools <规则>` | 本次启动允许或拒绝匹配的工具，允许规则不能覆盖拒绝规则或计划模式 |
| `--dangerously-skip-permissions` | 跳过交互式确认；显式 deny 规则仍生效。只在隔离环境中使用 |

## 标准输入

stdin 不是终端时，`dcl` 会读取 stdin 并追加到提示词之后：

```bash
git diff | dcl -p "审查这段改动"
```

如果父进程保持 stdin 管道打开却一直不写入（常见于代理工具、CI runner、IDE 任务），`dcl` 最多等待 **3 秒**首个字节，超时后在 stderr 输出

```
Warning: no stdin data received in 3s, proceeding without it; redirect stdin from /dev/null to skip this wait
```

并只使用命令行提示词继续。一旦收到首个字节，就会一直读到 EOF，不设超时。确定没有输入时，使用 `< /dev/null` 可以跳过这 3 秒等待。

## 后台任务等待与自动唤醒

当本轮通过 `Bash(run_in_background: true)`、`Monitor` 或后台 `Agent` 启动了受管后台任务时，`-p` 模式不会立即退出：

- 首个回合结束后，只要会话仍持有运行中的受管后台工作，dcl 会以约 150 ms 间隔在本地异步等待（**不发模型请求、不消耗 token**），任务完成后自动以轻量 `<task-notification>` 唤醒下一轮并继续产出结果。
- 唤醒通知只包含任务 ID、状态、摘要与 `<output-file>` 路径（标准输出和错误输出都有内容时，另有 `<stderr-file>` 路径），不会把完整日志文件塞进上下文；模型被唤醒后按需用 `Read`、`Grep` 或管道自行读取过滤。
- 若之前已用 `TaskGet` 读到某个托管 Shell 的终态快照，该完成通知会被标记为已认领，不再重复触发唤醒。
- 使用 `Bash(detach: true)` 启动的常驻服务属于非受管后台进程，不会阻止 `-p` 模式退出。
- 在 `--output-format json` 模式下，dcl 会暂存中间回合的结果并在最后一个唤醒轮结束后统一写出，确保 `stdout` 始终只包含**一个**可解析的 JSON 文档。
- `--max-turns` 和 `--max-requests` 都覆盖同一次提交的全部轮次，包括后台通知唤醒的轮次。达到轮数上限时，当前一轮会做完，之后不再开始新的一轮；达到请求上限时立即停止，结果的 `subtype` 为 `error_max_requests`。
- 结果中的 `num_turns` 是这次提交已运行的轮数，普通问答为 1；`num_requests` 是已请求模型的次数。自动继续了几轮时，最后一条结果是总数。

## 退出码、中断与请求超时

脚本要同时检查进程和结果。`0` 表示命令成功，不保证模型请求的每个工具都执行成功。运行失败通常返回 `1`，命令行解析错误（例如未知输出格式）通常返回 `2`。Bash 看 `$?`，PowerShell 看 `$LASTEXITCODE`。参数解析失败可能没有 JSON；启动失败的 `result` 也可能只有 `is_error`、`error` 等少数字段，不能假设一定有会话 ID 或用量。

用 `Ctrl+C` 可以取消正在执行的单次任务，包括代理正在启动或正在输出工具结果时。dcl 会先收尾，再以非零状态退出。

长回答只要持续收到数据，就可以超过 300 秒。流式响应在已有内容之后空闲超时、且未启用恢复时，dcl 保留已收到的部分回复，并以非零状态退出。`stream-json` 的 `result` 此时带有 `is_error: true` 和 `stop_reason: "stream_error"`。需要继续同一会话时，可用 `--resume <ID>` 发起新一轮。配置和重试条件见[流式请求超时与重试](./providers.md#流式请求超时与重试)。

## 权限

普通新会话默认是 [auto](./auto-mode.md)，并非 `ask`。普通文件编辑和未命中危险规则的命令可以直接执行。单向 `-p` 没有审批端；例如显式选 `--permission-mode ask` 后，工具仍需审批又无人应答时，该调用会被**拒绝**，模型可能收到：

```
Permission to use <tool> was not granted: no approval host is available in this session. Grant it with --allowed-tools or a permission mode.
```

模型仍可能正常完成本轮，退出码为 0。检查 `result.permission_denials` 和工具结果；只为确实需要的操作设置允许规则，或用 `--permission-mode dont-ask` 拒绝仍需确认的操作。

待办和任务列表等只影响 dcl 自身状态的工具通常无需审批。

## 压缩会话

`-p` 模式可以对已有会话执行 `/compact`。dcl 直接向提供商请求压缩，跳过普通对话回合：

```bash
dcl -c -p "/compact 保留接口设计的讨论" < /dev/null
```

- 通常配合 `-c`（继续最近的会话）或 `--resume <ID>` 使用；后面的文字是可选的压缩要求。
- 成功时，文本输出显示压缩了多少条消息，`json`、`stream-json` 以 `result` 报告结果。之后继续这个会话时，已调用的技能内容仍然保留，包括委派任务时用过的 [task-template](./skills.md#task-template)。
- 关于摘要中的任务状态和旧工具输出，见[压缩时保留哪些内容](./context-and-cost.md#压缩时保留哪些内容)。

脚本也可以用 `/help`、`/status`、`/context`、`/cost`、`/history` 和 `/model` 在本地查询。支持的参数和同名技能的匹配顺序见 [SDK 与 print 模式的本地斜杠命令](./sdk.md#本地斜杠命令)。

## 记录完整过程

```bash
dcl --output-format stream-json --verbose --max-requests 60 \
  -p "$(cat task.md)" < /dev/null > run.jsonl 2> run.err
```

PowerShell：

```powershell
Get-Content -Raw -Encoding utf8 task.md | dcl -p --output-format stream-json --verbose --max-requests 60 > run.jsonl 2> run.err
```

`run.jsonl` 中常用事件：

| `type` | 含义 |
|---|---|
| `tool_start` | 工具调用开始，含 `id`、`name` 和 `input` |
| `tool_result` | 用 `id` 对应调用，含 `is_error` 和 `output` |
| `error` | 请求或引擎错误 |
| `request_attempt` | 模型请求尝试和重连通知，`outcome` 为 `retry_wait` 或 `post_content_retry` 时，表示仍在处理本轮 |
| `result` | 最终结果，含 `is_error`、`result`、`session_id` 和用量 |

`stream-json` 同时输出参考协议的 `system`、`assistant`、`user`、`result` 消息，SDK 和多轮会话的用法见 [SDK 与 stream-json 协议](./sdk.md)。

`run.err` 包含引擎日志（`INFO`/`ERROR`），排查接口错误时先看这里。

需要核对实际发给模型的请求体、原始响应和每次 HTTP 重试时，可以加上 `--record-requests`。记录单独保存在数据目录的 `diagnostics/request-records/<会话ID>/`，用 `result.session_id` 对应的 ID 运行 `dcl requests <会话ID>` 查看。正文不脱敏，具体用法与分享前的检查说明见[请求记录](./request-recording.md)。
