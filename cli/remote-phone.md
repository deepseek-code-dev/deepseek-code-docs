# 用手机远程使用 dcl（ds-harness-remote）

配置完成后，你可以在手机上给家里或公司的电脑派活：发一句话，电脑上的 dcl 去读代码、跑命令、改文件，手机上实时看到过程，需要确认的操作在手机上点“允许”或“拒绝”。电脑不需要公网 IP，也不需要在路由器上开端口。

这项功能借助第三方开源项目 [ds-harness-remote](https://github.com/liguobao/ds-harness-remote)（下文简称 Remote）实现，它不是 DeepSeek Code 的一部分。

另一种手机远程方式是 HAPI：它把同一个 dcl 会话直接暴露到 Web 和原生 App，见[用手机远程控制 dcl（HAPI）](./hapi.md)。两种方式的选择见[远程控制](./remote-control.md)。

## 它是怎么工作的

整个链路有三方：

- **你的电脑（主机）**：运行 Remote 的主机程序，由它在需要时启动 dcl。命令和文件修改都发生在这台电脑上。
- **Remote 服务器**：默认是 Remote 作者提供的 `dsh.r2049.cn`，负责登录账号、让手机找到你的电脑。手机和电脑之间的内容是端到端加密的，服务器读不到你的对话和代码。
- **你的手机**：安装 Remote 的 Android 客户端，用同一个账号登录。

Remote 的 CodeX 工作区会启动配置的程序并传入 `app-server` 参数。将程序指定为 `dcl` 后，主机用 [`dcl app-server`](./app-server.md) 支持的协议子集处理请求。它不是镜像现有的终端界面，也不等于支持全部 Codex 功能。

## 准备

- 一台保持开机的电脑，Linux 或 macOS。Windows 没有验证过。
- 这台电脑上已经[安装 dcl](./install.md)，并且[配置好模型](./first-run.md)，能在终端里正常对话。
- 一部 Android 手机。
- 一个 Remote 账号：打开 [dsh.r2049.cn](https://dsh.r2049.cn)，用知乎、GitHub 或 Google 登录即可。

## 第 1 步：确认 dcl 能用

在电脑的终端里依次运行：

```bash
dcl --version
dcl app-server --help
command -v dcl
```

- 第一条显示已安装版本，不会调用模型。再用普通 `dcl` 会话确认[模型已配置](./first-run.md)。
- 第二条应该显示 `Serve the Codex app-server protocol ...`。如果提示没有这个命令，说明 dcl 版本太旧，请更新。
- 第三条用来找 dcl 的完整路径。若显示别名或函数，先找到真正的可执行文件，第 3 步要用。

## 第 2 步：在电脑上安装 Remote 主机

按 Remote 官方的[安装指南](https://github.com/liguobao/ds-harness-remote/blob/main/docs/installation.zh.md)操作，这里概括要点。

**Linux**：登录 [dsh.r2049.cn](https://dsh.r2049.cn) 后，在网页上获取“一键安装”的一次性授权码，然后在终端运行网页给出的安装命令。安装脚本会：

- 安装 Remote 主机，并用授权码把这台电脑绑定到你的账号；
- 注册一个开机自动启动的系统服务 `ds-harness-remote-web`。

**先评估权限再安装**：Linux 一键安装脚本要求 root，系统服务和它启动的 dcl 也以 root 运行。只在专用、可信的环境中使用，先检查安装脚本。主机使用服务账号的数据目录，不一定能看到普通用户的模型。请在服务账号的环境下按[首次启动](./first-run.md)配置并验证模型，而不是用 `-p` 等待交互引导。

**macOS**：先安装 DeepSeek Harness 桌面版（或命令行版 `dsh`），再运行官方安装命令，或在桌面版的 **扩展 / 插件管理** 中从 npm 安装 `ds-harness-remote`。安装后在桌面版侧边栏的 **Remote** 入口登录同一个账号。

装好后，在手机或网页 [dsh.r2049.cn](https://dsh.r2049.cn) 上能看到这台电脑显示为在线，就可以进行下一步。

## 第 3 步：让 Remote 使用 dcl

Remote 的设置界面里不能修改 Codex 的启动程序，需要编辑一个配置文件。

1. 在 Remote 主机实际使用的 `DSH_HOME` 下找到 `profiles/<配置名>/cordis.patch.yml`。Linux 一键安装用服务账号的目录；自己运行 `dsh --profile web` 时用当前账号的目录。独立 CLI 默认配置名为 `web`，macOS 桌面版为 `desktop`。自定义安装以实际 profile 为准。

2. 先备份，再用文本编辑器打开它。若已有 `- id: ds-harness-remote`，只合并其中的 `codex` 配置，保留其他设置；没有时再添加下面这段。把 `binary` 换成服务账号能执行的 dcl 绝对路径：

   ```yaml
   - id: ds-harness-remote
     config:
       enabled: true
       role: host
       serverUrl: https://dsh.r2049.cn
       codex:
         enabled: true
         binary: /path/to/dcl
   ```

   - 每行开头的空格要保持原样，YAML 靠缩进区分层级，不能用 Tab。
   - 保留 `enabled`、`role` 和 `serverUrl`，自建服务器要换成自己的地址。

3. 重启 Remote 主机，让配置生效：
   - Linux 一键安装：`sudo systemctl restart ds-harness-remote-web.service`
   - 自己运行的 `dsh`：先退出，再重新运行。
   - macOS 桌面版：完全退出桌面版后重新打开。

## 第 4 步：在手机上使用

1. 从 Remote 的 [GitHub Releases](https://github.com/liguobao/ds-harness-remote/releases/latest) 下载最新的 Android 安装包（APK），安装到手机上。
2. 打开 App，用和电脑相同的账号登录。
3. 在主机列表中选择你的电脑，它应该显示为在线。
4. 选择 CodeX 类型的工作区，或者新建一个：工作区就是 dcl 干活的目录，例如电脑上的某个项目文件夹。
5. 新建会话，发一句话试试：

   ```text
   用Bash工具执行 echo hi，然后简短回复
   ```

   首条消息可能需要等待主机启动 dcl。

看到命令卡片和回复，就说明全部配置成功了。

## 日常使用

- **确认操作**：默认工作区预设发送 `on-request`，对应 dcl 的[自动模式](./auto-mode.md)。普通文件读写、低风险命令和标准端口的公网 HTTPS 请求通常直接执行；危险命令、受保护路径和内网请求仍可能要求审批。选择会话授权也不一定能记住，具体见[协议的审批规则](./app-server.md)。
- **完全访问**：Remote 的 `danger-full-access` 预设会同时请求 `never` 和关闭命令沙箱。尤其是 root 服务，不要把它当成仅少弹几次确认。
- **中途停止**：点停止按钮请求中断当前回合，等结束后可继续会话。已执行的文件修改不会回滚。
- **选模型**：手机上的模型列表来自电脑上 dcl 已经配置好的模型，名称形如 `deepseek::deepseek-flash`。要增加模型，在电脑上用 `dcl config` 配置。
- **在电脑上接着做**：在相同数据目录和工作区里用 `/resume` 查找会话，用 `dcl --resume 会话ID` 或 Desktop 继续。不要同时在两个进程里写入同一个会话。手机端能看到的历史还受 Remote 工作区范围限制。
- **耗电和资源**：会话使用的 dcl 子进程空闲 10 分钟后会回收，不等于整个 Remote 主机或 `app-server` 退出。

## 常见问题

**手机上看不到电脑，或者电脑显示离线**

- 确认电脑开着、能上网，Remote 主机在运行。Linux 一键安装可用 `sudo systemctl status ds-harness-remote-web.service` 查看，状态应为 `active (running)`。
- 确认手机和电脑登录的是同一个账号。

**能看到电脑，但发消息后一直没有回复**

- 在主机服务实际使用的账号和数据目录下检查模型配置，见第 2 步。
- 检查第 3 步的 `binary` 路径是否正确：在终端运行这个路径加 `app-server --help`，应该有输出。
- 改完配置后是否重启了 Remote 主机。

**回复里显示的是 Codex 而不是 dcl**

工作区沿用 CodeX 名称。核对主机实际启动程序的路径和参数，再用相同数据目录下的 `/resume` 检查刚才的会话。模型自报的名称不能证明运行的是哪个程序。

**会不会不安全？**

- 能登录你 Remote 账号的人，都可以在你的电脑上让 dcl 执行命令。请保管好账号，不再使用的手机或电脑上记得退出登录。
- Linux 一键安装时主机以 root 运行，dcl 也有 root 权限。dcl 的[沙箱](./sandbox.md)默认限制命令能写的目录，可以进一步限制能访问的网站。
- 对话内容在手机和电脑之间加密传输，Remote 服务器读不到。

**不想再用了**

- 只想停用 dcl：把第 3 步那段里 `codex:` 下面的 `enabled: true` 改为 `enabled: false`，然后重启 Remote 主机。
- 完全卸载 Remote：按官方[停用和卸载](https://github.com/liguobao/ds-harness-remote/blob/main/docs/installation.zh.md#停用和卸载)说明操作。电脑上的 dcl 和会话记录不受影响。

## 了解更多

- [Codex 协议服务（dcl app-server）](./app-server.md)：dcl 这一侧支持的功能和技术细节。
- [远程控制](./remote-control.md)：dcl 自带的另一种远程方式，用于从另一台设备接管终端里正在进行的会话。
- [用手机远程控制 dcl（HAPI）](./hapi.md)：用 HAPI 从 Web 和手机远程控制电脑上的 dcl 会话。
- [ds-harness-remote 项目](https://github.com/liguobao/ds-harness-remote)：Remote 的功能、网络原理和问题反馈。
