# 在浏览器和手机上使用

先按文件和会话放在哪里选择入口：

| 想做什么 | 使用哪个入口 | 文件在哪里 |
|---|---|---|
| 在手机和电脑之间继续同一个项目 | [登录 dc-server](#启动服务器) | 运行服务器的电脑 |
| 只用浏览器处理文本，不启动后台服务 | [独立网页版 dc-web](./dc-web.md) | 当前浏览器里的副本 |
| 不依赖电脑，在 Android 里运行工具 | [Android 应用](../../android/index.md)的本机模式 | 手机应用目录 |

下文介绍 `dc-server`。用不同设备登录**同一台服务器的同一账号**，才能看到同一份会话、项目和供应商。

- 模型调用、命令执行和文件读写都发生在运行 `dc-server` 的机器上，手机只负责显示和输入。
- 会话保存在服务器的数据目录，换设备继续同一个会话。
- 桌面版和 `dc-server` 使用同一种数据目录格式，升级和备份见[数据维护](../maintenance/data.md)。

## 启动服务器

已有 `dc-server` 和网页文件可直接启动。从源码构建时，在应用仓库根目录运行（PowerShell 中把 `npm` 换成 `npm.cmd`）：

```bash
npm ci
npm run build
cargo build --release -p deepseek-code-server --bin dc-server
```

刚构建好时，在原目录运行 `./target/release/dc-server`（Windows：`.\target\release\dc-server.exe`）。下文命令假定程序已在 `PATH` 中。

```bash
dc-server
```

默认只监听本机 `30085` 端口。用浏览器打开 `http://localhost:30085`，先[创建管理员账号](./accounts.md#第一个账号)。端口被占用时不会自动换端口，用 `--port` 另选一个。

服务器依次查找程序旁边的 `web/`、`dist/` 和工作目录的 `dist/`，目录内须有 `index.html`。也可以用 `--web-dir dist` 明确指定，或用 `--no-web` 只提供接口。

第一次启动会生成并打印**服务器所有者**的访问令牌，默认保存在数据目录的 `server-token` 文件。限制该文件和启动日志的读取权限。要再次查看，运行：

```bash
dc-server --print-token
```

`--print-token` 打印后退出，文件不存在时会新建令牌。若启动时用了 `--token-file`，查看时也要指定同一文件，例如 `dc-server --token-file server.key --print-token`。

服务器和桌面默认共用[数据目录](../maintenance/data.md#数据位置)，可用 `DEEPSEEK_CODE_DATA_DIR` 分开。同一数据目录同一时间只运行桌面版和 `dc-server` 中的一个。[成员账号的数据](./accounts.md#数据保存在哪里)另存于各自的子目录。

## 让其他设备访问

默认只允许本机访问。绑定网络地址时必须选择以下一种方式，否则服务拒绝启动。推荐使用 HTTPS。下面的 `<内网地址>` 要替换成服务器实际监听的数字地址，不是域名；只允许需要的设备访问该端口。

**直接提供 HTTPS**，使用 PEM 格式的证书链和私钥：

```bash
dc-server --host "<内网地址>" --port 8443 --tls-cert cert.pem --tls-key key.pem
```

**由反向代理提供 HTTPS**（如 Caddy、Nginx），`dc-server` 只监听本机，代理转发到它：

```bash
dc-server --behind-https-proxy
```

代理需要转发 `Host` 头，并关闭响应缓冲，以便聊天内容逐字显示。Nginx 示例：

```nginx
server {
    listen 443 ssl http2;
    server_name dcd.example.com;
    ssl_certificate     /etc/nginx/certs/fullchain.pem;
    ssl_certificate_key /etc/nginx/certs/privkey.pem;

    client_max_body_size 100m;          # 上传附件

    location / {
        proxy_pass http://localhost:30085;
        proxy_http_version 1.1;
        proxy_set_header Host $http_host;   # 保留端口，与浏览器的 Origin 一致
        proxy_set_header X-Forwarded-Proto https;
        proxy_buffering off;                # 聊天内容逐字显示
        proxy_read_timeout 1h;              # 长时间运行的任务
    }
}
```

`Host` 要用 `$http_host`：HTTPS 不在 443 端口时，它带上端口，`dc-server` 据此确认请求来自本站页面。Nginx 和 `dc-server` 不在同一台机器时，`dc-server` 加 `--host <内网地址>`，并只允许 Nginx 所在机器访问该端口。

**直接使用 HTTP**，仅用于受信任的隔离网络内调试。账号密码、登录凭据和消息都可能被截获：

```bash
dc-server --host "<内网地址>" --allow-http
```

之后在浏览器打开 `http://<服务器地址>:30085`。启动时会提示令牌以明文传输。远程 HTTP 页面不是安全上下文：

- 复制按钮会尝试备用方法，失败时手动选中文字复制。
- “添加到主屏幕”生成的是普通书签，打开时带浏览器地址栏，不能全屏。

无论使用 HTTP 还是 HTTPS，网页都只能保存[语音转写设置](../configuration/services.md#语音转写)。点击麦克风会提示使用桌面应用录音。

## 登录、来源与监控

- 访问会话、文件等业务接口要登录；登录页、登录接口和健康检查 `GET /health` 等不需要先登录。网页登录使用 `HttpOnly`、`SameSite=Strict` 的 Cookie，HTTPS 下还会设置 `Secure`。页面还会在本地存储中保存登录凭据，用于发送 `Bearer` 请求。不要导出或分享站点存储。
- 默认允许本站和应用的来源。浏览器请求的来源检查不替代登录认证。设置是否开放注册或令牌登录见[多人账号](./accounts.md)。
- 访问令牌等同于在这台机器上执行命令的权限。更换时先停服，移走实际使用的令牌文件后重启，旧令牌不再有效。此操作不会重置各账号密码。

需要让其他网页地址调用接口时，用 `--allow-origin https://example.com` 加入允许列表，可以重复使用。

监控指标 `GET /metrics` 默认关闭，认证后返回 `404`。启动时加 `--enable-metrics` 或设置环境变量 `DEEPSEEK_CODE_ENABLE_METRICS=1`，即可开启 Prometheus 文本指标，无需关闭账号隔离。默认账号模式下，开启后管理员或使用服务器访问令牌的所有者可读取指标；未登录返回 `401`，普通成员返回 `404`。

想让 Gemini 网页版等远程 MCP 客户端调用本机工具，见[远程 MCP 端点](./remote-mcp.md)。

## 在手机上使用

Android 独立手册见 [Android 使用指南](../../android/index.md)，构建安装见[构建与安装](../../android/build.md)，架构与完整命令见[桌面版在 Android 上运行的原理与命令](../../android/desktop-on-android.md)。

**手机浏览器**：打开服务器地址并登录即可。使用 HTTPS 时可尝试在浏览器菜单中选择“添加到主屏幕”，打开方式取决于浏览器。

### 在窄屏上切换会话和查看改动 {#phone-navigation}

手机应用和服务器网页在窗口宽度不超过 767 像素时使用窄屏布局。独立网页版 `dc-web` 有自己的[文件操作界面](./dc-web.md#让模型改一份文件)。

- 底部的**对话**打开历史列表，**项目**切换项目，**新建对话**打开空白输入框。从项目会话新建时会沿用该项目。点**设置**可配置模型。
- 点**运行中**查看正在生成回复的会话，数字表示这类会话的数量。点标题回到对应会话；任务完成后到**对话**里找历史记录。
- 要搜索会话或使用更多工具，点左上角按钮展开侧栏，选中会话后自动收起。底部导航不见时，先收起软键盘或关闭右侧面板。
- 工具需要审批时，向上滚动底部面板内的内容，核对命令、路径或请求地址，再决定是否允许。具体选项见[工具权限](../configuration/permissions.md)。
- 在代码工作区点文件名打开内容，点**显示或隐藏文件树**切回列表。在 Git 项目里点**查看更改**，差异会占满工作区，点右上角关闭按钮返回。

### 在 Android 上本机运行

**Android 应用**：应用自带完整引擎，打开即可在手机上使用，不需要电脑或服务器。在“设置”中添加模型供应商后就能对话，会话和设置保存在应用的私有目录中。

首次打开时应用会在后台下载约 30 MB 的 Ubuntu 基础系统并校验，无需 Root。完成前，自动选择的手动终端使用 Android 系统 Shell。就绪后按[打开 Ubuntu 终端](../../android/usage.md#打开-ubuntu-终端)新建终端。模型命令独立选择 Shell，内置 `brush` 不会自动切到 Ubuntu；要使用安装的软件，可明确让模型用 `bash` 运行命令。

按[安装开发工具](../../android/usage.md#安装开发工具)准备 `bash` 下的 Git、Node.js、Python、编译和文件处理工具。还需要检查网络时，可补装：

```bash
apt-get install -y --no-install-recommends \
  iproute2 iputils-ping dnsutils net-tools traceroute netcat-openbsd busybox-static
```

其中 `dig`、`nslookup` 用于 DNS 查询，`ip`、`ss`、`ifconfig`、`netstat` 用于网络查看，`nc` 用于连接测试。可先通过 `curl` 或 `wget` 验证 HTTPS，再通过 `dig` 验证 DNS。Android 的应用权限同样适用于 Ubuntu 中的命令；部分设备上的 `ping`、`ss`、`ifconfig` 会受到系统权限限制，即使命令已经安装，也应以实际返回结果为准。

软件保存在手机的 Ubuntu 数据目录，正常更新 APK 后仍可使用；清除应用数据或卸载应用会移除环境。需要加速下载时，可以在 Ubuntu 的 APT 源配置中选择国内 Ubuntu ports 镜像，保留原来的套件、组件和签名校验。

在本机模式下，支持录音的手机应用可以[下载 Whisper 模型并使用语音输入](../configuration/services.md#语音转写)。手机浏览器和连接服务器的应用不能使用这项本机录音功能。

任务进行时，通知栏显示“正在本机运行”。切到其他应用和划掉应用的区别见[后台任务与数据](../../android/usage.md#后台任务与数据)。

需要电脑上的项目和工具时，按[从桌面版和手机登录](./accounts.md#从桌面版和手机登录)连接服务器或切回**在本机运行**。

自行构建时，Linux 的 `npm run build:android` 会先准备并校验 PRoot，再构建 APK。模拟器、真机、SDK 与 [Windows 和 WSL 分步命令](../../android/build.md#windows-与-wsl)见 Android 手册。脚本使用 LF 换行，单用 Git Bash 不够。手机界面会为状态栏、导航栏和键盘留出空间。

## 哪些功能只在桌面版提供

浏览器连接服务器后可使用对话、项目、模型、[技能](../usage/skills.md)、[MCP](../configuration/mcp.md)、长期记忆和定时提示等功能。可访问的文件、可创建的任务取决于[登录身份](./accounts.md#访问令牌)。普通网页不能替代本机桌面的以下能力：

- 系统文件对话框、在文件管理器中显示、用默认程序打开文件。
- 窗口、托盘、键鼠控制和屏幕截图。

## 在浏览器中选择项目文件夹

新建或编辑项目时点击“浏览文件夹”，选择框列出服务器上的目录：点击文件夹进入下一级，“上一级”和“主目录”快速跳转，也可以在顶部输入路径后点“打开”。到达目标目录后点“使用此文件夹”。默认不显示以点开头的隐藏文件夹，需要时勾选“显示隐藏文件夹”。

选择框只读取目录名称，不读取文件内容，同样需要登录后才能使用。

## 弱网下使用

网页版为慢速和不稳定的网络做了优化：

- 服务器可压缩网页和接口响应，流式事件、图片和小响应除外。静态资源按缓存头复用，实际传输量取决于页面、版本和浏览器缓存。
- 会话中重复的系统提示词和工具定义只传一份，长会话打开更快。
- 页面空闲时几乎不发请求：回答生成期间才频繁检查状态，切到后台的标签页停止检查。
- 网络断开时提示“无法连接服务器”，已输入的内容保留在输入框中，恢复后直接发送即可。

## 常见问题

**登录页提示无法连接服务器**：确认 `dc-server` 正在运行，地址和端口正确，手机与服务器网络互通。使用自签名证书时，先在手机上信任该证书。

**提示访问令牌不正确**：在服务器上按[启动时使用的令牌文件](#启动服务器)查看，复制完整内容，不要带空格。

**聊天内容一次性出现，而不是逐字显示**：检查反向代理是否缓冲了响应。

**打开页面是白屏**：在浏览器开发者工具的 Network 中查看 `/assets/` 下的文件。返回 403 时，检查反向代理是否用 `$http_host` 转发了 `Host` 头。

**无桌面 Linux 服务器编译报错缺 GTK / WebKit**：请使用独立无头 crate 构建 `cargo build --release -p deepseek-code-server --bin dc-server`（零 Tauri / GTK 依赖），不要构建 `deepseek-code-desktop`。

**监听网络地址被拒绝**：按[让其他设备访问](#让其他设备访问)配置 HTTPS 或反向代理。

**单独复制 `dc-server` 后访问网页 404**：一并复制 `npm run build` 生成的前端产物，检查[网页目录](#启动服务器)和 `--no-web`。

**与桌面版 `dcd` 同时启动导致数据库锁冲突**：退出占用同一数据目录的应用后再启动。

**本机 `curl` 卡住或 502**：终端若配置了 `http_proxy` / `https_proxy`，用 `curl --noproxy '*' http://localhost:30085/health` 绕过代理（PowerShell 用 `curl.exe`）。
