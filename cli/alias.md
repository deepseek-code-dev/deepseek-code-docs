# 提示词别名 /alias

把常用的提示词存成一个名字，之后输入 `/名字` 就会发送它。别名只在定义它的项目里生效，不同项目可以各有一个 `/pull`，写各自的路径。

## 新增和管理

在项目目录里启动 `dcl`，输入 `/alias` 打开面板。面板顶部是当前项目的根目录，下面是搜索框和别名列表。

| 按键 | 作用 |
|---|---|
| `Ctrl+A` | 新增 |
| `Enter` | 编辑选中的别名；在表单里是保存 |
| `Ctrl+D` | 删除选中的别名，需要再按 `Enter` 确认 |
| `Tab` | 表单里切换到下一项 |
| `Ctrl+J` | 在提示词里换行 |
| `Esc` | 返回或关闭 |

表单有三项：

- **name**　名字，可以用字母、数字、中文、`-` 和 `_`，不能与[内置命令及其别名](./interface.md#常用斜杠命令)相同。`doctor`、`autocompact`、`compact-reminder`、`compact-min` 以及以 `mcp__` 开头的名字也保留给系统使用。
- **description**　补全菜单里显示的说明，留空时取提示词的第一行。
- **prompt**　发送给模型的内容，可以粘贴多行文本。

## 使用

```text
/pull
/pull 只拉取 docs
/pull && /install
```

- 在空闲终端按 `Enter` 提交时，才确定使用哪个别名。同名别名优先于技能；编辑草稿期间如果删掉了别名，提交时会运行同名技能，没有该技能则提示未知命令。
- 单个别名后面的文字是参数。例如 `/pull 说明 make && echo done` 会把整段 `说明 make && echo done` 附在提示词之后。`/pull && install` 也只调用 `/pull`，参数是 `&& install`。
- 以项目别名开头，且某个 `&&` 后的下一段以 `/` 开头时，整行按调用链处理。每一段都要以已定义的 `/名字` 开头，可以各带参数。例如 `/pull docs && /install cli` 合成一条消息，要求模型依次执行，某一步失败就停下并说明原因。
- 调用链里出现普通文字、空段或未定义的名字时，整条都不发送，例如 `/pull && install && /test-local`。其他普通消息里的 `&&` 保持原样。
- 回合正在运行时，在输入框里输入项目别名并按 `Enter` 或 `Tab`，它会排队，在当前回合结束后作为新消息提交。别名参数中可以带图片。

终端输入、`dcl -p "/pull && /install"` 和 SDK 的 `user` 文本帧使用同一套别名规则。SDK 只附加消息中的图片块，正文里的本地文件名按文字发送。

`/subtask /pull` 将参数 `/pull` 原样交给子任务。`dcl sessions send <ID> "/pull"` 和 Desktop 队列同样投递原文。

自动权限判断使用你实际输入的调用文字，别名文件里的提示词不会被当作你直接授予的权限。

## 示例：用 deepseek-browser-use 检查网页

[deepseek-browser-use](https://github.com/deepseek-code-dev/deepseek-browser-use) 是让模型用 `dsb` 命令操作浏览器的技能。每个项目的网址和检查步骤不同，适合存成别名。

先用 `dcl skills state deepseek-browser-use` 确认模型能使用这个技能（`user`、`name-only` 或 `always`）。没有安装时，把仓库里的技能目录放到[数据目录](./data-directory.md)的 `skills/deepseek-browser-use/`，里面要有 `SKILL.md`。`dsb` 命令和后端的安装方法在技能的 `references/setup.md` 里。

在 `/alias` 面板新增 `check-web`，**prompt** 填写：

```text
使用 deepseek-browser-use 技能检查本项目的网页，只用 dsb 操作浏览器：
1. 打开 http://localhost:5173，等待页面主要内容出现。
2. 依次打开首页和设置页，确认没有空白页和报错。
3. 有问题时截取对应区域，报告页面地址、现象和截图路径。
4. 完成后执行 dsb close，保留浏览器窗口。
不要提交表单，不要修改数据。遇到登录或验证码时停下来告诉我。
```

把网址和步骤换成自己项目的，然后这样使用：

```text
/check-web
/check-web 只检查设置页
/pull && /check-web
```

最后一条先拉取代码，成功后再检查网页。

别名只保存提示词，不包含技能。提示词里写明技能名称，模型才知道要用它。账号、密码和令牌不要写进别名，文件是明文保存的；需要登录的网站，在 dsb 打开的浏览器里手动登录。

## 保存位置

每个别名是[数据目录](./data-directory.md)里的一个文件：`alias/<项目目录名>/<名字>.md`。它不在仓库里，本机路径不会随代码提交。

```markdown
---
name: pull
description: 更新项目下的三个仓库
disable-model-invocation: true
---
依次拉取以下仓库的更新：
- ./docs
- ./sdk
- ./app
```

也可以直接编辑或新建这些文件。dcl 以最近的含 `.git` 的目录作为项目，在子目录里启动也能用；没有 `.git` 时，以启动目录为项目。手写目录还没有 `.workspace` 时，第一个加载它的项目会写入自己的根路径。同名的另一个项目使用 `<项目目录名>-2`，后续重名依次编号。内置命令及其别名（如 `help`、`new`）是保留名，手写文件使用这些名字会在 `/alias` 列表中显示为无效。

项目移动到别的路径后，原来的别名不再显示。把旧目录里 `.workspace` 的内容改成新路径即可恢复。
