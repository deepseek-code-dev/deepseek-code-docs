# 数据库工具

dcl 内置三个数据库工具：`MySQL`、`Postgres` 和 `SQLite`。连接信息保存一次后，模型只用连接名和 SQL 就能查询，不必在每条命令里重复主机、用户名和密码。

直接用自然语言提出要求即可，例如：

```text
把本机 PostgreSQL 的 app 库保存为连接 app-dev，用户名 readonly，然后列出最近 7 天注册的用户数。
```

## 使用前准备

- `MySQL` 调用本机的 `mysql` 客户端，`Postgres` 调用本机的 `psql`。请先安装客户端并加入 `PATH`；Windows 上还会查找 C、D、E 盘 `Program Files` 下的标准安装目录。
- `SQLite` 在 dcl 进程内执行，不需要安装 `sqlite3`。

三个工具默认只开“按需加载”，模型需要时用 `ToolLoad` 加载。想让它们一开始就可用，在 `/tools` 的 `Databases` 分组中打开“启用”，见[启用与按需加载](./tools.md#启用与按需加载)。

模型在 `Bash` 里直接运行 `mysql`、`psql` 或 `sqlite3` 时，dcl 会提醒它改用对应的工具。

## 四种操作

三个工具都用 `action` 选择操作，不填时为 `query`：

- `save`：保存连接。同名连接会被覆盖。
- `query`：执行 SQL。
- `list`：列出这个工具保存的连接，不显示密码。
- `delete`：按名称删除连接。

连接名在三个工具之间共用。例如先用 `MySQL` 保存了 `app`，再用 `Postgres` 保存 `app`，原来的 MySQL 连接就会被替换。建议在名称里带上数据库类型或环境，如 `app-mysql-dev`。

## MySQL 和 Postgres

保存连接。`name`、`host`、`username` 必填；`port` 范围为 1–65535，默认为 3306（MySQL）或 5432（Postgres）；`password` 和 `database` 可选。下例使用客户端已有的认证配置：

```json
{
  "action": "save",
  "name": "app-dev",
  "host": "localhost",
  "username": "readonly",
  "database": "app"
}
```

查询：

```json
{
  "name": "app-dev",
  "sql": "SELECT id, email FROM users ORDER BY id DESC LIMIT 20"
}
```

查询时可用的选项：

- `database`：本次查询改用另一个库，不修改已保存的连接。
- `timeout_ms`：超时时间，默认 30000，范围为 1000 到 300000。超时后本机客户端会被结束，但服务器上的语句不一定同时停止。
- `filter`：只保留包含这段文字的输出行。列名行不包含这段文字时也会被去掉。
- `skip_column_names`（MySQL）、`tuples_only`（Postgres）：默认 `false`，设为 `true` 时不输出列名行。
- `ignore_warning`（MySQL）：默认为 `true`，去掉客户端输出的 `[Warning]` 行。

结果按制表符分列。`Postgres` 不读取 `.psqlrc`，遇到第一个错误就停止。

## SQLite

直接传文件路径即可查询，相对路径以工作目录为准：

```json
{
  "path": "data/app.db",
  "sql": "SELECT name FROM sqlite_master WHERE type = 'table'"
}
```

常用的文件可以保存成连接，之后用 `name` 代替 `path`：

```json
{ "action": "save", "name": "app-sqlite", "path": "data/app.db" }
```

- `sql` 可以包含多条语句，用分号隔开，按顺序执行。有多个查询时，结果之间空一行。
- 中途有语句失败时会停止，并报告是第几条。前面的语句已经生效；需要全部成功或全部撤销时，用 `BEGIN;` 和 `COMMIT;` 包起来。
- `max_rows`：一次调用最多返回的行数，由所有查询共用，默认 200，范围 1–2000。
- `filter`、`skip_column_names`：与 MySQL 相同。
- **路径写错时会新建空文件**：查询结果没有预期的表时，先检查路径。
- 没有 `timeout_ms`。数据库被其他进程锁住时，最多等待 5 秒。
- `NULL` 显示为 `NULL`，二进制字段只显示字节数，文本中的制表符和换行显示为 `\t` 和 `\n`。

三个工具的输出上限都是 64 KiB，超出部分会被截断，结果中的 `truncated` 为 `true`。数据较多时，请在 SQL 里用 `LIMIT` 或聚合缩小范围。

## 权限

这三个工具既能读也能写，dcl 不会分析 SQL 来区分两者：

- 需要审批的权限模式下，`SELECT` 和 `DELETE` 同样会询问。批准前请看清 SQL。
- 计划模式会拒绝这三个工具，包括只读查询。
- 如果选择以后不再询问，之后的写入语句也可能直接执行。

连接重要的数据库时，请使用只有查询权限的数据库账号，由数据库限制能做什么。

## 连接面板 {#连接面板}

输入 `/db-config` 打开面板，自己查看和修改连接，**填写的密码不会发给模型**：

- 直接输入文字可搜索，上下键选择，`Enter` 编辑。
- `Ctrl+A` 新增，`Ctrl+D` 删除，删除前会再确认一次。
- 编辑时用 `Tab` 换到下一项，`Enter` 保存，`Esc` 放弃。密码显示为圆点；改名后旧名称不再可用。

类型一项用左右键在 MySQL、PostgreSQL 和 SQLite 之间切换，表单会随之变化。

## 密码保存在哪里

连接保存在数据目录的 `data/connections.sqlite` 中，**密码是明文**，能读取这个文件的人就能看到密码。备份或同步数据目录时，请注意这个文件。数据目录的位置见[数据目录](./data-directory.md)。

`list` 和查询结果不会返回密码，执行时密码通过环境变量交给客户端，不出现在命令行参数中。但是，在对话里告诉模型的密码会随消息发送给模型服务商，并留在会话记录里。

不想让密码经过模型时，请在[连接面板](#连接面板)里填写。也可以不保存密码，改用客户端自己的配置：

- MySQL：在用户目录的 `.my.cnf` 中配置 `[client]` 的 `password`。
- PostgreSQL：使用 `.pgpass`；Windows 上是 `%APPDATA%\postgresql\pgpass.conf`。

## 常见问题

- **`mysql client binary not found on PATH` 或 `psql client binary not found on PATH`**：没有找到客户端。安装后重新打开终端，再启动 dcl。
- **`connection ... not found`**：还没有保存这个连接，或它是用另一个工具保存的。用 `list` 查看现有连接。
- **查询超时**：先检查主机和端口能否连通，再调大 `timeout_ms`。
