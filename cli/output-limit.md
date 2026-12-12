# 输出上限与自动续写

`max_tokens` 限制模型一次回复最多输出多少 token，不是[上下文窗口](./context-and-cost.md)的大小。DeepSeek 等模型的思考也可能计入输出。达到上限时，dcl 会尝试续写。

## 默认上限

下表适用于 CLI 为临时连接等新建模型模板时的默认值，按模型 ID 判断，不是服务端上限。

| 模型 ID（忽略大小写） | 模板上限 |
|---|---|
| 以 `deepseek` 开头 | 32000 tokens |
| 含 `claude` 和 `opus-4-6` | 64000 tokens |
| 含 `claude-3-opus` 或 `claude-3-haiku` | 4096 tokens |
| 含 `claude-3-sonnet` 或含 `claude` 且有 `3-5-sonnet`、`3-5-haiku` 之一 | 8192 tokens |
| 其他含 `claude` 的 ID | 32000 tokens |
| 其他模型 | 8192 tokens |

已保存的模型优先用自身 `max_tokens`。内置预设采用目录声明的输出上限时最多取 32000；缺少已保存值而能从目录补齐时也按此上限补值。手工指定的上限不受这个目录取值规则限制，但超过接口支持范围仍会报错。

只为这次启动覆盖当前模型，例如：

```bash
dcl --max-tokens 64000
```

要持久修改，`dcl config set max_tokens 64000` 只更新 `cli` 提供商下的**所有模型**，不是任意当前模型。其他连接请在[提供商面板](./providers.md#切换与管理提供商-provider-面板)确认模型时用 `Ctrl+O` 调整最大输出。

CLI 组装本轮首个请求时，如果已知窗口放不下全部输出预算，但还剩至少 4096 tokens，dcl 会把本次上限缩到剩余空间。若设定的上限本来就低于 4096，只需为它留足空间。仍不足时，符合条件的会话可以先[压缩旧历史](./context-and-cost.md#长任务中的自动处理)。若发送前仍报超限，试用 `/compact`、缩短新输入或降低输出预算。

## 被截断时会发生什么

1. **不执行被截断的工具调用**：工具调用的参数不完整，执行它可能写出半个文件，所以直接跳过，并显示为失败：`Not run: the response reached the output token limit before this call was complete.`
2. **自动续写**：dcl 保留已经输出的文字，告诉模型"输出被截断了，被截断的工具调用没有执行，请从中断处继续，大文件分几次写"，然后让它接着回答。界面上会显示：

   ```text
   Output reached the 32000-token limit; asking the model to continue (1/3).
   ```

3. **最多续写 3 次**：仍然被截断时，这一轮才结束，并提示：

   ```text
   The response was cut off at the output token limit even after automatic continuations;
   send a follow-up to continue or raise the limit with --max-tokens.
   ```

   这时发送一条"继续"之类的消息，或者用更高的 `--max-tokens` 重新启动。

续写是额外的模型请求，可能增加用量。若是摘要本身被截断，处理方式不同，见[文字摘要与分段压缩](./context-and-cost.md#其他协议的超长上下文摘要)。
