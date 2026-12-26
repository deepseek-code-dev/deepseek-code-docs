# 接入 QQ

DeepSeek Code 内置 QQ 渠道，对接 QQ 开放平台的机器人。用手机 QQ 扫一次码即可创建并绑定一个属于你的 QQ 机器人，`dcl im run` 主动连接 QQ 的消息网关，**不需要公网 IP 或回调地址**。

在 `dcl` 交互界面输入 `/im qq` 可随时查看下面的步骤摘要。

## 1. 扫码绑定机器人

```bash
dcl im login qq
dcl im login qq --name "我的 QQ 助手"
```

两条命令选一条。终端会显示二维码，下方附有同一个链接（终端显示不了二维码时，可在自己的手机 QQ 中打开）。用**手机 QQ** 扫码，按页面提示确认后，机器人自动创建并绑定到扫码的 QQ 号，凭据保存在本机，之后无需再扫。二维码过期会自动刷新，最多生成 4 次，整个绑定流程限时 8 分钟，按 Ctrl+C 可取消。

已经在 [QQ 开放平台](https://q.qq.com) 创建过机器人时，不必重新扫码。先用凭据管理器将 AppSecret 注入环境变量 `DCL_IM_QQ_APP_SECRET`，再指定 AppID。不要把密钥写在命令行参数里。

```bash
dcl im login qq --app-id "机器人AppID"
```

只有指定 `--app-id` 时才读取该环境变量。两种方式都会先向 QQ 换取一次访问令牌，验证通过才保存账号。

## 2. 启动监听并验证

```bash
dcl im run
```

1. 在手机 QQ 里打开机器人的私聊（扫码绑定后通常会出现在消息列表；也可以在机器人资料页点「发消息」），发送 `/help`。收到指令列表说明收发已打通，这一步不依赖模型。
2. 再发一个普通问题，等待回答。QQ 不支持编辑已发出的消息，机器人在生成完成后发送回答，以 Markdown 显示。
3. 在群里使用：把机器人加入群聊，发消息时 @ 它。机器人只响应 @ 它的群消息。

私聊（`C2C`）和群聊 @ 机器人（`GROUP_AT`）时可一次发送多个附件，说明可省略。只有 QQ 网关实际提供可用的官方 CDN 地址，监听才能下载对应附件。见[接收限制与文件位置](./im.md#inbound)。

## 回复格式与次数限制

回答以 Markdown 显示：粗体、列表、代码块都会按格式渲染；长回答会在段落或代码块边界拆成几条。若机器人没有 Markdown 权限，同样的内容自动改为纯文本发送。

QQ 的机器人以「被动回复」方式回答：在收到消息后的 60 分钟内，每条私聊消息最多回复 4 条，每条[群聊 @ 消息](https://bot.q.qq.com/wiki/develop/api-v2/autogen/api/v2_groups_group_openid_messages.post.html)最多回复 5 条。回答较长时，超出的部分会暂存。你在同一私聊再发一条消息（例如「继续」），或在同一群里再次 @ 机器人后，它会尝试补发。

工具审批以编号文本显示，回复 `1`、`2` 或 `3` 即可。

## 主动推送与断开

### 核对收件人 {#send}

下面是 [ImNotify 工具参数](./im.md#_5-用-imnotify-主动推送)，不是终端命令。先用 `{"action":"list_targets","channel":"qq"}` 核对机器人 `account_id`（AppID）和同一账号下的 `recipients`。找不到本人私聊时，先在监听开启的情况下私聊机器人发 `/help`，再查一次。

私聊的 `chat_id` 为 `user:<openid>`，群聊为 `group:<group_openid>`。不要填普通 QQ 号、群号、昵称或其他机器人的 OpenID。QQ 不支持 `thread_id`。只有扫码绑定且保存了绑定人 OpenID 的账号，省略 `chat_id` 才会默认发给绑定人。建议始终明确指定目标：

```json
{
  "action": "send",
  "channel": "qq",
  "account_id": "机器人AppID",
  "chat_id": "user:已核实的OpenID",
  "text": "构建完成。"
}
```

### 发送附件与补发 {#attachments}

在 `dcl im --json` 中确认 QQ 的 `supports_media_send` 为 `true`。每次传一个非空的本地普通文件，相对路径从当前工作目录解析。**说明文字会单独占一条消息**：先发附件，取得消息回执后再发说明。只发文件时省略 `text`。

```json
{
  "action": "send",
  "channel": "qq",
  "account_id": "机器人AppID",
  "chat_id": "user:已核实的OpenID",
  "file_path": "./report.zip",
  "text": "测试报告"
}
```

| 文件扩展名 | 发送方式 | 本地分类上限 |
|---|---|---|
| JPG、JPEG、PNG、GIF、WebP、BMP | 图片 | 20 MiB |
| MP4 | 视频 | 30 MiB |
| SILK、MP3、WAV、OGG | 音频 | 20 MiB |
| 其他格式或超过上述分类上限 | 普通文件 | 200 MiB |

超过 3 MiB 会自动[分片上传](https://bot.q.qq.com/wiki/develop/api-v2/server-inter/message/rich-media.html)，超过 200 MiB 本地拒绝发送。机器人不转码，实际能否发送、预览或播放还取决于 QQ 的权限和格式要求。

- `sent`：QQ 已受理，`message_id` 对应附件消息，不代表已读。若报 `file already sent`，附件已有回执，只有说明未确认，请先查看聊天，不要再发一遍附件。
- `queued`：尚未送达。主动消息额度受限时，保持监听运行，让收件人在同一私聊发消息或在原群 @ 机器人。队列保存的是文件路径，不是副本；补发前不要移动、修改或删除文件。文件缺失时不会只发说明。每个数据目录最多保留 20 条待发通知，超过 24 小时失效。
- 上传被拒时检查文件、机器人权限和目标 OpenID；超时或缺少回执时先核对收件端，不能把上传成功当作已送达，也不要直接重试。

### 断开一个账号 {#disconnect}

不再使用时断开一个账号（省略 `--account` 会移除全部 QQ 账号）：

```bash
dcl im disconnect qq --account "账号ID"
```
