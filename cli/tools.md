# 内置工具

在会话中输入 `/tools` 查看和调整工具。想知道模型为什么没有调用某个工具，先查它是否在当前会话可用，再查[权限审批](./permissions.md)。工具的输入、结果和文件差异在[调用记录](./tool-calls.md)里查看。

## 启用与按需加载

在 **Built-in** 页输入文字筛选，按 `Space` 切换“启用”，`Tab` 切换“按需加载”，`←` / `→` 换页，`Esc` 关闭。每次切换立即保存，结果显示在标题下。无交互终端时 `/tools` 打印清单；会话外用 `dcl config show` 查看 `tools`。

下表是未自定义时的开关，不是每次请求都会带上的工具清单。

| 启用 | 按需加载 | 效果与默认工具 |
|---|---|---|
| 开 | 开 | 常驻。`AskUserQuestion`、`Bash`、`CompactContext`、`FileEdit`、`Glob`、`Grep`、`Read`、`Skill`、`TaskGet`、`TaskStop`、`TodoRead`、`TodoWrite`、`ToolLoad`、`ToolScript`、`WebFetch`、`WebSearch` |
| 开 | 关 | 仍然常驻，无需加载。默认没有工具用这一组合 |
| 关 | 开 | 列入按需目录，加载后从下一次请求开始使用。下文其他普通内置工具默认如此，包括 `Python`、`Node`、`Monitor`、`GitHub` 和 `Browser` |
| 关 | 关 | 不列入目录，加载和直接调用都被拒绝。`ListDir` 默认如此，面板标为 `unavailable: neither resident nor discoverable` |

