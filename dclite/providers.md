# 协议与供应商配置

DCLite 支持五种协议。临时使用设置环境变量即可，长期保存写一份配置文件。

## 支持的协议 {#protocols}

| 协议 | `DC_PROTOCOL` 或配置中的 `api` | 请求路径 |
|---|---|---|
| OpenAI Chat Completions | `openai-completions`（默认） | `/chat/completions` |
| OpenAI Responses | `openai-responses` | `/responses` |
| Codex Responses | `openai-codex-responses` | 地址以 `/v1` 结尾时为 `/responses`，否则为 `/codex/responses` |
| Anthropic Messages | `anthropic-messages` | `/v1/messages` |
| Google Gemini | `google-generative-ai` | `/models/<模型>:generateContent` |

不支持 Vertex AI、Amazon Bedrock、Mistral Conversations 和 Azure 专用协议；Mistral 可以用它的 OpenAI 兼容接口。DCLite 不执行 OAuth 登录，也不刷新令牌。

## 用环境变量 {#environment}

```bash
export DC_BASE_URL='<下表中的地址>'
export DC_MODEL='<模型 ID>'
export DC_PROTOCOL=openai-completions   # 默认值，可省略
read -rs -p 'API Key: ' DC_API_KEY; echo; export DC_API_KEY
dclite
```

