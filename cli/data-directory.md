# 数据目录

dcl 把会话、配置、计划和托管安装的语言服务器等保存在**数据目录**里。运行 `dcl --info` 看 `Data:`，或在会话中看 `/status` 的 `Data directory`。本机 Desktop 要指向相同目录才能共享这些数据；服务器账号有各自的目录。

## 位置和覆盖方式

按下面的顺序确定，先找到的生效：

1. `--data-dir <目录>`：只对本次启动生效。
2. 环境变量 `DEEPSEEK_CODE_DATA_DIR`。
3. 用户主目录中的 `.deepseek-code`，Linux 和 macOS 为 `~/.deepseek-code`，Windows PowerShell 为 `$HOME\.deepseek-code`。

相对数据路径以启动时的目录为基准，不随 `-C` 改变。`--info` 在切换项目之前返回，所以它的 `Project:` 显示启动目录。

## 同时运行多个实例

可以打开多个终端分别运行 dcl，不需要 Desktop 或 Bridge。使用同一个数据目录时，不同会话可以同时发送请求，各自保存消息记录；提供商配置等数据仍然共用。

需要隔离配置和会话时，给每个实例指定不同的数据目录，例如在两个终端分别运行：

```bash
dcl --data-dir ./data-a
dcl --data-dir ./data-b
```

