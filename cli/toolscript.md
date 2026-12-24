# ToolScript：用 JavaScript 组合工具

当你想让助手查几个文件、根据结果决定下一步，最后只返回一份摘要时，可以让它用 `ToolScript`。脚本在内置 QuickJS 中运行，不需要安装 Node.js。只跑一条命令用 [Bash](./tools.md#bash-与后台输入) 更直接；需要项目的 npm 包或完整 Node.js API 时用 [Node](./tools.md#node)。

例如，在 Git 项目中对助手说：

```text
用 ToolScript 同时查看 git status --short 和 README.md 的前 5 行。
只返回工作区状态和这几行内容，不要修改文件。
```

对应的 `ToolScript` 参数如下。这里的 JSON 是模型调用工具时传入的参数，不是终端命令。

```json
{
  "description": "查看工作区和自述文件",
  "args": { "file": "README.md", "lines": 5 },
  "source": "const [git, doc] = await Promise.all([tools.bash('git status --short'), tools.read(args.file, { limit: args.lines })]); return { status: git.stdout, preview: doc.content };"
}
```

## 脚本输入与返回值 {#input}

| 参数 | 用法 |
|---|---|
| `source` | 必填，JavaScript 源码。支持顶层 `await` 和 `return`，不用再包一层函数。 |
| `args` | 可选 JSON 对象。脚本中用 `args.file` 等方式读取，不必把文件名拼进源码。 |
| `description` | 可选，概括这次脚本的用途，显示在终端工具行。 |
| `run_in_background` | 默认 `false`。支持后台任务的宿主上，设为 `true` 后先返回任务编号。 |

下面的 JavaScript 示例都只展示 `source`。用 `return` 返回需要的数据，用 `log()` 或 `console.log()` 记录过程。结果中的 `value` 是脚本返回值，`logs` 是日志；没有返回值时 `value` 为 `null`。不要把密钥写进源码、参数、日志或结果。

## `tools.call` 和快捷方法 {#calls}

调用工具要用 `await`。`tools.call(name, input)` 接受区分大小写的工具名和原生参数对象，保留工具的原始结果字符串。快捷方法在收到字符串时尝试解析 JSON，解析不了就原样返回文本。两种写法遇到工具错误都会抛出异常。

```js
const raw = await tools.call('Bash', { command: 'git status --short' });
const result = JSON.parse(raw);
return result.stdout;
```

等价的快捷写法：

```js
const result = await tools.bash('git status --short');
return result.stdout;
```

这里解析的是 `Bash` 工具的结果，`stdout` 仍是命令输出的文本。若命令本身打印 JSON，再对 `result.stdout` 调用 `JSON.parse()`。

### 批量运行独立命令 {#bash-batch}

`tools.bash` 还能接收[命令数组](./tools.md#bash-commands)。例如分别检查仓库状态和 `src` 目录的内容：

```js
const batch = await tools.bash([
  { command: 'git status --short' },
  { command: 'ls', cwd: 'src' }
], { timeout: 15000 });
return batch.results.map(r => r.ok ? r.stdout : (r.error || r.stderr || r.exit_code));
```

部分失败时仍能拿到每一项，全部失败时调用抛出异常。按顺序执行有依赖的命令用 `tools.bash('npm run build && npm test')`，不要把这两步拆进数组。

### 先查可用工具和参数 {#discovery}

在提供 `Skill` 的普通会话中，模型可在脚本外调用 `Skill({"skill":"dc-toolscript-docs"})` 查看内置示例。想让模型只通过 JavaScript 调用工具，可输入 [`/mode use toolscript`](./modes.md#toolscript)。此时模型只收到 `ToolScript`，不再调用 `Skill` 或 `ToolLoad`，直接使用下面的查询方法。

不确定工具名时，用 `await tools.list()` 获取本会话的内置工具和 MCP 目录。`name` 是区分大小写的原名，`shortcut` 是 `tools.` 后的方法名（没有则为 `null`），`loaded` 表示模型可直接调用，`nested` 表示可在脚本内调用。只返回关心的几行，避免把整个目录放进上下文：

```js
const entries = await tools.list();
return entries.filter(t => t.nested && ['SQLite', 'Node', 'Read'].includes(t.name));
```

知道名称就直接查询。`tools.has(name)` 返回布尔值；`tools.schema(name)` 返回原生输入的 JSON Schema，不可用时返回 `null`。它们不会试运行、授权或加载工具。能调用不代表某条 SQL、某个路径或某个服务已获批准。

```js
if (!await tools.has('SQLite')) return '本会话脚本不能调用 SQLite';
const schema = await tools.schema('SQLite');
return { required: schema.required ?? [], fields: Object.keys(schema.properties) };
```

在有 `data/app.db` 的项目中，可以直接用下面的参数查询已有表名。先确认路径存在，避免 SQLite 打开错误路径时创建空库。

```json
{
  "description": "查询已有表名",
  "args": { "db": "data/app.db" },
  "source": "if (!fs.existsSync(args.db)) return '找不到数据库'; const rows = await tools.sqlite(`SELECT name FROM sqlite_master WHERE type = 'table' ORDER BY name LIMIT 10`, {path:args.db}); return rows.stdout;"
}
```

### 快捷方法一览 {#shortcuts}

除 `tools.mcp` 外，下列方法都可以直接传对应工具的参数对象。例如 `tools.read({ file_path: 'README.md', limit: 5 })`。使用字符串简写时，把其余原生参数放进 `options`；没有其他必填项时才可省略。直接传对象时不要再加第二份 `options`。每个方法只发起一次工具调用。

| 方法 | 对应工具 | 简写或参数说明 |
|---|---|---|
| `tools.bash(command, options)` | `Bash` | 传字符串或[命令数组](#bash-batch)，只能前台执行；数组的 `cwd` 写在各项里 |
| `tools.read(path, options)` | `Read` | `path` 对应 `file_path`；多文件用 `{ files: [...] }` |
| `tools.glob(pattern, options)` | `Glob` | 文件名匹配，`options.path` 限定目录 |
| `tools.grep(pattern, options)` | `Grep` | 搜索正文，`options` 可含 `path`、`glob`、`output_mode` |
| `tools.write(path, content)` | `Write` | 写入完整内容，已有文件会被覆盖 |
| `tools.edit(path, oldText, newText)` | `Edit` | 单处替换；多处改动传 `{ file_path, edits }` |
| `tools.apply_patch(patch)` | `ApplyPatch` | 传完整补丁字符串，或 `{ patch }` |
| `tools.apply_path(patch)` | `ApplyPatch` | `tools.apply_patch` 的别名，参数不是文件路径 |
| `tools.lsp(operation, options)` | `LSP` | `options` 包含 `filePath`，需要位置时还要传 `line`、`character` |
| `tools.mcp(server, tool, input)` | MCP 工具 | 也可用 `tools.mcp('mcp__server__tool', input)` |
| `tools.agent(prompt, options)` | `Agent` | `options` 中写 `description` 等，只支持前台委派 |
| `tools.web_fetch(url, prompt)` | `WebFetch` | 第二个参数为提示词字符串；多网址用 `{ urls, prompt }` |
| `tools.web_search(query, options)` | `WebSearch` | 多个搜索词用 `{ queries: [...] }` |
| `tools.todo_read()` | `TodoRead` | 查看本会话待办 |
| `tools.todo_write({ todos })` | `TodoWrite` | 传完整数组替换待办清单 |
| `tools.task_list()` | `TaskList` | 列出任务 |
| `tools.task_create(subject, options)` | `TaskCreate` | 新建任务，也可传原生对象 |
| `tools.task_update(id, options)` | `TaskUpdate` | 更新任务；`handledFailures` 只能在所属回合处理 |
| `tools.task_get(id, options)` | `TaskGet` | 字符串 `id` 对应 `task_id`，可传分页参数 |
| `tools.task_stop(id)` | `TaskStop` | 请求取消指定任务，并非立即终止的保证 |
| `tools.node(code, options)` | `Node` | 用宿主 Node.js 运行，不能转入后台 |
| `tools.python(code, options)` | `Python` | `code` 是 Python 源码，只能前台运行 |
| `tools.context_search(query, options)` | `ContextSearch` | 按 `scope` 检索历史会话 |
| `tools.sqlite(sql, options)` | `SQLite` | `options` 指定 `path` 或已保存的 `name` |
| `tools.mysql(sql, options)`、`tools.postgres(sql, options)` | `MySQL`、`Postgres` | 用 `name` 选择已保存的连接 |
| `tools.notebook_edit(input)`、`tools.ocr_image(input)` | `NotebookEdit`、`OcrImage` | 传原生对象，先查对应工具的 schema |
| `tools.ssh(input)`、`tools.github(input)` | `SSH`、`GitHub` | 传原生对象，SSH 只能前台执行 |
| `tools.browser(code, options)` | `Browser` | `code` 是在浏览器服务上执行的代码 |
| `tools.list_agents()`、`tools.send_message(input)` | `ListAgents`、`SendMessage` | 在所属会话列出收件人、按原生参数发送消息 |
| `tools.brief(input)` | `brief` | 传原生对象提取短片段 |

方法存在不代表工具已启用。原生参数、平台条件和编辑工具选择见[内置工具](./tools.md)。没有快捷方法的工具也可按完整名称调用，前提是当前会话可用且允许在脚本里执行。

## 读取、编辑和查询代码 {#files}

`tools.read()` 返回的文本 `content` 带行号，适合定位，不要直接把它写回文件。只要原文时，可以从工作区只读的 `fs` 读取，例如 `fs.readFileSync('README.md', 'utf8')`。要改已有文件，仍须用 `Read` 或 `tools.read()` [先读再改](./tool-calls.md#修改前必须先读取)。

只查配置用 [`select`](./tools.md#read-select)，不带行号。字段结果还需要解析一次；编辑前仍须另读原文。

```js
const doc = await tools.read('package.json', { select: ['name', 'scripts.build'] });
const { values, missing } = JSON.parse(doc.content);
return { name: values.name, build: values['scripts.build'], missing };
```

下面的示例会修改文件。假设会话提供 `Edit`，且 `README.md` 恰好有一处旧标题：

```js
const file = 'README.md';
const doc = await tools.read(file, { limit: 20 });
if (!doc.content.includes('# 旧标题')) return '开头没有旧标题，未修改';
await tools.edit(file, '# 旧标题', '# 新标题');
return (await tools.read(file, { limit: 3 })).content;
```

如果会话提供的是 `ApplyPatch`，可改用下面的写法。先确认原文，再生成补丁；批量改动仍要逐个读取已有文件。

```js
await tools.read('README.md');
return await tools.apply_patch(`*** Begin Patch
*** Update File: README.md
@@
-# 旧标题
+# 新标题
*** End Patch`);
```

查代码关系时可以组合 `Bash`、`Read` 和 `LSP`。例如，先看 Rust 项目的工作区状态和入口文件，再列出顶层符号。若索引还没建完，不把暂时的空结果当作结论。

```js
const filePath = 'src/main.rs';
const [git, doc] = await Promise.all([
  tools.bash('git status --short'),
  tools.read(filePath, { limit: 5 })
]);
const reply = await tools.lsp({ operation: 'documentSymbol', filePath });
return {
  status: git.stdout,
  preview: doc.content,
  symbols: reply.complete ? (reply.result ?? []).map(s => s.name) : '索引中，请稍后再查'
};
```

要查询具体位置，用 `tools.lsp('hover', { filePath, line: 12, character: 9 })`。输入行列从 1 开始，列按 UTF-16 计数。见 [LSP 操作和参数](./lsp.md#operations)。

## MCP 与前台 Agent {#mcp-agent}

先在 `/mcp` 确认服务已连接，使用实际公布的工具名和参数。以下假设服务 `docs` 提供 `search`，接受 `query`。三种写法选一种即可，不要对同一个写操作连续执行三次。

```js
const input = { query: '工作区设置' };
return await tools.mcp('docs', 'search', input);
```

- 完整名称：`await tools.mcp('mcp__docs__search', input)`。
- 保留原始返回字符串：`await tools.call('mcp__docs__search', input)`。

MCP 返回格式由服务决定。不要把 Shell 里的 `docs__search` 当成 `tools.call` 的名称。参见 [MCP 服务状态](./mcp.md#服务状态)。

需要让子 Agent 分析一个独立问题并在脚本中使用回复时，用前台委派。下面的调用会真正启动子 Agent，可能产生额外模型用量：

```js
const review = await tools.agent({
  description: '检查错误处理',
  prompt: '只读检查 src/main.rs 的错误处理，列出遗漏和行号。',
  run_in_background: false
});
return review;
```

也可以把 `prompt` 字符串放在第一个参数，其余字段放进第二个对象。脚本内不允许 `run_in_background: true` 的 Agent 或 `subagent_type: 'fork'`。即使外层脚本本身在后台运行，这条限制也不变。

## 加载、权限和并行执行 {#permissions}

- **何时要加载**：[快捷方法表](#shortcuts)里的按需工具（包括 `Node` 和 MCP）在脚本里不必先用 `ToolLoad`。用 `tools.call` 调同一个工具也一样，不会改变下一次模型请求的工具列表。目录查询、LSP、MCP、前台 Agent 和代理消息需要发起会话在线。其他按需工具要在脚本外加载，且仍须支持嵌套调用。
- **每次调用单独检查**：脚本内的调用仍经过工具开关、模式、权限和钩子检查，并保留调用记录。允许脚本不等于批准里面所有操作；被拒绝时不要换一种写法重试。见[权限审批](./permissions.md#nested-tools)。
- **独立读取可并行**：用 `Promise.all` 等待多项独立查询。修改类调用仍逐个执行。先读后写、先写后验证等有依赖的步骤要分开 `await`。脚本返回时未完成的调用会被放弃，不能靠省略 `await` 创建后台任务。

## 运行环境 {#runtime}

脚本支持 ES2020+ 语法，内置 `console`、`log`、`Buffer`、`TextEncoder`、`TextDecoder`、`atob`、`btoa`、`URL`、`URLSearchParams`、`setTimeout` 和 `clearTimeout`。`path`、`crypto`、`fs` 也可直接用。`require()` 仅支持下列内置模块和相应的 `node:` 名称，不加载项目代码、npm 包或外部 `node_modules`。

| 模块 | 可用功能 |
|---|---|
| `path` | `join`、`normalize`、`resolve`、`dirname`、`basename`、`extname`、`isAbsolute`，分隔符为 `/` |
| `crypto` | `randomUUID()`、`randomBytes(n)`、`createHash()`（`sha256`、`sha512`、`md5`） |
| `buffer`、`url` | `Buffer`、`URL`、`URLSearchParams` |
| `fs` | `existsSync`、`readFileSync`、`readdirSync`、`statSync`，仅限工作区内，单文件读取上限 4 MiB |
| `fs/promises` | `readFile`、`readdir`、`stat`，也可从 `fs.promises` 访问，同样只读 |

## 错误、取消和限制 {#limits}

处理预期内的失败可用 `try/catch`。工具调用异常提供 `code`、`message`，还可能包含 `tool`、`callId`、`details`。例如，找不到定义时可以报告原因，而不是把工具失败误写成“没有定义”：

```js
try {
  const reply = await tools.lsp('goToDefinition', {
    filePath: 'src/main.rs', line: 12, character: 9
  });
  return { complete: reply.complete, locations: reply.result };
} catch (error) {
  return { failed: true, tool: error.tool, code: error.code, message: error.message };
}
```

捕获异常并正常返回时，脚本可以是 `completed`，但某次工具调用仍然失败；核对 `calls_started`、`calls_succeeded`、`calls_failed` 等计数。未捕获的错误会让脚本失败。停止后台脚本时，用 `TaskStop` 请求取消，再用 `TaskGet` 确认最终状态。取消不撤销已经写入的文件或已经提交的外部操作。

脚本不能递归调用 `ToolScript`，不能调用 `ToolLoad`、`Workflow`、`Skill`、`Restart`、`AskUserQuestion` 等加载或交互工具，也不能启动后台或脱离运行的 `Bash`、`Node`、`Python`、`SSH`。要向进程持续输入内容，在脚本外使用[交互式 Bash 和 TaskInput](./tools.md#bash-与后台输入)。

| 限制 | 数值 |
|---|---|
| 脚本源码、外层 `args` | 分别为 64 KiB、256 KiB |
| 每次工具调用 | 名称 128 字节、参数 256 KiB、返回值 2 MiB；脚本源码最多 64 KiB，更大的补丁先存成文件，再用 `fs.readFileSync` 读入 |
| 脚本返回值、日志 | 分别为 2 MiB、64 KiB |
| 总耗时、单次调用 | 各最多 600 秒，等待工具也计入总耗时；具体工具可能先超时 |
| 调用次数 | 每个脚本最多 256 次，最多 32 次尚未完成（含排队） |
| 同时运行 | 默认 10，受 `DEEPSEEK_CODE_MAX_TOOL_USE_CONCURRENCY` 控制，上限 16 |
| 运行资源 | 内存 64 MiB、栈 1 MiB，跨工具传递的 JSON 嵌套深度上限 64 |
