# 登录服务器账号

`dcl` 默认在本机运行。团队部署了 `dc-server` 并开启[多人账号](../desktop/guide/accounts.md)时，可以在终端登录自己的账号，和服务器上的同一份会话、模型和设置对话。命令、文件读写和模型调用都在服务器上进行。

登录只为 `dcl server` 命令保存凭据。直接运行 `dcl` 仍是本机会话。服务器没有启用账号时，请使用[网页登录](../desktop/guide/accounts.md#访问令牌)，不要把服务器所有者令牌当作账号密码。

## 登录

```bash
dcl server login https://dc.example.com
```

按提示输入用户名和密码，密码不回显。也可以直接给出用户名：

```bash
dcl server login dc.example.com -u alice
```

地址不写协议时默认使用 HTTPS，本机 `localhost` 和回环地址默认使用 HTTP。远程登录请明确使用 HTTPS。

在脚本中登录时，可以设置 `DCL_SERVER_PASSWORD`，或用优先级更高的 `--password-stdin` 读取标准输入第一行。以下示例从已有变量传入密码：

```bash
printf '%s\n' "$PASSWORD" | dcl server login dc.example.com -u alice --password-stdin
```

```powershell
$env:PASSWORD | dcl server login dc.example.com -u alice --password-stdin
```

同一数据目录只保存一份 `config/server-login.json`，再次成功登录会更新它。文件中有服务器地址、用户名和会话令牌，没有密码。Unix 权限设为 `0600`；Windows 请检查文件访问权限。

## 对话

发送一条消息，回复输出到标准输出：

```bash
dcl server chat "总结一下 workspace 里的 README"
```

不带消息时逐行读取输入，每个非空行发送一次，`/exit`、`/quit` 或输入结束时退出：

```bash
dcl server chat
```

会话 ID 和工具提示写到标准错误，模型正文写到标准输出。不传 `--conversation` 会新建会话。要继续已有会话（包括网页上的会话），传它的 ID：

```bash
dcl server chat --conversation "会话ID" "继续"
```

模型默认使用会话已选的模型，新会话使用账号在服务器上的第一个可用模型。用 `--chat-model` 指定，格式为“供应商 ID::模型 ID”：

```bash
dcl server chat --chat-model 'deepseek::deepseek-chat' "你好"
```

账号在服务器上还没有模型时，先在网页的“设置 → 供应商”中添加供应商。若提示 Code 模式需要项目，先在网页里创建项目会话，再用 `--conversation` 接入；CLI 新建会话时不指定项目。

工具调用显示为 `● 工具名`。需要确认时，`y` 允许一次，直接回车拒绝。只有服务器允许记住授权（`allow_session: true`）时，提示中才会出现 `[a]lways this session`，输入 `a` 可在本会话内允许。没有这个选项时输入 `a` 会拒绝。标准输入不是终端（例如来自管道）时自动拒绝。权限模式沿用账号在网页“工具权限”中的设置。

## 查看和退出

```bash
dcl server status     # 当前登录的服务器和账号
dcl server logout     # 尝试在服务器上退出，并删除本机保存的登录
```

登录 30 天内有效，使用期间自动续期。密码被修改或重置后，命令提示重新运行 `dcl server login`。服务器不可达时，`logout` 仍会移除本机文件，不能据此确认远端凭据已失效。
