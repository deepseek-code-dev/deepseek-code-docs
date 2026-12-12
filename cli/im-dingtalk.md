# 接入钉钉（DingTalk）

给指定员工发消息用企业内部机器人；只向固定群推送用自定义群机器人。`dcl im run` 不建立钉钉入站长连接。接收入站事件的是 Desktop / `dc-server` 的 `POST /api/im/webhook/dingtalk`，不是群机器人的发送地址。

## 方式一：企业内部机器人（推荐，支持私聊与单发）

1. 打开 [钉钉开放平台](https://open-dev.dingtalk.com/)，创建企业内部应用并添加 **机器人** 能力。
2. 获取 **AppKey**、**AppSecret** 和 **RobotCode**。
3. 使用 `dcl im login dingtalk` 保存凭据。不用 Webhook 时，`--app-id` 和 `--app-secret` 缺一不可：
   ```bash
   dcl im login dingtalk --app-id "$DING_APP_KEY" --app-secret "$DING_APP_SECRET" --robot-code "$DING_ROBOT_CODE"
   ```
   PowerShell：`dcl im login dingtalk --app-id "$env:DING_APP_KEY" --app-secret "$env:DING_APP_SECRET" --robot-code "$env:DING_ROBOT_CODE"`。
4. 运行 `dcl im` 查看已保存的账号（ID 是 AppKey）。登录时不在线验证凭据，请向指定测试员工试发。未提供 `--robot-code` 时，发送端用 AppKey 代替。

## 方式二：自定义群机器人 Webhook（最简主动推送）

只向固定群推送通知时：

1. 在钉钉群设置中添加 **自定义机器人**，复制 Webhook URL。
2. 保存到 `deepseek-code`：
   ```bash
   dcl im login dingtalk --webhook-url "$DING_WEBHOOK_URL"
   ```
   PowerShell：`dcl im login dingtalk --webhook-url "$env:DING_WEBHOOK_URL"`。

仅用 Webhook 登录的账号 ID 固定为 `webhook`。再次这样登录会替换原地址，不会新增第二个群。两种登录方式都可加 `--name "研发通知群"` 设置显示名，不填时显示账号 ID。登录后也可改名，例如 `dcl im rename dingtalk webhook "研发通知群"`。

## 使用 `ImNotify` 推送消息

```json
{
  "action": "send",
  "channel": "dingtalk",
  "account_id": "企业应用的AppKey",
  "chat_id": "员工userId",
  "text": "每日巡检完成，无异常。"
}
```

- 上例用 Open API 的 `/v1.0/robot/oToMessages/batchSend` 给一个员工发送，不要填群 ID。
- 用群机器人时，将 `account_id` 换为 `webhook`。`ImNotify` 要求非空 `chat_id`，可填群名作标记；**真正的收件群由已保存的 URL 决定**，消息格式为 Markdown。[Desktop 手动发送](../desktop/advanced/im.md#验证发送和接收)使用独立的配置，在那里不要填聊天 ID。

## 断开连接

```bash
dcl im disconnect dingtalk --account "账号ID"
```

省略 `--account` 会移除全部钉钉账号。
