# 权限模式与工具审批

普通新会话默认使用 `auto`。希望改文件前先确认，可运行 `dcl --permission-mode ask`，或在会话中输入 `/permissions ask`。权限模式决定工具是否需要审批；命令实际能写哪些目录、能否联网还取决于[沙箱](./sandbox.md)。

## 权限模式

| 模式 | 行为 |
|---|---|
| `auto`（默认） | 本地规则放行读取、普通编辑和未命中[危险规则](./dangerous-commands.md)的 Shell 命令。危险命令、受保护路径编辑等要求确认。仅部分调用交给可选的[分类器](./auto-mode.md) |
| `ask` | 读文件、搜索和工作区内的只读 Shell 命令通常直接执行；未授权的文件修改和其他命令先询问 |
| `accept-edits` | 自动接受普通编辑，受保护路径仍会询问。Shell 查询同 `ask` |
| `plan` | 查询、写指定计划文件、运行未命中危险规则的非 PTY Shell 命令。拒绝 Python、Node 及其他直接文件修改，不是只读沙箱。见[计划模式](./plan-mode.md) |
| `dont-ask` | 不询问：需要审批的调用一律拒绝，已放行的规则照常生效 |
| `bypass` | 跳过常规审批和危险命令检查，保留显式拒绝、工具禁用及沙箱。不同于[完全访问](#完全访问) |

`Shift+Tab` 依次切换 `ask` → `accept-edits` → `plan` → `bypass` → `auto` → `ask`。未配置分类器也能进入 `auto`。`dont-ask` 不在这条循环中，可用 `/permissions dont-ask` 进入；从该模式按 `Shift+Tab` 回到 `ask`。[设置面板](./settings.md)的轮换列表不同。

输入 `/permissions`，用 `←` / `→` 查看 **Recently denied**（本会话拒绝记录）、**Allow**、**Ask**、**Deny**、**Auto mode** 和 **Workspace**。选 **Add a new rule…** 添加规则，选已有会话规则可删除；命令行和设置文件中的规则只读。用 **Add directory…** 添加工作目录。

在深度推理回合中，如果有人能回答问题（包括能回答的 SDK 宿主），`ask`、`accept-edits` 和 `plan` 会要求模型在执行破坏性操作前先向用户确认。在 `bypass`、`auto`、`dont-ask` 下，或在无人应答的 `--print` 或 SDK 会话中，模型不再单独询问：不执行任务不需要的破坏性操作，必须执行的则在最终答复中说明。这条提示不改变上表的工具审批规则。

只读的 shell 命令指 `ls`、`cat`、`grep`、`find`（不含 `-exec`、`-delete`）、`git status`/`log`/`diff` 等只查看内容的命令，用管道或 `&&` 连接时每一段都必须只读。在 ask 和 accept-edits 模式下，这类命令的路径参数还必须都在工作目录内：`cat /etc/hosts`、`ls ..`、以 `~` 开头或含 `$` 变量的参数仍然会询问。显式的 ask 或 deny 规则（例如 `/permissions ask Bash(ls *)`）优先。Plan 模式允许更广泛的非危险 Shell 命令，包括构建、测试和依赖安装，同时保留危险命令拦截和显式规则。

`TodoWrite`、`TaskCreate`、`TaskUpdate` 只修改应用自己的记录，通常无需审批，Plan 期间仍受限制。允许启动 `Agent` 不等于批准它的每个工具调用。`Python` 和 `Node` 也不按只读 Shell 命令处理，见 [Python 与 Node 规则](#python-与-node-规则)。

### GitHub 工具与 Bash 中的 gh 怎么选

在 `ask`、`accept-edits`、`plan` 和 `dont-ask` 模式下，Bash 或 PowerShell 遇到 `gh pr create`、`gh pr merge`、`gh pr comment`、`gh issue create` 或 `gh issue comment` 会拒绝执行，并提示对应的 `GitHub` 操作。例如，创建 PR 要用 `pr_create`；工具尚未加载时，先调用 `ToolLoad({"names":["GitHub"]})`。加载不等于批准，写入仍按当前模式审批；`plan` 不允许写入。

`auto` 和 `bypass` 不做这项拦截。其他模式下，如果有显式 allow 规则匹配命令（如 `Bash(gh pr create:*)`），或当前会话不能调用或加载 `GitHub`，Shell 也按原有权限规则处理；命中的 deny 规则仍然优先。

操作名、参数和限额见 [GitHub 工具](./tools.md#github)。以下说明批准前要看的分支、推送目标和检查结果。

查看仓库用 `gh repo view`；查看或列出 issue、PR 用 `gh issue view`、`gh issue list`、`gh pr view` 或 `gh pr list`。看差异用 `gh pr diff`，查工作流运行用 `gh run list` 或 `gh run view`，其他 API 查询用 `gh api`。工具的每次写入都按当前模式审批，不会自动重试；提交后若返回 `outcome:"unknown"`，先查 GitHub 核实结果。

### GitHub 工具：准备和创建 PR

在要提交的分支上调用 `GitHub({"operation":"pr_prepare"})`。这是只读检查：它用 `gh` 确认登录账号和 Git 协议；如果当前仓库是 fork，默认向父仓库的默认分支提 PR。可用 `repo:"owner/name"` 和 `base` 改目标，用 `head` 指定另一个本地分支。

`head` 部分列出本地与远端 SHA，以及是否已推送、哪端领先或是否已分叉。工具不执行 `git fetch`；本地缺少判断祖先关系所需的提交时，`state` 返回错误而不猜测。若远端分支存在，`compare` 列出领先和落后的提交数、前 20 条提交标题、改动量最大的 30 个文件及总增删行数。GitHub 的比较接口最多返回 300 个文件；达到上限时 `files_may_be_incomplete:true` 表示统计可能不完整。结果还列出该源分支已有的开放 PR，以及目标仓库的 PR 模板和 CONTRIBUTING 前 40 行的节选。某项查询失败时，可继续使用其他字段。

例如，`GitHub({"operation":"pr_create","title":"修复导出时的空行","body":"保留最后一行的换行符。","push":true,"draft":true})` 会请求创建草稿 PR：

1. 同一目标仓库、目标分支已有来自该源仓库所有者和分支的开放 PR 时，直接返回 `outcome:"existing"`、编号和 URL；即使传了 `push:true` 也不推送。
2. 默认不推送。远端分支不存在或其 SHA 与本地不同时，返回 `not_applied`；请先自行推送，或传 `push:true`。从 fork 向其他所有者提 PR 时，工具自动补全 `owner:branch`。
3. `push:true` 的审批会写明将哪个分支推到哪个**源仓库**。批准后使用 `gh` 对该主机配置的 SSH 或 HTTPS 地址，不使用 `origin` 的 URL，也不强推。推送失败不会创建 PR，结果附上 Git 错误末尾。
4. `draft` 默认为 `false`。正文经 stdin 提交。创建请求发出后若超时或连接中断，结果为 `unknown`，不会自动重试；请先用 `pr_prepare` 查看是否已创建。`pushed:true` 表示本次 Git 推送已成功，不等于 PR 已创建。

### GitHub 工具：PR 审查讨论

想知道 PR 能否合并、哪些检查没过，可调用只读的 `GitHub({"operation":"pr_status"})`。不传 `number` 时查看当前分支的 PR；查看指定仓库的 PR，例如 `GitHub({"operation":"pr_status","repo":"owner/name","number":66,"log_lines":20})`。

结果包含 PR 状态、草稿标记、源分支与目标分支、头提交 SHA、合并状态、审查决定、未解决讨论总数，以及文件数、增删行数和提交数。`checks` 分别统计通过、失败、等待和跳过的检查；`checks.failing` 列出所有未通过的检查及其链接，包括等待和跳过的检查。

最多为 3 个失败的 GitHub Actions 检查附上 `log_tail`：每份取失败步骤日志末尾 40 行，`log_lines` 可改为 0–200（0 表示不查日志），每份最多 8 KiB。外部 CI 只提供链接，不读取日志。如果日志尚不可用或讨论数查询失败，相应字段会返回 `{"error":"…"}`，不影响已经取得的 PR 状态。

需要查看或回复具体讨论时：

- `pr_review_threads`（只读）：按 PR 编号 `number` 查看未解决的讨论；`include_resolved:true` 也列出已解决的讨论。`total_count` 是整个 PR 的讨论数，`unresolved_count` 只统计本页；将 `next_cursor` 作为 `cursor` 传入可继续翻页。
- `pr_reply`（写入）：用列表返回的 `thread_id` 和非空 `body` 回复该讨论，成功后返回新评论的 URL。
- `pr_resolve_thread`（写入）：按 `thread_id` 将讨论标记为已解决；传 `resolve:false` 可重新打开，成功后返回 `resolved` 状态。

### 完全访问

普通启动即可切换到 `bypass`。`--allow-dangerously-skip-permissions` 只为兼容保留；`--dangerously-skip-permissions` 直接以 `bypass` 启动，不能和 `--permission-mode` 同用。首次交互启动的警告及目录信任见[启动时的确认](./interface.md#启动时的确认)。

`dcl --yolo`（等同 `--full-access`）默认进入 `bypass`，首次使用另有警告。**仅在本次启动处于 `bypass` 时**，完全访问才忽略普通工具的 deny 规则并让命令在沙箱外运行。显式指定其他 `--permission-mode` 或切出 `bypass` 时按当前模式检查。只在可随时丢弃的机器上使用。

完全访问生效时，`ApplyPatch` 可以通过绝对路径修改工作区外的文件。修改已有文件仍需先读取，文件在读取后有变化则要重新读取。补丁仍会拒绝 `..` 路径和符号链接目标。普通 bypass 下，补丁范围仍限于工作区和通过 `--add-dir` 或 `/add-dir` 添加的目录。

**子代理继承完全访问**：主会话以完全访问运行且处于 `bypass` 时，它启动的子代理也有完全访问，同样忽略 deny 规则、不进沙箱。只读代理仍不能修改文件。`ToolScript` 脚本里的工具调用也一样。

完全访问启动还会自动开启[请求记录](./request-recording.md)，保存未脱敏的模型请求体和原始响应。可用 `DEEPSEEK_CODE_RECORD_REQUESTS=0` 或数据目录 `config/settings.json` 中的 `"requestRecording": { "enabled": false }` 显式关闭；环境变量优先于配置，`--record-requests` 则始终强制开启。

**网络例外**：`Browser` 和以 `http://` 为目标的 `WebFetch` 即使在完全访问下仍检查显式规则。普通批准或切换 `bypass` 都不能替代[明文 HTTP 授权](./web-fetch.md#明文-http-的四档授权)。所有模式仍受操作系统权限限制。

bypass 也跳过 `PreToolUse` Hook 提出的 ask 审批，Hook 的明确拒绝仍会阻止执行。父会话切换权限模式时，运行中的子代理跟随新模式；切到 bypass 后，等待中的普通工具审批会自动继续，包括本机和内网的 WebFetch。详见[子代理协作](./plan-mode.md#子代理协作)。

## 审批提示

需要确认时，dcl 先显示要执行的内容，再在输入框的位置给出选项菜单。修改文件时显示这次修改会产生的差异：

```text
Edit file
src/calc.py
      5  def divide(a, b):
      6 +    if b == 0:
      7 +        raise ValueError("division by zero")
      8      return a / b
───────────────────────────────────────────
 Do you want to make this edit to calc.py?
 ❯ 1. Yes
   2. Yes, allow all edits during this session (shift+tab)
   3. Allow for this session
   4. No
 ↑↓ select · enter confirm · tab to amend · esc to cancel
```

- `↑`/`↓` 选择、`Enter` 确认，也可以直接按数字键。
- **Yes** 只批准这一次。**No** 或 `Esc` 不执行并停止本轮，显示 `⎿ Interrupted · What should DeepSeek Code do instead?`。要拒绝后继续，请[补充说明](#用-tab-补充说明)。
- 回答后审批框清除，对话记录保留调用结果。内容过长时末尾标出省略行数。其他工具如提供记住规则的选项，注意范围可能是**整个工具**，而非当前参数。保存到项目的 `.claude/settings.local.json` 后会影响后续会话；保存失败会提示，规则在本会话仍有效。

### 本会话文件编辑授权

`Write`、`Edit`、`MultiEdit`、`NotebookEdit` 的 **Yes, allow all edits during this session** 切换到 `accept-edits`；**Allow for this session** 只放行本会话后续普通编辑，不切换模式。项目外编辑只临时授权确切目标，不放开父目录。`ApplyPatch` 单独列出补丁路径，不提供创建整类补丁授权的选项。

### 本会话 Bash 授权

**Allow for Session** 允许当前会话后续非危险 Bash，包括复合命令，不代替上面五项 `gh` 写操作的检查。危险命令不提供此项，也不受已有会话授权覆盖。

这两种会话授权只在参数校验和审批成功提交后生效，不写入配置或数据库。拒绝、取消、过期或重复审批不会留下授权。重连同一运行中的 Worker 时保留；新会话、复制会话、子代理和冷启动恢复不继承。显式询问或拒绝、受保护路径、工具禁用、Hook、Plan 边界和沙箱继续生效。

在 `/permissions` 的 **Allow** 页选择 **Session edits** 或 **Session Bash** 撤销，也可用以下命令。撤销只影响后续调用。

```text
/permissions edit-session show
/permissions edit-session revoke
/permissions bash-session show
/permissions bash-session revoke
```

### 用 Tab 补充说明

选中"Yes"或"No"时按 `Tab`，这一项变成输入框，可以补一句话给模型：

```text
 Do you want to proceed?
 ❯ 1. Yes, use -5 instead
   2. Allow for Session
   3. No
 enter confirm · esc to cancel amend
```

- **Yes + 说明**：这次调用照常执行，执行结果之后，模型会收到你写的这句话，例如"用 -5 代替"，它会据此继续。
- **No + 说明**：这次调用不执行，模型收到拒绝结果和你的说明（例如"保留 README，回复 ok 就行"），然后按说明继续，这一轮不会停止。
- 说明保存在会话记录中，属于你自己的话；之后的对话、恢复和复制会话时都会带上，不会混进工具输出。
- 再按 `Tab` 或 `Esc` 退出输入，回到普通选项；输入框为空时按 `Enter` 等同于直接选这一项。
- 对话记录里，被拒绝的调用显示为 `Rejected` 或 `Rejected: 你的说明`。

### 切换到自动模式

尚未使用 `auto` 且能准备自动配置时，普通审批菜单在 No 之前增加切换 Auto 的选项。出现选项不表示当前模型一定支持分类。编号随前面的选项变化，例如 Bash 的第 3 项、文件编辑的第 4 项：

```text
   3. Yes, do not ask again · enable and switch to auto mode
```

选它会批准本次调用，在审批成功提交后切换模式并更新状态栏。首次设置与保留已有设置的区别见[自动模式](./auto-mode.md#使用)。

### 核对命令与其他审批入口
- Bash 先显示说明，再在虚线之间显示完整命令；Python 和 Node 显示完整代码、`env` 的键值、`cwd`、`interpreter` 和 `save_name` 将写入的 `temp/` 目标（Python 另有 `conda`，Node 另有 `description`、`timeout` 和后台意图），其他工具显示工具名和格式化后的输入（最多 12 行）。
- Python 和 Node 审批不提供 **Allow for Session**，批准只针对当前调用，不能通过菜单记住整类调用；用户显式输入的 `Node(*)` 规则仍可用，但等价于允许任意源码。见 [Python 与 Node 规则](#python-与-node-规则)。
- 文本审批时输入 `1`、`y`、`yes`、`是` 或 `允许` 仅放行这一次。选 `2` 前先看提示：`2 yes for this session` 只在本会话生效；`2 save project rule for this and future sessions` 对应菜单中的 `Always allow in this project: <规则>`，在本项目以后的会话中也生效。只有被采纳的答复才会保存规则。
- 连接了[远程控制](./remote-control.md)时，远程客户端同样会收到这个请求，哪一方先回答就以哪一方为准。

### 访问新网站

在 ask、accept-edits 等需要域名审批的模式下，`WebFetch` 访问一个新主机前会询问：

```text
Fetch
  https://example.com/
  DeepSeek Code wants to fetch content from example.com
───────────────────────────────────────────
 Do you want to allow DeepSeek Code to fetch this content?
 ❯ 1. Yes
   2. Always allow in this project: WebFetch(domain:example.com)
   3. No
```

- 常见文档站点（`docs.python.org`、`developer.mozilla.org`、`doc.rust-lang.org` 等）和 Claude Code 一样预先放行，不询问。
- 第 2 项把 `WebFetch(domain:example.com)` 保存为项目规则。
- Plan 模式的公网 `WebFetch` 不因访问新域名而询问，不保存永久域名规则，也不切换模式；显式 ask/deny、工具禁用、Hook 和沙箱仍然生效。
- `auto` 默认放行公网标准端口 HTTPS，其他情况见[自动模式](./auto-mode.md#规则)。`bypass` 跳过普通域名审批。`dont-ask` 或没有审批宿主的 `-p` 只拒绝仍需确认的请求，并非拒绝所有新域名。
- `/deep-research` 启动的研究代理可以直接访问公网网页（这是你明确发起的联网研究），deny 规则对它们仍然有效。

bypass 模式可以直接访问本机和内网地址。需要审批的模式下，本机和内网地址的 Fetch 使用单次审批，只显示 Yes/No，不提供域名记忆或切换 Auto 选项。普通 allow 规则不会跳过这项审批；批准后仅本次确切 URL 可访问，`dont-ask` 或没有审批宿主时不执行。已配置的审批 Hook 仍可按本次请求作出决定。

明文 HTTP 还需[单独授权](./web-fetch.md#明文-http-的四档授权)。命令访问允许列表外主机见[沙箱网络](./sandbox.md#网络)。

### ToolScript 内的工具审批 {#nested-tools}

允许执行一个 [ToolScript](./toolscript.md#permissions) 脚本，不等于放行里面的所有工具。比如脚本先读文件、再运行命令、最后写回文件，dcl 会分别检查 `Read`、`Bash` 和编辑工具的实际参数。权限模式、计划限制、工具允许列表、钩子和沙箱仍按各自的规则生效。执行过程中权限发生变化，后面的调用按更新后的规则判断。

- `tools.mcp('docs', 'search', input)` 按 `mcp__docs__search` 检查，不按 `ToolScript` 或 `mcp` 匹配。审批时核对服务、工具名和具体参数。
- 有[快捷方法](./toolscript.md#shortcuts)的按需工具在脚本内可以省去 `ToolLoad`，省去的只是加载工具定义。`tools.has()` 不等于获得权限。彻底停用的工具仍不可用，启动语言服务器、访问外部服务或委派任务仍可能要求确认。
- 某次调用被拒绝时，该操作不会执行。此前已完成的操作不会自动撤销。脚本若捕获异常后正常返回，仍要检查[调用统计和结果](./tool-calls.md#script-results)，不能仅凭脚本完成判断所有步骤都成功。

## 规则

Shell 内置拦截的完整列表、匹配方式和边界见[危险命令规则](./dangerous-commands.md)。

规则让某类调用总是放行、总是询问或总是拒绝。在交互模式里管理：

```text
/permissions allow Bash(git status *)
/permissions deny Read(.env)
/permissions ask Edit(src/**)
/permissions list
/permissions remove Bash(git status *)
```

以上命令管理会话规则，不要在交互输入中给整条规则加外层引号。只对本次启动放行或拒绝，用 `--allowed-tools`、`--disallowed-tools`（也接受 `--allowedTools`、`--disallowedTools`）。放行不是关闭其他工具的白名单，也不能突破 Plan 边界：

```bash
dcl --permission-mode ask --allowed-tools "Bash(npm test)" --disallowed-tools "Read(.env)"
```

规则也可以写在设置文件的 `permissions.allow`、`permissions.ask`、`permissions.deny` 里，例如项目的 `.claude/settings.local.json`：

```json
{
  "permissions": {
    "allow": ["Bash(npm run *)", "WebFetch(domain:docs.rs)"],
    "deny": ["WebFetch(domain:example.com)", "Read(.env)"]
  }
}
```

### 怎样匹配规则

- 裸工具名匹配整类调用，`()` 和 `(*)` 也按裸名处理。`Monitor` 使用 Bash 权限，`MultiEdit` 按 `Edit`，旧 `Task` 按 `Agent`。MCP 可写完整工具名，或用 `mcp__docs__*` 匹配整个 `docs` 服务。
- `Read`、`Edit`、`Write` 文件模式按工作区匹配。`/src/**` 仍从工作区开始，`//` 指文件系统根，`~/` 指用户主目录，也可用 Windows 盘符。`*` 不跨目录。放行需原路径和解析链接后的路径都匹配；询问和拒绝任一匹配即可。不要把 `Edit` 规则当成 `ApplyPatch` 规则。
- `Bash(git status:*)` 匹配命令本身和后接空格的参数，`Bash(git status *)` 也能匹配不带参数的命令。管道、重定向、命令替换、括号、换行等复杂输入不匹配带条件的 Bash 放行规则，但会保守地匹配带条件的询问或拒绝规则。Auto 对宽泛放行另有[限制](./auto-mode.md#规则)。
- `WebFetch` 按域名匹配：`domain:example.com` 匹配这个主机，`domain:*.example.com` 匹配子域名，不含主机自身；解析不了的 URL 不匹配放行规则，但会匹配 deny 和 ask。

### Python 与 Node 规则 {#python-与-node-规则}

`Python(...)` 的 `code` 和 `Node(...)` 的 `code` 都按源码文本匹配，不是 Shell 命令。`Node` 不做路径 glob 校验，与 Python 一样对 `code` 去掉首尾空白后用同一套规则匹配；括号等标点按规则语法转义。代码无法像命令行那样做可靠的前缀审查：

- `Python(*)`、`Node(*)` 和裸工具名都等价于放行任意代码；`Python(import *)`、`Node(const *)` 之类的窄规则只按字符串前缀匹配。`Node(const *)` 只限制源码开头，不能约束后续语句、解释器或 `env`。只在你确实信任这个会话时使用。
- 代码中常见的括号、`;`、`$` 不会像 Bash 复合命令那样自动降级为询问；两种规则的粒度实际上就是“放行/不放行”。`Bash(node:*)` 和 `Node(*)` 是不同工具，互不代替。
- 真正的隔离靠[沙箱](./sandbox.md)和权限模式，不能把代码规则当代码审查。`Node` 不在只读工具名单中，也不获得自动编辑授权。
- Plan 拒绝 Python 和 Node，显式放行（包括 `Node(*)`）也不能覆盖。Auto 下未预先授权的调用走分类器或人工确认，不等同于 Bash；Deny/Ask 规则优先于放行，Hook 与按有效输入复核继续生效。

## 受保护的编辑路径 {#始终需要确认的位置}

没有单独授权时，以下路径即使在 `accept-edits` 或 `auto` 下也不能按普通编辑自动放行：

- `.git`、`.agents`、`.vscode`、`.idea`、`.claude`、`.deepseek-code` 目录（`.claude/worktrees` 和 `.deepseek-code/workspaces` 除外）；
- 网络共享路径（UNC 或以 `//` 开头的路径）；
- `.gitconfig`、`.gitmodules`、`.bashrc`、`.bash_profile`、`.zshrc`、`.zprofile`、`.profile`、`.ripgreprc`、`.mcp.json`、`.claude.json` 等配置文件。

当前工作区 `.agents/experience/` 直属的普通 `.md` 文件按一般编辑处理，不包括符号链接，也不解除祖先目录的保护。Shell 的[沙箱只读路径](./sandbox.md#受保护文件夹)另行检查，范围不完全相同。

## 非交互模式

普通 `dcl -p` 没有审批宿主。需要审批的调用被拒绝，模型仍可继续回答；退出码为 0 不代表工具已执行。用合适的 `--permission-mode`、具体规则或可应答的 SDK 宿主，见[非交互模式](./non-interactive.md#权限)。
