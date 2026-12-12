---
name: IM 的 Webhook 与聊天 ID
description: 核对钉钉群机器人时，区分 Desktop 手动发送和 CLI 的 ImNotify，不能把一边的收件人校验套到另一边。
---

## Symptom

同样是向钉钉 Webhook 发消息，Desktop 指南说不能填聊天 ID，CLI 示例却要求非空 `chat_id`。

## Cause

两条发送路径各自校验参数。Desktop 手动发送拒绝为固定 Webhook 指定聊天 ID。`ImNotify` 先要求钉钉目标有 `chat_id`，但群机器人实际发往账号保存的 Webhook。

## Fix

分别核对发送表单、目标校验和平台发送逻辑。Desktop 指南只给 Telegram 填聊天 ID；CLI 保留非空标记并明确它不能切换收件群。不要把应用凭证模式和群机器人模式混用。

## Verification

对照产品 `IMIntegrationPanel.tsx`、`im_integration/mod.rs` 与 `tools/im_notify.rs`、`channels/dingtalk.rs`。检查 `desktop/advanced/im.md` 和 `cli/im-dingtalk.md` 的发送步骤及跨页链接，无须向真实群发消息。
