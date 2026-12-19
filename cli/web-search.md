# 联网搜索与深度研究

模型用 `WebSearch` 找网址，用 [WebFetch](./web-fetch.md) 直接读取网页，也能把长文交给 `web-fetch` 子代理。`/deep-research` 在此基础上做多角度的联网研究，并核实结论。

## 配置联网搜索

如果会话使用 Gemini 协议，自动搜索会沿用当前提供商的地址和认证，无需另外填写搜索密钥。通过 Antigravity 代理时，可以[单独指定搜索模型](#antigravity-search)，不改变对话模型。

`WebSearch` 支持独立配置搜索服务（支持 **DeepSeek**、**OpenAI** 和 **Anthropic**，也支持自定义 HTTP(S) 网关），和 Desktop 的"系统设置 → 联网搜索"共用同一份配置。若 `base_url`、`model` 或 `api_key` 任一缺失，交互式 `dcl` 启动横幅下方会显示一条 `System Reminder` 提示运行 `/search-config`，Desktop 顶部也会显示可关闭的 `System Reminder` 横幅并提供直达设置页的 `Configure` 按钮。

### 交互式向导（推荐）

在会话中运行 `/search-config` 或 `/config search`（也可在 `/config` 面板的 `Config` 页选择 `Web search`），按三步向导完成配置：

1. **选择提供商或直接输入 URL**：可选择 `1. DeepSeek`、`2. OpenAI`、`3. Anthropic`、`4. Custom URL`，或直接粘贴 `http(s)://` 地址（不区分协议大小写）；回车保留当前项。
2. **输入 API Key**：隐藏输入；回车保留当前密钥，输入 `clear` 清除。
3. **选择模型**：按所选提供商提供常用模型预设，也可输入任意自定义模型 ID；回车保留默认/当前模型。

也支持一行快捷命令：

```text
/config search provider deepseek
/config search base_url https://api.deepseek.com/anthropic/v1
/config search model deepseek-flash
/config search clear
```

### 命令行配置

```bash
dcl config set search.provider deepseek   # 可选：deepseek | openai | anthropic
# 以下两项可选，DeepSeek 默认值如下
dcl config set search.base_url https://api.deepseek.com/anthropic/v1
dcl config set search.model deepseek-flash
```

- 配置保存在[数据目录](./data-directory.md)的 `config/config.json` 中（`deepseek_search`），`dcl config show` 显示时密钥会被隐藏。未设置 `provider` 的旧配置按端点自动识别（`api.openai.com` → OpenAI、`api.anthropic.com` → Anthropic，其余保持 DeepSeek 路由），完全向后兼容。
- 搜索密钥建议在向导里隐藏输入。也支持 `/config search api_key` 或 `dcl config set search.api_key` 后跟值，但可能留在历史记录中。
- 自动策略先识别 Gemini 协议，再按模型名或提供商判断是否使用 DeepSeek 搜索。显式选择 DeepSeek 原生搜索，或自动识别为 DeepSeek（模型名含 `deepseek`、内置提供商为 DeepSeek 或端点主机为 `api.deepseek.com`）时，优先使用独立配置。若未选独立提供商、未填密钥且地址和模型都保持默认，则沿用当前对话的提供商和认证发起 DeepSeek 原生搜索。只填写部分独立配置并不会自动补用对话密钥。
- 其他原生搜索策略使用当前提供商；`public` 使用公开搜索适配器，`disabled` 拒绝搜索。缺少认证或上游不支持时，请按返回的错误检查，空结果不是搜索成功的证据。
- 每次搜索时实时读取配置，修改后不需要重启。搜索请求只包含查询词，不包含对话内容。
- 不同提供商按各自原生搜索协议发送请求：DeepSeek 与 Anthropic 走 Messages API（`web_search_20250305`），OpenAI 走 Responses API（`web_search`）；兼容代理需要完整支持相应的原生搜索请求与结果。

### Gemini 与 Antigravity 搜索模型 {#antigravity-search}

当搜索策略为自动、会话协议为 `google-generative-ai` 时，普通 Gemini 端点使用对话模型搜索。若提供商的 API 地址以 `/tools/antigravity-cli/v1beta` 结尾，`WebSearch` 默认改用 `gemini-3.1-flash-lite` 搜索，再把来源和引用片段交给原对话模型。即使对话模型名含 `deepseek`，也按此规则处理。

要更换 Antigravity 的搜索模型，请选择当前账号可用且支持 Google 搜索的模型。例如：

```bash
dcl config set search.antigravity_model gemini-4-neon-xhigh
```

会话内可用 `/search-config antigravity_model gemini-4-neon-xhigh`。设置从下一次搜索生效，与独立搜索服务的 `search.model` 互不影响。要恢复默认值，运行 `/search-config antigravity_model clear` 或：

```bash
dcl config set search.antigravity_model clear
```

如果对话正常但搜索返回 404，检查代理是否支持非流式 `POST …/models/{模型名}:generateContent`，并确认账号有权使用该搜索模型。请求应包含 `tools: [{"googleSearch": {}}]`。响应中的 `groundingMetadata.groundingChunks` 提供网页来源，`groundingSupports` 将引用片段对应到来源。只有回答正文、没有可用网页来源时，`WebSearch` 会报告失败。

## 通过代理使用原生搜索

Responses 搜索使用消息数组形式的 `input`，携带 `web_search` 工具和来源引用选项，可用于 Codex 原生入口。模型能够对话与代理完整支持搜索是两个独立条件。

代理将上游 SSE 转为普通 JSON 时，需要保留 `response.output_item.done` 中的搜索结果和引用；有些响应的最后一个 `response.completed` 事件不再重复这些项目。正常结果应包含已完成的 `web_search_call` 和结构化来源。只有 HTTP 200 或搜索次数统计，不能作为已取得来源的依据。

遇到 HTTP 400 时可查看代理的具体错误。例如 `Input must be a list` 表示输入需要消息数组，不能据此判断模型不支持搜索。若响应成功但没有来源，应继续检查代理的结果聚合。

## WebSearch

单个词组用 `query`，多个用 [`queries`](#多个搜索词组)。`allowed_domains` 只保留指定域名，`blocked_domains` 排除指定域名，均包含子域。终端里显示为：

```text
● Web Search("rust 2024 edition")
```

除标题、网址和摘录外，搜索服务自己写的总结也会交给模型（每个词组最多 6,000 字），并注明重要事实要打开来源核对。公共搜索没有这段总结。

模型回答后会在末尾列出 `Sources:` 来源链接。

<a id="webfetch"></a>

网页读取请参见 [WebFetch 使用说明](./web-fetch.md)。

## /deep-research

```text
/skills state deep-research user-only
/deep-research Rust 2024 edition 有哪些不兼容的变化？
```

`/deep-research` 是内置的研究工作流，只在你明确调用时运行：

1. 把问题拆成 3–6 个研究角度；
2. 每个角度由子代理并行搜索，筛选最多 15 个来源，读取网页并摘录证据；
3. 最多核实 25 条结论，每条由 3 个子代理对照原文投票，引用的原文必须能在来源中找到；
4. 汇总成报告：摘要、每条发现的可信度和来源、注意事项、未解决的问题，以及来源数、重复 URL、失败的子任务等统计。

- 研究代理读取公网网页不逐个询问；显式拒绝、本地地址和[明文 HTTP 授权](./web-fetch.md#明文-http-的四档授权)仍适用。
- 需要有可用的[联网搜索](#配置联网搜索)；搜索不可用时先检查当前策略和认证。
- 核实投票基于抓取到的证据，不能保证结论绝对正确，报告里也会注明这一点。

## 多个搜索词组

`query` 沿用原有结果格式。要在一次工具调用中搜索多个词组，改用 `queries`：

```json
{"queries":["Rust release notes","Cargo release notes"],"allowed_domains":["rust-lang.org"]}
```

`query` 和 `queries` 二选一。`queries` 接受 1–5 个词组，每个 2–2,000 个字符，不能全为空白。`allowed_domains` 和 `blocked_domains` 对每个词组都生效。批量时，八条结果的上限是**每个词组**，不是整批；最多四个搜索同时进行。

输出按输入顺序分组（`Query: …`），而非按请求完成顺序。同一个 URL 只列在首次出现的位置，末尾的 `Duplicate URLs dropped: N` 给出丢弃条数。某个词组失败时，该组显示错误，其他组仍可返回结果。单个 `query` 不加分组或去重计数。
