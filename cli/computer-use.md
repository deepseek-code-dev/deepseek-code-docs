# 桌面操作（Computer Use & Computer Control）

DeepSeek Code 内置两套按需加载（`on-demand`）的桌面自动化工具，默认不占用普通编码会话上下文，模型通过 `ToolLoad` 按需加载并遵循统一权限审批：

- **`cua_js` / `cua_js_reset`（推荐）**：优先通过 Accessibility 操作指定窗口，用持久 QuickJS 会话编排多步操作，支持独立后台桌面与组合键。
- **`computer_control`**：仅在需要全局坐标键鼠输入或全屏截图时使用。

---

## 1. 推荐方式：`cua_js`（Accessibility + QuickJS 持久 REPL）

模型调用 `ToolLoad({"names":["computer_use"]})`（也接受 `computer-use`）加载两者。加载 `cua_js` 时也会一并加载可用的重置工具。向 `cua_js` 传入必填的 `code` 和可选的 `timeout_ms`（至少 100 毫秒）。Linux 还可传顶层 `display` 选择本机 X11 桌面。顶层 `var` 变量与 Accessibility `element_index` 快照会跨轮保留，切换显示器或调用 `cua_js_reset` 会清空它们。

> **是否可以执行普通 JS？** 可以。`cua_js` 运行在嵌入式 QuickJS（ES2020+）沙箱中，不限于 `cua.*` 调用——你可以直接执行普通纯 JavaScript（如数组/对象处理、正则、JSON、数学计算、顶层 `await`、跨轮 `var` 状态缓存）。出于安全隔离，沙箱内**没有** Node.js 的 `fs`/`child_process`/`http`/`require` 或浏览器 `window`/`fetch`，唯一可访问的宿主接口是 `cua.*` 与 `nodeRepl.*`。

### 常用 API

- **环境与权限自检**：`await cua.diagnostics()`（一键检查辅助功能权限、屏幕录制权限、锁屏状态与可见窗口数）
- **应用与窗口**：`cua.listApps()`（返回 `{ apps: [...] }`）、`cua.listWindows(app)`（返回 `{ windows: [...] }`）、`var app = await cua.getApp(name, { windowId? })`、`await app.listWindows()`（若缓存的 `windowId` 关闭或失效，会自动回退到该应用当前可见窗口）
- **等画面稳定**：操作后用 `await app.getScreenshot({ settle: true })`。它先等画面出现变化（最多 `changeMs`，默认 300 毫秒），再等变化停止（最多 `timeoutMs`，默认 2000 毫秒）。返回 `settled: false` 表示到时间后画面仍在变
- **连续点击**：窗口的大小和位置不变时，一张截图可以供多次 `clickScreenshot` 使用，每次点击前仍会核对窗口
- **一次附带多张截图**：默认只附带最后一张；给中间的截图加 `keep: true` 会一并附上，每次调用最多 5 张
- **等待与延时**：`await cua.sleep(ms)`（沙箱同样兼容全局 `setTimeout`）与 `await app.waitForSettledState({ settleMs: 150 })`
- **选择性观测**：
  - `await app.getAXState({ disableDiffing? })`：读取目标窗口作用域的 Accessibility 控件树与控件真实屏幕坐标 `frame=(x,y,w,h)`；连续调用同一窗口默认返回增量 Diff（传 `{ disableDiffing: true }` 可强制全量）
  - `await app.findElements(query)`：始终在完整 AX 树中按角色、名称、文本值或关键字快速筛选匹配元素的 `index` 列表
  - `await app.getScreenshot()`：抓取窗口截图并自动作为图片块附带给模型，且**不会清空同一窗口已缓存的 AX 元素索引**（macOS 自动在 `CGWindowListCreateImage` 失败或黑帧时回退到 `/usr/sbin/screencapture -l <wid>`）
  - `await app.getAXStateAndScreenshot()`：一次调用同时返回 AX 树与窗口截图
