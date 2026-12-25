---
name: CLI 工具的默认开关与实际可用性
description: 核对 /tools 时，区分默认配置、会话筛选和按需目录，特别是 Agent、WebFetch 和 FileEdit。
---

## Symptom

文档和部分代码注释把 Agent、WebFetch 写成默认按需，工具面板却能显示它们已经启用。

## Cause

默认开关由核心服务的 customization.rs 决定。工具目录还会根据会话、编辑方式、角色及可用后端筛选，按需加载的分支和注释不能证明默认值。FileEdit 是设置项，不是调用名。

## Fix

先核对配置中的 enabled 和 on_demand，再看工具目录的筛选条件。分别说明常驻、仅可加载和两个开关都关的情况。检查实验性团队工具时另开 --agent-teams。

## Verification

在全新隔离数据目录中只取 dcl config show 的 tools 字段，与源代码逐项比较。2026-12 起 Agent、SendMessage、EnterPlanMode、ExitPlanMode 改为只开按需，WebFetch 仍两项都开，ListDir 两项都关。数量以源代码的 CORE_TOOLS 为准。开启 --agent-teams 后另有 TeamCreate、TeamSpawn 和 TeamDelete 三个按需项。
