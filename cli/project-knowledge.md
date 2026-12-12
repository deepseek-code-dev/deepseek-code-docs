# 项目知识：概览与区域卡片

项目知识**默认关闭**。要让新会话使用仓库里的概览和卡片，运行 `dcl config set knowledge.enabled true`，或在会话的 `/config` 中打开 **Project knowledge**。关闭时不会注入知识块，也不会提示卡片变化或建议读卡；`dcl doctor knowledge` 仍能检查文件。

如果经常要在多个模块间找入口，可以先为一个区域写卡片，检查它能否减少重复搜索。概览会占用上下文，代码变化后还要维护卡片。只需记录某个已验证的修复时，用[项目经验](../development/experience.md)。

想知道「请求从哪儿进、跨了哪些模块、改动后该跑哪些测试」，可以给这个区域写一张知识卡片。卡片和概览都放在仓库的 `.agents/knowledge/` 下，随代码提交。它们和[项目经验](./doctor.md#不经模型的检查)解决的问题不同：经验记一次故障的症状、根因和修复；卡片说明一片代码如何协同工作。

## 用概览找到卡片

`OVERVIEW.md` 是项目总图，可写架构、主流程和跨模块约束。概览和卡片的标题、正文都用用户在本次会话中使用的语言。正文中只有地图条目的格式固定：`- <区域名>: <路径>, <路径> → <卡片>.md`。没有卡片时，箭头后写 `(no card)`。不论条目在哪个标题下，甚至没有标题，都能识别：

```markdown
---
name: overview
verified_at: <核实时的提交号>
watch: Cargo.toml, crates/*/Cargo.toml
---
## 区域地图
- 示例工程: examples → (no card)
- 请求路由: src/router, src/request.rs → routing.md
```

`watch` 列出值得重新核对概览的结构文件。区域列表用逗号分隔**实际路径**，不是表格；其他 Markdown 可以照常写，不参与区域检查。把示例里的 `verified_at` 换成你核对过代码的提交哈希，可用 `git rev-parse --short HEAD` 获取。

## 写一张卡片

例如 `.agents/knowledge/routing.md`：

```markdown
---
name: routing
description: 修改路由选择或请求分发时阅读
paths: src/router/**, src/request.rs
symbols: Router::dispatch
verified_at: <核实时的提交号>
---
## 职责
把请求交给对应的处理器。
## 入口与流程
请求从 `src/request.rs` 进入，经 `src/router` 的 `Router::dispatch` 选择处理器。
## 不变量与坑
未知的请求类型不能落入默认处理器。
## 改动时一起改
新增路由时，一起更新请求类型和分发测试。
## 测试
分别验证已注册和未知的请求类型。
```

`paths` 用逗号分隔路径模式；`symbols` 可省略。文件用 UTF-8，概览最多 6 KiB，单张卡片最多 8 KiB（均含文件头）。扫描工作区根目录和非隐藏的一级子目录，不跟随符号链接。同名卡片优先保留根目录版本，最多保留 100 张。

## Agent 如何维护，怎样审查修改？

引导语要求 Agent 先看概览；区域有卡就先读卡，再用源码核实。标为 `stale` 的卡只是线索。若本轮为弄懂一个区域查过多个文件，结束前应新建或更新卡片，只记核实过的文件和符号。引导语按本次请求可用的编辑工具说明怎么写：有 `ApplyPatch` 就用它，否则用 `Write` 新建、`Edit` 更新；没有编辑工具则报告需要改什么。核实旧卡后更新 `verified_at`，区域已删除才移除卡片。不要存凭据或原始日志。

卡片分节说明它负责什么、从哪里进入并如何执行、有哪些不变量和坑、哪些改动要一起做，以及怎样测试。已有文件若用另一种语言，局部修改沿用文件原有语言；只有整篇重写时才翻译，避免一份文件混用两种语言。

有卡但没有概览时，探索后创建 `OVERVIEW.md`。分节说明项目是什么、分层与依赖方向、主流程、区域地图、全局不变量，以及如何构建与验证。地图按区域名排序，每个区域一行。标题可按语言习惯命名，不需要照抄示例。

概览会进入新会话的首条消息，不需要每轮都改。只有增删或移动区域或 crate、主流程入口改变、发现全局不变量或新增卡片时才更新。让概览改动单独成一个 `docs(knowledge): …` 提交。审查时可用 `git show <提交> -- .agents/knowledge/OVERVIEW.md` 单看地图差异：逐项查路径和入口符号，确认不变量仍成立，再运行 `dcl doctor knowledge --strict`。诊断可发现失效路径，不能替你判断文字是否正确。

## 模型什么时候看到这些内容？

会话第一次请求时，首条用户消息在 `# Experience` 之后带上 `# Project knowledge` 提醒。它包含概览正文和地图中的过期标记；没有概览时，改发每张卡片的路径和说明，索引太长则只发数量和搜索提示。**卡片正文不会随索引发送。** 工作区没有可用概览或卡片、使用内部草稿工作区，或首次请求时已关闭开关，都不会出现这个块。接收项目经验的子代理也按自己会话的工作区和开关加载。

知识块按首次请求时的内容冻结，恢复会话也不会重新生成。首次请求时关闭、后来才开启的会话不会补发概览；如需概览，请新建会话。开启开关时，后续回合在当前用户消息上报告 `New knowledge:`（新卡片的索引行）、`Removed knowledge:`（移除的名称）和 `Overview updated:`（只列新增或改写的正文行），不重发整份概览。

当 `Read`、`Grep`（内容或文件列表）、`Glob` 或 CodeGraph 的 `codegraph_explore` 结果涉及 `paths` 覆盖的路径时，工具结果末尾会提示该读哪张卡片。例如：

```text
This area has a project knowledge card: .agents/knowledge/routing.md (read it before exploring further).
```

每个结果最多提示三张，每张卡片在同一会话只提示一次。如果已经用 `Read` 读了卡片，就不再提示；退出后恢复同一会话也不会重新提示。中途关闭后，下一回合不再附上已冻结的知识块，也不发新的变化提醒或工具提示。重新开启后，原先冻结的知识块仍可使用。

## 开关与诊断

`dcl config show` 可查看 `/config` 中 **Project knowledge** 的当前值。要开启、关闭或检查项目知识，可分别运行：

```bash
dcl config show
dcl config set knowledge.enabled true
dcl config set knowledge.enabled false
dcl doctor knowledge
dcl doctor knowledge --strict
```

诊断不会修改文件，关闭开关后也能运行。它列出概览大小、每张卡片的文件和状态，以及相应索引行的 token 估算（不是已发送的用量）。`unknown base` 表示无法用本地 Git 历史确认基准；`N files changed` 包含基准以来的提交和当前未提交的改动，同一文件只计一次。区域引用的路径或卡片不存在，或引用的卡片已过期，也会使概览标为过期。核对并修订内容后，再更新 `verified_at`。

报告末尾还会列出被跳过的文件及原因，并按近 30 天触及目录的提交数推荐最多五个尚无卡片的活跃区域。CI 可加 `--strict`：概览过期或超限、记录无法解析或卡片被跳过时返回非零。单纯没有概览不算失败。
