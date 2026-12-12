---
name: 核对 Desktop 模型命令 Shell 的默认值
description: 设置截图中下拉框显示 bash、已保存状态却显示 brush 时，区分界面选项、执行端默认值和文档示例。
---

## Symptom

同一张通用设置截图的模型命令 Shell 显示 `bash`，下方保存状态却是 `brush (Built-in)`。若按下拉框写安装说明，会把 Git Bash 当成必装依赖。

## Cause

旧截图来自只列外部 Shell 的下拉列表，默认配置返回的 `brush` 当时没有对应选项。当前界面已补上模型命令的 `brush`，手动终端仍有独立的自动选择规则。

## Fix

通用设置文档分别写明模型命令、手动终端、可选项和已保存状态。安装页引用同一说明，不从截图首项推断运行时默认值。

## Verification

核对 `ShellSettings.tsx` 中两个下拉框的分支、`shell_settings.rs` 的默认值和解析分支，以及现有英文截图。先前在独立临时数据目录执行 `dcl config set shell.toolDefault brush`，确认生成的 `config/settings.json` 中 `shell.toolDefault` 为 `brush`。现在也可以在模型命令下拉框直接选回 `brush`。
