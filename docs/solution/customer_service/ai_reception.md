# AI 优先接待

## 接入发送后回调与 AI 编排

AI 自动应答由**发送后回调**触发。群消息发送成功后，环信服务器向客服中台发送 POST 请求；客服中台判断该消息是否需要 AI 处理，再决定是否调用 AI 服务。

### 回调验签、幂等与响应顺序

1. **验签**：`security = MD5(callId + Secret + timestamp)`，小写十六进制。
2. **幂等**：以 `msg_id` 为键去重。回调失败后重试一次，重试仍失败则丢弃。**重试可能导致同一条消息重复到达，丢弃可能导致消息未送达**。
3. **及时响应**：先将消息写入数据库并入队，再立即返回 HTTP 200，业务逻辑异步处理。响应体不得超过 1,000 字符；持续超长会在 30 秒内累计达到 90 次，同样可能触发回调规则封禁。

```java
@RestController
@RequestMapping("/api/easemob/callback")
public class MessageCallbackController {

    private final CallbackVerifier verifier;
    private final MessageDedup dedup;          // Redis + DB 唯一索引
    private final SessionStateStore stateStore; // 会话状态 + 群号映射
    private final AiDispatchQueue dispatchQueue;

    /** 环信只认 HTTP 200；返回体保持极简 */
    @PostMapping("/message")
    public Map<String, Object> onMessage(@RequestBody CallbackPayload p) {
        if (!verifier.verify(p.callId(), p.timestamp(), p.security())) {
            return Map.of("ret", 1);           // 验签失败也不抛异常，避免重试风暴
        }
        if (!"chat".equals(p.eventType()) && !"chat_offline".equals(p.eventType())) {
            return Map.of("ret", 0);
        }
        if (!"groupchat".equals(p.chatType()) || !stateStore.isCsGroup(p.groupId())) {
            return Map.of("ret", 0);           // 非本方案的群，直接忽略
        }
        if (!dedup.firstTime(p.msgId())) {
            return Map.of("ret", 0);           // 已处理过，直接放过
        }
        dispatchQueue.submit(new InboundMessage(p.groupId(), p.from(), p.msgId(), extractText(p)));
        return Map.of("ret", 0);
    }

    /** 回调 payload 为 { ext, bodies: [...] }；文本取 bodies 中的 msg */
    private String extractText(CallbackPayload p) {
        Map<?, ?> payload = p.payload();
        Object bodies = payload.get("bodies");
        if (!(bodies instanceof List<?> list)) {
            return "";
        }
        for (Object item : list) {
            if (!(item instanceof Map<?, ?> body) || !"txt".equals(body.get("type"))) {
                continue;
            }
            Object msg = body.get("msg");
            return msg == null ? "" : String.valueOf(msg);
        }
        return "";
    }
}
```

回调 `payload` 的结构是 `{ ext, bodies: [...] }`（见官方“消息发送回调事件”的 `payload` 示例），文本消息取 `bodies` 中 `type` 为 `txt` 的那一项的 `msg`；非文本（图片、语音）取空串并走另一条处理分支，不得将不同消息类型统一转换为字符串。**以下外层字段使用 snake_case 命名**：`chat_type`、`group_id`、`msg_id`；而 `callId`、`eventType`、`securityVersion`、`security` 是 camelCase。Java DTO 需用 `@JsonProperty` 逐个映射，否则 `p.chatType()`、`p.groupId()`、`p.msgId()` 取到的都是 `null`。

:::tip

请参见环信官方文档站的以下文档：

