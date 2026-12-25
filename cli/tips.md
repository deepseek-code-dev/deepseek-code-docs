# 运行提示

模型工作时，状态行下方会显示一条 dcl 的使用技巧：

普通视图和 `Alt+M` Compact 视图都会显示。需要回答问题或确认目标时，该行优先显示相应操作说明；没有可用提示时显示排队和引导消息的快捷键。

```text
✢ Simmering… (8s · ↑ 4.2k ↓ 1.3k tokens · thinking)
  ⎿  Tip: /status shows the session, model, permission mode and servers in use
```

状态行中的 `↑` 是本轮新上传的输入 token，不含命中缓存的部分；模型服务不报告缓存时，按全部输入计算。`↓` 是本轮输出 token。两者都累计本轮所有请求。模型服务返回用量后才会更新 `↑`；`↓` 在生成过程中先按字数估算，收到用量后改为实际值。

## 选择规则

- **冷却期**：每条提示有冷却期，以会话为单位。显示过的提示要隔若干个会话才会再次出现，所以同一个会话里每一轮看到的都不一样，可选的提示用完后就不再显示。
- **适用条件**：例如安装语言服务器的 `/lsp` 提示只在本机缺少相应服务器时出现。Windows 上的 Shell 提示说明模型命令默认用内置 `brush`。用 `dcl config show` 查看 [shell.toolDefault](./settings.md#shell-配置)。
- **选择顺序**：在满足条件的提示中，优先选择最久没有显示过的那一条。

显示记录保存在[数据目录](./data-directory.md)的 `config/tips.json` 中，删除这个文件会重新开始轮换。

## 提示内容

当前的提示覆盖这些主题：

- **运行中的操作**：`/btw` 提问、输入普通消息后按 `Enter` 引导当前回合或按 `Tab` 排到下一轮、`Esc` 中断、`/background`；
- **界面操作**：`Ctrl+O` 展开详情、`Shift+Tab` 切换模式、`Ctrl+R` 搜索所有会话的提示词、`Ctrl+J` 换行；
- **会话与模型**：用 `/plan` 在实施前审阅计划、`/compact`、`dcl --continue`、`/rename`、`/provider` 与 `/model`、`/test`、`/status`；
- **代码智能**：`/lsp`；
- **自动化与协作**：用 `--max-tokens` 在模型允许的范围内设置单次回复上限、`--json-schema`、`/remote-control`、`dcl team-sync`；
- **远端终端**：tmux 中执行 `tmux set -g mouse on` 才能使用拖动选择和右击复制。

## 关闭

在数据目录的 `config/settings.json` 中设置：

```json
{ "spinnerTipsEnabled": false }
```