并行任务请使用不同会话，不要在两个独立终端里同时恢复同一个会话并发送任务。需要从另一个终端操作同一个会话时，使用[远程控制直连](./remote-control.md#dcl-直连)。

数据目录隔离不会隔离工作区文件：两个实例指向同一个项目时，仍可能修改同一份代码。并行任务应避免同时编辑同一个文件。

Linux 上可以显式开启[本地协调](./local-coordination.md)，再用 `dcl sessions live` 查看已登记的会话与 Worker。协调目录与数据目录独立，因此不同数据目录里的参与者也能出现在同一个列表中。

## 目录里有什么

数据目录根包含固定入口和按功能分类的目录。收藏目录在第一次保存回复时创建。

| 路径 | 内容 |
|---|---|
| `global.db` | SQLite 全局库，保存会话清单、项目及共享设置；保留同名的 `-wal`、`-shm` 和 `-journal` 配套文件 |
| `layout.json` | 布局版本和迁移状态；不要编辑或删除 |
| `README.md` | 首次初始化时生成的说明文件 |
| `AGENTS.md`、`CLAUDE.md` | 用户级全局指令，见 [`#` 写入项目说明](./memory-notes.md) |
| `skills/` | 个人技能；随附技能在 `skills/bundled/`，启停状态在 `config/skill-states.json` |
| `alias/<项目目录名>/<名字>.md` | 项目的[提示词别名](./alias.md)，用 `/alias` 管理 |
| `mcp-servers.json`、`mcp-servers.lock` | 应用级 MCP 配置和锁，见 [MCP](./mcp.md) |
| `mcp/server/` | [远程 MCP](../desktop/guide/remote-mcp.md) 的客户端、设置与授权，不是本机接入的 MCP 列表 |
| `accounts/` | 多用户服务器的账号库 `users.db` 和各账号的数据根目录，见[账号](../desktop/guide/accounts.md) |
| `config/` | `config.json` 保存提供商和模型，`settings.json` 保存[用户设置](./settings.md)，`cli.json` 保存 CLI 偏好，`modes.json` 保存[模式](./modes.md)，`project-overrides.json` 保存[单独设置某个项目](./modes.md#project)的开关，`backups/` 保存配置备份 |
| `config/` 下的功能文件 | `providers.json`、`keybindings.json`、`tips.json`、`customization.json`、`skill-states.json`、`mcp-states.json`、`agent-models.json`、`remote-control.json`、`github-token.json`、`startup-prompts.json`、`statusline.json`、`composio_config.json`、`orchestrator.toml`、`anthropic-oauth.dat`、`anthropic-oauth.lock`、`scroll-speed` 等 |
| `data/sessions/<storage_key>/session.db` | 每个会话独立的 SQLite 库，保存消息、工具调用和请求历史。目录名不一定是会话 ID；用 ID [导出](#导出一个会话)即可 |
| `knowledge/favorites/<标题>.md` | 在终端输入 `/favorite` 收藏的助手回复，每条一个 Markdown 文件；不在 `data/knowledge/` 中 |
| `data/global-blobs/` | 共享附件和导出正文 |
| `data/media/` | 会话引用的 [PDF 快照、录音和视频采样](#媒体快照与采样) |
| `data/session-tasks/` | 旧版 `tasks/` 的会话任务数据库迁到这里；`projects/` 保存项目任务数据库 |
| `data/workspaces/` | 应用托管的会话工作区 |
| `data/im/<会话 ID>/attachments/` | 在聊天里发给机器人的附件 |
| `data/pasted-images/` | 用 `Ctrl+V` 粘贴的图片 |
| `memory/profile/MEMORY.md` | [用户画像](./memory.md#用户画像)正文；同目录的 Markdown 引用文件按需读取 |
| `data/connections.sqlite` | [数据库工具](./database-tools.md)和 [SSH 工具](./ssh.md)保存的连接，其中的密码是明文 |
| `data/repositories.sqlite` | [本机仓库](./repositories.md)列表，只含路径和去掉凭据的远程地址 |
| `data/memory.sqlite3`、`data/memory/` | 本地记忆归档和 Markdown 记忆文件 |
| `data/teams/`、`data/agent-memory/`、`data/agent-messages.sqlite3`、`data/team-server.sqlite3` | 团队和代理消息数据 |
| `data/schedules.sqlite3`、`data/knowledge/`、`data/costs/`、`data/analytics/`、`data/uploads/`、`data/app-studio/` | 定时任务、知识库、成本、分析、上传和 App Studio 数据 |
| `data/composio_sessions.json` | Composio 会话，不是连接配置 `config/composio_config.json` |
| `data/backups/` | 导入或恢复前的备份 |
| `data/legacy/` | 旧版 `conversations/` 和 `claude-desktop.json` 的迁移目标 |
| `state/` | 启动、暂存、在线状态、Worker（`state/workers/`，见[会话 Worker 与进程模型](./session-worker-and-processes.md)）、回合完成、Shell 工作目录、会话环境、运行辅助目录（`hook-once/`、`plugin-runs/`、`skill-runs/`）和各类锁；`state/locks/session/` 是会话存储的锁与初始化标记，`state/presence/` 供[会话消息](./session-messages.md)判断会话是否在线 |
| `state/http-grants.db` | 用户已保存的[明文 HTTP 授权](./web-fetch.md#明文-http-的四档授权)；用 `dcl config http-grants list` 查看 |
| `state/server-token`、`state/dev-bridge-key` | 服务器令牌和开发调试密钥，不要分享 |
| `tasks/` | 可恢复任务：`shell/`、`detached-shells/`、`checkpoints/`、`plans/`、`turn-context/`、`design-plans/`、`super-agent/`、`toolscript-jobs/`、`workflows/`、`workplans/`、`wakeups/` |
| `cache/` | `environment/`、`mcp-tool-snapshots/`、`tool-outputs/`、`tool-output-metadata/`、`git-status/`、`file-state/`、`compactions/`、`screenshots/`、`updates/`、`plugins/` 等；历史里引用的截图和工具输出不一定能重新生成 |
| `diagnostics/` | `request-records/<会话ID>/`、`logs/`、`debug/`、`design-conversions/`、`hook-transcripts/` |
| `resources/lsp/`、`resources/linux/rootfs/` | `/lsp install` 托管安装的语言服务器（见[语言服务器](./lsp.md)），以及 Android 应用的 Ubuntu 根文件系统 |

首次启动时粘贴的 Key 会以明文保存在 `config/config.json`。请限制目录权限，不要把数据目录提交到项目。`config/settings.json` 中的 Hook 能执行命令，恢复别人提供的备份前先核对内容。不要把[受保护路径](./sandbox.md#受保护文件夹)当作所有权限模式下的确认保证。原始[请求记录](./request-recording.md#自动清理)也不脱敏。

### 媒体快照与采样

迁移会话时保留 `data/media/`。历史消息引用这里的 PDF 快照、小录音原件和采样的音频，文件按内容哈希去重。对于本机视频，应用保存元数据、抽取的画面和声音，不备份整段视频。这里也会缓存[逐帧扫描结果](./file-mentions.md#video-scan)和[语音转写](./file-mentions.md#audio)。删除源文件不会清除已保存的采样。

要用 [Read 读取另一段或按原始分辨率取图](./tools.md#read-media)，还要保留原文件，路径、大小和修改时间都要与选取时一致。看到 `original media is gone or changed`，请重新附上文件。

## 数据库表结构与自动升级

`global.db` 当前为 **v22**，各会话的 `session.db` 为 **v17**。这两个版本号和目录布局版本相互独立。程序打开支持的旧分库时会自动升级，不要手工改版本号。全局库 v18 以前、会话库 v17 以前的旧表会迁到 `deepseek_code_` 前缀；记忆、明文授权、任务、定时任务、代理消息和团队服务等独立库在各自打开时迁移。

只读检查时，在全局库中查 `deepseek_code_conversations`、`deepseek_code_projects`，在会话库中查 `deepseek_code_messages`。`deepseek_code_tool_calls` 通过 `request_id` 和 `provider_call_id` 关联请求和对应的工具调用。回放按请求恢复思考与工具调用，避免重复显示工具返回的图片。

### 请求轨迹表拆分（`deepseek_code_message_trajectory_requests`）

v17 起不再使用按消息整行存储大 JSON 数组的旧 `message_trajectory(message_id, requests_json)` 表，改为按请求粒度拆行的 `deepseek_code_message_trajectory_requests`（主键 `(message_id, seq)`）：

- **重复头部外置去重**：`systemPrompt`、`tools`、`systemMessages` 继续按内容哈希存入 `deepseek_code_request_blobs`，通过独立列 `system_prompt_ref`、`tools_ref`、`system_messages_ref` 引用；
- **跨轮推理独立成列**：`providerReasoning` 拆出至 `provider_reasoning_json` 列，压缩边界校验与跨轮推理回放（`reasoning_replay`）可直接按列读取，无需扫描大 JSON 数组；
- **响应块去冗余**：存在 `request_id` 的请求直接复用 `deepseek_code_model_requests.response_blocks_json`（零双写），仅匿名快照内联保存 `response_blocks_json`；
- **自动迁移**：打开 v16 及更早的 `session.db` 时，系统会自动把旧 `message_trajectory.requests_json` 逐条拆分迁移至新表并删除旧表，同时重算 `deepseek_code_projection_state.transcript_bytes`。

## 布局迁移

当前布局版本是 2。**升级前先停用所有共用实例，备份整个目录**。首次打开旧目录时，dcl 自动生成 `layout.json` 和 `README.md`，把识别出的旧条目移到上表各分类目录。迁移期间根目录用 `.layout.lock` 协调，`layout.json` 的 `state` 是 `migrating`，完成后是 `ready` 并写入 `migrated_at`。

迁移前会检查新旧路径下的锁，判断是否有正在运行的实例。提示 `Another DeepSeek Code / dcl / Desktop instance is running` 时，退出所有共用该目录的 dcl、Desktop、服务器和后台 Worker，再重新启动。

新旧布局都有 `tasks/`。只有该目录下直接存在 `.sqlite3` 文件或名为 `projects` 的条目时，才按旧版会话任务目录迁到 `data/session-tasks/`。新版 `tasks/` 存放可恢复的任务和计划。

中途退出后，保留 `layout.json` 和已移动的文件，再次启动时程序会按迁移记录继续。已有的根目录 `README.md` 不会被覆盖。脚本若引用旧路径，请按上表更新，不要把文件搬回旧位置。

如果旧路径和新路径同时存在，迁移会停止并提示 `Layout conflict`。这通常来自手工复制或旧版程序写入了同名数据；先确认哪一份是要保留的，手动合并或移走其中一份，再重试。

无法识别的根目录条目会保持原位，启动时不提示。`/doctor` 和 `/doctor status` 的 `data layout` 检查会显示布局版本、`data layout leftovers`（仍存在的旧路径）和 `data layout unknown entries`（未知条目）；`/doctor errors` 只列出 error 级别的检查，布局警告不会出现在那里。`layout.json` 的版本高于当前程序时，程序拒绝打开目录，需要升级 dcl 或 Desktop。

只读命令 `dcl --info` 和 `dcl sessions export` 不会初始化不存在或为空的目录；导出已有的旧目录时会先完成迁移再读取。`layout.json` 损坏、缺失或被手动修改时，迁移可能失败；保留现场并查看错误信息，不要直接删除整个数据目录。

## 升级与备份

目录迁移不等于导入旧单库。首次使用分库版本时，旧 `deepseek_code.db` 的历史不会自动出现在列表里。dcl 不打开、改名或删除这个库及其 `-wal`、`-shm` 文件。要用旧版查阅，请打开升级前的独立备份，不要让旧程序写入已迁移的目录。另有旧会话文件时先用 `dcl sessions import-legacy <源文件> --preview` 检查格式和导入内容。

整机迁移时，退出 dcl、Desktop、服务器和后台 Worker，复制整个数据目录，保留根目录条目、隐藏文件、SQLite 配套文件及各子目录，不要只复制 `global.db` 或只选 `data/`。另行备份项目文件和外部附件。恢复后用 `dcl --info` 核对路径，再用 `dcl sessions list` 检查会话。

### App Server 状态迁移与限定恢复

App Server 的队列、Git 信息和输入身份保存在各会话的 `session.db` 中（`app-server.*` 设置键）。旧版本的共享库 `data/app-server.sqlite3` 由首个新版服务带锁一次性迁移，完成后写入 `data/app-server.migration.json` 标记，旧库离线保留为备份；归属无法验证的记录会被跳过并在 stderr 报告 ID。迁移前先停用所有旧服务并备份完整目录（含 `state/locks`）；新旧版本不得同时写同一个数据目录。回滚需要停止写入后整体恢复升级前快照并用旧版程序运行；快照之后已执行的工作要先对账，只恢复旧队列可能重放它们。

`dcl sessions export ID --output backup.jsonl` 的导出包含这些 App Server 状态。停止写入后，`dcl sessions restore-app-server ID backup.jsonl` 只把缺失的 App Server 状态恢复到同一个已存在的会话实例，且要求原生消息和投递记录匹配；已存在的 App Server 设置和损坏的导出会被拒绝，导入的待发队列暂停等待检查。该命令不能重建已删除的会话，也不恢复其他会话数据，不是 JSONL 导出的通用导入。

## 导出一个会话

运行 `dcl sessions list`，从返回的 JSON 数组中复制目标会话的 `id`。导出时使用这个 ID，无需查找磁盘目录名。以下是两种输出方式：

```bash
read -r session_id  # 粘贴会话 ID，按 Enter
dcl sessions export "$session_id"
dcl sessions export "$session_id" --output session.jsonl
```

Windows PowerShell：

```powershell
$sessionId = Read-Host '会话 ID'
dcl sessions export $sessionId --output session.jsonl
```

默认向标准输出写 UTF-8 JSONL，每行一个对象。`--output` 在成功后生成文件，标准输出为空；目标已存在时命令报错并保留原文件。自定义数据目录时，在命令中加上创建会话时使用的 `--data-dir`。会话运行中也可以导出，快照只包含取样时已提交的数据。外部附件保留路径引用；导出含原始输入、工具结果和已保存的请求正文，分享前请检查内容。

读取 v1 文件时按 `type` 区分记录：

- 第一行 `header` 的 `format` 为 `deepseek-code.session`，`version` 为 `1`，含 `session_id`、`content_revision` 和 `metadata_revision`。
- `turn`、`message`、`tool_call` 等保存回合及其历史；已记录的请求体按摘要去重，写成 `request_blob`。运行中的回合可能先有 `mcp_output`，带 `occurrence_pending: true`；调用保存后再导出，可按 `tool_use_id` 找到对应记录。
- 大字段带分块说明。按 `owner` 和 `field` 分组，依 `index` 顺序逐块解码 `chunk.data` 的 Base64，拼接字节后核对字段的 `bytes` 和 `sha256`，再按 `encoding` 读取内容。
- 最后一行必须是 `end`。核对 `counts` 中各类型的记录数和 `sha256`。散列输入是末行之前的全部原始字节，包含每行末尾的 LF。缺少末行、计数或摘要不符时，文件不完整。

## 异常关机后的后台任务

每一轮对话和后台任务的状态保存在 `data/sessions/<storage_key>/turns/<任务ID>/state.json`，删除会话时一起删除。状态更新先写临时文件再原子替换，程序崩溃不会留下写了一半的文件。突然断电可能丢失最后几秒的任务状态，该任务会显示为中断；已发送的消息在请求模型前就存入会话数据库。

同目录的 `output.jsonl` 是这一轮的事件日志，供界面重新连接时补看。任务结束 24 小时后，它只保留最终结果，完整对话仍在会话数据库中。

启动和任务列表扫描会跳过无法解析的状态记录，并写入诊断日志，让其他会话继续使用。损坏文件会保留，便于排查；不会自动重跑任务，也不会把未知结果当成成功。直接查看或停止这个损坏任务仍会报告错误。

会话宿主与前台通过临时目录下的本地 IPC 通信，IPC 名称会自动适配系统对 socket 路径的长度限制，不需要手动指定或清理。

恢复原会话并发送新问题时，dcl 会检查 Worker 的进程占用锁。强制关机或进程退出后，系统自动释放锁；即使 `worker.json`、`current.json`、`active.json` 或任务状态损坏，程序也能在确认旧执行进程已退出后解除旧占用，并为新问题创建 Worker。恢复时会显示提示，原始 Worker 目录和任务日志保留，指针与占用标记另存到会话 Worker 目录的 `recovery-<ID>/` 中。

能读取的未完成前台任务会标记为失败，并注明“结果未知，未自动重跑”；其原始状态保存在 `state.before-recovery.json`。仍在运行的 Worker 不会被接管，独立后台任务也不会被自动重跑。对于没有进程占用锁的旧记录，Windows 和 Linux 可识别本次开机之前的记录并恢复；无法确认进程已退出时会保留记录并提示原因。

如果旧任务状态已丢失，可从会话历史确认工作进度，再决定是否重新执行。无需为单条任务记录清空整个数据目录。磁盘或硬件故障仍可能造成数据丢失，重要数据应定期备份。

## 与 Claude Code 共用的目录

Claude Code 兼容的用户级资源保持在原来的位置，dcl 会读取但不会移动它们：

- `~/.claude/ide`：IDE 扩展写入的锁文件；
- `~/.claude/plugins`：在 Claude Code 中安装的插件，其中的 LSP 插件会被 dcl 使用，见[语言服务器](./lsp.md#使用-claude-code-里安装的-lsp-插件)；
- 项目里的 `.claude/` 目录。

## 技能从哪里读取

技能按以下顺序读取，后面的同名技能覆盖前面的：

1. 数据目录的 `skills/bundled/<名称>/`。首次启动时安装内置技能，升级时刷新未修改的文件，保留用户编辑过的文件。
2. 数据目录的 `skills/<名称>/`。把个人技能放在这里，默认是 `~/.deepseek-code/skills/`。原先放在 `~/.claude/skills` 或 `$CLAUDE_CONFIG_DIR/skills` 的个人技能需要自行复制过来。用户级 `commands/` 也不再扫描。
3. 当前工作区的 `.claude/skills` 和 `.claude/commands`，保留 Claude Code 项目的兼容读取。
4. 当前工作区的 `.agents/skills`。与 Claude 目录同名时以 `.agents` 为准，适合不想依赖 `.claude` 的项目。

升级时会清理旧版生成且未经修改的 `legacy-build`、`legacy-commit`、`legacy-document`、`legacy-review` 和 `legacy-test`。编辑过正文或添加了文件的副本会保留。

数据目录技能的命令名沿用旧版规则：取技能名称转小写、空格换成 `-`，其他标点保留。例如 `My Skill` 是 `/my-skill`，`R&D (team)'s check` 是 `/r&d-(team)'s-check`；多层集合也只使用技能自身名称，不加集合前缀。两个数据目录技能得到同一个名字时，两者都改用按文件路径计算的 `skill_<哈希>`，不会因为文件系统顺序只保留其中一个。项目和插件技能沿用各自的命名规则。

模型看到的技能列表、`Skill` 工具和斜杠命令使用同一套结果。`enabled: false` 的技能不出现；`disable-model-invocation: true` 的技能仍可用斜杠命令，但模型看不到也不能调用；`user-invocable: false` 的技能只供模型调用。格式错误或无法读取的 `SKILL.md` 会被跳过，可在运行日志或 `/plugins` 的 Errors 页查看路径。发现过程不会创建目录或文件，也不会跟随符号链接。技能说明中的 `references/setup.md` 等相对路径以 `SKILL.md` 所在目录为基准解析。

用 `dcl skills list` 查看数据目录中的技能及其来源、路径和状态，包括已关闭的内置技能。用 `dcl skills help <名称>` 阅读正文，用 `dcl skills state <名称> user` 启用。默认状态与使用示例见[技能与插件面板](./skills.md)。

```bash
# 查看托管技能和内置条目
dcl skills list

# 查看 --data-dir 指定的其他数据目录
dcl --data-dir /path/to/data skills list
```

验证某个技能确实被模型看到时，在空的工作区里让模型“列出可用的技能”，或让模型直接调用 `Skill`；有磁盘资源的技能可根据返回的目录检查相对路径。要确认项目中的同名技能是否被选中，应检查运行时返回的内容。
