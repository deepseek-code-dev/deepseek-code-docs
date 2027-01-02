# 本地语音识别与远程转写

用 `dcl voice` 把录音转成文字。想让录音留在本机，选 TinyASR、Whisper 或 Qwen3-ASR；已有兼容 OpenAI 的语音服务，可以[改用远程接口](#remote)。只想在聊天输入框里说话，见[桌面和手机应用的语音输入](../desktop/configuration/services.md#语音转写)。`dclite` 和独立网页版 `dc-web` 不提供这项功能。

[Discord 通话转写](./im.md#discord-voice)需要带 `discord-voice` 的监听程序和本机 TinyASR，不走远程转写接口。先运行 `dcl services voice` 检查共享配置，确认可以切换后用 `dcl voice-config local --model tinyasr --language auto` 准备模型；改用 `--model qwen3-asr` 时，每句话停顿后由更准确的 Qwen3-ASR 写定稿。无需在监听机器上打开麦克风。

## 第一次使用本地识别

在有麦克风的电脑上打开终端：

```bash
dcl voice-config local
dcl voice --push-to-talk
```

1. 首次配置本地识别时，默认下载并校验 TinyASR（约 75 MB）。省略 `--model` 会沿用已有的本地模型。要用 Whisper Small（约 190 MB），运行 `dcl voice-config local --model whisper`。要更准确，尤其是带口音的英文或通话记录，运行 `dcl voice-config local --model qwen3-asr`，下载约 925 MB，运行时约占 1.5 GB 内存。口音重或短句多时，用 `--model qwen3-asr-1.7b` 更准，下载约 1.6 GB，运行时约占 2.5 GB 内存。安装成功后由本机 CPU 转写，不需要 API 密钥，也不需要保持联网。
2. 看到 `Press Enter to record` 后按 `Enter`，说一句话，再按一次 `Enter` 停止并转写。**不用按住按键**。录音中按 `Ctrl+C` 可取消。
3. 默认在终端输出含 `text` 字段的结果，不发给聊天模型。要把识别结果当作一条指令发送，才加 `--send`，例如 `dcl voice --push-to-talk --send`。这会直接发送文字，可能调用工具；想先校对时不要加这个参数。

本地默认自动识别语言。TinyASR 按停顿分段，每段在中文和英文中选一种，句内混说可能不准。短句识别不准时，按需执行下列一条命令。语言选项指定的是说话的语言，不会把内容翻译成另一种语言。

```bash
dcl voice-config local --language zh
dcl voice-config local --language en
dcl voice-config local --language auto
```

重新配置会复用校验通过的模型。`dcl services voice` 可查看当前设置。使用同一[数据目录](./data-directory.md)的 CLI 和本机 Desktop 共用转写配置，切换前先确认当前使用的是本地还是远程接口。

## 录多段或转写文件

| 命令 | 操作 |
|---|---|
| `dcl voice` | 立即开始录一段，按 `Enter` 转写 |
| `dcl voice --continuous` | 每段都按 `Enter` 开始、再按 `Enter` 结束。等待下一段时输入 `/exit` 并回车退出 |
| `dcl voice --file speech.wav` | 读取已有文件，无需麦克风或交互终端。不能与 `--continuous` 同用 |

`--continuous --send` 会把每一段文字分别发给同一会话。通过 SSH 启动命令时，录音用的是运行 `dcl` 的机器上的麦克风，不是手边设备的麦克风。Android 终端版不提供麦克风录音。

`--file` 每个文件最多 25 MiB。本地识别需要 **16 位整数 PCM WAV**，采样率 8–192 kHz。改文件后缀不会转换编码。已安装 FFmpeg 时，可以把其他格式转成单声道、16 kHz 的 WAV，再交给 `dcl`：

```bash
ffmpeg -i meeting.m4a -ac 1 -ar 16000 -c:a pcm_s16le speech.wav
dcl voice --file speech.wav
```

这是专门转写录音的命令。用 `@` 或 `Read` 附加媒体时，如果聊天模型和接口支持音频，应用可能直接发送音频。只想提供文字时，先用本地 `dcl voice` 转写，再复制需要的文字。详见[音视频附件](./file-mentions.md#audio)。

## 改用远程接口 {#remote}

在运行 `dcl` 的环境中安全设置 `VOICE_API_KEY`，把示例地址换成提供商给出的**完整转写地址**：

```bash
dcl voice-config https://speech.example.com/v1/audio/transcriptions --model whisper-1
dcl voice --file meeting.m4a
```

如果使用其他环境变量，加 `--credential 变量名`，不要填写密钥值。`--language` 的取值由提供商决定。CLI 可读取 `.wav`、`.webm`、`.ogg`、`.mp3`、`.mp4` 和 `.m4a`，实际接受的格式由服务决定。

远程模式会把录音发送给转写服务，**即使没有加 `--send`**。`--send` 只决定是否再把文字交给聊天模型。要切回本地，运行 `dcl voice-config local`。

## 排查问题

- **模型下载失败或提示 `Missing or invalid local model`**：检查网络、磁盘空间和数据目录下的 `resources/voice/`。重新运行 `dcl voice-config local --model tinyasr` 或 `dcl voice-config local --model whisper`，复用已校验的文件。识别时不会自动补下载或切换到远程服务。
- **提示 `No speech was recognized`**：检查默认录音设备和麦克风权限，确认录音不是静音或过短。用一段能正常播放的 WAV 测试，可区分录音和识别问题。
- **提示 `Microphone mode requires interactive stdin`**：在交互终端录音，脚本中改用 `--file`。
