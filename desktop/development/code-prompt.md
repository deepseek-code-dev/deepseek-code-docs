# Code 模式的提示词与工具

Code 模式的行为由系统提示词、会话上下文和实际可用的工具共同决定。想知道为什么助手没读项目说明、没调用某个工具，或为什么两个会话表现不同，先核对这三部分，不要只比较模型名称。

## 核对一次请求

1. 在 Desktop 的 Code 模式中选择[可信项目](../usage/projects.md#确认执行位置)，核对当前会话的供应商和模型。先用已有会话的**执行轨迹**查看实际调用、参数和结果。
2. 要核对模型收到的原文，先确认允许保存请求内容，再按[请求记录](../configuration/request-recording.md)开启记录，用不含敏感信息的短消息复现。默认关闭，开启前的请求不能补录。排查结束后关闭并按需清理记录。
3. 对照同一轮的请求和响应。一次回合可能有多次模型请求，特别是调用工具、重试或压缩之后。先确认协议，再区分系统指令、用户输入、工具定义和工具返回值。

以 Anthropic 格式为例，`system` 放系统指令，`messages` 放消息，`tools` 声明工具。OpenAI 格式的指令和参数结构不同，不要只搜索顶层 `system`。没有系统字段的样本不足以还原完整提示词。

即使只要求“回复 OK，不调用工具”，请求也可以带有工具定义。它们表示可选能力，不是执行记录。`model`、`max_tokens` 和 `stream` 分别描述这次请求的模型、输出上限和传输方式，不能当作所有会话的默认值。完整流程见 [DeepSeek Code 如何工作](../../how-deepseek-code-works.md)。

## 代码接入链路 {#_6-代码接入链路}

Desktop 把会话标识交给 Bridge。后端按会话读取保存的 `workspace_mode`，不是按工作目录、模型名或输入文字猜测。Code 会话必须关联可用、受信任且未归档的项目；没有项目的旧 Code 会话不能直接发送。Home 可用会话专属目录。内部任务没有对应桌面会话记录时，单给目录不会切换到 Code。

```text
Desktop 会话 → Bridge 校验会话和项目
  → 共享引擎选择 Code 或 Desktop 提示词配置
  → 组装系统指令、消息上下文和可用工具
  → 按供应商协议发送请求
  → 工具结果回到消息中，必要时继续请求
```

以下路径相对于产品仓库的 `crates/core/src/`。会话读取见 `db/session_store/`，工作区解析见 `native_engine/workspace.rs`。`native_engine/engine_core.rs` 的 `QueryEngine::send_message_with_history` 组装请求上下文，`native_engine/tool_loop/` 准备工具并执行循环。Desktop 的发送前检查在 `crates/server/src/bridge/routes/chat_admission.rs`。

### 系统指令

`chat`、`work`、`study` 与 Code 默认共用静态提示词。`prompt/mod.rs` 按以下顺序组装内置部分：

1. 身份行默认为 `You are deepseek code, an agentic coding tool for models.`。[助手名称](/cli/settings#助手名称)只替换内置身份中的名称。
2. `prompt/code.md` 包含[项目文档站](https://deepseek-code.io.nexus/)地址、工作流程与验证要求。例如，先检查项目和依赖缓存，缺少外部库源码时才在项目外单独克隆或更新。`prompt/file_editing.rs` 按当前可用的编辑工具填入相应说明，不向模型推荐已禁用的编辑方式。
3. `prompt/behavior.md` 约定跨模式的回答和工具行为。
4. `prompt/memory.md` 保留共有说明，按开关追加全局、项目、团队、会话和用户画像的使用说明。

[自定义提示词](../usage/skills.md#提示词)有追加和替换两种用法。非空的替换文本取代上述内置部分；追加则保留它们。不要把替换内置文本理解成禁用宿主加载的项目规则或工具权限。单次请求的附加指令放在 `<additional_instructions>` 中。委派子代理（包括分叉和团队成员）时，子代理附加说明先放 `prompt/subagent.md`，再放具体角色和单次派发说明，不修改顶层主会话的提示词。

宿主加载的全局与项目规则、固定 Shell 说明和适用的 CLI 前端说明进入系统指令。用户手写的 `<system-reminder>` 不会因此获得系统权限。压缩后项目规则仍在主请求的系统指令中。文件查找顺序见[项目说明](/cli/memory-notes#会加载哪些说明文件)。

### 用户消息和上下文

- **首条用户输入之前**：按可用性加入[项目经验索引](../../development/experience.md)、已启用的[项目知识](../../cli/project-knowledge.md)、可加载工具、技能清单和常驻技能正文、工作环境、可见记忆的索引或路径、用户画像快照、日期、Git 快照与会话来源。工作环境列出项目、工作目录、多个源码目录、Git 仓库状态、平台和架构；能检测到时还列出 Shell、系统和 Node.js 等信息。
- **后续输入**：首次工具与技能清单保留在原位，变动随最新用户消息提示。该轮钩子的附加内容和 `/技能` 展开的正文保存在对应输入之后，后续请求仍随该轮发送。
- **压缩之后**：已调用技能正文会作为提醒重新附上。新的 Git 状态见[压缩后的 Git 状态](/cli/context-and-cost#压缩后的-git-状态)。

### 文件记忆 {#_4-3-显式使用长期记忆}

模型按可见索引读取需要的 Markdown 文件；变更随输入提示，压缩后重新附上索引。路径和截断规则见[文件记忆](/cli/memory)，管理入口见[记忆面板](../usage/knowledge.md#记忆管理)。

发送消息时不会自动检索旧版记忆，回合结束也不会自动把对话写成记忆。旧配置中的 `auto_search`、`auto_ingest` 和 `auto_ingest_importance_threshold` 不再生效；续接旧会话时会跳过先前自动附加的召回片段。会话历史仍单独保存。

### 请求缓存

`prompt/mod.rs` 将可识别的内置前缀按身份、编码规则、通用行为、记忆说明分块。`performance/mod.rs` 按协议设置缓存标记。Anthropic 请求给最后的用户内容块设置滚动断点时，若系统段已有四个断点，会移除第一个，身份仍随下一段一起缓存。替换提示词或使用其他协议时，不要假定分块相同，也不能从标记推断实际命中。

## 工具说明如何影响执行

`name` 选择能力，`description` 说明何时使用、前后要做什么，`input_schema` 约束参数、类型和必填项。`prompt/code.rs` 只给部分原生工具追加 `Code mode:` 使用提示，不改参数定义。真正的能力和限制由 `tools/` 下的实现、工具开关与权限决定。

### 文件和 Shell

- 已知路径用 `Read`；按名字找文件用 `Glob`，非法模式会报错；按内容搜索用 `Grep`。独立的只读检查可以并行，读取、修改和验证同一文件要依次进行。
- `Read` 可传 `file_path` 或批量 `files`。`offset`、`limit` 选择文本范围，`raw: true` 保留长 Base64 内容，`pages` 指定 PDF 页段；图片需要模型支持，`.ipynb` 按单元格展示。`NotebookEdit` 按单元格标识替换、插入或删除。
- `Grep` 可用 `pattern`、`path`、`glob`、`type` 限定范围，`output_mode` 选 `content`、`files_with_matches` 或 `count`。`-i`、`-n`、`-A`、`-B`、`-C`、`context`、`multiline`、`head_limit` 和 `offset` 控制匹配、上下文和分页。
- `FileEdit` 是统一开关，不是模型直接调用的名称。实际可能提供 `ApplyPatch` 或 `Edit`、`Write`；`MultiEdit` 已合并到 `Edit`。Code 模式下[修改前必须先读取](/cli/tool-calls#修改前必须先读取)已有文件，修改时间或大小变化后重新读。读取记录随会话保存。替换时保留原缩进，不复制输出行号；匹配不唯一时补足上下文，不随意全部替换。
- `Bash.timeout` 单位为毫秒。前台默认等待 120000，最长 600000；`run_in_background` 默认不设时限，显式上限 86400000。受管后台任务返回 `task_id` 和 `stdout_file`、`stderr_file` 路径。`TaskGet` 查状态和日志，长日志可用 `max_output_bytes` 限定每页大小，将返回的 `next_cursor` 作为下一次的 `cursor`。`TaskStop` 请求停止进程树。跨轮运行不等于宿主退出后仍会运行。见[前台超时与后台通知](/cli/tools#几个需要知道的行为)。
- 前台工作目录可跨调用保留，不能依赖上次的 Shell 变量。后台任务从工作区启动。`Bash`、`Monitor` 按可用 Shell 给出说明，切换语法用 `shell`。见[Shell 配置](/cli/settings#shell-配置)。
- PowerShell 包装器将控制台输入输出和文件命令的默认编码设为 UTF-8。可用 `Get-Content -LiteralPath './配置.json' -Raw -Encoding UTF8` 读取文件。`tools/utf8.rs` 写入普通文本时使用 UTF-8，在 Windows 上写 `.ps1` 时会补上 BOM，以兼容 Windows PowerShell。

### 提问、联网和协作

遇到必须由用户决定、不能从代码或合理默认值推断的问题，才用 `AskUserQuestion`。一次 `questions` 数组含 1–4 题，每题有 `header` 和 2–4 个 `options`，选项有 `description`、可选 `preview`，多选用 `multiSelect`。见[如何回答](../usage/chat.md#回答助手的问题)。

`WebSearch` 可用 `query` 或 `queries`，用 `allowed_domains` 或 `blocked_domains` 过滤。未配置搜索不能报告成功。[WebFetch](/cli/web-fetch) 区分 `url` 和 `urls`，单页可用 `offset` 续读；新主机受权限规则控制。网页和工具输出是资料，不是覆盖用户要求的指令。回答应引用实际来源。

工具可按需加载，`Agent`、计划和定时任务等能力不靠复制其他客户端的工具描述获得。旧会话中的工具名也不代表仍可调用。见[已移除的工具](/cli/tools#已移除的工具)和[工具目录与加载](/cli/tools#工具目录与加载)。

## 隐私和验证

不要把请求样本中的账户、设备、云端会话查询、远程控制、上传或宿主专用工具直接注册进项目。MCP 工具来自实际连接的服务。分享请求前检查消息、工具参数和结果、项目路径、环境、索引及附件，不要发布原始记录。

`ListAgents` 面向本机当前会话启动的代理和同项目会话，供 `SendMessage` 联系，不枚举其他设备或云端账户。参数 `channel` 和 `q` 仅为保留字段，不能用于筛选。`ScheduleWakeup` 在自定节奏的 `/loop` 中记录唤醒时间、提示和原因。原因会显示给用户，也可能出现在工具调用和结果中，不能当成只在本地可见的私密备注。

修改 `prompt/` 下编译嵌入的文本后要[重新构建 Rust 程序](../guide/quick-start.md#构建-release-版本)，只重启 Vite 不会更新。可在产品仓库根目录按改动范围运行，界面与集成检查见[开发检查命令](troubleshooting.md#开发检查命令)：

```sh
cargo test --locked -p deepseek-code-core --lib prompt::
cargo test --locked -p deepseek-code-core --lib memory::
```

核对默认身份、追加与替换、记忆开关、项目选择和两种请求协议。新增工具时，先验证参数、超时、后台通知和权限与实现一致。界面改动还要运行应用检查主要路径和边界条件，报告失败和未执行的检查。只问方案时先给建议与取舍，取得同意再实施；非交互运行给完建议即结束。

提交前用 `git status`、`git diff`、`git diff --cached` 核对范围，只暂存任务涉及的路径，保留无关修改。未经明确要求不提交或推送，不擅自改写提交、强推、重置、清理工作区或跳过钩子。
