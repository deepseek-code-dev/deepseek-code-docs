# 工具调用与改动详情

模型通过工具读文件、改文件、运行命令。本页说明这些调用在终端里怎样显示，以及怎样查看完整的输出和改动。

## 调用就地显示，结果原位替换

`○` 表示正在调用，`●` 表示这条记录已结束，不等于执行成功：也可能被拒绝、中断或转入后台。纯文本终端不能原位更新，会保留开始和结束两条记录。

在默认工具布局（`Tool display = default`）下，工具调用一开始就以它在记录里的样子出现在工作区：上一段内容的正下方是标题，下面一行 `⎿  Running…`，运行超过 2 秒时附上已用时间。调用结束后，结果在同一位置替换 `Running…`，整个画面不跳动，阅读的视线自然往下走：

```text
○ #3 Bash(npm test)
  ⎿  Running… (5s)
```

所有工具调用都带编号，本次会话从 `#1` 开始依次递增，讨论"第 3 次调用的输出"时一眼就能找到。结束后的记录如下：

`Bash` 与 `PowerShell` 命令标题默认占一行，按当前终端宽度显示，不再提前截成固定字符数；超过可用宽度时以 `...)` 标明省略。点击标题后显示完整命令并按窗口宽度折行，再次点击收起。双击复制仍使用完整指令，结果正文的展开操作保持独立。

```text
● #1 Read(README.md) · 0.5s
  ⎿  Read 2 lines

● #2 Bash(ls -la) · 0.2s
  ⎿  total 16
     drwxr-xr-x 2 dev dev 4096 Oct 21 17:24 .
     drwxr-xr-x 4 dev dev 4096 Oct 21 17:24 ..
     … +2 lines (Ctrl+O to expand)

● #3 Bash(cat missing.txt) · 0.0s
  ⎿  cat: missing.txt: No such file or directory
     Exit code 1
```

- 所有工具（包括 MCP 工具）用同一种圆点：运行中为灰色并闪烁，成功为绿色，失败为红色。失败时直接显示原因，比如错误输出和退出码。
- 结果最多显示 4 行，其余的用 `+N lines (click to expand)` 标明。**用鼠标点击**这个结果会在原位置展开全部内容，再点一次收起；一轮进行中和结束后回到输入框时都可以点。也可以按 `Ctrl+O` 查看整个会话的详细记录。
- `Read` 只显示读了多少行，不重复打印文件内容。
- 修改文件的工具（`Write`、`Edit`）显示一行带 `(click to expand)` 提示的摘要和 diff 预览，点击后展开完整的彩色 diff，底部的 `(click to collapse)` 表示再点一次可以收起：

  ```text
  ● Updated src/calc.py (+7 -0) (click to expand)
  ```

- 写入记忆文件时，标题改为 `Update Memory(文件名)`，下面是同样的 diff；删除时为 `Delete Memory(文件名)`。记忆文件不计入一轮结束后的 `Changed N files` 汇总。

  ```text
  ● Update Memory(api-local.md) (+2 -1) (click to expand)
  ```

- Bash 有描述时，标题显示为 `Bash(检查分支,git branch)`。没有描述时只显示命令。独立运行的命令保留 `detach` 标记，例如 `Bash(启动服务,detach,npm run dev)`。
- `Node` 在紧凑布局下显示为 `Node(描述 | console.log(...))`，没有描述时用源码首行，有 `save_name` 时用保存名代替源码预览。默认和紧凑布局都显示分离的 stdout/stderr、失败状态和后台任务句柄；点击标题展开完整多行代码，指定 `save_name` 时显示绝对目标路径。
- 批量调用的标题按输入顺序列出参数，例如 `Grep(pattern: TODO, path: src; FIXME)`、`Web Search("rust async", "tokio")` 和 `Fetch(https://a.example/, https://b.example/)`。超过三项时显示前两项和剩余数量，展开查看完整列表。
- Windows 盘符和网络共享路径使用普通写法，例如 `C:\work\src` 和 `\\server\share`。显示格式不改变文件操作的目标。
- 多个工具并行运行时，按开始顺序依次显示，各自在结束时原位换成结果，标题里带着参数，不会混淆。

