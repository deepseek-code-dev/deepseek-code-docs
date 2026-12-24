---
name: 内置 rg 的行号与精确文本比较
description: 验证 Bash 示例时文件内容正确，但用命令替换取得的 rg 结果与预期文本不相等。
---

## Symptom

更新配置成功后，`test "$(rg '^port=' demo.ini)" = 'port=9090'` 仍然返回非零。

## Cause

在 2026-12-23 之前的构建中，DeepSeek Code 内置的 `rg` 在命令替换中也默认输出行号。之后的构建只在直接搜索文件时默认带行号，命令替换和管道输入不带。匹配第 2 行时，返回的是 `2:port=9090`。

## Fix

比较单文件中的原文时显式使用 `rg -N` 或 `rg --no-line-number`；演示定位时用 `rg -n`。

## Verification

在 dcl 3.1.0 的前台 Brush 中，用 `cli/tools.md#bash-files` 的配置示例验证：默认输出带 `2:`，`test "$(rg -N '^port=' demo.ini)" = 'port=9090'` 通过。第 3 行含字面量 `$HOME` 的配置值也能精确匹配。
