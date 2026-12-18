# `!` 命令模式

在输入框里以 `!` 开头，后面的内容会直接在你的 Shell 里运行，不经过模型。命令和输出会加入对话，模型下一轮可以用到。

```text
❯ !git status --short
! git status --short
  ⎿  M src/main.rs
     ?? notes.md
❯ 把刚才 git status 里改动的文件总结一下
```

## 行为

- **运行环境**：在当前项目目录中运行，读取与 dcd 共用的 `shell.terminalDefault` 设置。`auto` 保留平台默认行为；选择 `brush` 时在内置 Rust POSIX/Bash 引擎中执行，选择 `bash`（或 `git-bash`）时使用配置的 Bash 路径，选择 `wsl` 时使用明确指定的发行版。详见 [Shell 配置](./settings.md#shell-配置)。
- **不需要审批**：这是你自己输入的命令，不走模型工具的审批。不要粘贴未经检查的命令，也不要让它输出凭据。
- **显示输出**：标准输出和错误输出边运行边显示在命令下方，安静超过 1 秒时提示 `Running… Ctrl+C to stop`，失败时附上退出码。会打印登录网址再等待的命令可以直接照着屏幕操作。可以滚动查看和[复制](./interface.md#复制与-tmux-ssh)。
- **进入上下文**：`<bash-input>` 记录命令，`<bash-stdout>`、`<bash-stderr>` 分别保留去掉末尾空白后的前 30,000 个字符，超出标记 `[output truncated]`。`brush` 的每个输出流最多显示 1 MiB。这个截断不适用于命令本身。
- **时限**：不设时限，命令会一直运行到结束或被你中断。这里没有模型 `Bash` 工具的超时转后台机制。
- **中断**：`Ctrl+C` 中断正在运行的命令。已有输出会保留并加入对话。
- **没有标准输入**：需要交互输入的命令无法使用，例如 `vim`、`ssh` 登录。

输入以 `!` 开头时，输入框下方会提示 `! shell mode`。
