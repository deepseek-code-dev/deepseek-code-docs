# dcl 概览

`dcl` 是 DeepSeek Code 的命令行版本。它和 Desktop（`dcd`）共用引擎、权限规则和工具实现，但**不依赖** Desktop 进程。两端指向同一[数据目录](./data-directory.md)时才共享本机会话和配置。

路由器等小设备可以改用独立的轻量客户端 [DCLite](../dclite/index.md)。

## 五分钟上手

```bash
dcl --version
dcl                     # 在项目目录中启动交互会话
dcl -p "只读 README，概括安装步骤"  # 配好模型后执行一次
```

首次交互启动没有可用模型时会出现[提供商引导](./first-run.md)。没有已保存配置时，设置 `DEEPSEEK_API_KEY` 可直接使用 `deepseek-flash`。只想检查环境、不发模型请求，可先运行 `dcl --info`。

进入交互模式后，直接用自然语言描述任务。模型会读代码、改文件、运行命令；需要你确认的操作会先询问。

## 功能地图

| 主题 | 文档 |
|---|---|
| 安装现成的 `dcl`，或从源码构建 | [安装与构建](./install.md) |
| 第一次启动、内置的提供商 | [首次启动与内置提供商](./first-run.md) |
| 使用 DeepSeek 官方接口 | [接入 DeepSeek](./deepseek.md) |
| 用一个 Key 调用多家模型 | [接入 OpenCode Go 与 Zen](./opencode-go.md) |
| 同时保存多个提供商、随时切换 | [模型与提供商](./providers.md) |
| 按场景组合并切换 MCP 与技能（默认 `code`） | [模式管理（Mode）](./modes.md) |
| 会话和配置存在哪里 | [数据目录](./data-directory.md) |
| 所有可调的设置项 | [设置项参考](./settings.md) |
| 输入框、快捷键、运行中的操作 | [交互界面与快捷键](./interface.md) |
| 工具调用的显示、展开详情、改动汇总 | [工具调用与改动详情](./tool-calls.md) |
| 模型能用哪些工具 | [内置工具](./tools.md) |
| 加密保存多个字段，向命令和浏览器传递凭据 | [凭据保管与引用（Vault）](./vault.md) |
| 直接运行 Shell 命令 | [`!` 命令模式](./shell-mode.md) |
| 把文件交给模型 | [`@` 引用文件](./file-mentions.md) |
| 发送截图和图片 | [图片](./images.md) |
| 给项目加一条规则 | [`#` 写入项目说明](./memory-notes.md) |
| vim 风格编辑输入框 | [vim 模式](./vim-mode.md) |
| 撤销某一轮的改动 | [回退](./rewind.md) |
| 哪些操作需要确认、怎样放行 | [权限模式与工具审批](./permissions.md) |
| 先调查、后动手 | [计划模式](./plan-mode.md) |
| 用模型自动判断是否放行 | [自动权限模式](./auto-mode.md) |
| 限制命令能写哪些目录、访问哪些网站 | [沙箱](./sandbox.md) |
| 下一句该说什么 | [建议补全](./suggestions.md) |
| 运行时的小提示 | [运行提示](./tips.md) |
| 当前会话、模型、服务的状态 | [状态查看](./status.md) |
| 回复被截断时怎么办 | [输出上限与自动续写](./output-limit.md) |
| 上下文快满了、花了多少钱 | [上下文用量与费用](./context-and-cost.md) |
| 跳转定义、查引用、诊断 | [语言服务器（LSP）](./lsp.md) |
| 把子任务交给本机的 Claude Code、Codex 或另一个 dcl | [调用 Claude Code、Codex 与 dcl](./external-agents.md) |
| 审查改动、查找安全漏洞 | [代码审查与安全审查](./code-review.md) |
| 创建、校验和维护技能 | [用 skill-creator 创建技能](./skill-creator.md) |
| 为代理或队员编写任务说明 | [内置 task-template](./skills.md#task-template) |
| 设置技能状态、查看技能开销与用量 | [技能与插件面板](./skills.md) |
| 接入数据库、浏览器等外部工具 | [MCP 服务](./mcp.md) |
| 联网搜索、多角度深度研究 | [联网搜索与深度研究](./web-search.md) |
| 在脚本和 CI 中使用 | [非交互模式](./non-interactive.md) |
| 让结果是合法 JSON | [结构化输出](./structured-output.md) |
| 用脚本编排多个子代理 | [工作流](./workflows.md) |
| 定时执行、反复检查 | [定时任务与循环](./scheduling.md) |
| 团队共享记忆 | [团队同步](./team-sync.md) |
| 从另一台设备继续会话 | [远程控制](./remote-control.md) |
| 在手机上给电脑上的 dcl 派活 | [用手机远程使用 dcl（ds-harness-remote）](./remote-phone.md) |
| 用 HAPI 从手机/Web 远程控制电脑上的 dcl | [用手机远程控制 dcl（HAPI）](./hapi.md) |
| 通过微信、飞书、Lark、钉钉、Telegram 及 `dsh-im` 遥控会话 | [IM 渠道接入与测试](./im.md) |
| 会话之间互发消息 | [会话消息](./session-messages.md) |
| 会话、Worker 与进程/PID 关系 | [会话 Worker 与进程模型](./session-worker-and-processes.md) |
| 一个会话带多个子代理 | [代理团队](./agent-teams.md) |
| 完整的实战过程 | [用 dcl 修复开源项目 Issue](./case-qwerty-learner.md) |
| 遇到错误 | [故障排查](./troubleshooting.md) |

## 常用命令

| 命令 | 作用 |
|---|---|
| `dcl` | 启动交互式会话 |
| `dcl -p "<任务>"` | 执行一次任务，结果输出到 stdout |
| `dcl --continue` | 继续当前目录最近的会话（跳过没有消息的空会话） |
| `dcl --resume <ID>` | 恢复指定会话 |
| `dcl sessions list` | 列出保存的会话 |
| `dcl sessions send <ID> "<消息>"` | 向已保存会话的输入队列投递用户消息（默认 `--mode steer` 在当前工具步后引导运行中的回合，或唤醒空闲交互宿主；`--mode next-turn` 等当前回合结束后再执行） |
| `dcl sessions live` | 查看本机已登记的 CLI 会话和 Worker，见[本地协调](./local-coordination.md) |
| `dcl sessions shutdown-worker <ID>` | 停止指定会话的空闲持久 Worker，见[会话 Worker 与进程模型](./session-worker-and-processes.md) |
| `dcl lsp` | 查看语言服务器状态 |
| `dcl im` / `dcl im status` | 查看[IM 渠道](./im.md)；`dcl im run` 前台运行，`dcl im restart` 可指定 `--workspace` 和 `-d, --detach` 后台运行 |
| `dcl mode` | 打开模式管理面板（`list` / `use <ID>` / `delete <ID>`） |
| `dcl --help` | 查看[顶层参数](./settings.md#常用启动参数)和子命令；如 `dcl sessions export --help` 可逐级查参数 |

交互模式输入 `/` 查找斜杠命令，`/help` 查看说明。例如，管理[别名](./alias.md)用交互命令 `/alias`，没有独立的 `dcl alias`。终端里也可用 `dcl help sessions` 查看命令帮助、`dcl help --topic plugins` 查看专题。

### 按任务找子命令

- **启动与项目**：`dcl repl --prompt "任务"` 要求交互终端，`dcl query --prompt "任务"` 只执行一次。`dcl init` 初始化项目指令目录，没有 `CLAUDE.md` 时才创建。用 `dcl init-env all --dry-run` [预览开发环境安装](./environment-init.md)，`dcl doctor knowledge` [检查项目知识](./doctor.md)。
- **账号与模型**：`dcl auth status` 查看应用的 Anthropic 账号，`dcl auth login` 和 `dcl auth logout` 登录、退出。连接自建服务器用独立的 [`dcl server login`](./server-account.md)，`--username` 可简写为 `-u`。`dcl config show` 查配置，`dcl requests <会话ID>` 查[请求记录](./request-recording.md)。
- **代理与任务**：`dcl agents list` 查定义，`dcl agent --agent-type general --prompt "任务"` 运行一次。`dcl agents import` 读自定义 JSON。`dcl tasks import-plan --help` 查看计划导入选项。`dcl sessions stop-task <会话ID> <任务ID>` 请求取消指定任务。
- **本机工具**：`dcl tool` 可直接读文件或搜索，`dcl brush`、`dcl applet` 直接[运行命令](./settings.md#内置-brush-rust-posix-bash-shell)，`dcl cua` 用于[电脑操作](./computer-use.md)。`dcl cua helper serve --socket <路径>` 是辅助进程的服务入口，普通操作不需要手动启动。
- **远程与编辑器**：`dcl remote` 按请求文件访问 HTTP，`dcl ssh` 按配置和操作文件执行 SSH 操作。共享新会话用 [`dcl remote-control listen`](./remote-control.md)，只给可信设备开放监听端口。编辑器可用 [`dcl acp`](./acp.md) 或 [`dcl app-server`](./app-server.md)，后者接受兼容参数 `-c, --config KEY=VALUE`。
- **更新与诊断**：`dcl update --url <清单地址>` 只检查更新，不安装。`dcl stress-test` 默认使用临时本地 HTTP 服务；用 `--concurrency` 和 `--iterations` 控制并发与次数。`--allow-remote` 只用于已获授权的远程测试。

::: details 新建项目、轻量模型路由和学习

- `dcl project templates` 列出模板。先用 `dcl project preview demo --parent . --template rust` 预览，不写文件。确认后用 `dcl project create demo --parent . --template rust` 创建，不覆盖已有目录。默认模板 `basic`；可改用 `--template-file <文件>`，用 `--variables` 传 JSON 对象，`--git` 初始化仓库，`--vscode` 生成编辑器配置。检查自定义模板中的命令后再决定是否加 `--allow-commands`。
- `dcl performance status` 查轻量模型配置，`dcl performance configure --enabled --provider <ID> --model <模型>` 保存。新会话还要用 `dcl --auto-route` 才允许路由。
- `dcl learning status` 查学习状态和候选模式。默认关闭，`dcl learning configure --enabled` 开启元数据观察，`dcl learning configure` 关闭。`dcl learning feedback <ID> <评分>` 的范围为 0–1。审阅后用 `dcl learning accept <ID>` 安装为技能。
:::

::: details 技能、插件、MCP 和旧数据导入

- `dcl skills search <关键词>` 查技能，`dcl mcp list` 查服务，`dcl mcp reconnect <名称>` 重新连接。
- `dcl plugin list` 查插件；`dcl plugin search <关键词> --registry <目录地址>` 搜索。`dcl plugin install <来源>` 校验并安装，`dcl plugin update <ID> <来源>` 更新。`dcl plugin enable`、`dcl plugin disable`、`dcl plugin remove` 后接插件 ID。
- `dcl plugin run <ID> <命令> --input '{}' --yes` 会以当前操作系统用户的权限执行插件代码。先检查来源、代码和输入。
- 导入前先预览：`dcl skills import-legacy`、`dcl mcp import-legacy`、`dcl plugin import-legacy`、`dcl magic-docs import-legacy` 和 `dcl sessions import-legacy` 都可在来源后加 `--preview`。代理用 `dcl agents import-legacy <文件> --id <新ID> --preview`。
:::

::: details 记忆、团队同步和文档预览

- `dcl memory files list` 查 [Markdown 记忆](./memory.md)。要改绑会话的项目记忆，用 `dcl memory files --session <会话ID> rebind --project-path <目录>` 预览，核对后按提示加 `--confirm`。这不移动工作区或文件。
- `dcl memory dream-status` 查旧归档的整理状态。`dcl memory dream` 和 `dcl memory auto-dream` 都调用模型整理一次，保留原记录。`dcl memory dream-config --enabled --min-hours 24 --min-memories 5` 配置自动整理，使用已保存的模型；另用 `dcl services start auto-dream` 运行前台服务。
- `dcl team-sync list` 查共享记忆；`dcl team-sync create <标题> --content <内容>` 新建，`dcl team-sync update <ID> <标题> --content <内容>` 修改，`dcl team-sync delete <ID>` 删除。只分享允许团队看到的内容。`dcl team-sync serve --tokens-env <变量名>` 启动独立服务。认证、同步和冲突处理见[团队同步](./team-sync.md)。
- `dcl magic-docs check <文件>` 登记以 `# MAGIC DOC: 标题` 开头的项目 Markdown。用 `dcl magic-docs list` 查 ID，再用 `dcl magic-docs update <文档ID> --context "变更说明"` 请求模型生成预览。用 `dcl magic-docs previews` 检查结果。
- 要应用预览，运行 `dcl magic-docs apply <预览ID> --yes --permission-mode accept-edits`。原文必须未改变，且当前权限允许写入。`--yes` 只确认预览，不提高权限。`apply` 不支持默认的 `auto`；在 `ask`、`plan` 或 `dont-ask` 下，未获准的写入会直接失败，原文件保持不变。显式选择 `bypass` 时按该模式的[权限规则](./permissions.md#权限模式)处理。
- `dcl magic-docs context-config <项目ID> --enabled` 开启项目文档上下文。`dcl magic-docs auto <文档ID> --enabled` 允许根据匹配记忆自动更新，`dcl magic-docs start` 在前台运行。`dcl magic-docs clear` 清除跟踪和预览，不删文档。
:::

::: details 服务、定时生成和语音转写

- `dcl services status` 查看服务，`dcl services team-sync` 和 `dcl services voice` 查看对应配置。
- `dcl cron create <UTC计划> <提示词> --description <说明>` 只保存定时文本生成任务。用 `dcl cron list` 或 `dcl cron get <ID>` 查询，`dcl cron delete <ID>` 删除。`dcl cron host --provider <ID> --model <模型>` 前台执行，`dcl cron stop` 停止。会调用模型但不执行工具，与[会话内定时任务](./scheduling.md)不同。
- `dcl voice-config local` 安装本地 Whisper，`dcl voice --push-to-talk` 录一段，或用 `dcl voice --file speech.wav` 转写文件。加 `--send` 才会把文字发给聊天模型。语言、连续录音和远程接口见[本地语音识别与远程转写](./voice.md)。
- `dcl phone setup` 准备语音文件，`dcl phone add` 把电话号码接到项目，再由 `dcl im run` 接听。同一号码的通话保存在同一个会话里，见[接听和拨打电话](./phone.md)。
:::

## 恢复会话

输入 `/resume`，按最近使用时间浏览本项目其他会话。标题前的 `[running]` 表示运行中或被占用，JSON 列表对应 `running`。标题下依次显示完整 ID、相对时间、上次工作分支和记录大小（消息、工具调用和请求快照）。分支在每轮开始时记录，非 Git 目录不显示分支。

```text
 Resume session
 [cwd]  all   my-project
 ⌕ Search…
 ❯ [running] Read README.md then answer ok.
   <会话 ID> · 8 minutes ago · main · 2.4KB
 Tab: cwd/all · Ctrl+A: cwd/all · Ctrl+B: current branch · Space: preview · Ctrl+R: rename · Type to search · Esc: cancel
```

`Enter` 切换，`Esc` 取消（`Resume cancelled`），`Ctrl+R` 重命名，`Ctrl+B` 限当前分支。在 `/agents`、`/subagents` 或 `dcl agents` 中也可按 `Enter` 恢复、空格预览。恢复后先显示历史，再出现输入框，当前权限模式保持不变。退出提示 `Resume this session with: dcl --resume 会话ID` 可供下次使用。

通过 `/resume`、`dcl --resume ID` 或不带新任务的 `dcl --continue` 恢复会话后，模型会等待你的输入。此时可以滚动历史、查看 `/status`、切换视图；后台完成通知会保留，定时任务、异步 Hook 和提示词建议不会因此发起模型请求。

如果恢复时另一个进程仍在执行这个会话（例如 `dcl --print`，或另一个终端里的前台任务），dcl 进入只读观察，并保持与正常会话一致的富文本界面：已完成工具默认显示 `#编号`、`⎿` 摘要与 diff 预览；在[紧凑工具记录](./tool-calls.md#紧凑工具记录)中，点击单行标题即可展开（兼容 `Alt+M` 紧凑模式），流式 Markdown 代码块与表格完整渲染，且不会重复重放恢复时已显示的记录；进行中的工具实时显示在状态行中并在完成后提交。输入框正上方会**常驻**一条只读占用提示（如 `● Read-only · occupied by another worker (partial features: observe, /status, /tasks, /resume, /clear, /exit; prompts disabled)`），明确说明当前会话被其他 worker 占用、仅可使用部分本地/只读功能，普通消息和启动回合的命令不会被提交。当前会话的后台任务可以用 `/continue` 接回，或用 `/tasks attach 任务ID` 打开完整视图；直接执行的 `--print`/JSON 进程只能观察，交互需要回到它自己的进程。在观察终端执行 `/exit` 或按 `Ctrl+C` 只会安全离开只读视图，**不会**停止或打断对端 worker 正在执行的会话。占用结束、输入恢复后，常驻只读提示自动消失，观察期间排队的内容不会自动提交。

如果保存的项目目录或绑定的 Git worktree 已从磁盘删除，但会话历史仍在，交互式 `/resume`（选择器或 `/resume <ID>`）和交互式 `dcl --resume <ID>` 会以**只读历史模式**打开，不再直接报目录不存在错误：

- 恢复后展示完整对话历史与只读提示（`✻ Read-only mode: directory no longer exists (...)`；多目录项目中会明确指出实际缺失的目录），页脚显示 `■ read-only · directory missing`。即使原会话保存的提供商或模型已从 `config.json` 中删除或禁用，也能以仅展示的绑定打开查看历史。
- 只读模式下不切换工作目录、不执行 Hook、不写权限模式或 `session.db`、不注册本地协调与在线状态。可用 `Ctrl+O`、`/history`、`/export`、`/copy`、`/copy-session-id`、`/context`、`/cost`、`/usage`、`/status`、`/sessions`、`/tasks`（仅只读列表与 `show`/`sessions`/`records`）、`/theme`/`/color`/`/output-style`（无参查看）、`/help`、`/vim`、`/scroll-speed`、`/resume` 和 `/exit`。
- 普通消息（含启动位置参数提示词）、多行输入（`/multiline` 与行尾 `\`）、`!` Shell、 `# ` 记忆笔记、远程提示、`Shift+Tab`、思考等级调整以及所有发起回合或修改状态的斜杠命令（如 `/continue`、`/clear`、`/branch`、`/compact`、`/model`、`/permissions`、`/rename`、`/config`、`/tasks cancel|answer|attach|records legacy` 等）都会被拒绝，且被拒输入不会塞回输入框。
- 在缺失目录的只读会话里运行无参 `/resume` 时，选择器默认展开全部项目（`[all]`），目录缺失标为 `[missing]`，禁用 `Ctrl+R` 重命名。`/status` 也显示缺失路径。切换到有效会话，或重新创建原目录后再次恢复，才恢复写入、生命周期 Hook 和模型校验。
- 非交互与严格执行入口（`dcl --print --resume <ID>`、`--input-format stream-json`、`--fork-session`、`--init-only`、SDK、Worker）仍严格报错；未信任目录、已归档会话/项目、非 Code 会话以及现有目录 canonical 路径变更不会被降级为只读。

遇到目录未信任时，先逐一核实所有项目根目录，再用 `dcl sessions trust <会话ID> --folder <目录>` 恢复信任。多目录项目须重复 `--folder` 列全根目录。

会话可写后，发送 `/continue`：有待处理的后台完成通知时先让模型读取通知；没有通知时根据已有上下文继续未完成的任务。也可以直接发送新的任务消息。开始执行后，自动通知与定时唤醒恢复正常。每次重新恢复会话都会再次等待输入，退出等待状态不会丢弃已保存的通知。`/continue` 不接受参数，启动参数 `--continue` 则表示选择最近的会话，两者作用不同。

带明确任务的启动方式（例如 `dcl --resume ID "继续检查测试结果"` 或 `dcl --resume ID -p "继续检查测试结果"`）仍直接执行。已在其他进程运行的任务继续由原进程管理；恢复历史不会停止这些任务，可通过 `/tasks` 查看或连接。

也可以在未输入筛选文字的 `/resume` 列表中按空格预览，或在终端执行 `dcl sessions show <ID>` 查看保存的消息。需要 JSONL 快照时，用同一会话 ID 运行 [`dcl sessions export`](./data-directory.md#导出一个会话)。

`/resume` 列表支持跨会话筛选：直接输入关键词，按 `Tab` 或 `Ctrl+A` 切换当前目录与全部项目。匹配范围是列表中的标题和说明，包括 `[running]` 运行态标识、完整会话 ID、未命名会话的首条输入首行、附加显示的最近输入首行，以及时间、分支和全部项目视图中的目录。筛选不搜索所有消息正文；目前 `dcl sessions` 提供 `list`、`show` 等命令，没有全文搜索子命令。输入筛选文字后，空格用于输入查询内容；要使用空格预览，需回到未输入筛选文字的列表。

恢复长会话时只在终端里输出最近约两屏的内容，从某一轮的开头开始，上方有一行灰色的 `↑ PageUp or scroll up for earlier messages`，因此不会整屏刷过全部历史。更早的记录仍完整保存：用滚轮或 `PageUp` 向上浏览，按 `Ctrl+Home` 直接跳到该会话最早的记录，按 `Ctrl+End` 或 `Esc` 返回输入框。截掉的部分不在终端自己的滚动区里，tmux 复制模式或 `Shift+PgUp` 翻不到，需要在 dcl 中用滚轮或 `PageUp` 查看。`/history` 仍输出完整记录。长输入默认折叠，点击消息或 `+N lines (click to expand)` 可展开全文；`Alt+M` 紧凑视图也保留用户输入。

每个 Agent 都有独立的会话 ID。恢复子代理的 ID 时，最早的输入是分配给这个子代理的任务；要查看自己最初输入的问题，需要恢复主会话的 ID。恢复会话不会把父会话和子代理的记录合并。

在 Windows 上编写并在 Mac 上构建程序，见[Windows 远程开发 macOS](./windows-macos-development.md)。
