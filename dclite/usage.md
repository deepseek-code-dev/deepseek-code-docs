# 使用 DCLite

## 对话

在终端里运行 `dclite` 进入多轮对话。模型要执行的命令会先显示在屏幕上，然后运行，结果交给模型继续分析。

| 操作 | 作用 |
|---|---|
| Enter | 发送 |
| Alt+Enter、Ctrl+J，或行尾 `\` 加 Enter | 换行；粘贴的换行不会触发发送 |
| ↑ / ↓ | 在多行间移动，到顶后翻看发过的提问 |
| Ctrl+C | 清空输入；停止模型请求或命令；输入为空时连按两次退出 |
| `/new` | 清空上下文，重新开始 |
| `/compact` | 立即[压缩上下文](#compact) |
| `/help`、`/exit` | 帮助、退出 |

停止或出错后可以继续对话。对话只保存在内存里，退出后无法恢复。

## 上下文压缩 {#compact}

对话接近模型的上下文上限时，DCLite 会在下一次请求前自动压缩：让当前模型把较早的内容总结成摘要，保留当前提问和最近几步的命令结果，然后继续。完成后显示压缩前后的大致 token 数。

- 上限取自模型配置的 [`context_window`](./providers.md#context-window)，用量达到约 80% 时压缩；`max_tokens` 较大时会更早，给回答留出空间。
- 压缩会多发一次模型请求。摘要可能漏掉细节，重要的结果请保存到文件。
- 压缩失败时对话保持原样，可以重试 `/compact`，或用 `/new` 重新开始。

## 单次问答

`-p` 回答一次就退出，适合脚本。答案写到 stdout，执行过的命令写到 stderr：

```bash
dclite -p '用 uname -m 查看处理器架构，只回答结果'
```

没有终端时必须使用 `-p`。请求失败、命令超时或被拒绝时，退出码不为 0。

## 执行与确认 {#approval}

| 启动方式 | 行为 |
|---|---|
| `dclite` | 显示命令后直接执行 |
| `dclite --ask` | 逐条确认：`y` 执行，`n` 拒绝，`a` 表示本次对话后面都执行，`/new` 后恢复确认 |
| `dclite -p '…'` | 直接执行 |
| `dclite -p '…' --ask` | 逐条确认；没有终端时一律拒绝 |
| `dclite -p '…' --allow-command 'uname -m'` | 只允许这一条完全相同的命令，用一次 |

DCLite **没有沙箱，也不读取 dcl 的权限规则**。命令能做当前用户能做的任何事，输出会发给模型供应商。请注意：

- 在路由器或服务器上以 root 运行时用 `--ask`。错误的网络命令可能让你无法再连上设备。
- 不要让它读取密码、私钥等敏感文件。
- 命令不会继承当前终端的环境变量，因此读不到 `DC_API_KEY`。

## 启动参数

| 参数 | 作用 |
|---|---|
| `-p <提问>` | 回答一次后退出 |
| `--provider <ID>` | 选择已保存的提供商 |
| `--model`、`-m <模型>` | 选择模型，可写 `提供商ID::模型ID` |
| `--ask` | 逐条确认命令 |
| `--allow-command <命令>` | 配合 `-p`，只允许一条命令 |
| `--data-dir <目录>` | 使用其他数据目录，须为绝对路径 |
| `--help`、`--version` | 帮助、版本 |

## 限制

- 每条命令在新的 Bash 中运行，`cd` 和变量不会保留到下一条；最长 30 秒，最多回传 16 KiB 输出。
- 每个提问最多请求模型 32 次，`-p` 最多 8 次。
- 单次模型请求最长 90 秒，回复一次性返回，不逐字显示。思考时间很长的模型可能超时。
- 没有文件编辑工具、MCP、技能、图片和联网搜索。需要这些功能时使用 [dcl](../cli/index.md)。

## 故障排查

`Model request failed: curl exit status: N` 中的数字是 curl 的退出码：

| 退出码 | 常见原因 |
|---|---|
| 6、7 | 域名无法解析或连不上，检查网络和 DNS |
| 22 | 服务返回 4xx 或 5xx：密钥、模型 ID、地址或余额有误 |
| 28 | 超过 90 秒 |
| 60、77 | 缺少 CA 证书，或设备时间不对 |
| 63 | 回复过大 |

| 提示 | 处理 |
|---|---|
| `No matching enabled provider/model …` | 没有模型配置，见[协议与供应商配置](./providers.md) |
| `Ambiguous model …` | 多个提供商有同名模型，写成 `提供商ID::模型ID` |
| `Use HTTPS or a keyless loopback endpoint …` | 地址不符合[地址要求](./providers.md#address) |
| `Unknown DC_PROTOCOL …`、`Unsupported model protocol: …` | 换用[支持的协议](./providers.md#protocols) |
| `Configured key environment variable is empty or unset` | 设置配置中 `apiKeyEnv` 指定的变量 |
| `Incomplete Anthropic reply` | 输出达到上限，调大模型的 `max_tokens` |
