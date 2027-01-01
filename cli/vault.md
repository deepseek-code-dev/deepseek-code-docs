# 凭据保管与引用（Vault）

在 `dcl` 中输入 `/vault`，把同一账号的令牌、用户名、密码等存为一条凭据的多个加密字段。聊天里只告诉 Agent 凭据名和字段名，例如：“用 `github` 的 `token` 字段检查 GitHub 登录是否有效，只报告结果。”不要把令牌贴进聊天、脚本或项目文件。

**从旧版升级：旧凭据默认禁用。** 打开 `/vault`，逐条核对字段、用途和到期时间，确认仍需使用后再启用。新版没有独立的 `Policy`，不再按旧目标和操作限制用途，也无需登记接收程序。原有[工具权限检查](./permissions.md)不变。

## 第一次使用

1. 单独输入 `/vault`，用 `↑`、`↓` 选择系统密钥环或主密码，按 `Enter` 确认。也可以直接按 `K` 或 `M`。选择主密码后，在同一页输入至少 12 个字符的密码，按 `Enter` 移到确认框，再输入一次并按 `Enter` 创建。两次不一致时只需重填确认框。
2. 空列表按 `Enter` 新增，已有凭据时按 `A`。用 `↑`、`↓` 选 `GitHub`，按 `Enter`。面板会填好名称 `github`，光标直接落在 `token` 的输入位置。
3. 输入令牌，界面只显示圆点。只需要令牌就按 `Ctrl+S` 保存，**没有填写的模板字段不会保存**。要一起保存用户名，先按 `Tab` 移到 `username`。也可以用 `↑`、`↓` 移到 `Save` 按 `Enter` 保存，`Esc` 取消。

新凭据默认启用，用 `←`、`→` 切换。到期时间填 Unix 秒，留空表示不过期。禁用或到期后不能注入字段值。凭据名、说明和字段名对模型可见，不要写入秘密。

## 平台模板与自定义字段

- **GitHub、Gitee、GitLab**：`token`、`username`、`password`、`apikey`。
- **Cloudflare**：`token`、`apikey`、`account_id`、`username`、`password`。API Token 和全局 API Key 是不同凭据，分别填在 `token` 和 `apikey`。
- **Google**：`apikey`、`username`、`password`、`token`。
- **DeepSeek、OpenAI、Anthropic、OpenCode**：`apikey`、`username`、`password`。

同一平台可以有多个账号。新增时将 `Name` 改为 `github-work` 等不同名称，引用也相应改为 `vault://github-work/token`。模板只预填名称和字段，不会登录平台或验证凭据。

没有合适的模板就选 `Custom`，自己填写 `Name`、`Field 1` 和 `Value`。所有模板都可选 `+ Add field` 按 `Enter` 或用 `Ctrl+A` 追加字段；`Ctrl+D` 删除当前字段。自定义字段需要同时填写字段名和值。

**修改凭据名**：在列表选中凭据按 `E`，光标会停在 `Name`。按 `Ctrl+U` 清空旧名，输入新名后按 `Ctrl+S` 保存，无需重填用户名或密码。名称已占用时不能覆盖，`Esc` 可取消。改名后旧的 `vault://` 引用失效，记得同步修改脚本和环境文件中的引用。

**复制字段值**：在列表选中凭据按 `C`。有多个字段时用 `↑`、`↓` 选择，按 `Enter` 复制到剪贴板。界面不显示明文，审计会记一次使用。禁用或到期的凭据不能复制，用完请清空剪贴板。

编辑时同名字段的值留空会保留原值。按 `H` 查看审计，`L` 锁定，`D` 后按 `Y` 确认删除。删除本机记录不会撤销服务端令牌，泄漏时还要去服务端吊销。

独立终端用 `dcl vault add` 选择平台，或用 `dcl vault add github` 直接打开 GitHub 模板。指定其他非平台名称会打开自定义表单。用 `dcl vault update github` 编辑已保存的字段，`dcl vault delete github` 删除。不要在命令行追加秘密。

## Agent 如何查询凭据

