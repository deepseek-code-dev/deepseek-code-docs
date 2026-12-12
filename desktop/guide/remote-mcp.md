# 远程 MCP 端点

`dc-server --enable-mcp-server` 把 DeepSeek Code 的工具开放给远程 MCP 客户端，例如 Gemini 网页版的 Developer Mode。端点默认关闭。这与在[自定义 → MCP](../configuration/mcp.md)添加外部服务的方向相反。远程模型负责规划并消耗客户端一侧的额度，文件和命令由服务器处理。服务器不替客户端生成聊天回复；`auto` 下只有[交给分类器的调用](../configuration/permissions.md#自动权限与分类器)才可能另外请求分类模型。

端点使用 Streamable HTTP 和 OAuth 2.1（授权码 + PKCE，`S256`）。对外使用 HTTPS，可由[服务器或反向代理](./web-and-mobile.md#让其他设备访问)提供，也可使用 Cloudflare Tunnel。

## 启动

```bash
dc-server --enable-mcp-server --mcp-public-url https://mcp.example.com
```

`--mcp-public-url` 是客户端访问的基础地址，不含 `/api/mcp/...`。不传时协议取 `X-Forwarded-Proto`（缺省为 `http`），主机先取 `X-Forwarded-Host`，再取 `Host`。建议明确填写公网 HTTPS 地址。

先用浏览器打开 `https://mcp.example.com/.well-known/oauth-authorization-server`，应看到包含 `authorization_endpoint` 和 `token_endpoint` 的 JSON。开启 MCP 后，多人账号模式也公开这个地址和 `/.well-known/oauth-protected-resource` 的发现信息，调用工具仍须授权。未开启时发现地址返回 404。若看到网页而非 JSON，检查代理是否将 `/.well-known/` 转发给了 `dc-server`。

查看要填进客户端的 Client ID 和 Client secret：

```bash
dc-server --print-mcp-client
```

第一次运行时生成，保存在数据目录的 `mcp/server/client.json`，之后每次打印同一对。在另一终端使用与服务相同的数据目录，勿分享输出。

## 用 Cloudflare Tunnel 开放到公网

`dc-server` 保持只监听本机，由 `cloudflared` 把公网 HTTPS 转发进来：

```bash
cloudflared tunnel --url http://localhost:30085
```

命令会打印一个 `https://<随机名>.trycloudflare.com` 地址，把它作为 `--mcp-public-url` 传给 `dc-server`。长期使用建议建一个命名隧道并绑定自己的域名。这个命令会转发整个端口，不只转发 MCP；先[创建管理员并检查注册设置](./accounts.md#第一个账号)。

## 在 Gemini 网页版中连接

1. 打开 Gemini 设置里的 Developer Mode，新建一个 MCP 连接。
2. MCP Server URL 填 `https://<公网地址>/api/mcp/code/gemini`。
3. 展开 Additional settings，填入 `--print-mcp-client` 打印的 Client ID 和 Client secret，点 Next。
4. 勾选风险确认，点 Connect，在 Google 的账号关联提示里点 Agree and continue。
5. 在服务器授权页确认身份。默认用[自己的账号](#多人服务器)登录；仅使用所有者身份时才在服务器页面输入 `dc-server --print-token` 显示的访问令牌。选择开始时的工作区，点 Allow。
6. 回到 Gemini，确认应用名称后点 Connect。名称不能与已有应用相同。

完成后，Tool schemas 里能看到工具列表，只读工具带有 Read-only 标记。

### 使用建议

- 模型选 Auto，或切到 Task 模式。在 Deeper analysis 模型下，Gemini 有时在工具都执行成功后仍回复“没有工具权限”。
- 如果 Gemini 对写文件、运行命令等操作弹出确认，Allow once 只放行这一次，Always allow 之后不再询问。这不能替代服务器的权限检查。
- DeepSeek Code 更新后如果工具参数有变化，在 Developer Mode 的 Tool schemas 页点 Sync schema，Gemini 才会用新的参数。
- 公网地址变化后（例如 trycloudflare 的临时地址），要在 Gemini 里重新连接并授权。

## 模式

地址中 `/api/mcp/` 之后的一段是 DeepSeek Code 的模式（`dcl mode list`），工具集合跟随该模式：

- `/api/mcp/code/gemini`：默认模式，提供该模式已启用且可远程使用的工具。
- `/api/mcp/pi/gemini`：只有 Bash、Read、Edit、Write。
- `/api/mcp/bash/gemini`：只有 Bash。
- 自己建的模式同样可用，不能使用保留路径段 `servers` 和 `oauth`。末尾固定为 `/gemini`。

每个模式在客户端里单独建一个连接。授权时签发的令牌只能用于对应模式的地址。

## 工具

除了模式里的内置工具，端点还提供：

- `get_project_context`：当前工作区、平台、项目说明（`AGENTS.md`、`CLAUDE.md`）、权限模式、沙箱和可用工具。建议开始任务前先调用。
- `workspace_list`：列出工作区（DeepSeek Code 的项目），标出当前工作区。
- `workspace_create`：创建并信任一个工作区。`name` 必填；`path` 可以是一个或多个绝对路径，省略时为 `<第一个工作区根目录>/<name>`。目录不存在会先创建。
- `workspace_switch`：按 ID、名称或文件夹路径切换到另一个已信任的工作区。

Gemini 每次调用工具都会新建一个连接会话。当前工作区和已加载的工具按授权保存，之后的调用会接着用；服务重启后也会恢复。

需要模型、交互或独立聊天回合的工具不提供：`Agent`、`team`、`Workflow`、`SendMessage`、`AskUserQuestion`、`EnterPlanMode`、`ExitPlanMode`、`CompactContext`、`Restart`、`ProposeGoal` 和 `ImageGeneration`。Git 通过 Bash 使用。

## 设置

端点的设置在数据目录的 `mcp/server/config.json`：

```json
{
  "permission_mode": "auto",
  "workspace_roots": []
}
```

- `permission_mode`：默认 `auto`，也可填 `ask_permissions`、`accept_edits`、`plan_mode`、`dont_ask` 或 `bypass`。远程端点拒绝 `yolo`，已有配置请改用支持的模式。若确实需要减少审批，明确选 `bypass`，它不关闭沙箱，也不等于本机 CLI 的 `--yolo`（Full Access）。具体规则见[工具权限](../configuration/permissions.md)。
- `workspace_roots`：`workspace_create` 允许使用的目录列表。所有者留空时使用系统用户主目录；要缩小范围，填写执行端绝对路径，例如 `["/srv/projects"]` 或 `["D:\\projects"]`。账号有单独的工作区限制。

`settings.json` 里的权限规则同样生效，例如 deny 规则在任何模式下都会拒绝对应调用。Bash 按沙箱设置运行，`bypass` 下沙箱仍然生效。

服务器端没有人工审批通道：需要用户确认的调用会直接返回拒绝说明。未被规则拒绝的普通只读调用在 `auto` 下直接执行。

## 多人服务器

开启[多人账号](./accounts.md)时（`dc-server` 的默认设置），每个账号连接自己的 MCP 客户端：

- 没有有效登录状态时先显示登录页。跨站跳转时浏览器可能不带本站 Cookie，需要重新登录。展开“Use the server access token”可以改用访问令牌，代表服务器所有者；用 `--hide-key-login` 启动时不提供这个选项。
- 授权页写明工具将在哪个账号中运行。开始时的工作区只能选这个账号的工作区或其中的项目。
- 客户端使用这个账号的项目、模型和设置。即使配置了 `workspace_roots`，`workspace_create` 也只能在该账号的工作区内创建。这不是[操作系统级隔离](./accounts.md#工作区和安全边界)。
- 账号被停用、修改或重置密码后，它授权过的客户端立即失效，需要重新连接并授权。
- 全服务器共用一组 Client ID 和 Client secret（`--print-mcp-client`），授权记录统一保存在服务器数据目录的 `mcp/server/grants.json`，每条记录标明所属账号。

## 安全

- 端点只接受本服务签发的 OAuth 令牌，`dc-server` 的访问令牌不能直接调用工具。授权码有效期 10 分钟，OAuth 访问令牌 1 小时，刷新令牌 30 天，刷新时轮换。
- `mcp/server/grants.json` 只保存 OAuth 令牌的哈希和授权信息。删除这个文件会撤销所有已授权的客户端，不能用来只注销一台设备。它与保存客户端密钥的 `client.json` 不是同一个文件。
- 只读工具可以按需放行；写文件和运行命令的工具，建议在客户端每次确认，不要一次性全部允许。