- **内置 `computer-use` Skill**：默认启用（`user` 状态），随附于 `skills/bundled/computer-use/`（含 `SKILL.md`、`references/api.md`、`references/guidance.md`、`references/confirmations.md`）。当模型通过 `ToolLoad` 加载 `cua_js` / `computer_use` 时，引擎会自动附带 `<system-reminder>` 提醒模型先加载该 Skill 以获取完整 API 契约、AX 优先工作流与高风险操作确认边界。
- **控件与键鼠操作**：
  - `await app.click(elementIndex | [x, y])`
  - `await app.setValue(elementIndex, text)`（写后自动回读校验）
  - `await app.typeText(text)`（支持中文与 Unicode 文本）
  - `await app.pressKey(key)`（支持单键与**组合键**，如 `Enter`、`Tab`、`Escape`、`F1`–`F12`、`Ctrl+S`、`Ctrl+Shift+Z`、`Alt+F4`、`Win+R`、`Cmd+C`、`Ctrl++`）
  - `await app.scroll(direction, opts)`、`await app.drag(fromX, fromY, toX, toY)`
  - `await app.waitForSettledState({ settleMs: 150 })`
- **独立后台桌面（不打扰主桌面）**：
  - `await cua.createDesktop()`：在 Windows 通过 `CreateDesktopW` 创建隔离后台桌面（macOS 通过 `CGVirtualDisplay` 创建虚拟显示器）
  - `await cua.launchInDesktop('mspaint.exe')`：直接在独立后台桌面拉起应用
  - `await cua.closeDesktop({ terminateProcesses: true })`：关闭后台桌面并清理其内进程

### 使用示例

```js
// 1. 在独立后台桌面启动应用并观测控件树
await cua.createDesktop();
await cua.launchInDesktop('notepad.exe');
var app = await cua.getApp('notepad');
var state = await app.getAXState();
nodeRepl.write(state.rendered_tree);
```

```js
// 2. 复用上一轮的 app，等界面稳定后查看截图。输入前先核对控件树中的目标索引。
await app.waitForSettledState({ settleMs: 150 });
await app.getScreenshot();
```

### Linux：读取 Browser 启动的 Chrome 控件 {#linux-chrome}

**Browser 负责启动浏览器，`cua_js` 负责在桌面上找到窗口。** 前者能读网页 DOM，后者通过 AT-SPI（Linux 桌面辅助功能接口）读取控件。能截图、能读网页，都不表示目标 Chrome 已向 AT-SPI 注册。

1. **核对 Browser 后端。** 用 `Browser({ensure_page:false, code:'return browserUse.help("start")'})` 查看运行中服务端的参数。没有 `accessibility` 时，升级 DCL 本身不会给浏览器加上这个功能。已有任务请复用，不要重复启动。
2. **仅在需要新建时启动。** 支持默认开启的后端会为 Linux 本机 X11 上新启动的有头 Google Chrome 尝试注册。以下示例指定服务端的 `:1`，不改变桌面全局设置。无头浏览器、其他浏览器和已打开的窗口不会因此改变。

   ```js
   Browser({
     ensure_page: false,
     code: `const r = await browserUse.start({browser:'chrome', headless:false, display:':1'});
            return r.data.browser;`
   })
   ```

   查看返回的 `accessibility`。默认注册失败时它为 `false`，`accessibilityNote` 说明原因，网页操作仍可用。必须读控件的任务可在启动参数里加 `accessibility:true`，并显式指定本地显示器，注册失败即报错。传 `accessibility:false` 可关闭这次启动的自动配置。复用时省略参数会沿用原配置，不能靠新开页签切换。

3. **在同一台机器、同一用户桌面核对窗口。** `cua_js` 的 `display` 放在工具参数顶层，不写进 `code`。只接受可信的本机 `:N` 或 `:N.screen`，不会搜索桌面。初次省略时用 `DISPLAY`，之后省略会沿用上次选择。

   ```json
   {"display":":1","code":"nodeRepl.write(await cua.diagnostics()); nodeRepl.write((await cua.listApps()).apps)"}
   ```

   下次调用在 `code` 里按目标浏览器的 **PID** 和窗口标题核对。将示例值换成实际值，PID 不是 Browser 任务 ID。

   ```js
   var pid = '12345';
   var wins = (await cua.listWindows(pid)).windows;
   var matches = wins.filter(w => w.title === 'Example Domain - Google Chrome');
   if (matches.length !== 1) throw new Error('请先核对目标窗口');
   var app = await cua.getApp(pid, { windowId: matches[0].window_id });
   var ax = await app.getAXState({ disableDiffing: true });
   nodeRepl.write({ count: ax.element_count, notes: ax.notes });
   ```

