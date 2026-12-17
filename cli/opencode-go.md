# 接入 OpenCode Go 与 Zen

[OpenCode Go](https://opencode.ai/auth) 是一个模型聚合网关，一个 Key 可以调用 DeepSeek、GLM、Kimi、Grok、GPT、Claude、Gemini 等多家模型。它的模型分属几种协议，dcl 按所选模型自动切换协议和接口地址，不需要为每个协议单独建一个提供商。

## Go 还是 Zen {#go-or-zen}

OpenCode 有两个服务，dcl 各有一个预设，可以同时保存：

| | OpenCode Go | OpenCode Zen |
|---|---|---|
| 预设 ID | `opencode-go` | `opencode-zen` |
| 地址 | `https://opencode.ai/inference/go/...` | `https://opencode.ai/inference/...` |
| 适用 | Go 套餐包含的模型 | Zen 提供的模型 |

两边的模型列表不同，选错服务会报 `Model … isn't included in OpenCode Go` 或找不到模型。

Zen 按账户余额扣费，不使用 Go 套餐的额度；余额为空时返回 402。Zen 的免费对话模型（名称以 `-free` 结尾的模型和 `big-pickle`）[只能在 OpenCode 客户端中使用](https://opencode.ai/docs/zen)，从 dcl 调用会返回 429 `Free usage limit reached`，充值也不能解除。Zen 预设仍会列出它们。Go 套餐自带的免费模型（如 `iceman-contributor-free`）可以在 dcl 中使用。

两个预设默认读取同一个变量 `OPENCODE_API_KEY`。如果两边使用不同的 Key，请不要设置这个变量，而是在添加每个预设时分别粘贴。

下文以 Go 为例。使用 Zen 时把预设 ID 换成 `opencode-zen`，并去掉地址中的 `/go`。

下文介绍直连预设。如果你通过本地网关统一使用 Responses，请[单独添加网关](./providers.md#local-gateway)，按网关的要求填写凭据和模型 ID。

## 准备 Key

1. 打开 <https://opencode.ai/auth> 创建 API Key。
2. 在首次引导的隐藏输入中粘贴，或预先在启动终端设置 `OPENCODE_API_KEY`。前者会把密钥明文写到 `config/config.json`，后者只保存变量名。Bash：

```bash
read -rs -p 'OpenCode API Key: ' OPENCODE_API_KEY; echo
export OPENCODE_API_KEY
```

Windows PowerShell：

```powershell
$secret = Read-Host 'OpenCode API Key' -AsSecureString
$env:OPENCODE_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
```

## 首次启动选择 OpenCode Go

在[首次启动列表](./first-run.md#引导流程)中选择 **OpenCode Go**（第 `1` 项，直接回车即可）；使用 Zen 选第 `2` 项 **OpenCode Zen**。

```text
Number or saved provider ID [1]: 1
Using the API key from OPENCODE_API_KEY.
 Choose the model to use
 Change it later with /model
 ⌕ Search…
 ❯ deepseek-v4.1-flash
   DeepSeek V4.1 Flash
   deepseek-v4-pro
   DeepSeek V4 Pro
   …
 Enter to confirm · Esc for the first
```

输入 `grok` 等关键字筛选。`Enter` 确认，`Esc` 取第一个模型。保存后会用所选模型发起真实连接测试，成功后它成为新会话的默认模型。之后可用 `/model` 修改。

## 在会话里重新接入

```text
❯ /provider add opencode-go
❯ /provider add opencode-zen
```

带预设 ID 时跳过通用向导。重新配置会替换同 ID 的连接和模型列表；有手工修改时先备份。

## 用 `/provider add` 手填地址

也可以按通用向导添加。输入 `https://opencode.ai/v1` 时，dcl 会识别出这是 OpenCode 的主机而不是接口地址，自动改成对应协议的地址并给出提示：

```text
Base URL: https://opencode.ai/v1
  OpenCode Go serves this protocol at https://opencode.ai/inference/go/openai/v1; using that URL.
  For every OpenCode model and protocol, choose a preset: /provider add opencode-go or /provider add opencode-zen.
API key, or environment variable name (key:<key> forces a literal key) [OPENCODE_API_KEY]:
```

识别到 OpenCode 地址时，密钥栏默认建议 `OPENCODE_API_KEY`，回车采用。手填只查询所选协议的模型，纠正后的地址见下节。填写 Zen 地址（如 `https://opencode.ai/inference/openai/v1`）时按原样保存。要一次添加全部协议的模型，请用预设。

## 协议与地址

每个模型在内置目录里记录了自己的协议和接口地址，dcl 发送时按模型选择：

- `responses` 对应 `openai-responses`，地址 `https://opencode.ai/inference/go/openai/v1`，请求发往 `/responses`。对话请求[默认先试 WebSocket](./providers.md#codex-responses-自动连接)
- `messages` 对应 `anthropic-messages`，地址 `https://opencode.ai/inference/go/anthropic/v1`，请求发往 `/messages`
- `generate-content` 对应 `google-generative-ai`，地址 `https://opencode.ai/inference/go/google/v1beta`
- `chat-completions` 对应 `openai-completions`，只有 Zen 的部分模型使用

常用的代表模型：

- responses：`deepseek-v4.1-flash`、`deepseek-v4-pro`、`glm-5.3`、`kimi-k3`、`grok-4.7`、`gpt-6-luna`、`muse-ember-1.1`
- messages：`minimax-m3`、`claude-haiku-5-5`、`qwen3.8-max`
- Gemini：`gemini-4-argon`

## 会话头 `x-opencode-session`

OpenCode 要求每个请求带一个稳定的会话标识，用于路由和 prompt cache。dcl 对 OpenCode 的请求统一发送 `x-opencode-session`：

- 会话内请求的值是会话 ID，压缩和供应商原生联网搜索也沿用它。可用 `x-dcl-request-kind` 区分请求用途；
- 连接测试等无会话的模型请求回退为请求 ID；查询模型列表另用 `dcl-list-` 开头的标识；
- 其他供应商不会收到这个头，也不会收到通用的 `x-session-id`、`session-id`、`thread-id`。

遇到 `400 MissingSessionID` 时，检查中间代理是否保留了这个头。自定义本地网关不是 OpenCode 预设，dcl 不会只因模型 ID 有 `opencode-go/` 前缀就加上这个头，请检查网关发给上游的请求。

## 常见错误

### 模型在所在地区不可用

```text
The connection test failed: Model API error 403: service reported an error: model unavailable in this region (regionerror)
oc-custom is saved; fix it with /provider edit oc-custom.
beam-free is not available in this region; pick another model with /provider edit oc-custom.
```

能列出模型不表示当前地区可调用。收到地区限制提示时，换用账号所在地区支持的模型：

```text
❯ /provider edit oc-custom
```

OpenAI 系模型也可能返回 `unsupported_country_region_territory`，同样属于上游地区限制。

### 地址返回的是网页

```text
Could not list models: The endpoint answered 404 Not Found with a web page, not an API response; check that the Base URL is the API base (it usually ends in /v1).
  Check the Base URL and key, or /cancel and run /provider add again.
```

说明 Base URL 填成了网站地址而不是接口地址。OpenCode 请使用 `https://opencode.ai/inference/go/openai/v1`，或者直接用 `/provider add opencode-go` 预设。dcl 不会把网页源码打印到终端。

### 连接测试提示 `expected struct OpenAIUsage`

如果看到 `invalid type: null, expected struct OpenAIUsage`，表示连接测试在汇总流式响应时遇到了空的用量字段（`usage: null`）。这与缺少会话头不同：缺少 `x-opencode-session` 时返回的是 `400 MissingSessionID`。

dcl 支持流式响应省略用量或返回 `usage: null`，继续保留模型回复；收到有效用量后，后续空用量也不会清除已有统计。遇到上述提示时，使用包含此兼容处理的 dcl 再试，无需因此更换 Key 或手工添加 session-id。连接测试与日常对话采用不同的响应处理路径，因此可能出现测试报错但仍能聊天的情况。

### 连接测试失败但提供商已保存

手工连接可用 `/provider edit <ID>` 修正。多协议预设请用 `/provider add opencode-go` 重新选择，通用编辑向导会按单一协议重建模型列表。见[保存与测试](./providers.md#保存一个提供商-provider-add)。

## 手工编辑 `config.json`

预设保存的提供商 `base_url` 为空，由目录按模型提供地址；`settings.builtinId` 在 Go 中必须为 `opencode-go`，在 Zen 中必须为 `opencode`，否则运行时找不到目录条目：

```json
{
  "providers": [
    {
      "id": "opencode-go",
      "name": "OpenCode Go",
      "provider_type": "openai",
      "api_key": null,
      "base_url": "",
      "models": [
        {
          "id": "deepseek-v4.1-flash",
          "name": "DeepSeek V4.1 Flash",
          "enabled": true,
          "max_tokens": 32000,
          "supports_vision": true,
          "supports_text": true,
          "supports_tools": true,
          "supports_streaming": true,
          "context_window": 1000000,
          "api": "openai-responses"
        },
        {
          "id": "gemini-4-argon",
          "name": "Gemini 4 Argon",
          "enabled": true,
          "max_tokens": 32000,
          "supports_vision": true,
          "supports_text": true,
          "supports_tools": true,
          "supports_streaming": true,
          "context_window": 1048576,
          "api": "google-generative-ai"
        }
      ],
      "enabled": true,
      "is_default": true,
      "settings": {
        "apiKeyEnv": "OPENCODE_API_KEY",
        "builtinId": "opencode-go"
      }
    }
  ],
  "default_provider_id": "opencode-go"
}
```

`models[].api` 决定协议，取值与上面的协议对应。字段含义见[模型与提供商](./providers.md#手工编辑-config-json)。

上例只展示两个模型，预设会保留完整目录。CLI 使用随应用发布的目录，不会实时从网关同步全部协议。更新应用后，**已保存的模型仍用原来的协议**；重新运行 `/provider add opencode-go` 可换成新目录。

## 相关文档

- [首次启动与内置提供商](./first-run.md)
- [模型与提供商](./providers.md)
- [故障排查](./troubleshooting.md)
- [状态查看](./status.md)
