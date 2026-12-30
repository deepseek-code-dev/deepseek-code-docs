---
layout: home
hero:
  name: DeepSeek Code
  text: 桌面工作台与命令行编码助手
  tagline: 桌面应用（dcd）、命令行（dcl）和服务器（dc-server）使用同一个 Rust 引擎；轻量客户端 DCLite（dclite）独立运行，适合路由器等小设备。要接着同一条会话工作，请使用同一数据目录或登录同一台服务器的同一账号。
  image:
    src: /logo.svg
    alt: DeepSeek Code 文档标识
  actions:
    - theme: brand
      text: Desktop 手册 →
      link: /desktop/guide/overview
    - theme: alt
      text: CLI 手册 →
      link: /cli/
    - theme: alt
      text: DCLite 手册 →
      link: /dclite/
features:
  - title: Desktop（dcd）
    details: 安装客户端，配置模型供应商、工作目录和工具权限，管理会话、项目、Skills、MCP 与知识库。
    link: /desktop/guide/overview
    linkText: 进入 Desktop 板块
  - title: CLI（dcl）
    details: 独立命令行，不依赖 Desktop 或 Bridge 即可运行；支持交互式会话、非交互自动化和 stream-json 输出。
    link: /cli/
    linkText: 进入 CLI 板块
  - title: DCLite（dclite）
    details: 约 1 MB 的轻量客户端，只有 Bash 一个工具，适合路由器、开发板和小内存服务器。
    link: /dclite/
    linkText: 进入 DCLite 板块
  - title: 接入 DeepSeek
    details: 通过 DeepSeek 官方的 Anthropic 兼容协议使用 deepseek-flash 等模型。
    link: /cli/deepseek
    linkText: 配置模型
---

## 选择你的阅读路线

- **我使用桌面客户端**：从 [Desktop 项目介绍](./desktop/guide/overview.md) 开始，再看[安装客户端](./desktop/guide/installation.md)和[首次使用](./desktop/guide/usage.md)。
- **我只想在浏览器里处理几个文本文件**：用[独立网页版 dc-web](./desktop/guide/dc-web.md)，不用安装客户端或启动 `dc-server`。
- **我想用手机接着做电脑上的项目**：查看[启动服务器](./desktop/guide/web-and-mobile.md#启动服务器)、[多人账号](./desktop/guide/accounts.md)和[手机操作](./desktop/guide/web-and-mobile.md#在手机上使用)。
- **我在终端或自动化脚本里使用**：阅读 [dcl 概览](./cli/index.md)、[安装与构建](./cli/install.md)和[非交互模式](./cli/non-interactive.md)。
- **我在路由器或小设备上使用**：阅读 [DCLite 概览](./dclite/index.md)和[协议与供应商配置](./dclite/providers.md)。
- **我要给代理或队员分派任务**：启用内置的 [task-template](./cli/skills.md#task-template)，写清改动范围、验证方法和交付要求。
- **我要接入 DeepSeek 模型**：查看 [CLI 接入 DeepSeek](./cli/deepseek.md)或 [Desktop 模型配置](./desktop/configuration/models.md)。CLI 的“提供商”和 Desktop 的“供应商”都指提供模型服务的一方。
- **我在 Android 手机上使用**：从 [Android 使用指南](./android/index.md)开始，了解[桌面版运行原理与命令](./android/desktop-on-android.md)。
- **我想了解引擎**：从[设计概览与优点](./concepts/index.md)开始，再看[一条消息怎样变成模型请求和工具调用](./how-deepseek-code-works.md)。
- **我在维护文档站**：查看[文档站构建与部署](./deployment.md)。
