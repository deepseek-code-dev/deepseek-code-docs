# 自建远程中继服务（Cloudflare Workers）

**`dc-server` 不支持 DS Go 中继。** 要从浏览器或 DeepSeek Code 应用访问 `dc-server`，请用[服务器网页或 HTTPS 反向代理](./web-and-mobile.md#让其他设备访问)。

以下步骤适用于 `ds-go` 主机和手机端 DS Go。没有直接访问主机的网络路径时，可以用独立项目 [deepseek-remote-server](https://github.com/io-nexus/deepseek-remote-server) 部署中继。主机主动连接中继，兼容的远程客户端再通过中继找到主机。中继使用自己的邮箱和密码，不是 `dc-server` 的[成员账号](./accounts.md)，也不是服务器访问令牌。

## 通过 Cloudflare 控制台部署

1. 在 Cloudflare 控制台进入 **Workers & Pages → Create → Import a repository**，选择 `io-nexus/deepseek-remote-server`。
2. **Build command** 留空或填 `npm run typecheck`，**Deploy command** 填 `npx wrangler deploy`，**Root directory** 填 `/`。
3. 在 Worker 的 **Settings → Variables and Secrets** 中把 `DS_SERVER_ACCOUNT` 设为 **Text**，填自己的登录邮箱。把 `DS_SERVER_PASSWORD` 设为 **Secret**，使用独立的强密码，建议至少 12 位。保存并部署。
4. 可在 **Settings → Domains & Routes** 绑定自定义域名。下文用 `https://relay.example.com` 代表部署地址，请替换为实际地址。

未设置 `DS_SERVER_ACCOUNT` 时，中继会使用示例账号 `owner@example.com`。务必在注册主机前设置好邮箱。**更改账号值后，中继重新加载状态时会重建该账号的设备和令牌列表**，已有设备可能需要重新注册。仓库设置了 `keep_vars = true`，后续部署会保留控制台中的变量。

在浏览器打开 `https://relay.example.com/health`（也可用 `/healthz` 或 `/ready`）。以下响应只表示 Worker 能响应，不验证密码和主机连接：

```json
{"status":"ok","runtime":"cloudflare-workers"}
```

## 通过本地 Wrangler 部署

也可以在本地部署，不必重复导入仓库。Windows PowerShell 中将 `npm`、`npx` 换成 `npm.cmd`、`npx.cmd`。

```bash
git clone https://github.com/io-nexus/deepseek-remote-server.git
cd deepseek-remote-server
npm install
npx wrangler login
npm run deploy
npx wrangler secret put DS_SERVER_PASSWORD
```

在交互提示中输入密码，不要把密码写进 `wrangler.toml`。按上面的步骤在控制台设置 `DS_SERVER_ACCOUNT` 并检查 `/health`。仓库的 `[vars]` 没有预填账号。

## 注册主机

### dc-server

`dc-server` 不能注册为中继主机。带有下文的 `--remote-*` 连接参数时会拒绝启动；设置 `DS_REMOTE_SERVER` 会收到忽略该变量的提示。请移除这些参数，按[服务器登录指南](./accounts.md#从桌面版和手机登录)直接连接。

### ds-go 与手机端 DS Go

这是另一个主机程序和客户端，不是 DeepSeek Code 的 Android 应用。先核对所用 `ds-go` 的帮助。支持远程参数的版本可用 `--host` 指定本机回环地址，`--port 3096` 指定端口，`--no-open` 禁止自动打开浏览器，`--cwd` 指定工作目录，并用 `--remote-server`、`--remote-email`、`--remote-password`、`--remote-name` 配置中继。请优先使用该版本支持的安全凭据输入方式。

1. 在 **DS Go → 侧边栏 → 切换主机 → 管理远程主机 → 自建服务器 · 邮箱登录** 中填中继地址、`DS_SERVER_ACCOUNT` 和 `DS_SERVER_PASSWORD` 对应的值。
2. 在 **DS Remote** 列表选择主机，通过可信渠道与主机端显示的 12 位 X25519 指纹核对。只有一致时才点**信任并连接**。
3. 先打开已知项目，查看文件列表，再分别检查模型切换和流式工具结果。需要 `dsh_client` 协议的操作要有相容的主机支持。

## 传输和可选设置

Worker 使用 Durable Objects（SQLite）和 WebSocket 休眠机制，连接表和会话写入持久存储。主机与客户端通过 `Noise_IK_25519_ChaChaPoly_SHA256` 保护业务内容。中继仍处理登录、设备信息和转发。与常驻 VPS 相比，Workers 不必自行维护中继进程，但仍要考虑路由延迟、连接稳定性和高频流式消息的计费。按实际网络和服务商当前配额选择。

下列设置供支持 WebRTC 的客户端使用。

- `DS_SERVER_STUN_URLS`（Text）：逗号分隔，仓库预设 `stun:stun.cloudflare.com:3478`。
- Cloudflare Realtime TURN：填写 `CF_TURN_KEY_ID`（Text）和 `CF_TURN_API_TOKEN`（Secret）。
- 自建 TURN：填写 `DS_SERVER_TURN_URLS`（Text，逗号分隔）。可用 `DS_SERVER_TURN_SECRET`（Secret）生成临时凭据，或在没有共享密钥时同时提供 `DS_SERVER_TURN_USERNAME` 和 `DS_SERVER_TURN_PASSWORD`（密码用 Secret）。
- `DS_SERVER_TURN_TTL_SECONDS`（Text，秒）：托管 TURN 默认 3600，范围 60–86400；自建共享密钥默认 300，范围 60–3600。

## 常见问题

**登录返回 `503 SERVER_NOT_CONFIGURED`**：检查 `DS_SERVER_PASSWORD` 是否已设为非空 Secret 并部署。可在自己的中继上发送一次空表单检查（PowerShell 用 `curl.exe`）：

```bash
curl -i -X POST https://relay.example.com/api/v1/auth/login -H 'content-type: application/json' -d '{}'
```

返回 `401 AUTH_INVALID` 表示已进入凭据检查，不表示实际账号或密码正确。

**控制台提示 `Another variable with this name already exists in this worker`**：检查 `[vars]` 是否声明了同名变量。选择一处维护，不要同时声明同名 Text 和 Secret。

**登录成功，主机列表为空**：先检查账号和主机的在线日志，再核对 `GET /api/v1/devices` 返回的设备是否带 `membershipId`。旧中继缺少这个字段时，客户端可能过滤掉设备。

**主机在线但无法打开项目**：先核对主机是否支持客户端协议。不要关闭鉴权或公开本机端口来排查。

**空闲后出现 `CONNECTION_NOT_FOUND`**：检查中继是否将连接表和会话持久化。只保存在内存中的旧版本会在休眠唤醒后丢失状态。
