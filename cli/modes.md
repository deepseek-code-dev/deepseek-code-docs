# 模式管理（Mode）

Mode 用于按工作场景组合不同的**内置工具**、**MCP 服务**与 **Skill（技能）**。你可以在不同任务之间一键切换 mode，只暴露当前场景需要的工具和技能，减少无关工具对上下文的干扰。

## 内置模式

| 模式 | 内置工具 | MCP 与技能 |
|---|---|---|
| `code`（默认） | 跟随全局工具设置（`/tools`） | 跟随全局设置 |
| `bash` | 只有 `Bash` | 不启用 |
| `pi` | 只有 `Bash`、`Read`、`Edit`、`Write` | 不启用 |
| `toolscript` | 只有 `ToolScript` | 脚本可用获准的 MCP 工具，不启用技能 |

四个内置模式都不能删除，但可以编辑。mode 没有启用任何 MCP 服务时，`ListMcpResources` 和 `ReadMcpResource` 也不会发送。`bash` 和 `pi` 适合想让模型只用最少工具完成工作的场景：模型读不到其他工具的定义，凭记忆调用也会被拒绝；系统提示词末尾会说明当前只有哪些工具，模型会改用这些工具完成同样的工作（例如在 `bash` 模式下用 Bash 读写和搜索文件）。

## 单工具模式：`toolscript` {#toolscript}

输入 `/mode use toolscript`，后续模型请求只带一个工具定义：`ToolScript`。模型在 JavaScript 中使用 `await tools.read(...)`、`await tools.bash(...)`、`await tools.mcp(...)` 等方法，不能在脚本外直接调用相应工具。输入 `/mode use code` 恢复普通模式。

这是**减少直接工具数量**，不是给脚本额外授权。脚本只能使用[支持嵌套的快捷方法](./toolscript.md#shortcuts)对应的工具，并遵守工具开关、编辑方式、MCP 状态和原有权限。`return (await tools.list()).filter(t => t.nested)` 可以查看可选项；`return await tools.schema('Read')` 可以查询参数。脚本内的写入仍可能弹出审批框。

这种行为只适用于内置 `toolscript` 模式且工具列表只有 `ToolScript` 时。自定义模式只勾选 `ToolScript` 不会开放列表外的工具。需要直接调用 `Skill` 或其他交互工具时，先切回 `code`。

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
| `/mode delete <ID>` / `dcl mode delete <ID>` | 删除指定自定义模式，不能删除内置模式 |

## 状态栏与 `/status` 显示

- 当前激活的 mode ID 默认显示在底部状态栏的**第一位**（位于权限模式之前），切换 mode 后实时更新。
- 输入 `/statusline` 打开状态栏配置面板，首项即为 `mode`，可按 `Space` 随时开启或关闭状态栏中的 mode 显示（也支持 `←`/`→` 调整顺序）。
- 有后台 shell 或 Monitor 在运行时，状态栏末尾显示数量和 `↓ to manage`，例如 `1 shell, 2 monitors · ↓ to manage`。能放下时，模式和提示显示在同一行；需要换行时，提示位于第二行末尾。极窄的终端可能裁掉部分提示。打开和操作面板的方法见[后台任务面板](./interface.md#background-tasks)。
- `/status` 输出中同样包含当前 `Mode` 行，内置工具数量按当前 mode 计算。
