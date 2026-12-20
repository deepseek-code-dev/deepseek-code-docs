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

   `login` 验证凭证后才保存账号。若返回 `10014: app secret invalid`，核对 App ID 和 App Secret 是否来自同一个国内飞书应用；登录失败不会覆盖已有账号。若新增账号前已有监听进程，用 Ctrl+C 停止旧进程再启动，保持监听终端运行。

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

`ImNotify` 可向已知会话主动推送文本。主动推送和用户发消息给机器人方向相反，不能用推送成功代替私聊测试。

```json
{ "action": "send", "channel": "feishu", "chat_id": "oc_xxxxxxxx", "text": "构建完成。" }
```

Desktop / `dc-server` 的回调入口是 `POST /api/im/webhook/feishu`，不会转发给独立运行的 CLI。用 `dcl im disconnect feishu --account "账号ID"` 断开单个账号，省略 `--account` 会移除全部飞书账号。
