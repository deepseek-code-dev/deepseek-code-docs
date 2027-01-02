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

`dcl im run` 可以先启动再登录。微信、Telegram、Slack、[Discord](#discord)、QQ、[HuLa](./im-hula.md) 正常时约每 2 秒检查一次账号变化，连接还需要时间。飞书、Lark 新增账号后重启监听。

```bash
dcl im run --workspace "/path/to/project" --model "模型 ID"
```

Windows 可将路径换为 `"D:\projects\demo"`。`--workspace` 把指定的已有目录保存为新会话的全局默认工作区，覆盖 `settings.default_workspace`。省略时沿用已保存的目录，没有才用当前目录。账号单独设置的工作区优先，已绑定的会话不会搬迁。要切换当前聊天的工作区，用下文的 `/workspace`。

在另一个终端执行 `dcl im restart` 可停止旧监听并在前台重启。也接受 `--workspace` 和 `--model`，省略时优先沿用上次的启动参数；`dcl im restart --detach`（`-d`）在后台启动后返回。重启会影响这个进程监听的所有账号。

### 限制谁能使用机器人

先用 `dcl im allow <渠道> <发送者ID>` 添加允许的用户，再登录机器人。省略 ID 查看名单，移除用户用 `dcl im allow <渠道> --remove <发送者ID>`。名单按渠道共享，不是按机器人或服务器分开。**移除最后一人会解除文字消息的名单限制**，不是禁止所有人使用。Discord 通话则必须显式列出发起人。

只有使用同一[数据目录](./data-directory.md)的 CLI、Desktop 和 `dc-server` 才共享内置渠道的 `state/im/state.json`。它含凭据，Unix 上写入权限为 `0600`，不要展示或提交文件。需要手动调整时先停止使用这份状态的进程，备份并只合并 `settings` 中的相应字段，不要替换整份文件。

```json
{
  "settings": {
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

- `dcl im allow` 管理 `allowed_senders`，不能放宽渠道本身的规则。例如 HuLa 只处理创建者的消息。群聊默认还检查渠道是否把消息标记为提及机器人。
- `strict_account_isolation` 默认开启。`/list` 和 `/switch` 按**渠道和机器人账号**区分归属，不按发消息的人区分。同一机器人的多个使用者不是独立租户。`/resume` 还可访问没有 IM 归属的本地会话，不能用它隔离本机资料。
- `account_policies` 按 `渠道:账号ID` 设置。账号默认工作区优先于全局值。非空的 `allowed_workspace_roots` 限制 `/projects` 选择范围，不是工具沙箱，也不限制 `/resume`。需要互不信任的用户隔离时，不要共用监听环境。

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
| `/projects [编号\|名称\|绝对路径]` | 列出仍存在的工程，最近使用的在前；加编号、名称或绝对路径切换，并在该工程新建会话。之后可用 `/resume` 继续那里以前的会话。临时目录和隐藏目录不列出，但可以用绝对路径切换。旧名称 `/workspace`、`/ws` 仍可用 |
| `/compact` | 压缩上下文 |
| `/cancel`、`/stop` | 中断当前生成 |
| `/restart` | 重启 `dcl im run`；其他宿主不一定支持 |

`/skills`、`/mcp`、`/tools` 的修改和终端面板写入同一份设置，**对所有会话生效**。列表每页 20 个，末尾加 `page 2` 翻页。指令多打、少打或打错一个字母时，机器人会提示正确的指令，不会把它发给模型。

发普通问题后，机器人先随机回一句「思考中…」「处理中…」之类的短消息，处理完再发正式回答；上一个问题还没答完时回「已排队」。指令直接返回结果，没有这句。微信和 QQ 限制每次能回复的条数，短消息占用其中一条。

**后台任务完成后会主动通知**：机器人启动的后台命令、监控或子 Agent 结束时，会在原聊天发一行结果，再让模型接着处理。检查间隔约 2 秒；会话 10 分钟没有新回合后，间隔约 30 秒，24 小时后停止检查。同一会话正在终端中打开时，结果只在终端处理。微信、QQ 等限制回复条数的渠道省略这行通知，只发模型的回答；当时发不出去的内容，等你下次发消息时补发。重启监听后，要先在该会话发一条消息才会继续检查。

机器人指令结果和提示跟随 `dcl` 的界面语言；在 `/config` 修改后重启监听生效。未设置时跟随系统语言。

新会话使用 [Auto 权限模式](./permissions.md)，用 `/permissions` 修改。Auto 没有配置分类器，或分类器无法判断时，会在聊天里请你审批。`bypass` 会让此聊天中能给机器人发消息的人不经审批使用工具，多人群里不要选。10 分钟内没有回复的审批作废，那次工具调用不执行，模型会告诉你哪一步在等你，发消息即可继续；等待审批时仍可发送 `/cancel` 等指令。Telegram、Slack 和 Discord 支持原生按钮；微信、飞书、Lark、QQ、HuLa 按编号回复：

- `1`、`y`、`允许`：只允许这一次。
- `2`、`n`、`拒绝`：拒绝这一次。
- `3`、`all`、`始终允许`：在当前监听进程内，自动批准**同一会话**之后交给 IM 的所有工具审批，不限当前工具。不要在多人共用的会话里轻易选择。用 `/permissions` 重新设置模式即可取消。

## 4. 配置其他内置渠道 {#_4-配置其他内置渠道-飞书-lark-钉钉-telegram-slack-qq}

- [国内飞书](./im-feishu.md)和[国际 Lark](./im-lark.md)：各用自己的应用凭证，CLI 使用长连接，需发布事件订阅。
- [钉钉](./im-dingtalk.md)：企业内部机器人可向指定员工或群推送文字和附件；自定义 Webhook 只能向固定群发文字。`dcl im run` 不建立钉钉入站长连接。
- [Telegram](./im-telegram.md)：Bot API 长轮询，支持收发附件和接收相册。
- [Slack](./im-slack.md)：Socket Mode，无需公网回调地址。接收文件需要 `files:read`，发送需要 `files:write`。
- [Discord](#discord)：通过 Gateway 收发私信、频道提及和线程消息，无需公网回调地址。带 `discord-voice` 的版本还支持[通话转写](#discord-voice)。
- [QQ](./im-qq.md)：扫码或应用凭证连接消息网关，支持私聊和群聊附件，无需公网回调地址。
- [HuLa](./im-hula.md)：轮询自建 `tio-chat-server` 的机器人接口。只处理创建者私聊、授权群内的提及或回复，仅支持文字。

不要把凭据写在命令行参数里，其他本机进程可能看到它。Discord 只从隐藏提示符或标准输入读取 Bot Token，其他渠道可用下列环境变量：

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

### 接入 Discord {#discord}

默认构建支持文字和附件，不需要 `dc-server` 或 `dsh-im`。要实时转写通话，先确认**运行监听的 `dcl`** 带有 `discord-voice`，需要自行编译时见[构建前提](#discord-build)。

#### 创建并邀请私人机器人

1. 在 Discord 选 **Add a Server → Create My Own → For me and my friends**，阅读并同意社区准则后创建测试服务器，不发邀请。可以使用默认的文字频道和普通语音频道。在文字频道顶部选 **Threads → Create Thread**，填写线程名，不勾选 **Private Thread**，发一条无敏感内容的消息完成创建。公开线程对能访问父频道的成员可见。
2. 在 [Discord Developer Portal](https://discord.com/developers/applications) 点击 **New Application**，填写应用名，阅读并同意开发者服务条款和开发者政策后创建。新应用已有 **Bot** 页面。保持 **Interactions Endpoint URL** 为空，让按钮事件也走 Gateway。
3. 在 **Installation → Install Link** 选 **None** 并保存，再到 **Bot** 关闭 **Public Bot**。在 **Privileged Gateway Intents** 开启 **Message Content Intent** 并保存。语音版自动请求普通的 `GUILD_VOICE_STATES`，无需开启成员或在线状态特权 Intent。
4. 在 **OAuth2 → URL Generator** 的 **Scopes** 只选 `bot`。文字需要 **View Channels**、**Send Messages**、**Send Messages in Threads**、**Attach Files**、**Read Message History**（`274878008320`）。语音再加 **Connect**、**Speak** 和 **Create Public Threads**（共 `309240892416`）：Speak 用于[出声回答](#discord-ask)，Create Public Threads 让机器人在 `join` 时自动建线程。不要选 Administrator。
5. 用应用所有者账号打开生成的链接，选刚建的服务器，核对权限后点 **Authorize**。创建应用和授权时都可能要求本人完成人机验证。机器人不能通过 `discord.gg` 邀请链接加入。把这种链接或 `/invite` 发给机器人，它会回复添加链接；添加者需要目标服务器的 **Manage Server** 权限，关闭 **Public Bot** 时只有应用所有者能添加。看到成功提示后，在服务器成员列表确认机器人带有 **APP** 标记。登录监听前显示离线是正常的。检查频道权限有没有覆盖角色权限：机器人要能在父频道发公告、在线程发消息，并能连接语音频道。

#### 先限制发送者，再登录

在 Discord 用户设置中搜索 **Developer Mode**，在 **Developer** 页打开它（部分版本在「高级」）。在服务器成员列表中右键自己，选择 **Copy User ID**。把下面的 `<用户ID>` 整体换成这串数字，不是用户名、应用 ID、机器人 ID 或服务器 ID。复制后可以关掉开发者模式。

```bash
dcl im allow discord <用户ID>
dcl im allow discord
```

第二条命令应只列出获准用户。添加不会清除旧名单。**空名单允许能联系到机器人的人使用文字功能，但不允许发起通话。** 已运行的监听可能会自动接入新账号，所以不要先登录再设名单。

要用语音，先用 `dcl services voice` 查看本机设置。以下命令会更改共享的[语音配置](./voice.md)，请先确认可以切换。用一段已有的短语音验证，文件须为 16 位整数 PCM WAV，不需要麦克风：

```bash
# 通话记录最准确，约 1.6 GB；电脑较慢时用 qwen3-asr（925 MB），内存不足 4 GB 时用 tinyasr
dcl voice-config local --model qwen3-asr-1.7b --language auto
dcl voice --file speech.wav
```

运行 `dcl im login discord`，在不回显的提示符中粘贴 **Bot** 页的 Bot Token，不要用 `--token`、用户令牌或 Client Secret。若需生成新令牌，在 **Token** 区点 **Reset Token**，确认并按提示完成身份验证，用令牌旁的 **Copy** 复制，不要误复制页底的权限值。重置会使旧令牌失效。离开令牌页，登录后清空剪贴板。登录会将凭据保存在本机 IM 状态文件中。

用 `dcl im` 核对机器人名称。还没有监听时运行 `dcl im run`；已由服务托管时不要再开一个监听，换成语音版后要重启原服务。

在刚建的线程中输入 `@` 和机器人名。若出现两个同名候选，选择显示用户名和编号的成员，不选提示会通知整个角色的那一项。确认输入框属于线程而非父频道，发送 `@机器人 你好`，等收到正式回答再测语音。频道和线程里的每条消息都要明确提及机器人成员，只回复消息或手打名称不行。

#### 控制通话 {#discord-voice}

1. 先征得所有参与者同意，确认大家都能看到父频道公告和线程文字。白名单用户本人进入语音频道，机器人不会自动加入。
2. 在同一服务器的文字频道或线程发送 `@机器人 join`，不要附带频道名。在频道里发送时，机器人会在这条消息下新建线程，并沿用该频道当前的会话；要带上已有会话，先在频道发 `@机器人 /resume <会话ID>`。机器人只加入发起人当前所在的语音频道，不接受私信或口头入会指令。
3. 等父文字频道公开提示「正在录音和转写」、文件仅保存在本机及停止方法，再说一段话。公告失败会退出，不录音。除了[回答点名的提问](#discord-ask)，机器人只听不说。线程里约每两秒更新一次按说话人区分的文字，停顿后定稿。
4. 在同一线程或父频道发 `@机器人 leave` 停止。所有真人离开、连接超时或达到默认每通 60 分钟或 512 MiB 的上限时也会停止。机器人不会跟随换房或在重启后自动重入。

通话默认用本机模型识别，不上传音频；改用[在线语音服务](#discord-deepseek-speech)后，所有人的语音会发给所选的公司，入会公告会说明。**线程文字对有权限的 Discord 成员可见，白名单不限制阅读。** 通话中在同一线程向机器人提问时，还没交给过模型的定稿会随问题交给会话模型；通话结束后在同一线程说“总结”也可以。会话模型可能是远程模型。发言本身不作为指令。

每次通话保存在 `<数据目录>/data/sessions/<storage_key>/calls/<通话编号>/`，包括各轨 `track-*.wav` 和带时间、说话人、定稿及缺口的 `transcript.jsonl`。停止后删除该通话子目录即可清除本地文件，Discord 消息和问答历史须另行清理。

#### 在通话中出声提问 {#discord-ask}

在运行监听的电脑上执行一次 `dcl phone setup`，安装本机语音（目前仅支持 Linux x64）；也可以改用 [DeepSeek 或 OpenAI 的声音](#discord-deepseek-speech)，不需要安装。之后名单内的用户可以在通话中直接问机器人，它会出声回答，转写照常进行：

- **直接对话**：在通话线程或发起频道发送 `@机器人 start_chat`。之后你在通话中说的每句话它都会回答，不用叫名字；发送 `@机器人 stop_chat` 结束。只对发送命令的人生效，其他人的话照常只转写。还没入会时，`start_chat` 会先加入通话。
- **不用 `start_chat` 时要点名**：“助手，刚才定了哪天？”、“Hey assistant, what did we decide?”，或“几点了，助手？”。也可以先说“助手”，停一下再问。没有点名的话只转写，不回答。
- **只回答名单内的人**。每个问题都按 Discord 账号核对 `dcl im allow discord` 的名单，其他人点名也不会触发。
- **打断**：直接开口说话，它就会停下，听你说完再回答。建议戴耳机，否则它可能把扬声器里自己的声音当成你在说话。
- 回答能查阅会话所在的项目和搜索网页，不能修改文件或执行命令。频道里所有人都听得到，不要问不该公开的内容。文字也会出现在线程中。

```bash
dcl im voice                  # 查看当前设置
dcl im voice --name Hana      # 改用自己的称呼，可重复
dcl im voice --default-name   # 恢复“assistant / 助手”
dcl im voice --off            # 只转写，不出声；--on 重新打开
dcl im voice --model 平台::模型  # 语音回答专用的模型；--session-model 恢复为会话模型
dcl im voice --voice serena   # 换声音，默认 aiden
dcl im voice --speed 1.2      # 语速 0.8–1.5，默认 1.1
```

修改从下一次 `join` 起生效。机器人提示不能说话时，检查它在语音频道的 **Speak** 权限，以及是否被服务器静音。

#### 使用 DeepSeek 或 OpenAI 语音服务 {#discord-deepseek-speech}

在线服务的声音比本机声音更自然。需要在 [`/provider`](./providers.md) 中配置对应平台的 API 密钥（`api.deepseek.com` 或 `api.openai.com`），按量计费。价格见 DeepSeek 的[语音合成](https://api-docs.deepseek.com/guides/tts)、[语音识别](https://api-docs.deepseek.com/guides/asr)文档和 [OpenAI 价格](https://developers.openai.com/api/docs/pricing)。ChatGPT 订阅不能代替 OpenAI API 密钥。只需保存密钥，不用挑选语音模型：`/provider` 里选中 `gpt-transcribe` 这类语音模型时只检查连接并保存，不会加入聊天模型列表。

```bash
# DeepSeek：女声 stella，男声 tide
dcl im voice --voice stella --speed 1 --recognition deepseek
# OpenAI：推荐 marin、cedar，另有 alloy、ash、ballad、coral、echo、sage、shimmer、verse
dcl im voice --voice marin --speed 1 --recognition openai
# 全部改回本机
dcl im voice --voice aiden --speed 1.1 --recognition local
```

声音和识别可以分别选择，也可以混用两家。打开在线识别后，**通话中每个人的语音都会发给所选的公司**，不只是提问的人，请先征得同意；入会公告会说明发给谁。使用在线声音时，请让参加者知道这是 AI 合成的声音。服务出错时自动改用本机识别和声音（如已安装）。

只有一两个词的回答（地名、人名等）靠上下文才能听准。OpenAI 的识别会收到机器人刚说的话作为参考。DeepSeek 的不能，所以装有最准确的本机模型时（`dcl voice-config local --model qwen3-asr-1.7b`，约 1.6 GB），这类短句改在本机结合上下文识别。

#### 语音版构建前提 {#discord-build}

只有自行编译时才需要这些工具。在 DeepSeek Code 源码仓库根目录运行 `cargo build --locked -p deepseek-code-cli --features discord-voice`。除常规 Rust 构建环境外，Opus 还需要：

- Linux GNU：GCC 或 Clang。用 `pkg-config` 或 `pkgconf` 查找静态 Opus 开发库，找不到时需用 CMake 编译随附源码。
- macOS：Xcode Command Line Tools（Clang），另备 `pkg-config` 和静态 Opus，或使用 CMake。
- Windows MSVC：Visual Studio C++ Build Tools、Windows SDK 和 CMake。也可用 `OPUS_LIB_DIR` 指向含 `lib/` 且架构匹配的预编译 Opus 安装目录，替代 CMake 编译。

#### Discord 常见问题

- **无法关闭 Public Bot**：先把 Install Link 设为 None 并保存，再关闭公开添加。私人机器人仍可由所有者用生成的 OAuth2 链接邀请。
- **已登录但没有回复**：`dcl im` 只证明账号已保存。检查监听、名单、实际提及对象和频道权限。Gateway `4004` 检查令牌；`4013`、`4014` 检查 Intent 是否启用、保存并获准。修正后重启监听。
- **文字正常，不能入会**：检查监听进程用的是语音版，发起人在名单和语音频道中，命令发在可写的已有线程。模型缺失或校验失败时不会自动下载或改用远程服务，重新运行上面的 `dcl voice-config local` 并用 WAV 验证。
- **入会后没有文字**：先查父频道公告，再检查麦克风是否静音、线程是否可写。持续讲话仍有解码告警时，记下时间和提示，检查语音连接和 DAVE 加密音频解码。已入会不代表收到了可解码的语音。

### 用 Telegram、Slack、Discord、QQ 接收附件 {#inbound}

运行 `dcl im run` 后，可以一次发一个或多个附件，说明文字可省略。监听先检查 `allowed_senders` 和群聊提及要求，再下载附件，不跟随重定向。每批只处理前 10 个，dcl 不限制文件大小，只在电脑剩余磁盘空间会低于 1 GiB 时拒收；平台自身有限制，例如 Telegram 只允许机器人下载 20 MB 以内的文件。连续 30 秒收不到数据算下载失败，超限或失败会提示。随附文字会保留，即使以 `/` 开头也不作为指令执行。

附件保存到 `<数据目录>/data/im/<会话 ID>/attachments`。下载成功不代表模型能识别内容：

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
- [Discord](#discord) 需要 **Attach Files**，每次可发送一个不超过 10 MiB 的文件。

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

`POST /api/im/webhook/{platform}` 只处理飞书、Lark 和钉钉入站事件，不转发给 CLI。返回 `ignored` 表示没有分派。[内置 Discord](#discord) 连接 Gateway，不使用此接口。WhatsApp 等其他平台可了解[外部适配器 dsh-im](./im-dsh-im.md)。
