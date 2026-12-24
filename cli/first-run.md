# 首次启动与内置提供商

在项目目录的交互终端运行 `dcl`。没有可用的模型配置时，按提示选择提供商、提供密钥、选择模型。**连接测试会向提供商发送真实请求，可能计费**。脚本和 CI 请先[配置模型](./providers.md#启动参数)，不要等候引导。

## 已经设置了 DEEPSEEK_API_KEY

全新配置下，启动终端已有非空的 `DEEPSEEK_API_KEY` 时，dcl 可直接使用 `deepseek-flash`，不出现引导。它不会强制覆盖已保存的默认模型。见[接入 DeepSeek](./deepseek.md)。

## 引导流程

```text
Welcome to DeepSeek Code! Connect a model provider to get started.

Choose a provider:
   1. OpenCode Go (recommended)
   2. OpenCode Zen
   3. DeepSeek
   4. Anthropic Claude
   5. OpenAI
   6. MoArk
   7. Moonshot Kimi (China)
   8. Zhipu GLM Coding Plan (China)
   9. MiniMax (China)
  10. Alibaba Qwen Token Plan (China)
  11. OpenRouter
  12. Another OpenAI- or Anthropic-compatible endpoint
Number or saved provider ID [1]:
```

1. **选择提供商**：直接回车选择 OpenCode Go；输入编号选择其他提供商（例如 `3` 选择 DeepSeek）。已经保存过的提供商会列在下方，输入它的 ID 即可使用。
2. **提供 API Key**：
   - 如果对应的环境变量已经设置（例如 `MOONSHOT_API_KEY`），直接使用，不需要粘贴；
   - 否则可在隐藏输入中粘贴。Key 会以明文写入[数据目录](./data-directory.md)的 `config/config.json`，请检查文件权限；
   - 也可以直接回车，按提示自行设置环境变量后重新启动。
3. **选择模型**：有多个模型时，`Choose the model to use` 列表中按 `Enter` 确认，`Esc` 会选第一个，不是取消。模型较多时可以输入关键字筛选。
4. **保存并检查**：预设先替换同 ID 的配置、设为默认提供商，再用所选模型检查连接。成功后保存默认模型并进入会话。失败不回滚提供商；粘贴的 Key 可重新输入，环境变量有误时按提示修改或取消设置后重新启动。

## 内置提供商

| 提供商（预设 ID） | 预设中的模型 | API Key 环境变量 |
|---|---|---|
| OpenCode Go（`opencode-go`） | 默认推荐，Go 套餐的全部模型，按模型使用三种协议 | `OPENCODE_API_KEY` |
| OpenCode Zen（`opencode-zen`） | Zen 的全部对话模型，按模型使用四种协议 | `OPENCODE_API_KEY` |
| DeepSeek（`deepseek`） | deepseek-flash、deepseek-v4-pro | `DEEPSEEK_API_KEY` |
| Anthropic Claude（`anthropic`） | claude-sonnet-4-5、claude-opus-4-6、claude-haiku-4-5 | `ANTHROPIC_API_KEY` |
| OpenAI（`openai`） | gpt-5.1、gpt-5-mini、gpt-4.1 | `OPENAI_API_KEY` |
| MoArk（`moark`） | GLM-5.3 | `MOARK_API_KEY` |
| Moonshot Kimi（`moonshotai-cn`） | kimi-k2.7-code、kimi-k2-thinking | `MOONSHOT_API_KEY` |
| 智谱 GLM Coding Plan（`zai-coding-cn`） | glm-5.1、glm-4.7 | `ZAI_API_KEY` |
| MiniMax（`minimax-cn`） | MiniMax-M3、MiniMax-M2.7 | `MINIMAX_CN_API_KEY` |
| 阿里 Qwen Token Plan（`qwen-token-plan-cn`） | qwen3.6-flash、deepseek-v4-flash、glm-5.1 | `QWEN_TOKEN_PLAN_API_KEY` |
| OpenRouter（`openrouter`） | anthropic/claude-sonnet-4.5、anthropic/claude-opus-4.6 | `OPENROUTER_API_KEY` |

- **配置来源**：除 DeepSeek 外，预设从与 Desktop 共用的目录读取模型。CLI 保存的单次输出上限取目录值与 32,000 的较小值。目录不是账号可用性保证。
- **DeepSeek**：使用官方地址 `https://api.deepseek.com`，默认协议是 OpenAI Responses，见[接入 DeepSeek 模型](./deepseek.md)。
- **OpenCode Go 与 Zen**：两个服务的地址和模型列表不同，模型和地址都来自内置目录，详见[接入 OpenCode Go 与 Zen](./opencode-go.md)。
- **其他接口**：选择最后一项，进入[`/provider add` 向导](./providers.md)，按编号选择协议，填写地址和凭据，再从接口返回的模型列表中选择要用的模型。

## 之后修改

- 新增或切换提供商：[模型与提供商](./providers.md)；
- 查看当前使用的提供商：[`/status`](./status.md)；
- 测试连通性：`/test`。
