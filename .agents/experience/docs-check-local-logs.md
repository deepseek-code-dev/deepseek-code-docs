---
name: deepseek-code-docs 检查器扫描本地 logs 目录
description: 本地未跟踪的 logs/ 含有 /Users/ 路径时，npm run check 会报“私人路径”；这是本地日志干扰，不是提交内容的问题。
---

## Symptom

在 `deepseek-code-docs` 执行 `npm run check` 失败：

```
logs/agent/dsb/035.res.json:898: 私人路径
```

`git status` 里没有 `logs/`，它被 `.gitignore` 忽略，也不在本次改动中。

## Cause

`scripts/check-docs.mjs` 从仓库根目录递归读取文件，只跳过 `node_modules` 和以 `.` 开头的目录，不读取 `.gitignore`。本地调试留下的 `logs/` 因此仍会经过私人路径正则检查。

## Fix

运行检查前把本地 `logs/` 临时改名成点目录（检查器会跳过），结束后恢复：

```bash
mv logs .logs.check.bak
trap 'mv .logs.check.bak logs' EXIT
npm run check && npm run build
```

若不需要这些日志，也可以直接移出仓库。

## Verification

改名后 `npm run check` 通过（124 份 Markdown、121 个导航页面、90 个资源），`npm run build` 成功，`git diff --check` 无输出。
