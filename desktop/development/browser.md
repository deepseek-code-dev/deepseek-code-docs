# 浏览器调试

浏览器能调试 React 页面和已有 HTTP / SSE 功能；完整原生能力需要 Tauri 桌面窗口。先选对环境，再判断失败原因。

## 路线一：桌面开发者工具

按[从源码运行](../guide/quick-start.md#启动完整桌面开发环境)准备依赖。在应用仓库根目录执行（PowerShell 用 `npm.cmd`）：

```sh
npm run tauri -- dev
```

在桌面窗口尝试 `F12` 或 `Ctrl+Shift+I` 打开开发者工具。该项目启用了 Tauri `devtools` 特性；快捷键是否响应也取决于 WebView 和窗口环境。

- Elements：查看 DOM、样式和布局。
- Console / Sources：观察异常、打断点。
- Network：查看 HTTP、SSE 及开发热更新连接。
- Rust 启动终端：查看命令处理、工具调用和后端错误。

`invoke()` 不一定在 Network 中显示为普通 HTTP 请求。IPC 调试应同时看前端异常和 Rust 日志。

## 路线二：Chrome / Edge

### 验证需要登录的功能

要在浏览器验证会话、供应商和聊天，优先用独立数据目录[启动 dc-server](../guide/web-and-mobile.md#启动服务器)，打开服务器页面并登录。不要让它和桌面版同时使用同一端口或数据目录。只检查 React 页面和热更新时，可以改用开发代理。

### 开发代理

保持 `tauri dev` 运行，用普通浏览器打开 `http://localhost:5200`，不要切换到已保存的远程服务器。单独运行 `npm run dev` 只会启动 Vite。代理会检查 Host、Origin 和跨站请求标记，不要把开发端口对外开放。

1. 查看 Rust 日志中的实际端口。桌面窗口按握手结果直连，浏览器的同源 `/api` 代理固定转到本机 30085，不跟随回退。若端口已被占用，先确认进程身份。
2. 在浏览器访问 `http://localhost:5200/api/health`。Vite 会请求 Bridge 的 `/health`；就绪时返回 200，未就绪或无法连接时返回 503。直连本机 Bridge 时还可用 `http://localhost:30085/api/system-status` 查看系统状态。
3. **再检查受保护接口。** 健康检查不需要认证。调试构建把本次 Key 写在[数据目录](../maintenance/data.md#数据位置)的 `state/dev-bridge-key`，Vite 代理会重新读取此文件。若收到 401，确认 Vite 和 Bridge 使用同一数据目录，尤其是 `DEEPSEEK_CODE_DATA_DIR`。不要把 Key 复制到网页或提交到仓库。

### 验证受保护接口

在同源的服务器网页或开发代理页面打开 Console，只查看状态，不打印供应商配置：

```js
const response = await fetch('/api/providers');
console.log('HTTP 状态：', response.status);
```

已通过认证时预期为 200。生产构建没有 Vite 代理。相对路径 `fetch` 也不会自动取得本机桌面的 IPC 凭据；检查桌面请求应使用 Network 中应用自己发出的请求。

### 验证聊天流

选择已配置的模型并发送简单消息，在 Network 中找到 `/api/chat`：

1. 确认请求发往预期来源：开发代理在浏览器里显示 5200，服务器网页显示服务器地址。
2. 确认响应为 `text/event-stream`，内容逐步到达。
3. 查看页面是否逐步渲染内容。
4. 若请求到达后端但模型报错，继续核对供应商地址、凭据、模型和 Rust 日志。

供应商凭据与 Bridge Key 是两类凭据。后者只负责本地接口鉴权，不能替代模型供应商的 Key。

## 路线三：自动化测试连接桌面窗口

能否通过 Chrome DevTools Protocol（CDP）连接 `dcd` 窗口取决于平台的 WebView。

**Windows（WebView2）**：启动前设置环境变量打开调试端口，只在测试时使用，端口对本机所有进程开放：

```powershell
$env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS = '--remote-debugging-port=9222'
npm.cmd run tauri -- dev
```

用支持 CDP 的客户端查看 `http://localhost:9222/json/list`，按实际列出的页面地址选择窗口。开发页使用 5200，Windows 发布构建通常使用 `http://tauri.localhost/`。在本机窗口内可验证 `invoke()`。只测试独立构建，不要给日常使用的应用设置该变量。

**Linux（WebKitGTK）**：不能用 WebView2 的 CDP 参数连接窗口。按路线二在 Chrome 测试网页；依赖 `invoke()` 的功能在桌面窗口验证。

## 浏览器里的原生功能

页面通过统一的适配层 `invokeDesktop` 调用原生命令：

- 本机桌面模式直接调用 Tauri 命令。
- 浏览器、手机和连接服务器的桌面窗口使用已登记的替代实现。例如定时提示、学习和团队上下文走 `/api/peripheral`，定时任务走 `/api/scheduled-tasks`，知识库走 `/api/knowledge`；打开外部链接使用浏览器 API。
- 未登记的命令和原始二进制请求（如录音）抛出 `DesktopOnlyError`。具体限制见[哪些功能只在桌面版提供](../guide/web-and-mobile.md#哪些功能只在桌面版提供)。

新增原生命令时，如果浏览器也需要，在 Bridge 增加路由，再在适配层登记对应的 HTTP 调用，返回值保持与 Tauri 命令一致。判断某个按钮能否在浏览器运行，看它最终调用的是 Bridge 接口还是只登记了桌面实现。

## 结束本地调试

停掉测试实例。若在 PowerShell 中开启了 WebView2 调试，在同一终端移除临时变量（原来有值时恢复原值）：

```powershell
Remove-Item Env:WEBVIEW2_ADDITIONAL_BROWSER_ARGUMENTS
```

在共享设备上退出服务器账号并清理测试站点数据。主界面示例见[应用界面](../verification.md)。
