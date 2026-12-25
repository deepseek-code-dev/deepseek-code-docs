# 贡献 DeepSeek Code 中文文档

## 准备环境

在自己的分支或 Fork 中修改。安装 Node.js 20 以上版本（建议 22）和 npm，进入仓库根目录：

```sh
npm ci
npm run dev
```

打开 <http://localhost:5174/>，保存 Markdown 后查看变化。Windows PowerShell 遇到执行策略限制时可用 `npm.cmd` 代替 `npm`。

## 选择页面

1. 先找读者会使用的入口。Desktop 安装放 `desktop/guide/`，设置放 `desktop/configuration/`，日常操作放 `desktop/usage/`，进阶功能放 `desktop/advanced/`，开发和维护分别放 `desktop/development/`、`desktop/maintenance/`。其他手册用 `cli/`、`dclite/`、`sdk/java/` 或 `android/`。跨端实现资料在 `development/`。
2. 优先更新负责该功能的原页。共同规则只写一次，其他端链接过去，另写本端不同的步骤。新增页面时同步更新 `.vitepress/config.mts` 中相应的 `sidebar` 或 `nav`。
3. 站内链接用相对路径，如 `[部署](./deployment.md)`。保留已有 URL 和被引用的标题锚点，改标题可用 `{#原锚点}`。合并或移动页面要更新所有入链，并在 `assets/_redirects` 为旧地址（含 `.html` 和无后缀两种）配置重定向。

## 写作与核对

- 每页一个一级标题。先说适用场景和最短操作步骤，再写选项、限制、排错和相关链接。不要把开发日记、测试记录或清理脚本发布到站点。
- 核对当前源码、命令的 `--help` 和实际中文界面。说明平台、账号权限和版本差异，不把浏览器预览当作桌面端执行结果。命令应可复制，系统间有差异时分别给出示例。
- 用明显的占位符替代私人路径、地址、账号和凭据。截图放在 `assets/`，用相对路径引用并写清替代文字。只保留实际引用的资源；更换截图前检查明暗主题、可读性和敏感信息。

## 检查并提交

```sh
npm run check
npm run build
git diff --check
npm run preview
```

检查器核对本地链接、图片、锚点、导航覆盖、资源引用和私人路径。构建成功后，在 <http://localhost:4174/> 从导航进入改动页，点击文内链接和锚点，刷新深层页面，检查截图和窄屏排版。不要提交 `.vitepress/dist/`、编辑器设置或本机测试数据。

按主题提交，在 GitHub 向 `main` 发起 Pull Request，说明读者遇到的问题、修改的页面、核对依据、已运行的检查及未验证项。合并到 `main` 会自动发布到正式站点。只报告问题时，请[提交 Issue](https://github.com/deepseek-code-dev/deepseek-code-docs/issues)并提供页面链接和复现步骤。
