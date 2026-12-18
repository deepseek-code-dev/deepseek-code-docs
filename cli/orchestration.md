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

Checkpoint 用两个角色完成一项任务。你只和 Supervisor 对话。

- **Supervisor** 定目标和完成标准，分阶段检查，最后验收。它有单独的提示词和工具：可以读文件、搜索、联网、向你提问，也能用 Bash 构建、测试和后台运行命令，权限规则照常生效。它没有文件编辑工具，项目文件的修改交给 Operator。启用后状态栏依次显示两个角色的模型和强度，例如 `Checkpoint gpt-6.3-astra [high] deepseek-v4.1-flash [high]`。
- **Operator** 在同一个会话里改代码、跑测试、处理问题。它只能报告“等待验收”，不能宣布任务完成。

它和“先规划、再执行”的区别是执行中途可以纠偏。简单任务不会多出一轮规划，Supervisor 整理一下需求就直接交给 Operator。遇到不了解的第三方产品或只有你能定的选择，Supervisor 会先问你。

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
- `Task budget` 是一项任务最多让 Operator 调用模型多少次，默认 `unlimited`（不限）。在这一行直接输入数字，或用 ←/→ 选择；删空数字恢复不限。
- Ctrl+S 保存，Ctrl+U 保存并启用，Esc 放弃未保存的修改。

启用时，会话会切换到 Supervisor 的模型和强度，并记住原来的设置。关闭 Checkpoint 后恢复原来的模型和强度。启用期间用 `/model` 换的是 Supervisor 的模型。

### 检查和验收

1. Operator 每完成 10 次模型调用检查一次。工具调用和网络重试不计。到数后先等当前这批工具执行完。Operator 受阻、完成一个阶段或认为做完时会提前检查。
2. Supervisor 看到的是宿主收集的证据：自任务开始的文件改动、执行过的命令及退出码、Operator 的报告。它给出一个结论：

   | 结论 | 接下来 |
   |---|---|
   | 继续 | Operator 按原计划往下做 |
   | 纠偏 | 说明停止什么、下一步做什么、怎么验证，由原 Operator 会话接着做 |
   | 阻塞 | 停下来，由 Supervisor 向你说明 |
   | 通过 | 逐条核对完成标准；指定了检查命令时由宿主运行，全部返回 0 才算通过 |

3. 每次检查都会保存目标、完成标准、最近的证据和下一步。压缩上下文、断线或重启后从这里继续，每次给 Operator 的消息也都带上原始目标和标准。

任务范围以外的问题会单独记录并告诉你，不会顺手处理。

### 查看 Operator 的执行过程

两个角色的工具调用都显示在终端里，按先后顺序共用一个编号，编号后是角色，例如 `#13 Operator Bash`、`#14 Supervisor Bash`。Operator 的思考显示为 `Operator thought for 3s`，点击可展开。运行中的 `OperatorStart`、`OperatorCheck` 在最下面占一行并显示已用时间，结束后取下一个编号。恢复会话后编号和内容不变。

两个角色的模型请求记在同一个会话 ID 下。开启[请求记录](./request-recording.md)后，`dcl requests <会话ID>` 会按顺序列出全部请求，Operator 的用途显示为 `operator`。

### 自动暂停

连续两次检查没有实质进展，任务会暂停并说明卡在哪里。只有你回复后才能继续，两个模型不能自己解除。设置了任务预算时，用完也会暂停；你同意继续后会再增加一份相同的额度。

### 注意事项

- Operator 使用当前会话的权限模式，需要审批的操作照常询问你。计划模式下不能启动 Operator。
- Operator 暂停或结束一轮时，它启动的后台命令会停止。
- Supervisor 使用 `gpt-*` 模型时，Operator 的上下文达到 200k tokens 就会提醒压缩。其他情况按 Operator 模型自己的阈值。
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
| `callsPerCheck` | `10` | 两次检查之间的模型调用次数，1–100 |
| `maxCalls` | `null` | 一项任务的 Operator 模型调用上限，`null` 表示不限，可设 1–100000 |
