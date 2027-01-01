# 交互界面与快捷键

在项目目录运行 `dcl`。在底部输入框提问，按 `Enter` 发送。主输入框为空时按 `?` 看快捷键，输入 `/` 查命令。在[模型提问菜单](./tool-calls.md#模型向你提问)的 `Type something else` 中，`?` 是普通文字。要查某个操作，可直接看[快捷键](#快捷键)或[斜杠命令索引](#常用斜杠命令)。

## 启动时的确认

首次在不受信任的目录交互启动时，看到 `Is this a project you created or one you trust?`，先检查项目的设置和 hooks。选 `Yes, I trust this folder` 信任该目录及子目录，选 `No, exit` 退出。以 `bypass` 启动不再单独问目录信任，接受警告也会信任目录。Full Access 有独立警告，接受后也记为接受 bypass。选择保存在[数据目录](./data-directory.md)的 `config/startup-prompts.json`。`-p`、管道和 SDK 不弹这个菜单。

欢迎区显示版本、当前模型和工作目录（家目录缩写为 `~`），会话 ID 见 `/status`。第一条提示词发出后，dcl 会额外发一次短模型请求，为终端窗口生成话题标题，替换 `✳ DeepSeek Code`。退出时清空标题。关闭终端会退出交互前端；想保留当前执行，请先用 `/background` 分离。

## 输入框

- 输入框固定在底部。下方显示[权限模式](./permissions.md)、模型、思考等级和工作目录；`ask` 空闲时显示 `? for shortcuts`，运行中显示 `esc to interrupt`。窗口变窄会缩短目录或省略部分字段。
- 上边框右侧的 `N% until auto-compact` 表示[离自动压缩还剩多少](./context-and-cost.md#接近上限的提示)。剩余 20% 以内才显示，超过 20% 就消失。左侧是浏览历史时的位置。宽度不够时先隐藏历史位置，再隐藏右侧提示。
- `/` 补全每屏 5 项。空查询按名称排列，输入后依次优先匹配名称开头（短名优先）、单词开头、子串、按顺序出现的字符、说明。`↑` / `↓` 选择，`PageUp` / `PageDown` 翻页，`Tab` 补全；没有结果显示 `No commands match`。
- `@` [引用文件](./file-mentions.md)，行首 `!` [直接执行命令](./shell-mode.md)，行首 `# ` [写项目说明](./memory-notes.md)。后两种不是给模型的普通问题。
- 长输入自动折行，续行缩进两格。长粘贴只折叠新粘贴的部分，移动光标可展开编辑；粘贴中的换行不提交，另按 `Enter` 才发送全文。图片见[发送图片](./images.md)。
- 提交后消息上下有分隔线，跟随终端配色和宽度重排。长问题先显示两行，点击展开或收起。欢迎区滚出后顶部固定最近的问题，也可点击看全文；浏览历史、Compact 和恢复会话时仍可查看。

## 快捷键

以下是对话输入框的默认键位。选择菜单、搜索、审批和选区会先处理自己的按键。

| 按键 | 作用 |
|---|---|
| `Enter` | 发送；运行中插话，回答菜单中确认 |
| `Ctrl+J`、`Alt+Enter`、`Shift+Enter`、行尾 `\` 再按 `Enter` | 换行，运行中也可用；部分终端无法区分 `Shift+Enter` |
| `←` / `→`、`Backspace` / `Delete` | 左右移动、删除光标前后字符 |
| `Home` / `End`、`Ctrl+A` / `Ctrl+E` | 移到输入开头 / 末尾 |
| `↑` / `↓` | 多行中上下移动；浏览提示词历史时上边框显示 `History 84/100` 一类的位置提示 |
| `Ctrl+R` | 打开[提示词搜索](#prompt-search)，空闲和运行中都可用 |
| `Tab` / `→` | 空输入框接受灰色[建议补全](./suggestions.md)；运行中有普通草稿时 `Tab` 排队 |
| `Ctrl+U` / `Ctrl+K`、`Ctrl+Y` | 删到输入开头 / 末尾；粘贴最近一次删掉的文字 |
| `Ctrl+_` | 撤销一次输入修改；也识别 `Ctrl+7`、`Ctrl+/`、`Ctrl+-`，取决于终端编码 |
| `Ctrl+G` | 用 `$VISUAL`、`$EDITOR` 或 `vi` 编辑输入 |
| `Ctrl+S` | 暂存草稿（`stashed`）；下一条发出后自动恢复（`Draft restored`），也可在空输入框再按一次取回 |
| `Ctrl+V` / `Alt+V` | 粘贴图片，无图片时粘贴文字 |
| `Esc` `Esc` | 空闲时清空草稿（先提示 `Esc again to clear`）；空输入框[回退](./rewind.md)。[vim 模式](./vim-mode.md)有自己的 `Esc` 行为 |
| `Esc` / `Ctrl+C` | 中断当前回合，保留已有对话 |
| `Ctrl+D` | 空输入框退出；运行中还会请求中断。退出提示给出 `dcl --resume 会话ID` |
| `Ctrl+Z`、`Ctrl+L` | Unix 挂起，回到 Shell 用 `fg` 恢复；`Ctrl+L` 清屏重绘 |
| `Shift+Tab` | [轮换权限模式](./permissions.md#权限模式)，不必清空草稿 |
| `Alt+P` | 空闲时打开 `/model`，`←` / `→` 调整思考等级 |
| `Alt+>` / `Alt+<`（或 `Alt+.` / `Alt+,`） | 提高 / 降低思考等级，空闲和运行中均可用，不改草稿 |
| `Ctrl+O`、`Alt+M` | 查看[详细记录及其按键](./tool-calls.md#展开全部详情-ctrl-o)；切换连续工具调用的分组，不改变单个工具的显示设置 |
| `Ctrl+T` | 显示或隐藏待办（☒ 已完成，☐ 未完成，进行中加粗） |
| `Ctrl+B`、`Ctrl+X` 后 `Ctrl+S` | 运行中将命令或会话转入后台；后一个组合立即送达插话，见下文 |
| `Ctrl+Y` / `Ctrl+N` | 有目标建议待确认时，接受 / 拒绝建议，而不是粘贴 |
| `Alt+←` / `Alt+→` | 切换上一个 / 下一个[子代理消息视图](#切换子代理消息视图)，保留草稿 |

思考等级依次为 `default`、`off`、`low`、`medium`、`high`、`xhigh`、`max`，到边界不再变化。可用等级取决于模型。快捷键就地更新状态栏，与在 `/model` 中确认一样，下一轮和新会话沿用选择。`/effort` 查看，`/effort default` 恢复模型默认值。

### 自定义按键

运行 `/keybindings` 创建或编辑数据目录的 `config/keybindings.json`，保存退出后校验，下次出现输入框时生效。例如用 `F2` 换行、连续按两键移到末尾：

```json
{
  "bindings": [
    { "context": "Chat", "bindings": { "f2": "chat:newline", "ctrl+x k": "input:lineEnd" } }
  ]
}
```

`Chat` 优先于 `Global`，同一范围后写覆盖先写，值为 `null` 时吞掉按键。文件最多 256 KiB，最多 32 组、256 个绑定。每项一个按键或用空格分开的两个按键，第二键须在 1 秒内按下。`Ctrl+C` 和 `Ctrl+D` 保留，不能改绑。

修饰键用 `+` 连接：`ctrl`（`control`）、`alt`（`meta`、`option`）、`shift`、`cmd`（`super`、`win`）。主键可用单字符、`f1`–`f24`、`enter`（`return`）、`esc`（`escape`）、`tab`、`space`、`backspace`、`delete`（`del`）、`up`、`down`、`left`、`right`、`home`、`end`、`pageup`、`pagedown`。

可绑定的动作只有以下这些，不是所有内置快捷键都能当作动作名：

- 对话：`chat:cycleMode`、`chat:submit`、`chat:newline`、`chat:cancel`。
- 应用：`app:interrupt`、`app:exit`、`app:toggleTranscript`、`app:redraw`。
- 历史：`history:previous`、`history:next`、`history:search`。
- 编辑：`input:lineStart`、`input:lineEnd`、`input:backwardChar`、`input:forwardChar`、`input:deleteBackward`、`input:deleteForward`、`input:killToStart`、`input:killToEnd`。

### 搜索以前的提示词 {#prompt-search}

按 `Ctrl+R` 在屏幕底部打开面板，最新的提示词在最下面，左侧是发送时间，右侧显示选中项的全文（终端不足 100 列时不显示）。

| 按键 | 作用 |
|---|---|
| 直接输入 | 筛选；多个词用空格分开，须全部包含，不区分大小写 |
| `↑` / `↓`、`PageUp` / `PageDown`、滚轮 | 选择更早或更新的提示词；再按 `Ctrl+R` 也会选择更早的一条 |
| `Ctrl+S` | 切换范围：全部会话（默认）、当前会话、当前项目 |
| `Enter`、`Tab` | 把选中的提示词放进输入框，不会直接发送 |
| `Esc`、`Ctrl+C` | 关闭，输入框里的草稿不变 |

会话很多时面板会先显示最近的会话，标题在读完前显示 `loading…`。`/help` 这类斜杠命令不写入会话，只能搜到本次启动后输入的。

## 浏览记录

用滚轮或 `PageUp` / `PageDown` 浏览。每页移动可视高度的 4/5（至少一行），调整窗口后重新计算。`Ctrl+Home` 到最早消息，`Ctrl+End` 或 `Esc` 回到底部输入。回合结束不会强制跳走。

离开底部后显示 `Jump to bottom (Ctrl+End) ↓`。有新消息时改为 `N new messages (Ctrl+End) ↓`。提示词、工具调用和两者之间的回答各算一条，同一回答继续输出不重复计数，回到底部清零。

回答按 Markdown 块显示，支持跨行强调、不同长度的反引号、Setext 标题和代码围栏。未完成的块随输出更新，原文保存在会话中。`/tools`、`/lsp`、设置等本地命令输出留在当前进程的屏幕历史，可滚动、复制，不会因此发给模型。工具标题、结果和改动预览的展开、复制、编号、紧凑布局和墨水屏设置见[工具调用](./tool-calls.md)。

空闲时打开 `/tasks`、`/model` 或 `/mcp` 等面板，按 `Esc` 退出后会恢复原来的对话和输入框。调整过窗口大小时，内容按新宽度重排。单纯打开再关闭面板不会在记录里留下一行命令；`/tasks list` 这类有实际输出的命令仍显示一次。退出面板不会撤销已经确认的切换或修改。运行中打开的任务面板则嵌在当前视图中。

## 复制与 tmux/SSH

双击用户消息复制正文。拖选文字，松开即复制并保留高亮。拖到内容区上下边缘会自动滚屏，按住鼠标滚动也能延伸选区；输入框和状态栏不触发边缘滚屏。保留选区时画面暂停更新，后台请求继续；点击、输入或滚动恢复。

右下角显示 `按 c 复制` / `Press c to copy` 时，右击或按 `c` 再复制并取消选中。`已复制 N 个字符` 或 `复制失败` 等提示跟随应用语言，约 2 秒或按键后消失。没有选区时右击不复制，`c` 正常输入。全页记录和差异页使用各自的页脚。需要终端自己的选择功能时按住 `Shift` 拖动。

鼠标复制和 `/copy` 使用同一路径：

- 本地先写系统剪贴板，无法使用时回退到终端的 OSC 52；SSH 下没有 tmux 则优先用 OSC 52。
- tmux 中先写 tmux buffer，再用 `tmux load-buffer -w` 尝试转发。要把鼠标事件交给 dcl，运行 `tmux set -g mouse on`；长期启用可将 `set -g mouse on` 写入 `~/.tmux.conf`。外层终端不支持 OSC 52 时，可用 tmux 默认的 `Ctrl+B` 再按 `]` 粘贴。

## 运行中

活动行显示动画、本轮动词、已用时间和输出 token 数（`↓`）。运行工具时可看到 `Working…`。括号末尾显示当前阶段，不另占一行：

- `sending`：等待模型响应，包括重试时。
- `thinking`：模型正在推理。
- `executing`：正在运行前台工具，直到最后一个前台工具结束。

输出回答正文或等待你在对话框中选择时不显示阶段。接回任务或只读观察时也能看到活动状态；窄窗口可能截掉末尾的文字。

按 `Ctrl+T` 展开固定待办列表。列表有内容且高度够用时，列表与活动行之间留一行空白；收起列表、空闲或空间不足时不留这一行。空行不写入会话记录。

下方会轮换[运行提示](./tips.md)。活动回合中 CPU、内存或工作区磁盘持续超限会出现 `System resource warning`，下个工具边界通知模型，不唤醒空闲会话。见[系统资源监控](./settings.md#系统资源监控)。

### 插话、排队和中断

- `Enter` 发送补充要求。模型在下次收到工具结果时读到它，消息在送达位置进入记录。若本轮直接结束，则作为下一条提示词执行。粘贴的多行内容同样处理，即使首行是 `# ` 开头的标题；`!` 命令和单行 `# ` 笔记则等回合结束后执行。`Tab` 可把普通输入排到后面。消息送达前显示 `Queued`；空输入框按 `↑` 可一次取回尚未送达的消息，修改重发或清空撤回。没有排队消息时，`↑` 取回已发送的提示词和命令。
- 运行中 `/` 菜单有 9 项：`/agents`、`/background`、`/btw`、`/copy-session-id`、`/goal`、`/mcp`、`/status`、`/subagents`、`/tasks`。可立即查看或清除目标，不能直接换成新目标。支持 `/status --check`、`/subagents list`、`/subagents inbox`、`/subagents sent`、`/tasks list`、`/tasks show ID`、`/tasks logs ID` 和 `/effort +`、`/effort -`。MCP 限菜单及 `list`、`state`、`enable`、`disable`、`reconnect`。其他斜杠命令若提示稍后使用，等本轮结束再输入，不要假定已排队。`!`、`# ` 不作为本轮插话。
- 需要回答时看输入区的[审批菜单](./permissions.md#审批提示)或[问题选项](./tool-calls.md#模型向你提问)。需要文字时提示 `↑ Answer the question above`，输入前缀为 `Answer ›`。
- Bash 超过 3 秒会提示 `Ctrl+B to run in background · click to show output`，单击命令展开或收起最新输出。按 `Ctrl+B` 让命令继续在后台跑，模型可先做别的事；没有前台命令时分离整个会话。看到 `ctrl+x ctrl+s to send now` 时，2 秒内依次按两键可把命令转入后台并立即送达消息。
- 中断按一次 `Ctrl+C` 即可，等待收尾。Unix 收到 `SIGTERM` 或 `SIGHUP` 时，前端从首次中断或终止请求起最多等约 5 秒。取消遇数据库锁时，已知锁错误和中断原因会写入任务的 `stderr.log`。Worker 要等前端接入并确认才启动请求；确认前超时或断开不会在稍后自动执行，可用 `dcl --resume 会话ID` 恢复再提交。

### 复制会话或转到后台 {#fork-background}

空闲时输入以下命令，提示里会给出可复制的命令：

- `/fork`：复制会话，当前终端仍在原会话。用 `Open the copy:` 后的 `dcl --resume` 命令打开副本。
- `/background`：保存当前会话并退出，稍后用 `Reopen:` 后的命令恢复。
- `/fork 提示词` 或 `/background 提示词`：在副本里启动后台任务。用 `Follow it:` 后的 `/tasks show 任务ID` 看进度。有待答问题时才会再提示 `/tasks pending 任务ID`。

窄窗口里，`Open the copy:` 和 `Follow it:` 可能缩写为 `Copy:` 和 `See:`。使用自定义数据目录时，恢复命令会带上 `--data-dir`。

**运行中**单独输入 `/background` 只分离当前终端，原任务继续执行。用 `/tasks attach 任务ID` 或在原会话里用 `/continue` 接回，不会重跑。

### 后台任务面板 {#background-tasks}

输入 `/tasks`。状态栏出现 `4 shells, 2 monitors · ↓ to manage` 等提示时，空输入框已到最新历史也可按 `↓` 打开。零项省略，窄窗口会换行或裁切。结束行的 `1 shell still running` 表示本轮结束后命令仍在运行。

- **选任务**：默认选中第一个活动任务。`↑` / `↓` 选择，`Enter` 看详情，选中 `Earlier in this session (N)` 可展开或收起历史任务。`Esc` 关闭列表。
- **读输出**：Shell 和 Monitor 详情有 `Status`、`Runtime`、`Script` 和 `Output`。列表标题最多 50 列，详情显示完整脚本。方向键滚动，翻页键翻页。也可点击记录中的 `Running in background` 展开状态、标准输出和错误输出，再次展开刷新，完成后仍可查看最终结果。
- **返回或停止**：详情按 `←` 回列表保留选择；`Esc`、`Enter` 或空格关闭面板。列表和详情中 `x` 停止所选运行任务，结束后不再显示 `x to stop`。
- **接回**：用 `/tasks attach 任务ID` 接回[已分离的任务](#fork-background)。要独立对话用 `/clear`。

后台命令结束会显示完成、退出码或 `was stopped`。Monitor 输出显示 `Monitor event`，合并、续期和限流见[内置工具](./tools.md)。后台代理结束会写入报告。通知在下一个工具结果之后交给模型，空闲时自动开启下一轮，有草稿则等发送或清空。通知不进 `↑` 历史。刚恢复会话时例外，见[恢复与只读状态](#恢复与只读状态)。

### 切换子代理消息视图

`/agents` 或终端的 `dcl agents` 打开任务中心，列出当前数据目录中各项目的会话，包括历史会话。`/subagents` 只列当前会话直接启动的子代理，包括已完成的，不含孙级、同级或其他会话。无交互终端时输出文本列表。查看可委派的**类型**用 `/agents definitions` 或 `dcl agents list`；类型默认模型见[内置工具](./tools.md)。

- `Tasks` 为任务名，`Type` 的 `main` / `sub` 表示主会话 / 子代理，`Updated` 为距上次更新的时间。`↑` / `↓` 选择，右侧 `Task details` 显示模型、思考等级、项目和提示词。
- `Tab` / `Shift+Tab` 在 `All`、`Needs you`、`Working`、`Ready`、`Inactive` 间切换。`g` 切换项目分组和平铺。项目默认展开，点击项目名或按 `Enter` 折叠或展开；任务行按 `←` 收起所属项目，项目名按 `→` 展开。同一次打开时保留折叠状态，不影响计数。
- 任务行按 `Enter` 相当于 `/resume 会话ID`，下一条消息发给所选会话。空格只预览，不重跑、不接管。方向键、翻页键或滚轮浏览，点击工具结果展开，`Alt+M` 切换摘要，`Esc` 返回。列表、详情和预览均支持拖选复制。
- 主对话中双击代理行打开右侧记录，方向键滚动，`Esc` 关闭。出现 `← for agents` 时，在空输入框连按两次 `←` 打开任务视图，`x` 可停止。预览期间主任务继续，定期刷新最近 20 条消息，每条最多取最近 30 次调用，长正文取末尾；独立 Worker 还读取最近 256 KiB 输出中最多 120 条完整事件。

前台代理执行时显示 `Waiting for foreground agent`；后台代理允许主任务继续，主回合结束后可立即输入。页脚只列活跃代理，窗口标题的后台标记只计后台任务。失联任务在 `/tasks` 中保留，时长停在最后心跳并标注结果未知，心跳恢复后重新显示。时长按秒、分秒或时分秒显示。代理输出 token 按请求 ID 去重，与主会话分开；`~` 表示估算，`pending` 表示还没有输出或统计。

收到代理消息时，记录显示发送者、消息 ID、投递状态和正文。`queued` 只是已排队，不代表模型已处理。可用 `/subagents inbox`、`/subagents sent` 回查。

## 恢复与只读状态

`/resume [ID]` 恢复后等待输入。等待期间保留后台通知，不自动唤醒模型，暂停定时任务、异步 Hook 的自动唤醒和提示词建议。发 `/continue` 或新任务后恢复。`/resume`、`/branch`、`/clear` 切换会话时断开 Remote Control，丢弃旧会话的循环、草稿和排队提示。

- **其他 Worker 占用**：正常提示符上方显示 `Read-only · occupied by another worker` 和任务活动。记录继续刷新，不关闭补全或历史视图。普通消息保留草稿但不提交；计划、目标、循环、旁支问题、压缩、MCP 提示和技能均不发请求。可用 `/status`、`/tasks`、`/resume`、`/clear`、`Ctrl+O`，或接回当前后台任务。`/exit`、`Ctrl+C` 只离开观察，不打断对端和异步 Hook。占用结束不会自动提交草稿。
- **工作目录已删除**：提示符变为 `…`，页脚为 `■ read-only · directory missing`，不运行外部状态行脚本或刷新工作区差异。普通输入、多行、`!`、笔记和修改命令直接拒绝，不保留被拒文本。可用 `Ctrl+O`、`/history`、`/export`、`/copy`、`/status`、`/resume`。恢复列表默认 `[all]`，缺目录条目标 `[missing]`；`Tab` 或 `Ctrl+A` 切换当前目录与全部。

## 斜杠命令索引 {#常用斜杠命令}

以下按用途列出内置命令及别名。技能、项目别名和 MCP 提示取决于当前项目与模式。旧版的 `/radio`、`/stickers`、`/mobile`、`/release-notes` 已移除。

### 会话与记录

- `/help` 命令帮助；`/terminal-setup` 查看终端能力与换行方式；`/keybindings` [改键](#自定义按键)；`/vim` 切换 vim 编辑；`/multiline` 开始多行输入，单独一行 `/end` 提交，`/cancel` 放弃未完成的输入。
- `/status` [查看状态](./status.md)，`/doctor` [诊断](./doctor.md)，`/debug on|off|status` 管理调试日志；`/feedback 描述`（`/bug`）准备反馈，`/feedback show ID` 复核，`/feedback send ID` 才发送。
- `/sessions` 列会话，`/resume` 恢复，`/continue` 继续；`/history` 看已存消息，`/recap` 生成一句话摘要，`/rename 名称` 改名，`/branch [标题]` 分支并切换，`/rewind`（`/checkpoint`）[回退](./rewind.md)。
- `/copy [N]` 复制倒数第 N 条助手回答（默认最近一条），同时写入系统临时目录的 `deepseek-code/response.md`；`/copy-session-id` 复制完整会话 ID；`/export` 选剪贴板或文件，`/export 文件名` 直接保存。
- `/favorite` 用模型为最近一条助手回答起标题，将 Markdown 存入 `<data-dir>/knowledge/favorites/`，同名不覆盖，成功显示 `saved to` 和路径。
- `/clear`（`/new`、`/reset`）开新会话，保留旧记录；`/restart` 重新加载程序和配置，恢复后等待输入，带 `--continue` 则自动继续一次；`/exit`（`/quit`）退出。

### 模型、显示与账户

- `/vault` 打开[凭据面板](./vault.md)，管理自定义字段、启用状态和到期时间。只输入命令本身，机密在面板中填写。
- `/provider` 管理供应商，`/model` 选模型，`/test` 独立测试请求，`/effort` 调整思考等级。见[模型与提供商](./providers.md)。`/login [status]`、`/logout` 管理本应用的 Anthropic 登录；`/fast [on|off]` 检查或切换官方 Opus 快速模式。
- `/config`（`/settings`）打开[设置](./settings.md)；`/mode` 选择[工作模式](./modes.md)，不同于 `/permissions` 权限模式。`/search-config` 配置[联网搜索](./web-search.md)。
- `/context` 看窗口占用，`/usage`（`/cost`）看用量及估算费用，`/compact [说明]` 压缩上下文，保留存档。`/autocompact`、`/compact-reminder`、`/compact-min` 是设置分派用的保留名称，不是 `/` 菜单项。见[上下文用量与费用](./context-and-cost.md)。
- `/theme` 主题，`/color` 当前会话边框色，`/tui default|fullscreen` 屏幕模式，`/focus [on|off]` 进度与详情，`/output-style` 输出风格，`/statusline` 状态栏，`/scroll-speed 1–10` 详细记录的滚轮速度。

### 项目与扩展

- `/projects` 列出最近使用的工程，选中后在该工程新建会话，也可直接写 `/projects 名称` 或绝对路径；`/project` 管理当前工程的目录。
- `/cd 路径` 切换会话工作目录，会话不变；`/add-dir 路径` 添加目录，`/list-dir` 列出目录；`/worktree status|detach|remove` 查看、解绑保留或明确清理托管工作树。`/diff [on|off|staged]` 查看 Git 差异。
- `/init [说明]` 让模型扫描项目生成 `AGENTS.md`，已有文件且没附说明时跳过；`/memory` [查看或编辑项目说明和记忆](./memory.md)。`/ide` 选编辑器，`None` 断开，`/ide status` 查状态；`/lsp` [管理语言服务器](./lsp.md)。
- `/tools` [工具面板](./tools.md)，`/skills`、`/reload-skills` 管理和重载[技能](./skills.md)，`/plugins` 插件面板，`/plugin` 安装和管理插件，`/reload-plugins` 重载已启用配置。`/skill-doctor`（`/doctor skill`）和 `/experience-doctor`（`/doctor experience`）查看技能与项目经验开销。
- `/mcp` [管理服务](./mcp.md)，`/mcp__…` 调用服务提供的提示；`/hooks` 按事件查看匹配条件、动作与超时，`/hooks list` 输出 JSON；`/alias` 管理[项目别名](./alias.md)，`/db-config` 和 `/ssh-config` 管理保存的[数据库](./database-tools.md#连接面板)与 [SSH](./ssh.md#连接面板) 连接。`/powerup [主题]` 浏览教程，`/powerup done 主题` 标记完成。
- `/design` 管理 Design 同意与项目授权，`/design-login` 单独授权读写，`/design-sync plan|show|upload` 预览、查看或上传预构建包。

### 任务与协作

- `/plan [任务]` [进入计划模式](./plan-mode.md)，`/persistent [on|off]` 切换[持久模式](./persistent-mode.md)，`/model-tips` 管理[模型提示](./model-tips.md)的名单，`/goal` 设定、查看或清除目标，`/btw 问题` 问不写入主对话的旁支问题，`/loop` [循环执行](./scheduling.md)，`/workflows` [查看、执行或停止工作流](./workflows.md)。
- `/tasks` 后台任务，`/background [提示]`、`/fork [提示]` [复制会话或转到后台](#fork-background)，`/subtask 提示` 带上下文启动后台子任务，`/batch 指令` 规划隔离工作树任务，`status ID`、`run ID`、`cancel ID` 分别查看、运行、取消。
- `/agents` 全部会话，`/subagents` 当前会话的直接子代理，`/orchestration` 选择[协作方式](./orchestration.md)（Super Agent 或 Checkpoint）；`/remote-control`（`/rc`）[远程控制](./remote-control.md)，`/im` [消息渠道](./im.md)。

技能和项目别名按当前环境补充命令，不属于固定目录。例如先启用相应技能再用 `/code-review`、`/security-review` [审查代码](./code-review.md)或 `/deep-research` [联网研究](./web-search.md#deep-research)。
