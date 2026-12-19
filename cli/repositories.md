# 本机仓库

dcl 会记住本机有哪些 Git 仓库。需要依赖的源码或相关项目时，模型先查这份列表，已有的仓库直接使用，不再从远程克隆。

## 模型怎么使用

模型在 `Bash` 中运行 `dc-repos`，按名称、路径或克隆地址查找：

```text
dc-repos java-db
/srv/code/java-db  [main]
  origin  git@github.com:example/java-db.git
```

同一仓库的 SSH 与 HTTPS 地址视为相同。加 `--json` 输出 JSON。

如果模型要克隆一个本机已有的仓库，第一次 `git clone` 不会执行，而是返回本地路径。确实需要新副本时，再执行一次同样的命令即可。克隆到临时目录不受影响。

## 列表怎么更新

- 打开过会话的目录、`Bash` 进入或用 `git -C` 访问的仓库，以及刚克隆的仓库，会自动加入。
- dcl 在后台扫描主目录、`/srv`、`/workspace`、`/workspaces` 和已知仓库的同级目录，距上次扫描不到 6 小时则不重复。隐藏目录、`node_modules`、`target` 等目录会跳过。
- `dc-repos` 找不到时会当场再扫描一次，最多 5 秒。
- 分支和远程地址在查询时从磁盘读取，已删除的仓库自动移除。

其他位置的仓库可以用 `/repos add` 加入。

## 查看和管理

| 命令 | 作用 |
| --- | --- |
| `/repos` | 列出全部仓库，以及添加和忽略的目录 |
| `/repos 文字` | 按名称、路径或远程地址查找 |
| `/repos scan` | 立即扫描 |
| `/repos add 目录` | 扫描这个目录 |
| `/repos ignore 目录` | 不再列出这个目录中的仓库 |
| `/repos forget 目录` | 取消对这个目录的添加或忽略 |

## 保存位置与关闭

列表保存在[数据目录](./data-directory.md)的 `data/repositories.sqlite`，CLI 与 Desktop 共用，不会上传。其中只有路径和远程地址，地址里的密码、令牌和查询参数不会保存。查询结果会像其他命令输出一样发给模型。

默认开启。在 `/config` 中把 Repository index 设为 `off`，或运行：

```bash
dcl config memory repositories off
```