若能看到窗口但控件数为零，检查 `notes`。提示 PID 未注册时，核对 Chrome 和 DCL 是否使用同一用户会话的辅助功能总线；选中相同的 X11 显示器并不能保证这一点。窗口归属不唯一时先重新核对 PID 和窗口 ID，不要猜坐标点击。此时结果会自动附上窗口截图，可接着用 `await app.clickScreenshot([x, y])` 点击图中位置。操作后读回目标控件或网页结果，不能只看 `delivered`。

### Linux 和 macOS：打开浏览器并一次完成多步 {#linux-browser}

有些网站不接受带调试端口的浏览器。这时可以让 Computer Use 打开一个普通 Chrome，用类似 Playwright 的写法操作，多个步骤放在一次调用里：

```js
var app = await cua.openBrowser({ profile: 'work', url: 'https://example.com/login' });
await app.getByLabel('Email').fill('demo@example.com');
await app.getByRole('button', { name: '下一步' }).click();
await app.waitForURL('/welcome');
return await app.getByRole('heading').first().textContent();
```

- **profile**：和 Browser 工具、`browser-use` 命令共用同一批持久 profile，登录状态相通。同一个 profile 同时只能由一方使用，被占用时报 `PROFILE_BUSY`。该 profile 的窗口已由 Computer Use 打开时直接复用，dcl 退出或重启后窗口仍保留。
- **默认 profile**：在用户配置 `~/.deepseek-code/config/settings.json` 中设置，未设置时用 `default`。项目配置不能指定。

  ```json
  { "computerUse": { "browser": { "profile": "work" } } }
  ```

