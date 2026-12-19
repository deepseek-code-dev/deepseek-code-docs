# 进程内工具与子 Agent

## 进程内 MCP 工具

在 JVM 里实现工具，不需要单独部署 MCP 服务。Agent 以 `mcp__<server>__<tool>` 的名称调用，工具可以直接使用应用里的对象和连接。

```java
import java.util.Arrays;

import nexus.io.agent.sdk.Agent;
import nexus.io.agent.sdk.AgentOptions;
import nexus.io.agent.sdk.PermissionMode;
import nexus.io.agent.sdk.json.JsonMaps;
import nexus.io.agent.sdk.mcp.SdkMcpServer;
import nexus.io.agent.sdk.mcp.SdkTool;
import nexus.io.agent.sdk.mcp.ToolResult;
import nexus.io.agent.sdk.message.ResultMessage;

public class InProcessTools {
  public static void main(String[] args) {
    SdkTool weather = new SdkTool("weather", "查询城市天气",
        JsonMaps.of("type", "object",
            "properties", JsonMaps.of("city", JsonMaps.of("type", "string")),
            "required", Arrays.asList("city")),
        arguments -> ToolResult.text(arguments.get("city") + "：晴，22°C"));

    AgentOptions options = new AgentOptions()
        .cliPath("dcl")
        .permissionMode(PermissionMode.DEFAULT)
        .allowedTools("mcp__tools__weather")
        .mcpServer(SdkMcpServer.of("tools", weather));

    ResultMessage result = Agent.query("上海天气怎么样？", options, null);
    System.out.println(result.isError() ? result.getError() : result.getResult());
  }
}
```

示例返回固定天气，不访问外部服务。服务器名不能重复，同一服务器的工具名也不能重复。`ToolResult.text(...)` 返回文本，`ToolResult.error(...)` 主动报告失败。工具抛出的异常会作为 `isError` 结果返回给 Agent，不要把凭据放进异常消息。应用仍应在回调里校验参数和访问权限。

`SystemMessage.getTools()` 返回初始化时的工具名称清单。`TodoRead`、`TodoWrite` 默认常驻；[文件记忆](/cli/memory)通过普通文件工具维护，不要调用旧的 `memory_search`、`memory_ingest`。

按需加载时 `ToolUseBlock.getName()` 为 `ToolLoad`，`getInput().get("names")` 是完整名称数组，例如 `["LSP"]`。`ListDir` 默认不可用，不要把它加入这批请求；名称拼错或不可用会让整批加载失败。新定义从下一次模型请求起生效，见[工具目录与加载](/cli/tools#工具目录与加载)。模型只看到一行确认，SDK 的 `ToolResultBlock.getContentText()` 保留结构化 JSON 文本；按调用 ID 关联结果后读取 `content`、`loaded_tools`、`already_available` 和 `tools`。

## 子 Agent 与结构化输出

`agent` 注册可供委派的子 Agent，不强制主模型一定调用它。`jsonSchema` 约束主回合最终结果；先检查 `isError()`，再读类型为 `Object` 的 `getStructuredOutput()`。

```java
import java.util.Arrays;

import nexus.io.agent.sdk.Agent;
import nexus.io.agent.sdk.AgentDefinition;
import nexus.io.agent.sdk.AgentOptions;
import nexus.io.agent.sdk.json.JsonMaps;
import nexus.io.agent.sdk.message.ResultMessage;

public class Structured {
  public static void main(String[] args) {
    AgentOptions options = new AgentOptions()
        .cliPath("dcl")
        .agent("reviewer", new AgentDefinition("审查代码改动", "你是严格的代码审查员。")
            .tools(Arrays.asList("Read", "Grep")))
        .jsonSchema(JsonMaps.of("type", "object",
            "properties", JsonMaps.of("issues", JsonMaps.of("type", "integer")),
            "required", Arrays.asList("issues")));

    ResultMessage result = Agent.query("审查 src 目录并统计问题数量", options, null);
    System.out.println(result.isError() ? result.getError() : result.getStructuredOutput());
  }
}
```

如果子代理还要向队员分派工作，可以在其定义里设置 `skills`。使用 dcl 时，下面的定义让协调代理在启动时就得到内置技能 `task-template` 的正文，用来写清问题、具体改动、验证方法和报告要求：

```java
AgentDefinition coordinator = new AgentDefinition("向队员分派工作", "为每位队员写明任务和验收条件。")
    .set("skills", Arrays.asList("task-template"));
AgentOptions options = new AgentOptions().cliPath("dcl").agent("coordinator", coordinator);
```

该字段随 `initialize` 的 `agents.coordinator.skills` 发送，预加载作用于这个子代理。要在普通交互会话中也能调用模板，可用 `dcl skills state task-template user` 启用。

`AgentDefinition.tools(...)` 和 `model(...)` 设置工具与模型，`set(...)` 传其他字段，最终由 CLI 校验。dcl 最多接收 100 个定义；每个定义的 `tools` 最多 256 项，`disallowedTools` 和 `skills` 各最多 100 项。`maxRequests` 限制子代理最多请求模型几次，必须大于 0，`mcpServers` 只能引用已配置的名称，不支持内联服务或 `background: true`。子代理不能显式选 `auto`，也不能在非 bypass 会话中自行切到 bypass。
