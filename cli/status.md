# 状态查看

`/status` 显示当前会话、模型、用量和各项服务的状态，不调用模型。

任务执行期间也可以输入 `/status`，前台会在独立页面显示状态，不必等待当前工具完成。按方向键滚动，按 `Esc` 或 `q` 返回原对话，原有输入保留；任务在查看期间继续执行。页面显示打开时的状态，再次执行命令可更新。此时输入 `/status --check` 会提示使用 `/status` 查看状态；连通性检查请在本轮结束后执行。前台执行和附着到 Worker 的交互都支持这一行为。

## 各项含义

**会话**：`Session name` 是会话名，没有时提示用 `/rename` 命名；`Session ID` 可用于 `dcl --resume <ID>`。输入 `/copy-session-id` 可复制完整会话 ID，空闲、运行中及附着 Worker 时均可用。`cwd` 是当前项目目录，`Data directory` 是实际使用的[数据目录](./data-directory.md)。

**模型与路由**：`Provider` 和 `Model` 表示当前使用的[提供商和模型](./providers.md)。`Routing` 区分 `automatic` 和 `selected provider`。`API endpoint` 只显示协议、主机和端口。`Transport` 是主对话最近一次收到响应的请求实际使用的通道：`WebSocket` 或 `HTTP`；切换模型或提供商后，发出下一次请求才会更新。生成标题、压缩等辅助请求不计入。没有记录时显示 `known after the next request`。`API key` 为 `configured (not verified)` 表示本地有凭据，**不代表已验证有效**；`missing` 表示没有配置。使用 Anthropic OAuth 时会显示本地登录或过期状态，不检查服务端刷新结果。

**模式和权限**：`Mode` 是决定可用工具、技能和 MCP 服务的[工作模式](./modes.md)，不同于决定是否询问的 `Permission mode`（[权限模式](./permissions.md)）。`Sandbox` 显示[沙箱](./sandbox.md)状态。

**用量与窗口**：`Token usage` 是本会话累计输入与输出量，包括当前轮已返回的统计，并按请求 ID 去重。它不等于当前上下文占用。

- `Context window` 单独显示[当前模型的窗口容量](./providers.md#手工编辑-config-json)。尚未发起请求或当前输入量未知时，已知容量仍然显示。
- `Context usage` 优先使用最新请求的服务端输入统计，缺失时使用该请求的完整估算，并注明 `estimated last request`。有容量和输入量时才计算剩余百分比。
- 包含图片或不透明压缩内容的请求可能无法在本地完整估算。最新请求尚无完整统计时，显示同一会话、同一模型最近已报告的输入量，注明 `last reported input; latest request input not yet available`，此时不计算当前剩余百分比；没有历史统计时显示 `pending`。搜索等辅助请求的用量计入累计量，但不替代主对话的上下文占用。
- 尚无请求时显示 `not available (no request yet)`；未知模型既无显式窗口也无默认值时，仅窗口容量显示 `unknown`。已有输入统计仍可单独查看。

- [压缩](./context-and-cost.md#查看压缩结果)提交后显示 `estimated after compact`，按有效摘要、保留消息和已知指令与工具开销重新估算。只有与当前压缩边界、模型和提供商匹配的主请求才能更新它，压缩前或切换前发出的请求即使晚到也不算。图片、不透明状态或未知开销造成部分估算时只显示 `about … used`，不报剩余比例。
- `Compactions` 是本会话成功提交的压缩次数。手动、自动和超限恢复各按提交计一次，分段重试、失败或提交前取消不计。重启保留，分支从零开始。无法区分旧历史中的继承记录时显示 `unknown (legacy history)`，只知道升级后次数时注明 `since upgrade`。

**工具**：`Worker` 显示后台进程的状态和可用的 PID；`MCP servers` 列出运行中和已配置的服务数量，并在下方逐个展示。`Built-in tools` 按当前模式统计。实际提供哪些定义取决于本次请求；符合条件的按需工具可用 [ToolLoad](./tools.md#工具目录与加载) 加载。检查超时会显示 `snapshot unavailable (inspection timed out)`，不表示没有工具。`Language servers` 是已安装的语言服务器数量，详细情况用 `/lsp` 查看。

MCP 的"运行中"来自管理器的记录，dcl 不会为此向服务发送协议级的健康检查。

## 验证模型真的可用

`Reachability` 默认不检查。`/status --check` 只探测 HTTP 连通性，不发送凭据或模型请求。要确认 API Key 有效、模型能正常回复，用 `/test`，它会发送一个很小的真实请求，可能计费。

## 缺失目录的只读会话

当会话的项目目录或绑定的 worktree 已不存在而以只读模式打开时，`/status` 只读取已保存的会话元数据，不探测 Worker、MCP 服务或语言服务器：

- `Workspace` 标明实际缺失的目录与 `(missing · read-only)`，并附 `Reason` 说明原因；
- `Model` 标注 `(display only)`（即使原提供商或模型已从配置中删除/禁用仍可显示）；
- `Messages` 显示已保存消息数，`Permissions` 与 `History` 提示当前为只读模式及可用的历史查看命令（`Ctrl+O`、`/history`、`/export`、`/copy`）。