`/vault` 打开管理面板，`/dc-vault` 调用内置技能。这个技能不出现在技能列表里，但在每种模式下都能加载；模型没有加载就使用 Vault 时，dcl 会提醒它一次。Agent 用 [Brush](./settings.md#内置-brush-rust-posix-bash-shell) 内置命令查询。以下查询都支持 `--json`；普通终端把开头的 `dc-vault` 换成 `dcl vault`。

```sh
dc-vault status                 # 查看保管库状态
dc-vault list                   # 查看凭据列表
dc-vault list github --json     # 查看指定凭据的元数据和字段名
dc-vault exists github          # 检查凭据是否存在
dc-vault exists github token    # 检查字段是否存在
dc-vault get github token       # 返回 vault://github/token
dc-vault audit                  # 查看审计记录
dc-vault audit github           # 只看指定凭据的记录
```

**`get NAME FIELD` 只返回引用 `vault://名称/字段`，不返回明文。**

需要登录且你允许使用 Vault 时，Agent 应先实际运行 `dc-vault list 名称 --json`，而不是看到空表单就请你登录。它根据字段名选择引用，核对网站来源后编写 Browser 脚本填写并提交。执行端把引用替换为真实值，模型不用读取密码。邮箱已在浏览器登录或你允许它使用邮箱时，它会自己去取邮件验证码。短信或验证器的验证码直接发到对话里即可，它会填入当前页面。人机验证、安全密钥或登录失败时，仍可能需要你操作。

`dc-vault` 是 Brush 的内建命令，直接写命令名运行；`which` 找不到它。会话中另外启动的 `dcl vault status` 或 `dcl vault list` 是独立进程，用主密码时它显示 `locked` 只表示这个进程没有解锁，不代表当前会话的状态。

查询失败不代表凭据不存在。若提示未解锁，打开 `/vault` 解锁后重试。Brush 中的查询错误不会因后续 `; true` 变成成功，`exists` 未命中仍可用于条件判断。

## Brush：直接运行外部程序

本机交互主回合的 Brush 在启动外部程序前解析参数和环境变量值中的引用，不对整段 Brush 脚本做替换。以下两种写法任选一种，给 GitHub CLI `gh` 传入令牌，只读请求当前用户信息，不打印响应正文。

```sh
GH_TOKEN="$(dc-vault get github token)" gh api user --silent
GH_TOKEN=vault://github/token gh api user --silent
```

也可以显式使用 `dc-vault run [--env-file FILE] -- command ...`。不要把引用放在 `sh -c` 等脚本源码中。

## 其他 Shell：使用 dc-vault run

默认 Shell 不是 Brush 时，Agent 仍可使用上面的 `dc-vault` 命令，但引用只在 `dc-vault run` 的参数和环境变量中解析：

```sh
GH_TOKEN=vault://github/token dc-vault run -- gh api user --silent
```

只有本机交互主回合中写明 `dc-vault` 的前台命令可以访问，命令结束后权限失效。命令中必须出现所用的凭据名和字段名，或使用 `--env-file`。输出中的明文会被遮盖。WSL 不支持。

## 普通终端：必须用 run

Bash、Zsh 等普通 Shell 不会自动解析引用。用 `dcl vault run` 启动程序，`--` 后面是程序和参数。例如：

```sh
GH_TOKEN=vault://github/token dcl vault run -- gh api user --silent
```

也可以在 `github.env` 中写一行 `GH_TOKEN=vault://github/token`，不存令牌。每行写一个 `NAME=value`，不执行脚本。只用可信的环境文件。

```sh
dcl vault run --env-file github.env -- gh api user --silent
```

## SSH

[SSH 工具](./ssh.md#vault)可以直接保存 `vault://router/username` 和 `vault://router/password` 这样的引用，每次连接时再读取。不需要 `sshpass`，也不要用 `sftp -b`，它不会询问密码。

## 浏览器

[Browser 工具](./tools.md#browser)只解析 `args` 的值。假设已有 `demo` 凭据的 `password` 字段，先核对当前页面的域名和密码框，再传入引用：

```js
Browser({
  description: "填写示例网站的登录密码",
  args: { password: "vault://demo/password" },
  code: "if (await page.evaluate(() => location.origin) !== 'https://example.org') throw Error('Unexpected site'); await page.getByLabel('密码').fill(browserUse.args.password)"
})
```

带凭据的 Browser 调用只支持本机 dsb，只返回执行状态和绑定信息；失败时另外说明出错的行号、方法和原因类别，不返回错误原文。用 `dsb` 命令行时，通过 `--arg password=vault://demo/password` 传参。在 Brush 中可直接运行，普通终端仍须用 `dcl vault run --` 启动 `dsb`。不要把字段值作为脚本结果返回。

## 桌面应用 {#desktop-apps}

在 macOS 和 Linux X11 上，可以让 Agent 用凭据填写桌面应用的密码框，例如：“用 `demo` 的 `password` 登录这个应用。”Agent 通过 [`cua_js`](./computer-use.md) 的固定操作 `cua.fillFromVault()` 填写，模型看不到密码。它只输入一次，不会自动提交。

- **macOS**：核对应用签名和当前密码框后写入，需要支持此功能的 Helper。
- **Linux X11**：核对窗口所属的进程和程序路径，把窗口切到前台，再输入到当前光标所在的框。默认只填密码框；要填账号、邮箱等普通输入框，Agent 会加上 `visible:true`，值会在屏幕上显示。浏览器地址栏一律拒绝。**许多 Linux 应用不提供控件信息，这时无法确认光标是否在密码框**，结果会注明这一点。填写前请 Agent 先截图确认，以免密码显示在普通文本框中。

Caps Lock 打开、按住修饰键，或当前键盘布局没有密码中的某个字符时，Linux 上不会输入任何内容。不支持原生 Wayland 应用和 Windows。网页登录请用[浏览器](#浏览器)。

## 让 Agent 生成新密码 {#generate}

加密文件这类任务需要新密码时，Agent 在前台 Brush 中运行：

```sh
dc-vault generate archive password              # 24 位字母和数字
dc-vault generate archive password --length 32  # 长度 12–128
7z a -t7z -mhe=on -pvault://archive/password out.7z file
```

密码直接存入 Vault 的新字段，**命令只输出 `vault://archive/password`**，聊天和会话记录里都没有明文。已有字段不会被覆盖。需要把密码发给别人时，打开 `/vault` 选中凭据按 `C` 复制。文件用链接分享时，密码请走另一个渠道。普通终端的 `dcl vault` 没有这个子命令。

## 保存新签发的令牌

授权 Agent 保存新令牌时，先指定凭据名和一个**未使用的字段名**。例如：“把新令牌存到 `cloudflare` 的 `pages_token`，只告诉我引用。”两种方式都只新增字段；凭据不存在时创建，已有字段、禁用或到期的凭据不会被覆盖。要替换旧值，请在 `/vault` 中手动编辑。

- **前台命令**：`trusted-producer | dc-vault set cloudflare pages_token --stdin`。把 `trusted-producer` 换成只向标准输出写新令牌的可信程序。只接受管道，最多 65,536 字节，去掉末尾一个换行。不要用 `echo`、`printf`、`tee`、调试输出或中间文件传递明文。普通终端的 `dcl vault` 没有这个子命令。
- **Browser 工具**：在已经绑定的本机浏览器中，通过非机密提示确认网站已签发令牌。用下面的固定操作，把 `origin` 换成准确的 HTTPS 来源（不含路径），`selector` 必须唯一匹配可见的只读文本框、只读文本域、`code`、`pre`，或只包含该值的普通元素。值显示为 `****` 时先在网页上点开，掩码不会被保存。这不是 `dsb` 命令行方法。

```js
Browser({
  description: "保存新签发的令牌",
  code: "browserUse.saveToVault()",
  args: { origin: "https://example.org", selector: "#new-token", name: "demo", field: "token" }
})
```

网页内先加密再交给本机写入 Vault。成功后只报告 `vault://demo/token` 和任务绑定。保存失败时会说明原因，例如选择器匹配了多个元素或值仍被遮盖。先保留页面、检查字段是否已写入，不要重新签发、截图、打印网页或把值发到聊天。仅在可信页面使用：工具不能证明网页显示的值确实是刚签发的令牌。

## 存储和限制

数据库在[数据目录](./data-directory.md)下的 `vault/credentials.db`。凭据记录和最近 1000 条审计事件用 AES-256-GCM 加密。系统模式将随机密钥交给 macOS 钥匙串、Windows 凭据管理器或 Linux Secret Service；主密码模式用 Argon2id 和随机盐派生密钥。丢失主密码或对应的系统密钥后，单独复制数据库无法恢复凭据。

在 macOS 和 Linux 上使用主密码时，本机和交互式 SSH 终端默认共享解锁。首次在 `/vault` 解锁后，独立的 Vault Agent 会在内存中保管解密密钥。**断开 SSH 或退出所有交互终端不会自动锁定 Vault。** 只要 Vault Agent 仍在运行，重新连接后启动 `dcl` 就能直接使用凭据，无需再输主密码。

共享要求使用同一台主机、同一系统用户、同一数据目录和同一个 `dcl` 可执行文件。已打开的会话从下一次手动提交开始可用。

- **锁定所有共享会话**：在任一共享终端打开 `/vault`，按 `L`。Vault Agent 会清除密钥并退出。机器重启、Vault Agent 异常退出或升级替换 `dcl` 后，也要重新解锁。已经打开的会话也一样，它们会提示没有 Vault 权限。
- **新增、编辑或删除凭据**：原解锁终端可以直接操作。在其他共享终端打开 `/vault`，按 `A` 新增、`Enter` 或 `E` 编辑、`D` 删除。首次操作时输入主密码，验证通过后直接继续，删除仍需按 `Y` 确认。按 `Esc` 可取消验证，返回列表。验证只在本次打开的面板内有效，不会锁定其他会话。即使原终端已退出，也不必先按 `L`。
- **仅在当前终端使用**：用 `DEEPSEEK_CODE_VAULT_SHARE=0 dcl` 启动。这个进程既不共享自己的解锁，也不使用其他终端的解锁。它不会停止已运行的 Vault Agent。

Windows、非交互式 SSH 命令和嵌套 CLI 不共享主密码解锁。独立的 `dcl vault` 命令不会继承面板的解锁，所以 `dcl vault status` 显示锁定不代表共享会话已锁定。系统密钥环模式不使用 Vault Agent，可能需要单独解锁。子 Agent、后台任务、SDK 和 MCP 不继承前台引用权限。

## 启动自动解锁

用主密码保护的 Vault 可以在启动 `dcl` 时自动解锁，在全部关闭后自动加锁。**此功能默认关闭。** 打开 `/vault`，按 `T`，再按 `Y` 并输入主密码即可打开；同样按 `T`、`Y` 关闭。

- **启动**：任意一个 `dcl` 或 Desktop 启动后直接可用，不再询问主密码。升级、`/restart` 和重启电脑后也一样。
- **共享状态**：同一用户、同一数据目录的所有 `dcl` 和 Desktop 共用一个状态。在任一终端打开 `/vault` 按 `L`，所有窗口立即加锁；在任一终端重新输入主密码，所有窗口一起解锁。
- **关闭**：最后一个窗口退出后，进程内不再有任何密钥，手动加锁的状态也随之清除，下次启动重新自动解锁。
- **Desktop**：你在 Desktop 窗口里直接发送的消息可以使用 Vault，排队消息、H5、IM 和定时任务不可以。加锁、解锁和编辑凭据仍在 `dcl` 的 `/vault` 中进行。

**打开前请了解代价**：解密密钥保存在 `vault/auto-unlock.key`，只有当前用户可读（0600）。以你的账号或 root 运行的任何程序都能读取它并打开整个 Vault；连同它一起复制的数据目录备份也能被打开。“加锁”只约束 `dcl` 和 Desktop，不能防住这些程序。关闭功能会删除这个文件，并让所有窗口重新需要主密码。

`dcl vault` 独立命令、由工具启动的嵌套 CLI、后台任务、SDK、`dcl im run` 和 `DEEPSEEK_CODE_VAULT_SHARE=0` 不使用自动解锁。系统密钥环模式不需要此功能。

**任务运行中也能打开 `/vault`**：面板直接在当前终端打开，任务继续运行，关闭后回到原界面。但解锁不会给正在运行的回合追加权限：这一回合开始时没有 Vault 权限的话，等它结束后重新发送请求。

**解锁后 Agent 仍说用不了**：只有你亲自发消息开始的回合能用 Vault。后台任务完成通知或计划任务触发的回合不能用，错误代码是 `VAULT_NEEDS_USER_MESSAGE`。这时不用再解锁，发一条消息（如“继续”）即可。更新 dcl 或重启电脑后 Vault 会锁定，需要重新解锁。

**只向可信程序和网站传递凭据。** 接收程序可以读取、保存和转发明文。命令行参数可能出现在进程列表中，优先用环境变量。输出中的 `username`、`user`、`login`、`email`、`host`、`port` 字段不遮盖，其余字段都遮盖；不想显示的用户名请换一个字段名保存。输出遮罩只能减少意外显示，不能保护程序自己写入的文件、重定向或变换后的值，也无法隔离同一系统用户运行的恶意命令。不要打印环境变量、开启调试跟踪或回显字段；优先用只读、短期、最小权限令牌。
