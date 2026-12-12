# 功能地图与阅读路线

第一次使用，从[本机或服务器](./overview.md#在本机使用还是连接服务器)中选一种，再按[首次使用](./usage.md)完成第一条对话。已有会话时，按下面的任务查入口。

## 基础能力

**聊天与会话**：选择模型、发送消息、查看流式回复和 Markdown、整理历史会话。见[聊天指南](../usage/chat.md)。

**设置**：调整[语言、外观、快捷键与 Shell](../configuration/preferences.md)，管理[模型与联网搜索](../configuration/models.md)，排查请求时可开启[请求记录](../configuration/request-recording.md)。服务器管理员可[管理账号](./accounts.md#管理账号)。

**项目**：用名称、目标、说明和相关文件组织长期工作。使用终端、浏览文件前先[确认工作目录](../usage/projects.md#确认执行位置)和[工具权限](../configuration/permissions.md)。

## 工具与上下文

技能、MCP、连接器和插件都可从**扩展 → 自定义**或**设置 → 自定义**进入。要连接仓库，见 [GitHub 连接](./quick-start.md#github-连接)。

**MCP**：连接工具服务，管理启停并查看工具列表。对按需服务，模型用 `ToolLoad` 加载目录中列出的完整名称。需要服务命令、运行时及可能的环境变量，见[MCP 配置](../configuration/mcp.md)。

**Skills**：在对话中复用任务说明。例如，内置的 `task-template` 用于在委派前写清验证方法和报告要求。见[自定义指南](../usage/skills.md)。

**知识库**：在桌面或浏览器中整理 Markdown、标签和条目之间的链接。浏览器连接服务器后使用当前账号的知识库。**记忆**用于管理对话上下文，见[知识库与记忆](../usage/knowledge.md)。

## 可选与进阶能力

- [定时任务](../advanced/tasks.md)：按时间表发送提示词或生成报告，并查看运行结果。浏览器中创建的任务由服务器执行。
- [服务与团队](../configuration/services.md)：同步团队记忆、维护项目文档、导入技能和旧会话，以及检查插件和 MCP 运行状态。
- [IM 集成](../advanced/im.md)：平台连接、权限、统计和日志；各平台需单独验证发送和接收。
- [辅助工作台](../advanced/workbench.md)：研究、Artifact 预览、文档、App Studio、Remotion、成本分析和多代理相关入口。

## 维护和开发

- 更换机器或升级前，先看[数据备份](../maintenance/data.md#备份步骤)。
- 从其他设备访问 `dc-server`，用[服务器网页](./web-and-mobile.md)或[远程 MCP 端点](./remote-mcp.md)。[自建远程中继](./remote-server.md)适用于 DS Go，不适用于 `dc-server`。
- 调试应用：[从源码运行](./quick-start.md) → [通信架构](../development/architecture.md) → [源码导航](../development/source.md) → [浏览器调试](../development/browser.md)。
