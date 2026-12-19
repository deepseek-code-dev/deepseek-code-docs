# 模型提示

有些模型会反复犯同样的小错，例如一次只执行一条命令、在压缩文件里直接搜索。模型提示（`model_tips`）是一段固定的工作建议，**只发给名单里的模型**，放在会话的第一条消息中。其他模型收不到，也不多占上下文。

默认开启，名单里有 `deepseek-v4.1`。

## 查看和修改

在会话中输入：

| 命令 | 作用 |
| --- | --- |
| `/model-tips` | 显示开关和名单 |
| `/model-tips on`、`/model-tips off` | 开启或关闭 |
| `/model-tips add glm-5.2` | 加入一个模型 |
| `/model-tips remove glm-5.2` | 移除一个模型 |

也可以用 `dcl config set model_tips.enabled false` 关闭，或用 `dcl config set model_tips.models deepseek-v4.1,glm-5.2` 一次写好整个名单。设置对这个数据目录下的所有会话有效。

名单按模型 ID 的**开头**匹配，不看平台和大小写：`deepseek-v4.1` 包含 `opencode-go::deepseek-v4.1-flash`。

会话中途修改后，第一条消息的内容会变，下一次请求无法使用已有的提示缓存，只影响这一次。

## 提示的内容

- 互不依赖的步骤放在同一次回复里完成。
- `grep`、`diff` 退出码为 1 表示没有匹配或有差异，不是执行失败。
- 搜索前先看文件类型，`.gz` 文件用 `zcat` 或 `zgrep`。
- `sftp -b` 和 `BatchMode` 不会询问密码，密码登录的主机使用 [SSH 工具](./ssh.md)。
- 需要的工具在开始时一起加载，不加载用不到的工具。
- 报告完成前检查实际结果，不只看退出码。
