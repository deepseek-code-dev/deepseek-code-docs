# 设计概览与优点

DeepSeek Code 把模型变成能在你的电脑上读代码、改文件、运行命令的助手。**模型只提出要做什么，本机程序负责检查权限、执行，再把结果交回去。**

## 一个引擎，多个入口

```text
终端 dcl ─────┐
Desktop ──────┼─→ 共享 Rust 引擎 ─→ 模型提供商
SDK、IM、ACP ─┘      │
                     ├─ 工具：文件、Shell、搜索、LSP、MCP……
                     ├─ 权限与沙箱
                     └─ 会话、检查点、设置（本机数据目录）
```

界面负责输入和显示，对话循环、工具、权限和存储都在引擎里。终端和 Desktop 使用[同一个数据目录](../cli/data-directory.md)时，还共用会话和模型配置。`dcl` 可以单独安装和运行，不依赖 Desktop。

## 有什么优点

| 优点 | 靠什么实现 |
| --- | --- |
| 不绑定一家模型 | 可在[提供商设置](../cli/providers.md)中接入不同协议的模型 |
| 长对话更省 | 尽量保持请求开头不变，让提供商的[提示词缓存](./context.md)继续命中 |
| 往返更少 | 只读调用可并行；一次 `Bash` 能改文件、测试并[返回改动](../cli/tools.md#bash-files)；[ToolScript](../cli/toolscript.md) 用一段脚本组合多个工具 |
| 改动可控 | [先读后改](../cli/tool-calls.md#修改前必须先读取)、按规则审批、可选[沙箱](../cli/sandbox.md)、按轮[回退](../cli/rewind.md) |
| 各系统写法接近 | 内置 Bash 兼容 Shell 和 `rg`，Windows 上不必另装 Git Bash |
| 中断后能继续 | 会话存在本机，关闭终端后可以恢复 |
| 容易扩展 | [MCP](../cli/mcp.md)、[技能与插件](../cli/skills.md)、[SDK](../cli/sdk.md) |

## 需要知道的限制

- 对话内容、相关代码和工具结果会发给你选择的模型提供商。数据存在本机，不等于离线运行。
- 缓存能否命中、费用多少由提供商决定，以返回的[用量](../cli/context-and-cost.md)为准。
- 权限审批不是隔离。需要限制命令能访问什么时，另外开启[沙箱](../cli/sandbox.md)。
- 回退只包含文件编辑工具的修改，不包含普通 Shell 命令的修改。

## 接着读

1. [一轮对话怎样运行](../how-deepseek-code-works.md)
2. [上下文与缓存](./context.md)：发给模型的是什么，长对话怎样处理
3. [工具、权限与数据](./tools-and-data.md)：一次工具调用经过哪些检查，数据存在哪里
4. [设计思路与取舍](./design.md)：为什么这样设计，代价是什么
5. [优化清单](./optimizations.md)：缓存、输出、请求次数、连接和编辑方面的具体做法
6. [与其他 harness 的区别](./comparison.md)：对照 Claude Code、Codex CLI 和 OpenCode
