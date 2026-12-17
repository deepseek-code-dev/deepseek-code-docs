# SSH 工具

`SSH` 工具在远程主机上执行命令。连接信息保存一次，之后模型只用连接名和命令，不必在每条命令里重复主机、用户名和引号：

```text
● SSH(test,docker ps | head -3; echo ---; df -h /)
```

直接用自然语言提出要求即可，例如：

```text
把 SSH 配置里的别名 app-test 保存为连接 test，使用密钥登录，然后看看哪些容器在运行。
```

## 使用前准备

本机需要有 OpenSSH 客户端 `ssh`，并在 `PATH` 中。不需要安装 `sshpass`。

`SSH` 默认只开“按需加载”，模型需要时用 `ToolLoad` 加载。想让它一开始就可用，在 `/tools` 的 `Shell & system` 分组中打开“启用”，见[启用与按需加载](./tools.md#启用与按需加载)。模型在 `Bash` 里用 `ssh` 执行远程命令时，dcl 会提醒它改用这个工具。

## 保存连接

### 密钥登录（免密）

不填 `password` 就是密钥登录。dcl 使用 SSH agent、默认密钥和 `~/.ssh/config`，`host` 可以是其中的别名：

```json
{ "action": "save", "name": "test", "host": "app-test" }
```

密钥不在默认位置时，用 `identity_file` 指定。带口令的密钥需要先加入 SSH agent，因为执行时不会询问口令。

### 密码登录

```json
{
  "action": "save",
  "name": "test",
  "host": "server.example.com",
  "username": "operator",
  "password": "<密码>"
}
```

密码登录必须填 `username`，不能同时指定 `identity_file`，并且不读取 `~/.ssh/config`，因此不能使用其中的别名和跳板机。

两种方式都可以用 `port` 指定端口（1–65535）。同名连接会被覆盖。SSH 连接和[数据库连接](./database-tools.md)的名称互不影响。

## 执行命令

```json
{ "name": "test", "command": "docker ps | head -3; echo ---; df -h /" }
```

- 命令原样交给远程用户的登录 shell，不经过本机 shell，所以不需要再加一层引号。
- 每次调用都是新的会话，不保留上一次的目录和环境变量。需要时在同一条命令里写 `cd /srv/app && …`。
- 没有终端，也不能输入内容，`top`、`vim` 或等待输入的命令不适用。
- 建连超时为 10 秒。`timeout_ms` 控制整次执行，默认 120000，范围 1000–600000。超时后连接会断开，远程命令可能仍在运行。长时间任务请用 `nohup` 等方式在远程后台执行。
- 标准输出和错误输出各保留开头的 64 KiB。查看日志时请在远程用 `tail` 或 `grep` 缩小范围。

`action` 默认是 `run`，需要 `name` 和 `command`。`list` 列出保存的连接，不显示密码，带 `host` 时只返回主机或名称相同的连接；`delete` 按名称删除连接。

端口转发、交互登录和传文件不在这个工具的范围内，仍然使用 `Bash` 运行 `ssh` 或 `scp`。

## 主机指纹

第一次连接时自动把主机密钥写入 `~/.ssh/known_hosts`。之后主机密钥变化时会拒绝连接。确认主机确实重装过，再用 `ssh-keygen -R <主机>` 删除旧记录。

## 权限

计划模式拒绝 `SSH`。需要审批时先核对连接名和完整命令。记住 `SSH` 放行规则可能影响本项目后续对**所有已保存主机**的调用，用 `/permissions list` 核对。在 `ask`、`accept-edits` 下，即使已有此规则，危险命令仍需确认。`auto` 不采用整类 `SSH` 放行规则，未授权的调用按[自动模式](./auto-mode.md#规则)交给分类器或转人工确认。

## 密码保存在哪里

连接保存在数据目录的 `data/db_connections.sqlite` 中，**密码是明文**，能读取这个文件的人就能看到密码。数据目录的位置见[数据目录](./data-directory.md)。

执行时密码不会出现在命令行参数中，也不会出现在结果里。但是，在对话里告诉模型的密码会随消息发送给模型服务商，并留在会话记录里。不希望这样时，请使用密钥登录。

## 常见问题

- **`ssh client not found on PATH`**：安装 OpenSSH 客户端，重新打开终端后再启动 dcl。
- **`Permission denied`，退出码 255**：密码或密钥不被接受，或服务器关闭了这种登录方式。退出码 255 通常表示连接失败，其他非零退出码来自远程命令。
- **`connection ... not found`**：还没有保存这个连接，用 `list` 查看现有连接。
