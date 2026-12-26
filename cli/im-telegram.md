# 接入 Telegram

用 Telegram 机器人在私聊里收发消息，无需公网 IP 或域名。已接入的机器人可以直接[推送文字和附件](#send)，不需要为发送启动监听。要接收命令和审批，使用 Bot API 长轮询（`getUpdates`）。

## 1. 创建 Telegram Bot

1. 在 Telegram 打开[官方认证的 @BotFather](https://t.me/BotFather)。用 `/mybots` 查看现有机器人；需要新建时才发送 `/newbot`。
2. 依次填写显示名和[机器人用户名](https://core.telegram.org/bots/features#botfather)。用户名用 5–32 位英文字母、数字或下划线，以 `bot` 结尾，例如 `example_bot`。核对成功消息中的机器人链接。
3. 安全保存 Bot Token。不要把令牌或含令牌的请求地址放进聊天、截图、命令行参数或日志。Telegram Desktop 登录的是个人账号，不会自动把机器人接入 `dcl`。

## 2. 配置并启动

先[限制发送者](./im.md#限制谁能使用机器人)：将 `settings.allowed_senders.telegram` 设为本人 Telegram 数字 ID 组成的字符串数组。空数组不限制访问。名单对同一数据目录中的所有 Telegram 机器人生效。已有监听约每 2 秒检查一次账号变化，**不要等登录后才设置访问范围**。

通过安全方式为当前终端设置 `DCL_IM_TELEGRAM_TOKEN`。以下 Bash 和 PowerShell 命令相同，把 `example_bot` 换成实际用户名，不含 `@`。测试时可在每条命令的 `dcl` 之后加 `--data-dir "独立数据目录"`，监听和使用工具的会话也要指向同一目录。

```bash
dcl im login telegram --robot-code example_bot --name "个人助手"
dcl im --json
dcl im run
```

`login` 保存凭据，不在线验证。`--robot-code` 用于识别群内提及；`--name` 是本机备注，不填时优先显示用户名，否则显示账号 ID。可用 `dcl im rename telegram "账号ID" "个人助手"` 改名。

最后一条命令只在没有监听时运行。同一令牌只能有一个轮询进程，不能同时使用 Webhook。可多次登录绑定不同机器人，共用一个监听。打开正确的机器人私聊，点 **Start**，发 `/help`，收到命令列表才说明收发正常。

## 3. 能力与交互特性

- **原地流式编辑**：生成回复期间用 `editMessageText` 更新消息，流式预览的更新间隔至少 600 毫秒。
- **原生审批按钮**：需要审批时可允许一次、本会话全部允许或拒绝。
- **输入态提示**：执行期间自动发送 `sendChatAction(typing)`。
- **接收附件**：私聊可只发附件，也可附说明。同一发送者在同一聊天和话题中的同一相册合并处理，默认从第一项起等 10 秒。见[接收限制与文件位置](./im.md#inbound)。
- **群聊安全**：默认接收 `/` 文字指令或提及本机器人的消息。群内发附件要在说明中提及正确的 `@<bot_username>`（与 `--robot-code` 对应）；只回复机器人或只写 `/help` 不会触发下载。
- **Markdown**：回复、审批提示、ImNotify 文字和附件说明支持粗体、斜体、删除线、行内代码、带语言的代码块、链接、引用和列表。标题显示为粗体，表格显示为等宽文本。若 Telegram 明确拒绝格式，机器人会去掉格式重试一次。
- **回复上限**：按去掉格式标记后的 UTF-16 单元计数（多数汉字占 1，😀 占 2）。单条最多 4,096，普通回答按 `settings.max_reply_chars` 分段，默认 4,000。超长代码块分段后仍显示为代码。

## 4. 主动推送与断开

### 核对私聊和话题 {#send}

可用 `/dc-im-telegram-docs` 引导接入。以下是 [ImNotify 工具参数](./im.md#_5-用-imnotify-主动推送)，不是终端命令。先只查询：

```json
{"action":"list_targets","channel":"telegram"}
```

从 `connected_accounts` 核对机器人 `account_id`，从同一账号的 `recipients` 核对私聊 `chat_id`。没有记录时，先在监听运行期间从自己的私聊发 `/help`。不要用机器人用户名、手机号或显示名代替会话 ID。先向本人私聊发送测试文字，确认收到再传附件：

```json
{
  "action": "send",
  "channel": "telegram",
  "account_id": "机器人账号ID",
  "chat_id": "已核实的私聊ID",
  "text": "构建完成。"
}
```

私聊一般省略 `thread_id`。向指定群话题发送时，保留群 `chat_id` 的负号，并填写同一聊天中已核实的正整数话题 ID（字符串）。不知道话题 ID 时不要改投群主聊天。

### 发送附件 {#attachments}

确认 `dcl im --json` 中 Telegram 的 `supports_media_send` 为 `true`。每次指定一个非空本地普通文件，最大 50 MiB。`text` 可省略，填写时作为同一条消息的说明，解析后最多 1,024 个 UTF-16 单元，超限会在上传前报错，不另发一条文字。

```json
{
  "action": "send",
  "channel": "telegram",
  "account_id": "机器人账号ID",
  "chat_id": "已核实的私聊ID",
  "file_path": "./report.zip",
  "text": "测试报告"
}
```

| 文件 | 接收端形式 |
|---|---|
| JPG、JPEG、PNG | 不超过 10 MiB 发照片，超过按文档发送。照片还受平台尺寸和比例限制。 |
| GIF、MP4 | 分别发动画、视频。 |
| MP3、M4A | 音频。 |
| `.ogg`、`.opus` | 可读出时长的 Ogg Opus 发语音，否则按文档发送。 |
| 其他 | 文档，例如 PDF、ZIP。 |

[发送文件](https://core.telegram.org/bots/api#sending-files)不会自动转码。`sent` 和 `message_id` 表示平台受理，不是已读。超时、响应无法解析或缺少消息 ID 时，先核对收件端，不要直接重发。

### 排错与断开 {#disconnect}

401 检查令牌；403 核对会话和机器人权限；409 排查重复轮询或已配置的 Webhook；429 按提示等待。断开指定机器人用 `dcl im disconnect telegram --account "账号ID"`，省略 `--account` 会移除全部 Telegram 账号。
