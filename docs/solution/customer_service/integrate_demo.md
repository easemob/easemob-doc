# 基于 Demo 集成客服

## 实施步骤

### 1. 确认实施顺序

应按以下顺序实施，后续步骤依赖前序步骤的结果：

1. **账号与 Token**（[账号与鉴权](/solution/customer_service/setup_and_access.html#_3-准备账号与鉴权)）：User Token 是三个客户端完成登录及后续操作的前提。
2. **会话载体**（[会话即群组](/solution/customer_service/integrate_demo.html#_3-建立群组会话)）：先验证群组创建与查询，再实现会话逻辑。
3. **消息通道**（[消息与会话呈现](/solution/customer_service/implement_messages.html#消息与会话呈现)）：先验证“访客发送消息、机器人回复消息”的流程，确认 `chatType` 与 `to` 没写错。
4. **回调接入**（[AI 优先接待](/solution/customer_service/ai_reception.html#接入发送后回调与-ai-编排)）：回调接入需要同时满足公网地址可达、验签正确和幂等处理生效三个条件。
5. **AI 编排**（[AI 优先接待](/solution/customer_service/ai_reception.html#接入发送后回调与-ai-编排)）：在回调能稳定触发后再接 AI，以区分回调未送达和 AI 未响应的问题。
6. **转人工**（[平滑转人工](/solution/customer_service/handoff_to_agent.html#触发转接、分配坐席与冻结-ai)）：先实现状态机，再实现分配策略。
7. **收尾与落库**（[会话收尾与满意度](/solution/customer_service/session_lifecycle.html#结束顺序、评价与归档)）：在状态机稳定后实现。
8. **推送与增值服务**（[推送与离线触达](/solution/customer_service/offline_and_recovery.html#推送与离线触达) 和 [开通即用](/solution/customer_service/implement_messages.html#可选增值能力)）：不影响主流程，可并行实施。

**应先验证消息与回调流程，再开发访客端界面。** 回调未接通时，无法完成 AI 应答流程。

各步骤的接口链接见对应小节与 [API 速查（按端分组）](/solution/customer_service/api_reference.html#api-速查-按端分组)。

### 2. 确认 Demo 改造要点

路线结论见 [接入方式与路线选择](/solution/customer_service/overview.html#选择接入方式)（默认选择路线 A）。**路线 B 的完整实现不在本文范围**，本节只保留改造点对照，用于判断工作量：

| 改造点 | 路线 A：基于 Demo 二次开发 | 路线 B：自研中台 |
| --- | --- | --- |
| 账号 | 复用 Demo 的账号表，补“访客/坐席/机器人”角色字段 | 自建三张表，自行定义角色与技能组 |
| 建群 | 复用建群服务，改群名规则与 `custom` 业务标记 | 自写建群编排，含重试与补偿 |
| 回调 | 复用回调控制器，重点改验签与幂等实现 | 自写回调网关 |
| AI 编排 | 替换提示词与知识库接入，保留主备网关骨架 | 从零实现 |
| 分配 | 改策略实现类（平均/熟客/指定） | 从零实现 |
| 收尾 | 补“先评价后解散”的顺序 | 从零实现 |
| 品牌与文案 | 改三端的标题、欢迎语、满意度文案 | 无 |

路线 B 还需要实现与 Demo 同等的状态一致性约束。Demo 使用 MySQL 与 Redis 双写；缺少相应约束会导致多实例下 AI 与人工同时回复。

### 3. 建立群组会话

每个客服会话对应一个私有群组。人工接管时需要将坐席加入现有会话，因此使用可添加成员的群组，而非单聊或聊天室。

#### 配置群组参数

以下建议与创建群组接口的字段逐项对应：

| 字段 | 建议值 | 说明 |
| --- | --- | --- |
| `public` | `false` | 私有群不可被搜索，防止无关用户加入会话；此字段必填 |
| `owner` | AI 机器人账号 | 群主恒为机器人，转人工不需要转让群主 |
| `members` | 只有访客 | 坐席后续按需加入，不预先占用成员名额 |
| `maxusers` | 20 | 一客一群，成员数量较少；默认值 200 也可用 |
| `allowinvites` | `true` | 允许私有群成员邀请其他用户，便于坐席邀请助手加入群组 |
| `invite_need_confirm` | `false` | 官方默认 `true`；本方案关闭二次确认，避免阻塞人工接管 |
| `custom` | `{"scene":"cs","sessionId":"..."}` | 群组携带业务标记，便于在回调处理中查询对应会话；不超过 8 KB |

群名使用 `cs-{sessionId}`，不使用访客昵称。群名会显示在成员的多端列表与日志中，**不得包含个人身份信息（PII）**。

```java
@Service
public class SessionGroupService {

    private final RestTemplate rest;
    private final EasemobAuthService auth;
    private final EasemobProperties props;

    /** 建群：返回 groupId。失败按 5xx / 网络异常重试，400 类错误不要重试 */
    public String createSessionGroup(String sessionId, String visitorId, String botId) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("groupname", "cs-" + sessionId);
        body.put("description", "customer service session");
        body.put("public", false);
        body.put("owner", botId);
        body.put("members", List.of(visitorId));
        body.put("maxusers", 20);
        body.put("allowinvites", true);
        body.put("invite_need_confirm", false);
        body.put("custom", "{\"scene\":\"cs\",\"sessionId\":\"" + sessionId + "\"}");

        ResponseEntity<Map> resp = rest.postForEntity(
                props.getRestHost() + "/" + props.getOrgName() + "/" + props.getAppName() + "/chatgroups",
                new HttpEntity<>(body, bearer(auth.appToken())), Map.class);

        Map<?, ?> data = resp.getBody();
        Map<?, ?> result = (Map<?, ?>) (data == null ? null : data.get("data"));
        if (result == null || result.get("groupid") == null) {
            throw new IllegalStateException("建群失败：" + resp.getStatusCode());
        }
        return String.valueOf(result.get("groupid"));
    }
}
```

#### 幂等

`sessionId` 是唯一键。同一访客重复点击“在线咨询”时，先查询会话表；如果存在未结束的会话，则返回原 `groupId`，不新建群组。否则一个访客会拥有多个群，坐席看到的会话列表会重复。

:::tip
请参见 [环信官方文档站的服务端创建群组文档](/document/server-side/group_create.html) 的 [“请求 body 参数”](/document/server-side/group_create.html#请求-body-参数) 和 [“功能说明”](/document/server-side/group_create.html#功能说明) 两节。
:::

## 下一步

- [AI 优先接待](/solution/customer_service/ai_reception.html)
- [平滑转人工](/solution/customer_service/handoff_to_agent.html)
- [会话收尾与满意度](/solution/customer_service/session_lifecycle.html)