- [发送后回调文档](/document/server-side/callback_postsending.html) 的 [“回调示例 · 回调请求”](/document/server-side/callback_postsending.html#回调请求) 和 [“回调响应”](/document/server-side/callback_postsending.html#回调响应) 两节。
- [消息发送回调事件文档](/document/server-side/callback_message_send.html) 的 [“公共参数”](/document/server-side/callback_message_send.html#公共参数) 和 [“发送单聊消息 · 文本和透传消息”](/document/server-side/callback_message_send.html#文本和透传消息) 两节。

:::

### 回调与客户端消息入库的双通道机制

回调 99.95% 在 30 秒内送达，但极端情况下会重试后丢弃。Demo 因此保留第二条通道——**客户端发送成功后调中台的落库接口**（接口形态以仓库代码为准），服务端以同一个 `msg_id` 做幂等。服务端处理先到达的数据；两个通道均收到同一消息时，仅处理一次。客户端消息入库通道可减少等待回调的时间，将 AI 首响时间控制在 3 秒内（建议值，按压测调整）。

### AI 网关与多服务提供商主备切换

通过 SPI 封装 AI 服务提供商，避免在业务代码中使用 `if (vendor == "A")` 分支选择服务：

```java
public interface AiVendor {
    String id();
    int weight();                 // 越小越优先
    boolean healthy();
    AiAnswer ask(AiRequest request) throws AiTimeoutException;
}

@Service
public class AiGateway {

    private final List<AiVendor> vendors;   // 按 weight 升序注入

    public AiAnswer reply(AiRequest request) {
        RuntimeException last = null;
        for (AiVendor v : vendors) {
            if (!v.healthy()) continue;     // 熔断中的厂家直接跳过
            try {
                return v.ask(request);
            } catch (AiTimeoutException e) {
                last = e;                   // 超时立刻切下一家，不要重试同一家
            } catch (RuntimeException e) {
                last = e;
            }
        }
        throw new NoAvailableVendorException("所有 AI 厂家不可用", last);
    }
}
```

**主备切换需要权重排序、健康探测和超时切换**。控制台应为每个服务提供商配置 Key、模型和权重，并提供连通性测试。测试应实际发送一次最小请求，不能仅校验 Key 格式。

:::tip
**边界**：`AiVendor` 的 HTTP 调用按各厂家文档的 OpenAI 兼容协议实现（`POST {baseUrl}/chat/completions`，请求体含 `model` 与 `messages`）。端点、模型名、参数以厂家文档与控制台配置为准，本文不固定指定。Demo 已对接阿里云百炼，并提供 Dify 适配。
:::

### 构建 AI 请求上下文

请求上下文仅包含最近 6 轮对话（按一问一答约 12 条）、系统提示词和当前会话摘要，不包含全部历史记录。一次追问的调用链是：

1. 访客经 SDK 发消息 → 环信服务端触发“发送后回调”→ 业务回调 URL；
2. 中台验签、按 `msg_id` 幂等、确认会话仍处于 `AI_SERVING`，并把这条消息写入会话消息表；
3. 按群号取最近 6 轮消息，和系统提示词、会话摘要一起拼成 AI 请求的 `messages` 数组，调用 AI 厂家的 `POST {baseUrl}/chat/completions`——这一步走业务侧 HTTPS，不经过环信；
4. AI 返回后，中台用 App Token 调 `POST /{org}/{app}/messages/chatgroups`，把答案作为一条群消息发出；
5. 把答案写入消息表并更新会话摘要，供下一轮使用。

**限制类型**：上下文长度受 AI 模型上下文窗口（token）约束，按厂家文档控制；5 KB / 14007 是 **单条 IM 消息体** 的上限，只约束第 4 步发出的答案——答案超长时应分段发送，减少上下文不能解决单条消息超限的问题。**Token 预算计算**：调 AI 前用 tokenizer 估算“系统提示词 + 摘要 + 6 轮”的 token 数，控制在模型窗口的 70% 以内（留出输出空间）；超出预算时从最早一轮开始移除上下文，厂家返回上下文超长错误时截断后重试一次，不得使用原请求重复重试。

### 首响时间预算

以下为建议值，应根据压测结果调整：AI 首包 8 秒、总超时 20 秒；超时即按 [平滑转人工](/solution/customer_service/handoff_to_agent.html#触发转接、分配坐席与冻结-ai) 的失败计数逻辑处理，不得无限等待。

### AI 调用过滤条件

在回调入口执行以下判断，过滤无需调用 AI 的消息：

| 条件 | 处理 |
| --- | --- |
| 会话状态不是 `AI_SERVING` | 直接丢弃，不调 AI |
| 发送方是坐席或机器人 | 直接丢弃，避免自问自答 |
| 消息类型不是文本 | 走图片/语音专用分支（语音可先转文字，见 [语音转文字](/solution/customer_service/implement_messages.html#语音转文字)） |
| 同一 `msg_id` 已处理 | 丢弃 |
| 访客 60 秒内发了 5 条以上 | 合并为一次请求，避免 AI 连发 5 条 |

## 下一步

- [平滑转人工](/solution/customer_service/handoff_to_agent.html)
- [状态与异常处理](/solution/customer_service/offline_and_recovery.html)
