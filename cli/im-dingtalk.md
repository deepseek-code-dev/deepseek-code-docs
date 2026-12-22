# 接入钉钉（DingTalk）

给员工发单聊、向指定群发消息或上传附件，用**企业内部机器人**。只向一个固定群发 Markdown 通知，可以用**自定义群机器人 Webhook**。已接入的机器人可直接[核对目标并推送](#send)，不需要先运行 `dcl im run`。

下文的附件、`user:` / `group:` 目标和 `fixed_group_webhook` 标记适用于支持钉钉附件的 `ImNotify` 版本。先查看当前工具的 `file_path` 说明和 `list_targets` 结果。旧版缺少相关能力时，不要把单聊 ID 交给类型不明的账号，也不要仅凭旧版的成功回执判断已经送达。

## 方式一：企业内部机器人（推荐，支持私聊与单发）

### 配置和发布 {#publish}

1. 登录[钉钉开放平台](https://open-dev.dingtalk.com/)，核对组织。在 **应用开发 → 企业内部应用 → 钉钉应用** 中选择已有应用或创建应用。名称只用汉字、英文字母和数字，不要加空格。旧的「机器人」入口可能会提示切换到新版。
2. 在 **添加应用能力 → 机器人** 开启机器人配置。可使用应用名称和图标，填写简介、描述并上传消息预览图。仅需主动推送时可选 **Stream 模式**，不必部署公网回调。这里点击「发布」是保存机器人配置，还需要发布应用版本。
3. 在 **权限管理** 搜索并核对两项权限：[企业内机器人发消息权限](https://open.dingtalk.com/document/development/chatbots-send-one-on-one-chat-messages-in-batches) `qyapi_robot_sendmsg`、[上传媒体文件](https://open.dingtalk.com/document/development/upload-media-files)所需的基本权限 `qyapi_base`。已默认开通的无需再次申请。
4. 进入 **版本管理与发布 → 创建新版本**，确认待发布内容包含机器人。自己测试时选 **仅我可见**，保存后核对范围和创建人，再确认发布。若需要审批，等状态变为「已上线」。从历史列表打开刚发布的版本，等创建人和版本描述加载完成后再核对可见范围，不要看下一版草稿的默认选项。

### 保存到 dcl {#login}

在 **凭证与基础信息** 获取 Client ID（原 AppKey）和 Client Secret（原 AppSecret），从**机器人**页核对 RobotCode。`--app-id` 用 Client ID，不是数字 AgentId 或企业 CorpId。没传 `--robot-code` 时发送端会使用 AppKey，只有确认两者相同才省略。

通过安全方式为当前终端设置 `DCL_IM_DINGTALK_APP_SECRET`。下面的 `DING_APP_KEY`、`DING_ROBOT_CODE` 分别是已核实的 Client ID 和 RobotCode，不把密钥写入命令行参数。

```bash
dcl im login dingtalk --app-id "$DING_APP_KEY" --robot-code "$DING_ROBOT_CODE" --name "研发钉钉"
dcl im --json
```

PowerShell：

```powershell
dcl im login dingtalk --app-id "$env:DING_APP_KEY" --robot-code "$env:DING_ROBOT_CODE" --name "研发钉钉"
dcl im --json
```

登录只保存凭据，不在线验密。确认列表中的账号 ID 是预期的 Client ID，再给自己发一条测试文字。若有内置技能 `/dc-im-dingtalk-docs`，可用它引导接入和排查。

## 方式二：自定义群机器人 Webhook（最简主动推送）

只向固定群推送通知时：

1. 在钉钉群设置中添加 **自定义机器人**，复制 Webhook URL。
2. 保存到 `deepseek-code`：
   ```bash
   dcl im login dingtalk --webhook-url "$DING_WEBHOOK_URL"
   ```
   PowerShell：`dcl im login dingtalk --webhook-url "$env:DING_WEBHOOK_URL"`。

仅用 Webhook 登录的账号 ID 固定为 `webhook`。再次这样登录会替换原地址，不会新增第二个群。两种登录方式都可加 `--name "研发通知群"` 设置显示名，不填时显示账号 ID。登录后也可改名，例如 `dcl im rename dingtalk webhook "研发通知群"`。

## 使用 `ImNotify` 推送消息 {#使用-imnotify-推送消息}

### 先核对目标 {#send}

以下是[工具参数](./im.md#_5-用-imnotify-主动推送)，不是 shell 命令。先只查询，不发送：

```json
{"action":"list_targets","channel":"dingtalk"}
```

在 `connected_accounts` 核对 `channel`、`account_id`、`display_name` 和 `fixed_group_webhook`。备注是机器人名称，不是收件人。`recipients` 只列出已知会话，不是通讯录；即便列表为空，也可以用已独立核实的企业员工 ID 单发。

| 目标 | 账号类型 | `chat_id` 的填法 |
|---|---|---|
| 员工单聊 | `fixed_group_webhook: false` | `user:员工userId` 或原始 `userId`。核对同一企业的员工标识 `staffId`，不要填手机号、昵称或单聊的 `conversationId`。 |
| 指定群 | `fixed_group_webhook: false` | `group:群的openConversationId`。先确认群和机器人已入群；去掉前缀会按员工处理。 |
| 自定义群机器人 | `fixed_group_webhook: true` | 明确指定精确 `account_id`，用非空群名作标记。不能用 `user:` 或 `group:` 指定目标。 |

钉钉不传 `thread_id`。企业内部机器人向一名员工发送文字的示例：

```json
{
  "action": "send",
  "channel": "dingtalk",
  "account_id": "应用的ClientID",
  "chat_id": "user:员工userId",
  "text": "每日巡检完成，无异常。"
}
```

**自定义 Webhook 始终发送到 URL 绑定的群**，只能推送 Markdown 文字，改 `chat_id` 不会改变收件群。先确认固定群再发送。传入附件时连说明文字也不会发送。[Desktop 手动发送](../desktop/advanced/im.md#验证发送和接收)使用独立配置，在那里不要填聊天 ID。

### 发送图片、语音、视频和文件 {#attachments}

只用企业内部机器人。`file_path` 每次指定一个非空本地文件，相对路径从当前工作目录解析。先确认文字送达，再用同一个账号和员工 ID 发送文件：

```json
{
  "action": "send",
  "channel": "dingtalk",
  "account_id": "应用的ClientID",
  "chat_id": "user:员工userId",
  "file_path": "./report.zip"
}
```

| 类型 | 文件及本地上限 | 接收端检查 |
|---|---|---|
| 图片 | PNG、JPG/JPEG、GIF、BMP，20 MiB | 打开原图，确认能加载。 |
| 语音 | Ogg Opus（`.ogg` / `.opus`）、AMR，2 MiB | 检查时长和播放；不能识别时长的文件会被拒绝。 |
| 视频 | MP4，20 MiB | 带通用封面，需能读出时长；检查能否播完。 |
| 普通文件 | 例如 ZIP，20 MiB | 核对文件名、下载和解压。其他格式按文件上传，仍受平台格式限制。 |

不会自动转码。只发附件时省略 `text`；同时指定时，先发送附件，再单独发送文字，返回附件回执。若明确提示附件已发送、说明失败，只补发文字。

### 回执与排错 {#delivery}

- `sent` 表示平台受理，不是已读。企业内部机器人的 `message_id` 对应 `processQueryKey`。固定群 Webhook 的 `webhook:` 标记由本地生成，不是平台查询键。
- 文字能发但附件失败：先查 `qyapi_base`、文件大小和格式。若员工无效、被过滤或被限流，即使有查询键也不能视作成功。核对员工 ID、应用可见范围和平台提示。超时或结果不明确时先看收件端，不要重复推送。
- 主动推送成功不代表可以接收 `/help`。`dcl im run` 不建立钉钉 Stream 长连接。Desktop / `dc-server` 的 `POST /api/im/webhook/dingtalk` 处理入站事件，不是群机器人的发送地址。

## 断开连接

```bash
dcl im disconnect dingtalk --account "账号ID"
```

省略 `--account` 会移除全部钉钉账号。
