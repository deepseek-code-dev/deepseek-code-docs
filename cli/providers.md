# 模型与提供商

**提供商**（provider）是一组连接信息：协议、接口地址、凭据和模型列表。第一次使用内置服务，按[首次启动与内置提供商](./first-run.md)设置即可。自建网关用 `/provider add`；临时试用可用[启动参数](#启动参数)，不必保存配置。

## 同时保存多个提供商

例如把本地推理服务与云端接口、不同地区的线路、官方接口与代理、测试与正式账号分别保存。各自有独立的 ID 和模型列表。数据目录下的 `config/config.json` 与 Desktop 共用。

在会话里用 `/provider` 或 `/model` 切换，保留对话历史，并把所选提供商和模型记为新会话的默认值。恢复会话或交给 Worker 时仍使用该会话自己的选择。要覆盖它，可在恢复命令中指定 `--model 提供商ID::模型ID`。例如，已保存的 OpenRouter 连接可这样指定：

```bash
dcl -m openrouter::anthropic/claude-sonnet-4.5
```

只写模型名时，如果按[启动条件](#启动参数)筛选后仍有多个启用的提供商匹配，会提示 `Model exists in several providers; select --provider or provider::model`。

切换后，无法验证的 Anthropic thinking 签名和旧模型的密文不会原样发给新模型。可复用哪些内容，见 [Responses 推理状态与跨轮回放](#responses-推理状态与跨轮回放)和[切换后的原生压缩](./context-and-cost.md#responses-原生压缩)。

## 保存一个提供商：`/provider add`

内置服务优先用预设，例如 `/provider add opencode-go` 或 `/provider add opencode-zen` 会按模型分别配置协议，见[接入 OpenCode Go](./opencode-go.md)。自定义连接在交互会话输入 `/provider add`：

1. **Provider ID**：输入未使用的名称，如 `my-gateway`。只用英文字母、数字、`-` 和 `_`。改已有连接用 `/provider edit <ID>`；通用向导会按选定的一个协议重建模型列表。
2. **API**：`1` 是 [OpenAI Responses](#使用-responses-接口)（新建时默认），`2` 是 OpenAI Chat Completions，`3` 是 Anthropic Messages，`4` 是 Google Gemini。编辑时默认沿用现有 API。按服务商实际支持的接口选择，不要只看“兼容 OpenAI”。
3. **Protocol**：选择该接口的具体协议。除标准选项外，Chat Completions 一组还有 `mistral-conversations`，Gemini 一组还有 `google-vertex`。
4. **Base URL**：输入 `http://` 或 `https://` 开头的 API 根地址，可带 `/v1` 等路径，不能带账号密码、查询参数或片段。向导会提示修正 OpenCode 网站地址。[为 DeepSeek 选择 Anthropic Messages](./deepseek.md#保存为提供商) 时会补 `/anthropic`，重新加载后仍用所选协议。
5. **API key**：建议填变量名，例如 `env:MY_GATEWAY_KEY`。DeepSeek 和 OpenCode 地址会提示对应的默认变量，回车接受。不要在共享终端粘贴密钥。
6. **选择模型**：查询最多等 20 秒。回车选第一项；`1,3` 按序选两项，第一项为默认；`all` 选全部。也可以直接输入模型 ID。地址不通、凭据未就绪或服务没有模型列表时，按提示手工输入，多个 ID 用逗号分隔，ID 中不要包含空白或 `::`。

输入 `/cancel` 取消。需要校验的字段连续三次不合格会放弃保存。保存后可选择是否立即切换。向导用第一个模型发小请求检查连接，可能计费；环境变量未设置时跳过。显示 `Connected with <模型>.` 表示成功，**测试失败不会撤销保存**。可编辑后再用 `/test` 检查当前模型。

## 凭据从哪里读取

向导接受直接粘贴的 Key 或变量名。外观像密钥的值优先按密钥识别，普通全大写变量名按变量处理。有歧义时用 `env:` 指定变量名，`key:` 指定原值。填变量名只保存名字；填 Key 会在 `config/config.json` 的 `api_key` 中明文保存，Desktop 也能使用。请限制目录权限。设置终端变量的示例见[接入 DeepSeek](./deepseek.md)。

普通 CLI 启动按以下顺序**选择一个变量名**，并非逐项尝试每个变量的值：

1. `--api-key-env <变量名>`；
2. 提供商的 `settings.apiKeyEnv`；
3. 内置提供商约定的变量，如 `OPENROUTER_API_KEY`；
4. 模型来源的变量，如 `deepseek` 开头的模型用 `DEEPSEEK_API_KEY`，无法识别时用 `OPENAI_API_KEY`。

该变量有非空值时会覆盖已保存的 Key。前两种是显式指定，变量为空或不存在会报 `API key environment variable ... is empty or unset`。后两种未取到值时可用已保存的 Key。换网关时请同时核对地址和变量，避免把正式凭据发到其他服务。

## 用环境变量临时指定接口 {#dc-environment}

dcl、Desktop、dc-server 和 [DCLite](../dclite/providers.md) 都读取以下变量。它们只影响本次启动，不写入配置：

| 变量 | 作用 |
|---|---|
| `DC_BASE_URL`（或 `DC_URL`） | 接口地址 |
| `DC_MODEL` | 模型 ID，可写 `提供商ID::模型ID` |
| `DC_API_KEY` | 密钥 |
| `DC_PROTOCOL` | `DC_BASE_URL` 使用的协议：`openai-completions`、`openai-responses`、`openai-codex-responses`、`anthropic-messages` 或 `google-generative-ai` |
| `DC_PROVIDER` | 选择已保存的提供商 |

```bash
export DC_BASE_URL=https://api.moark.com/v1
export DC_PROTOCOL=openai-codex-responses
export DC_MODEL=DeepSeek-V4.1-Flash-1214
read -rs -p 'API Key: ' DC_API_KEY; echo; export DC_API_KEY
dcl
```

- 没有设置 `DC_PROTOCOL` 时使用 Chat Completions。没有设置 `DC_BASE_URL` 时它不起作用，已保存的提供商保持自己的协议。
- 启动参数优先：使用 `--base-url` 或 `--api-format` 时忽略 `DC_PROTOCOL`。
- 换地址时不使用已保存的密钥，需要同时设置 `DC_API_KEY`。
- Desktop 要从设置了这些变量的终端启动。服务器上的受限账号不受影响。

## 切换与管理提供商：`/provider` 面板

在交互终端输入 `/provider`，按 `Tab` 切页，`Esc` 返回或关闭。

- **provider**：输入文字筛选，`↑` / `↓` 移动。`connected` 下显示协议、主机、模型数和凭据状态，`•` 标记当前提供商。`Enter` 查看其模型，`Ctrl+E` 编辑连接，`Ctrl+D` 删除。`add a connection` 下选预设按 `Enter` 打开预填表单，例如 OpenCode、MoArk 或 Openference（`https://api.openference.com/v1`，`OPENFERENCE_API_KEY`）。
- **Accounts**：查看 Anthropic OAuth 状态。返回提示符用 `/login` 或 `/logout` 管理登录。
- **Models**：跨提供商筛选已启用的模型，按 `Enter` 使用。

在 **provider** 页按 `Ctrl+A` 新增连接。用 `Tab` 或 `↑` / `↓` 在 `name`、`api`、`protocol`、`address`、`key` 间移动；在 `api` 或 `protocol` 行用 `←` / `→` 或空格切换选项。`Ctrl+N` 可改为手动添加，跳过自动获取模型列表。

1. 填好凭据按 `Enter` 验证并拉取模型。地址不通、超时或请求被拒（400/401/403）会停在出错字段，与文字向导不同。端点能访问但没有列表时可以手填模型。
2. 查看上下文预算和输入类型。输入关键词筛选，按空格多选，`Enter` 到确认页。
3. 用 `Ctrl+O` 调整上下文预算、最大输出和[输入类型](#输入类型)，`Ctrl+F` 重新拉取。按 `Ctrl+S`（`save only`）仅保存，或 `Enter`（`connect and use`）保存、测试并切换。

**只改一个已保存模型的上下文预算**：在 `connected` 上按 `Enter` 进入该提供商的模型列表，筛选并选中模型，按 `Ctrl+E`（`Edit context budget`）。输入正整数（单位 token），留空恢复默认。`Enter` 保存，`Esc` 取消。只更新这个提供商的这一项；若正使用该模型，会尝试同步到当前会话。看到 `Saved, but session refresh failed` 表示已写入配置，但会话未能刷新。这不会修改单次输出上限，也不能提高服务端限制。在该列表中还可用 `Ctrl+A` 拉取模型、`Ctrl+N` 手动添加、`Ctrl+D` 删除。

### 输入类型

已知模型保留**自动（模型目录）**。自定义提供商也能按模型 ID 和协议匹配。例如 `gpt-6.3-astra` 使用 `openai-codex-responses` 时，默认支持文本、图片和音频，能看[视频采样画面](./file-mentions.md#media)。

看到 `Audio not sent` 时，如果接口不能接收录音，可[配置语音转写](./file-mentions.md#audio)。如果确认模型和接口都支持音频，请检查输入类型：

1. 输入 `/provider`，在 **connected** 下选中提供商，按 `Enter` 进入模型列表。选中模型，按 `Ctrl+O`（`Inputs`）。新增模型时，在确认页按 `Ctrl+O`，用 `Tab` 移到**输入类型**。
2. 按 `4` 勾选**音频**，检查还需要的**文本**和**图片**也已勾选。`1`–`5` 依次切换文本、图片、PDF、音频、视频。手动选择会替换整份列表，至少保留一项；刷新列表时同 ID 模型保留手动设置。
3. 按 `Ctrl+S` 保存，不测试连接。要恢复自动识别，按 `0` 后再保存。`6` 单独切换**PDF 仅发送文本**，不随 `0` 重置。

`?` 表示**未知**，不是明确不支持。默认仍会像发送普通图片一样尝试发送 PDF 页面图片和视频帧，但不假定支持 PDF 原件或音频。已知列表里的空框才表示不包含该项。Desktop 的操作见[设置 → 供应商](../desktop/configuration/models.md#输入类型)。

### 从 models.dev 添加第三方提供商

1. 在 `provider` 页选 **Known third-party providers · models.dev**，按 `Enter` 展开或收起。目录排除内置预设和已连接的提供商。显示 `Fetching models.dev…` 时仍可移动或退出。24 小时内用本地缓存；刷新失败有旧缓存时显示 `cached 年-月-日`，没有缓存时可按 `Enter` 重试。
2. 每页最多 8 家，列出名称、协议、主机和模型数。按名称、ID 或主机筛选，`Page` 显示过滤后的页码。`←` / `→` 翻页，`↑` / `↓` 选行。
3. 按 `Enter` 检查预填信息，填 Key 或变量名。再按 `Enter` 从**目录中的模型**选择，按上面的步骤确认。不会把 Key 发给 models.dev；只浏览或取消不会保存。

### 直接输入命令

- `/provider list` 只列出已启用的提供商；`/provider <ID>` 直接切换。
- `/model list` 只列当前提供商的模型；`/model <ID>` 在其中切换。文字列表也接受编号，选择时直接回车保持不变。
- 在支持方向键的终端，`/model` 的 `Search…` 列表汇集已保存且启用的模型，当前提供商优先。每项显示 `<provider_id>:<model_id>(<effort>)`，`✔` 标记当前项。输入文字筛选，`←` / `→` 调整思考强度而不清空搜索词，`Enter` 切换并保存强度，`Esc` 取消。
- 临时提供商没有自己的已保存列表。无法选模型时，先用 `/provider <ID>` 切换到已保存的连接。

## 刷新模型列表

`/model refresh` 或 `/provider refresh` 同步当前提供商，`/provider refresh <ID>` 同步指定提供商，不必重启。请先在启动 dcl 的终端设置所需凭据。多协议提供商暂不支持刷新，请改用相应预设或单协议连接。

**按上游完整列表同步，不是只追加**。新模型默认启用；上游不再返回的模型会被移除，包括手工添加的模型。相同 ID 保留名称、启用状态、上下文窗口和协议等设置。地址与凭据不变。

当前模型被移除时，保存前必须选替代项，保存后立即切换。失效的默认模型（包括刷新前就失效的）也要替换，可以复用刚选的模型。刷新其他提供商不会切换当前会话。列表中 `Enter` 确认高亮项，`Esc` 取消整次刷新；改为输入编号或 ID 时直接回车是取消。也可输入 `/cancel` 或在查询中按 `Ctrl+C` 取消。

整次查询共用 20 秒。Anthropic、Gemini 要读完所有分页；OpenAI 兼容接口若声明还有下一页则拒绝同步。查询失败、返回非 JSON、空列表、缺少或无法保存 ID、分页字段类型错误或分页中断时，不会用部分结果覆盖原配置。错误提示会隐藏 Key（包括路径中或经 URL、Base64 编码后回显的值）、查询地址和分页令牌。

完成查询和替代选择后才保存。配置文件和偏好文件各自先写临时文件再替换，取消不会写入。

## 启动参数

1. 先按 `--provider <ID>`、恢复会话的提供商、默认提供商的顺序确定查找范围。
2. 模型依次取 `-m, --model`（也可用 `CLAUDE_MODEL`）、恢复会话的模型、记住的默认模型、范围内第一个启用的模型。显式指定 `--provider` 时只采用带该前缀的默认模型。仍无选择时，有 `DEEPSEEK_API_KEY` 用 `deepseek-flash`，否则用 `sonnet`。
3. `提供商ID::模型ID` 的前缀优先于恢复值或默认提供商，不得与 `--provider` 冲突。选定的已保存提供商中没有对应的启用模型时会报错，不会自动改投别家。未限定提供商且没有匹配项时可使用临时连接。

`--base-url <URL>`（或 `API_BASE_URL`）优先于模型来源的地址变量（如 `DEEPSEEK_BASE_URL`），再用保存的地址。`--api-format anthropic|openai` 指定直连接口。**即使选了已保存的模型**，覆盖地址或格式也会在这次启动中取消内置协议路由；想沿用已保存的 Responses 等协议时不要带这些覆盖项。`--api-key-env` 只填[变量名](#凭据从哪里读取)。这些覆盖不改写文件。

`--max-tokens <n>` 设[单次输出上限](./output-limit.md)。`--effort` 可选 `off`、`low`、`medium`、`high`、`xhigh`、`max`，见[思考强度](#请求追踪与思考强度)。

## 非交互地选择默认模型和修改 CLI 提供商：`dcl config`

```bash
dcl config show
dcl config set model 'local::qwen3-32b'
```

指定 `提供商ID::模型ID` 时两者都必须已启用。成功显示 `Updated model: local::qwen3-32b`，只更新新会话的默认模型；失败提示可用项，不保存更改。

**不带前缀含义不同**：`dcl config set model deepseek-flash` 和写 `cli::deepseek-flash` 一样，在 CLI 管理的 `cli` 提供商下添加或选择模型。`dcl config set` 的 `base_url`、`api_format`、`api_key` 和 `max_tokens` 也只改 `cli`，不会修改 `local` 等其他连接或切换默认模型。重置和旧配置导入见[设置项参考](./settings.md)。

## 手工编辑 `config.json`

批量调整时可以编辑数据目录下的 `config/config.json`。已有配置先备份，合并需要的条目，保存后执行 `/provider` 查看。下例的预算是手动指定的示例，不是服务商承诺的容量。

```json
{
  "providers": [
    {
      "id": "deepseek",
      "name": "DeepSeek",
      "provider_type": "openai",
      "api_key": null,
      "base_url": "https://api.deepseek.com",
      "models": [
        {
          "id": "deepseek-flash",
          "name": "DeepSeek Flash",
          "enabled": true,
          "max_tokens": 8192,
          "supports_tools": true,
          "supports_streaming": true,
          "context_window": 128000,
          "api": null
        }
      ],
      "enabled": true,
      "is_default": false,
      "settings": { "apiKeyEnv": "DEEPSEEK_API_KEY" }
    },
    {
      "id": "local",
      "name": "本地推理服务",
      "provider_type": "openai",
      "api_key": null,
      "base_url": "http://localhost:8000/v1",
      "models": [
        {
          "id": "qwen3-32b",
          "name": "Qwen3 32B",
          "enabled": true,
          "max_tokens": 8192,
          "input": ["text"],
          "supports_tools": true,
          "supports_streaming": true,
          "context_window": 131072,
          "api": null
        }
      ],
      "enabled": true,
      "is_default": false,
      "settings": { "apiKeyEnv": "LOCAL_API_KEY" }
    }
  ],
  "default_provider_id": "deepseek"
}
```

- 提供商 `id` 唯一，切换时用它（如 `/provider local`）。`enabled: false` 停用整个提供商。`default_provider_id` 指定默认项，未填时查找 `is_default: true`。
- `provider_type` 表示接口类别（`openai`、`anthropic`、`gemini`）。`models[].api` 指定具体协议。没有指定时，`openai` 类连接使用 Chat Completions，地址为 `https://api.deepseek.com` 的连接使用 Responses。自定义 OpenAI 连接已提供地址和凭据，模型明确指定 `openai-responses` 或 `openai-codex-responses` 时，无需补 `settings.builtinId`。其他协议建议用[向导](#保存一个提供商-provider-add)生成后再编辑。
- `models[].id` 是实际请求的模型 ID，`name` 仅供显示，`enabled: false` 的模型不在 `/model` 列表中。
- `models[].input` 省略时自动识别，手填时写完整的[输入类型](#输入类型)，例如 `["text", "image", "pdf", "audio"]`。旧的 `supports_text`、`supports_vision` 不再决定输入类型。`pdf_text_only` 默认 `false`，`image_mode` 控制[图片直传或本地 OCR](./ocr.md)。
- `context_window` 是上下文预算，`max_tokens` 是单次输出上限。显式值优先。CLI 新建的 `gpt-` 模型模板填入 258000；已保存但缺少窗口的模型按运行时能力或目录补值，例如 `gpt-6-astra` 为 256000、`gpt-6.2-astra` 为 258000。缺少输出上限时也可从目录补值，见[默认上限](./output-limit.md#默认上限)。
- `models[].reasoning_replay` 控制[推理状态回放](#responses-推理状态与跨轮回放)。

JSON 写错时启动会报 `Invalid config` 并指出文件位置，不会用默认配置覆盖损坏的文件。修正后重试。

## 使用 Responses 接口

在 `/provider add` 或 `/provider edit <ID>` 中选 API `1`，再选 **Protocol**：

- `1. openai-responses`：标准 Responses，系统提示词在顶层 `instructions`。
- `2. openai-codex-responses`：Codex 兼容端点。系统提示词放在 `input[0]` 的 `developer` 消息，顶层 `instructions` 为 `""`，见[提示词缓存设计](../development/responses-instructions-prompt-cache.md)。
- `3. azure-openai-responses`：Azure OpenAI Responses。

填服务商提供的 HTTP(S) 根地址，如 `https://api.openai.com/v1`。请求发往 `/responses`，仍用 `/models` 查询模型，不提供列表时手填 ID。Responses 支持工具和流式输出；过长的工具调用标识会映射为稳定的短标识，保持调用与结果配对。

### 通过本地网关使用 OpenCode Go {#local-gateway}

如果本地网关把 OpenCode Go 模型统一接到 `/responses`，请另建连接，不要改[多协议预设](./opencode-go.md#协议与地址)。

1. 输入 `/provider add`，给网关取一个新 ID。**API** 选 OpenAI Responses，**Protocol** 选 `openai-responses`。
2. **Base URL** 填网关的 API 根地址，保留网关要求的 `/v1` 等前缀，不再加 `/responses`。凭据填网关要求的环境变量名，例如 `env:MY_GATEWAY_KEY`。
3. 从网关的模型列表选择，或手填它要求的完整模型 ID。若列表中有 `opencode-go/` 前缀，保留前缀。保存并切换后可用 `/test` 检查连接。

以后用 `dcl -m 提供商ID::模型ID` 选择，不要再用 `--base-url` 或 `--api-format openai` 覆盖已保存的协议。网关只支持 Chat Completions 时，请改选该接口。切换 HTTP 和 WebSocket 不会改变接口协议。

### Responses 自动连接 {#codex-responses-自动连接}

`openai-responses` 和 `openai-codex-responses` 的流式对话和子代理请求默认先试 WebSocket，不支持时自动改用 HTTP。**保留原来的 HTTP(S) 地址即可**，直连和通过 Responses 网关都一样。需要固定用 HTTP，在 `/config` 里改 [Responses transport](./settings.md#codex-responses-传输方式)。

- **何时回退**：服务不支持升级到 WebSocket，或在首个 Responses 事件前断开、超时或返回 `websocket_not_supported`，dcl 会在同一次尝试中用 HTTP 发送一次完整请求。等待首个事件最多 30.5 秒，含建立连接。同一进程会为该端点和模型记住结果 30 秒，之后可再试，不用新建会话。
- **何时不回退**：认证失败、额度不足或模型错误不表示 WebSocket 不可用。服务已接受请求后断流，按[流式重试规则](#流式请求超时与重试)处理，不重放已交付的内容。
- **哪些请求仍走 HTTP**：非流式请求、压缩、标题和建议等辅助请求。
- **使用代理时**：同样先试 WebSocket：HTTP 代理用 `CONNECT` 建立隧道，SOCKS5 代理直接转发。代理地址和绕过列表的设置方法与其他请求相同。代理拒绝建立隧道时改用 HTTP，仍经过这个代理，不会绕过它直连。

每个会话单独复用连接。首次发送完整输入；请求的其他字段不变，且历史与上次输入、输出匹配时，只需用 `previous_response_id` 续接并发送新增输入。连接空闲 5 分钟或建立满 55 分钟后，下次请求会换连接。换连接、换凭据或改动历史都可能重发完整输入，**不代表切回了 HTTP**。见[核对增量发送](./request-recording.md#核对增量发送)。

若在输出前遇到 `websocket_connection_limit_reached`（连接到期）或 `previous_response_not_found`（找不到上次响应），dcl 会换一条 WebSocket，重发一次完整输入。再次遇到这类错误时，按剩余的常规重试次数处理。

### Responses 推理状态与跨轮回放

标准 Responses 使用 `store: false` 时，dcl 可随历史回放服务端实际返回的推理项。是否返回取决于模型和思考强度。`reasoning_replay` 可选 `none`（关闭）、`encrypted`、`plaintext`、`both`。不填时，名称以 `gpt-4.1`、`gpt-4o`、`gpt-5`、`gpt-6`、`o1`、`o3`、`o4`、`codex` 或 `chatgpt` 开头的模型按 `both`，其他按 `plaintext`。

- 同一提供商和模型下，可按原顺序回放含 `encrypted_content` 或明文 `summary` / `content` 的项。空壳会被丢弃，不会伪造 ID 或把界面显示的思考文本当作推理项。
- 切换提供商或模型后，目标为 `plaintext` 或 `both` 时只保留明文，剥掉密文和签发方 `id`，避免 `Item with id ... not found`。只有密文或目标为 `encrypted`、`none` 时跳过整项。端点拒绝异源明文时可改成 `encrypted`。
- 主请求完成后，非空推理项随请求轨迹写入会话数据库。下一轮、恢复或分支会话可读取各工具步和最终回复步的状态，未确认持久化的状态不会跨边界回放。插入排队消息或轮内自动压缩重载前，CLI、Desktop、子代理与 SDK 都会先将已完成步骤的快照写入 `session.db`。

## 流式请求超时与重试

流式 HTTP 请求默认允许 **300 秒读取空闲**，包括等待响应头。开始输出内容后，还有 **90 秒**等待下一个非空数据块的限制。持续收到数据时，整段回复可以超过 300 秒；非流式模型请求使用 300 秒总时限。

流式 HTTP 请求在进程内按策略分用三个连接池：默认重定向、不跟随重定向、单次 POST（不重定向且禁用 HTTP 库内部重试）。同一池内，协议、主机和端口相同时可以复用 TCP/TLS 连接，例如 HTTP/1.1 长连接。每个主机最多保留 32 条空闲连接，这不是并发上限。默认最多空闲 300 秒，服务端可能更早关闭。这个设置不控制 WebSocket。

内置 Chat Completions、Responses（含 Codex）、Anthropic Messages、Google Gemini 和 Bedrock Converse Stream 均支持内容前重连。网络、HTTP 和内容前断流共用 `max_retries`（默认 7，含首次最多 8 次）。内容前的瞬时过载、限流或带 `retry-after` / `retry-after-ms` 的错误事件可按服务端指定时长等待（上限 300 秒，可取消）。详细状态码见[故障排查](./troubleshooting.md#自动重试的范围与上限)。

只有助手角色的 Chat Completions 还不算开始输出。Responses 通过 HTTP 或 WebSocket 只返回空推理项或加密推理、没有推理正文或摘要时，临时断流也可在剩余额度内重试，丢弃这次尝试的临时状态。已输出的思考文字、工具参数和回答正文都算内容。这条规则不重放已交付的文字或已开始的工具调用，也不适用于非瞬时错误或结束标记之后的断流。

在工作目录（`-C` 切换后）的 `config/orchestration.toml` 修改 `[http]`，没有该文件时也会查找上一级目录下的同名配置。重启后生效，代理环境变量也应在客户端首次初始化前设置。已有文件只修改 `[http]`，新建示例：

```toml
[tool_loop]
[tools]
[memory]
[bridge]
[logging]
[telemetry]

[http]
request_timeout_secs = 120
pool_idle_timeout_secs = 300
post_content_timeout_recovery = true
```

`request_timeout_secs`（读取空闲）和 `pool_idle_timeout_secs`（连接池空闲）必须是正整数，设为 `0` 会在连接前报错。

`post_content_timeout_recovery` 默认 `false`。输出中途读取超时时，默认保留部分回复并标记本轮失败。开启后，内置或直连的 Chat Completions 若仍有尝试额度，且未收到结束标记或提供商错误，可丢弃未提交的部分输出，再请求当前模型步骤一次。每轮最多恢复一次，可取消，不重做已完成的工具调用。适用步骤的正文和思考会等到步骤结束才显示。提前 EOF 等其他流错误不适用。

## 请求追踪与思考强度

`/effort` 查看强度。`/effort xhigh` 更改当前会话和以后直接新建的会话，`/effort default` 清除记住的档位，恢复跟随模型。`dcl --effort low` 只覆盖本次启动。恢复旧会话会保留该会话的设置。

例如 Anthropic Messages 兼容接口的非 Claude 模型或别名，以及支持自适应思考的 Claude 型号，使用：

```json
{
  "thinking": { "type": "adaptive" },
  "output_config": { "effort": "xhigh" }
}
```

旧式 Claude 型号使用 `thinking.budget_tokens`。结构化输出的 `output_config.format` 可与 effort 共存。Chat Completions 用 `reasoning_effort`，Responses 用 `reasoning.effort`。实际支持的档位取决于模型和服务端。协议转换可能改变字段名，排查时按[关联请求头](./request-recording.md#在代理日志中关联请求)比对入口和上游请求体。

## 相关文档

- [接入 DeepSeek](./deepseek.md) · [接入 OpenCode Go](./opencode-go.md)
- [数据目录](./data-directory.md) · [状态查看](./status.md)
