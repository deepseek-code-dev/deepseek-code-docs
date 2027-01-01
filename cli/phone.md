# 用项目接听和拨打电话

用 `dcl phone` 把一个电话号码接到一个项目。来电由 AI 接听，也可以让它拨出。每通电话，无论呼入还是呼出，都是该项目里一个独立的会话，挂断后能回看对话并继续。

语音识别（Qwen3-ASR）和语音合成（Qwen3-TTS）都在本机 CPU 上运行，声音不会发给模型平台；识别出的**文字**会发给你配置的聊天模型。

::: warning 开始前确认
- 只支持 Linux x86-64（glibc 2.34 以上，CPU 支持 AVX2、FMA 和 F16C），需要约 2.2 GB 磁盘和 2 GB 以上空闲内存。
- 需要你自己的电话号码和 SIP 账号，由线路商或自建 PBX 提供。`dcl` 不售卖号码。
- 已用本机模拟线路测试，**尚未在真实线路商上验证**。先用短通话试通，再公开号码。
- 不能用来拨打紧急电话。许多地区对录音、AI 语音外呼有事先同意等要求，请先确认当地规定。
:::

## 接通第一条线路

### 1. 准备语音文件

```bash
dcl phone setup
```

只有这一步会下载语音文件，通话中不会下载。再次运行会重新校验已有文件。

### 2. 添加号码

把号码、项目目录、服务器、登录名和允许的来电号码换成自己的：

```bash
dcl phone add +12025550100 \
  --project /path/to/project \
  --server pbx.example.invalid \
  --username desk \
  --allow-caller +12025550102 \
  --language zh \
  --model 'PROVIDER::MODEL'
```

- 密码在隐藏的提示中输入，不要写进命令。脚本中用 `--password-env 变量名`。密码与聊天机器人令牌一样存在数据目录的 `state/im/state.json`，不要分享该文件。
- 不加 `--allow-caller` 时拒绝所有来电，每个号码写一次。`--accept-anyone` 接受任何人，请谨慎使用。来电显示可以伪造，不能当作身份证明。
- `--language` 可选 `zh` 或 `en`，默认 `en`，决定开场白、识别和发音的语言。
- `--model` 只影响这条线路，省略时用会话默认模型。电话里等待很明显，优先选首字响应快的模型。
- 默认用 TLS 信令，端口 5061。线路商要求时用 `--transport udp` 或 `tcp`（默认 5060），或用 `--port` 指定端口。TLS 只保护信令，**通话声音不加密**。

### 3. 开始监听

```bash
dcl im run
```

电话与[聊天机器人](./im.md)共用这个监听程序，已在运行时不用再开一个，新线路会自动生效。另开终端运行 `dcl phone list`，确认线路已注册，再用允许的号码打进来。

接通后先播放固定说明，告诉对方正在与 AI 通话、内容会转成文字以及是否录音，说明播完才开始识别。对方可以随时插话打断回答。

## 拨打电话 {#outbound}

添加线路时加 `--allow-outbound` 才能拨出：

```bash
dcl phone call +12025550102 --from +12025550100 --about '确认周五的送货时间'
```

终端会显示号码、线路和目的，等你确认后才拨。**目的会念给对方听**，不要写入机密。命令返回会话 ID，不代表对方已接听。用 `dcl phone hangup` 挂断当前电话或取消振铃。

同一时间只能有一通电话，通话中的新来电会听到忙音。

## 回看和继续

来电和去电以 `Inbound call` 或 `Outbound call` 加号码和 UTC 时间为标题，保存在对应项目的会话列表里：

```bash
dcl --resume 会话ID
```

对方的话是用户消息，AI 说完的话是助手消息，最后注明结束原因和时长。该会话的 `calls/<通话 ID>/` 目录还保存带时间的 `transcript.jsonl`，以及双方各一条录音。添加线路时加 `--no-recording` 可不存录音，文字记录仍会保存。

恢复会话后，助手恢复平时的工具和权限。通话对方说的话不可信，不要让助手直接照着执行。

## 让它了解项目 {#project}

默认情况下，通话中的 AI 读不到项目文件，也不能运行命令或修改内容，即使监听程序用了 `--yolo`。按需选择：

- **`--use-phone-md`（推荐）**：添加线路时复制项目根目录 `PHONE.md` 的内容，最多 8 KiB，适合营业时间、地址等可以公开的信息。改了文件要重新添加线路。
- **`--share-project`**：允许只读地列出、搜索和读取项目文件。会跳过隐藏文件、被 Git 忽略的文件和名称像密钥的文件，但**不会识别普通文件里写的密码**。对方可能听到这些内容。它需要配合 `--allow-caller` 或 `--allow-outbound`，不能与 `--accept-anyone` 同用。

## 接入线路商 {#providers}

线路商需支持用户名密码的 SIP 注册、IPv4 和未加密的 G.711 语音，并通过注册连接送达来电。很多线路商的语音服务器与信令服务器地址不同，要把它公布的**媒体（RTP）IPv4 网段**逐个加上，示例网段仅作格式参考：

```bash
dcl phone add … --media-network 192.0.2.0/24 --media-network 198.51.100.7/32
```

- **Telnyx**：使用 Credential Connection，把号码分配给它，允许未加密 RTP 和 PCMU 或 PCMA。呼出还要设置出站线路配置。网段见 [Telnyx 的 Media IPs](https://sip.telnyx.com/)，注册设置见[官方说明](https://support.telnyx.com/en/articles/4363904-sip-registration)。
- **Twilio**：使用 SIP Domain 并[启用注册](https://www.twilio.com/docs/voice/api/sip-registration)，不是 Elastic SIP Trunking，同时关闭 Secure Media。注册本身不会接通普通电话，号码和域名还要各配置 TwiML 来转接呼入和呼出。网段见 [Twilio 的媒体地址](https://www.twilio.com/docs/sip-trunking/ip-addresses)。

以上依据官方文档核对，未用真实账号测试。暂不支持 SRTP 加密语音、通话转接和会议。

## 修改、删除和排错

更改设置时先运行 `dcl phone remove 号码`，再用完整参数重新添加。删除正在通话的线路会结束通话，已有会话保留。

- **未注册**：核对服务器、登录名、密码、端口和传输方式，再看监听程序的输出。
- **`media address not allowed; see --media-network`**：线路商的语音地址不在允许范围内，查它的媒体网段后重新添加线路。
- **来电被拒**：核对来电号码的写法与 `--allow-caller` 完全一致，包括 `+`。
- **接通但没有声音**：检查路由器和防火墙是否放行线路商要求的 UDP 端口。
- **回复慢**：换首字响应更快的模型，或去掉较高的 `--effort`。首次通话要加载语音模型，会多等几秒。
