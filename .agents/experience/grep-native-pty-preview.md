---
name: grep-native-pty-preview
description: 原生 Grep 的 content 预览重复路径，Bash rg 却已按文件折叠。
---

## Symptom
同一文件命中多行时，原生 Grep 在终端逐行重复路径，而 Bash 的 rg 预览只显示一次路径。

## Cause
两种工具的历史结果不是同一种结构。仅处理 Bash 的 stdout 不会覆盖原生 Grep 的 content，历史展开还包含原始输入和输出 JSON。

## Fix
在终端预览层把 Grep 内容命中交给共用的搜索分组逻辑；不重写历史 JSON、文件列表和模型结果。

## Verification
在 deepseek-code 中分别运行 `grep_search_preview_groups_like_rg_without_changing_history` 和 Linux PTY `grep_search_preview_shows_one_path_in_terminal`。确认三处命中仅有一个文件名，历史仍保留原始输出。