| 变量 | 作用 |
|---|---|
| `DC_BASE_URL`（或 `DC_URL`） | 接口地址 |
| `DC_MODEL` | 模型 ID |
| `DC_API_KEY` | 密钥 |
| `DC_PROTOCOL` | `DC_BASE_URL` 使用的协议，见[上表](#protocols)；没有设置 `DC_BASE_URL` 时不起作用 |
| `DC_PROVIDER` | 选择配置文件中的提供商 |

设置只在当前终端有效，不会写入配置。没有设置 `DC_PROTOCOL` 而配置文件里已有同名模型时，沿用那个模型的协议。dcl 和 Desktop 也读取这些变量，见 [dcl 的环境变量](../cli/providers.md#dc-environment)。

### 示例：模力方舟的 Codex Responses {#moark}

```bash
export DC_BASE_URL=https://api.moark.com/v1
export DC_PROTOCOL=openai-codex-responses
export DC_MODEL=DeepSeek-V4.1-Flash-1214
read -rs -p 'API Key: ' DC_API_KEY; echo; export DC_API_KEY
dclite
```

### 常见供应商

以下地址都使用 **Chat Completions**，不用设置 `DC_PROTOCOL`；其他协议的地址见[后面的表](#other-protocols)。模型 ID 以供应商控制台为准，需要支持工具调用。

| 供应商 | `DC_BASE_URL` |
|---|---|
| DeepSeek | `https://api.deepseek.com` |
| 阿里云百炼（北京） | `https://dashscope.aliyuncs.com/compatible-mode/v1` |
| 阿里云百炼（新加坡） | `https://dashscope-intl.aliyuncs.com/compatible-mode/v1` |
| Kimi 开放平台（中国） | `https://api.moonshot.cn/v1` |
| Kimi 开放平台（国际） | `https://api.moonshot.ai/v1` |
| 智谱 | `https://open.bigmodel.cn/api/paas/v4/chat/completions` |
| 智谱 Coding Plan | `https://open.bigmodel.cn/api/coding/paas/v4/chat/completions` |
| Z.AI | `https://api.z.ai/api/paas/v4/chat/completions` |
| Z.AI Coding Plan | `https://api.z.ai/api/coding/paas/v4/chat/completions` |
| 火山方舟 | `https://ark.cn-beijing.volces.com/api/v3/chat/completions` |
| 腾讯混元 | `https://api.hunyuan.cloud.tencent.com/v1` |
| 百度千帆 | `https://qianfan.baidubce.com/v2/chat/completions` |
| 硅基流动 | `https://api.siliconflow.cn/v1` |
| MiniMax（中国） | `https://api.minimaxi.com/v1` |
| 小米 MiMo | `https://api.xiaomimimo.com/v1` |
| 模力方舟 | `https://moark.com/v1` |
| OpenAI | `https://api.openai.com/v1`；新模型建议用 [Responses](#other-protocols) |
| OpenRouter | `https://openrouter.ai/api/v1` |
| Google Gemini | `https://generativelanguage.googleapis.com/v1beta/openai/chat/completions` |
| xAI | `https://api.x.ai/v1` |
| Groq | `https://api.groq.com/openai/v1` |
| Mistral | `https://api.mistral.ai/v1` |
| Fireworks | `https://api.fireworks.ai/inference/v1` |
| NVIDIA | `https://integrate.api.nvidia.com/v1` |

::: tip 为什么有的地址要写到 /chat/completions
地址不以 `/v1` 结尾时，DCLite 会补上 `/v1/chat/completions`。版本号不是 `/v1` 的服务，例如智谱的 `/v4`，要写完整的请求地址。
:::

### 本地模型

Ollama、LM Studio、vLLM 和 llama.cpp 等提供 OpenAI 兼容接口的本地服务不需要密钥：

```bash
unset DC_API_KEY
export DC_BASE_URL=http://127.0.0.1:11434/v1   # Ollama；LM Studio 默认端口是 1234，vLLM 是 8000
export DC_MODEL='<已下载的模型>'
dclite
```

### 地址要求 {#address}

- 远程服务必须使用 HTTPS，局域网地址也一样。
- HTTP 只能用于本机，并写成带端口的 `http://127.0.0.1:端口`，不能写 `localhost`。
- 环境变量指定的 HTTP 地址不能带密钥。本地代理需要密钥时，写入配置文件。
- 地址中不能有账号、查询参数或 `#`。

模型在局域网的另一台机器上时，可用 SSH 转发到本机，例如 `ssh -N -L 11434:127.0.0.1:11434 user@server`。

## 用配置文件 {#config-file}

DCLite 读取 `~/.deepseek-code/config/config.json`，与 Desktop 和 dcl 是同一份文件，它自己不会修改。已经用 [dcl](../cli/providers.md) 或 [Desktop](../desktop/configuration/models.md) 配好模型的机器可以直接运行 `dclite`，前提是所选模型使用上述协议，并且保存了接口地址。

没有安装其他客户端的设备可以手写。先建立只有自己能读的文件：

```bash
umask 077
mkdir -p ~/.deepseek-code/config
vi ~/.deepseek-code/config/config.json
```

下面的例子保存了三种协议的提供商，默认使用 DeepSeek。只保留你需要的项目：

```json
{
  "model": "deepseek::deepseek-v4-pro",
  "providers": [
    {
      "id": "deepseek",
      "name": "DeepSeek",
      "provider_type": "openai",
      "base_url": "https://api.deepseek.com",
      "enabled": true,
      "is_default": true,
      "supports_web_search": false,
      "settings": { "apiKeyEnv": "DEEPSEEK_API_KEY" },
      "models": [
        {
          "id": "deepseek-v4-pro",
          "name": "DeepSeek V4 Pro",
          "api": "openai-completions",
          "context_window": 128000,
          "max_tokens": 32000,
          "enabled": true,
          "supports_tools": true,
          "supports_streaming": true
        }
      ]
    },
    {
      "id": "openai",
      "name": "OpenAI",
      "provider_type": "openai",
      "base_url": "https://api.openai.com/v1",
      "enabled": true,
      "is_default": false,
      "supports_web_search": false,
      "settings": { "apiKeyEnv": "OPENAI_API_KEY" },
      "models": [
        {
          "id": "gpt-5.5",
          "name": "GPT-5.5",
          "api": "openai-responses",
          "enabled": true,
          "supports_tools": true,
          "supports_streaming": true
        }
      ]
    },
    {
      "id": "anthropic",
      "name": "Anthropic",
      "provider_type": "anthropic",
      "base_url": "https://api.anthropic.com",
      "enabled": true,
      "is_default": false,
      "supports_web_search": false,
      "settings": { "apiKeyEnv": "ANTHROPIC_API_KEY" },
      "models": [
        {
          "id": "claude-haiku-5-5",
          "name": "Claude Haiku 5.5",
          "api": "anthropic-messages",
          "max_tokens": 16000,
          "enabled": true,
          "supports_tools": true,
          "supports_streaming": true
        }
      ]
    }
  ]
}
```

`apiKeyEnv` 是保存密钥的环境变量名，启动前要设置。也可以去掉它，在提供商中写 `"api_key": "密钥"`；这样密钥以明文保存，请保持文件权限为 600，并使用可单独撤销的密钥。

切换提供商：

```bash
dclite -m anthropic::claude-haiku-5-5
```

### 其他协议的地址 {#other-protocols}

用环境变量时，把 `api` 一列填入 `DC_PROTOCOL`。用配置文件时，复制上例中的一项，替换 `id`、`name`、`base_url`、`apiKeyEnv`、`api` 和模型：

| 供应商 | `api` | `base_url` |
|---|---|---|
| OpenAI | `openai-responses` | `https://api.openai.com/v1` |
| DeepSeek | `openai-responses` | `https://api.deepseek.com` |
| xAI | `openai-responses` | `https://api.x.ai/v1` |
| OpenCode Go | `openai-responses` | `https://opencode.ai/inference/go/openai/v1` |
| OpenCode Zen | `openai-responses` | `https://opencode.ai/inference/openai/v1` |
| 模力方舟 | `openai-codex-responses` | `https://api.moark.com/v1` |
| Google Gemini | `google-generative-ai` | `https://generativelanguage.googleapis.com/v1beta` |
| Anthropic | `anthropic-messages` | `https://api.anthropic.com` |
| DeepSeek | `anthropic-messages` | `https://api.deepseek.com/anthropic` |
| Kimi For Coding | `anthropic-messages` | `https://api.kimi.com/coding` |
| MiniMax（中国） | `anthropic-messages` | `https://api.minimaxi.com/anthropic` |
| MiniMax（国际） | `anthropic-messages` | `https://api.minimax.io/anthropic` |
| OpenCode Go | `anthropic-messages` | `https://opencode.ai/inference/go/anthropic/v1` |
| OpenCode Zen | `anthropic-messages` | `https://opencode.ai/inference/anthropic/v1` |

OpenCode Go 还有 Gemini 模型，地址是 `https://opencode.ai/inference/go/google/v1beta`。OpenCode 的每个模型属于固定的协议，见[接入 OpenCode Go 与 Zen](../cli/opencode-go.md)。Anthropic 协议的 `max_tokens` 默认是 4096，用于会思考的模型时建议调大。

### 上下文窗口 {#context-window}

模型的 `context_window` 是上下文上限，单位是 token，例如 258K 写成 `258000`。DCLite 用它决定何时[压缩上下文](./usage.md#compact)，dcl 和 Desktop 也使用同一个值。没有写时，DCLite 按 `128000` 计算，用环境变量指定的模型也是这样。

请填模型的实际上限。填得过大时压缩太晚，请求会被服务拒绝。本地模型的上限通常较小，需要写进配置文件。

### 默认模型与推理强度

- 顶层 `model` 是默认模型，格式为 `提供商ID::模型ID`。选择顺序是启动参数、`DC_PROVIDER` / `DC_MODEL`、保存的默认模型。
- 顶层 `effort` 是推理强度，可填 `low`、`medium`、`high` 等。Anthropic 协议不发送它。供应商不接受时删除这一项，或给模型加上 `"reasoning": false`。
- 用 `DC_BASE_URL` 换地址时，不会使用配置中保存的密钥，避免发给其他服务。

## 检查配置

```bash
dclite -p '只回复 pong'
```

这会发送一次真实请求，可能计费。出错时见[故障排查](./usage.md#故障排查)。
