# IM 渠道接入与测试指南

用 `dcl im login` 在本机保存机器人账号，用 `dcl im run` 监听消息。先在私聊里测试收发，再让模型处理任务。只想从 Desktop 发一条测试消息？请看[扩展 → IM 接入](../desktop/advanced/im.md)，面板里的手动连接与这里的内置渠道不是同一套配置。

## 1. 用微信验证收发

在准备用作工作区的项目目录运行以下命令。用手机微信扫码确认，保持最后一个命令运行：

```bash
dcl im login wechat
dcl im
dcl im run
```

1. 在手机上给机器人发 `/help`。收到命令列表说明能收发消息，这一步不需要模型回答。
2. 发 `/current` 查看绑定。发一个普通问题验证模型；还没有绑定时会自动创建会话。检查工作区后再交给它项目任务。
3. 按 Ctrl+C 停止前台监听，保留登录。第二个账号、回复窗口、扫码排障见[接入微信](./im-wechat.md)。不要让多个程序同时轮询同一个机器人。

`dcl im` 列出已保存的账号，不证明在线。`dcl im --json` 或 `dcl im status --json` 还会列出状态文件、渠道能力和隔离开关。交互界面的 `/im`、`/im qq` 等只显示状态或接入步骤，`/im slack manifest` 打印应用清单。

## 2. 管理监听进程与访问范围

`dcl im run` 可以先启动再登录。微信、Telegram、Slack、QQ、[HuLa](./im-hula.md) 正常时约每 2 秒检查一次账号变化，连接还需要时间。飞书、Lark 新增账号后重启监听。

```bash
dcl im run --workspace "/path/to/project" --model "模型 ID"
```

Windows 可将路径换为 `"D:\projects\demo"`。`--workspace` 把指定的已有目录保存为新会话的全局默认工作区，覆盖 `settings.default_workspace`。省略时沿用已保存的目录，没有才用当前目录。账号单独设置的工作区优先，已绑定的会话不会搬迁。要切换当前聊天的工作区，用下文的 `/workspace`。

在另一个终端执行 `dcl im restart` 可停止旧监听并在前台重启。也接受 `--workspace` 和 `--model`，省略时优先沿用上次的启动参数；`dcl im restart --detach`（`-d`）在后台启动后返回。重启会影响这个进程监听的所有账号。

### 限制谁能使用机器人

只有使用同一[数据目录](./data-directory.md)的 CLI、Desktop 和 `dc-server` 才共享内置渠道的 `state/im/state.json`。它含凭据，Unix 上写入权限为 `0600`，不要展示或提交文件。需要手动调整时先停止使用这份状态的进程，备份并只合并 `settings` 中的相应字段，不要替换整份文件。

```json
{
  "settings": {
    "allowed_senders": { "telegram": ["允许的发送者 ID"] },
    "group_require_mention": true,
    "strict_account_isolation": true,
    "account_policies": {
      "telegram:账号ID": {
        "default_workspace": "/path/to/project",
        "allowed_workspace_roots": ["/path/to/project"]
      }
    }
  }
}
```

- `allowed_senders` 按**渠道**匹配发送者 ID。缺项或空列表表示不额外限制，不能放宽渠道本身的规则。例如 HuLa 只处理创建者的消息。群聊默认还检查渠道是否把消息标记为提及机器人。开放给他人前先限制平台可用范围和发送者。
- `strict_account_isolation` 默认开启。`/list` 和 `/switch` 按**渠道和机器人账号**区分归属，不按发消息的人区分。同一机器人的多个使用者不是独立租户。`/resume` 还可访问没有 IM 归属的本地会话，不能用它隔离本机资料。
- `account_policies` 按 `渠道:账号ID` 设置。账号默认工作区优先于全局值。非空的 `allowed_workspace_roots` 限制 `/workspace` 选择范围，不是工具沙箱，也不限制 `/resume`。需要互不信任的用户隔离时，不要共用监听环境。

## 3. 聊天指令与工具审批

以下命令发给机器人，不是在终端执行。Slack 等平台的发送方式见各渠道说明。

| 指令 | 作用 |
|---|---|
| `/help`、`/start` | 查看命令 |
| `/current`、`/status` | 查看当前绑定和工作区 |
| `/new [标题]` | 新建并切换会话 |
| `/list`、`/switch <编号、ID 前缀或标题片段>` | 列出会话，选一个唯一匹配的会话 |
| `/resume`、`/resume all` | 列出可恢复的历史会话；`all` 或 `--all` 跨工作区。再发 `/resume 编号` 或 `/resume 会话ID` |
| `/model [编号或关键字]` | 查看或切换模型。每页 20 个，`/model page 2` 翻页；`/model 关键字` 搜索，只有一个匹配时直接切换。编号在翻页和搜索时不变 |
| `/effort [档位]` | 查看或设置 `default`、`off`、`low`、`medium`、`high`、`xhigh`、`max` |
| `/permissions [模式]` | 查看或设置**当前会话**的[权限模式](./permissions.md)：`ask`、`accept-edits`、`plan`、`auto`、`dont-ask`、`bypass`。会保存，不影响其他会话 |
| `/mode [ID]` | 查看或切换当前**工作区**的模式（决定可用的工具、MCP 和技能），不是权限模式 |
| `/skills [名称] [状态]` | 查看、搜索或设置技能：`off`、`user`、`name-only`、`user-only`、`always` |
| `/mcp [名称] [状态]` | 查看或设置 MCP 服务器：`off`、`user`、`on-demand`、`user-only`；`/mcp 名称 reconnect` 重新连接 |
| `/tools [名称] [状态]` | 查看、搜索或设置内置工具：`on`、`resident`、`on-demand`、`off` |
| `/workspace [绝对路径]`、`/ws` | 不带参数查看；指定路径会在该目录新建会话。解析后必须是现有目录，不能是文件系统根目录 |
| `/compact` | 压缩上下文 |
| `/cancel`、`/stop` | 中断当前生成 |
| `/restart [--continue]` | 重启 `dcl im run`，加 `--continue` 请求重启后继续当前会话；其他宿主不一定支持 |