MCP 调用只显示一个包含工具名和参数的标题，完成后在原位置补上结果，不附加 `Exploration: ...` 摘要。响应直接显示文本正文和嵌入资源的文本，去掉 `content`、`type`、`text` 等协议包装；图片、音频显示附件说明，资源链接保留名称和地址。展开结果、详细记录和恢复会话沿用同一正文展示方式。正文自身是 JSON 时保留原文。

同时返回正文与结构化数据时，终端优先展示正文；模型及 SDK 的结构化工具结果仍保留原始内容块和图片。输出替换钩子会同步更新两种表示。

### LSP 的位置和索引状态 {#lsp-results}

直接调用 [LSP](./lsp.md#operations) 时，标题显示操作和文件。定位类操作再显示行列，工作区搜索显示搜索词。例如：

```text
LSP(findReferences, src/main.rs:12:9)
  ⎿  3 references in 2 files · src/main.rs:2:4
LSP(workspaceSymbol, src/main.rs, query: Config)
```

第一行的 `12:9` 是查询位置，结果里的 `2:4` 是第一处匹配。窄屏优先保留文件名和位置。看到 `Indexing · results incomplete` 时，等索引完成再查。展开详情可核对 `filePath`、`query`、`pythonEnv`、`raw` 等实际传入的公开参数，不会显示服务端启动配置。即使请求了 `raw: true`，摘要的位置仍从 1 开始，原始协议结果则从 0 开始。

### ToolScript 的调用统计 {#script-results}

[ToolScript](./toolscript.md) 的标题显示用途和源码预览，展开可看脚本、非空 `args` 和后台标记。较长的 `args` 只展示前 2,000 个字符。结果按调用次数、日志、返回值（`Result`）和错误（`Error`）展示。后台运行时先显示 `Running in background` 和任务编号。

例如，`3 tool calls, 2 succeeded, 1 failed` 表示脚本内有一次工具调用失败。即使脚本捕获错误并返回了摘要，也要看这行统计。`cancelled` 表示取消，`abandoned` 表示脚本结束时调用尚未完成，`up to 2 at once` 表示最多有两次调用同时运行。需要回看时按 `Ctrl+O`。

## 紧凑工具记录

在会话中输入 `/config tool-display compact`，一般工具只显示一行编号标题。调用完成后，单击标题在原处展开结果，再点一次收起。窄窗口会用 `...` 缩短过长的路径或命令，保留最右侧的操作提示。

```text
● #50 Updated src/calc.py (+7 -0) (click to expand)
● #72 Python(检查版本 | import sys) (click to expand)
● #73 Node(检查版本 | console.log(...)) (click to expand)
● #102 Read(crates/core/src/services/memory_files.rs) (click to preview)
```

- 点击 `Updated` 查看完整的彩色 diff；点击已完成的 `Read` 预览本次读取的内容。读取等非命令类调用仍在运行时，点击标题可查看输入参数和运行状态。保持展开，结果到达后会在原处替换这些信息。按 `Ctrl+C` 中断时，如果工具还没有返回结果，该位置会提示执行结果未知；回到输入框后，按 `Ctrl+O` 也能看到同一条说明。
- 点击 Bash、Python、Node 或 PowerShell 标题，先看到完整的多行命令或脚本，再看到输出。命令仍在运行时，点击标题会打开可滚动的独立视图，按 `Esc` 返回。也可以按 `Ctrl+O` 查看此刻的完整命令和已输出的内容。两种视图都会过滤输出里的回车控制符，进度更新时仍能读到先前的文字。已转入后台的命令或 `Node` 任务还会显示任务状态和已捕获的输出。窄终端或恢复后的历史按调用编号展开到该次调用的完整源码和输出。
- 点击待办更新查看清单；调用被拒绝或失败时，展开显示原因。

收发消息时，标题下直接显示完整正文，包括空行和换行。发送记录保留发送时的收件人名称。对方改名后，恢复原会话或用 `--fork-session` 分叉仍能看到原名。例如，下面分别是发送方和接收方看到的记录：

```text
● #88 SendMessage(审查代理,queued)
  ⎿  请检查改动。
     把检查结果发给我。
```

```text
● Message from Agent (实现代理) · queued
  ⎿  请检查改动。
     把检查结果发给我。
```

`Ctrl+O` 可查看详细记录。`Alt+M` 单独控制连续工具调用的分组；工具显示和墨水屏配色可分别在[设置](./settings.md#终端配色与工具显示)中切换。

## Git 操作结果

Git 命令通过 `Bash` 执行，输出按普通命令结果展示，没有单独的 Git 工具或专门的暂存摘要。

## 任务名称

任务查询在等待开始时就显示宿主查到的任务名称，例如 `TaskGet(运行检查)`，CLI、桌面端和 Worker 重连保持一致。名称只来自当前会话拥有的任务，不写入模型调用参数。找不到任务或名称查询超时则保留工具名，正常执行后显示结果中的名称；查询名称本身不会创建任务数据或等待任务结束。

普通后台 Shell 完成后，展开任务可查看状态和输出；命令失败时可见非零退出码。程序化读取时，`TaskGet` 快照的 `status` 是任务状态，`output` 和 `result` 是结果正文。控制台任务的终态保留为 JSON。见[发给模型的工具结果](./context-and-cost.md#发给模型的工具结果)。

## 修改前必须先读取

以下操作必须先在当前会话读取文件，覆盖已有目标也一样：

- 用 `Write` 或 `ApplyPatch` 整体覆盖已有文件；
- 用 `ApplyPatch` 删除或移动文件；
- `Edit` 使用 `replace_all: true`；
- `ApplyPatch` 只加行，没有引用文件里的任何原文。

读取后若磁盘内容变更，即使是在两轮之间，这些操作也会报 `File has been modified since read`，需重新读取。

引用原文且唯一匹配的 `Edit`，以及每段都带上下文或删除行的 `ApplyPatch` 更新，不要求先读取：原文对不上就会失败，不会写入。文件没有读过，或读取后又变过时，结果会提醒模型；这样的修改不算读取，之后要整体覆盖仍须先读。权限规则不允许直接读取的文件，仍按上面的规则先读取。

新文件无需先读。普通权限模式下，补丁涉及敏感配置路径还需批准。

`Edit` 匹配时将 LF、CRLF 视为等价。替换内容沿用匹配位置的换行风格，未修改区域、已有 BOM、混合换行和文件末尾是否换行均保持原样。默认要求唯一匹配；需要替换全部匹配时，对应编辑项须设置 `replace_all: true`。

同一文件的多处替换可用 `edits` 数组（旧名 `MultiEdit` 仅保留为别名）。按顺序校验和应用，任一项未匹配或存在未授权的多处匹配时，整批不写入。审批预览与实际执行使用相同匹配规则。

CodeGraph 探索返回的带行号源码也可作为读取记录：系统会核对项目内的文件路径和展示的源码行，内容与磁盘一致后登记。只有调用关系或文件名、没有实际源码的结果不登记；登记后的外部修改仍要求重新读取。

## 模型向你提问

模型调用 `AskUserQuestion` 时，问题以菜单显示在输入框的位置：

```text
 [Indent] Tabs or spaces for the new files?
 ❯ 1. Tabs — match the existing Makefile
   2. Spaces — 4 spaces, like the Python code
   3. Type something else
```

- 单选题用 `↑` / `↓` 移动、`Enter` 确认，或直接按普通选项的编号。选项带预览时，问题上方会显示当前项的预览。
- 要自己回答，按 `Type something else` 的编号（上例按 `3`），或用方向键移到最后一项开始输入。按最后一项的编号只进入编辑，不会把编号当作答案提交。
- 可以粘贴多行文字。输入的数字和 `?` 都是正文，不会选择菜单项或打开快捷键。检查后按 `Enter` 提交；空白回答不会提交。编辑中按 `Esc` 或 `Tab` 放弃本次输入，回到选项列表。
- 多选题先用空格或数字键勾选普通选项，再按需进入最后一项补充文字。按 `Enter` 一并提交勾选项和补充内容。
- 一次调用最多 4 个问题，依次回答。在选项列表按 `Esc` 告诉模型你没有回答这个问题。
- 没有实时界面时（例如输入来自管道），以编号文本显示，多选题可以输入多个编号。

粘贴时优先用终端自己的粘贴命令。终端把按键交给 `dcl` 时，也可用 `Ctrl+V`、`Alt+V` 或 `Shift+Insert`，自定义回答只接收文字。tmux 中这些按键读取 tmux 缓冲区。通过 SSH 连接时，要粘贴手边电脑上的内容，请用本地终端的粘贴命令。

## 连续的只读调用合并为一行

在紧凑布局下开启分组后，连续的搜索、读文件、列目录和只读 shell 命令（例如 `ls`、`cat`、`grep`）合并成一行。默认布局仍逐条显示。运行期间显示正在做什么和最近一次调用：

```text
  Searching for 2 patterns, reading 1 file…
  ⎿  Read(src/calc.py)
```

模型开始回答或调用其他工具后，这一行定格为灰色的汇总；之前有思考过程时，前面加上思考时长：

```text
  Thought for 1s, searched for 3 patterns, read 3 files
● 项目里有 3 个 Python 文件……
```

模型思考时，工作区和 Claude Code 一样显示思考时长和最新的思考内容（合并成一段，只预览最后 2 行）。思考结束后这三行收成一行 `Thought for 4s`，接下来的调用或回答紧接在它下方出现，过渡平稳：

```text
● Thinking for 4s…
  ⎿  We need to find the integer solutions. x^2 ≡ 2 mod 7, so x ≡ 3 or 4 mod 7…
```

思考之后直接回答、没有合并的只读调用时，回答前单独一行灰色的思考时长：

```text
  Thought for 2s

● 391
```

- `Grep`、`Glob` 计为 pattern，`Read` 和 `cat`/`head`/`tail` 计为 file，`ListDir` 和 `ls`/`tree` 计为 directory，其他只读命令计为 shell command。
- 失败的调用不合并，照常单独打印错误原因。
- 每个调用的参数和完整输出仍可以用 `Ctrl+O` 查看。

## 展开全部详情：Ctrl+O

按 `Ctrl+O` 打开详细记录，和 Claude Code 一样占满整个终端，内容是整个会话：

- **每条提示词**：以 `❯` 开头；
- **每次回复**：上方右对齐显示时间和模型，例如 `05:17 PM deepseek-flash`；
- **思考过程**：以 `∴` 开头；
- **每个工具调用**：不合并，逐个显示完整的命令（或参数）和全部输出，改文件的工具显示完整 diff。单个结果超过 400 行时会截断，并提示用 `/history` 查看原始记录。

```text
❯ Read src/calc.py and README.md, then answer in two sentences what this project is.
                                                          05:17 PM deepseek-flash
● Read(src/calc.py)
  ⎿       1 def add(a, b):
...
───────────────────────────────────────────────────────────────────────────────
  Showing detailed transcript · ctrl+o to toggle · ↑↓ scroll · v to open in vi · ? for shortcuts
```

- `↑` `↓` / `j` `k`：滚动一行。
- `Ctrl+U` / `Ctrl+D`：半页。
- `PageDown` / `PageUp`：翻页；`空格` / `b`：向后 / 向前整页。
- `g` / `G` 或 `Home` / `End`：开头 / 结尾。
- `{` / `}`：上一条 / 下一条提示词。
- `/`：搜索，`Enter` 跳到匹配处；`n` / `N` 下一个 / 上一个。
- `[`：关闭并把整份记录打印到终端的滚动历史。
- `v`：用 `$VISUAL`、`$EDITOR` 或 `vi` 打开。
- `?`：显示或关闭按键说明。
- `q` / `Esc` / `Ctrl+O` / `Ctrl+C`：关闭。帮助打开时，`Esc` 先关闭帮助。

- 一轮结束后，如果用过工具，输入框下方的提示行末尾显示 `ctrl+o to expand tool calls`，看过一次之后这个提示消失。
- 模型工作时也可以按 `Ctrl+O`。已滚入终端历史、无法点击的紧凑记录或 MCP 调用也能在这里查看。打开时的思考、调用和输出是一份快照，本轮继续运行；要看新增内容，关闭后重新打开。

## 文件变更区

一轮里修改过文件时，结束前会列出改动的文件和增删行数：

```text
● Changed 2 files (+3 −1) · Click a file to review · Ctrl+O shows the diffs
    NOTES.md     +2
    src/main.rs  +1 −1

✻ Churned for 6s · done 6:17 PM
```

最后一行 `✻ …` 是本轮的结束状态。单击它即可选中并复制整行，例如失败时的 `Request failed. Details: /tasks show <ID>`，方便粘贴查询。

按 `Esc` 中断后显示的 `Interrupted · What should DeepSeek Code do instead?` 称为**回合中断提示区**，属于回合结束状态区。它独立于工具结果，前后各留一行空行，不使用工具结果的 `⎿` 前缀。

点击文件变更区的文件名即可打开改动详情：左侧列出本轮文件，右侧显示所选文件修改前后的差异，红色 `-` 表示删除，绿色 `+` 表示新增，并保留行号和上下文。

- 点击左侧文件名，或按 `↑` / `↓`、`Tab` / `Shift+Tab`、`←` / `→` 切换文件。
- 鼠标滚轮、`k` / `j` 滚动详情，`PageUp` / `PageDown` 翻页，空格向下翻页，`Home` / `End` 跳到开头或末尾。长行自动换行。
- 按住中间竖向分隔线拖动，可调整文件列表和差异区域的宽度。
- 按 `Esc` 或 `q` 返回对话，输入框里的草稿保留。普通视图、滚动历史和 `Alt+M` 紧凑模式中的文件名均可点击。
- 同一文件多次修改时，按执行顺序显示各次差异，以 `Next edit` 分隔。展示的是工具执行时记录的差异，文件后来被外部修改不会改变这些记录。

数据来自 `Write`、`Edit` 等工具成功执行后校验过的文件变更记录。单次差异超过 120 行或 32 KiB 时显示截断提示；二进制、超过 256 KiB 或 4,000 行、无法读取的内容显示说明。`Ctrl+O` 查看会话详细记录，`/diff` 查看整个工作区相对 Git 的差异。

## 撤销改动

用 [`/rewind`](./rewind.md) 查看检查点，恢复代码、对话或两者。检查点不覆盖任意 Shell 命令的改动。

## 编号与搜索路径

所有工具调用使用连续编号，详细记录和恢复会话保留调用顺序。Grep 对工作区内的文件输出相对路径，工作区外保留绝对路径。命令工具在环境中指定的工作目录运行，同一目录无需重复执行 `cd`。命令主进程退出后会回收其后代进程并读取剩余输出，避免继承的输出管道让完成状态一直等待到超时；需要持久服务时使用相应的后台管理方式。

## 目录列表与复制

`ListDir` 的结构化结果在终端显示为列表，目录名末尾带 `/`，空目录显示 `(Empty directory)`。完整结构化数据仍保存在工具记录中。双击指令标题复制完整指令，双击结果正文复制完整结果，保留换行和命令中的连续空格；单击仍用于展开和收起。

Windows 文件标签会隐藏扩展路径前缀，盘符路径与网络共享路径保持可读；读取、编辑和文件审阅仍使用原始路径。

`Skill` 标题包含技能名，结果展示说明正文。`ToolLoad` 在进度行和历史中按名称显示，例如 `ToolLoad(Read, Grep)`；窄终端或较长列表会缩略，完整名称仍保存在调用的 `names` 数组里。`SendMessage` 展示收件人、投递状态与正文，`ListAgents` 展示代理名称、类型和状态。
