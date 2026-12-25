# DeepSeek Code 中文文档

这是 [DeepSeek Code 中文手册](https://deepseek-code.io.nexus/) 的 VitePress 源码仓库，介绍 Desktop、CLI、DCLite、Java SDK 和 Android 的安装、配置与使用。构建文档不需要应用源码、Rust 或模型密钥。

## 本地阅读和编辑

安装 Node.js 20 或更高版本（建议用 22）和 npm。在仓库根目录执行：

```sh
npm ci
npm run dev
```

打开 [本地文档站](http://localhost:5174/)。Windows PowerShell 如果阻止运行 `npm.ps1`，可将命令中的 `npm` 换成 `npm.cmd`。

## 目录

- `index.md`：首页；`concepts/`、`how-deepseek-code-works.md`：工作原理，介绍设计、一轮对话、上下文和工具。
- `desktop/`：`guide/` 入门、`configuration/` 配置、`usage/` 使用、`advanced/` 进阶、`development/` 开发、`maintenance/` 维护和 `verification.md` 界面预览。
- `cli/`：命令行 dcl、工具、自动化与协作。
- `dclite/`：轻量客户端 dclite 的安装、供应商配置和使用。
- `sdk/java/`、`android/`：Java SDK 和 Android 手册。
- `development/`：跨端实现与设计资料。
- `.vitepress/`：导航、侧栏和主题；`assets/`：图片和站点重定向。
- `scripts/`：文档检查；`.github/workflows/`：持续集成。

## 检查与贡献

```sh
npm run check
npm run build
npm run preview
```

打开[生产预览](http://localhost:4174/)。输出目录为 `.vitepress/dist/`。部署到子路径时设置 `DOCS_BASE`，详见[构建与部署](./deployment.md)。

发现错误可[提交 Issue](https://github.com/deepseek-code-dev/deepseek-code-docs/issues)，附上页面地址、实际行为和复现步骤。要直接修改，请按[贡献指南](./CONTRIBUTING.md)从独立分支提交 Pull Request。

## 许可证

本仓库使用 [MIT 许可证](./LICENSE)。
