# 凭据保管与授权（Vault）

在 `dcl` 空闲时输入 `/vault`，把令牌或密码存入本机保管库。以后在聊天里只说凭据名称。选择 **Auto** 后，在指定目标和操作内使用这条凭据，不需要每次再确认。不要把密码粘贴到聊天、命令行、配置说明或项目文件里。

## 第一次使用

1. 单独输入 `/vault`。按 `K` 用系统密钥环，或按 `M` 设置至少 12 个字符的主密码并再次确认。SSH 终端或无桌面 Linux 上，系统密钥环不可用时选 `M`。
2. 按 `A` 新增。用 `Tab`、`↑`、`↓` 移动，`←`、`→` 切换类型和策略。以检查一个需要令牌的接口为例，填名称 `health-check`，类型 `Bearer`，目标 `https://api.example.com/health`，操作 `GET`，策略 `Auto`。示例域名仅作占位，请换成你信任且有权访问的真实接口。
3. 在 `Secret` 一栏输入令牌。`Username` 和 `Secret` 都只显示遮罩。按 `Ctrl+S` 保存，`Esc` 返回聊天。需要用户名和密码时选 `Basic`，分别填写这两栏。
4. 告诉 Agent：“使用 health-check 检查已授权的健康接口，只告诉我 HTTP 状态。”它可以通过 `VaultList` 找到目标，再用 `VaultRequest` 提交请求。程序在发出请求前填入凭据，模型不需要知道原文。

名称、说明、类型、目标、操作、策略和到期时间是**模型可见的元数据**。不要在这些字段中放令牌、用户名或密码。名称用 1–64 个英文字母、数字、点、下划线或短横线。到期时间填 Unix 秒，留空表示不过期。

## 管理与锁定

- 列表中用方向键选择。`E` 或 `Enter` 编辑，`D` 后按 `Y` 删除，`H` 看审计，`L` 锁定当前进程。`Esc` 退出面板但不锁定；在表单内按 `Esc` 或 `Ctrl+C` 放弃未保存的编辑，`Ctrl+U` 清空当前输入。
- 编辑时用户名、密码留空表示保留。更换类型或目标必须重新输入秘密，`Basic` 还要重填用户名。更新或删除会使待审批的旧请求失效。删除本机记录不会撤销服务端令牌，泄漏时还要去服务端吊销。
- 主密码模式下，每次重新启动 `dcl` 或锁定后，打开 `/vault` 解锁一次。系统密钥环模式在系统允许时自动取钥，主动锁定后再次打开面板，密码留空按回车。操作系统仍可能要求解锁密钥环。

也可以在独立终端维护，不需要先进入聊天：

```sh
dcl vault
dcl vault list
dcl vault add health-check
dcl vault update health-check
dcl vault audit
```

删除使用 `dcl vault delete health-check`，仍需确认。不要在命令后追加密码或令牌。独立命令退出后不会为另一个 `dcl` 进程解锁。

## 授权范围

- **Auto**：只自动放行这条凭据明确允许的目标和操作。仍受[工具权限](./permissions.md)限制，不覆盖显式拒绝或额外确认。
- **Ask**：每次使用前在当前终端确认一次，不保存为永久授权。无法交互、取消或超时都不执行。
- **Deny**：禁止使用，保留记录以便以后恢复。到期、目标不符、操作未授权也会拒绝。操作留空即只保管。

`VaultRequest` 的 `credential` 是名称，`method` 使用大写的 `GET`、`POST`、`PUT`、`PATCH` 或 `DELETE`，`url` 必须与登记的 HTTPS 地址完全一致。多个操作以英文逗号分隔。地址不能带用户名、密码、查询参数或片段。除 GET 外可提交 JSON `body`。不允许自定义请求头，不跟随重定向，不使用环境代理。通用接口只返回 HTTP 状态，不把响应正文或标头交给模型。

`Bearer` 和 `OAuth` 使用 Bearer 令牌（不自动刷新），`Basic` 使用用户名和密码，`ApiKey` 使用 `X-API-Key`。优先使用只读、短期、最小权限令牌。即使返回值只有状态，目标站点仍会收到凭据；允许写方法也意味着允许模型向该地址提交业务数据。不要把能执行任意操作的通用接口设成 Auto。

## Cloudflare Pages

使用单独的 `Bearer` 或 `OAuth` 条目。将下方的 `ACCOUNT_ID` 换成 32 位十六进制账号 ID，`my-site` 换成实际项目名。不要为 Pages 混用通用 HTTP 方法。

- 列出项目：目标 `https://api.cloudflare.com/client/v4/accounts/ACCOUNT_ID/pages/projects`，操作 `pages.list`。返回第一页的项目名和可用的分页标志。
- 创建项目：目标 `https://api.cloudflare.com/client/v4/accounts/ACCOUNT_ID/pages/projects/my-site`，操作 `pages.create`。创建指定名称的项目，生产分支为 `main`，不自动关联 Git 仓库。
- 触发构建：使用同一项目级地址，操作 `pages.deploy`。需要**已经连接 Git** 的项目，触发生产分支构建，不上传本地目录，也不设置域名或 DNS。提交成功不等于构建已成功。

例如把最后一条取名 `docs-build`，Agent 调用 `VaultExec` 时只需如下参数；换成另一个项目将被拒绝：

```json
{"credential":"docs-build","operation":"pages.deploy","project":"my-site"}
```

## 存储和限制

数据库在[数据目录](./data-directory.md)下的 `vault/credentials.db`。凭据记录和最近 1000 条审计事件用 AES-256-GCM 加密。系统模式将随机密钥交给 macOS 钥匙串、Windows 凭据管理器或 Linux Secret Service；主密码模式用 Argon2id 和随机盐派生密钥。数据库不保存主密码或明文密钥。丢失主密码或对应的系统密钥后，单独复制数据库无法恢复凭据。

Vault 工具只在本机交互主会话的用户回合使用。解锁后前台会话在本进程执行，不把密钥交给常驻 worker。共享远程终端、子 Agent、后台任务、SDK 和 MCP 客户端不能借此取密。Vault 不隔离具有同一系统用户权限的程序，也不能阻止恶意程序读取键盘或进程内存。

`SshKey`、`Database` 目前只保管，操作留空，目标留空或填主机名。不会自动导入或改写现有的提供商、SSH、数据库、浏览器或 Cloudflare 配置。没有读取明文、向任意命令传密钥或自动填写浏览器密码的工具。