`/skills`、`/mcp`、`/tools` 的修改和终端面板写入同一份设置，**对所有会话生效**。列表每页 20 个，末尾加 `page 2` 翻页。指令多打、少打或打错一个字母时，机器人会提示正确的指令，不会把它发给模型。

发普通问题后，机器人先随机回一句「思考中…」「处理中…」之类的短消息，处理完再发正式回答；上一个问题还没答完时回「已排队」。指令直接返回结果，没有这句。微信和 QQ 限制每次能回复的条数，短消息占用其中一条。

**后台任务完成后会主动通知**：机器人启动的后台命令、监控或子 Agent 结束时，会在原聊天发一行结果，再让模型接着处理。检查间隔约 2 秒；会话 10 分钟没有新回合后，间隔约 30 秒，24 小时后停止检查。同一会话正在终端中打开时，结果只在终端处理。微信、QQ 等限制回复条数的渠道省略这行通知，只发模型的回答；当时发不出去的内容，等你下次发消息时补发。重启监听后，要先在该会话发一条消息才会继续检查。

机器人指令结果和提示跟随 `dcl` 的界面语言；在 `/config` 修改后重启监听生效。未设置时跟随系统语言。

新会话使用 [Auto 权限模式](./permissions.md)，用 `/permissions` 修改。Auto 没有配置分类器，或分类器无法判断时，会在聊天里请你审批。`bypass` 会让此聊天中能给机器人发消息的人不经审批使用工具，多人群里不要选。10 分钟内没有回复的审批作废，那次工具调用不执行，模型会告诉你哪一步在等你，发消息即可继续；等待审批时仍可发送 `/cancel` 等指令。Telegram 和 Slack 支持原生按钮；微信、飞书、Lark、QQ、HuLa 按编号回复：

- `1`、`y`、`允许`：只允许这一次。
- `2`、`n`、`拒绝`：拒绝这一次。
- `3`、`all`、`始终允许`：在当前监听进程内，自动批准**同一会话**之后交给 IM 的所有工具审批，不限当前工具。不要在多人共用的会话里轻易选择。用 `/permissions` 重新设置模式即可取消。

## 4. 配置其他内置渠道 {#_4-配置其他内置渠道-飞书-lark-钉钉-telegram-slack-qq}

- [国内飞书](./im-feishu.md)和[国际 Lark](./im-lark.md)：各用自己的应用凭证，CLI 使用长连接，需发布事件订阅。
- [钉钉](./im-dingtalk.md)：企业内部机器人可向指定员工或群推送文字和附件；自定义 Webhook 只能向固定群发文字。`dcl im run` 不建立钉钉入站长连接。
- [Telegram](./im-telegram.md)：Bot API 长轮询，支持收发附件和接收相册。
- [Slack](./im-slack.md)：Socket Mode，无需公网回调地址。接收文件需要 `files:read`，发送需要 `files:write`。
- [QQ](./im-qq.md)：扫码或应用凭证连接消息网关，支持私聊和群聊附件，无需公网回调地址。
- [HuLa](./im-hula.md)：轮询自建 `tio-chat-server` 的机器人接口。只处理创建者私聊、授权群内的提及或回复，仅支持文字。

凭据不必写在命令行参数里：登录命令会读取本渠道自己的环境变量。写成参数时，其他本机进程可能看到它。

| 渠道 | 环境变量 | 对应参数 |
|---|---|---|
| Lark | `DCL_IM_LARK_APP_SECRET` | `--app-secret` |
| 飞书 | `DCL_IM_FEISHU_APP_SECRET` | `--app-secret` |
| 钉钉 | `DCL_IM_DINGTALK_APP_SECRET` | `--app-secret` |
| QQ（应用凭证登录） | `DCL_IM_QQ_APP_SECRET` | `--app-secret` |
| Telegram | `DCL_IM_TELEGRAM_TOKEN` | `--token` |
| Slack | `DCL_IM_SLACK_TOKEN`、`DCL_IM_SLACK_APP_TOKEN` | `--token`、`--app-token` |
| HuLa | `DCL_IM_HULA_TOKEN` | `--token`，另外用 `--server` 指定服务器地址 |

