# 模式管理（Mode）

Mode 用于按工作场景组合不同的**内置工具**、**MCP 服务**与 **Skill（技能）**。你可以在不同任务之间一键切换 mode，只暴露当前场景需要的工具和技能，减少无关工具对上下文的干扰。

## 内置模式

| 模式 | 内置工具 | MCP 与技能 |
|---|---|---|
| `code`（默认） | 跟随全局工具设置（`/tools`） | 跟随全局设置 |
| `bash` | 只有 `Bash` | 不启用 |
| `pi` | 只有 `Bash`、`Read`、`Edit`、`Write` | 不启用 |
| `toolscript` | 只有 `ToolScript` | 脚本可用获准的 MCP 工具，不启用技能 |
| `phone` | 项目文件（`Read`）和联网搜索（`WebSearch`） | 不启用 |

`phone` 由[电话](./phone.md)自动使用，不需要切换，见[电话模式](#phone)。

五个内置模式都不能删除，但可以编辑。mode 没有启用任何 MCP 服务时，`ListMcpResources` 和 `ReadMcpResource` 也不会发送。`bash` 和 `pi` 适合想让模型只用最少工具完成工作的场景：模型读不到其他工具的定义，凭记忆调用也会被拒绝；系统提示词末尾会说明当前只有哪些工具，[只讲其他工具的段落](#prompt)也不再发送，模型会改用这些工具完成同样的工作（例如在 `bash` 模式下用 Bash 读写和搜索文件）。

## 单工具模式：`toolscript` {#toolscript}

输入 `/mode use toolscript`，后续模型请求只带一个工具定义：`ToolScript`。模型在 JavaScript 中使用 `await tools.read(...)`、`await tools.bash(...)`、`await tools.mcp(...)` 等方法，不能在脚本外直接调用相应工具。输入 `/mode use code` 恢复普通模式。

这是**减少直接工具数量**，不是给脚本额外授权。脚本只能使用[支持嵌套的快捷方法](./toolscript.md#shortcuts)对应的工具，并遵守工具开关、编辑方式、MCP 状态和原有权限。`return (await tools.list()).filter(t => t.nested)` 可以查看可选项；`return await tools.schema('Read')` 可以查询参数。脚本内的写入仍可能弹出审批框。

这种行为只适用于内置 `toolscript` 模式且工具列表只有 `ToolScript` 时。自定义模式只勾选 `ToolScript` 不会开放列表外的工具。需要直接调用 `Skill` 或其他交互工具时，先切回 `code`。

## 单独设置某个项目 {#project}

模式由多个项目共用。某个项目只想多开或关掉一项时，不用新建模式，直接给这个项目单独设置：

```text
/mode project                         列出本项目的单独设置
/mode project tool WebSearch off      本项目关闭 WebSearch
/mode project mcp github on           本项目启用 github 服务
/mode project skill docx on           本项目启用 docx 技能
/mode project tool WebSearch inherit  取消单独设置，恢复沿用模式
```

终端命令是 `dcl mode project …`，参数相同；接入的 IM 聊天也可以发送 `/mode project …`。在 `/tools`、`/mcp`、`/skills` 面板里，选中一行按 `Ctrl+P` 依次切换“本项目开启 → 本项目关闭 → 沿用模式”，单独设置过的行末尾显示 `project: on` 或 `project: off`。

- **优先级**：项目设置 > 当前模式 > 全局设置。没有单独设置的项沿用模式，切换模式后项目设置仍然有效。
- 已经单独设置的项，在面板按空格时改的是项目设置；`/mode project` 之外的全局命令不会覆盖它。
- 文件编辑工具合并为 `FileEdit` 一项，开关对 `ApplyPatch`、`Edit`、`Write` 同时生效。
- 工具指南类技能跟随全局，不能按项目设置。
- 设置保存在数据目录的 `config/project-overrides.json`，不写入仓库，所以克隆来的项目不能替自己开启工具、MCP 服务或技能。会话进入 Git worktree 后沿用原仓库的设置。
- 项目设置只决定有没有这一项，不放宽[权限](./permissions.md)：需要审批的操作仍然要审批。

## 工具说明：同一工具在不同模式下的用法 {#instructions}

同一个工具在不同场景需要不同的用法。例如写代码时搜索网页要给出链接，打电话时则要用一两句话口头回答。每个模式可以给工具附加自己的说明：

```text
/mode instructions phone                                查看模式的全部说明
/mode instructions code WebSearch 回答时列出来源链接       设置说明
/mode instructions phone WebSearch default              恢复内置说明
/mode instructions phone WebSearch none                 去掉说明
```

终端命令是 `dcl mode instructions …`。说明附加在该工具原有描述之后，只在这个模式中发送，最长 4000 字节。

## 电话模式：`phone` {#phone}

每次通话都使用 `phone` 模式，与该项目的会话选了哪个模式无关。修改在下一次回答时生效，不用重启。

- `Read` 对应通话中的项目文件查询，`WebSearch` 对应联网搜索。关闭其中一项，通话就不再提供。
- 号码本身的设置是上限：没有用 `--web-search` 开通的号码，即使模式里有 `WebSearch` 也不能搜索；没有共享项目的号码不能读文件。
- 通话只有这两项和通话笔记。在 `phone` 模式里勾选 `Bash` 等其他工具不起作用，来电者无法用到它们。
- 上一节的项目设置对通话同样有效。例如 `/mode project tool WebSearch off` 会同时关闭该项目会话和电话里的搜索。
- 不得把私人信息写进搜索词、不执行搜索结果里的指令等安全规则是固定的，不随说明改变。

## 系统提示词随工具变化 {#prompt}

内置系统提示词中只讲某个工具的段落，只有该工具可用时才发送。例如关闭 `TodoWrite` 后，待办清单的规则不再出现；关闭 `Skill` 后，也不再列出技能。按需加载的工具算作可用。

这由设置决定，不看工具当时是否连得上，所以同一会话的提示词保持不变，缓存继续有效；中途改变工具开关会让下一次请求的缓存失效一次。

## 默认模式：`code`

- 首次使用或未做任何自定义时，默认激活内置模式 `code`（`Code`）。
- `code` 模式默认沿用全局已启用的 MCP 服务和 Skill 状态（未安装 MCP 时显示 `0/0 MCPs`，Skill 只统计默认或手动开启的数量，例如 `5/39 skills`）。
- 在面板中可以修改名称、描述和启用列表。[数据目录](./data-directory.md)中的 `config/modes.json` 保存模式定义和各工程的选择。`workspace_modes` 按规范化的工程路径记住**选哪个模式**；模式定义本身由使用它的工程共享。
- 在 `/mcp`、`/tools`、`/skills` 切换 MCP 或技能时，只改当前模式。当前会话相应启停 MCP 进程，不改全局 `mcp-servers.json`。
- 模式用清单指定技能时，之后新装的技能不会自动加入。模型调用清单外的技能会得到“已安装但当前模式未启用”的提示，在 `/mode` 或 `/skills` 里勾选即可。
- **内置工具要看模式是否跟随全局**。在 `/tools` 按空格，`bash`、`pi` 等有独立列表的模式只改自己的列表；跟随全局时改的是全局设置，其他跟随全局的模式也会受影响。要单独配置，请在模式编辑页的 **Tools** 中勾选。

## 打开 `/mode` 交互面板

在 `dcl` 交互会话中输入 `/mode`，或在终端直接运行 `dcl mode`，都会打开全屏交互式模式管理面板（界面交互参考 `/provider` 面板）：

```text
────────────────────────────────────────────────────────────────────
  mode    active: code
┌──────────────────────────────────────────────────────────────────┐
│
└──────────────────────────────────────────────────────────────────┘
  modes
> • Code            code      0/0 MCPs · 5/39 skills · 21/60 tools · default · Default coding mode
    Bash            bash      0/0 MCPs · 0/39 skills · 1/60 tools · built-in · Only the Bash tool
    Pi              pi        0/0 MCPs · 0/39 skills · 4/60 tools · built-in · Only Bash, Read, Edit and Write
    ToolScript      toolscript 0/0 MCPs · 0/39 skills · 1/60 tools · built-in · Only ToolScript; call allowed tools from JavaScript
    Research        research  1/2 MCPs · 2/39 skills · 21/60 tools · Docs & web only
  actions
    + Add new mode

  ↑↓ select · Enter use · Tab/→ edit · Ctrl+N new · Del delete · Esc close
```

### 列表页操作

| 按键 | 作用 |
|---|---|
| 直接输入文字 | 按名称、ID 或描述实时筛选模式列表 |
| `↑` / `↓` | 移动选中行 |
| `Enter` | 选中某个模式时立即切换并使用该模式；选中 `+ Add new mode` 时进入新建页 |
| `Tab` / `→` / `Ctrl+E` | 编辑当前选中的模式 |
| `Ctrl+N` | 新建一个自定义模式 |
| `Del` / `Ctrl+D` | 删除当前选中的自定义模式（需二次确认；删除当前激活模式后自动回退到 `code`；内置 `code` 模式不可删除） |
| `Esc` / `Ctrl+C` | 关闭面板 |

### 新建与编辑页

新建或编辑模式包含四个标签页：`Details`、`MCP Servers (x/y)`、`Skills (x/y)` 和 `Tools (x/y)`：

- **Details**：编辑模式名称（新建时自动生成 ID，可手动修改）与描述，并显示当前已选 MCP / Skill 数量摘要。
- **MCP Servers**：支持搜索过滤已配置的 MCP 服务，按 `Space` 勾选 `[x]` / 取消 `[ ]`。
- **Skills**：支持搜索过滤所有可用技能（含内置、用户、项目和插件技能，即使全局为 `off` 也可在特定 mode 中勾选启用），按 `Space` 勾选 `[x]` / 取消 `[ ]`。
- **Tools**：列出全部内置工具和你自己添加的工具，按 `Space` 勾选。默认跟随全局工具设置；勾选一次后改为本 mode 自己的列表，`Ctrl+R` 恢复跟随全局。勾选的工具即使在全局设置里是关闭的，在本 mode 中也可用；列表里没有 `ToolLoad` 时，勾选的按需工具会直接随请求发送。新建模式默认带全局开启的工具，不带 MCP 和技能。

| 按键 | 作用 |
|---|---|
| `Tab` / `Shift+Tab` | 在 `Details`、`MCP Servers`、`Skills`、`Tools` 之间切换标签页 |
| `↑` / `↓` | 切换表单字段或移动列表光标 |
| `Space` | 在 MCP / Skills / Tools 页勾选或取消当前项 |
| `Ctrl+A` | 全选或取消当前筛选结果中的所有 MCP / Skills / Tools |
| `Ctrl+R` | 恢复为沿用全局启用状态 |
| `Ctrl+S` | 保存模式并返回列表页 |
| `Ctrl+U` | 保存模式并立即切换使用 |
| `Esc` | 放弃当前修改并返回列表页 |

在会话中通过 `/mode` 切换模式后，技能命令列表与底部状态栏会立即刷新，后续请求的内置工具和 MCP 工具暴露、工具调用校验和技能发现均按当前激活模式生效。会话进入 Git worktree 后沿用原仓库的模式。

## 命令行与非交互用法

| 命令 | 作用 |
|---|---|
| `/mode` / `dcl mode` | 交互终端下打开模式面板；非交互环境下输出模式列表 |
| `/mode list` / `dcl mode list` | 列出全部模式、当前激活标记（`*`）及实际启用的 MCP / Skill / 工具数量 |
| `/mode use <ID>` / `/mode <ID>` / `dcl mode use <ID>` | 切换当前激活模式（支持按 ID 或名称匹配） |
| `/mode project …` / `dcl mode project …` | [单独设置某个项目](#project)的工具、MCP 服务和技能 |
| `/mode instructions …` / `dcl mode instructions …` | 查看或修改[模式的工具说明](#instructions) |
| `/mode delete <ID>` / `dcl mode delete <ID>` | 删除指定自定义模式，不能删除内置模式 |

## 状态栏与 `/status` 显示

- 当前激活的 mode ID 默认显示在底部状态栏的**第一位**（位于权限模式之前），切换 mode 后实时更新。
- 输入 `/statusline` 打开状态栏配置面板，首项即为 `mode`，可按 `Space` 随时开启或关闭状态栏中的 mode 显示（也支持 `←`/`→` 调整顺序）。
- 有后台 shell 或 Monitor 在运行时，状态栏末尾显示数量和 `↓ to manage`，例如 `1 shell, 2 monitors · ↓ to manage`。能放下时，模式和提示显示在同一行；需要换行时，提示位于第二行末尾。极窄的终端可能裁掉部分提示。打开和操作面板的方法见[后台任务面板](./interface.md#background-tasks)。
- `/status` 输出中同样包含当前 `Mode` 行，内置工具数量按当前 mode 计算。
