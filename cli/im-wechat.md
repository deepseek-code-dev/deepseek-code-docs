# 接入微信（WeChat iLink）

内置微信渠道直接对接腾讯 iLink 协议，**无需公网 IP、OpenClaw 或外部 Node 进程**。

## 1. 扫码登录

```bash
# 发起扫码登录（终端直接渲染二维码，登录成功后自动显示最新状态）
dcl im login wechat

# 扫码时直接指定自定义备注名（便于多账号区分）
dcl im login wechat --name "工作号"
```

两条命令选一条。也可以在 Desktop 的[扩展 → IM 接入 → 微信 → 扫码连接 → 生成二维码](../desktop/advanced/im.md)绑定。使用同一数据目录时，CLI、Desktop、`dc-server` 共用 `state/im/state.json`。

用手机微信扫描**当前**二维码并在手机上确认。终端太窄时，放宽窗口，确保每行方块都没有折行。若出现新二维码，扫最新的一张，不要另开登录进程。登录后用 `dcl im` 核对账号，再按下节验证收发。不要把二维码传到第三方网站。

### 给已登录账号设置备注名

> 腾讯微信 iLink 协议本身**不返回微信昵称与头像**，接口只提供不透明的 `ilink_bot_id` 与 `ilink_user_id`。

你可以用 `dcl im rename` 为每个账号设置易读备注名，之后 `dcl im` 与 `ImNotify` 都会显示备注名：

```bash
dcl im
dcl im rename wechat "账号ID" "工作号"
```

## 2. 启动监听与多账号热加载

```bash
dcl im run
```

已有监听时无需重复启动。用刚扫码的微信给机器人单聊发 `/help`，收到命令列表才说明收发都正常，不需要调用模型。看到账号或收到主动通知都不能代替这一步。工作区与模型参数、发送者名单和隔离范围见[监听设置](./im.md#_2-管理监听进程与访问范围)。

### 用 ImNotify 给已绑定的微信发文件

在可用 [ImNotify](./im.md#_5-用-imnotify-主动推送) 的会话中，先让模型「只列出微信账号和会话，不要发送」。对应的工具参数为 `{"action":"list_targets","channel":"wechat"}`。核对 `connected_accounts` 中的机器人账号，再到 `recipients` 找同一 `account_id` 下的 `chat_id`。如果旧版还列出其他渠道，只选 `channel` 为 `wechat` 的记录。不要用手机号、昵称或备注代替会话 ID。

确认目标后，可以让模型「把当前目录的 report.txt 发给刚扫码绑定的微信，说明是本次报告」。对应的工具参数如下，两个 ID 要换成实际值：

```json
{
  "action": "send",
  "channel": "wechat",
  "account_id": "机器人账号ID",
  "chat_id": "接收人ID",
  "text": "本次报告见附件。",
  "file_path": "./report.txt"
}
```

每次传一个本地文件。只发文字就省略 `file_path`，只发文件就省略 `text`。同时提供时微信先发文字，再发附件，占两条额度。PNG 作为图片、MP4 作为视频发送，MP3 作为普通文件发送，不是语音气泡。

`sent` 是发送回执，不代表收件人能打开文件。首次测试建议用一个无敏感信息的小文件，请收件人核对末行文字。若只收到说明，先核对文件是否已排队，避免重复推送。`has_reply_window: true` 不保证还有额度。若返回 `queued`，请收件人在同一会话发一条新消息，保持监听运行和原文件可用，不要重复提交。

### 验证两个微信账号的会话归属

- 保持终端 1 运行 `dcl im run`，在终端 2 再执行 `dcl im login wechat --name "第二个号"` 用另一个微信号扫码。
- 监听进程约每 2 秒检查一次新账号，分别长轮询，不必重启。
- 两个账号分别发 `/new 项目甲`、`/new 项目乙`。默认第二个账号的 `/list` 不应列出第一个账号的会话，也不能用 `/switch` 切到它。注意 `/resume` 还可以恢复无 IM 归属的会话。
- 单独断开某一个账号：
  ```bash
  dcl im disconnect wechat --account "账号ID"
  ```

## 3. 微信交互特性与限制

- **审批交互**：微信没有原生按钮，按[工具审批提示](./im.md#_3-聊天指令与工具审批)回复编号。
- **10 条回复窗口配额**：每个 `context_token` 窗口按 10 条出站消息计。发送文本达到 8 条时会尝试提醒，提醒也占额度；收到新令牌后重置。主动推送遇到配额用尽或窗口关闭（`-14` / `-2`）会入队，下次收到消息时重试。
- **超长回复与媒体**：普通长回答默认按 4,000 字分段，不会自动生成 Markdown 附件。支持图片、文件、视频等媒体，媒体大小上限为 100 MiB；语音消息可读取微信提供的转写文本。
- **同一微信号的单 bot 限制**：腾讯 iLink（`bot_type=3`）对同一微信号只分配一个 bot 聊天窗口，因此此前用 `deepseek-harness` 绑过该微信号时会看到旧聊天记录。测试 `deepseek-code` 时请先暂停 `deepseek-harness` 的微信插件，避免抢占同一 `getupdates` 轮询流。
- **客户端版本覆盖**：默认 `iLink-App-ClientVersion` 为 `2.4.10`（`132106`）。如提示版本过低，在启动登录或监听的终端指定平台支持的版本（替换示例值）：
  ```bash
  export DEEPSEEK_CODE_WECHAT_ILINK_VERSION=2.4.10
  ```
  PowerShell：`$env:DEEPSEEK_CODE_WECHAT_ILINK_VERSION = "2.4.10"`。
