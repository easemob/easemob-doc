# 平滑转人工

## 触发转接、分配坐席与冻结 AI

转人工流程包含**四类触发条件、坐席分配和 AI 应答冻结**。缺少任一环节都可能导致转接后无人接待，或人工接管后 AI 继续回复。

### 触发条件

满足以下任一条件即触发转人工：

| 触发 | 判定方式 | 建议阈值 |
| --- | --- | --- |
| 访客主动要求 | 按钮，或文本命中转人工词表（“转人工”“人工客服”“找真人”） | 词表可在控制台维护 |
| AI 连续答不上 | 连续低置信回答或兜底话术 | 连续 2 次 |
| AI 服务异常 | 网关全厂家失败 / 超时 | 1 次 |
| 访客情绪或敏感词 | 命中审核规则、出现投诉词 | 命中即转 |

### 分配策略

按技能组从以下三种策略中选择，不应为所有技能组仅配置同一种策略：

| 策略 | 实现要点 | 适用 |
| --- | --- | --- |
| 平均分配 | 在线坐席按当前负载排序，取负载最小者，同分按接待时间最早 | 通用售后 |
| 熟客优先 | Redis 记 `访客 → 上次坐席`，该坐席在线且未满负荷则优先 | 客单价高、需连续跟进 |
| 指定坐席 | 访客指定工号，或按技能组指定 | VIP、专属顾问 |

```java
@Service
public class AgentAssignService {

    private final AgentPresenceRepository presence;  // 在线状态 + 当前会话数
    private final StringRedisTemplate redis;
    private final int maxConcurrent;                 // 单坐席并发上限，建议 5

    public Optional<String> assign(String visitorId, String skillGroup, Strategy strategy) {
        return switch (strategy) {
            case STICKY -> sticky(visitorId, skillGroup);
            case DESIGNATED -> designated(visitorId, skillGroup);
            case ROUND_ROBIN -> leastLoaded(skillGroup);
        };
    }

    /** 熟客优先：命中上次坐席，且在线、未满负荷、技能组匹配 */
    private Optional<String> sticky(String visitorId, String skillGroup) {
        String last = redis.opsForValue().get("cs:visitor:agent:" + visitorId);
        if (last == null) return leastLoaded(skillGroup);
        return presence.isAvailable(last, skillGroup, maxConcurrent)
                ? Optional.of(last) : leastLoaded(skillGroup);
    }

    /** 平均分配：取活跃会话数最少的在线坐席 */
    private Optional<String> leastLoaded(String skillGroup) {
        return presence.onlineAgents(skillGroup).stream()
                .filter(a -> a.activeSessions() < maxConcurrent)
                .min(Comparator.comparingInt(AgentInfo::activeSessions)
                        .thenComparing(AgentInfo::lastAssignedAt))
                .map(AgentInfo::agentId);
    }
}
```

### 坐席入群

用批量加成员接口，一次最多 100 个用户。返回 403 `forbidden_op` 的条件是“**本次提交的用户全部已在群**”；若只有部分已在群，接口会添加其余用户并在 `data.newmembers` 中返回，不报错。因此不应因“已在群”的 403 响应重复重试。`need_notify` 默认 `true`；本方案会由机器人另发“坐席已接入”文本，因此添加成员时应显式传入 `false`，避免同一动作出现两条提示：

```java
public void pullAgentIntoGroup(String groupId, String agentId) {
    Map<String, Object> body = Map.of("usernames", List.of(agentId));
    // 由机器人发“坐席已接入”，关闭 IM 系统通知
    rest.postForEntity(
        props.getRestHost() + "/" + props.getOrgName() + "/" + props.getAppName()
            + "/chatgroups/" + groupId + "/users?need_notify=false",
        new HttpEntity<>(body, bearer(auth.appToken())), Map.class);
}
```

### 状态冻结

转人工成功的同一事务里，把会话状态从 `AI_SERVING` 改为 `HUMAN_SERVING`；AI 每次发送前都查这个状态。

### 排队

没有可用坐席时，将会话加入 Redis 队列，每 30 秒推一次位次（用机器人账号发一条文本，例如“当前排在第 3 位，预计等待 2 分钟”）。排队超过 3 分钟仍无坐席，转留言工单并发起离线推送，以避免访客持续等待。

### 坐席会话列表、接待上限与可用状态

会话列表按“排队中优先、等待时长倒序”排列；配置每位坐席的同时接待上限；坐席离开工位时自动设为不可分配，避免会话被分配给未在岗的坐席。

:::tip
请参见 [环信官方文档站的服务端批量添加群组成员文档](/document/server-side/group_members_add_batch.html) 的 [“请求 body 参数”](/document/server-side/group_members_add_batch.html#请求-body-参数) 和 [“错误码”](/document/server-side/group_members_add_batch.html#错误码) 两节。
:::

## 下一步

- [会话收尾与满意度](/solution/customer_service/session_lifecycle.html)
- [状态与异常处理](/solution/customer_service/offline_and_recovery.html)
