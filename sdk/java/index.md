# Java SDK 概览

Java SDK（`agent-cli-sdk`）让 Java 程序直接驱动 `dcl`：在自己的服务里发起任务、读取流式结果、审批工具调用，并把 JVM 里的方法作为工具提供给 Agent。

SDK 通过子进程启动 CLI，在标准输入输出上使用 [stream-json 控制协议](/cli/sdk)通信，因此：

- SDK 本身支持 Java 8 及以上版本，无第三方运行时依赖；仍需单独安装 CLI。
- `dcl` 负责会话和工具执行。注册的审批回调、Hook 和进程内 MCP 工具在 JVM 里运行。换用其他 CLI 时要核对其启动参数和控制协议。

## 能做什么

- 一次性查询和长连接会话（多轮对话、排队消息、中断）
- 类型化消息：`SystemMessage`、`AssistantMessage`、`UserMessage`、`ResultMessage`、`StreamEvent`
- 工具权限回调，可以改写工具输入、附带权限规则
- Hook 回调，例如 `PreToolUse`、`PostToolUse`、`UserPromptSubmit`
- 进程内 MCP 服务器：在 JVM 里实现工具
- 子 Agent 定义、结构化输出和部分消息流
- 会话控制：切换模型和权限模式、查询上下文用量、回退文件等

## 安装

先[安装 dcl](/cli/install) 并[配置模型提供商](/cli/providers)。在 [SDK 源码仓库](https://github.com/litongjava/deepseek-code-java-sdk)根目录执行 `mvn clean install -DskipTests -Dgpg.skip` 安装到本地 Maven 仓库。然后在应用的 POM 中添加依赖，把 `agent.sdk.version` 属性设为所安装的版本：

```xml
<dependency>
  <groupId>nexus.io</groupId>
  <artifactId>agent-cli-sdk</artifactId>
  <version>${agent.sdk.version}</version>
</dependency>
```

## 第一个程序

```java
import java.io.File;

import nexus.io.agent.sdk.Agent;
import nexus.io.agent.sdk.AgentOptions;
import nexus.io.agent.sdk.PermissionMode;
import nexus.io.agent.sdk.message.AssistantMessage;
import nexus.io.agent.sdk.message.ResultMessage;

public class QuickStart {
  public static void main(String[] args) {
    AgentOptions options = new AgentOptions()
        .cliPath("dcl")
        .cwd(new File("."))
        .permissionMode(PermissionMode.DEFAULT)
        .allowedTools("Read", "Grep", "Glob");

    ResultMessage result = Agent.query("总结 README.md 的内容", options, message -> {
      if (message instanceof AssistantMessage) {
        System.out.print(((AssistantMessage) message).getText());
      }
    });
    System.out.println();
    if (result.isError()) {
      System.err.println(result.getError());
      return;
    }
    System.out.println("模型请求次数: " + result.getNumRequests());
  }
}
```

`cliPath` 也可以省略，改用 JVM 环境变量 `AGENT_CLI_PATH` 指定 CLI 路径。两者都没有时会抛出 `AgentException`。示例边收边打印回复，因此不再重复打印 `getResult()`。`allowedTools` 是预先允许的规则，不是限制可用工具的白名单。

## 选择提供商与模型

CLI 可以同时保存多个提供商。用 `provider(...)` 指定提供商，用 `model(...)` 指定模型；只写模型 ID 而它在多个提供商下都存在时，CLI 会报 `Model exists in several providers`。也可以写成 `model("provider::model")`。

```java
AgentOptions options = new AgentOptions()
    .cliPath("dcl")
    .provider("opencode-go")
    .model("deepseek-v4.1-flash");
```

先用 `/provider add opencode-go` 或首次引导保存预设。各协议对应的模型示例见[接入 OpenCode Go](/cli/opencode-go)。每次只选一个模型，多次调用 `model()` 会覆盖前一个值。

如果提供商配置引用 `OPENCODE_API_KEY`，在启动 JVM 前设置该变量，子进程会继承。也可以用 `env("OPENCODE_API_KEY", key)` 覆盖子进程环境；值会保留在 `AgentOptions` 的环境变量表中，不要记录或公开这个对象。

## 接下来

- [查询与多轮会话](./sessions)
- [工具权限与 Hook](./permissions-hooks)
- [进程内工具与子 Agent](./tools-agents)
- [会话控制与选项](./control)
- [测试与示例应用](./testing)
