# 接入 Lark

国际 Lark（`open.larksuite.com`）使用 `lark` 渠道。CLI 通过 `dcl im run` 主动建立长连接，在原会话中接收和回复消息，不需要公网回调地址。国内用户请看[接入飞书](./im-feishu.md)。

## 1. 在 Lark 开放平台创建应用

1. 打开 [Lark Developer](https://open.larksuite.com/)，进入 **Developer Console**，点击 **Create Custom App（创建企业自建应用）**。

   ![Developer Console 应用列表](../assets/im/lark/bot/01.png)

2. 在 **应用能力** 中启用 **机器人**。
3. 在 **权限管理** 中开通所需权限：
   - `im:message` / `im:message:send_as_bot`（收发消息）
   - `im:message.p2p_msg:readonly`（接收单聊消息）
   - `im:message.group_at_msg:readonly`（接收群聊 @ 机器人消息）

   ![权限管理中开通消息收发权限](../assets/im/lark/bot/02.png)

4. 在同一应用的 **凭证与基础信息** 页面查看 **App ID**（`cli_...`）与当前 **App Secret**。不要使用 Verification Token 或 Encrypt Key 代替 App Secret。

   ![凭证与基础信息中的 App ID 与 App Secret](../assets/im/lark/bot/03.png)

5. 按下节的命令登录并保持 `dcl im run` 运行。在 **事件与回调（Events & Callbacks）→ 事件配置（Event Configuration）** 中选择 **使用长连接接收事件（Receive events through persistent connection）**，然后保存。如果控制台提示未建立长连接，先检查监听终端的连接状态。

   ![事件与回调：使用长连接接收事件](../assets/im/lark/bot/06.png)

6. 在同一页查看 **Events added（已添加事件）**。如果列表为空，即使长连接已建立、消息权限已开通，Lark 也不会推送聊天消息。点击 **Add Events**。

   ![长连接已配置，但已添加事件列表为空；右侧是 Add Events 按钮](../assets/im/lark/bot/event-list-empty.png)

7. 搜索完整事件 ID `im.message.receive_v1`。在 **Tenant Token-Based Subscription（租户令牌订阅）** 下勾选 **Message received（接收消息）**，再点击弹窗右下角的 **Add**。

   ![按事件 ID 搜索，勾选唯一的 Message received 事件后点击 Add](../assets/im/lark/bot/event-select-message.png)

8. 回到 **Events added**，确认列表里有 `im.message.receive_v1`，订阅类型为 **Tenant token**。单聊测试还应看到 **Get direct messages sent to bot** 标为 **Added**。这一步只确认订阅已保存，还没有发布。

   ![添加后的事件列表：Message received、Tenant token 和已开通的消息权限](../assets/im/lark/bot/event-message-added.png)

9. 点击 **Create Version**，或进入 **版本管理与发布（Version Management & Release）** 创建版本。填写版本号和更新说明，确认现有可用范围包含测试用户；仅添加事件不需要扩大可用范围。

   ![版本管理与发布：填写版本号与更新说明](../assets/im/lark/bot/04.png)

10. 保存新版本并点击 **Submit for release（申请线上发布）**。如需审批，等版本详情显示 **Released** 再测试。重新打开事件配置页，应同时看到 **The current changes have been published** 和 `im.message.receive_v1`。保持监听运行，向机器人单聊**新发**一条 `/help`；收到命令列表才说明实际收发成功。

    ![确认提交发布申请](../assets/im/lark/bot/05.png)

    ![版本详情显示 Released，更新说明记录了新增的接收消息订阅](../assets/im/lark/bot/event-version-released.png)

## 2. 配置账号

在本机设置此 Lark 应用的凭证；不要把密钥发到聊天中。

```bash
DCL_IM_LARK_APP_SECRET="$LARK_APP_SECRET" dcl im login lark --app-id "$LARK_APP_ID" --name "Global Lark"
```

PowerShell：先设 `$env:DCL_IM_LARK_APP_SECRET = $env:LARK_APP_SECRET`，再运行 `dcl im login lark --app-id "$env:LARK_APP_ID" --name "Global Lark"`。

`login` 会向所选平台请求 `tenant_access_token`，成功后才保存账号，并按 CLI 配置的界面语言提示运行 `dcl im run`。如果返回 `10014: app secret invalid`，请核对所选平台、App ID 与当前 App Secret，再重新登录。失败不会覆盖已有账号；此时提示的 `dcl im run` 仍可用于监听已经配置的账号，不会让被拒绝的凭证生效。`dcl im` 只列出已保存的账号，不代表已连接或已订阅消息。

## 3. 接收事件与主动推送

1. 在终端运行 `dcl im run` 并保持运行。若刚新增账号或更换凭证，先用 Ctrl+C 停止旧进程，再启动。`configured=[…]` 只表示读取到了配置，不代表平台已经连接。
2. **先在机器人单聊中发送 `/help`**。收到命令列表说明收消息和发回复两条路径都通了，这一步不需要模型。再发「你好」验证模型回复。群聊默认需要 @ 机器人。
3. 如果 `/help` 也没回，先检查监听终端有无连接或发送错误，再检查开放平台中的长连接、`im.message.receive_v1` 订阅、收发权限和已发布版本。如果只有普通消息不回，优先检查 `dcl im run` 使用的模型配置和终端错误。

- **Webhook 回调入口**（仅 Desktop / `dc-server`；不转发给单独运行的 CLI）：
  - Lark：`POST http://<host>:<port>/api/im/webhook/lark`
- **主动推送**：在可使用 [ImNotify](./im.md#_5-用-imnotify-主动推送) 的会话中，向指定 `chat_id` 推送消息：
  ```json
  {
    "action": "send",
    "channel": "lark",
    "chat_id": "oc_xxxxxxxx",
    "text": "CI 构建完成，全部测试通过。"
  }
  ```

## 4. 能力与特性

- `dcl im run` 收到问题后先回一句短消息，等模型生成完毕后，把最终回答作为 Markdown 消息卡片发到原会话，不逐字更新。可以让机器人「用粗体、列表和一个代码块介绍 Markdown」来检查效果；`/help`、错误提示和主动通知仍是普通文本。
- 长回答会分段发送。代码块放不下一张卡片时，会在下一张卡片中继续；如果配置的单段字数连代码围栏也容不下，则按纯文本分段保留源码。
- CLI 的工具审批使用文本提示，请按收到的提示回复，而不是等待卡片按钮。

## 5. 断开连接

```bash
dcl im disconnect lark --account "账号ID"
```

省略 `--account` 会移除全部 Lark 账号。
