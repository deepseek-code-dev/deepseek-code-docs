# 设置项参考

在会话里输入 `/config` 打开[设置面板](#界面语言与-config-面板)。在终端运行 `dcl config show` 查看已保存的配置摘要（凭据会遮盖），用 `dcl --help` 查[启动参数](#常用启动参数)。面板会显示当前会话的值，不一定等于文件中的默认值。

```bash
dcl config show
dcl config memory
dcl config set shell.toolDefault brush
```

`dcl config set` 只接受支持的键，不是任意 JSON 编辑器。用 `dcl config set --help` 查看可用键，包括 Shell、Python、知识库、经验、记忆和测试代理设置。模型、工具和自动审批分别见[提供商](./providers.md)、[工具](./tools.md)和[自动权限](./auto-mode.md)。`dcl config import-legacy <旧设置文件>` 读取含 `model` 的旧 JSON，可导入 `api` 下的 `base_url`、`api_key`、`max_tokens`，新增并选中 `legacy-cli`，不覆盖同名提供商，不改源文件。`dcl config reset` 删除 `cli` 提供商并清空 CLI 偏好，不清空其他提供商或整个数据目录。

## config/settings.json

位于[数据目录](./data-directory.md)的 `config/settings.json`，JSON 格式。文件不存在时，所有项使用默认值。

```json
{
  "spinnerTipsEnabled": false,
  "promptSuggestionEnabled": false
}
```

| 键 | 默认 | 作用 |
|---|---|---|
| `assistant_name` | `deepseek code` | [助手名称](#助手名称) |
| `spinnerTipsEnabled` | `true` | 运行中是否在状态行下显示提示，见[运行提示](./tips.md) |
| `promptSuggestionEnabled` | `true` | 一轮结束后是否生成下一句建议，见[建议补全](./suggestions.md) |
| `responsesTransport` | `auto` | [Responses 传输方式](#codex-responses-传输方式)，可设为 `http` |
| `requestRecording.enabled` | 未指定 | [请求记录的优先级与完全访问](./request-recording.md#优先级与完全访问) |
| `idleCompaction` | `true` | 会话空闲时，在提示词缓存到期前压缩很长的对话，见[空闲时压缩](./context-and-cost.md#空闲时压缩) |
| `summarize_long_command_output` | `true` | 为模型标出长命令输出中省略的字节、整行和相关原文，见[发给模型的工具结果](./context-and-cost.md#发给模型的工具结果) |
| `no_subprocess` | `false` | 不启动其他程序，见[不使用子进程](#不使用子进程)；重启 dcl 和 Desktop 后生效 |
| `colorScheme` | `default` | 工具记录的配色，可选 `e-ink`，见[终端配色与工具显示](#终端配色与工具显示) |
| `toolDisplay` | `default` | 工具结果的布局，可选 `compact`，见[紧凑工具记录](./tool-calls.md#紧凑工具记录) |
| `editorMode` | `normal` | 设为 `vim` 时使用 vim 风格编辑，见[vim 模式](./vim-mode.md) |
| `hooks` | 无 | 工具调用前后执行的 hooks |
| `sandbox` | `mode: workspace-write` | 沙箱模式与限制；项目级设置在 `.agents/settings.json`，见[沙箱](./sandbox.md) |
| `shell` | `toolDefault: brush`，`terminalDefault: auto` | [模型命令和手动终端](#shell-配置) |
| `python` | 无 | 默认 Python 解释器，见[Python 解释器](#python-解释器) |
| `permissions` | 无 | `allow`、`ask`、`deny` 规则列表，见[权限](./permissions.md#规则) |
| `remoteControlAtStartup` | `false` | 交互会话启动时自动连接远程控制，见[远程控制](./remote-control.md#启动时自动连接) |
| `localCoordination.enabled` | `false` | 开启 Linux CLI 的本地协调，见[本地协调](./local-coordination.md) |
| `localCoordination.registry` | `true` | 开启本地协调后，自动登记 CLI 会话与常驻 Worker |
| `resourceMonitor` | 默认启用 | 内置宿主机 CPU、内存与磁盘压力监控，见[系统资源监控](#系统资源监控) |

`localCoordination.enabled` 和 `localCoordination.registry` 是 `localCoordination` 对象中的字段。嵌套写法见[启用登记](./local-coordination.md#启用登记)。

## 界面语言与 `/config` 面板

`/config` 打开 **Config** 页，按 `←` / `→` 可切换 **Status**、**Config**、**Usage** 和 **Stats**。设置分为 `Name / Value / Description` 三列，长说明自动换行。底部显示操作提示和当前范围。用 `↑` / `↓`、`PageUp` / `PageDown`、`Home` / `End` 定位，按 `Enter` 或空格修改，`Esc` 关闭。

输入名称或筛选键定位一行。枚举项每按一次就切到下一个值并保存；模型、提供商、Shell 等会打开选择器或询问输入。下表列出没有覆盖设置时的新会话初值。**筛选键不是文件路径**，也不一定能直接写成 `/config 键 值`。

| 面板名称 | 筛选键 | 初值与可选值 |
|---|---|---|
| Model | `model` | 当前模型；按[模型选择顺序](./providers.md#启动参数)确定，可用 `/model` 切换 |
| Provider | `provider` | 当前模型绑定的提供商；`/provider` 管理连接 |
| Responses transport | `responses-transport` | `auto` 自动选择 WebSocket 或 HTTP；`http` 只用 HTTP。见[传输方式](#codex-responses-传输方式) |
| Language | `language` | `auto` 跟随系统、`en` 英文、`zh` 中文。`/config language zh` 立即切换界面和重连提示；写入 `config/config.json`，选 `auto` 清除该字段 |
| Assistant name | `assistant_name` | 自定义单行名称，初值见[设置文件](#config-settings-json) |
| Permission mode | `permissions` | 初始 `auto`；面板轮换 `ask`、`accept-edits`、`plan`、`auto`、`dont-ask`，不含 [bypass](./permissions.md) |
| Sandbox | `sandbox` | `workspace-write`、`read-only`、`danger-full-access`。保存用户设置，项目或 `--sandbox` 可覆盖。无可用后端时缺省沙箱可能未生效，查 [沙箱状态](./sandbox.md#平台没有可用的沙箱时) |
| Effort | `effort` | `default` 跟随模型；`off`、`low`、`medium`、`high`、`xhigh`、`max`，支持情况取决于模型。见 [`/effort`](./providers.md#请求追踪与思考强度) |
| Auto-compact | `autocompact` | `default`（80%，窗口至少 100 万 token 时 45%）、`off`、`70%`、`80%`、`90%` |
| Idle compaction | `idle-compaction` | 默认 `on`，可选 `off`；对应 `idleCompaction` |
| Compact reminder | `compact-reminder` | `default`（70% 软提醒、75% 强提醒，窗口至少 100 万 token 时仅 40% 强提醒）；手动选择只设强提醒，面板从 30% 到 90% 每 10 个百分点一档 |
| Compact minimum | `compact-min` | `default`（10%）、`5%`、`10%`、`20%`、`30%`、`40%`、`50%` |
| Global memory | `memory.global` | `on` / `off`，默认开 |
| Project memory | `memory.project` | `on` / `off`，默认开 |
| Team memory | `memory.team` | `on` / `off`，默认关；开启但未绑定团队时显示 `Team memory (no bound team)` |
| Session memory | `memory.session` | `on` / `off`，默认开 |
| Profile memory | `memory.profile` | `on` / `off`，默认开；见[记忆开关](#记忆开关) |
| Repository index | `memory.repositories` | 默认 `on`，可选 `off`；[本机 Git 仓库列表](./repositories.md) |
| Experience | `experience` | 默认 `on`，可选 `off`；项目经验提醒 |
| Project knowledge | `knowledge` | 默认 `off`，可选 `on`；[项目概览和区域卡片](./project-knowledge.md) |
| Theme | `theme` | 初始 `dark`；另有 `light`、`dark-daltonized`、`light-daltonized`、`dark-ansi`、`light-ansi` |
| Color scheme | `color-scheme` | 默认 `default`，可选 `e-ink` |
| Tool display | `tool-display` | 默认 `default`，可选 `compact` |
| Editor mode | `editor` | 默认 `normal`，可选 `vim`；也可输入 `/vim` |
| Prompt color | `color` | `default` 或 `red`、`orange`、`yellow`、`green`、`blue`、`purple`、`pink`、`cyan` |
| Focus mode | `focus` | 默认 `off`，按 `Enter` 或空格切换 `on` / `off`；也可用 `/focus on` 或 `/focus off` |
| Output style | `output-style` | 默认 `concise`，另有 `standard`（旧别名 `default`）、`explanatory`、`learning`；见[输出风格在请求中的位置](../desktop/development/code-prompt.md#用户消息和上下文) |
| Terminal renderer | `tui` | 默认 `default`，可选 `fullscreen` |
| Web search | `search` | 独立搜索初始 `not configured`；可配 `deepseek`、`openai`、`anthropic`，未单独配置不代表聊天模型不能搜索 |
| Web fetch proxy | `fetch-proxy` | 默认无代理；输入 HTTP 代理地址或 `clear` 清除 |
| Web fetch Playwright | `fetch-playwright` | 默认 `on`，可选 `off`；见[浏览器回退](#webfetch-外部-reader-与本机无头-chrome-playwright-回退) |
| Shell | `shell` | 初始 `brush (built-in)`；[可选程序因平台而异](#shell-配置) |
| Status line | `statusline` | `configure ›` 打开 `/statusline`；默认用主题色，显示模式、权限、模型与推理、目录、分支、会话名、上下文和费用，未设自定义命令 |

Super Agent 的成员设置在 [`/orchestration`](./orchestration.md) 面板中，也可用 `dcl config set superAgent.agents.<成员>.model` 设置，见[成员设置](./super-agent.md#members)。

直接输入 `/config autocompact 75%` 也能设置面板之外的百分比。三项范围和作用见[上下文用量](./context-and-cost.md)。记忆用 `/config memory team on`，不要写成 `/config memory.team on`。`sandbox`、`idle-compaction`、`experience`、`knowledge`、`editor` 只能在面板中按这些键筛选，不能作为 `/config` 子命令。终端可用 `dcl config set knowledge.enabled true` 和 `dcl config set experience.enabled false`。

## 终端配色与工具显示

在交互会话中打开 `/config` 的 **Config** 页，输入设置名或完整键（`color-scheme`、`tool-display`）筛选，按 `Enter` 或空格切换值。两项可以独立设置，立即作用于当前记录，并保存在数据目录的 `config/settings.json` 中。下次启动或恢复会话时沿用这些设置。

`e-ink` 把工具标题、待办和命令输出中接近白色的字改为终端前景色，状态圆点和 diff 不变。`compact` 把一般工具折叠为可点击的标题，收发消息仍显示全文。

也可以直接在会话输入框中设置。例如，在白底终端使用紧凑工具记录：

```text
/config color-scheme e-ink
/config tool-display compact
```

用 `/config color-scheme default` 恢复主题配色，用 `/config tool-display default` 恢复默认结果预览。

## 助手名称

`assistant_name` 决定内置系统提示词开头的 `You are …` 使用哪个名字。名称可以包含中文和空格，不能换行。命令行中给带空格的名称加引号：

```bash
dcl config set assistant_name "星河 助手"
dcl config set assistant_name ""          # 恢复默认名称 deepseek code
```

交互会话中打开 `/config`，搜索 `assistant_name` 即可选中 **Assistant name**。也可以直接输入 `/config assistant_name` 查看当前名称，输入 `/config assistant_name 星河 助手` 设置，或输入 `/config assistant_name clear` 恢复默认；原来的 `assistant-name` 写法仍可用。

修改会在下一轮生成提示词时生效，不改写会话历史。向内置提示词追加指令时仍使用这个名字；如果你用自定义文本替换了内置部分，应用不会在其中插入或替换名字。

## 请求记录

`requestRecording.enabled` 控制原始请求与响应记录。正文不脱敏；完全访问模式下尤其要确认是否启用。启动参数、`DEEPSEEK_CODE_RECORD_REQUESTS` 和文件的优先级见[开启与关闭](./request-recording.md#开启与关闭)。

## 流式模型请求

读取空闲超时、连接池和恢复策略见[流式请求超时与重试](./providers.md#流式请求超时与重试)。引擎读取的 `config/orchestration.toml` 与数据目录中多代理用的 `config/orchestrator.toml` 不是同一个文件。

### Responses 传输方式 {#codex-responses-传输方式}

在 `/config` 里选 **Responses transport**，按 `Enter` 或空格切换。也可以在会话里直接输入：

- `/config responses-transport`：查看保存的设置。
- `/config responses-transport http`：只用 HTTP。
- `/config responses-transport auto`：恢复默认。标准 Responses 和 Codex Responses 的流式对话会[先试 WebSocket，不支持时自动改用 HTTP](./providers.md#codex-responses-自动连接)。

**旧设置不再生效。** 在数据目录的 `config/settings.json` 中，把 `"codexTransport": "http"` 换成 `"responsesTransport": "http"`。要自动选择，删掉旧项即可。

环境变量 `DEEPSEEK_CODE_RESPONSES_TRANSPORT` 优先于文件，接受小写 `auto` 或 `http`。例如 Linux / macOS 只为本次启动指定：

```bash
DEEPSEEK_CODE_RESPONSES_TRANSPORT=http dcl
```

Windows PowerShell：

```powershell
$previous = $env:DEEPSEEK_CODE_RESPONSES_TRANSPORT
try {
    $env:DEEPSEEK_CODE_RESPONSES_TRANSPORT = 'http'
    dcl
} finally {
    $env:DEEPSEEK_CODE_RESPONSES_TRANSPORT = $previous
}
```

用[请求记录](./request-recording.md#查看记录)确认实际传输方式。

## 记忆开关

`/config memory` 后接 `profile`、`global`、`project`、`session` 或 `team`。用户画像是跨项目共享的个人资料，不是全局记忆索引；内容与大小限制见[用户画像](./memory.md#用户画像)。

| 操作 | 命令行 | 交互会话 |
|---|---|---|
| 查看画像开关 | `dcl config memory profile` | `/config memory profile` |
| 关闭画像 | `dcl config memory profile off` | `/config memory profile off` |
| 开启画像 | `dcl config memory profile on` | `/config memory profile on` |

在当前会话显式关闭画像后，下一次模型请求就不再附带画像提醒；已经写入的文件和对话历史不会被删除。用 `dcl config memory` 可查看全部开关。其他记忆也可单独切换，例如 `dcl config memory team on` 只启用团队记忆，未绑定团队的会话仍不会收到团队索引。见[索引位置与可见范围](./memory.md#索引位置与可见范围)。

## 联网搜索与网页抓取代理

通过 [Antigravity 使用 Gemini 原生搜索](./web-search.md#antigravity-search)时，用 `search.antigravity_model` 单独指定搜索模型。默认值是 `gemini-3.1-flash-lite`，无需修改对话模型或下面的 `search.model`。

独立联网搜索（`deepseek_search`）与 `WebFetch` 代理（`web_fetch.proxy`）保存在 `config/config.json`，每次调用实时生效，无需重启：

```bash
dcl config set search.provider deepseek
dcl config set search.base_url https://api.deepseek.com/anthropic/v1
dcl config set search.model deepseek-flash
dcl config set fetch.proxy http://localhost:10808   # 仅当本机代理监听此端口
dcl config set fetch.proxy clear                    # 清除代理
```

上例不设置密钥。建议用 `/search-config` 或 `/config search` 的隐藏输入，而不是把 `search.api_key` 写进终端历史。代理也可用 `/config fetch-proxy`；`web_fetch.proxy` 是 `fetch.proxy` 的别名。详见[联网搜索与深度研究](./web-search.md)。

### `WebFetch` 外部 Reader 与本机无头 Chrome（Playwright）回退

当公网 HTTPS 页面直连失败（如 403/429/5xx）或返回未渲染的前端模板壳时，`WebFetch` 会按顺序尝试外部 Reader（默认内置 Jina Reader，自动读取 `JINA_API_KEY` 与 `DEEPSEEK_CODE_JINA_ENGINE`），全部失败后在 `fetch-playwright` 开启时（默认 `on`）自动回退到由 Playwright 驱动的本机无头 Chrome。多个 `dcl` 与 Desktop 进程共用 `<DATA_DIR>/state/webfetch-playwright/` 下的单个共享守护进程及 `<DATA_DIR>/cache/webfetch-chrome-profile/` 持久化 Profile（复用站点缓存，空闲默认 5 分钟自动退出）；需本机已安装 Node.js、Chrome 以及 `playwright-core`（如 `npm i -g playwright-core`）。

可在 `<DATA_DIR>/config/settings.json` 的 `webFetch` 中自定义开关、Chrome 路径与有序 `readers` 链：

```json
{
  "webFetch": {
    "playwrightFallback": true,
    "chromePath": null,
    "readers": [
      { "type": "jina", "apiKeyEnv": "JINA_API_KEY", "engine": "browser" },
      { "type": "firecrawl", "apiKeyEnv": "FIRECRAWL_API_KEY" },
      { "type": "prefix", "baseUrl": "https://my-reader.example.com/" }
    ]
  }
}
```

- 环境变量覆盖：`DEEPSEEK_CODE_WEBFETCH_PLAYWRIGHT=0|1`、`DEEPSEEK_CODE_WEBFETCH_CHROME_PATH`、`DEEPSEEK_CODE_WEBFETCH_PLAYWRIGHT_IDLE_MS`。
- `/config fetch-playwright` 查看实际开关，追加 `on` 或 `off` 修改。哪些地址不交给 Reader、PDF 大小与页数限制见 [WebFetch](./web-fetch.md#webfetch-工具)。

## 系统资源监控

dcl 与 Desktop 共用内置宿主机资源监控器，通过原生系统调用周期性采样 CPU、内存以及当前工作区所在磁盘的可用空间（不额外启动子进程）。持续超限时仅在**活动回合**（回合开始或工具结果边界）向模型注入一条 `<task-notification>`（`task-id` 为 `builtin-resource-monitor`）并向界面推送 `resource_alert` 警告；**会话空闲时不会唤醒模型或向队列写入输入**，回合开始前已恢复的短暂峰值会自动丢弃。

在 `config/settings.json` 中可通过 `resourceMonitor` 调整全部阈值（字段均为可选，缺失或格式非法时回退默认值）：

```json
{
  "resourceMonitor": {
    "enabled": true,
    "intervalSecs": 10,
    "cpuPercentThreshold": 95.0,
    "cpuConsecutive": 3,
    "memoryAvailablePercentThreshold": 10.0,
    "memoryAvailableMinBytes": 2147483648,
    "memoryConsecutive": 2,
    "diskAvailablePercentThreshold": 5.0,
    "diskAvailableMinBytes": 2147483648,
    "diskConsecutive": 2,
    "cooldownSecs": 300
  }
}
```

- **采样与冷却**：`intervalSecs` 限制在 `2`–`300` 秒；`cpuConsecutive`、`memoryConsecutive`、`diskConsecutive` 至少为 `1`；同类告警在 `cooldownSecs`（默认 `300` 秒）内不重复触发，且恢复需越过回差区间以防阈值抖动。
- **触发条件**：CPU 使用率达到 `cpuPercentThreshold`（有效范围 `0`–`100`，超出或非有限数时回退 `95.0`）；内存需**同时**低于可用百分比阈值与最小可用字节数（默认 `10%` 且 `< 2 GiB`）；磁盘在可用百分比或可用字节数**任一**低于阈值（默认 `5%` 或 `< 2 GiB`）时触发。
- **环境变量覆盖**：设置 `DEEPSEEK_CODE_RESOURCE_MONITOR=0`（或 `false`）可强制关闭，`1`（或 `true`）可强制开启，优先级高于 `settings.json`；非法值忽略并沿用文件配置。

## Shell 配置

`shell` 与其他设置共用 `config/settings.json`。模型工具读取 `toolDefault`，dcl 的 `!` 命令读取 `terminalDefault`；工具参数显式指定 `shell` 时优先。下面是 Windows 改用外部 Git Bash 的示例，不是默认配置：

```json
{
  "shell": {
    "toolDefault": "bash",
    "terminalDefault": "auto",
    "bashPath": "D:\\Program Files\\Git\\bin\\bash.exe"
  }
}
```

```powershell
dcl config set shell.bashPath 'D:\Program Files\Git\bin\bash.exe'
dcl config set shell.toolDefault bash
dcl config set shell.terminalDefault bash
dcl config show
```

`shell.toolDefault` 决定 `Bash` 和 `Monitor` 提示的默认 Shell。它们的 `shell` 参数只列出本机可用的选项。选择 Git Bash 时会看到 Unix 路径与路径转换提示，选择 PowerShell 或 cmd 时会看到对应语法，原生 POSIX Shell 直接使用其常规语法。

Shell 名称支持 `brush`、`bash`（Windows 交互配置下使用 `git-bash`）、`sh`、`zsh`、`fish`、`cmd`、`powershell`、`pwsh`、`wsl`，所选外部程序需要已安装。`terminalDefault: "auto"` 保留入口原有默认行为；dcl 在 Windows 优先使用 PowerShell 7，找不到时使用 Windows PowerShell。

在交互会话中，可以通过 `/config` 面板的 **Shell** 项或 `/config shell` 命令快速切换：

- `/config shell`：选择默认工具 Shell。Linux 和 macOS 列出 `brush`、`bash`、`zsh`、`fish`、`sh`；Windows 列出 `brush`、`git-bash`、`pwsh`、`powershell`、`cmd`、`wsl`。选择 `wsl` 后再选发行版。
- `/config shell brush` / `/config shell git-bash`：一步切换默认工具 Shell（Windows 下不再接受泛称 `/config shell bash`，请显式使用 `git-bash` 或 `brush`）。
- `/config shell show` / `/config shell set <field> <value>`：查看完整解析状态或设置任意 `shell.*` 字段。

### 内置 `brush`（Rust POSIX/Bash Shell）

`brush` 是直接内置在 DeepSeek Code 引擎中的 Rust POSIX/Bash 兼容 Shell（基于 `brush-core` + `brush-builtins` + 全量跨平台 `brush-coreutils-builtins` + `findutils`），无需安装 Git Bash 或启动 WSL2 即可在 Windows/macOS/Linux 上使用标准 Bash 语法和常用 GNU coreutils / findutils（`ls`、`find`、`xargs`、`cat`、`cp`、`mv`、`rm`、`mkdir`、`head`、`tail`、`wc`、`sort`、`uniq`、`tr`、`cut`、`tee`、`date`、`du`、`df`、`mktemp`、`base64`、`sha256sum`、`md5sum` 等，在 Windows 上优先于 `cmd` 同名命令与 `System32\find.exe`）：

```powershell
dcl config set shell.toolDefault brush
dcl config set shell.toolDefault git-bash   # 随时切回 Git Bash
```

- **执行架构**：前台命令、后台任务（`run_in_background: true`）与 `Monitor` 均运行在进程内/专属 OS 线程中，并通过独立的 Windows Job Object（启用 `JOB_OBJECT_LIMIT_BREAKAWAY_OK`，且豁免 `adb` 这类会拉起常驻守护进程的短命客户端，使其守护进程跨调用存活；超时或 `TaskStop` 取消时整棵清理其余子孙进程且不影响宿主 `dcl`）。受管会话下的前台 `brush` 调用同样支持超时自动转后台（`timed_out_to_background: true`）。
- **内置工具命令与 `rg`**：`brush` 内置 `rg`（支持管道输入、`.gitignore` 与常用 ripgrep 参数）、`dc-glob`、`dc-read`，以及与 `TodoRead`/`TodoWrite` 共享会话待办的 `dc-todo-read`/`dc-todo-write`。在一次 `Bash` 调用中可用管道和 `&&` 串联，例如 `cargo test && dc-todo-write --completed "Add tests" --in-progress "Update docs"`。其他 Shell 见[在其他 Shell 中使用内置命令](#在其他-shell-中使用内置命令)。
- **文件命令**：在前台会话中，用 `dc-read` 读取已有文件，`dc-write` 写入全文，`dc-edit` 替换原文，`apply_patch` 跨文件修改。可以和普通命令混用，见 [Bash 文件命令示例](./tools.md#bash-files)。
- **内置 MCP 工具命令**：当前会话已启用的 `mcp__<server>__<tool>` 工具会自动去掉 `mcp__` 前缀，以 `<server>__<tool>` 注册为 `brush` 内置命令（支持命令替换 `$()` 与管道），让模型在单次 `Bash` 调用中串行编排多个 MCP 步骤（如 `mobile-mcp__mobile_list_available_devices && mobile-mcp__mobile_click_on_screen_at_coordinates --device <id> --ref @e5 && sleep 1 && mobile-mcp__mobile_take_screenshot --device <id>`）。参数按 JSON Schema 自动做类型转换（支持 `--key value`/`--flag`/`--no-flag`/重复数组、单位置参数绑定、`--json '{...}'`、`--stdin` 管道与 `--help`）；权限校验与原生 MCP 一致（`Plan` 模式放行只读、拒绝写操作）；MCP 返回的图片块除落盘到临时文件外，还会自动将最近 2 张作为多模态附件随本次 `Bash` 结果直接回传给模型看图。
- **独立子进程场景**：仅 `detach: true`（Windows 下使用 `CREATE_NO_WINDOW` 无黑窗启动，且不再套用 kill-on-close Job Object）与启用 OS 沙箱时通过 `dcl brush` 拉起独立子进程；沙箱下的 `dcl brush` 会通过带随机令牌的临时本地回环桥将 `<server>__<tool>` 调用转发回宿主执行并复用宿主权限与图片附着。
- **与 Bash 一致的进程行为**：`$$`、`$!`、`wait`、`kill`、`trap`、`coproc`、`<(...)`、`select` 和 `shopt -s globstar` 的 `**` 与 Bash 相同。脚本和子 Shell 使用虚拟进程号，`kill` 只能结束脚本自己、子 Shell 和外部程序，不能结束 dcl。停止任务或超时会结束整个脚本，包括正在等待输入的内置命令。
- **Windows 上的差别**：`<(...)` 传给外部程序时使用临时文件，内层命令全部输出后程序才启动；`>(...)` 只能用于内置命令。
- **资源上限**：为避免一个脚本拖垮 dcl，超出以下限制时脚本报错退出：单个变量或命令替换结果 128 MiB，数组或花括号展开 400 万项，同时存在的子 Shell 2000 个（合计最多占用四分之一内存），语法嵌套 200 层。递归过深也会报错。内存较小的设备和 32 位系统会自动使用更低的上限。
- **多调用入口**：常用的 coreutils/findutils 命令在进程内执行，其余命令和不常用的选项以独立子进程运行，都支持管道和重定向。工具出错时，标准错误以工具名开头：例如读取不存在的文件时，`ls` 输出 `ls:`，`cat` 输出 `cat:`，而不是 `dcl:`。也可以通过 `dcl applet <工具> [参数...]` 直接运行工具，不读取配置、不创建会话，并返回工具自身的退出码：

  ```powershell
  dcl applet head -n 2 README.md
  ```
- **提示词与限制**：选择 `brush` 时，环境提示词自动写入 `Shell: brush` 并列出内置 coreutils/findutils（Windows 上请使用 `D:/...` 盘符路径而非 MSYS2 `/d/...`）；`brush` 不提供交互式 PTY 终端（`terminalDefault` 请保持 `auto` 或选择 `git-bash`/`pwsh`/`wsl`，但 CLI 的 `!` 命令模式支持 `brush`）。

### 在其他 Shell 中使用内置命令

默认 Shell 改为 `bash`、`zsh`、PowerShell 等以后，模型运行的命令仍可使用：

| 命令 | 前台 | 后台任务 | `detach` |
| --- | --- | --- | --- |
| `rg`、`dc-glob`、`dc-read` | 可用 | 可用 | 可用 |
| [本机仓库 `dc-repos`](./repositories.md) | 可用 | 可用 | 可用 |
| [`dc-write`、`dc-edit`、`apply_patch`（别名 `dc-apply-patch`）](./tools.md#bash-files) | 本地会话可用 | 不可用 | 不可用 |
| [语言服务 `dc-lsp`](./lsp.md#entry-points) | 本地会话可用 | 不可用 | 不可用 |
| `dc-todo-read`、`dc-todo-write` | 可用 | 可用 | 不可用 |
| `<server>__<tool>`（MCP） | 可用 | 可用 | 不可用 |
| `dc-vault` | 可用 | 不可用 | 不可用 |

`dc-read` 打开音频或视频时，会把默认概览附到这次 Bash 结果，规则与 [`Read`](./file-mentions.md#media) 相同。要选时间段、帧率、原始分辨率，或查看图片，请用 `Read`。

这些命令通过 `PATH` 中的小脚本转发给 dcl，权限检查与 `brush` 中相同。WSL 中均不可用，PTY 会话中不能调用文件写入命令、`dc-lsp`、MCP 和 `dc-vault`。`dc-vault` 的引用规则见[凭据保管库](./vault.md#其他-shell-使用-dc-vault-run)。

#### 普通终端里的只读命令 {#shell-read-tools}

不启动会话也能用 `dcl tool` 查找和读取文件。例如在含有 `README.md` 的目录中：

```bash
dcl tool glob '*.md'
dcl tool rg -n '^# ' README.md
dcl tool read README.md --offset 1 --limit 5
```

它们分别对应 `dc-glob`、`rg`、`dc-read`。`dcl tool` 没有 `write`、`edit` 或 `apply_patch` 子命令。

#### Bash 路径

Bash 路径优先级：`DEEPSEEK_CODE_BASH_PATH` 环境变量 → `shell.bashPath` → 自动发现。显式路径必须是存在的绝对文件路径；不能填 System32 或 WindowsApps 中的 WSL Bash 别名。路径失效时直接报错。将 `bashPath` 设为 `null` 或删除该字段可恢复自动发现。

`dcl config show` 的 `shell` 项显示保存值、实际程序路径和来源（`builtin`、`environment`、`settings`、`detected`），解析失败时显示原因。文件配置对下一条命令生效；环境变量变更需要重启应用和 Worker。

### WSL

WSL 是独立的 Shell 选项 `wsl`，由 `wsl.exe` 启动所选 Linux 发行版中的 Bash；它不是 Git Bash 的另一个路径。

```powershell
dcl config set shell.wsl.distribution dcl-linux-test
dcl config set shell.wsl.bashPath /bin/bash
dcl config set shell.toolDefault wsl
dcl config set shell.terminalDefault wsl
```

必须明确指定已经安装的发行版，不会使用系统默认发行版。发行版内需要 Bash、`wslpath` 和 `setsid`；`wsl.bashPath` 是 Linux 绝对路径。Windows 项目路径通过所选发行版的 `wslpath` 转换，包含空格和中文的路径按独立参数传递。工作目录按会话和发行版分别保存。

前台超时、取消、后台任务停止会结束本次调用拥有的 Linux 进程组，不会终止整个发行版。主动脱离进程组的守护进程不在这一保证内。启用的沙箱目前不能隔离 WSL 时会明确拒绝执行，不能通过指定 WSL 绕过沙箱。

## 不使用子进程

有的环境不允许应用启动其他程序，例如 iOS。打开这个开关后，dcl 和 Desktop 不再启动外部程序：

```bash
dcl config set no_subprocess true
```

重启后生效。环境变量 `DEEPSEEK_CODE_NO_SUBPROCESS=1` 或 `0` 优先于设置。iOS 上固定打开，不能关闭。

| 功能 | 打开后 |
| --- | --- |
| 对话，读取、搜索和修改文件，网页工具，远程 MCP | 照常使用 |
| `Bash` | 由内置 Shell 在当前进程内执行，只能使用[内置命令](#不启动程序时的-bash) |
| `Python`、`Node`、`GitHub`、`SSH`、`LSP`、worktree 等工具和自定义命令工具 | 不提供给模型 |
| `ToolScript` | 在当前进程内运行，等脚本结束才返回，不支持后台运行 |
| stdio MCP 服务、Hook 命令 | 不启动 |
| 终端和 Git 功能 | 不可用，Desktop 隐藏终端和 Git 栏 |

Git 功能调用系统的 `git` 程序，所以一并关闭。其他需要启动程序的操作返回 `Starting programs is turned off (no_subprocess)`。dcl 自己的会话进程，以及你在终端里打开的外部编辑器和使用的系统剪贴板不受影响。

### 不启动程序时的 Bash

管道、重定向、循环、函数、`$(...)` 和后台作业 `&` 等语法与平时相同，可用的命令有：

- **文件**：`ls`、`cat`、`cp`、`mv`、`rm`、`mkdir`、`rmdir`、`touch`、`find`、`basename`、`dirname`；
- **文本**：`grep`、`rg`、`sed`、`sort`、`uniq`、`cut`、`tr`、`head`、`tail`、`tee`、`wc`；
- **其他**：`curl`、`date`、`seq`、`sleep`，以及 `echo`、`printf`、`read` 等 Shell 自带命令。

这些命令支持常用选项。遇到不支持的选项会报错，不会忽略。`git`、`npm` 等程序不可用，`python3` 只在 iOS 应用中可用：应用自带 Python 3 和标准库，可以用 `python3 -m pip install` 安装纯 Python 包，但脚本不能启动其他程序。

没有打开开关时，这些文件和文本命令同样优先在进程内执行，比逐个启动程序快；遇到不支持的选项自动改用完整版本。`grep`、`sed`、`curl` 此时使用系统的程序，`date`、`seq` 使用随附的完整版本。

## Python 解释器

`Python` 工具在不传 `interpreter` 或 `conda` 时使用默认解释器。可以在 `config/settings.json` 中指定：

```json
{
  "python": {
    "path": "/usr/bin/python3"
  }
}
```

```bash
dcl config set python.path python3   # Windows 也可指定 python.exe 的完整路径
dcl config set python.path ""        # 清除，恢复自动解析
dcl config show                      # 查看保存值
```

`python.path` 可以是绝对路径，也可以是 PATH 上的程序名。解析顺序是：

1. 工具参数 `interpreter`（绝对路径或 PATH 程序名）；
2. 工具参数 `conda` 指定的 conda 环境；
3. `config/settings.json` 的 `python.path`；
4. 环境变量 `VIRTUAL_ENV`；
5. 环境变量 `CONDA_PREFIX`；
6. 工作区的 `.venv`、`venv`、`env`；
7. PATH：Windows 先试 `py -3`，再试 `python3`、`python`。Windows 会跳过 `WindowsApps` 中的 Microsoft Store 占位程序。

`interpreter` 和 `conda` 互斥，同时传入会直接报错。显式路径不存在、环境名找不到或 PATH 上没有解释器时，工具会列出尝试过的候选并提示用 `Bash` 执行 `py -0p`、`conda env list` 或 `which python`。配置的路径失效不会回退到 PATH，而是明确报错，避免静默使用别的环境。

新会话的环境块会列出默认解释器的绝对路径和版本，和 Node.js 版本并列。工具结果每次仍带 `interpreter` 与 `interpreter_source`；模型预览只在解释器与请求不同，或工作区虚拟环境替换了默认解释器时多显示一行。

## 环境变量

| 变量 | 作用 | 文档 |
|---|---|---|
| `DEEPSEEK_API_KEY` | DeepSeek API Key | [接入 DeepSeek](./deepseek.md) |
| `DEEPSEEK_BASE_URL` | 覆盖 DeepSeek 接口地址 | [接入 DeepSeek](./deepseek.md) |
| `DEEPSEEK_CODE_DATA_DIR` | 数据目录 | [数据目录](./data-directory.md) |
| `DEEPSEEK_CODE_COORDINATION_DIR` | 本地协调目录 | [本地协调](./local-coordination.md) |
| `DEEPSEEK_CODE_EXPERIMENTAL_AGENT_TEAMS=1` | 启用代理团队工具 | [代理团队](./agent-teams.md) |
| `DEEPSEEK_CODE_RESOURCE_MONITOR` | 覆盖内置系统资源监控开关（`0`/`1`/`true`/`false`） | [系统资源监控](#系统资源监控) |
| `CLAUDE_BRIDGE_OAUTH_TOKEN` | 远程控制服务的 token | [远程控制](./remote-control.md) |
| `TEAM_SYNC_TOKEN` | 团队同步客户端 token | [团队同步](./team-sync.md) |
| `TEAM_SERVER_TOKENS` | 团队同步服务端的 token 与团队映射 | [团队同步](./team-sync.md) |
| `NO_COLOR` | 设为任意值时不输出颜色 | |

## 常用启动参数

顶层选项放在子命令之前。`-p`、`-n` 在子命令后可能另有含义，例如 `dcl query -p "任务"` 的 `-p` 是 `--prompt`，`dcl init -n 示例` 的 `-n` 是 `--name`。具体用法查 `dcl <子命令> --help`。

### 项目和会话

- `-C, --path <目录>` 选择项目，默认当前目录。`--add-dir <目录>` 追加可信目录，可重复。`--ide` 仅在恰好一个编辑器扩展匹配工作区时自动连接。
- `--data-dir` 选择[数据目录](./data-directory.md)，`--coordination-dir` 单独选择[本地协调目录](./local-coordination.md)。
- `--name <标题>` 保存会话标题。`--session-id <UUID>` 指定未用过的新 ID。`-w, --worktree [名称]` 为新会话创建独立 Git 工作树，不填名称自动生成，退出后保留。用 `/worktree status` 查看。
- `-r, --resume <ID>` 与 `-c, --continue` 二选一，后者恢复本项目最近的会话。加 `--fork-session` 复制到新会话再继续。恢复或分叉都不能同时用 `--session-id` 或 `--worktree`。见[恢复会话](./index.md#恢复会话)。
- `--role agent`（默认）、`--role router`（[Super Agent](./super-agent.md)）或 `--role supervisor`（[Checkpoint](./orchestration.md#checkpoint)）选择会话角色，独立于权限模式。`--agent-teams` 启用实验性[代理团队](./agent-teams.md)。
- `--init` 或 `--maintenance` 在启动时运行相应的设置 Hook；`--init-only` 运行初始化 Hook 后退出，不请求模型，不能配合工作树、分叉或流式输入。两个初始化选项均与 `--maintenance` 互斥。它们不同于创建项目说明的 `dcl init`。

### 模型和提示词

- `-m, --model`（也可用 `CLAUDE_MODEL`）、`--provider`、`--base-url`（也可用 `API_BASE_URL`）、`--api-key-env`、`--api-format anthropic|openai` 见[模型与提供商](./providers.md#启动参数)。`--auto-route` 仅允许新会话使用[已配置的轻量模型路由](./index.md#按任务找子命令)，不能与 `--provider`、`--model`、`--resume` 或 `--continue` 同用。
- `--effort` 可选 `off`、`low`、`medium`、`high`、`xhigh`、`max`。`--max-tokens` 用正整数指定[输出上限](./output-limit.md)，不是上下文窗口。
- `--system-prompt` 与 `--system-prompt-file` 二选一，提供系统提示词；`--append-system-prompt` 与 `--append-system-prompt-file` 二选一，在其后追加文字。文件须为 UTF-8。`--prompt-origin typed|generated` 标明转交给进程的位置参数来自输入还是自动生成，默认 `typed`。

### 权限与隔离

- `--permission-mode` 选择[权限模式](./permissions.md#权限模式)，默认 `auto`，可选配[分类器](./auto-mode.md)。`--allowed-tools`（`--allowedTools`）本次免确认，仍受拒绝规则和计划模式约束；`--disallowed-tools`（`--disallowedTools`）本次拒绝，普通 bypass 也遵守。多个工具名后用 `--` 隔开任务文本。
- `--dangerously-skip-permissions` 以 bypass 启动；`--allow-dangerously-skip-permissions` 是兼容开关，普通启动已允许切换。`--sandbox` 本次覆盖沙箱模式，值见上表。
- `--full-access`（`--yolo`）默认进入 bypass，在 bypass 下还会忽略拒绝规则和沙箱。若显式选了其他模式，不会仅因这个标志就切到 bypass。只在可丢弃环境使用，注意[请求记录](./request-recording.md#开启与关闭)。

### 脚本和诊断

- `-p, --print` 或 `-n, --no-interactive` [非交互执行](./non-interactive.md)。`--max-turns` 和 `--max-requests` 分别限制每条用户消息的运行轮数和模型请求次数，默认都不限。`--json-schema` 传入 [JSON Schema 字符串](./structured-output.md)。
- `--output-format` 可用 `text`（默认）、`json`、`stream-json`。`--input-format` 默认 `text`，用 `stream-json` 时输出也须选 `stream-json`。流式输入支持 `--replay-user-messages` 回显已接收消息和 `--permission-prompt-tool stdio` 交给宿主审批；流式输出支持 `--include-partial-messages`。见 [SDK](./sdk.md)。
- `--ax-screen-reader` 使用平铺输出，禁用边框、动画、鼠标捕获和全屏。`-v, --verbose` 增加事件或日志详情。
- `-d, --debug [类别]` 开启诊断，可用 `--debug api,hooks` 等形式选择 `api`、`hooks`、`mcp`、`lsp`、`skills`、`permissions`、`cli`。`--debug-file <文件>` 追加脱敏的 UTF-8 诊断；`--record-requests` 则记录**未脱敏**的模型通信，包括 HTTP 请求和 WebSocket 逻辑请求，不保存原始 WebSocket 帧。
- `--info` 显示版本、操作系统、启动目录、数据目录和引擎；`-V, --version` 只看版本；`-h` 看摘要，`--help` 看完整帮助。

## 环境变量名称迁移

运行控制变量统一使用 `DEEPSEEK_CODE_` 前缀，旧的 `CLAUDE_CODE_` 名称不再生效。

- `DEEPSEEK_CODE_MAX_TOOL_USE_CONCURRENCY`：工具并发上限，默认 10，必须为正整数。
- `DEEPSEEK_CODE_SESSIONEND_HOOKS_TIMEOUT_MS`：退出 Hook 总等待预算，默认 1500 毫秒，必须为正整数。
- `DEEPSEEK_CODE_STOP_HOOK_BLOCK_CAP`：Stop Hook 阻止次数上限，默认 8；0 表示不设上限。
- `DEEPSEEK_CODE_GOAL_CONTINUE_CAP`：`/goal` 在没有新输入时最多自动继续几轮，默认 50；0 表示不设上限。发一条消息即重新计数。
- `DEEPSEEK_CODE_EXPERIMENTAL_AGENT_TEAMS`：启用团队功能，支持 1、true、yes、on。

修改进程环境变量后，重新启动应用及对应 Worker。外部引擎协议变量和敏感信息脱敏中的旧名称不属于旧配置兼容。
