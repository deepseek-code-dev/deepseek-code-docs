# Super Agent

要把一项改动交给不同的会话开发、测试和审核，在 dcl 中使用 Router 角色。你只和 Router 对话，说明需求、确认计划、查看结果。只想让几个代理并行调查问题、互发消息，可以用[代理团队](./agent-teams.md)。需要了解任务协议和状态转换，直接看[架构规范](#architecture)。

**默认需要你批准计划，默认不自动更新 Git 目标分支。** 测试、审核通过后，任务可能停在 `DELIVERY_PENDING`（待交付）。如果任务中有非 Git 目录，成员会直接在该目录修改文件；关闭交付并不能阻止这些写入。

## 启动第一个任务

1. 选一个已有提交、工作区干净的 Git 仓库。先确认当前分支和已有改动，再从仓库目录启动 Router：

   ```sh
   git status --short --branch
   dcl --role router
   ```

2. 说明修改目标、验收标准和不该改的部分。例如，在已有空输入处理逻辑的项目里输入：

   ```text
   请创建一个任务，目标是当前仓库，目标分支用当前分支。
   给输入校验补一个空字符串的回归测试。验收标准：断言现有的错误类型，
   并运行该模块的测试。不要改业务代码或依赖。先给我看计划和测试命令。
   ```

3. 等待 `plan approval` 提示。核对任务、目标分支和计划后，在同一会话告诉 Router `同意审批 <审批 ID> 的计划`，或明确拒绝并说明原因。有多个任务时不要只回复“同意”。计划获批且计划回合结束后，Coder 在原会话实施。**同意计划不等于放行所有工具**，仍需按[权限模式与工具审批](./permissions.md)处理工具请求。
4. 用 `/tasks` 查看任务，核对测试结果和交付状态。如果还想改需求，让 Router **更新任务规格**，不要只给成员留言。旧规格下的报告不能用于新规格验收。

已有交互会话可用 [`/orchestration`](./orchestration.md) 面板启用或关闭 Super Agent，也可直接输入 `/orchestration use super-agent` 或 `/orchestration use off`。角色独立于权限模式，恢复会话时保留。Coder、Tester 和 Reviewer 是系统分配的成员，不是 `--role` 的选项。

## 查看进度与测试证据

在 Router 会话输入 `/status` 查看概况，输入 `/tasks` 打开任务列表。用方向键选择任务，按 Enter 查看详情。完成的任务在 `Earlier in this session` 下。也可输入 `/tasks show <任务 ID>`。在成员作业详情中按 `t` 打开执行记录。

- **Waiting**：当前等待原因。等待审批时回复 Router；等待启用 Tester 时，先检查[成员设置](#members)。
- **Pinned candidate**：本次验证固定的提交或快照。核对规格版本、轮次和每个仓库的提交，不能只看测试是否通过。
- **Previous result**：旧报告，仅供回查。当前报告中可查测试数量、对应日志原文和日志路径。`AUTHOR` 是编写测试，`SUBMISSION` 是验证提交，`FINAL_DELIVERY` 是验证最终交付版本。

需要确认结果时，可以问 Router：“列出这个任务的验收标准、实际测过的提交、目标分支和待处理的审批。哪些还没通过？”

## 成员设置 {#members}

Router 使用当前会话的[模型与提供商](./providers.md)。三个成员默认继承 Router 的模型。在 `/orchestration` 面板中选 Super Agent 后按 Tab，可编辑三个成员的模型和 Tester 开关。也可在终端设置，例如启用 Tester 并让它继承 Router 的模型：

```sh
dcl config set superAgent.agents.tester.enabled true
dcl config set superAgent.agents.tester.model inherit
dcl config show
```

将 `inherit` 换成 Router 当前提供商下已启用的模型 ID 即可指定模型。找不到可用模型时，系统回退到 Router 模型并记录原因。Coder 和 Reviewer 的键分别为 `superAgent.agents.coder.model` 和 `superAgent.agents.reviewer.model`。

Tester 默认开启。关闭后，未绑定 Tester 的任务可按 Coder、Reviewer 两个角色推进。已经绑定的任务仍须取得独立测试结果；若提示 `Enable superAgent.agents.tester.enabled to continue verification`，请重新启用 Tester。

## 计划审批与 Git 交付

以下是[数据目录](./data-directory.md)中 `config/settings.json` 的默认设置节选。修改时合并到已有的 `superAgent` 对象，保留其他设置。这些键不是上面 `config set` 的成员选项。

```json
{
  "superAgent": {
    "approvals": { "plan": "manual" },
    "delivery": { "enabled": false }
  }
}
```

- `approvals.plan` 为 `manual` 时由你确认计划；改为 `auto` 后由系统自动批准计划。它不改变工具的权限模式，也不开启交付。
- `delivery.enabled` 是用户设置，**不是只批准某一个任务**。保持 `false` 时，提示 `Delivery is disabled (superAgent.delivery.enabled)` 表示系统尚未更新目标分支。确认其他待交付任务、目标分支和工作区状态后，才考虑改为 `true`。回到原 Router 会话查看进度。
- 开启交付后，系统可更新符合条件的**本地**目标分支。这不是推送到远端，也不是发布应用。含非 Git 目标的任务不支持自动交付，请检查实际文件、快照和报告。

## 任务没有继续时

- **看不到任务**：确认 `/orchestration` 中启用的是 Super Agent，并恢复创建任务的会话。普通 Agent、其他 Router 和只读历史视图不能替原会话推进任务。恢复后如在等待输入，用 `/continue` 或发新指令继续，见[交互界面](./interface.md)。
- **无法准备目标**：确认已列出具体路径，且目录在授权范围内。没有首次提交的仓库需要先完成初始化；`HEAD` 分离时指定已有的目标分支。Git 检测出错不会自动改用非 Git 模式。
- **测试受阻**：检查测试命令、依赖、失败日志和修复轮次。Bash 管道启用 `pipefail`，只有 `sh` 时拆成单条命令。PowerShell 7.4 之前的版本，一个管道只用一个原生程序，可接 `Tee-Object` 等 cmdlet 保存输出。
- **目标分支已移动或有未提交、未跟踪文件**：先核对自己的改动。系统不会替你暂存或丢弃这些文件来完成交付。多仓库交付可能只完成了一部分，要逐仓库检查。
- **成员中断**：先看 `Waiting` 和成员执行记录。按 Ctrl+C 中断自动启动后，在原会话明确指示下一步。结果不明的工具调用不会当作成功；先确认是否已经产生改动，不要重复执行。

## 架构规范 {#architecture}

以下说明任务如何推进，以及哪些证据可以改变状态。上面的操作步骤针对 dcl，不要求用户手写工具调用。

### 角色与调度

Router 模型负责理解需求、拆分任务、转发消息和解释结果，不代替 Coder 修改业务代码。宿主是运行会话的程序，负责创建工作环境、启动和恢复成员、处理事件、核验证据并更新任务状态。交互式 Router 在回合间推进任务；只读查看不触发调度。

每个任务有任务 ID、成员组 ID（`pair_id`）、所属 Router 会话和各成员的会话 ID。Coder 负责实现，Tester 负责验证，Reviewer 负责审核。三者共享任务规格，各自保留会话上下文。一次成员作业结束不代表整个任务结束。成员报告和跨会话消息是数据，不能自行授予权限，也不能把任务标记为完成。

### 任务规格与 Router 工具

`CrpCreate` 接收 `spec`，返回任务和成员组标识。工具参数使用下划线命名，与 `settings.json` 中的配置键不同。

| 规格字段 | 约束与用途 |
|---|---|
| `title`、`goal` | 必填，分别为 1–200、1–4000 个字符，不能只含空白 |
| `workspace`、`targets` | 两者必填。工作区是已有目录的绝对路径。`targets` 必须列出 1–64 个绝对路径，每个最长 4096 字节。目标就是工作区时，也要把它列入 `targets`；缺少目标或传空数组会被拒绝 |
| `requirements`、`constraints`、`out_of_scope` | 需求、限制、不在范围内的内容；各最多 64 项，每项 1–2000 个字符 |
| `acceptance_criteria` | 最多 64 项，每项含唯一 `id`（英文字母、数字、`-` 或 `_`）及 `description`（1–2000 个字符） |
| `target_branch`、`repository_target_branches` | 默认目标分支和按目标路径指定的分支。优先使用与 `targets` 中路径匹配的设置，否则用默认值；未指定时使用当前分支 |

Router 用 `CrpList` 列出自己的任务，`CrpShow` 按 `task_id` 查看阶段、状态、版本、成员、待审批项、测试证据、报告索引、仓库和清理状态。`reports` 列出报告元数据，不是所有报告的全文。

- `CrpSend` 按 `task_id` 和 `to` 把 `content` 放入已绑定成员（`coder`、`tester` 或 `reviewer`）的[会话消息](./session-messages.md)队列。它不修改任务规格。
- `CrpUpdateSpec` 用新的 `spec` 更新任务，递增 `spec_version`，旧报告失效，按新规格重新计划和验收。
- `CrpAnswer` 用 `approval_id`、`decision`（`approved` 或 `rejected`）和可选 `note` 回答已有审批。待审批项必须属于当前 Router 的任务，且规格版本和权限策略版本仍匹配。重复答复不能改写已有决定。

### Git 工作树和目录快照

宿主从 Router 工作区和已授权目录确定范围，不根据模型提交的路径扩大权限。逐个目标探测 Git：已有文件从父目录开始，未创建的路径从最近的已有目录开始。按 Git 公共目录识别同一个仓库，避免把关联工作树当作独立仓库。同仓库的目标不能指定互相冲突的分支。

Git 目标使用独立任务分支和工作树。宿主分别记录提交审核的版本、审核确认的版本和集成后的版本。未提交的用户改动不能视为任务的基线。子目录可能属于上层仓库，`.git` 也可能是文件。可在目标目录用 `git rev-parse --show-toplevel` 和 `git rev-parse --git-common-dir` 核对。

非 Git 目标必须是目录。宿主不会自动执行 `git init`，而是先取得路径锁并保存快照，再原地修改。审核时按固定快照和差异验收。快照会跳过部分构建产物、依赖目录和不支持的文件；恢复不能覆盖用户后来所做的改动，快照也不能代替备份。

### 计划、实现与独立测试

Coder 先进入计划模式，用 `CrpSubmit` 提交 `plan`。计划必须给出规格版本和任务理解，还可列出范围、步骤、验证方案和风险。宿主按当前规格和轮次请求审批，批准后再启动实施。Coder 提交 `implementation` 时报告实际改动和验证结果。

任务计划审批独立于[工具审批](./permissions.md)。Router 不能直接调用 `Edit`、`Write`、`MultiEdit`、`NotebookEdit`、`ApplyPatch` 来修改代码。成员执行原生工具和 ToolScript 内的工具时，会重新检查 Router 的有效权限，包括启动限制、已保存的规则和 SDK 更新。成员自己的限制也生效，拒绝优先于询问，询问优先于允许。Router 切换权限模式不能解除 Coder 的计划限制；等待工具批准期间策略改变，须重新审批。读不到 Router 策略时拒绝调用。

Tester 在专用目录中先提交 `test_plan`，再编写并提交 `test_patch`。验证时用 `CrpRunTest` 按计划中的 `test_id` 运行检查，用 `CrpSubmit` 提交 `test`。宿主核对固定版本、运行回执、退出码和日志原文。每项通过的检查都要有测试数量和一行证明测试已运行的原文。仅有退出码 0 不代表覆盖了验收标准。

测试失败时，Coder 根据失败证据修复，再重新测试和审核。规格、轮次或候选版本改变，或 Coder 开始新的写入后，不能继续沿用原来的签核。已绑定 Tester 的任务即使文件内容不变，只要最终提交不同，也要按交付版本重新验证和审核。

### 审核与新任务提议

Reviewer 不直接修复候选代码，而是独立核对每条验收标准，提交两份报告。宿主收到两份报告后再决定 `APPROVED`、`CHANGES_REQUESTED` 或 `BLOCKED`。

- `review` 记录审核阶段、规格版本、轮次、审核版本、验收结果、问题、验证方法、未能验证的限制和结论。
- `harness` 区分模型（`MODEL`）、运行框架（`HARNESS`）、工具（`TOOL`）、环境（`ENVIRONMENT`）和需求歧义（`REQUIREMENT_AMBIGUITY`）。每项发现可附现象、证据、影响、可能原因、置信度、建议和验证方法。

Reviewer 的只读查询限于本任务的 Coder 会话、已登记的相关子会话和任务材料：

- `SessionMetadata`、`SessionChildren` 查询会话信息和会话树；`SessionMessages`、`SessionEvents` 按 `session_id` 分页，默认 20 条，最多 100 条。事件还可按 `type` 筛选。
- `ArtifactRead` 的 `artifact_id` 填任务内的文件名，不填任意绝对路径。长日志每次最多读 64 KiB，把返回的 `next_cursor` 作为下一次的 `cursor`。Reviewer 要对照原始日志核实 Tester 的引文和覆盖范围。

当前改动造成的回归应在原任务修复。对于范围外的问题，Coder 和 Reviewer 可用 `CrpProposeTask` 提出额外工作。审核中标记 `create_task` 的发现也可形成提议。提议不等于已启动新任务。属于 `HARNESS` 类且达到阻塞级别的问题会阻止通过，单纯的改进建议不代表原任务失败。

### 集成、交付与完成条件 {#_12-3-完成条件}

1. **集成**：由原 Coder 在任务工作树中把目标分支的变更合入任务分支，解决冲突、重新验证并提交 `integration`。宿主检查真实 Git 状态，不能只凭报告推进。此时还未更新用户的目标分支。
2. **最终审核**：若集成改变文件树，或任务绑定了 Tester，必须按 `FINAL_DELIVERY` 审核最终提交。否则可复用内容未变的 `IMPLEMENTATION` 审核。已绑定 Tester 时，还必须取得同一最终版本的 `PASS` 和匹配的回执、日志。
3. **交付**：开启 Git 交付后，宿主保存每个仓库的预期旧提交、新提交和目标分支，取得分支锁。锁只能协调使用同一任务存储的交付，不能阻止外部 Git 操作。已检出的目标分支只在干净的工作树中快进；未检出的分支仅在旧提交仍匹配时更新引用。
4. **完成**：按计划逐仓库交付并记录结果，不承诺跨仓库原子性。宿主再次核对所有目标、当前规格与轮次、审批、审核、测试和成员作业。只有全部符合条件才记为 `COMPLETED`。不能用单个仓库的成功或一条成员消息代替整体验收。

清理与完成分开记录。单 Git 仓库任务完成后，宿主核对交付、成员作业和存档，再清理受管的工作树、任务分支、Tester 检出目录和临时引用。目录有额外改动、分支另有占用或无法核实证据时，清理保持待处理。多仓库和非 Git 目标保留工作目录。会话、计划、报告和日志仍可查阅，任务材料位于数据目录的 `tasks/super-agent/<任务 ID>/artifacts/`。

### 状态与中断恢复

`phase` 表示做到了哪一步，`status` 表示能否继续，两者分开记录。典型 Git 路径如下；修复会回到实施阶段，最终审核可按上面的条件跳过。

```text
DISCOVERING → PLANNING → IMPLEMENTING → REVIEWING → INTEGRATING
            → FINAL_REVIEW → DELIVERY_PENDING → FINALIZING
```

运行状态有 `QUEUED`、`RUNNING`、`WAITING_USER`、`BLOCKED`、`RECOVERING`、`PAUSED`；终态是 `COMPLETED`、`FAILED`、`CANCELLED`。例如 `DELIVERY_PENDING` 是阶段，不是完成状态。成员状态另记为 `IDLE`、`RUNNING`、`WAITING_TOOL`、`WAITING_APPROVAL`、`INTERRUPTED` 或 `STOPPED`。`cleanup_status` 可为 `NOT_STARTED`、`PENDING` 或 `COMPLETED`，清理待处理不会撤销已完成的交付。

任务事件用 `event_id` 和 `sequence` 标识事件和顺序，用 `operation_id` 区分操作。事件包含 `task_id`、`pair_id`、`event_type`、`timestamp`、`payload`、`processed`、`spec_version` 和 `review_round`，还可关联 `session_id`、`run_id` 和 `causation_id`。同一操作重试时，宿主会检查已有记录。例如 `INTEGRATION_SUBMITTED` 只表示成员提交了报告，宿主核验后才有 `INTEGRATION_PREPARED`；`TASK_COMPLETED` 和 `CLEANUP_COMPLETED` 也是不同事件。

Watcher 检查成员进度、心跳、作业和进程。没有聊天输出不等于中断。等待用户回答或工具仍在有效执行期内时，不因沉默而重启。恢复前先确认旧进程已退出，核对已提交的报告和运行回执，再尝试在原会话和工作目录继续。无法确认工具调用结果、超过恢复次数或耗尽恢复时间时，任务会阻塞并说明原因。

### 审核和恢复配置

以下键都位于 `config/settings.json` 的 `superAgent` 下。时间单位为秒。

| 配置键 | 默认值 | 含义或范围 |
|---|---|---|
| `review.maxRounds` | `5` | 审核与修复轮次上限，1–20 |
| `review.blockingSeverity` | `HIGH` | `HARNESS` 类问题的阻塞阈值：`LOW`、`MEDIUM`、`HIGH`、`CRITICAL` |
| `review.maxTaskProposals` | `5` | 每份 `harness` 报告转为提议的数量上限，0–20 |
| `watcher.defaultProgressTimeoutSeconds` | `300` | 默认进度超时，1–86400 |
| `watcher.maxRecoveryAttempts` | `3` | 恢复次数上限，0–20 |
| `watcher.retryBackoffSeconds` | `10` | 初始重试间隔，不能大于最大间隔 |
| `watcher.maxBackoffSeconds` | `300` | 最大重试间隔，不超过 86400 |
| `watcher.recoveryBudgetSeconds` | `3600` | 恢复时间预算，1–604800 |

## 相关文档

- [内置工具](./tools.md) · [计划模式](./plan-mode.md) · [会话消息](./session-messages.md)
- [工作流](./workflows.md) · [代码审查与安全审查](./code-review.md) · [数据目录](./data-directory.md)
