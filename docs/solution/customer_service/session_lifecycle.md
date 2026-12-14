# 会话收尾与满意度

## 结束顺序、评价与归档

会话结束时应**先收集评价，再解散群组**。群组解散后无法再向该群发送评价提示。

| 步骤 | 动作 | 执行方 |
| --- | --- | --- |
| 1 | 坐席点“结束会话”或访客主动结束 | 客户端 |
| 2 | 状态置 `CLOSED`，记录结束原因 | 中台 |
| 3 | 用机器人账号发一条满意度文本 + 打开评价页 | 中台 |
| 4 | 访客提交评分（HTTP，不走 IM） | 访客端 |
| 5 | 解散群 | 中台 |
| 6 | 归档消息、更新坐席负载、写质检抽样 | 中台定时任务 |

```java
public void closeSession(String sessionId, CloseReason reason) {
    Session s = sessionRepo.require(sessionId);
    stateStore.transit(sessionId, s.state(), CsState.CLOSED, reason); // 非法流转直接抛错

    // 1. 先发评价提示（机器人发文本），再给自己留 30 秒窗口
    messageService.sendText(s.botId(), s.groupId(),
            "本次服务已结束，请为坐席评分（1-5 分），感谢反馈。");

    // 2. 延迟解散：给评价留时间窗，定时任务兜底
    dissolveScheduler.schedule(s.groupId(), Duration.ofSeconds(30));
}
```

评价评分属于结构化数据，应通过客服中台 HTTP 接口提交，不写入 IM 群消息。HTTP 提交可在弱网下重试，也不依赖群组是否已解散。

### 群组解散后的消息保留规则

群组解散后服务端群信息与群会话不存在，但 **群消息仍然存在**（受消息存储时间影响），客户端仍可拉取该群的漫游消息。这些消息可用于审计与质检，但不属于永久存档，存储时长以控制台配置为准。

:::tip

请参见环信官方文档站的以下文档：

- [服务端解散群组文档](/document/server-side/group_delete.html) 的 [“功能说明”](/document/server-side/group_delete.html#功能说明) 和 [“请求 URL”](/document/server-side/group_delete.html#请求-url) 两节。
- [产品相关限制文档](/product/limitation.html) 的 [“消息存储”](/product/limitation.html#消息存储) 一节。

:::

## 下一步

- [状态与异常处理](/solution/customer_service/offline_and_recovery.html)
- [API、结束原因与限制](/solution/customer_service/api_reference.html)
