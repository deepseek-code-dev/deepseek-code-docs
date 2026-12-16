# 沙箱

沙箱限制模型通过 `Bash`、`Python` 或 `Node` 启动的进程能写哪些目录、能否联网。默认模式为 `workspace-write`，但**默认开启不保证已有隔离**。先用 `/status` 查看 `Sandbox`；没有可用后端时，默认配置会[在沙箱外运行](#平台没有可用的沙箱时)。

| 平台 | 实现 |
|---|---|
| Linux | bubblewrap（`bwrap`），需要先安装，例如 `apt install bubblewrap`，并允许非特权用户命名空间 |
| macOS | 系统自带的 `sandbox-exec` |
| Windows | 暂不支持 |

Linux 上，命令还运行在独立的用户命名空间中。另有 seccomp 过滤器拒绝 `ptrace`、`process_vm_readv`/`process_vm_writev`、`io_uring`，以及向终端注入输入的 `TIOCSTI`/`TIOCLINUX`（返回 `EPERM`，不终止进程），因此沙箱内 `strace`、`gdb` 等调试器不能附加进程。断网时只能创建 Unix 和 netlink 套接字；按域名过滤网络时，命令不能新建 Unix 套接字（`socketpair` 仍可用），只能经代理联网。`bwrap` 以 setuid 方式安装（不支持非特权用户命名空间的系统）时，不安装 seccomp 过滤器，其余隔离照常。

## 模式

沙箱模式决定命令能做什么，[权限模式](./permissions.md)决定什么时候问你，两者互相独立。

| 模式 | 子进程可写 | 网络 | dcl 自己的写文件工具 |
|---|---|---|---|
| `read-only` | 只有系统临时目录 | 默认关闭，配置了 `network` 时按配置 | 拒绝 `Write`、`Edit`、`MultiEdit`、`NotebookEdit`、`ApplyPatch`、`SearchReplace`、`GlobReplace`、`Delete` 和 `McpInstall`；获准的计划文件除外 |
| `workspace-write`（默认） | 项目目录、系统临时目录、`filesystem.allowWrite`，[受保护文件夹](#受保护文件夹)除外 | 按 `network` 配置，默认开放 | 照常，受权限检查 |
| `danger-full-access` | 不限制，命令不进沙箱 | 不限制 | 照常，受权限检查 |

在设置文件中选择模式：

```json
{
  "sandbox": {
    "mode": "read-only"
  }
}
```

- 旧的 `"enabled": true` 等同于 `workspace-write`，`"enabled": false` 等同于 `danger-full-access`；同时设置时以 `mode` 为准。无法识别的 `mode` 按 `read-only` 处理。
- 启动参数 `--sandbox <模式>` 只对本次启动有效，优先于设置文件；这次启动派生的 worker 和后台会话使用同一模式。
- `--full-access` 在 bypass 模式下等同于 `danger-full-access`，见[完全访问](./permissions.md#完全访问)。
- `/status` 的 `Sandbox` 一行显示当前生效的模式和来源（`default`、`--sandbox`）。`/config` 的 `Sandbox` 一项在三种模式间切换，保存在用户设置中，从下一次工具调用生效；如果 `--sandbox` 或项目的 `.agents` 设置指定了别的模式，面板会说明仍由它们决定。
- read-only 模式下 Python 和 Node 工具仍可运行：临时脚本写在系统临时目录，沙箱内只需要读取；Node 指定 `save_name` 时由 dcl 在启动前写入工作区，仍会被拒绝。会话的计划文档属于 dcl 自己的状态，不受 read-only 限制。

### 平台没有可用的沙箱时

没有设置 `mode` 和 `enabled`、只是默认开启时，如果当前平台无法运行沙箱（Windows；Linux 未安装 bubblewrap 或不能创建用户命名空间，常见于容器和部分发行版；macOS 上 `sandbox-exec` 不可用），命令照常在沙箱外运行，交互启动时在 `System Reminder` 中提示一行：

```text
Sandbox not active: install bubblewrap (bwrap) and allow unprivileged user namespaces. Commands run without isolation; set sandbox.mode to danger-full-access to silence this.
```

显式设置了 `mode`（`danger-full-access` 除外）或 `"enabled": true` 时，后端不可用会让 `Bash`、`Python` 和 `Node` 直接报错，不会偷偷在沙箱外执行；Node 会在保存或运行用户代码前失败。

默认开启时，交互式 PTY（`interaction: "pty"`）命令不进沙箱；显式开启沙箱时 PTY 命令被拒绝。WSL 命令也不能与已生效的沙箱策略组合。`plan` 权限模式不允许启动 PTY，即使关闭沙箱也一样。

### 默认开启后的影响

为了让项目内的构建和安装照常工作，`workspace-write` 还允许写以下包管理器缓存（存在时）：`~/.cache`、`~/.npm`、Cargo 的 `registry`、`git`、`.package-cache`、`.package-cache-mutate`、`.global-cache`（在 `CARGO_HOME` 或 `~/.cargo` 下）、`~/go/pkg/mod`、`~/.m2/repository`、`~/.gradle/caches`。这些都是下载缓存，不含放可执行程序的目录（如 `~/.cargo/bin`）。

其他位置仍然只读，例如全局 `npm install -g`、`pip install --user`、`cargo install`、写 `~/.gitconfig`。需要时把目录加入 `filesystem.allowWrite`，或让模型对这条命令使用 `dangerouslyDisableSandbox`（仍经过权限审批）。

设置按以下顺序合并，后面的覆盖前面的：

1. [数据目录](./data-directory.md)的 `config/settings.json`（用户设置）；
2. 项目的 `.agents/settings.json`；
3. 项目的 `.agents/settings.local.json`。

`network.allowedDomains` 和 `network.deniedDomains` 两个列表例外：三处的内容会累加。

项目的 `.claude/settings*.json` 中的 `sandbox` 段不再生效，请移到 `.agents/` 下的同名文件。权限规则、Hook 等其他设置仍在 `.claude/` 中。`.agents/settings.local.json` 只属于本机，建议加入 `.gitignore`。

## 文件系统

`workspace-write` 模式下，整个文件系统只读，只有以下位置可写：

- 项目目录；
- 系统临时目录；
- 上面列出的包管理器缓存；
- `sandbox.filesystem.allowWrite` 中列出的路径。

```json
{
  "sandbox": {
    "filesystem": { "allowWrite": ["/path/to/build-cache"] }
  }
}
```

### 受保护文件夹

在可写的项目目录和每个 `filesystem.allowWrite` 目录中，最上层的以下位置仍然只读：

- `.git/hooks` 和 `.git/config`：钩子，以及能指定外部程序的配置（`core.hooksPath`、`core.fsmonitor`、别名等），之后会在沙箱之外被 git 执行；
- `.agents`：项目的沙箱设置；
- `.claude`：项目的权限规则、Hook 等设置；
- `.deepseek-code`：dcl 的数据目录（项目目录是主目录时）。

`git commit`、`git switch`、`git stash` 等不写这两处的操作照常可用；`git config`、`git remote add`、`git push -u` 等会改配置的命令会失败。工具结果中会说明被保护的路径，模型可以对这条命令使用 `dangerouslyDisableSandbox`（仍经过权限审批）重新运行。

`.agents`、`.claude` 不存在时，命令也不能新建它们。`.git` 是文件时（git worktree、子模块），文件本身以及它所指仓库的 `hooks`、`config` 都只读。经符号链接访问同样只读。只保护最上层，子目录里的嵌套仓库不受影响。`.git` 不存在时不做保护：命令可以新建仓库。

需要在沙箱内修改仓库配置时，放开 `.git`：

```json
{
  "sandbox": {
    "filesystem": {
      "allowWriteProtected": [".git"],
      "protect": ["secrets", "/path/to/private-config"]
    }
  }
}
```

- `allowWriteProtected`：放开默认名单中的某几项。
- `protect`：追加只读路径。相对名称作用于每个可写目录的最上层，绝对路径按原样保护。

这些挂载限制针对子进程，不是 `Write`、`Edit` 等直接编辑工具的授权清单。直接编辑要分别检查 `read-only` 限制和[受保护的编辑路径](./permissions.md#始终需要确认的位置)。

## 网络

| 设置 | 效果 |
|---|---|
| 不设置 `network` | 网络和平时一样（`read-only` 模式下断网） |
| `"network": "deny"` | 完全断网 |
| `network.allowedDomains` | 列出的域名直接放行，其他域名按当前权限模式判断 |
| `network.deniedDomains` | 列出的域名一律拒绝，优先于允许列表 |

```json
{
  "sandbox": {
    "network": {
      "allowedDomains": ["github.com", "*.npmjs.org"],
      "deniedDomains": ["bad.npmjs.org"]
    }
  }
}
```

- `*.example.com` 匹配所有子域名，但不匹配 `example.com` 本身。
- 只有设置了 `allowedDomains` 时，才会合并上述三个沙箱设置文件中的 `WebFetch(domain:...)` 放行规则。只设 `deniedDomains` 时，其余主机默认允许。
- 命令本身没有网络，只能通过 dcl 在本机启动的过滤代理（HTTP/CONNECT）访问外部；dcl 会为命令设置 `HTTP_PROXY`、`HTTPS_PROXY`。不经过代理的连接会失败。`Python` 和 `Node` 进程使用同一套代理环境变量。

前台的 Bash、Python 或 Node 访问允许列表之外的主机且权限模式要求人工确认时，dcl 在输入框的位置询问：

```text
Network request outside of sandbox
  Host: pypi.org
───────────────────────────────────────────
 Do you want to allow this connection?
 ❯ 1. Yes
   2. Always allow in this project: SandboxNetwork(domain:pypi.org)
   3. No
```

- 选第 2 项会把 `WebFetch(domain:pypi.org)` 写入项目的 `.agents/settings.local.json`，之后自动加入允许列表。
- 仍需确认但没有人可以回答时（例如普通 `-p` 模式），这个主机被拒绝。代理拒绝连接时返回 403。前台 `Bash` 和 `Node` 的结果会列出被拦截的主机。`Node` 转入后台后仍受同一策略限制，但启动回执不会包含之后被拦截的主机。需要访问新主机时，请在前台运行以便确认。
- 配置了允许列表时，同一轮里的多个 `Bash`/`Python`/`Node` 调用依次执行，以便逐个询问。
- `auto` 权限模式下，到公网主机 443 端口的连接（https）不询问，直接放行；明文 http、其他端口和本地/内网主机仍按 [自动权限模式](./auto-mode.md) 的规则交给分类器或询问你。`deniedDomains` 中的主机始终被拒绝。

## Python 与 Node 工具 {#python-与-node-工具}

`Python` 和 `Node` 使用与 `Bash` 相同的沙箱策略，但绕过 shell：dcl 把解释器本身交给 `bwrap` 或 `sandbox-exec`，再传入脚本或 Node 入口文件参数。因此：

- 开启沙箱后，两种工具都使用与 Bash 相同的网络允许列表、主机审批和代理环境变量。`Node` 的 `env` 在沙箱边界内应用，不能改变外层包装器的启动方式，宿主管理的代理和内部环境值继续保留。
- Windows 没有可用后端。显式要求隔离时，Python 或 Node 调用报错，Node 在保存 `save_name` 或执行用户代码前失败；沿用默认设置时则在沙箱外执行。审批时拒绝或取消不会改动目标。批准后脚本先保存再启动，后续运行失败或中止不会撤销保存。
- 临时脚本写在系统临时目录；`save_name` 的草稿写在 `<工作区>/temp/`。写入发生在启动子进程之前，由 dcl 完成；沙箱内只需要能读脚本。`save_name` 仍被限制在工作区 `temp/` 下并拒绝符号链接。read-only 模式和受保护路径都拒绝这种宿主机写入，只读模式的错误会提示省略 `save_name`；未保存的临时脚本仍可运行。
- Python 和 Node 都不提供 `dangerouslyDisableSandbox`。确实需要绕过沙箱时，改用 `Bash` 并显式设置该参数，或调整 `sandbox.mode`。

## 在沙箱之外运行

某些命令确实需要在沙箱外运行（例如要写入系统目录）。模型可以在 `Bash` 调用中设置 `dangerouslyDisableSandbox: true`，这条命令就不使用沙箱，仍然照常经过[权限检查](./permissions.md)。

不想允许这样做时，设置：

```json
{ "sandbox": { "allowUnsandboxedCommands": false } }
```

此后这类调用会直接失败。

普通 `bypass` 不关闭沙箱。以 `--full-access` 启动且当前仍在 `bypass` 时，`Bash`、`Python` 和 `Node` 才会因此在沙箱外运行，见[完全访问](./permissions.md#完全访问)。

## 常见错误

| 错误 | 处理 |
|---|---|
| `The sandbox is enabled but bubblewrap (bwrap) is not installed` | 安装 bubblewrap，或把 `sandbox.mode` 设为 `danger-full-access` |
| `The sandbox is enabled but is not supported on this platform` | 当前平台（Windows）不支持，把 `sandbox.mode` 设为 `danger-full-access` |
| `The sandbox is read-only (sandbox.mode = read-only): Write cannot change files` | 当前是 `read-only` 模式，用 `/config` 或 `--sandbox workspace-write` 切换 |
| `Running commands outside the sandbox is disabled by sandbox.allowUnsandboxedCommands` | 设置禁止了在沙箱外运行 |
| 结果中的 `The sandbox keeps … read-only (protected repository metadata and agent settings)` | 命令写了[受保护文件夹](#受保护文件夹)，例如 `git config`；对这条命令用 `dangerouslyDisableSandbox`，或在 `allowWriteProtected` 中放开 |
