# 与其他 harness 的区别

这里比较 DeepSeek Code、Claude Code、Codex CLI 和 OpenCode 的设计，不比较模型能力，也不评分。其他产品的内容于 **2026-12-23** 按其官方文档核对，更新很快，选择前请再看一次原文。

## 对照表

| | DeepSeek Code | Claude Code | Codex CLI | OpenCode |
| --- | --- | --- | --- | --- |
| 模型 | 多家：Anthropic、OpenAI、Gemini 等协议 | Claude 模型；官方不支持经网关接入其他模型 [1] | 默认 OpenAI，可自定义提供商 [2] | 多家，可自定义提供商 [3] |
| 命令沙箱 | Linux、macOS；有可用后端时默认开启 | macOS、Linux、WSL2；默认关闭 [4] | macOS、Linux、Windows；默认开启 [5] | 官方权限文档未提供系统沙箱，命令使用当前用户的权限 [6] |
| 撤销文件修改 | 按轮恢复编辑工具的修改，需要 Git 仓库 | 恢复编辑工具改过的文件，不需要 Git [7] | 在核对的页面中未找到内置功能，建议自行创建 Git 检查点 [8] | 每次模型调用前后保存目录快照，需要 Git 仓库；忽略的文件和目录外的改动除外 [9] |
| 按需加载工具 | 内置工具和 MCP 都支持 | MCP 工具默认按需加载 [10] | MCP 工具可设为通过工具搜索延迟加载 [11] | MCP 默认通过 `execute` 调用 [12] |
| 执行命令的 Shell | 系统 Shell 或内置 Bash 兼容 Shell | Bash 工具，另有可选的 PowerShell 工具 [4] | 核对的页面未说明 | 当前用户的 Shell [12] |

## 主要区别

**对比 Claude Code**：操作习惯相近，例如权限模式、`/rewind`、Hook 和技能。主要区别是 DeepSeek Code 可以接入多家模型，并为不同协议分别处理缓存、推理内容和编辑工具。Claude Code 只面向 Claude 模型。

**对比 Codex CLI**：两者都用补丁格式编辑，都把沙箱和审批分开。Codex 的沙箱覆盖 Windows，这一点更完整。DeepSeek Code 有内置的按轮回退，并对 OpenAI 系列模型使用补丁、对其他模型使用 `Edit` 和 `Write`。

**对比 OpenCode**：两者都支持多家模型。OpenCode 的快照比较整个目录，因此也能覆盖命令在目录内造成的改动；DeepSeek Code 只列出命令的改动，不纳入回退，但提供 Linux 和 macOS 命令沙箱。

## DeepSeek Code 的侧重点

- **多模型下的细节适配**：切换模型时保留对话，并按[协议和模型](../cli/providers.md)调整请求。
- **控制长会话开销**：固定开头、精简输出、增量发送和空闲压缩配合使用，见[优化清单](./optimizations.md)。
- **一次调用多做几步**：批量命令、ToolScript，以及带改动差异的 Bash 结果。
- **减少对系统工具的依赖**：内置 Shell、`rg` 和脚本引擎。

## 什么时候更适合用别的

- 只用 Claude 模型，并需要 Anthropic 的官方支持：Claude Code。
- 需要在 Windows 本机隔离命令：Codex CLI。
- 需要撤销 Shell 命令造成的文件修改：OpenCode 的快照覆盖得更多。
- 需要明确的开源许可证：Codex CLI 使用 [Apache-2.0](https://github.com/openai/codex)，OpenCode 使用 [MIT](https://github.com/anomalyco/opencode)。

也可以一起使用：DeepSeek Code 能[把任务交给本机的 Claude Code 或 Codex](../cli/external-agents.md)。

## 资料来源

1. [Claude Code：LLM gateway](https://code.claude.com/docs/en/llm-gateway)
2. [Codex：Advanced configuration](https://learn.chatgpt.com/docs/config-file/config-advanced)
3. [OpenCode：Providers](https://opencode.ai/docs/providers/)
4. [Claude Code：Sandboxing](https://code.claude.com/docs/en/sandboxing)
5. [Codex：Agent approvals & security](https://learn.chatgpt.com/docs/agent-approvals-security)
6. [OpenCode：Permissions](https://opencode.ai/docs/permissions/)
7. [Claude Code：Checkpointing](https://code.claude.com/docs/en/checkpointing)。只由 Bash 修改过的文件不会恢复；编辑工具改过、之后又被 Bash 修改的文件可以恢复。
8. [Codex CLI](https://learn.chatgpt.com/docs/codex/cli)
9. [OpenCode：Snapshots](https://opencode.ai/docs/snapshots/)
10. [Claude Code：How Claude Code works](https://code.claude.com/docs/en/how-claude-code-works)
11. [Codex：Configuration reference](https://learn.chatgpt.com/docs/config-file/config-reference)
12. [OpenCode：Tools](https://opencode.ai/docs/tools/)
