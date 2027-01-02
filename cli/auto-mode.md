# 自动权限模式

`auto` 是普通新会话的默认权限模式。先用本地规则判断，只有部分调用才用可选的分类模型。**切换到 Auto 不等于开启分类器。**

## 规则

显式拒绝和工具禁用直接生效，显式询问仍要求确认。没有单独授权时：

- **直接放行**：只读工具、普通文件编辑、未命中[危险规则](./dangerous-commands.md)的 Bash / PowerShell、`TodoWrite`、`TaskCreate`、`TaskUpdate`、只读 MCP 和 `GitHub` 操作、`Config` 读取、`Agent`、`team`、`SendMessage`、`TaskStop`、`Python`、`Node`、`Browser`、`cua_js`。`WebFetch` 访问公网标准端口 HTTPS 通常直接放行。沙箱代理也允许这类连接超出允许列表，但仍执行[沙箱拒绝列表](./sandbox.md#网络)。
- **人工确认**：危险 Shell 命令、[受保护路径编辑](./permissions.md#始终需要确认的位置)、本机或内网 `WebFetch`、非只读 MCP、`GitHub` 和 `Config` 写入、`CronCreate`、`CronDelete`、`ScheduleWakeup`。MCP 是否只读由服务元数据决定，`node_repl` 不算只读。
- **交给分类器**：未归类的工具、未预先放行的公网 HTTP 或非默认端口 HTTPS `WebFetch`，以及沙箱代理需要判断的其他连接（包括本机、内网、明文或其他端口）。`WebFetch` 真正发出明文请求前还需[单独授权](./web-fetch.md#明文-http-的四档授权)。

未命中危险规则不代表脚本已经审计。用 Bash 运行 `python`、`awk` 或其他脚本仍按 Shell 判断，直接调用 `Python`、`Node`、`Browser`、`cua_js` 则直接放行，不经过分类器，`Confirm` 和 `Deny` 规则仍然有效。Auto 不采用针对 Bash、PowerShell、Browser、SSH、Agent、Task 或 team 的整类或带通配符的宽泛放行规则；危险 Shell 命令即使匹配具体放行规则仍须确认。

在 Shell 中运行 `gh` 与直接调用 `GitHub` 的审批不同，见[GitHub 写入规则](./permissions.md#github-工具与-bash-中的-gh-怎么选)。

## 配置分类器（可选）

不配置也能启动和使用 `auto`，不会因为缺少分类器而跳过此模式。要启用分类器，在交互会话里输入：

```text
/permissions auto-config set {"enabled":true,"classifier":{"kind":"current"}}
/permissions auto-config show
```

- `classifier.kind`：`current` 使用当前会话的模型；`named` 配合 `provider_id`、`model_id` 指定另一个模型。
- `timeout_ms`：单次判断的超时，100 到 60000，默认 15000。
- `max_input_tokens`：256–32768，默认 8192；按 UTF-8 字节估算，不是精确 token。
- `failure_policy`：默认 `manual`；兼容读取旧的 `deny` 配置，有交互审批宿主时分类器异常统一转人工确认。

`/permissions auto-config off` 关闭分类器。如果当前 CLI 会话正在使用 `auto`，也会切回 `ask`。想只用本地规则时，再执行 `/permissions auto`；需要分类的调用在交互式 CLI 中转人工确认。Desktop 的审批行为见[自动权限与分类器](../desktop/configuration/permissions.md#自动权限与分类器)。

### 支持的分类器传输

分类器需要已启用的文本模型和可用的 API Key。支持：

- 没有 `builtinId` 的 OpenAI Chat Completions 或 Anthropic Messages 直连提供商；
- `openai-responses`：
  - `builtinId=openai` + `model.api=openai-responses`；
  - 普通 provider（没有 `builtinId`）+ `model.api=openai-responses`。

其他内置 provider 传输（Azure、Codex、Bedrock、Google 等）仍然不支持作为分类器。`classifier.kind=current` 只有在当前主模型属于上述组合时才可用；否则会提示分类器不可用，未知工具转人工。

## 使用

```bash
dcl -m deepseek-flash --api-format anthropic --permission-mode auto -p "创建 hello.txt，内容为 hi"
```

交互模式里用 `/permissions auto` 切换。也可以在工具审批菜单选择启用并切换到 Auto；首次配置会选择当前模型及 `manual` 失败策略，已有分类器、超时和预算配置保持不变。成功提交后，状态栏即时显示 Auto 模式。

分类器未配置、不可用、超时、返回无效、输入超限、缺少可验证的用户授权或返回 `deny`，都表示**不能自动批准**。交互式 CLI、连接前台的 Worker 和可应答的 SDK 宿主会收到人工审批请求；没有审批宿主时不执行。这不是显式 deny 规则，后者直接拒绝。Desktop 对未获分类批准的调用会拒绝，见[两端差异](../desktop/configuration/permissions.md#自动权限与分类器)。

## 项目外路径与危险操作

项目外路径本身不代表危险。Auto 可以读取、搜索和列出任务相关的外部目录，普通跨目录开发、文档维护和可逆文件编辑直接放行；受保护路径保留现有审批检查。

获准执行的 `Write`、`Edit`、`MultiEdit`、`NotebookEdit` 只获得本次调用目标文件的临时访问权限，不会把父目录加入永久允许列表，也不会放开其他会话。切换离开 Auto 后，该临时权限不再生效。

命中 Bash 危险规则的调用先请求人工确认；批准后只有本次经过校验的确切命令可执行，后续命令仍重新检查。Ask 和 Accept-edits 下也支持这种单次批准。操作系统权限和配置的沙箱限制仍然有效。没有审批宿主时，需要确认的操作不执行。

## 限制

- 分类器异常不计入拒绝次数；拒绝次数仅用于统计，不设置连续或累计次数上限。每次调用独立审批，被拒绝的调用会把原因返回给模型，后续调用仍可继续审批。
- 分类器收到工作区、可验证的用户授权文字、先前的工具调用名和参数，以及本次拟执行的调用。不会把工具返回的正文当作授权发给分类器。选择其他提供商前，请考虑这些参数是否包含敏感信息。
- DeepSeek 在 Anthropic 协议下会先返回思考内容再给出判断，dcl 会跳过思考，只解析唯一的文本答案。

## 相关文档

- [权限模式与工具审批](./permissions.md)
