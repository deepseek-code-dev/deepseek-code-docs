---
name: macOS 27 锁定屏幕的密码要求项置灰
description: 显示器设为永不关闭后，“要求输入密码”可能置灰且不响应点击；它没有触发时机，iPhone Mirroring 的自动认证也可能强制为立即。
---

## Symptom

System Settings → Lock Screen 中，“Require password after screen saver begins or display is turned off”显示为灰色的 `Immediately`。点击、Space、方向键和 `AXPress` 都打不开下拉框，也不会改变值。

## Cause

当前机器上电池和电源适配器两项 “Turn display off” 都是 `Never`。显示器永不休眠后，密码要求没有触发时机，部分 macOS 版本会禁用该项。界面同时提示：iPhone Mirroring 设置为自动认证时会强制立即要求密码。两种条件都可能影响这一项。

## Fix

保持“关闭显示器”为 `Never`，并让 `caffeinate` 常驻。该项置灰时不必强行修改，实际不会再因显示器休眠或屏保而锁屏。若必须修改，先检查 iPhone Mirroring 的自动认证设置，或临时把“关闭显示器”改为非 `Never`，改完再恢复。

## Verification

`dcl cua call diagnostics` 返回 `screen_locked: false`、`ready: true`；`pmset -g assertions` 中 `caffeinate` 持有 `PreventUserIdleDisplaySleep` 和 `PreventSystemSleep`；截图显示两处 `Never`，第三项置灰。
