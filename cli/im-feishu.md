# 接入飞书（Feishu）

国内飞书使用 `feishu` 渠道。`dcl im run` 主动连接飞书开放平台，接收消息并回复到原会话，不需要公网回调地址。使用国际版的读者请看[接入 Lark](./im-lark.md)。

## 1. 创建企业自建应用

1. 登录[飞书开发者后台](https://open.feishu.cn/app)。如果已有要测试的自建应用，直接打开它。如果看到下图的创建方式选择页，在 **Start from scratch** 下点击 **Create Custom App（创建企业自建应用）**。本文使用这个入口手动配置权限和事件，不使用下方的 Agent-Ready 模板。

   ![飞书开发者后台：上方是自建应用入口，下方是 Agent-Ready 模板](../assets/im/feishu/bot/create-custom-app.png)

2. 填写 **Name（名称）** 和 **Description（描述）**，选择图标，再点击 **Create（创建）**。名称应方便测试用户在飞书里找到机器人。

   ![飞书自建应用表单：填写名称和描述，选择内置图标](../assets/im/feishu/bot/custom-app-form.png)

3. 在 **Add Features（添加应用能力）** 找到 **Bot（机器人）**，点击卡片上的 **Add**。

   ![飞书的 Bot 能力卡片与 Add 按钮](../assets/im/feishu/bot/add-bot.png)

4. 在 **Permissions & Scopes（权限管理）** 添加两项 **Tenant token** 权限：`im:message.p2p_msg:readonly` 接收发给机器人的单聊消息，`im:message:send_as_bot` 用机器人身份回复。下图的两项状态均为 **Added**。这两项已足够完成本文的私聊测试；若还要接收群内 @，再按需开通 `im:message.group_at_msg:readonly`。

   ![单聊测试实际使用的两项租户权限及 Added 状态](../assets/im/feishu/bot/direct-message-scopes.png)

## 2. 登录 CLI 并订阅消息

1. 在**凭证与基础信息**中找到该应用的 App ID 和 App Secret。在本机设置下列变量，不要把密钥放进聊天或截图。Verification Token 和 Encrypt Key 不能代替 App Secret。

   ```bash
   DCL_IM_FEISHU_APP_SECRET="$FEISHU_APP_SECRET" dcl im login feishu --app-id "$FEISHU_APP_ID" --name "研发飞书"
   dcl im run
   ```

   PowerShell 登录命令：先设 `$env:DCL_IM_FEISHU_APP_SECRET = $env:FEISHU_APP_SECRET`，再运行 `dcl im login feishu --app-id "$env:FEISHU_APP_ID" --name "研发飞书"`。

   `login` 验证凭证后才保存账号。若返回 `10014: app secret invalid`，核对 App ID 和 App Secret 是否来自同一个国内飞书应用；登录失败不会覆盖已有账号。

   同一个数据目录只运行一个监听。如果已有监听，新增飞书账号或更换凭据后需要重启原进程，不要再开第二个。前台运行时用 Ctrl+C 停止旧进程再启动。若已有 Linux 用户服务 `dcl-im.service`，先确认其他渠道没有任务在处理，再执行 `systemctl --user restart dcl-im.service`，不用另跑 `dcl im run`。

2. 在 **Events & Callbacks → Event Configuration（事件配置）** 编辑 **Subscription mode**，选择 **Receive events through persistent connection（使用长连接接收事件）** 并保存。再点 **Add Events**，在 **Tenant Token-Based Subscription** 下搜索 `im.message.receive_v1`，勾选 **Message received** 后点 **Add**。回到列表，确认该事件显示 **Tenant token**。只开通权限而不订阅事件，机器人不会收到单聊消息。

   ![飞书事件配置：长连接、接收消息事件和已开通的单聊权限](../assets/im/feishu/bot/message-event.png)

3. 在 **Version Management & Release（版本管理与发布）** 创建版本。仅供个人测试时，在 **Availability → Edit** 中选 **Some members**，核对只选中了测试账号，不选 **All members**，保持外部群和外部单聊关闭。保存后点 **Publish**。如需审批，等待版本状态变为 **Released** 再测试。

   ![飞书版本详情显示 Released](../assets/im/feishu/bot/version-released.png)

## 3. 验证私聊收发和 Markdown 回复

1. 在**国内飞书客户端**搜索应用名称，打开标记为 **BOT** 的结果，核对聊天标题后**新发**一条 `/help`。下图是飞书网页版实际收到的普通文本回复。收到命令列表说明入站消息和机器人回复都已打通，不依赖模型。仅在 `dcl im` 里看到账号不能替代这一步。

   ![机器人单聊中实际收到的 /help 回复，列出了 /new、/list 和 /workspace 等命令](../assets/im/feishu/bot/help-reply.png)

2. 再发「用粗体写『飞书格式验证』，列两个无序列表项，最后在代码块里写 `print(42)`」。下图是飞书网页版实际收到的 Markdown 卡片：标题加粗、两项各有项目符号，代码在独立的代码块中。CLI 等模型生成完再发送卡片；长回答可能分段。工具审批仍按文本提示回复。

   ![飞书私聊中的模型回复卡片：粗体、两个列表项和 print(42) 代码块](../assets/im/feishu/bot/markdown-reply.png)

3. `/help` 也不回：检查监听终端的连接或发送错误、收发权限、已发布的事件订阅及测试用户可用范围。如果 `/help` 正常而普通消息不回，优先检查监听终端使用的模型配置和错误信息。

## 4. 主动推送与断开连接

### 找到正确的收件人 {#recipient}

在支持 [ImNotify](./im.md#_5-用-imnotify-主动推送) 的会话里，让模型「只列出国内飞书机器人和已知会话，先不要发」。下面是工具参数，不是终端命令：

```json
{ "action": "list_targets", "channel": "feishu" }
```

在 `connected_accounts` 核对发送机器人的 `account_id`（App ID），再在 `recipients` 里找同渠道、同账号的 `chat_id`。机器人备注不是收件人姓名，只有一个会话也可能是群聊。可以在[飞书网页版](https://www.feishu.cn/next/messenger)核对 **BOT** 单聊标题，新发 `/help` 并确认收到新的命令列表，再对比目标列表。仍无法区分时，先确认收件人，不要试发猜测。

`reply_only: true` 表示只记录过机器人回复，例如只发过 `/help`，没有建立模型会话或记录回复令牌。此时必须填写 `chat_id`。旧版可能要等正常对话建立会话后才能列出目标。主动推送不能替代 `/help` 的收发验证。

### 发送文字和附件 {#attachments}

替换下面的占位 ID 和本地文件路径。只发文字时去掉 `file_path`，只发文件时去掉 `text`。

```json
{
  "action": "send",
  "channel": "feishu",
  "account_id": "cli_xxxxxxxx",
  "chat_id": "oc_xxxxxxxx",
  "file_path": "./report.txt",
  "text": "构建完成，报告见附件。"
}
```

支持飞书附件的版本每次发送一个非空本地文件，最大 30 MiB。文件和文字同时提供时，先发附件，再单独发说明；`message_id` 对应附件。`sent` 是平台回执，不是已读。第一次用小文件测试，核对下载内容。旧版可能只发说明；若明确提示说明失败而文件已发，只补发说明。

| 本地文件 | 飞书单聊中的显示形式 |
| --- | --- |
| JPEG、PNG、WebP、GIF、TIFF、BMP、ICO，不超过 10 MiB | 图片 |
| `.opus` | 语音 |
| `.mp4` | 视频，自动附带通用封面 |
| 其他文件，包括 MP3、文档、压缩包和超过 10 MiB 的图片 | 可下载的文件，不自动转码 |

语音能播放却显示 `0:00` 时，先检查原件和发送端版本。飞书需要上传时另传毫秒时长。支持时长的版本从 Ogg Opus 和常规 MP4 文件中读取；无法识别时仍上传原文件。视频有回执却显示不支持时，检查发送端是否同时上传了封面。不要只凭回执重复发送。

### 文字能发，附件上传失败 {#attachment-permissions}

如果错误 `99991672` 列出 `im:resource:upload` 或 `im:resource`，在**发送机器人的应用**里打开 **Permissions & Scopes → Tenant token scopes**，不是个人云盘权限。

1. 优先选择仅上传权限 `im:resource:upload`。若搜索 `im:resource` 只看到 **Read and upload images or other files**，核对关联的 **Upload file** 和 **Upload image**。此权限同时允许读取，确认可以授予后再添加。
2. 刷新页面。如果权限为 **Added** 且显示 **The current changes have been published**，可以直接测试小文件，无需为此再建版本。若仍有未发布的更改，保持原有可用范围，按第 2 节发布后再验证。

### 断开指定账号

Desktop / `dc-server` 的回调入口是 `POST /api/im/webhook/feishu`，不会转发给独立运行的 CLI。用 `dcl im disconnect feishu --account "账号ID"` 断开单个账号，省略 `--account` 会移除全部飞书账号。
