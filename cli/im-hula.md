# 接入 HuLa

如果你的 HuLa 使用支持机器人接口的 `tio-chat-server`，可以让 `dcl im run` 轮询新消息，在私聊或授权群里操作项目。运行 `dcl` 的机器只需能访问 HuLa 服务器，不需要公网回调地址。交互界面输入 `/im hula` 也能查看接入步骤。

**只有创建机器人账号的人能向它发指令。** 在群中，其他成员不能指挥机器人，但能看到它的回复。涉及代码、路径、日志和工具审批时，建议先用私聊。

## 登录机器人

1. 在 HuLa 的设置中创建机器人，保存只显示一次的机器人令牌。不要使用个人账号的登录令牌或群通知 Webhook。
2. 在运行 `dcl` 的终端中设置环境变量 `DCL_IM_HULA_TOKEN`。下面的示例会隐藏输入，不把令牌写进命令历史。将 `https://chat.example.org` 换成你的服务器地址，只写协议、主机名和可选端口，不附加 `/api` 或其他路径。

::: code-group

```bash [Bash]
read -rsp 'HuLa bot token: ' DCL_IM_HULA_TOKEN
printf '\n'
export DCL_IM_HULA_TOKEN
dcl im login hula --server https://chat.example.org
unset DCL_IM_HULA_TOKEN
```

```powershell [PowerShell 7]
$env:DCL_IM_HULA_TOKEN = Read-Host 'HuLa bot token' -MaskInput
try {
  dcl im login hula --server https://chat.example.org
} finally {
  Remove-Item Env:DCL_IM_HULA_TOKEN
}
```

:::

3. 确认登录成功。在准备作为工作区的目录里查看账号并启动监听：

```bash
dcl im
dcl im run
```

登录会保存账号和令牌，清除临时环境变量不会登出。请保护好[本机 IM 状态文件](./im.md#限制谁能使用机器人)。已有监听进程会自动加载新增的 HuLa 账号，不必再开一个。按 `Ctrl+C` 会停止当前前台监听的所有渠道。

## 先私聊，再在群里使用

1. **登录后**用创建者账号私聊机器人，发 `/help`。首次绑定会跳过之前的消息。能收到命令列表，说明收发正常，不需要模型参与。
2. 发 `/current` 查看会话和工作区。确认后发一个普通问题，例如“只回复 OK”。要执行命令或修改文件时，先核对[权限模式和审批选项](./im.md#_3-聊天指令与工具审批)。
3. 需要群聊时，在 HuLa 中为机器人授权该群。用创建者账号在群里 `@` 机器人或回复它的消息。普通群消息和其他成员发来的指令会被忽略。关闭通用的群聊提及要求也不能放开创建者限制。

## 主动发一条通知

先让模型通过 [ImNotify](./im.md#_5-用-imnotify-主动推送) **只列出目标，不发送**。以下是工具参数，不是终端命令：

```json
{"action":"list_targets","channel":"hula"}
```

在 `recipients` 里找到目标，`Owner DM` 表示创建者私聊。核对同一条记录里的 `account_id`（机器人 ID）和 `chat_id`（房间 ID）。**不能把创建者的用户 ID 当成房间 ID**。确认收件人和内容后再发送：

```json
{
  "action": "send",
  "channel": "hula",
  "account_id": "机器人ID",
  "chat_id": "房间ID",
  "text": "测试已通过。"
}
```

HuLa 只支持文字，不支持附件、话题或交互按钮。命令和模型的长回复会分条发送；单次主动通知最多 1024 个字符，超长会在发送前被拒绝，请先缩短内容。

## 没有收到回复时

- **地址无效或收到 404**：除 `localhost`、`127.0.0.1` 和 `[::1]` 外必须用 HTTPS。确认反向代理在该地址提供 `/api/im/anyUser/bot/` 下的 `getMe`、`getUpdates`、`sendMessage` 接口，不能依赖重定向。
- **收到 401**：确认使用机器人令牌。更换令牌后，重新设置环境变量并登录同一个机器人。
- **私聊正常，群里没反应**：先核对发言账号、群授权和提及方式，再检查本机 `allowed_senders` 是否允许创建者。`dcl im` 列出账号不代表监听在线。
- **账号 ID 已绑定其他服务器或创建者**：不同自建站点可能使用相同的机器人 ID。不要直接覆盖已有绑定，给另一台服务器使用[独立数据目录](./data-directory.md)。
