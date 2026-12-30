# 独立网页版 dc-web（WebAssembly）

想让模型检查一段代码、修改一份文档，又不想让它访问整台电脑，可以用 `dc-web`。打开可信的 `dc-web` 网页，连接模型，再导入一份文本副本即可。没有现成的网站时，可以[在本机启动](#build)。

WebAssembly 在浏览器的后台线程中运行 Rust 编写的对话和工具调用逻辑。网页不包含模型权重，**仍需连接模型接口**。它不能执行终端命令、浏览本机目录或使用本地语音识别。要操作电脑上的项目或跨设备继续对话，请改用 [dc-server](./web-and-mobile.md#启动服务器)。

## 连接模型

1. 点**连接模型**或右上角的**连接设置**。在 `Chat Completions URL` 填写完整地址，例如 `https://api.example.com/v1/chat/completions`，不能只填到 `/v1`。
2. 填入供应商的模型 ID。接口要求鉴权时填写 `API Key`，点**使用模型**。只在可信页面输入密钥，不要把密钥写进地址、网页源码或聊天内容。
3. 输入“请只回复 OK”，点发送箭头，或按 `Ctrl+Enter`（macOS 为 `⌘Enter`）。收到回复后再测试文件操作。

地址应使用 HTTPS，只有回环地址可用 HTTP。地址不能带用户名、密码、查询参数或 `#` 片段。跨域调用时，接口要允许网页所在来源的 `POST` 请求、`Content-Type` 和使用密钥时的 `Authorization` 请求头。服务还要能接受 OpenAI 兼容的 `tools` 参数；读写文件需要模型支持工具调用。

## 让模型改一份文件

1. 点**文件 → 导入**，选择 `README.md`。只支持 UTF-8 文本，每个文件最多 256 KiB。同名文件不能重复导入。
2. 关掉文件面板，发送“读取 README.md，把安装步骤整理成编号列表，写到新文件 INSTALL.md”。请写出文件名，模型不能扫描你的磁盘。
3. 看到**发送文件至模型**，核对接收方域名、文件名和内容。点**仅允许一次**才会把文件内容交给模型。不想发送就点**拒绝**。
4. 看到**创建文件**或**覆盖文件**，检查完整的新内容后再决定。写入只改变浏览器里的副本，覆盖前可先下载旧版。
5. 打开**文件**，展开 `INSTALL.md`，检查后点**下载**。只有模型回复、没有新文件时，检查是否实际出现并批准了写入请求。

每次读写都单独询问。点**停止**会结束当前处理并保留输入框里的草稿，不会撤销已批准的写入，也不能收回已发出的内容。

## 刷新、换模型和换设备

- 当前站点在浏览器的 IndexedDB 中保存一条对话的已完成消息和工作区文件。刷新后需要重新连接模型；网页不会把 API 密钥写进数据库。
- 每次发送都会带上当前对话。切换供应商前，如果不想把之前的消息交给新模型，在**连接设置**里点**清空对话**。这会保留文件。删除文件也不会删掉已出现在对话里的内容。
- 更换浏览器、设备或站点地址（包括端口）不会自动同步。无痕窗口关闭、清除站点数据或浏览器回收空间时，内容可能丢失。重要文件请下载备份。
- 在**连接设置**中填入 `dc-server` 地址，点**打开服务器**只会跳转到另一个网站，不会迁移对话、文件或密钥。

## 从源码在本机启动 {#build}

准备 Node.js 22 或更高版本、npm、Rust、rustup 和 Python 3。在[应用源码仓库](https://github.com/deepseek-code-dev/deepseek-code)根目录运行，不是在文档仓库里运行：

```bash
npm ci
rustup target add wasm32-unknown-unknown
cargo install wasm-bindgen-cli --version 0.2.122 --locked
npm run build:web
python3 -m http.server 8080 --bind 127.0.0.1 --directory dist/dc-web
```

在本机打开 <http://127.0.0.1:8080/>，不要双击 `index.html`。Windows PowerShell 可用 `npm.cmd` 和 `py -3` 分别代替 `npm` 和 `python3`。已安装对应版本的 `wasm-bindgen` 时可跳过安装，或让环境变量 `WASM_BINDGEN` 指向可执行文件。

对外提供网页时，只发布 `dist/dc-web/` 里的静态文件，保留目录结构，使用独立且可信的 HTTPS 站点。无需运行 Node.js、Desktop 或 `dc-server`。若浏览器加载 WebAssembly 失败，检查 `.wasm` 请求是否返回了实际文件和 `Content-Type: application/wasm`。同时构建桌面前端时，最后执行 `npm run build:web`，以免 `dist` 被重建。
