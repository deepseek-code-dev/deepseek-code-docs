# 长期记忆

长期记忆跨对话保存重要的事实。运行时将记忆保存为 Markdown 文件。[用户画像](#用户画像)直接保存正文。其他 Markdown 记忆按索引组织：模型按索引找到条目，用 `Read` 读取正文，再用当前会话的[文件编辑工具](./tools.md#启用与按需加载)更新。保存成功时引擎同时维护索引行，无需手动向 `MEMORY.md` 追加链接。Desktop 的“记忆”页可以浏览、搜索和编辑，旧版本留在 `data/memory.sqlite3` 中的条目作为归档保留，可在面板的“Legacy archive / remote settings”中查看和管理。

远程 MemEx 后端和模型工具 `memory_search`、`memory_ingest` 已移除。新消息不会自动检索记忆正文，回复结束也不会把本轮对话写成记忆。续接旧会话时，过去自动附加的记忆片段会被跳过。要找回当前会话压缩前的原文，见 [ContextSearch](./tools.md#contextsearch)。

## 用户画像

**Profile memory** 默认开启。共用同一[数据目录](./data-directory.md)的项目共用一份画像：`memory/profile/MEMORY.md`。例如，用 `--data-dir ROOT` 启动时，画像位于 `ROOT/memory/profile/MEMORY.md`。这个文件是直接提供给模型的 Markdown 正文，不是索引。例如，你可以告诉助手：「请记住，我希望你称呼我为小林，默认用中文回答。」助手会根据你在对话中明确提供的信息更新画像，例如姓名、邮箱、平台账号，或「我喜欢用 CodeGraph 检索代码」这样的长期偏好；一次性的任务要求不当作长期偏好。不要在画像或其链接的文件里保存密码、API 密钥、访问令牌或原始对话记录。

画像正文最多 **200 行、2000 个 Unicode 字符**，两个限制都要满足。把经常需要的事实写在正文里，较长的细节放到单独的文件，再在画像**末尾**放 Markdown 链接，例如 `[写作偏好](writing.md)`。链接本身也占正文额度；链接目标不会随画像自动加载，助手需要时才读取。

每个会话在首次启用画像的模型请求上冻结快照。修改文件不会替换当前会话的画像提醒；新会话才会收到更新后的正文。若在当前会话显式关闭 Profile memory，从下一次模型请求起就不再附带画像提醒。关闭不会删除画像文件，也不会抹去已经出现在对话历史中的信息。

## 索引位置与可见范围

除了用户画像，`/config` 还可以独立切换以下四类记忆。目录均相对于数据目录；每个目录里的 `MEMORY.md` 是索引，同目录下的其他 `.md` 文件是正文。

- 全局：`data/memory/global/`，各项目共享。
- 团队：`data/memory/teams/<团队名>/`，仅供绑定该 agent team 的会话使用。即使开启 Team memory，未绑定团队也不注入团队索引。
- 项目：`data/memory/projects/<项目键>/memory/`。同一 Git 仓库的工作树共用项目键。
- 会话：`data/sessions/<会话存储键>/memory/`，只保存这场会话的进度、事实和待办，不与其他会话共享。

启动可写会话时，dcl 为已开启的 Global、Project、Session 准备目录和空索引，不覆盖已有内容。Project 和 Session 的实际路径由宿主确定，模型不需要从工作目录推算。

读写记忆文件时，请使用宿主给出的目录。给记忆目录创建符号链接后，通过这个别名访问其中的文件会被拒绝。如果文件链接指向一份尚未创建的记忆文件，`Write` 也会拒绝写入。

新会话的记忆提醒随首个真实任务发送，不在[固定的首条 `user`](../desktop/development/code-prompt.md#用户消息和上下文) 中。顺序为 **Global 索引 → 已绑定的 Team 索引 → Project 索引 → Session 索引路径 → Profile 正文**，跳过未开启的项。前三项包含索引路径和内容；Session 起初只给路径，压缩时才提供会话索引。压缩后按新窗口重新组织记忆提醒，不沿用开场时的旧副本。索引不是记忆正文。

每份索引独立限制为 **200 行、25 KiB**，先到的上限生效。后续索引变更可在消息末尾提醒新增或修订的行，不回写首条消息。

## 部署记忆

开启 Deployment memory 后，助手在 `data/memory/deploy/` 为每个服务、环境和主机维护一份记录，供所有项目查阅。查看、部署、重启或排查服务前，助手先读对应的记录，再核对实际状态。

版本、配置、路径、端口、启动方式或运行状态变化后，助手会更新记录。单纯重启不更新。更新时改写过时的内容，让记录反映服务现在的状态，不逐次追加日期。用 `dcl config memory deploy off` 关闭。

## 超过 100 条时如何整理

全局记忆、当前团队、当前项目、当前会话，以及每个 `.agents/experience/` 目录**各自最多保留 100 条活跃条目**，不合并计数。恰好 100 条不启动子代理。例如全局和项目各 100 条时，两边都不整理；如果再新增一条项目记忆，只整理项目目录。Profile 是单个画像文件，不受这个条数限制。

主会话成功完成一个可写回合时，会检查已开启的目录。发现某个目录超限后，会为它启动整理子代理，根据条目名称和说明选择要归档的条目。子代理不能直接编辑或删除文件；宿主复核选择和原文版本，再把原件保存在同一作用域的 `archive/` 下。归档项不再计入活跃索引，正文保留。若模型未给出有效选择、文件在整理期间已被修改，或当前权限不允许写入，目录可能暂时超过 100 条，不会为凑数强行删除。

## 关闭记忆

```bash
dcl config memory               # 查看所有记忆开关
dcl config memory profile off   # 关闭用户画像提醒
dcl config memory global off    # 仅关闭跨项目的全局记忆提醒
dcl config memory project on    # 开启项目记忆提醒
dcl config memory team on       # 开启团队记忆提醒
dcl config memory session off   # 关闭会话记忆提醒
```

默认 Profile、Global、Project、Session 开启，Team 关闭。关闭 Profile 后，助手停止自动读写画像；关闭其他记忆开关也会停止对应的索引提醒和自动整理。关闭任何一项都不会删除已有文件。交互命令见[记忆开关](./settings.md#记忆开关)。

## 在交互界面管理

要管理本地归档，输入 `/memory`，选择 **Long-term memories**，或者直接输入 `/memory entries`：

```text
 Long-term memories
 2 saved · shared with the desktop app
 ⌕ Search…
 ❯ + Add a memory
   Deploy on Fridays is forbidden
   2026-11-05 · manual · importance 0.7
 Type to search · Enter to view · Ctrl+D to delete · Esc to close
```

- 直接输入文字可以搜索。
- `Enter` 查看全文，详情里按 `e` 编辑、`x` 删除、`←` 返回。
- 选择 `+ Add a memory` 添加新记忆。

`/memory` 的其他选项管理每次会话都会读取的说明文件（`CLAUDE.md`），和长期记忆是两回事：说明文件随会话加载，索引中的记忆正文则由模型按需读取。

## 用命令管理

```bash
dcl memory list                       # 最近的记忆
dcl memory list 部署                  # 搜索
dcl memory add "项目使用 PostgreSQL" --importance 0.9
dcl memory update ID "项目改用 SQLite"
dcl memory delete ID
dcl memory status                     # 数量和占用
dcl memory export memories.json
dcl memory import memories.json --preview
dcl memory clear --yes
```

以上命令只操作旧归档。用 `dcl memory dream-status` 查看归档整理状态；模型整理和自动整理的设置见[记忆子命令](./index.md#按任务找子命令)。按项目或会话管理的 Markdown 记忆使用 `memory files`：

```bash
dcl memory files --project PROJECT_ID list
dcl memory files --session SESSION_ID list 部署
dcl memory files put preferences.md ./preferences.md
dcl memory files delete preferences.md --version HASH
dcl memory files repair
dcl memory files --session SESSION_ID rebind --project-path PROJECT_PATH
```

上例中的 `./preferences.md` 是 UTF-8 Markdown 文件。例如：

```markdown
---
name: 文档语言
description: 确认项目文档使用的语言
metadata:
  type: user
---

这个项目的用户文档使用中文。
```

`metadata.type` 可选 `user`、`feedback`、`project` 或 `reference`。其中 `feedback` 和 `project` 的正文还须填写 `## Why` 和 `## How to apply`。

索引条目文件最多 64 KiB。默认按当前工作区选择记忆；修改已有条目时用 `put … --version HASH` 提供上次读到的版本，否则会以冲突拒绝。`repair` 修复目录，`rebind` 重新绑定会话记忆，不移动工作区或文件（须用 `--session`，不能同时指定 `--project`）。先看预览，核对后在原命令末尾加 `--confirm` 和预览给出的确认值。

输出是 JSON，方便在脚本中使用。`update` 不指定 `--importance` 时保留原来的重要性。
