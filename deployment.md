# 构建与部署

本站是独立 VitePress 工程。复制或单独管理整个 `deepseek-code-docs` 目录，即可安装、开发和部署；没有对应用源码目录的运行依赖。

## 本地开发与预览

在文档仓库根目录使用 Node.js 20 或更高版本（CI 使用 22）和 npm：

```sh
npm ci
npm run dev
```

开发地址：`http://localhost:5174/`。Windows PowerShell 如果阻止运行 `npm.ps1`，可将 `npm` 换为 `npm.cmd`。

```sh
npm run check
npm run build
npm run preview
```

生产构建预览地址：`http://localhost:4174/`。构建输出位于 `.vitepress/dist`。预览命令用于验收构建产物，正式部署使用静态托管平台或 Web 服务器。

## 部署到站点根路径

使用 Node.js 22 环境执行 `npm ci` 和 `npm run build`，将 `.vitepress/dist` 的全部内容上传到静态托管服务。

静态托管配置：构建命令 `npm run build`；发布目录 `.vitepress/dist`。不需要后端启动命令，不需要模型 Key。当前使用 `.html` 页面路径，保留构建产生的目录与文件结构即可。

GitHub Pages 等托管服务应通过其构建工作流上传该目录；如果直接用分支发布静态文件，发布根目录可添加 `.nojekyll`。

## 部署到子路径

例如 `https://example.com/deepseek-code/`，在 Linux 或 macOS 上执行：

```sh
export DOCS_BASE=/deepseek-code/
npm run build
npm run preview
```

Windows PowerShell：

```powershell
$env:DOCS_BASE = '/deepseek-code/'
npm run build
npm run preview
```

此时本地预览地址为 `http://localhost:4174/deepseek-code/`。服务器也应把产物放到对应 URL 前缀下。路径必须以 `/` 开头和结尾。`assets/_redirects` 是原样复制的根路径规则，`DOCS_BASE` 不会改写它；子路径部署时按托管服务要求给旧地址和目标地址都加上前缀。

恢复根路径时，在 Linux 或 macOS 上执行 `unset DOCS_BASE`，在 PowerShell 中执行 `$env:DOCS_BASE = '/'`，再运行 `npm run build`。

Linux CI 可使用 `DOCS_BASE=/deepseek-code/ npm run build`。

## 图片与截图

原始图片资源统一放在工程根目录 `assets/`，Markdown 使用相对路径引用：

```md
![文档站标识](./assets/logo.svg)
```

VitePress 会处理 Markdown 中的图片引用，将资源包含在构建产物中。不要只上传 Markdown 或遗漏 `.vitepress/dist/assets`。`assets/logo.svg` 是本站自绘标识，不是官方品牌标志。

## 发布前验收

- 运行 `npm run check` 和 `npm run build`，确认没有失效的页面、图片或锚点。移动页面时更新站内链接，在 `assets/_redirects` 中保留旧地址的跳转，检查构建产物根目录包含 `_redirects`。
- 用生产预览检查首页、侧栏、全文搜索和深层页面刷新。
- 检查截图清晰、无真实凭据，图片和代码块在窄窗口可读。
- 若部署到子路径，按实际 `DOCS_BASE` 再构建和验收。

部署文档只会发布说明和静态资源，不会让访问者直接操作你的 Rust 后端。交付客户端请提供[应用安装包](./desktop/guide/installation.md)；运行网页版请[部署 dc-server](./desktop/guide/web-and-mobile.md)。

## 部署到 Cloudflare Pages

正式站点 <https://deepseek-code.io.nexus/> 托管在 Cloudflare Pages，项目名 `deepseek-code-docs`。将项目连接到 GitHub 仓库 [deepseek-code-dev/deepseek-code-docs](https://github.com/deepseek-code-dev/deepseek-code-docs) 后，推送到 `main` 分支即可自动构建并发布，不需要手动上传。

项目的构建设置：

- 构建命令：`npm run build`
- 输出目录：`.vitepress/dist`
- 生产分支：`main`

推送其他分支会生成预览部署，可以在合并前检查效果。构建记录和失败日志在 Cloudflare 控制台的项目“Deployments”页查看。GitHub Actions 的 `Docs` 工作流在推送和拉取请求时安装依赖、检查并构建，不负责发布。预览服务器可以核对目标页，旧地址的跳转还要在实际托管环境验证。
