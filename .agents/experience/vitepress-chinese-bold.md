---
name: VitePress 中文界面标签的粗体边界
description: 带括号的标签后面紧接汉字时，检查构建页面是否直接显示了两侧的星号。
---

## Symptom

链接检查和构建都通过，正文却显示 `保持**自动（模型目录）**即可`，标签没有加粗。

## Cause

右括号是标点，结束的 `**` 后紧跟汉字时，Markdown 解析器不把这对星号当作结束标记。

## Fix

保留标签原文，改写句子，让结束标记后接标点或空格，例如 `保留**自动（模型目录）**。`。

## Verification

运行 `npm run build`，检查 `.vitepress/dist/cli/providers.html` 和 `.vitepress/dist/desktop/configuration/models.html` 的正文。每处标签都应渲染为 `<strong>自动（模型目录）</strong>`。只搜星号会漏掉后一对粗体标记与前一对错误嵌套的情况。
