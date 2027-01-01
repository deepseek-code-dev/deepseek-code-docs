# WebFetch

<a id="web-fetch-agent"></a>

## 用 web-fetch 子代理读网页

主会话默认可直接使用 [`WebFetch`](#webfetch-工具)。需要阅读长网页而不把全文带入主会话时，可让 `Agent` 启动内置的 `web-fetch` 子代理，把完整网址和问题写进 `prompt`：

```json
{
  "description": "读取发布说明",
  "subagent_type": "web-fetch",
  "prompt": "读取 https://example.com/changelog ，列出最新版本号、发布日期和不兼容变更，并附原文引用。"
}
```

子代理在自己的上下文里读网页，主会话只收到带来源网址的答案，网页正文不占用主会话的上下文。

- **只能读网页**：它只有 `WebFetch` 一个工具，不能搜索、运行命令或读写本地文件。需要先找网址时，由主会话调用 `WebSearch`。
- **默认在前台运行**：主会话等它返回再继续。需要同时做别的事时，传 `run_in_background: true`。
- **可以继续追问**：用 `SendMessage` 向同一个子代理提问，它保留已读过的内容。
- **可以换模型**：`/agents model web-fetch <模型 ID>` 让它使用更快、更便宜的模型，默认沿用父会话的模型。
- **审批不变**：访问新域名、本机地址和明文 HTTP 的规则与直接调用 `WebFetch` 相同。

`explore`、`plan` 和 `guide` 子代理仍然直接带有 `WebFetch`。

在 [`/tools`](./tools.md#启用与按需加载) 中只关掉 `WebFetch` 的“启用”，模型仍可按需加载；两个开关都关闭则子代理也无法读取网页。

## WebFetch 工具

已知网址时，用 `url` 指定网页或 PDF，用 `prompt` 说明要找什么。要对多页问同一个问题，见[一个问题，多个网页](#一个问题-多个网页)。单页读取先提取正文，再按长度处理：

- **短页直返（≤ 20,000 字符）**：直接返回清洁后的正文，不再额外调用模型做摘要，响应更快且无信息折损。
- **长页摘要（> 20,000 字符）**：使用当前会话的模型按 `prompt` 回答（输出最多 8,192 token，上下文较小时会扣除输入和协议开销再确定预算，默认关闭深度思考；若上游 HTTP 400/422 拒绝关闭思考参数，自动按会话原思考设置重试一次）。若摘要仍超输出上限或为空，自动优雅降级返回前 20,000 字符并附带 `next_offset`，模型可继续分段读取。

终端里显示为 `Fetch(https://...)`。网页文本中的长 Base64 数据会先折叠为一行占位符。需要原始响应正文时，可通过 `Bash` 运行 `curl -o page.html https://example.com/`。

- **内容协商**：直接抓取时默认发送 `Accept: text/markdown, text/html, */*`。响应类型为 `text/markdown`（可带 `charset`）时按 Markdown 读取，HTML 则提取可读正文。提取时保留标题层级、列表和代码块的缩进。页面按服务器或网页声明的编码解码，GBK 等非 UTF-8 网页也能正常读取。
- **缓存与超时**：HTTPS 网页缓存 15 分钟，明文 HTTP 不进入共享缓存。网页上限 2 MiB，请求超时 **30 秒**（建连超时 **10 秒**），Jina Reader 超时 **30 秒**。
- **PDF**：上限 20 MiB，优先提取文字，扫描页使用本地 OCR。超过 10 页时默认读取前 10 页，可传 `pages: "11-20"` 继续读。单次最多处理 50,000 个字符。
- **协议与重定向**：没有匹配的明文授权时，公网 `http://` 先试 `https://`，不会静默回退到 HTTP。HTTPS 抓取可跟随同主机及跨主机公网重定向（最多 10 跳），但严格拦截公网跳转到本机/内网地址（防 SSRF）。仅支持 HTTP/HTTPS，`file://`、`ftp://` 等协议继续拒绝。
- **备用读取方式**：公网 HTTPS 遇到网络错误、HTTP 401/403/406/429/5xx，或只读到空壳页面（HTML 至少 1 KiB 但正文不足 200 字符，或含未渲染的模板）时，可能把网址交给外部 Reader（默认 Jina Reader），再尝试本机无头 Chrome。404 不会触发回退。
  明文 HTTP、本机和内网地址、带敏感查询参数的网址、`r.jina.ai` 自身、`raw` 读取和带自定义请求头的请求都不交给外部 Reader。可[设置 Reader 列表和浏览器回退](./settings.md#webfetch-外部-reader-与本机无头-chrome-playwright-回退)。
- **HTTP 代理配置**：可在 `config/config.json` 中单独配置 `web_fetch.proxy`（仅支持 `http://` 与 `https://`，每次调用实时生效无需重启），未配置时沿用环境变量 `HTTP_PROXY`/`HTTPS_PROXY`/`NO_PROXY`；访问本机/回环/内网地址时始终绕过代理：
  ```bash
  dcl config set fetch.proxy http://localhost:10808
  dcl config set fetch.proxy off    # 清除代理
  ```
  也可在交互界面通过 `/config fetch-proxy` 或 `/config` 面板的 `Web fetch proxy` 项设置。
- **本机与内网审批**：`localhost`、回环、内网、链路本地地址和不带点的主机名保留原协议。本地 HTTPS 按本地网络权限处理；本地 HTTP 还需要明文授权，普通工具批准或 bypass 模式本身不是明文授权。
- 页面较长时分段读取：结果带有 `next_offset` 时，用它作为按字符计的 `offset` 继续读。非空页面读到或超过末尾时，直接返回 `Nothing left to read from offset N: this page's text is M characters long.`，无需再调用模型。
- 需要登录的私有页面会失败，请改用有认证的 MCP 工具或 `gh` 等命令。

新域名的审批还取决于权限模式和域名规则，见[访问新网站](./permissions.md#访问新网站)。

## 读取仅支持 HTTP 的页面

传入公网 `http://` 地址后，如果看到 `certificate not valid for name`，可能是升级到 HTTPS 时证书与主机名不匹配。这并不说明原 HTTP 页面不可用。核对审批提示中的原始网址和失败原因，再决定是否允许明文读取。不要关闭证书校验。

### 明文 HTTP 的四档授权

内网知识库往往有许多页面，却没有 HTTPS。用户可以只批准一次读取，也可以记住对这个站点的决定，不必每打开一篇文章就确认一次。以下是原生引擎中 `WebFetchHttp` 审批的规则。

例如，首次读取 `http://intranet.example:8080/guide` 时，核对页面地址和授权站点 `http://intranet.example:8080`。明文请求和返回内容都可能被第三方看到或修改。

| 选择 | 对哪些请求生效 |
| --- | --- |
| Allow once | 只允许这一次读取，不保存。再次读取同一页，或跳转到另一个 HTTP 页面，都不沿用这次同意。 |
| Allow for this session | 当前会话可读取该站点的其他页面；新会话重新询问。 |
| Allow for this project | 当前用户今后在这个项目读取该站点时不再询问，不影响其他项目或同事。 |
| Allow for this user across projects | 当前用户在本机所有项目都可读取**这个站点**，不是允许所有 HTTP 网站。 |

也可选 **Deny**。按 Esc 取消，或需要确认时无人应答，都不发送明文请求。要查看或撤销已保存的授权，请使用同一个应用数据目录：

```text
dcl config http-grants list
dcl config http-grants revoke ID
```

`list` 返回 JSON 列表。先核对 `origin` 和 `scope`，再把 `ID` 替换为该行的数字 `id`。撤销只删除这一条；如果还有其他匹配授权，仍可读取。**Allow once** 不会出现在列表中。

**SDK（stream-json）：** 收到 `control_request` 时，检查 `request.subtype` 为 `can_use_tool`、`request.tool_name` 为 `WebFetchHttp`。向用户展示 `request.input` 中的 `url`、`origin`、`local` 和可选的 `reason`。按原 `request_id` 回复 `control_response`：内层决定例如 `{"behavior":"allow","httpScope":"http_once"}`。`httpScope` 必须从 `request.httpScopes` 中选择（`http_once`、`http_session`、`http_project`、`http_user`）；不能修改输入或附带 `updatedPermissions`。拒绝用 `{"behavior":"deny"}`。仅回复 `allow` 不授权。

**什么时候询问：**

- **内网 HTTP：** 保留原协议。没有匹配授权时，把内网访问和明文风险合并为一次询问。
- **公网 HTTP：** 没有匹配授权时先试 HTTPS，成功就不打扰用户。升级失败而需要按原地址读取时，说明失败原因，再询问是否允许明文读取。已有匹配授权时，可按原 HTTP 地址读取。
- **原始链接是 HTTPS：** 正常校验证书。即使此站点已有 HTTP 授权，也不因 HTTPS 失败而降级。

**授权边界：** 站点按协议、主机和端口匹配，不包含其他子域或端口。每次重定向都重新检查目标，继续拦截公网到内网的跳转。以上授权只允许 WebFetch 读取，不覆盖显式拒绝规则，不允许明文发送 Cookie、认证头或含令牌的 URL，也不把内网页面交给第三方 Reader。实际使用 HTTP 时，结果标注「HTTP 明文」。

### 为什么不能静默回退？

公开不等于可信：即使文章不需要保密，使用 HTTP 仍会让网络中间方看到访问路径，也可能让对方替换正文。对于 WebFetch，这意味着模型可能把被改写的文字当作原站材料引用。自动回退还会让干扰 HTTPS 连接的一方有机会迫使客户端改走明文。因此，不应自动降低保护，也不应通过关闭 TLS 证书校验来消除报错。

这项取舍保留了两件不同的事：**用户可以知情选择读取一份只能用 HTTP 取得的公开资料；WebFetch 不能据此声称已经验证了它的来源。** 如果结论依赖原文的真实性，应另找证书有效的官方 HTTPS 来源核对。

## 一个问题，多个网页

要对多个页面问同一个问题，改传 `urls`（1–10 个 HTTP(S) 地址）：

```json
{"urls":["https://docs.rs/","http://intranet.example/guide","https://localhost/status"],"prompt":"每个页面向谁提供什么服务？"}
```

`url` 和 `urls` 不能同时传。地址规范化后不能重复：默认端口、主机名大小写或不同的 `#fragment` 不会产生新的页面。`offset` 只适用于单个 `url`；要续读某一页，用该页的 `url` 和 `next_offset` 再调用一次。

批量读取先审完权限，再发送网页请求。与单个 `url` 不同，批量 `urls` 不会在审查前探测 HTTPS：请直接传入希望访问的协议。在默认权限下，上例的公开 HTTPS 通常不用问；工具先询问第二个地址的明文授权，再询问第三个地址的私有 HTTPS 权限。即使第二个地址已获准，也要等第三个答复后才开始读取。拒绝只影响对应地址。项目或用户范围的明文授权可覆盖本批后续同源地址；只允许本次请求则不会。`dontAsk` 将需要询问的项列为拒绝；`bypass` 可直接读私有 HTTPS，但不能代替明文 HTTP 授权。

最多同时读取四页。每个成功读取且非空的页面单独用模型回答，即使它很短。结果按输入顺序列出 `URL: …`，下一行是答案、错误或拒绝原因；明文警告仍然保留。各页平分输出预算，超出份额的段落末尾会标记 `[cut to this URL's output budget]`。
