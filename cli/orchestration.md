# 协作方式

`/orchestration` 选择当前会话怎样和其他会话配合。有三种选择：

| 选择 | 谁在干活 | 适合 |
|---|---|---|
| Off | 当前模型自己完成 | 日常任务，默认值 |
| [Checkpoint](#checkpoint) | Supervisor 规划和检查，Operator 执行 | 步骤较多、容易中途做偏的任务 |
| [Super Agent](./super-agent.md) | Router 调度 Coder、Tester、Reviewer | 需要独立测试和审核、按 Git 分支交付的改动 |

## 打开面板

在会话中输入 `/orchestration`。用 ↑/↓ 选择，按 Enter 启用，按 Tab 或 → 编辑，按 Esc 关闭。当前选择前有 `•`。

| 命令 | 作用 |
|---|---|
| `/orchestration` | 打开面板；非交互环境下列出各项 |
| `/orchestration list` | 列出各项和所用模型，`*` 表示当前选择 |
| `/orchestration use off` | 关闭。也可用 `super-agent` 或 `checkpoint` |

选择只影响当前会话，恢复会话时保留。新会话也可以用 `dcl --role supervisor` 或 `dcl --role router` 启动，此时使用当前会话的模型。`/status` 会显示正在使用的协作方式。

## Checkpoint {#checkpoint}

Checkpoint 让两个模型在同一个会话里轮流工作：一个规划和检查，一个执行。两个模型用同一份提示词、同一组工具和同一段对话，一方读过的文件、跑过的命令，另一方直接就能看到，不用再读一遍。

- **Supervisor** 先收到你的消息。提问和几步就能做完的小事它自己完成；较大的任务由它定目标和完成标准，再交给 Operator，之后负责检查和验收。
- **Operator** 改代码、跑测试、处理问题。它只能报告“做完了”或“受阻”，不能宣布任务完成。

启用后状态栏依次显示两个角色的模型和强度，例如 `Checkpoint gpt-6.3-astra [high] deepseek-v4.1-flash [high]`。

### 两个模型怎样切换 {#switching}

| 时机 | 下一次模型调用由谁来做 |
|---|---|
| 你发来消息 | Supervisor |
| Supervisor 调用 `OperatorStart` 交出任务 | Operator |
| Operator 用完约定的调用次数，或停下来报告 | Supervisor |
| Supervisor 调用 `OperatorCheck`，结论是继续或纠偏 | Operator |
| Supervisor 的结论是通过或阻塞 | 仍是 Supervisor，由它向你说明 |

`OperatorStart` 和 `OperatorCheck` 只能由 Supervisor 调用。

### 选择模型

在面板中选 Checkpoint 后按 Tab：

```text
> Supervisor   ◂ [openai:gpt-6.2-astra] ▸       Effort   ●━━━━●━━━━◉────○────○   high
  Operator        deepseek:deepseek-flash       Effort   ●━━━━●━━━━◉────○────○   high
  Check every     10    Operator model calls
  Task budget     unlimited
```

- ↑/↓ 换行，Tab 在模型和推理强度之间切换，←/→ 修改。在模型上按 Enter 打开可搜索的列表，两个角色可以用不同提供商。
- `session model` 表示使用启用 Checkpoint 前会话所用的模型，`default` 表示使用默认强度；模型为 `session model` 时，沿用会话原来的强度。
- `Check every` 是两次中途检查之间的 Operator 模型调用次数。用 ←/→ 选择，选到 `off` 就不做中途检查：Operator 一直做到完成或受阻，再由 Supervisor 验收。
- `Task budget` 是一项任务最多让 Operator 调用模型多少次，默认 `unlimited`（不限）。在这一行直接输入数字，或用 ←/→ 选择；删空数字恢复不限。
- Ctrl+S 保存，Ctrl+U 保存并启用，Esc 放弃未保存的修改。

启用时，会话会切换到 Supervisor 的模型和强度，并记住原来的设置。关闭 Checkpoint 后恢复原来的模型和强度。启用期间用 `/model` 换的是 Supervisor 的模型。

### 检查和验收

1. 默认 Operator 每完成 10 次模型调用检查一次。工具调用和网络重试不计。到数后先等当前这批工具执行完。Operator 受阻或认为做完时会提前检查。
2. Supervisor 能看到 Operator 的全部操作和结果，另外还会收到自任务开始的文件改动摘要。它给出一个结论：

   | 结论 | 接下来 |
   |---|---|
   | 继续 | Operator 按原计划往下做 |
   | 纠偏 | 说明停止什么、下一步做什么、怎么验证，由 Operator 接着做 |
   | 阻塞 | 停下来，由 Supervisor 向你说明 |
   | 通过 | 逐条核对完成标准；指定了检查命令时由宿主运行，全部返回 0 才算通过 |

3. 每次检查都会保存目标、完成标准和下一步。压缩上下文后会重新告诉模型目标、标准和当前角色；断线或重启后从上次检查继续。

任务范围以外的问题会单独记录并告诉你，不会顺手处理。

### 查看 Operator 的执行过程

两个角色的工具调用都显示在终端里，按先后顺序共用一个编号，编号后是角色，例如 `#13 Operator Bash`、`#14 Supervisor Bash`。Operator 的思考显示为 `Operator thought for 3s`，点击可展开。`OperatorStart` 和 `OperatorCheck` 只负责切换，会立即结束，后面接着显示 Operator 的操作。恢复会话后编号和角色不变。

两个角色的模型请求记在同一个会话 ID 下。开启[请求记录](./request-recording.md)后，`dcl requests <会话ID>` 会按顺序列出全部请求，Operator 的用途显示为 `operator`。

### 自动暂停

连续两次检查没有实质进展，任务会暂停并说明卡在哪里。只有你回复后才能继续，两个模型不能自己解除。设置了任务预算时，用完也会暂停；你同意继续后会再增加一份相同的额度。

### 注意事项

- Operator 使用当前会话的权限模式，需要审批的操作照常询问你。计划模式下不能启动 Operator。
- 对话要同时放得进两个模型的上下文窗口，所以 Operator 工作时按较小的窗口压缩。
- 两个模型各有自己的缓存。每次切换后，对方新增的内容第一次按未命中缓存计费，之前的部分仍可命中。增大 `Check every` 或设为 `off` 可以减少切换次数。
- 新会话的文件编辑工具按 Operator 的模型选择。
- 没有 Git 仓库时仍可使用，但检查时看不到文件改动摘要。

### 配置文件

面板的设置保存在[数据目录](./data-directory.md)的 `config/settings.json`：

```json
{
  "orchestration": {
    "checkpoint": {
      "supervisor": { "model": "openai::gpt-6.2-astra", "effort": "high" },
      "operator": { "model": "deepseek::deepseek-flash", "effort": "high" },
      "callsPerCheck": 10,
      "maxCalls": null
    }
  }
}
```

| 配置键 | 默认值 | 含义 |
|---|---|---|
| `supervisor.model`、`operator.model` | 会话当前模型 | `提供商::模型 ID` |
| `supervisor.effort`、`operator.effort` | 模型默认值 | `low`、`medium`、`high`、`xhigh`、`max` |
| `callsPerCheck` | `10` | 两次检查之间的模型调用次数，1–100；`null` 表示关闭中途检查 |
| `maxCalls` | `null` | 一项任务的 Operator 模型调用上限，`null` 表示不限，可设 1–100000 |
