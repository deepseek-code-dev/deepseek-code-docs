# ACP 服务（dcl acp）

`dcl acp` 在标准输入输出上提供 [Agent Client Protocol](https://agentclientprotocol.com)（ACP）服务。支持 ACP 的编辑器和远程客户端（例如 Zed、ds-harness-remote）可以把 dcl 当作后端：新建会话、发送提示词、实时查看回复和工具调用、审批工具、中断，以及浏览和恢复已有会话。

每个会话复用一个非交互 dcl 子进程，不必每轮重启 MCP 服务器；切换模型时换一个新进程，空闲 10 分钟后关闭。要在 `dcl --resume` 或 Desktop 中查看同一会话，须使用同一执行端和数据目录，不能跨账号自动共享。

要在 Rust 程序中接入自己的引擎，不启动 `dcl` 子进程，见[复用 ACP 和 app-server 的示例](./app-server.md#rust)。

## 启动

```bash
dcl acp
```

客户端负责启动这个进程并通过 JSON-RPC 2.0（每行一条消息）与它通信，一般不需要手动运行。常用的启动参数放在 `acp` 之前：

- `--data-dir <目录>`：使用指定的数据目录，默认与 dcl 相同（`DEEPSEEK_CODE_DATA_DIR` 或 `~/.deepseek-code`）。
- `--permission-mode <模式>`：每个回合使用的权限模式，例如 `ask` 让每次需要确认的工具都经客户端审批。不传时沿用 dcl 的默认值。

```bash
dcl --permission-mode ask acp
```

环境变量 `DCL_ACP_MODEL` 可以指定初始模型（`provider::model` 或模型 ID），**加载旧会话时也优先于保存的模型**。

最小请求顺序如下。逐行发送，等上一步响应后，把 `SESSION_ID` 换成 `result.sessionId`。`cwd` 换成本机已有目录，Windows 可写 `C:/work/demo`。

```jsonl
{"jsonrpc":"2.0","id":1,"method":"initialize","params":{"protocolVersion":1}}
{"jsonrpc":"2.0","id":2,"method":"session/new","params":{"cwd":"/work/demo","mcpServers":[]}}
{"jsonrpc":"2.0","id":3,"method":"session/prompt","params":{"sessionId":"SESSION_ID","prompt":[{"type":"text","text":"总结 README"}]}}
```

## 支持的方法

- `initialize`：协议版本 1，声明支持加载会话（`loadSession`）和会话列表（`sessionCapabilities.list`）。`authenticate` 只返回空对象，不能用它设置模型凭据。
- `session/new`：在已存在的绝对目录中新建会话。第一次发送提示词时创建会话记录。
- `session/prompt`：同一会话一次只接受一个回合。`prompt` 数组支持 `text`、`resource_link`（把 URI 转成 `@` 提及）和 `resource`（嵌入 `resource.text`）；不支持的块会跳过，最终没有文本时报错。完成时看 `result.stopReason`：正常结束为 `end_turn`，取消为 `cancelled`，达到输出上限且无法继续时为 `max_tokens`。输出到达上限不是 RPC 错误；断流等其他失败仍返回错误。
- `session/cancel`：中断正在执行的回合。该回合在会话中记为已取消，会话随后可以继续使用。
- `session/list`：按更新时间从新到旧列出会话，可用 `cwd` 只列某个目录的会话，每页 100 条，用返回的 `nextCursor` 继续读取。已归档的会话不列出。
- `session/load`：传 `sessionId` 和已存在的绝对目录 `cwd`。先用 `session/update` 回放保存的对话，再返回响应，不重发 `sessionId`。回放的工具调用 ID 与实时回合中的相同，客户端可以据此去重。`new` 和 `load` 都不会按客户端传入的 `mcpServers` 动态配置服务器，请先[配置 dcl MCP](./mcp.md)。
- `session/set_model`：为之后的回合切换模型。

回合中的输出通过 `session/update` 推送：

- `agent_message_chunk`：回复正文。
- `agent_thought_chunk`：思考内容。
- `tool_call` 与 `tool_call_update`：工具调用、执行结果和状态。Bash 的结果显示为终端输出。
- `user_message_chunk`：仅在加载会话回放历史时出现。

## 模型

能确定模型时，`session/new` 和 `session/load` 的响应带有 `models`。未设置 `DCL_ACP_MODEL` 时：

- `availableModels`：所有已启用 provider 中已启用的文本模型，ID 形如 `provider::model`。
- `currentModelId`：新会话为 dcl 的默认模型（`/model` 保存的默认值，或默认 provider 的第一个模型）；加载的会话为它上次使用的模型。

用 `session/set_model` 传入列表中的 ID 即可切换，切换对之后的回合生效。

## 工具审批

需要确认的工具调用会以 `session/request_permission` 发给客户端，选项为单次允许（`allow_once`）、本会话允许（`allow_always`，规则与 [Codex 协议服务的 `acceptForSession`](./app-server.md#审批) 相同，只对当前会话生效）和单次拒绝（`reject_once`）。拒绝的工具不会执行，模型会收到拒绝结果并继续回复。审批等待期间发送 `session/cancel` 会中断该回合，工具不会执行。

回复时沿用服务端的请求 `id`，例如 `{"jsonrpc":"2.0","id":7,"result":{"outcome":{"outcome":"selected","optionId":"allow_once"}}}`。未选择允许选项时按拒绝处理。哪些工具需要确认，取决于[权限规则](./permissions.md)。

## 快速验证

应用源码仓库中的 `scripts/acp_smoke.py` 是一个最小 ACP 客户端。它会调用模型，**默认自动同意审批**。建议在测试项目中先拒绝审批：

```bash
ACP_REJECT=1 DCL_ACP_ARGS='--permission-mode ask' python3 -u scripts/acp_smoke.py dcl "$PWD" "用 Bash 执行 echo hi" "上一步结果如何？"
```

```powershell
$env:ACP_REJECT = '1'; $env:DCL_ACP_ARGS = '--permission-mode ask'
py -3 -u scripts/acp_smoke.py dcl $PWD.Path "用 Bash 执行 echo hi" "上一步结果如何？"
```

脚本依次发送提示词、列出该目录的会话，重启 `dcl acp` 并加载会话，打印回放的历史。`DCL_ACP_ARGS` 给 dcl 传额外参数；`ACP_CANCEL=6` 会在最后一条提示词发出 6 秒后取消它。
