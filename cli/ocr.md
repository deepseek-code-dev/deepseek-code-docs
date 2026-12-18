# 本地 OCR

DeepSeek Code 内置可选的本地 PP-OCRv6 引擎（独立 `dc-ocr-worker` 子进程 + ONNX Runtime），支持硬件自适应预算、按需懒启动与空闲自动回收。CLI（`dcl`）与 Desktop（`dcd`）共用同一套核心引擎。

## OCR 何时会介入

本地 OCR 只在以下三类场景介入，不会影响纯文本对话与多模态模型的原生视觉体验：

### 1. 图片消息（请求发往模型前的自动策略）

在构建发往上游模型的请求副本时（覆盖 OpenAI Chat Completions / Responses、Anthropic Messages 与 Gemini 协议），引擎按模型的 `imageMode`（配置文件字段 `image_mode`）与已知视觉能力决定是否调用本地 OCR：

| 模型配置 / 类型 | 是否触发本地 OCR | 实际发给模型的内容 |
|---|---|---|
| 显式设为 `imageMode: "ocr_text"` | **介入** | 本地 OCR 识别出的文字块（含来源路径提示） |
| 显式设为 `imageMode: "preserve"` | **不介入** | 原始图片字节直传 |
| 自动，模型的[输入类型](./providers.md#输入类型)明确不含图片 | **介入** | 本地 OCR 识别出的文字块 |
| 自动，输入类型包含图片或未知 | **不介入** | 原始图片字节直传 |

- **不改写会话历史**：OCR 只替换当次发往上游的请求副本，会话数据库里仍保存原始图片字节；切回多模态模型后无需重新贴图即可直接看原图。
- **按内容去重与进度反馈**：同一张图片按 SHA-256 缓存，多轮对话不重复识别；识别期间 CLI 状态行与 Desktop 底部实时显示阶段进度与加速后端（CPU / DirectML / CUDA / OpenVINO / QNN），结束或取消后自动清除。
- **缺包降级**：在需要 OCR 的模式下若本机未安装 OCR 运行包，会生成明确的失败提示文本，而不会把纯文本模型无法处理的原图发给上游。

### 2. 扫描与混合 PDF（`Read` 工具按页介入）

用 [Read 指定页码](./tools.md#read-media)时，是否需要 OCR 按**单页**判断。本机缺少 OCR 包时，模型已收到图像的扫描页不会仅因此标为不完整。对既没有可用文字、也没能发送图像的扫描页，结果会列出页码和缺包原因（`partial: true`）。

- **文字层页（不介入 OCR）**：单页可直接提取至少 20 个非空白字符，或属于无图像的极简封面/分隔页——直接返回文字层，**零 OCR 耗时**，也不启动 OCR worker。
- **扫描页 / 图像页（按需介入 OCR）**：单页无足够文字且包含图像 XObject（含嵌套 Form XObject），或文字层为空/解析失败时，如需识别文字，由本地 `pdfium` 渲染后送入本地 OCR，默认开启版面分析（`PP-DocLayoutV4`），检出印章、表格或数学公式区域时自动联动已安装的对应专项模型。结果按页写入 `<data>/cache/ocr/<pdf_sha256>/` 的 `v4` 磁盘缓存，同时落盘已转正的页面渲染图（`pNNNN_dpiNNN.png`），输出页眉标注 `--- Page N (OCR from <image_path>) ---`（后续读取同页直接命中缓存）。
  - 当 `Read` 已完整完成所选扫描页的本地 OCR 且无缺页时，发往模型时默认优先发送 OCR 正文，不再重复把所有页面渲染图一并塞入上下文；对于视觉模型（`imageMode: "preserve"`），如需复核印章、表格、手写或关键数字，可直接调用 `Read` 读取页眉给出的 `cache/ocr/` 渲染图。
  - 未缓存的扫描页另有每批上限，硬件预算分别为 3、5 或 8 页。超出部分标注 `(OCR deferred)` 并返回 `deferred_ocr_pages`，可按提示继续分批读取。
  - 缺少已校验的 PDFium 时，扫描页会提示安装；文字层页与普通截图 OCR 不受影响。

[Desktop 添加附件](../desktop/usage/chat.md#添加附件)时生成 PDF 概览不做 OCR。发送附件时，若[只发文字或无法发页面图片](./file-mentions.md#media)，也会尝试识别扫描页。渲染供模型查看的页面图片会优先复用 `cache/ocr/` 已有渲染图；Windows 上内置支持系统原生 `Windows.Data.Pdf`（单文件发布无需额外 `pdfium.dll` 或 `dc-ocr-worker.exe`），也支持 OCR 运行包的 PDFium，macOS、Linux 上还可用 Poppler 的 `pdftoppm`；这些渲染路径仅用于向模型发送页面图，不替代扫描页本地 OCR 所需的 PDFium。

### 3. 模型主动调用 `OcrImage` 工具

无论模型是否能看图，都可以按需加载 `OcrImage`。必填 `path` 指向本地图片或已保存的截图，最多 20 MiB。例如只识别表头：

```json
{"path":"report.png","region":{"x":0,"y":0,"width":600,"height":100},"scale":2}
```

`region` 的起点非负，宽高为正。`scale` 取 1–4，默认 1；`min_confidence` 取 0–1，默认 0.5。`rotate` 可选 0、90、180、270 度。自动转正 `auto_rotate` 和版面、印章、表格、公式分析 `use_layout`、`use_seal`、`use_table`、`use_formula` 默认均关闭，和读取扫描 PDF 的默认值不同。

- **加载时自动注入本地 OCR 环境提示**：当模型通过 `ToolLoad` 加载 `OcrImage` 时，引擎会在下一轮请求中自动注入一条按操作系统区分的 `user` role `<system-reminder>`，告知本机 `dc-ocr-worker`（Windows 为 `dc-ocr-worker.exe`）与运行库是否存在及其路径、已安装的本地 `.onnx` 模型清单、`OcrImage` 底层实际调用 `dc-ocr-worker` 的机制，以及内置 `paddle-ocr-docs` skill 的调用入口。
- **内置 `paddle-ocr-docs` Skill**：默认随产品内置，包含 `dc-ocr-worker` 命令行与帧协议详情、各模型用途，以及 Python 直接调用 `dc-ocr-worker` 或使用 `onnxruntime` 加载本地 `.onnx` 模型的参考模板。

## 什么时候完全不会介入

- 纯文字对话、代码读写、普通文本 / `.ipynb` 文件的 `Read`；
- 图片处理设为原图直传，或自动模式下输入类型包含图片或未知时，发送普通截图；
- 纯文字层 PDF 的 `Read`；
- PDF 上传瞬间的 Document Manifest 预扫描阶段。

## 运行依赖与打包

- **基础图片 OCR**：需要同目录或打包好的 `dc-ocr-worker`（Windows 为 `dc-ocr-worker.exe`）、PP-OCRv6 模型（`PP-OCRv6_det_small.onnx`、`PP-OCRv6_rec_small.onnx`）与 `onnxruntime` 动态库（`onnxruntime.dll` / `libonnxruntime.so` / `libonnxruntime.dylib`）。
- **增强模型（全部可选，缺失时静默跳过）**：整页方向 `PP-LCNet_x1_0_doc_ori.onnx`、单行方向 `PP-LCNet_x0_25_textline_ori.onnx`、曲面展平 `UVDoc.onnx`、版面分析 `PP-DocLayoutV4.onnx`、印章检测 `PP-OCRv4_server_seal_det.onnx` / `PP-OCRv4_mobile_seal_det.onnx`、表格结构 `SLANet_plus.onnx`（+ `table_structure_dict_ch.txt`）、数学公式 `PP-FormulaNet_plus-S.onnx`（+ `unimernet_tokenizer.json`）。
- **扫描 PDF 渲染（可选）**：Windows x64 需在 `ocr-package/runtime/` 同目录放置打包脚本指定的非 V8 `pdfium.dll` 及其证明归档 `pdfium-win-x64.tgz`。加载前会校验归档和成员哈希，不接受任意同名文件。
- **组装本地包**：`node scripts/prepare-ocr-package.mjs --from <目录>` 会在复制前校验所有必需文件与可选 PDFium 归档/DLL 对的哈希。