- **定位**：`getByRole`、`getByLabel`、`getByText` 会等到唯一、可见、可用的控件再操作，输入只发送一次。找不到或匹配多个时，报错会列出候选控件。默认只在网页里找，`scope:'window'` 才包括工具栏和浏览器弹窗。
- **与 Playwright 的区别**：它读的是辅助功能控件树，没有 CSS 选择器，也不能在网页里执行 JavaScript。需要这些时用 Browser 工具。
- **macOS**：定位、`fill`、`click(index)` 和 `goto` 在其他窗口后面也能操作，不占用键盘。`typeText` 和 `pressKey` 只在该窗口位于前台时有效，否则直接报错，不会假装已发送；需要按键时先用 `await app.activateWindow()`，表单尽量点击提交按钮。你正在用同一个 Chrome 的另一个窗口时，`goto` 会让目标窗口短暂成为当前窗口，随后立即切回。首次打开网址时，macOS 会询问是否允许 “DeepSeek Computer Use” 控制 Google Chrome，选择允许；误选后可在“系统设置 → 隐私与安全性 → 自动化”中修改。升级后若提示 helper 版本过旧，重新运行 `dcl cua helper install`。
- **密码**：`fill` 不填密码，用 [Vault](./vault.md#desktop-apps) 填写。

### Linux：激活窗口、键盘与密码 {#linux-input}

- **操作前自动激活窗口**：点击、滚动、拖拽和键盘输入会先把目标窗口切到前台，不需要另外用 `xdotool` 或 `wmctrl`。窗口未获得焦点（例如同一应用还开着对话框）或操作点仍被遮挡时拒绝操作。
- **Chrome 可在后台操作**（Linux X11）：对 Chrome 和 Chromium 窗口，`getByRole` 等定位操作、`goto`、`typeText` 和 `pressKey` 不需要把窗口切到前台，也不占用你的鼠标和键盘焦点。同一 profile 的多个窗口可以分别操作。坐标点击、滚动、拖拽和 Vault 填写仍会激活窗口；窗口最小化时不能操作。
- **键盘**：`typeText` 向当前焦点控件输入文字，支持中文，`\n` 是回车，一次最多 2000 个字符。`pressKey` 按单个键或组合键，例如 `Ctrl+C`。窗口中途失去焦点就停止，并说明已输入多少。你正按着鼠标键或 Ctrl、Shift 等键时，会等最多 1.5 秒，仍未松开才停止并说明原因。`Alt+Tab`、`Super+…` 等桌面快捷键会被拒绝。较长的文字优先用 `setValue` 写入可编辑控件。
- **终端内容**：终端运行在 tmux 里时，用 Bash 执行 `tmux capture-pane -p` 读文字最省。没有 tmux 时，可从控件树读取终端文字（需要终端程序支持辅助功能），否则看截图。
- **密码**：可以用 Vault 凭据填写桌面应用和系统浏览器的密码框及其他输入框（macOS 只支持密码框），见[桌面应用](./vault.md#desktop-apps)。

### TUI 展示与模型输出

- **TUI 交互**：折叠态以 `● #N cua_js(code…)` / `● #N computer_control(action)` 预览；点击展开后显示完整多行代码/命令、横线分隔符与纯文本输出。
- **操作后的反馈**：脚本以点击或输入结束且没有自己观察窗口时，结果会附上变化的控件。窗口没有控件时，只附截图的保存路径和画面有没有变化，图片不发给模型，模型需要时再用 `Read` 打开。用 Vault 填写密码后不自动截图。
- **模型输入**：`cua_js`、`cua_js_reset` 与 `computer_control` 的 `function_call_output` 均会自动去除冗余包装 JSON 与空字段，以干净纯文本返回给模型；有截图时自动附带多模态图片块。

---

## 2. CLI 子命令与 MCP 服务（`dcl cua`）

除内置工具外，`dcl` 还直接提供零配置子命令，便于外部客户端（如 Codex `node_repl` 或其他 MCP 客户端）调用原生 Computer Use：

```bash
# 安装并启动独立签名 Helper App（推荐，一次授权后所有终端与 SSH 均可直接调用）
dcl cua helper install
dcl cua helper status
dcl cua helper stop

# 一键交互式授权引导（macOS 自动打开对应系统设置并实时轮询直到就绪）
dcl cua setup

# 仅检查状态并打开设置，不阻塞等待
dcl cua setup --no-wait

# 启动标准 stdio MCP 服务（支持 text + image 内容块）
dcl cua mcp

# 单次 CLI 调用
dcl cua call diagnostics
dcl cua call list_apps
dcl cua call get_app_state --args '{"app":"Notepad","include_screenshot":false}'
```

---

## 3. 旧版全局坐标控制：`computer_control`

当需要直接操作当前主屏幕全局坐标时，可按需加载 `computer_control`（参数与旧版 `computer_use` 兼容）：

| action_type | 功能 | 参数与默认值 |
|---|---|---|
| `MouseMove` | 移动鼠标 | `coordinate: {"x": 100, "y": 200}`，最近一张全屏截图上的像素坐标，需要先截图；大图缩小后会自动换算 |
| `MouseClick` | 单击 | 可选 `coordinate`；`button` 默认 `Left` |
| `MouseDown` / `MouseUp` | 按住 / 松开鼠标按钮 | `button` 默认 `Left` |
| `MouseScroll` | 滚动 | `scroll_x` / `scroll_y` |
| `KeyPress` / `KeyDown` / `KeyUp` | 键盘操作 | `key`，例如 `Enter`、`Tab`、`Escape`、`a`、`F1` |
| `TypeText` | 输入文字 | `text` |
| `Screenshot` | 截取主屏幕并保存文件 | 保存到 `~/.deepseek-code/cache/screenshots/` 并自动附带给模型 |
| `Wait` | 等待 | `duration_ms`，默认 `1000` |

在 macOS 上，Helper 运行时由它执行这些操作，所以通过 SSH 登录也能截全屏、点击和输入：

- 屏幕锁定时不能截图和输入。点击位置或当前应用是密码管理器时拒绝输入。
- 提示 Helper 太旧时，在这台 Mac 的终端里重新运行 `dcl cua helper install`。
- 如果提示 `uncertain_delivery`，先截图确认操作是否已生效，再决定要不要重试。

系统授权弹窗等窗口也会出现在 `cua.listApps()` 和 `cua.listWindows()` 中，带有 `layer` 字段。

---

## 4. macOS 桌面操作配置指南（按步骤操作）

在 macOS 上让 DeepSeek Code（`dcl` / `dcd`）正常观察与操作桌面，有两种方式：

### 推荐方式：安装独立 Helper App（一次授权，所有终端与 SSH 通用）

由于 macOS 的 TCC 权限绑定在图形会话的宿主应用上，**纯 SSH 会话（`sshd-session`）无法可靠持有屏幕录制与辅助功能权限**。推荐通过 `dcl cua helper install` 安装独立运行的 Aqua 图形会话后台助手：

```bash
# 1. 生成并签名 ~/Applications/DeepSeek Computer Use.app，注册为 Aqua LaunchAgent
dcl cua helper install

# 2. 检查 Helper 与权限状态（diagnostics 中会出现 via_helper: true）
dcl cua helper status

# 3. 引导授权（甚至可以在 SSH 里运行，会在已解锁的本机屏幕上直达系统设置）
dcl cua setup
```

原理与特性：
- Helper App 安装在 `~/Applications/DeepSeek Computer Use.app`（`CFBundleIdentifier = ai.deepseek.code.computer-use`，`LSUIElement = true` 不占 Dock 图标），通过 `~/Library/LaunchAgents/ai.deepseek.code.computer-use.plist`（`LimitLoadToSessionType = Aqua`）常驻图形会话。
- Helper 监听仅当前用户可访问的本地 Unix Socket：`~/.deepseek-code/state/cua-helper.sock`（权限 `0600`）。
- 只要该 Socket 在线，所有本地终端、IDE 终端、**SSH 会话**里的 `dcl`（`cua_js`、`dcl cua call`、`dcl cua setup`）都会自动透明委托给 Helper 执行；若需强制走本进程本地执行，可设置环境变量 `DEEPSEEK_CODE_CUA_FORCE_LOCAL=1`。
- 你只需要在系统设置中为 **DeepSeek Computer Use** 勾选一次辅助功能/设备控制与屏幕录制权限即可，切换终端或重连 SSH 都无需重复授权。
- **重要提示（避免重复授权）**：Helper App 使用本机 ad-hoc 签名，平时只更新 `/usr/local/bin/dcl` 不会影响已授权的 Helper；授权完成后**请勿反复执行 `dcl cua helper install`**（重新生成签名会改变 CDHash，导致 macOS TCC 要求重新开关权限）。若勾选权限后需要让 Helper 立即生效，**仅重启进程即可**。需要更新 Helper 时，如果你有 Apple 开发证书，可以加 `--signing-identity "<证书名称>"`；一直用同一张证书签名，更新后通常不用重新授权。签名要用到钥匙串，请在 Mac 本机的终端里运行，不要通过 SSH。重启命令：
  ```bash
  launchctl kickstart -k "gui/$(id -u)/ai.deepseek.code.computer-use"
  dcl cua helper status
  ```

### 传统方式：直接给当前终端 / Desktop 应用授权

在 macOS 上，如果不安装 Helper App，也可以在本机终端直接运行 `dcl cua setup`，检测缺失权限、打开系统设置并检查授权状态。也可以按以下 **4 步** 手动完成授权：

### 第 1 步：保持 macOS 桌面已解锁（不要锁屏）
- macOS 在锁屏状态（`CGSSessionScreenIsLocked = true`）下会屏蔽窗口帧渲染并隐藏非活跃窗口，导致截图全黑、部分应用窗口无法枚举。
- 操作前请确保本机物理屏幕或屏幕共享会话处于**已登录且未锁屏**状态（不要合盖休眠，也不要仅通过无图形会话的纯 SSH 登录测试 GUI）。
- **长期无人值守运行**需要同时关闭自动锁屏和空闲休眠，并让 `caffeinate` 在登录后自动常驻。只运行一次 `nohup caffeinate ... &` 在重启或重新登录后不会恢复。

  1. 打开 **系统设置 → 锁定屏幕**，把「关闭显示器」设为**永不**；macOS 27 不再单列「开始屏幕保护程序」，如果你的版本有该项也设为**永不**。显示器永不休眠后，「要求输入密码」在部分版本会置灰；它没有触发时机，通常不会再锁屏。如果该项仍可操作，再设为**永不**；如果它被 iPhone Mirroring 的自动认证强制为「立即」，需要先在 iPhone Mirroring 中调整认证方式。

     设置后界面大致如下。电池和电源适配器两处都应是 `Never`；第三项置灰时无需强行修改：

     ![macOS 27 锁定屏幕设置：关闭显示器设为 Never，密码要求项置灰](../assets/cli/computer-use/macos-lock-screen-settings.jpg)
  2. 关闭空闲休眠并确认：
     ```bash
     sudo pmset -a sleep 0 displaysleep 0 disksleep 0
     pmset -g custom
     ```
     输出中 `sleep`、`displaysleep`、`disksleep` 应均为 `0`。
  3. 创建 LaunchAgent，让 `caffeinate` 随图形登录启动，并在退出后自动重启：
     ```bash
     mkdir -p ~/Library/LaunchAgents
     cat > ~/Library/LaunchAgents/local.caffeinate.plist <<'PLIST'
     <?xml version="1.0" encoding="UTF-8"?>
     <!DOCTYPE plist PUBLIC "-//Apple//DTD PLIST 1.0//EN" "http://www.apple.com/DTDs/PropertyList-1.0.dtd">
     <plist version="1.0">
     <dict>
       <key>Label</key>
       <string>local.caffeinate</string>
       <key>ProgramArguments</key>
       <array>
         <string>/usr/bin/caffeinate</string>
         <string>-d</string>
         <string>-i</string>
         <string>-m</string>
         <string>-s</string>
         <string>-u</string>
         <string>-t</string>
         <string>31536000</string>
       </array>
       <key>RunAtLoad</key>
       <true/>
       <key>KeepAlive</key>
       <true/>
     </dict>
     </plist>
     PLIST
     launchctl bootstrap "gui/$(id -u)" ~/Library/LaunchAgents/local.caffeinate.plist
     launchctl list | grep local.caffeinate
     ps -axo pid,command | grep '[c]affeinate'
     ```
     `-d` 防止显示器休眠，`-i` 防止系统空闲休眠，`-m` 防止磁盘休眠，`-s` 仅在接通电源时阻止系统休眠，`-u` 声明用户活跃以保持显示器点亮；`-t 31536000` 让进程一年后自动重启一次。停止常驻可执行 `launchctl bootout "gui/$(id -u)/local.caffeinate"`。

     安装并加载后，终端中可以看到 plist 内容、`OK` 校验结果以及新的 `local.caffeinate` 进程：

     ![macOS Terminal：查看 local.caffeinate.plist 并通过 launchctl 加载 LaunchAgent](../assets/cli/computer-use/macos-caffeinate-launchagent.jpg)

     `pmset -g assertions` 会列出 `caffeinate` 持有的防休眠断言，`pmset -g custom` 中的 `sleep`、`displaysleep`、`disksleep` 应为 `0`：

     ![macOS Terminal：caffeinate 的防休眠断言、pmset 休眠设置和运行状态](../assets/cli/computer-use/macos-caffeinate-assertions.jpg)
  4. 验证桌面操作仍可用：
     ```bash
     dcl cua helper status
     dcl cua call diagnostics
     ```
     `diagnostics` 应返回 `screen_locked: false` 和 `ready: true`。

- 注意事项：
  - LaunchAgent 在用户**登录图形会话后**才启动，不是开机即启动。Mac 重启后仍需有人登录，computer-use 才能操作桌面。
  - `caffeinate` 不能阻止合盖休眠。笔记本合盖运行需连接电源，并实机确认不会休眠；`sudo pmset -a disablesleep 1` 在部分机型上可用，但效果随系统和硬件而异，不能当作通用保证。
  - 无人值守主机保持解锁状态时，任何能接触键盘的人都可操作桌面，请放在受控环境。

### 第 2 步：授予「辅助功能（Accessibility / macOS 27 为 Device Control and Data Access）」权限
用于读取应用控件树（AX 树）并向目标应用投递键鼠事件：
1. 打开 **系统设置（System Settings） → 隐私与安全性（Privacy & Security）**：
   - **macOS 26 及更早版本**：进入 **辅助功能（Accessibility）**；
   - **macOS 27 及以上版本**：该项已更名为 **Device Control and Data Access**（注意不是左侧边栏顶层的 `Accessibility`）。
2. 在列表中找到并开启对应应用：
   - **使用 Helper App（推荐）**：开启 **DeepSeek Computer Use.app**；如果列表里尚未出现，可直接把 Finder 中 `~/Applications/DeepSeek Computer Use.app` 拖入列表，或点底部 `+` 后按 `Cmd + Shift + G` 输入 `~/Applications` 选择它；
   - **传统直接授权**：开启运行 `dcl` 的宿主应用（**Terminal / iTerm2 / Warp / Ghostty / WezTerm / Visual Studio Code / Cursor**）或桌面端 **DeepSeek Code**。

   ![macOS 27 System Settings：在 Privacy & Security → Device Control and Data Access 中开启 DeepSeek Computer Use.app](../assets/cli/computer-use/macos-device-control-access.jpg)

### 第 3 步：授予「屏幕录制与系统音频录制（Screen & System Audio Recording）」权限
用于窗口截图（`cua_js` 的 `getScreenshot()`）和全屏截图（`computer_control` 的 `Screenshot`）：
1. 打开 **系统设置 → 隐私与安全性 → 屏幕录制与系统音频录制（Screen & System Audio Recording）**。
2. 找到并开启**与第 2 步相同的应用**（使用 Helper App 时开启 **DeepSeek Computer Use.app**）。

   ![macOS System Settings：在 Screen & System Audio Recording 中开启 DeepSeek Computer Use.app](../assets/cli/computer-use/macos-screen-recording.jpg)

3. **关键步骤：重启对应进程使 TCC 权限生效**：
   - 使用 Helper App：执行 `launchctl kickstart -k "gui/$(id -u)/ai.deepseek.code.computer-use"`（不要重新执行 `helper install`）；
   - 传统方式：完全退出（`Cmd+Q`）并重新打开该终端/应用。
4. 首次截图时，macOS 可能会弹出一次性确认窗（允许绕过隐私窗口选择器直接访问屏幕与音频），点击 **Allow** 即可：

   ![macOS 首次截图确认弹窗：点击 Allow 允许 DeepSeek Computer Use 直接访问屏幕与音频](../assets/cli/computer-use/macos-screen-allow-prompt.png)

### 第 4 步：一键自检与冒烟验证
重新打开终端后，执行以下命令确认全部就绪：

```bash
# 1. 一键检查辅助功能权限、屏幕录制权限、锁屏状态与可见窗口数
dcl cua call diagnostics

# 2. 查看当前可见的桌面应用
dcl cua call list_apps
```

预期 `diagnostics` 返回中满足：
- `"accessibility_trusted": true`
- `"screen_recording_granted": true`
- `"screen_locked": false`
- `"ready": true`

确认 `ready: true` 后，即可在 `dcl` 对话中直接让模型测试，例如：
> 「请用 `cua_js` 打开或连接 TextEdit，观察控件树、输入一段测试文本、截图确认。」

### 常见问题排查
- **截图全黑**：先看 `dcl cua call diagnostics` 中的 `screen_locked` 和 `screen_recording_granted`。锁屏必黑；刚勾选屏幕录制但未 `Cmd+Q` 重启终端也会黑屏或报错。
- **找不到已打开的应用窗口**：锁屏状态下系统会隐藏其他窗口；解锁后确认目标应用至少有一个未最小化的窗口。
- **提示 `Accessibility permission not granted`**：确认授权的是**实际启动 `dcl` 的父终端/IDE 应用**，而不是子 shell（如 `/bin/zsh`）。

---

## 5. 安全边界与当前限制

- **密码管理器拒绝列表**：内置屏蔽 1Password、Bitwarden、KeePass/KeePassXC、LastPass、Dashlane、Enpass、Keychain Access 等，禁止枚举与观测。
- **UIPI 权限检查（Windows）**：目标窗口进程完整性级别高于当前进程时拒绝投递输入。
- **平台边界**：
  - **Windows**：依赖主桌面 `ApplicationFrameHost` 的 UWP/Store 应用需在主桌面操作；部分 WinUI3/XAML 画布会忽略后台鼠标拖拽。
  - **macOS**：`cua_js`（AXUIElement + CoreGraphics + `CGVirtualDisplay`）与 `computer_control` 均已支持；需在系统设置中授予 Helper（未安装 Helper 时为终端/宿主）**辅助功能（Accessibility）**与**屏幕录制（Screen Recording）**权限。若控制台处于锁屏状态（`CGSSessionScreenIsLocked=true`），截图可能呈纯黑且非活跃窗口不可见，`cua_js` 会在 `notes` 和错误消息中明确提示锁屏状态。
  - **Linux**：使用 AT-SPI2 读取控件树，图形操作需检查 X11 环境。

工具审批规则见[权限模式与工具审批](./permissions.md)，其他工具见[内置工具](./tools.md)。
