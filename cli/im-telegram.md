# 接入 Telegram

内置 Telegram 渠道使用官方 Bot API **长轮询（`getUpdates`）**，**无需公网 IP 或域名**，支持多 Bot 热加载、原地流式编辑和原生 Inline 审批按钮。

## 1. 创建 Telegram Bot

1. 在 Telegram 中搜索 `@BotFather`，发送 `/newbot` 按提示创建机器人。
2. 将 Bot Token 和机器人用户名（不含 `@`）分别存入本机的 `TELEGRAM_BOT_TOKEN`、`TELEGRAM_BOT_USERNAME` 环境变量。

## 2. 配置并启动

```bash
dcl im login telegram --token "$TELEGRAM_BOT_TOKEN" --robot-code "$TELEGRAM_BOT_USERNAME"
dcl im
dcl im run
```

PowerShell 登录命令：`dcl im login telegram --token "$env:TELEGRAM_BOT_TOKEN" --robot-code "$env:TELEGRAM_BOT_USERNAME"`。

`--token` 必填。`--robot-code` 用来识别群内提及，不填就不能靠用户名匹配。`login` 只保存配置，不验证令牌。在私聊发 `/help` 确认收发。

登录时加 `--name "个人助手"` 可指定显示名。不填时优先显示 `--robot-code` 提供的用户名，否则显示账号 ID。登录后可用 `dcl im rename telegram "账号ID" "个人助手"` 改名。

可多次登录绑定不同 Bot，和微信共用一个监听进程。监听约每 2 秒检查一次新账号，无需重启。多人共用一个 Bot 前先[限制发送者](./im.md#限制谁能使用机器人)。

## 3. 能力与交互特性

- **原地流式编辑**：生成回复期间用 `editMessageText` 更新消息，流式预览的更新间隔至少 600 毫秒。
- **原生审批按钮**：需要审批时可允许一次、本会话全部允许或拒绝。
- **输入态提示**：执行期间自动发送 `sendChatAction(typing)`。
- **群聊安全**：默认仅响应私聊、`/` 指令或 `@<bot_username>` 提及。
- **回复上限**：渠道单条上限 4,096 字，普通回答默认按 `settings.max_reply_chars` 的 4,000 字分段。

## 4. 主动推送与断开

在 `ImNotify` 中指定 Telegram 的 `chat_id` 推送。断开指定 Bot 用 `dcl im disconnect telegram --account "账号ID"`，省略 `--account` 会移除全部 Telegram 账号。