`dcl im rename 渠道 账号ID "备注"` 修改显示名；`dcl im disconnect 渠道 --account 账号ID` 移除一个登录，**省略 `--account` 会移除该渠道全部账号**。

### 用 Telegram、Slack、QQ 接收附件 {#inbound}

运行 `dcl im run` 后，可以一次发一个或多个附件，说明文字可省略。监听先检查 `allowed_senders` 和群聊提及要求，再下载附件，不跟随重定向。每批只处理前 10 个，单件最多 20 MiB，合计最多 50 MiB。超限或下载失败会提示。随附文字会保留，即使以 `/` 开头也不作为指令执行。

附件保存到 `<数据目录>/cache/tool-outputs/im-inbound`。下载成功不代表模型能识别内容：

- 图片按模型视觉能力、可用的 OCR 和输入预算处理。
- 音频由支持原生音频的模型处理，或用 `dcl voice-config` 配置的[本地模型或远程服务](./voice.md)转写，否则只提供本地路径。
- 视频和其他文件提供本地路径。

## 5. 用 ImNotify 主动推送

在允许加载 [ImNotify](./tools.md) 的会话里，先让模型「只列出可通知的账号，先不要发」。对应工具参数为 `{"action":"list_targets"}`。它列出已保存的账号和已知收件人。可传 `channel` 和 `account_id` 缩小范围；如果旧版返回了所有渠道，仍要逐项核对。微信的 `has_reply_window` 只表示本地记录了上下文令牌，不保证剩余额度。确认渠道、账号和收件人后再发送。以下是工具参数，不是聊天指令：

```json
{
  "action": "send",
  "channel": "wechat",
  "account_id": "机器人账号ID",
  "chat_id": "接收人ID",
  "text": "构建已完成，产物见附件。",
  "file_path": "./report.md"
}
```

建议明确填写 `channel`、`account_id` 和 `chat_id`。微信、扫码绑定的 QQ 有绑定用户信息时可以省略 `chat_id`。向话题发送时，使用同一账号、同一会话返回的 `thread_id`，不要把话题 ID 当作会话 ID。只在工具和渠道都支持话题时使用此参数。

如果目标标有 `reply_only: true`，说明只记录过机器人回复，例如响应了 `/help`。这不代表已建立模型会话，也不代表有可用的回复额度。向这样的飞书或 Lark 会话发送时必须指定 `chat_id`。

`file_path` 指向一个本地文件，相对路径从工作目录解析。先检查渠道是否支持发送附件，并核对文件和收件人。文字能发但文件上传被拒时，按平台检查：

- [国内飞书附件权限](./im-feishu.md#attachment-permissions)、[国际 Lark 附件权限](./im-lark.md#attachment-permissions)、[钉钉机器人的附件限制](./im-dingtalk.md#attachments)。
- [Telegram 附件格式和说明长度](./im-telegram.md#attachments)、[Slack 文件权限和重新授权](./im-slack.md#attachments)、[QQ 附件大小和待发队列](./im-qq.md#attachments)。

| 返回状态 | 下一步 |
|---|---|
| `ambiguous_target` | 尚未发送。根据候选列表明确渠道、账号或会话，不能按显示名猜测。 |
| `sent` | 核对目标和 `message_id`，这是发送回执，不是已读回执。 |
| `queued` | 回复窗口已关闭，通知已入队，收到对应聊天的新消息时再尝试。不要重复发送。 |

其他发送错误不会自动入队。若超时或结果不明确，先核实是否已收到再决定是否重发。

## 6. Desktop 与 dc-server 接口

Desktop 的**扩展 → IM 接入 → 微信 → 扫码连接**使用 iLink，不是企业微信 Webhook。Desktop 和 `dc-server` 会尝试启动已保存账号的渠道。通过[服务器](../desktop/guide/web-and-mobile.md)调用接口时需要认证。

| 方法与路径 | 用途 |
|---|---|
| `GET /api/im/channels` | 列出内置渠道的状态和能力 |
| `POST /api/im/channels/{id}/start`、`stop`、`disconnect` | 启动、停止、断开（替换最后一段） |
| `POST /api/im/channels/{id}/login/start` | 开始微信或 QQ 扫码，读取 `session_id` 和 `auth_state` |
| `GET /api/im/channels/{id}/login/status` | 查看 `auth_state.state`，例如 `qr_ready`、`qr_scanned`、`verify_code_required`、`connected`；二维码在 `auth_state.qr_content`，`qr_svg` 可为空 |
| `POST /api/im/channels/{id}/login/verify` | 提交微信验证码 `{"code":"验证码"}` |
| `POST /api/im/channels/{id}/login/cancel` | 取消扫码 |
| `POST /api/im/notify` | 主动推送，区分 `delivered` 与 `queued` |

`POST /api/im/webhook/{platform}` 只处理飞书、Lark 和钉钉入站事件，不转发给 CLI。返回 `ignored` 表示没有分派。其他平台如 WhatsApp、Discord 可了解[外部适配器 dsh-im](./im-dsh-im.md)。