**可用条件。** 还要看当前[模式](./modes.md)、宿主、子代理允许列表和会话状态。`ContextSearch` 需要历史存储；`ProposeGoal` 需要支持目标提议的交互会话；`CompactContext`、`Restart` 需要宿主支持相应会话操作。`Agent` 只提供给可委派且委派深度小于 2 的会话。`McpInstall` 需要顶层会话有 MCP 管理能力且未强制覆盖模式。检测到可用的 dsb 且没有用户覆写时，`Browser` 可提前常驻。角色专用工具见[下文](#角色专用工具)。

**FileEdit 是设置名，不是调用名。** 新会话按首个模型选择编辑方式：OpenAI 家族（`gpt*`、`chatgpt*`、`codex*`、`o1`、`o3`、`o4`）使用 `ApplyPatch`，其他模型使用 `Edit` 和 `Write`。未选中的工具默认隐藏，不能直接调用或按需加载。会话内换模型、恢复和分叉沿用原选择。没有记录档位的旧会话默认常驻 `Edit`、`Write`，按需加载 `ApplyPatch`。

`/tools`、`/mode` 和 Desktop 把这三个工具合并显示。修改 `FileEdit` 会清理单工具覆写并作用于所选编辑方式；两个开关都恢复为开时移除显式条目。也能用 `dcl config set tools.ApplyPatch.enabled true` 等命令单独覆写成员。

## 在终端里修改开关

例如，改为常驻提供 `ListDir`，不必再按需加载：

```bash
dcl config set tools.ListDir.enabled true
dcl config set tools.ListDir.on_demand false
```

这里的工具名不区分大小写和连字符、下划线（`list_dir` 与 `ListDir` 等价），匹配多项时报错。字段别名有 `enable`、`resident`、`demand`；值接受 `true`/`false`、`on`/`off`、`yes`/`no`、`1`/`0`。要彻底停用一个工具，须关闭两个开关。建议保持 `ToolLoad` 常驻，否则新会话没法通过它加载其他工具。

## 调整工具和系统提示词

dcl 与 Desktop 的[提示词](/desktop/usage/skills#提示词)和[工具](/desktop/usage/skills#工具)共用[数据目录](./data-directory.md)下的 `config/customization.json`。只保存改动项。文件有语法错误时会报错并停止本轮，不会回退到全部启用。

旧 `disabled_tools` 中的内置工具按“启用关、按需加载开”解释。保存工具页或执行 `config set tools.…` 时才迁移为 `tool_loading` 中的开关，单独保存提示词不迁移。未知名称及 MCP 等非内置名称仍保留在禁用列表中，不提供也不能调用。内置工具与已保存的自定义工具同名（如自定义 `Node`）时，不会发布两个同名定义，也不会把旧自定义命令当作内置工具执行；原定义保留并给出改名诊断，改名后可继续使用。

<span id="工具目录与搜索"></span>

### 工具目录与加载

首条用户消息列出可按需加载的内置工具及 [MCP 工具](./mcp.md#服务状态)，每行是完整名称和最多 300 字符的单行说明。按 `tool_summaries`、`tool_descriptions`、内置 `summary`、完整 `description` 的顺序取首个非空值。例如在上述文件中加入 `"tool_summaries":{"Python":"用工作区解释器运行 Python 代码"}`。新会话才使用新说明；启停工具、重连 MCP 引起的可用项变化随最新用户消息发送。

模型调用 `ToolLoad` 只传 `names`，含 1–64 个非空的完整名称。例如：

```json
{"names":["Python","LSP"]}
```

重复名称按首次出现顺序去重。新加载项 `loaded_tools` 从下一次请求起按顺序追加到常驻工具之后；已有项列在 `already_available`。名称只有大小写不同且只对应一个工具时按该工具处理，例如 `agent` 即 `Agent`。一项未知（`unknown`）或不可用（`unavailable`）就整批不新增。加载不授予执行权限。

**一起加载的工具**：加载 `Agent` 会带上 `SendMessage`，加载 `EnterPlanMode` 会带上 `ExitPlanMode`，加载 `cua_js` 会带上 `cua_js_reset`。**自动加载**：会话进入[计划模式](./plan-mode.md)时自动带上两个计划工具；团队成员自动带上 `SendMessage`。彻底停用的工具不会这样加载。

**直接调用和脚本内调用有区别。** 例如，`LSP` 只在按需目录时，模型直接调用它要先加载；但在前台 `Bash` 中执行 `dc-lsp`，或在 [ToolScript](./toolscript.md#permissions) 中调用 `tools.lsp`，都不用先加载 `LSP`。脚本中有快捷方法的按需工具都适用这个例外，`tools.call` 与快捷方法规则相同。用 [tools.has 和 tools.schema](./toolscript.md#discovery) 确认可嵌套性和参数；不能使用已彻底停用的工具。

加载只对当前会话生效。压缩或 `--resume` 时，从会话数据库恢复成功调用，再按当前开关、MCP 可用性和代理允许列表过滤。只认可助手调用和 ID 匹配的结果，中间可穿插并行结果；摘要、用户文字、失败、孤立结果或重复 ID 不算。Desktop 恢复时也看数据库，不依赖聊天显示文本。常驻改为仅按需后，后续调用可能需重新加载；停用不会中止已开始的调用。

## 几个需要知道的行为

以下是模型调用时用的参数，不是要在终端输入的命令。专用工具的示例、连接条件和各平台限制见相应链接。

### 读取与搜索

- `Read`：传 `file_path`，文本从第 1 行开始，默认最多 2,000 行。用 `offset`、`limit` 分段。也可改传 `files`（1–20 个文本文件，逐项指定路径和选项），不与单文件参数混用。默认单份和合计的文本结果都不能超过 256 KiB，确需大段内容时用 `allow_large`。
- 读取单张 PNG、JPEG、GIF、WebP 上限 5 MiB。发送给模型时长边最多 1,568 像素，工具图片满 12 张后，再来一张就只保留最近 4 张，历史仍存原图；本地 OCR 模式转为文字。`.ipynb` 按单元格显示。PDF 和音视频见[按页或按时间读取](#read-media)。
- `Read` 折叠长 Base64（普通数据至少 1,024 个字符，`data:` 载荷至少 256 个），`raw:true` 可查看原文。`Bash`、Shell 任务的 `TaskGet`、`Monitor` 也折叠预览，可按占位符[读取完整输出](./context-and-cost.md#发给模型的工具结果)。
- `Glob`：在 `path` 下用 `pattern` 或 `patterns`（1–50 项）找文件。多模式只遍历一次，去重后按修改时间从新到旧最多列 100 项。要分别列出或搜索不同目录则用 `searches`。`ListDir` 列单个目录，`path` 默认为当前工作目录。
- `Grep`：必填 Rust 正则 `pattern`，可指定 `path`、`glob`、`type`、`-i`（忽略大小写）、`multiline`。`glob` 相对 `path` 匹配；其中重复写了 `path` 的文件夹名时，也能找到文件。`output_mode` 默认 `files_with_matches`，可选 `count` 或 `content`。内容模式下 `-n` 默认显示行号，`-o` 只取匹配，`-A`/`-B`/`-C` 或 `context` 设置上下文。`offset` 默认 0，`head_limit` 默认 250，0 不限条数；长行预览限 500 字符。
- `Glob`、`Grep` 都能改传 `searches`（1–20 项）。所有参数放在各项内，不与顶层模式混用。分别分页，按请求顺序分组；一组没有匹配或正则无效不影响其他组。预览共享输出预算，可用 `Saved tool result` 路径读回分页结果。内置 `brush` 下，搜索和读取返回的路径统一用 `/`。

```json
{"searches":[{"pattern":"fn main","path":"src"},{"pattern":"test","glob":"*.rs"}]}
```

在终端看 `Grep` 的内容预览时，同一文件的命中会像 `rg` 一样按路径分组。默认的 `files_with_matches` 只列文件名，仍然每行一个路径。分组不改原始结果和历史记录。

### Read：只取配置字段 {#read-select}

不想把整个配置文件发给模型时，用 `select` 指定 1–32 个字段。支持不超过 4 MiB 的 UTF-8 `.json`、`.yaml`、`.yml`、`.toml` 和 `.xml`。多文件读取时在每个 `files` 项里分别指定；不要和 `offset`、`limit`、页码或音视频选项混用。

```json
{"file_path":"package.json","select":["name","scripts.build","/scripts/test.unit"]}
```

点号表示逐层进入，数组从 0 开始，例如 `services.0.port`。键名本身含点号时改用 JSON Pointer：`/scripts/test.unit` 读取 `scripts` 中名为 `test.unit` 的键。XML 从根元素开始，`@id` 取属性，同名子元素用数组下标，纯文本元素直接返回字符串，带属性或子元素时用 `#text` 取文本。

`content` 是 JSON 字符串。`values` 以原选择路径为键，`missing` 列出没找到的路径；已有字段的 `null` 不算缺失。见 [ToolScript 示例](./toolscript.md#files)。只读几个字段不满足修改前的读取要求，编辑前要再用不带 `select` 的 `Read` 查看原文。

### Read：按页或按时间读取 {#read-media}

告诉助手具体页码或时间，不必用 `@` 附上整个文件。例如：

```text
用 Read 读 report.pdf 第 12–16 页，比较两张图的纵轴单位。
用 Read 听 interview.wav 第 550 到 565 秒，逐字记录这段话。
用 Read 逐帧找 demo.mp4 里闪过的提示，再用原始分辨率看清文字。
```

- **PDF**：`pages` 从 1 开始，如 `"4"` 或 `"12-16"`。超过 10 页必须指定，每次最多 20 页。空白或 `null` 等同于未指定。文字层直接提取，扫描页见[本地 OCR](./ocr.md)。
- **音视频**：只传 `file_path` 看[默认概览](./file-mentions.md#video)。`start_seconds`、`end_seconds` 是起止时间，从 0 秒算起，支持小数。普通选段最多 60 秒。只传 `fps` 时从第 0 秒开始。
- **画面和声音**：`output` 选 `both`（默认）、`frames`（只看画面）或 `audio`（只听声音）。`resolution` 选 `standard`（默认）或 `original`（用原始分辨率读小字）。
- **定时抽帧**：`0 < fps ≤ 5`，按指定频率每次最多取 12 张。结果给出续读起点时，用它作下一次的 `start_seconds`，保留其他参数。
- **逐帧扫描**：`scan: true` [查找短暂变化](./file-mentions.md#video-scan)，可超过 60 秒，不用设 `fps`，不能配 `output: "audio"`。

下面每行是一次独立的 `Read` 调用：

```jsonl
{"file_path":"demo.mp4","start_seconds":35,"end_seconds":40,"fps":2}
{"file_path":"demo.mp4","start_seconds":36,"end_seconds":37,"fps":1,"resolution":"original","output":"frames"}
{"file_path":"demo.mp4","scan":true}
{"file_path":"demo.mp4","scan":true,"start_seconds":120,"end_seconds":240,"resolution":"original"}
{"file_path":"demo.mp4","start_seconds":120,"end_seconds":140,"output":"audio"}
```

只取声音或需要转写时，见[声音与转写](./file-mentions.md#audio)。换时间段或读取原始分辨率的画面要[保留原文件](./data-directory.md#媒体快照与采样)。

### 修改文件

已有文件须[先读再改](./tool-calls.md#修改前必须先读取)。要把编辑和验证放进同一次调用，见 [Bash 文件命令示例](#bash-files)。

- `Write`：`file_path` 和完整 `content`。`Edit`：`file_path` 和一对 `old_string`、`new_string`，也可传同文件多处替换的 `edits` 数组；每项可设 `replace_all`，默认只接受唯一匹配。
- `ApplyPatch`：传入一个 `patch`，用 `*** Begin Patch`、`*** End Patch` 包住 `*** Add File:`、`*** Update File:`、`*** Delete File:` 等操作。移动用更新头紧跟 `*** Move to:`。可跨文件，先校验整批；执行中失败时检查返回的已应用、已回滚和未恢复路径，不保证进程崩溃时也能回滚。某个片段对不上时不改任何文件，报错会指出最接近的行和第一处不同的列。之后只需重发这一段，其余部分沿用上次的补丁：`*** Begin Patch`、`*** Retry Hunk: 路径`、改正后的片段、`*** End Patch`。
- `NotebookEdit`：`notebook_path` 指向格式 4 的 `.ipynb`。用 `cell_id` 定位，无 ID 时用 `cell-N`。`edit_mode` 默认 `replace`，用 `new_source` 替换并清除代码单元的旧输出。`insert` 要指定 `cell_type`（`code` 或 `markdown`），插在指定单元后，未指定则插在开头。`delete` 必须指定 `cell_id`。

### Bash 与后台输入

`Bash` 用 `command` 执行单条命令或串行步骤，独立命令可改用 [`commands`](#bash-commands)。可用 `description` 加说明。`shell` 可选本机列出的解释器，默认值见 [shell.toolDefault](./settings.md)。按所选语法直接写命令，例如 PowerShell 用 `$env:NAME`，cmd 用 `%NAME%`。Windows 选择 Bash 时查找 Git for Windows（含 PATH 中的非系统盘安装），跳过 System32 和 WindowsApps 的 WSL 别名，找不到时报错。原始结果记录实际程序路径，发生回退时才提示模型。`dangerouslyDisableSandbox:true` 仅在[沙箱策略](./sandbox.md)允许时生效。

- **前台**：`timeout` 以毫秒计，1–600000，默认 120000。受管会话会把超过上限但不超过 86400000 的值折算为 600000。到时仍在运行就转后台并返回现有输出和任务编号。没有受管会话时超时终止。
- **上传和下载**：`scp`、`rsync`、`rclone copy`、`wget`、`yt-dlp`、`curl -O`、`cf r2 objects put`、`aws s3 cp` 等传输命令在前台最多等 30 秒，之后自动转入后台继续，完成时通知。用 [`/tasks`](./interface.md#background-tasks) 看进度。使用 Vault 引用的命令除外，它们须在前台完成。
- **受管后台**：`run_in_background:true` 立即返回任务 ID，`timeout` 为 1–86400000 毫秒，默认不限时。结束时通知包含 ID、状态、摘要及日志路径，不内联全文。可用 [`/tasks`](./interface.md#background-tasks) 查看。仍有受管任务时前台拒绝单纯的延时轮询，返回运行中任务 ID；引用文字、后台及脱离运行不受此限。读取终态会认领通知，不会重复唤醒。
- **交互**：后台默认关闭标准输入。`interaction:"pipe"` 用于 Unix 管道；`"pty"` 用于 Linux 或 Windows 伪终端，初始 `rows` 1–500（默认 24）、`cols` 1–1000（默认 80）。PTY 受[平台和沙箱限制](./sandbox.md#平台没有可用的沙箱时)。
- `TaskInput` 向本会话任务的 `task_id`（也可用 `taskId`、`id`）发送 UTF-8 `data`，最多 64 KiB。`eof:true` 在写入后关闭管道输入，Linux PTY 则发送终端 EOF 字符而不永久关闭；Windows ConPTY 不支持，会拒绝整次调用，且只能由原属进程写入。单独传 `resize:{rows,cols}` 调整终端尺寸，范围同上。`timeout` 为 1–60000 毫秒，默认 10000。写入字节数不等于程序已读取的字节数；部分成功或状态未知时不要直接重发。
- **常驻服务**：普通调用结束会清理子进程。开发服务器用 `detach:true`，返回 `pid` 和日志路径，不列入受管任务；会话空闲或退出 `dcl` 后服务仍会运行，用完须自行停止。返回结果会给出停止命令，服务启动的子进程会一起结束。不能同时指定 `timeout` 或 `run_in_background`。Windows 要看 `isolated`：若为 `false` 并提示 `does not allow breakaway`，服务已启动但可能随宿主退出。先查进程再决定是否换终端重启。

普通前台命令间保留工作目录，不保留变量。单次指定 `cwd` 不改变后续调用的目录。多个独立的前台工具调用同时发出时都从批前目录开始，批末才提交目录变化；显式后台任务从工作区开始。目录超出项目时下一次调用会重置并提示 `Shell cwd was reset to …`。长输出摘要耗时达到 10 秒时附 `Elapsed:`。bash、zsh 和 Git Bash 使用 `pipefail`，下游提前关闭管道可能出现 141，检查 `pipeline_sigpipe`、`success` 和已返回的内容。

使用内置 shell（`brush`）时，命令最后一步是 `grep`、`rg`、`which` 或 `diff`，且只是没找到内容或文件不同，不算失败，显示为 `Exit code 1 (no match)` 或 `(the files differ)`。其他命令失败仍标为错误。

冗余 `cd`、等待轮询、反复嵌套 PowerShell、内联 Python 或 Node、拆散前台命令或串行只读搜索可能触发临时提醒。同类提醒有 4 轮冷却期，不属于命令输出。独立读取可批量提交；命令有依赖时用 `&&` 遇错即停，`;` 则继续。`brush` 中可串联 `dc-read`、`rg`、`dc-glob`。Windows 路径用 `D:/…`，不用 `/d/…`。

前台 `Bash` 中可用 `dc-lsp symbols src/main.rs` 列出符号，或用 `dc-lsp definition src/main.rs 12 9` 查定义。输出为 JSON，完整语法见 [LSP 的三种调用方式](./lsp.md#entry-points)。已连接的 MCP 工具也可以用[去掉前缀的 Shell 命令](./mcp.md#在-shell-中串行调用-mcp)调用。

### Bash：一次执行多条独立命令 {#bash-commands}

例如在仓库和子项目里各做一次检查：

```json
{"commands":[{"command":"git status --short"},{"command":"npm run check","cwd":"ui"}],"timeout":60000}
```

- `commands` 包含 1–8 项，每项只写 `command` 和可选 `cwd`。省略 `cwd` 就从同一个当前目录开始，指定相对路径则按工作区根目录解析。各项不共享变量，也不会改变后续调用的目录。
- 顶层只能另传 `description`、`shell`、`timeout` 和 `force`。各项分别检查权限，最多 4 项同时运行；有些情况会串行执行。超时按每条命令计算，不转后台，不支持交互或常驻进程。
- `results` 按输入顺序返回，逐项看 `ok`、`duration_ms` 和可用的 `exit_code`、`stdout`、`stderr` 或 `error`。`failed` 是失败数。一个失败不会撤销已执行的命令。也可用 [tools.bash 数组写法](./toolscript.md#bash-batch)。

如果第二步依赖第一步，不要用数组。用单个 `command` 写 `npm run build && npm test`，前一步失败就停止；无论前一步是否成功都要继续时用 `;`（需所选 Shell 支持）。

### Bash：在一次调用中读写并检查文件 {#bash-files}

一次 `Bash` 调用可以改文件、跑测试并查看结果。用标准 Bash 写就行，不必学新命令：

```bash
set -e
cat > demo.ini <<'EOF'
port=3000
EOF
sed -i 's/port=3000/port=9090/' demo.ini
grep -q '^port=9090$' demo.ini
echo OK
```

`set -e` 让任何一步失败就停止。小改动、批量替换适合这样写；较大的代码修改仍用 `ApplyPatch` 或 `Edit`，它们会先核对原文。

**前台命令结束后，结果会列出期间改动的文件**，已有文件的较小改动附带差异，不必再运行 `git diff`。终端显示为 `Changed files: demo.ini (created, +1)`。

- 只比较命令前后的文件，所以期间由编辑器或其他进程做的修改也会列出。
- 被忽略的文件不列出；没有读取权限的文件只列名称。最多列 20 个文件，差异合计最多约 6 KB。
- 文件超过 3 万个或扫描超过 0.4 秒的项目暂不检测。只读命令、后台命令、SSH 远程项目和 ToolScript 也不检测。
- 这些修改不进入[回退](./rewind.md)。需要能撤销时，用下表的内置命令或文件编辑工具。

| 要做什么 | 标准 Bash | 内置命令（可回退，按文件权限审批） |
| --- | --- | --- |
| 读第 10–14 行 | `sed -n '10,14p' README.md` | `dc-read README.md --offset 10 --limit 5` |
| 整份写入 | `cat > status.txt <<'EOF'` | `dc-write status.txt --stdin <<'EOF'` |
| 替换一处 | `sed -i 's/draft/ready/' status.txt` | `dc-edit status.txt --old-string draft --new-string ready` |
| 改多个文件 | `python3 - <<'PY'` 脚本 | `apply_patch <<'EOF'` |

macOS 自带的 `sed` 要写成 `sed -i ''`。内置命令改已有文件前，要先用 `Read` 或 `dc-read` 读取，`cat`、`head` 不算。

下面是内置命令的例子，也是模型在本地会话中使用的前台 `Bash` 参数或 `command` 内容，采用 `brush` 或 Bash 语法。写入示例请在工作区的空目录中试，避免覆盖同名文件。在普通终端中，另有[三个只读子命令](./settings.md#shell-read-tools)。

#### 新建状态文件，改好后再报告成功

请求：“创建 `status.txt`，初值是 `draft`，改成 `ready`，确认磁盘上的内容正确后输出 `OK`。”一次 `Bash` 调用的参数如下：

```json
{"command":"dc-write status.txt --content draft && dc-read status.txt && dc-edit status.txt --old-string draft --new-string ready && test \"$(cat status.txt)\" = ready && echo OK"}
```

`dc-write` 创建新文件时不用先读。到 `dc-edit` 这一步，文件已经存在，所以先用 `dc-read` 读取。中间任何一步失败都不会打印 `OK`。

#### 写入多行配置，查找并读取指定行

请求：“新建 `demo.ini`，端口设为 3000，保留字面量 `$HOME`。找出配置文件并只读端口所在的第 2 行。”

```bash
set -e
dc-write demo.ini --stdin <<'INI'
[server]
port=3000
root=$HOME/site
INI
dc-glob '*.ini'
rg -n '^port=' demo.ini
dc-read demo.ini --offset 2 --limit 1
```

`<<'INI'` 中的单引号让 Shell 不展开正文中的 `$HOME`。`dc-glob` 按文件名查找，`rg` 找到 `2:port=3000`，`dc-read` 从第 2 行开始读 1 行。如果要根据读到的内容决定怎么改，就在这里结束调用，等模型看完结果再继续。

#### 同一个文件改两处

接上例：“把端口改为 8080，站点目录从 `site` 改为 `public`，保留 `$HOME`。”把两处替换放进一个 `edits` 数组：

```bash
set -e
dc-read demo.ini
dc-edit --json '{
  "file_path": "demo.ini",
  "edits": [
    {"old_string": "port=3000", "new_string": "port=8080"},
    {"old_string": "root=$HOME/site", "new_string": "root=$HOME/public"}
  ]
}'
cat demo.ini
```

每项默认要求原文只出现一次。匹配多处时，先读上下文，把 `old_string` 写得更具体。确实要全部替换时才用 `--replace-all`，或在对应的 JSON 项里写 `"replace_all":true`。

#### 一份补丁同时更新配置和新增说明

接上例：“把端口从 8080 改成 9090，新建 `quickstart.md` 写明访问地址，核对两个文件使用同一端口。”

```bash
set -e
dc-read demo.ini
apply_patch <<'PATCH'
*** Begin Patch
*** Update File: demo.ini
@@
-port=8080
+port=9090
*** Add File: quickstart.md
+访问 http://localhost:9090/
*** End Patch
PATCH
test "$(rg -N '^port=' demo.ini)" = 'port=9090'
test "$(cat quickstart.md)" = '访问 http://localhost:9090/'
echo OK
```

这里用的是 `ApplyPatch` 的补丁格式，不是 `git diff` 的输出。已有文件都要先读，新建的 `quickstart.md` 不需要。

内置 `rg` 搜索文件时默认带行号，搜索管道输入和在 `$(rg …)` 中不带。需要去掉时用 `-N`。末尾输出 `OK` 表示两项检查都通过；如果检查失败，之前成功写入的内容不会因此自动撤销。

**使用条件**：在前台 `command` 中直接写出命令名，路径相对命令执行时的目录。写入命令不适用于后台任务、`detach`、PTY 或只读代理。批准 `Bash` 不等于批准文件修改，内置命令仍检查对应工具的开关、权限和文件版本。若提示 `File has been modified since read`，先重新读取并核对变化，再决定如何修改。

### Monitor

`Monitor` 后台运行 `command`，按 [Bash 规则](./permissions.md#本会话-bash-授权)审批。用 `description` 标识通知，可选 `shell`。与后台 Bash 只在结束时通知不同，它把标准输出每行变成通知，200 毫秒内合并；标准错误只写日志。管道每级应逐行刷新，只输出需处理的事件，如 `tail -f app.log | grep --line-buffered ERROR`。

`timeout_ms` 为 1000–3600000，默认 1800000。可设更大的 `max_runtime_ms`（最多 86400000），例如 600000 和 7200000 表示每 10 分钟续期，总共最多 2 小时。续期不重启脚本，续期通知每分钟最多一次。脚本退出、会话结束、达到总时限或一分钟内超过 30 个事件都会停止；也可用 `TaskStop`，不能用 `TaskUpdate` 强行完成或删除运行中的监视。

### Python

每次调用都会启动新的解释器进程，不保留上次的变量。工具用 `-X utf8 -u` 运行脚本。例如，检查解释器和工作目录时，可让模型传入以下参数：

```json
{"code":"import os, sys\nprint(sys.executable, os.getcwd())"}
```

`Python` 直接执行必填的 `code`，可传 `description` 和工作区或允许目录内的 `cwd`。脚本以 `__main__` 运行，`__file__` 指向真实文件，标准输入为空，`input()` 会遇到 `EOFError`。纯 Python 片段、数值实验和对象检查用它；需要管道、重定向、脚本参数或 `python -m` 时用 Bash。

- `interpreter` 与 `conda` 至多选一个。省略时依次尝试 `python.path`、`VIRTUAL_ENV`、`CONDA_PREFIX`、工作区 `.venv`/`venv`/`env`、PATH；Windows 优先试 `py -3`，跳过 WindowsApps 占位程序。显式路径须存在，裸名须在 PATH 中。可用 `py -0p`、`conda env list` 或 `which python` 查询。环境提醒列出默认路径和版本；结果中的 `interpreter`、`interpreter_source` 可核对实际选择。
- `save_name` 把脚本保存在工作区 `temp/` 下，返回 `script_path`。相对 `.py` 路径最多 200 字节、8 层目录，不含 `..`，拒绝符号链接。会创建目录并**覆盖同名文件**。省略则使用临时文件，前台结束后删除，`script_saved` 为 `false`。
- `env` 在启动前合并到继承环境，最多 32 个键、总计 16 KiB，不得设置宿主保留的后台变量。`PYTHONPATH` 按 `cwd`、传入值、继承值的顺序去重合并。
- `timeout` 为 1–600000 毫秒，前台默认 120000；`run_in_background:true` 时默认不限时。输出捕获和任务查询同 Bash。`Python(*)` 放行的是任意源码，不是 Shell 命令；[计划模式](./plan-mode.md)默认拒绝，不能用 `dangerouslyDisableSandbox`。

### Node

`Node` 用宿主 Node.js 直接运行必填的非空白 `code`，不经过 Shell，默认按需加载，可用 `ToolLoad({"names":["Node"]})` 加载；加载不授予执行权限。每次调用启动新的 Node 进程，不保留上次的变量。可选参数为 `save_name`、`env`、`interpreter`、`cwd`、`timeout`、`run_in_background` 和 `description`。`cwd` 默认为会话工作区，须是工作区或允许目录内的现有目录，相对路径按会话工作区解析，`process.cwd()` 指向它；标准输入为空，`fs.readFileSync(0)` 读到零字节，源码不会经标准输入传入。

未指定 `save_name` 时，源码作为 `snippet.cjs` 在私有系统临时目录中按 CommonJS 执行，因此即使工作区为 `"type":"module"` 或处于只读模式也能运行；临时目录在进程结束后删除。例如：

```jsonl
{"code":"console.log(process.cwd(), __filename)"}
{"code":"import { readFile } from 'node:fs/promises';\nconsole.log(await readFile('package.json', 'utf8'))","save_name":"example.mjs"}
```

- **输出**：用 `console.log` 打印。文件中的 `6 * 7` 不会隐式输出，也没有 `node -p` 的表达式回显；应写 `console.log(6 * 7)`。结果保留 stdout、stderr、退出码或信号，非零退出（包括 Node 自身的 141）按失败处理。`env` 在启动前传入，最多 32 个键、总计 16 KiB，不得设置宿主保留的后台变量，输入会出现在调用记录里。
- **保存与模块格式**：`save_name` 是会话工作区 `temp/` 下的相对路径（不随 `cwd` 改变），支持 `.cjs`、`.mjs`、`.js`，最多 200 字节、9 个非空路径分量。`.cjs` 按 CommonJS 执行，`.mjs` 按 ESM 执行，可静态 `import` 和使用顶层 `await`；`.js` 由当前 Node 版本按所在包的 `package.json` 和模块检测决定，需要确定语义时显式写扩展名。CommonJS 中 `__filename`、`__dirname` 指向真实入口文件，ESM 用 `import.meta.url`。保存会创建父目录并原子替换已有普通文件，返回绝对 `script_path` 和 `script_saved:true`，文件在调用结束后保留；未保存时 `script_saved` 为 `false`。拒绝绝对路径、盘符/设备路径、`..`、符号链接和非普通目标，同一目标的并发写入会等待或报忙。
- **模块解析**：未保存的临时脚本里，`require('./x')` 从 `cwd` 解析，与 `node -e` 和相对文件 I/O 一致；保存的脚本以及相对 `import` 从入口文件所在目录解析。CommonJS 除 Node 正常的文件相对查找外，还合并 `NODE_PATH`：`cwd/node_modules`、`cwd` 到工作区的各级祖先 `node_modules`、`<工作区>/node_modules`、本次传入的 `NODE_PATH` 和历史 `NODE_PATH`，去重保序；工作区外的允许 `cwd` 只加自己的 `node_modules` 和工作区的 `node_modules` 条目。排在最后的是这个 Node.js 的全局包。ESM 不使用 `NODE_PATH`：`<工作区>/temp/` 下的 `.mjs` 按自身祖先链找到工作区根 `node_modules`，把 `cwd` 设为兄弟包不会改变静态 `import` 的位置。为 monorepo 中的某个包锚定 CommonJS 解析时，用该包内绝对文件名调用 `createRequire`。
- **Playwright**：脚本可以直接 `require('playwright-core')`，适合测试本地页面。没有安装时，结果会给出安装命令和本机 Chrome 的路径。操作需要登录的网站请用 [Browser](#browser)。
- **解释器**：v1 没有 `node.path` 设置。省略 `interpreter` 时在启动器 PATH 中查找 `node`（Windows 为 `node.exe`），跳过 `.cmd`/`.bat` 包装器；已激活的 nvm、fnm、Volta 或 mise 只要在 PATH 上提供可用可执行文件即可。GUI 的 PATH 可能不同，可传绝对 `interpreter`（路径可含空格）或单个可执行名；显式选择在应用本次 `env` 前解析，裸名按宿主 PATH 查找，失败时直接报错而不回退默认。结果中的 `interpreter`、`interpreter_source`、`interpreter_changed` 可核对实际选择。
- **超时与托管任务**：`timeout` 为 1–600000 毫秒，前台默认 120000。在受管会话中直接调用 `Node` 时，它是等待上限，到时仍在运行就转为受管任务并返回任务 ID；非受管前台调用到期会终止进程树。显式 `run_in_background:true` 立即启动受管任务，此时 `timeout` 是可选的执行时限，省略则不设。可用 `TaskGet`、`TaskStop`、日志和完成通知，任务标签依次取 `description`、`save_name` 或 `Run Node`，任务元数据不保存源码和 `env`。未保存脚本的临时目录由进程所有者持有，正常结束、取消、硬超时或 `TaskStop` 后清理，转入后台的任务在终止后清理。
- **从 ToolScript 调用**：只能在前台运行 `Node`。如果调用超时或父脚本被取消，宿主会终止 Node 进程树，不会把它转为后台任务。
- **与 ToolScript、Bash 的分工**：`Node` 启动新的宿主进程，可用 Node API 和项目已安装的包；`ToolScript` 是有界的 QuickJS 环境，用于在脚本里调用其他工具，不是通用 Node.js 环境。需要 Shell 管道、重定向、脚本参数、包管理器命令或 Node CLI 标志时用 `Bash`。
- **临时提醒**：模型在前台 `Bash` 中单独用 `node -e`、`--eval`、`-p`、`--print` 或 heredoc 执行片段（可带简单 `cd … &&`），累计第二次时会收到改用 `Node` 的建议，同批两次也算。提醒不属于命令输出，接下来 4 个工具轮次内不重复。脚本文件、额外参数、管道或其他复合命令不计入；`Node` 既不能调用也不能加载时不提醒。
- **权限与沙箱**：`Node` 按源码文本匹配规则，不能像 Shell 命令那样逐段审查；`Node(*)` 和裸 `Node` 放行任意源码，[计划模式](./plan-mode.md)拒绝，审批不提供本会话整类放行。见 [Python 与 Node 规则](./permissions.md#python-与-node-规则)和 [Node 的沙箱行为](./sandbox.md#python-与-node-工具)。

## ContextSearch

从已保存的用户消息、助手正文、工具参数和工具结果中找回命令、脚本、路径或报错。`scope` 默认 `session`，子代理或分叉查自己的会话（含复制进来的历史）。`project` 查当前项目或工作区，`global` 查全部已保存会话；跨会话时每页最多扫描 32 个会话，结果带 `session_id`。历史内容不是新指令。

例如，要找压缩前写在浏览器脚本里的函数，可以查 `{"query":"window.bug014","tool_name":"Browser","range":"before"}`。参数按原文匹配，保留换行和引号。只查模型最初写下的参数，不查钩子或宿主改写、补充的值。没有保存原始参数时就跳过。敏感值会隐藏，`vault://` 引用不会展开。工具不会搜索自己的调用。

- `query` 为非空、区分大小写的字面子串，最多 512 个 UTF-8 字节。`regex:true` 使用 Rust 正则，可用 `(?i)` 忽略大小写。文本窗口有重叠，正则锚点以窗口为界。
- 一次查多个词时，设 `regex:true`，用 `|` 隔开各词。例如 `{"query":"timeout|refused","regex":true,"range":"before"}` 会找出最近一次压缩前含 `timeout` 或 `refused` 的记录。不开启正则时，`|` 也会当作普通字符匹配。
- `role` 可选 `user`、`assistant`、`tool`；`tool_name` 完整匹配，不分大小写。`role:"tool"` 和 `tool_name` 都会查参数和结果。命中参数时返回 `part:"input"`，命中结果时返回 `part:"output"`。同一次调用的两条记录共用 `tool_call_id`。
- 仅当前会话可用 `range`（默认 `all`；`before`、`after`）和 `boundary_id`，默认对应最近一次压缩。工具名和边界 ID 各不超过 128 个 UTF-8 字节。
- 结果从新到旧，`limit` 1–10，默认 5，JSON 最多 12 KiB。引用含 `message_id`、时间戳、角色及可用的 `turn_id`、`tool_name`、`tool_call_id`。保持查询与过滤条件不变，将 `next_cursor` 作为 `cursor`（最多 2,048 字节）续查，即使本页没有命中。
- 每页最多 25,000 行元数据、24 MiB 读取量，每个文本窗口最多 8 MiB。`scan_truncated` 表示达到预算或跳过结构化来源，`has_more` 表示有未返回的匹配。需完整解析的命令、读取和编辑结果超过 8 MiB 或无法解析时计入 `skipped_structured_sources`。不检索图片原始数据、思考内容或完整的请求记录。
- 摘录最多 384 个 UTF-8 字节。`excerpt_truncated` 表示来源有省略，`match_truncated` 表示匹配本身也被截短，可缩短关键词或按消息和工具调用 ID 回看。

## 计划、任务与定时

- `AskUserQuestion`：`questions` 含 1–4 个问题，每项有 `question`、`header`（最多 12 字符）、`multiSelect`（默认否）和 2–4 个 `options`（`label`、`description`、可选 `preview`）。通常省略预填 `answers`、选项备注 `annotations` 和来源 `metadata.source`。见[模型向你提问](./tool-calls.md#模型向你提问)。
- `EnterPlanMode` 无参数。`ExitPlanMode` 提交[计划](./plan-mode.md)，可附 `allowedPrompts`（最多 32 个 `tool`、`prompt` 对象），供审阅，不直接授权。
- `ProposeGoal`：`condition` 最多 500 个 UTF-16 码元，`ask_user` 默认 `true`，仅与当前活跃目标一致时才可免问。`CompactContext` 用 `keep` 说明压缩时要保留的内容（1–2000 字符）；`Restart` 传 `reason`（最多 500 字符），`auto_continue` 默认 `false`。
- `TodoRead` 无参数，`TodoWrite` 用 `todos` 替换整个会话清单。每项含 `content`、`status`（`pending`、`in_progress`、`completed`），可附 `activeForm`。全部完成后自动清空。
- `TaskCreate` 用 `name` 或 `subject` 命名，可传 `description`、`priority`、`activeForm` 和 `metadata`。`TaskList` 无参数。`TaskUpdate` 以 `id` 或 `taskId` 定位，除上述字段还可传 `output`、`owner`、`status`（`pending`、`in_progress`、`running`、`completed`、`failed`、`cancelled`、`deleted`）。
- `addBlockedBy`、`addBlocks` 追加依赖，自动同步反向关系。`setBlockedBy` 整体替换直接依赖，`[]` 清空，不能与追加或删除任务同时用。必须引用本会话已有任务，不能成环，冲突时整次不写入。
- `TaskGet` 按 `id`（也接受 `task_id`、`taskId`）立即取快照。`block:true` 等受管任务结束，`timeout` 为 0–600000 毫秒，默认 30000，0 立即返回。`retrieval_status`（`success`、`not_ready`、`timeout`）不是任务状态，超时不会停进程。取消用 `TaskStop` 的 `task_id`（旧名 `shell_id`），发出停止请求不等于已经停止。
- 给 `TaskGet` 传 `max_output_bytes`（4–1048576，分页默认 16384）或 `cursor` 切换到 `output_mode:"page"`。用 `next_cursor` 续读追加的日志，`has_more` 表示当前还有内容，`output_truncated` 表示本页达到上限。游标不授权；日志被替换、截断、改写或记录不支持追加时不能续读。
- [定时任务与循环](./scheduling.md)：`CronCreate` 传 `cron`（本地时间，五段）和 `prompt`（最多 64 KiB）。`recurring` 默认开启，重复任务 7 天到期。`durable` 默认关闭，会话任务与持久任务合计上限 50。`CronList` 无参数，`CronDelete` 用 `id`。
- `ScheduleWakeup` 用 `delaySeconds`（限制在 60–3600 秒）、`reason`、`prompt` 安排一次唤醒。`noop:true` 表示本次检查没有新进展，不取消唤醒。单传 `stop:true` 结束动态循环。

## 代理与协作

`Agent` 用 `description` 标题和 `prompt` 说明任务，复杂任务可先用 [task-template](./skills.md#task-template)。`subagent_type` 默认为 `general`，`/agents definitions` 查看可用类型及自定义代理。

- `general` 使用会话允许的工具；`guide` 解释流程；`verify` 测试并报告证据。
- `explore` 查文件、符号和调用位置，返回文件和行号；`plan` 调查实施步骤、风险及验证方法。两者只使用获准的 `Read`、`Glob`、`Grep`、`ListDir`、`Bash`、`WebFetch`、`WebSearch`。Bash 只允许只读查询，拒绝其他命令、后台和脱离运行。
- [`web-fetch`](./web-fetch.md#web-fetch-agent) 只读网页，默认前台等待。其余默认 `run_in_background:true`，完成时通知父会话，不需轮询。独立任务可以并行。
- `fork` 复制截至分叉时的完整历史和本轮工具结果，`prompt` 只需写旁支任务。标题为 `Fork: <description>`，继承模型及绑定代理，只在后台运行；不能再分叉，不能传 `run_in_background:false`、`model`、输出结构或工具列表。

普通委派可指定当前提供商的 `model`、`effort`（`low`、`medium`、`high`、`xhigh`、`max`）及 `isolation`。省略或 `null` 使用当前目录，`worktree` 为子会话创建独立 Git 工作树，不改变父目录。与父会话同目录的新子代理还会得到父会话用 `--add-dir` 或 `/add-dir` 添加的目录；在独立工作树或其他目录中的不会。

要让已完成的后台子代理接着做，用 `SendMessage` 单独发给它，`to` 填 `Agent` 返回的 `session_id`。它会带着原来的对话和工作树继续，完成后再次通知父会话。重新调用 `Agent` 会另开会话。详见[会话消息](./session-messages.md#什么时候送达)。

```text
/agents model
/agents model explore MODEL_ID
/agents model explore default
```

依次为列出默认模型、为类型指定模型、恢复继承。会话外用 `dcl agents model`，设置保存在 `config/agent-models.json`。调用参数优先，其次是类型设置，最后继承父模型；启动代理时检查模型 ID。

前台子代理返回、失败或中断时会清理它启动的受管 Bash 和 Monitor。结果列出已停止、5 秒内未确认停止、停止失败或未完成检查的任务。后台代理仍在运行时，交互会话 worker 不会因空闲回收；最后一个监督进程结束后重新计时 10 分钟，显式关闭或致命错误除外。遇到 `unresponsive`，查 `data/sessions/<storage_key>/turns/<任务 ID>/` 中的 `state.json`、`stderr.log`、`supervisor.stderr.log` 和 `supervisor.exit.json`（启动方先退出时可能没有）。旧 `running` 记录不能证明进程存活。

### 消息、团队与工作树

- `ListAgents` 列可联系的代理，`q`、`channel` 是保留字段（各最多 256 字符，暂不过滤）。`SendMessage` 默认 `operation:send`，`to` 为队友名、`*`、`parent` 或列表中的地址（最多 300 字符）。有团队时 `*` 发给全队，没有时发给本会话正在运行的后台子代理；`parent` 在子代理中指启动它的会话，`message` 为文本或协议对象。`summary` 仅显示给发件方（最多 200 字符），`notify_when_idle` 保留不用。运行中的收件方在下次调用模型时读取消息，不会重复启动。
- 其他 `operation`：`receive`、`pending_count`、`mark_read`、`sent`、`peers`、`shutdown_request`（仅团队负责人可发起）、`shutdown_response`、`plan_approval_response`、`request_status`。按操作传 `request_id`、`approve`（布尔或 yes/no）、`reason`、`feedback`、`message_id`、`unread_only`、`timeout_ms`（至少 1，默认 60000）。
- `team` 管理持久项目团队。`operation` 为 `create`、`get`、`list`、`delete`、`run` 或 `reset_task`，按操作传 `team_id`、`task_id`、`name`、`tasks`（每项含 `prompt`、`description`）。
- 另有实验性 `--agent-teams`，打开后增加三个按需工具：`TeamCreate`（`team_name`、`description`、`agent_type`）、`TeamSpawn`（`team_name`、1–8 个 `members`，每项 `name`、`prompt`、`agent_type`，类型默认 `general`）和无参数 `TeamDelete`。
- `EnterWorktree` 用 `name` 创建（最多 64 字符，省略则随机命名），或用 `path` 进入本仓库已有的非主工作树，两者互斥。`ExitWorktree` 用 `action:keep` 保留，或 `remove` 删除本会话创建的工作树但保留分支。按路径进入的工作树不能删除。遇到未提交或未跟踪文件会停下，确认可丢弃后才传 `discard_changes:true`。
- `ReportFindings` 提交[审查](./code-review.md)结果。`level` 可选上述五档，`findings` 最多 32 项，可为空。每项必填 `file`、`summary`、`failure_scenario`，可附 `line`、`short_summary`（60 字符内）、`category`（40 字符内）、`verdict`（`CONFIRMED`、`PLAUSIBLE`）、`outcome`（`fixed`、`skipped`、`no_change_needed`）。

## 联网与专用工具

- [Vault](./vault.md)：Agent 按内置 `dc-vault` 技能的说明，在 Brush 中用 `dc-vault` 查询凭据和引用字段，不再加载专用凭据工具。
- [WebSearch](./web-search.md)：`query` 或 `queries`（1–5 项），可选 `allowed_domains`、`blocked_domains`。[WebFetch](./web-fetch.md)：`prompt` 加 `url` 或 `urls`（1–10 项），单页续读用 `offset`，PDF 可用 `pages`。
- [MCP](./mcp.md)：`McpInstall` 传 `id`、`name`、`transport`；本地用 `command`、`args`、`env`、`cwd`，远程用 `url`、`headers`。`ListMcpResources` 需 `server_id`，`ReadMcpResource` 还需 `uri`。服务提供的工具名为 `mcp__服务名__工具名`。
- [数据库](./database-tools.md)：`MySQL`、`Postgres`、`SQLite` 按操作选用 `action`、`name`、`sql`、`filter`。前两者另有 `host`、`port`、`username`、`password`、`database`、`timeout_ms`。MySQL 和 SQLite 有 `skip_column_names`，MySQL 还有 `ignore_warning`，Postgres 有 `tuples_only`。SQLite 用 `path`、`max_rows` 指定文件和行数上限。
- [SSH](./ssh.md)：`action`、`name`、`command`、`host`、`port`、`username`、`password`、`identity_file`、`timeout_ms`。
- [LSP](./lsp.md#operations)：必填 `operation` 和 `filePath`。除 `documentSymbol`、`workspaceSymbol`（用 `query` 搜索）和 `diagnostics` 外，还须传从 1 开始的 `line` 和 `character`。可用 `pythonEnv` 指定虚拟环境，`raw: true` 保留协议原始结果。
- [外部代理](./external-agents.md) `DeepSeekCode`、`ClaudeCode`、`Codex` 使用 `prompt`、`mode`、`model`、`timeout_secs`，续接用 `session_id`。
- [OcrImage](./ocr.md)：`path`，可指定 `region`（`x`、`y`、`width`、`height`）、`scale`、`min_confidence`、`rotate`、`auto_rotate`、`use_layout`、`use_seal`、`use_table`、`use_formula`。[ImageGenerate](./image-generation.md)：`prompt`、`file_path`、`referenced_image_paths`、`transparent_background`、`size`、`quality`。
- [桌面操作](./computer-use.md)：`cua_js` 传 `code` 和可选 `timeout_ms`，`cua_js_reset` 无参数。旧式 `computer_control` 按 `action_type` 选用 `coordinate`（`x`、`y`）、`button`（默认 `Left`，也可 `Right`、`Middle`、`Back`、`Forward`）、`key`、`text`、`scroll_y`、`scroll_x`、`duration_ms`。
- [ImNotify](./im.md#_5-用-imnotify-主动推送)：`action: "list_targets"` 列出机器人账号和已知会话。核对 `channel`、`account_id`、`chat_id` 和收件人后，用 `action: "send"` 发送 `text` 或本地 `file_path`。附件和话题支持取决于渠道。

### GitHub

Git 本地操作用 `Bash`。`GitHub` 通过 `gh` 操作仓库，传 `operation`、可选 `repo`（`owner/name`，默认当前仓库）和 `timeout_secs`（1–300 秒，默认 60）。`number` 为正整数。写入的 `body` 最多 128 KiB，返回的单条正文最多 8 KiB，响应最多 1 MiB，标准错误最多 4 KiB。创建 PR 并推送时由审批端填写 `approval_summary` 核对推送目标，调用时省略。

- `pr_prepare`、`pr_create` 用 `head`、`base`，创建时用 `title`、`body`、`labels`（最多 20 个），`push`、`draft` 默认关闭。见[准备和创建 PR](./permissions.md#github-工具-准备和创建-pr)。`pr_status` 可指定 `number`、`log_lines`。
- `pr_review_threads` 用 `number`、`include_resolved`、`cursor`、`per_page`（1–100，默认 30）；`pr_reply`、`pr_resolve_thread` 用 `thread_id` 配合 `body` 或 `resolve`。见[检查和讨论](./permissions.md#github-工具-pr-审查讨论)。
- `issue_create` 用 `title`、`body`、`labels`（最多 20 个）；`issue_comment`、`pr_comment` 用 `number`、`body`。`pr_merge` 指定 `number`、`merge_method`（默认 `merge`，另有 `squash`、`rebase`），可用 `match_head_commit` 核对源提交。

### Browser

使用 [Vault 凭据](./vault.md#浏览器)时，只把 `vault://名称/字段` 放在 `args` 的值里，代码通过 `browserUse.args` 读取。不要把引用或明文写进 `code`。

在 `code` 里直接写 `dsb -e` 的 JavaScript，不再传 `method`、`steps` 或脚本文件。例如一次调用完成导航和标题读取：

```js
Browser({
  description: "读取示例网站标题",
  code: "await page.goto(browserUse.args.url); return await page.title()",
  args: { url: "https://example.org" },
  state: true
})
```

- 工具说明里的 `Task binding` 标明未绑定或已绑定的 ID。通常省略 `task_id`；首次调用会分配 ID，恢复会话时复用。接管自己已有的任务时可在首次调用提供正整数 `task_id`（长 ID 用十进制字符串），或由宿主设置 `DSB_TASK_ID`。不要并发控制同一任务。
- 会话 shell 里的 `dsb` 与 Browser 工具使用同一个任务，dcl 会自动设置 `DSB_TASK_ID`。要用命名资料或指定显示器，或中途更换，先执行 `await browserUse.close({}); await browserUse.start({profile:"名称", display:":1"})`，之后照常调用。服务会为另一份资料另开一个 Chrome，其他任务的浏览器不受影响（需要更新 dsb 服务端）。
- 每次调用都要等一次模型回复。能预料的步骤应写进同一段脚本，只在登录、验证码、提交前等需要判断时分开。
- 无需另跑 `dsb health` 或读启动日志。连接本机回环 HTTP 地址失败时，工具调用 PATH 上的 `dsb` 并等待服务就绪；需先配置好后端。`DSB_AUTO_START=0` 可关闭自动启动。远端服务需自行启动。认证沿用 `DSB_SERVER_TOKEN`。
- 默认检查任务是否存在，缺失才打开可见浏览器。脚本自己调用 `browserUse.start` 时不会预先打开页面。只查帮助、附着或释放任务时传 `ensure_page:false`，例如 `Browser({code:"return await browserUse.close({})", ensure_page:false})`。用户要求关掉浏览器窗口时用 `browserUse.close({closeBrowser:true})`，还有其他任务在用时 dsb 会拒绝。不要停止共享服务。
- `description` 是给你看的操作说明，不发给 dsb。CLI 显示说明、Vault 引用和脚本预览，展开可看完整脚本；没有说明时直接显示脚本。旧调用的 `sensitive:true` 也不会再隐藏脚本。说明和代码中不要写明文凭据。
- 脚本上限 1 MiB。`args` 通过 `browserUse.args` 读取；`state:true` 附加页面状态。使用 Vault 时只返回执行状态、绑定信息和一行固定的 `Page now:` 提示，说明登录页接下来要账号、密码还是验证码，不返回页面内容。`timeout_ms` 为脚本执行时限（1–900000 毫秒，默认 300000）。结果不确定时先观察，不要重放提交。

### 技能、脚本与兼容工具

- `Skill` 传 `skill`（不带 `/`，插件技能用 `插件:技能`）和可选 `args`。`context: fork` 在隔离会话执行。见[技能](./skills.md)。`PluginRun` 用 `plugin`、`command`、`input` 以本机用户权限执行已安装并启用的插件命令。
- [Workflow](./workflows.md) 在后台运行，按 `scriptPath`、`script`、`name` 的顺序选择来源，可传 `args`、`title`、`resumeFromRunId`。脚本上限 512 KiB，同时最多 4 个代理。
- [ToolScript](./toolscript.md)：传 JavaScript `source`，可附 `args`、`description` 和 `run_in_background`。可用 `await tools.call('Bash', { command: 'git status' })` 或 [快捷方法](./toolscript.md#shortcuts)组合工具，支持 MCP 和前台 Agent，不支持 fork。见[调用记录](./tool-calls.md#script-results)和[错误、取消及资源限制](./toolscript.md#limits)。
- `brief`：`operation:brief` 摘取 `content`，可设 `include_keywords` 和 `format`。`short`、`medium`（默认）、`detailed`、`bulletpoints`/`bullets` 分别默认 50、150、300、200 字符，`max_length` 可改为 1–100000。`code_summary` 取 `code` 首尾，`diff_summary` 统计 `diff`。
- `SyntheticOutput` 返回明确标记的模拟结果，用 `content`、`output_type`（`text`、`json`、`error`）、`metadata`，不代表真实执行。
- `Config` 只管理旧项目 `.claude.json`、`.clauderc.json`，不是 `dcl config`。按 `operation`（`get`、`set`、`list`、`merge`、`sources`、`create`）传 `source`（`local`、`project`、`default`）、`key`、`value`，文件上限 1,000,000 字节。

## 角色专用工具

以下工具由 Super Agent 按角色和任务阶段直接提供，不是普通会话能用 `ToolLoad` 打开的开关。

- Router：`CrpCreate` 需 `spec`，必填 `title`、`workspace`、`targets`（1–64 个目标的绝对路径）、`goal`，可附 `requirements`、`acceptance_criteria`（`id`、`description`）、`constraints`、`out_of_scope`、`target_branch`、`repository_target_branches`。`CrpList` 可按 `status` 筛选。`CrpShow`、`CrpUpdateSpec`、`CrpSend` 都需 `task_id`；更新还需 `spec`，发送还需 `to`（`coder`、`reviewer`、`tester`）和 `content`。`CrpAnswer` 用 `approval_id`、`decision`（`approved`、`rejected`）及可选 `note`。
- Coder、Reviewer：`CrpProposeTask` 的 `proposal` 需 `summary`，可加 `reason`、`severity`。`CrpSubmit` 按下表的 `kind` 提交 `payload`，其中还要带 `spec_version`（至少 1），可带 `round`（非负）。
- Reviewer 还可按 `session_id` 使用 `SessionMetadata`、`SessionChildren`、`SessionMessages`、`SessionEvents`。后两者可传 `cursor` 和 `limit`（1–100，默认 20），事件可按 `type` 筛选。`ArtifactRead` 传 `artifact_id`，大日志用 `cursor` 每次续读 64 KiB。只查本任务允许的证据。

| 角色与 `kind` | `payload` 内容 |
|---|---|
| Coder：`plan` | `understanding`，可附 `scope`、`steps`、`verification`、`risks` |
| Coder：`implementation` | `summary`，可附 `commits`、`tests`（每项 `command`、`passed`，可附 `evidence_ref`） |
| Coder：`integration` | `targets` 每项需 `repository_id`、`target_branch`，可附 `before_commit`、`after_commit`、`conflict`、`tests_passed`、`issues` |
| Reviewer：`review` | `verdict`（`APPROVED`、`CHANGES_REQUESTED` 或 `BLOCKED`）、`stage`（`IMPLEMENTATION` 或 `FINAL_DELIVERY`）、`reviewed_versions`（`repository_id`，可附 `commit`、`snapshot_ref`）、`acceptance_results`（`criterion`、`passed`，可附 `evidence`）。可附 `verification`、`limitations`、`issues`（`severity`、`location`、`description`，可附 `expected`） |
| Reviewer：`harness` | 可附 `notes`、`findings`。每项需 `category`（`MODEL`、`HARNESS`、`TOOL`、`ENVIRONMENT` 或 `REQUIREMENT_AMBIGUITY`）、`severity`、`phenomenon`，可附 `evidence`、`impact`、`probable_cause`、`confidence`（0–1）、`suggestion`、`validation`、`create_task` |

Reviewer 的 `severity` 可选 `LOW`、`MEDIUM`、`HIGH`、`CRITICAL`。Tester 使用另一套 `CrpSubmit` 格式：

1. `kind:test_plan`：`payload.checks` 每项填 `criterion`、`test_id`、`target`、`command`、`assertion`，可附 `setup`。
2. `kind:test_patch`：`payload` 填 `plan_id`、`repositories`（`repository_id`、`base`、`tip`），可附 `snapshot_files`（`target`、`path`、`content`，二进制用 `base64:true`）。
3. 验证阶段用 `CrpRunTest` 执行已批准的 `test_id`，再提交 `kind:test`。`payload` 包括 `verdict` 和 `receipts`（每项 `receipt_id`、`result`、非负 `count`）。结论和结果取 `PASS` 或 `FAIL`。通过要有正数计数和日志原文 `quote`。失败附 `defects`（`criterion`、`test_id`、`location`、`reproduction`、`expected`、`observed`、`evidence_ref`），受影响未运行项填 `not_run`（`test_id`、`reason`）。

## 导入工作区的旧计划

旧 `plan_mode` 不再提供。用以下命令从工作区的 `.claude/coordination.sqlite3` 只读导入选中的计划：

```bash
dcl tasks import-plan --workspace PROJECT --session SESSION_UUID --plan PLAN_ID --dry-run
dcl tasks import-plan --workspace PROJECT --session SESSION_UUID --plan PLAN_ID
dcl tasks import-plan --workspace PROJECT --session SESSION_UUID --current
```

任务只属于目标会话，不自动同步。退出码 0 表示创建或无变化（含预览），1 表示冲突或错误，2 表示参数无效。原 `create`、`add_step` 用 `TaskCreate`，`get`、`list` 用 `TaskGet`、`TaskList`，`update_step` 用 `TaskUpdate`。放弃时设 `status:cancelled` 保留结果；拆分时取消旧步骤，再创建新步骤并设置依赖。

## 已移除的工具

- `TaskOutput` 已合并到 `TaskGet`。旧记录中的 `TaskOutput` 默认等待任务结束，新调用若要等待须传 `block:true`。
- `ToolSearch` 无兼容别名，调用、规则和 Hook 改为 `ToolLoad` 与完整名称数组。旧记录保留原名，恢复时须重新按名加载。
- `Delegate`、`Worker` 改用 `Agent`；`smart_grep`、`smart_edit` 改用 `Grep` 和 `Edit`；`smart_project_scan` 改用 `Glob`、`Grep`、`Read`。`MultiEdit` 只保留为 `Edit` 的兼容别名。
- `todo_write` 改用 `TodoWrite`。`cron`、`worktree` 仍能处理旧记录，模型改用 `CronCreate`、`CronDelete`、`CronList` 和 `EnterWorktree`、`ExitWorktree`。
