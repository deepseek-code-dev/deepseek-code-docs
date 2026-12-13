---
name: 保存 cua_js 截图到文档资源
description: cua_js 的 getScreenshot 只附带图片、不返回路径；需要写进文档时，从截图缓存目录取最新文件。
---

## Symptom

用 `cua_js` 截取窗口后，结果里只有图片块和 `screenshot_size`，没有可以直接写进 Markdown 的文件路径。

## Cause

`cua_js` 会把窗口截图写入 `~/.deepseek-code/cache/screenshots/`（UUID 文件名，另有 `.generated/` 副本）。工具结果只负责把图片附给模型，不返回缓存路径。

## Fix

截图后按修改时间取最新文件，复制到 `assets/`，再缩放并转成 JPEG：

```bash
src=$(ls -t ~/.deepseek-code/cache/screenshots/*.png | head -1)
cp "$src" assets/cli/computer-use/example.png
sips -Z 1800 -s format jpeg -s formatOptions 90 assets/cli/computer-use/example.png \
  --out assets/cli/computer-use/example.jpg
rm assets/cli/computer-use/example.png
```

在 Markdown 中引用 `.jpg`，并说明截图对应的操作步骤。截图前把 shell 提示符改成通用名称，避免把本机用户名带进文档。

## Verification

`npm run check` 的资源数从 90 增至 92，`npm run build` 成功；打开生成的 JPEG 确认终端文字可读，部署后的页面包含图片路径。
