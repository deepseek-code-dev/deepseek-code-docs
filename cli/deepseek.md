# 接入 DeepSeek 模型

DeepSeek 官方 API 提供三种接口：OpenAI Responses、OpenAI Chat Completions（地址都是 `https://api.deepseek.com`）和 **Anthropic 兼容接口**（`https://api.deepseek.com/anthropic`）。`dcl` 默认使用 Responses。`dcl` 通过 Anthropic 协议使用 DeepSeek 时，工具调用、思考块和流式输出都走 Messages API 语义。

## 可用模型

可以用接口查询当前账号可用的模型：

```bash
curl -s https://api.deepseek.com/models -H "Authorization: Bearer $DEEPSEEK_API_KEY"
```

Windows PowerShell：

```powershell
Invoke-RestMethod https://api.deepseek.com/models -Headers @{ Authorization = "Bearer $env:DEEPSEEK_API_KEY" }
```

CLI 预设提供 `deepseek-flash` 和 `deepseek-v4-pro`。实际可用模型和协议以账号返回的信息为准。

## 配置

`dcl` 对 `deepseek` 前缀的模型默认读取以下环境变量：

| 变量 | 作用 |
|---|---|
| `DEEPSEEK_API_KEY` | API Key |
| `DEEPSEEK_BASE_URL` | 覆盖接口地址；使用 Anthropic 协议时设为 `https://api.deepseek.com/anthropic` |

在当前终端设置密钥。Bash：

```bash
read -rs -p 'DeepSeek API Key: ' DEEPSEEK_API_KEY; echo
export DEEPSEEK_API_KEY
```

Windows PowerShell：

```powershell
$secret = Read-Host 'DeepSeek API Key' -AsSecureString
$env:DEEPSEEK_API_KEY = [System.Net.NetworkCredential]::new('', $secret).Password
```

然后任选一种方式。下面的测试会发真实请求：

```bash
dcl -m deepseek-flash -p "只回复 pong"
dcl -m deepseek-flash --api-format anthropic --base-url https://api.deepseek.com/anthropic -p "只回复 pong"
```

- `--api-format anthropic` 指定使用 Messages 协议；`--api-format openai` 指定 Chat Completions；不指定时使用 Responses。官方平台的 Responses 只有 HTTP，因此不会尝试 WebSocket。第一条命令假设没有已保存的同名模型或地址覆盖。
- 也可以用 `--base-url` 临时覆盖地址；它只对本次启动生效，不会写入配置。
- 不要把 API Key 写在命令行参数里；如需使用其他变量名，用 `--api-key-env <变量名>`。

## 与官方 Anthropic 接口的差异

并行工具的结果必须一起紧跟对应的调用。遇到 `tool_use ids were found without tool_result` 时，检查代理是否拆开了消息，见[故障排查](./troubleshooting.md#tool-use-ids-were-found-without-tool-result)。

## DeepSeek 相关的行为

- **结构化输出**：DeepSeek 的接口都不强制按 JSON Schema 输出，dcl 改为用提示词约束并在本地校验，见[结构化输出](./structured-output.md)。
- **思考内容计入输出**：DeepSeek 的思考内容占用输出额度，因此 DeepSeek 模型的默认输出上限是 32000 tokens，被截断时会自动续写，见[输出上限与自动续写](./output-limit.md)。
- **自动权限模式**：分类器可以直接使用 DeepSeek 模型，见[自动权限模式](./auto-mode.md)。

## 保存为提供商

未限定提供商且没有匹配的已保存模型时，上述命令使用临时连接，不写入配置。长期使用官方预设可输入 `/provider add deepseek`。

要保存 Messages 连接，输入 `/provider add`，在 **API** 选择 `3`（Anthropic Messages），确认地址为 `https://api.deepseek.com/anthropic`。保存后重新启动仍用 Messages。要改用其他接口，输入 `/provider edit <提供商ID>`，选择 `1`（Responses）或 `2`（Chat Completions），地址改为 `https://api.deepseek.com`。

以前保存的官方连接没有指定协议时，升级后自动使用 Responses；明确选过 Chat Completions 的保持不变。

切换网关前检查 `DEEPSEEK_BASE_URL`，它也可能覆盖已保存连接的地址。见[模型与提供商](./providers.md#启动参数)。
