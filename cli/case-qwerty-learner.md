# 实战：用 dcl 修复开源项目 Issue

[qwerty-learner #1095](https://github.com/RealKai42/qwerty-learner/issues/1095) 同时涉及桌面端和多个网页问题。下面以词典页在窄窗口被裁切为例，演示如何限定任务、保存执行记录，并用截图和元素位置核实结果。仓库现状可能与示例不同，先确认能复现再改代码。

## 准备

先[配置 DeepSeek](./deepseek.md)，再在独立工作副本建分支：

```bash
git clone https://github.com/RealKai42/qwerty-learner.git
cd qwerty-learner
git switch -c fix/issue-1095
```

检查仓库说明、依赖和安装脚本，确认可信后按项目要求安装。使用 Yarn Classic 和对应锁文件的版本可执行 `yarn install --frozen-lockfile`。在改动前先跑相关检查，记下已有错误，不要让模型顺手修复无关问题。

## 拆分任务

把提案拆成能单独验证和提交的任务，每项只给必要的 Issue 摘要、允许修改的文件、检查方法和成功条件。比如：

| 任务 | 改动范围 | 验证 |
|---|---|---|
| 二进制文件 | `.gitattributes` 中的 `icns`、`jpg`、`mp3` 等声明 | 用 `git check-attr -a -- 文件名` 检查是否仍按文本处理 |
| 窗口缩放 | 记录上一次布局，只在需要跨移动端断点时重载 | 分别测试断点两侧和跨断点缩放，核对类型与格式检查 |
| 发音请求 | 各语种统一将下划线换为空格并用 `encodeURIComponent` 编码 | 检查 `Machine_Learning` 和 `R&D` 的查询值，防止参数被截断 |
| 桌面端 | Tauri 迁移、CLI、开发端口和 Cargo 元数据 | 对照 `tauri info` 的开发地址与构建目录，执行 `cargo build` 和类型检查；另审锁文件兼容性变更 |
| 词典页 | 内容宽度、标签换行和卡片网格 | 用 Playwright 在 700 和 1440 像素宽度截图并测量元素位置 |

## 运行

把以下内容保存为仓库外的 `../gallery.prompt`（UTF-8）：

```text
在 700 和 1440 像素宽的窗口打开词典页。记录第一个语言标签和卡片网格左右边界，保存截图。
如果无法复现裁切，停止并报告。否则只改词典页布局，让标签能换行，卡片不超出内容区。
在相同视口复测并给出前后坐标。运行相关类型和样式检查，区分已有错误和新增错误。
不要修改其他页面、依赖或锁文件，不要提交。
```

首次操作可运行 `dcl --permission-mode ask`，粘贴任务，按提示确认命令。若项目已有合适的命令权限，也可用[非交互模式](./non-interactive.md#标准输入)读取文件。`accept-edits` 不会自动批准所有命令；遇到审批中断时[改用交互确认](./troubleshooting.md#p-报错-tool-permission-interrupted-the-turn)。

Linux / macOS：

```bash
dcl -m deepseek-flash --permission-mode accept-edits --output-format stream-json --verbose --max-requests 120 --print < ../gallery.prompt > ../gallery.jsonl 2> ../gallery.err
```

Windows PowerShell：

```powershell
$OutputEncoding = [System.Text.UTF8Encoding]::new($false)
Get-Content -Raw -Encoding UTF8 ../gallery.prompt | dcl -m deepseek-flash --permission-mode accept-edits --output-format stream-json --verbose --max-requests 120 --print > ../gallery.jsonl 2> ../gallery.err
```

从 `gallery.jsonl` 检查 `tool_start`、`tool_result` 和最终 `result`，错误输出另看 `gallery.err`。事件可能含源码，请勿直接公开。若外层脚本有时间限制，给安装依赖或编译留足时间。遇到并行工具结果配对错误，见[故障排查](./troubleshooting.md#tool-use-ids-were-found-without-tool-result)。

## 结果

下图是 700 像素宽度下的示例。左图首个标签在视口左侧，卡片只露出一小部分；右图限制了内容列宽度，标签换行，卡片用自动填充的网格排列，两列都可见。

| 修复前 | 修复后 |
|---|---|
| ![语言标签与卡片左侧被裁切](../assets/cli/qwerty-gallery-before-700.png) | ![标签换行，卡片在窗口内完整显示](../assets/cli/qwerty-gallery-after-700.png) |

Playwright 未安装默认浏览器时，可用 `chromium.launch({ executablePath })` 指向已安装的兼容 Chromium。复测时还要检查宽窗口。最后用 `git status --short` 和 `git diff` 核对文件范围和改动，再决定是否提交。

macOS 快捷键、深色模式、发音缓存、通用二进制、CI 发布和图标替换需要额外环境或维护者决策，不要用网页截图作为这些项目的验收依据。
