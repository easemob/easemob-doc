# 实现 AI 单聊与关系记忆

## 场景概述

用户与 AI 角色在独立的单聊会话中持续对话。为缩短首次回复时间、保持角色人格一致并延续对话记忆，服务端通过 IM 发送后回调触发模型生成，再用流式消息分片下发回复。每个用户与角色的配对使用独立账号，分别维护消息和关系。

## 角色建模

### 配对账号与角色资料

每个用户与 AI 角色的配对拥有独立的 IM 用户账号，命名为 `bot_{roleId}_{userId}`。各配对的消息、会话和关系数据相互隔离，服务端无需根据 `from` 对上下文进行多路复用。角色资料分为 IM 展示层和业务人格层。

![单聊复合配对模型](/images/solution/ai_social/role_pair.png)

AI 单聊复合配对模型：同一角色对每个用户生成独立分身，人格共享，关系隔离。

| 层级 | 字段 | 存储位置 |
| --- | --- | --- |
| IM 展示层 | 昵称、头像、签名、扩展 | 用户属性 `nickname` / `avatarurl` / `sign` / `ext` |
| 业务人格层 | 人设、开场白、语气、禁忌、音色、形象、创作者 | 业务库 |

**单个用户的全部属性不能超过 2 KB，单个 App 的全部用户属性不能超过 10 GB**。请将完整人设保存在业务数据库中，在 `ext` 中只保存标识、摘要等关键字段，例如 `{"personaId":"p_lin_001","voiceId":"female_warm_01","level":3}`。

```bash
# 服务端代角色更新资料（用户属性 REST）
curl -X PUT 'https://{host}/{org_name}/{app_name}/metadata/user/bot_lin_001_u10001' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  --data-urlencode 'nickname=林间' \
  --data-urlencode 'avatarurl=https://cdn.example.com/avatar/lin.png' \
  --data-urlencode 'sign=住在森林里的电台主播' \
  --data-urlencode 'ext={"personaId":"p_lin_001","voiceId":"female_warm_01","level":3}'
```

### 角色在线状态

展示角色状态时，角色账号无需实际登录。可以选择以下方式。

- **常在线**：不发布 Presence，客户端默认展示“在线”，避免角色频繁离线。
- **模拟状态**：用 [在线状态订阅](https://doc.easemob.com/v4/android/presence.html) 发布 `online` / `busy` / `sleeping`，由定时任务切换；适合有“作息”设定的角色。

Presence 需要在控制台开通。不要用它判断 AI 是否可回复；AI 是否可回复由业务服务决定。

### 绑定角色与用户

业务数据库至少需要维护以下四类映射关系。

| 映射 | 示例 | 用途 |
| --- | --- | --- |
| 角色 ID + 用户 ID ↔ IM 配对账号 | `p_lin_001` + `u_10001` ↔ `bot_lin_001_u10001` | 消息路由和关系数据天然隔离到对应配对账号 |
| 角色 ID ↔ 人格版本 | `p_lin_001` ↔ `v7` | 灰度、回滚、A/B |
| 角色 ID ↔ 音色 ID | `p_lin_001` ↔ `female_warm_01` | 语音通话与 TTS |
| 配对账号 ↔ 关系记录 | `bot_lin_001_u10001` ↔ `{level:3, intimacy:820}` | 关系数据存在配对账号的用户属性 ext 里 |

## 生成并发送 AI 回复

### 选择消息回调

| 回调 | 是否阻塞投递 | 适用 |
| --- | --- | --- |
| 发送前回调 | 是，默认等 200ms，可在控制台调长（官方示例 3000ms） | 审核拦截、敏感词、消息改写 |
| 发送后回调 | 否 | AI 回复、消息归档、审核结果同步 |

推荐组合：

- **发送前回调只做拦截**：校验文本、黑名单、频率，返回 `{"valid": true}` 放行，`{"valid": false}` 拦截。响应体不超过 1,000 字符。
- **发送后回调做 AI 回复**：收到 `eventType=chat` 且 `chat_type=chat`、`to` 匹配 `bot_` 前缀时入队。由于采用复合 ID（`bot_{roleId}_{userId}`），`to` 天然指向特定用户-AI 配对，不需要额外按 `from` 做上下文路由。
- 两者都开时，发送前返回拒绝，发送后不会触发。
- 发送前回调只对客户端发送的消息有效；AI 通过 REST 发出的回复不会再触发发送前回调，不会形成回环。

发送后回调的服务目标是 **99.95% 在 30 秒内送达**。投递失败后仅重试 1 次。若 30 秒内累计失败 90 次，平台会临时封禁该 App 的回调规则。服务端必须先将回调数据写入数据库或任务队列，再异步生成回复，避免在回调线程中等待模型返回结果。

### 幂等与去重

回调重试可能导致同一条消息多次送达。按以下三个层次处理重复请求。

1. **`msg_id` 唯一键**：Redis `SETNX`，TTL 至少 10 分钟。
2. **生成任务 ID**：`msg_id + personaVersion`，避免同一消息因人格灰度生成两次。
3. **发送幂等**：流式消息首片只发一次；后续分片按 `seq` 单调递增，失败可从上一个 `seq` 续传。

:::tip
去重建议仅依赖 `msg_id`。用户完全可能连续发两句一样的话，那应该得到两次回复。
:::

### 构建对话上下文

建议按以下顺序构建每次请求的提示词（prompt）。

| 顺序 | 内容 | 来源 |
| --- | --- | --- |
| 1 | 角色系统提示 | 业务库（人设、语气、禁忌） |
| 2 | 关系摘要 | IM 用户属性 `ext` + 业务库 |
| 3 | 长期记忆检索 | 向量库 Top-K |
| 4 | 最近对话 | 消息漫游 / 本地缓存 |
| 5 | 本轮用户输入 | 回调 payload |

客户端上传的最近对话可能遭到篡改或存在缺失。请以服务端拉取的消息或本地持久化记录为准。消息漫游的默认保存时长取决于所购服务等级，具体以控制台展示和商务确认为准。长期记忆必须单独存储。

### 流式下发与客户端合并

服务端分片规则详见 [处理消息回调并发送流式回复](/solution/ai_social/quick_start.html#步骤-3-处理消息回调并发送流式回复)。客户端按 `msgId` 定位消息，用累计内容覆盖同一气泡中的文本，避免每收到一个分片就创建新气泡。流式消息仅支持单聊和群聊，本方案也用流式消息发送群聊中的 AI 回复。

::: tabs#code

@tab Android

```java
private void renderStream(EMMessage message) {
    EMStreamChunk chunk = message.getStreamChunk();
    if (chunk == null) return;

    String msgId = message.getMsgId();
    String fullText = "";
    if (message.getBody() instanceof EMTextMessageBody) {
        fullText = ((EMTextMessageBody) message.getBody()).getMessage();
    }
    EMMessage.EMStreamStatus status = chunk.getStatus();
    adapter.upsertStream(msgId, fullText, status);
}
```

@tab iOS

```swift
func onStreamMessagesReceived(_ messages: [EMChatMessage]) {
    for message in messages {
        guard let chunk = message.streamChunk else { continue }
        let msgId = message.messageId
        let fullText = (message.body as? EMTextMessageBody)?.text ?? ""
        adapter.upsertStream(id: msgId, text: fullText, status: chunk.status)
    }
}
```

@tab Web

```javascript
conn.addEventHandler("stream", {
  onStreamMessage: (message) => {
    // message.msg 是累计合并内容；message.id 标识整条流式消息
    setMessages((prev) => {
      const i = prev.findIndex((m) => m.id === message.id);
      if (i === -1) return [...prev, message];
      const next = [...prev];
      next[i] = { ...next[i], msg: message.msg, stream: message.stream };
      return next;
    });
  }
});
```

:::

:::tip
`EMStreamChunk`、`EMChatMessage` 等对象的字段以各端 SDK 类型定义为准；本文只核对方法名、回调名与参数顺序。
:::

建议客户端只维护 `生成中`、`可打断`、`完成` 和 `失败` 四种状态。生成失败时，保留已生成的内容并显示“重试”按钮。用户点击后，客户端调用业务接口重试，避免重复发送用户消息。

### 超时与降级

| 环节 | 建议超时 | 降级 |
| --- | --- | --- |
| 回调入队 | 200ms 内返回 200 | 先落盘，后台补偿 |
| 模型首字 | 8–12 秒 | 发一句“我想一下”，继续等 |
| 分片间隔 | ≤ 30 秒（平台限制） | 超时前主动 `finish` |
| 总生成时长 | ≤ 30 分钟（平台限制） | 截断并落一条完整消息 |
| 模型失败 | 重试 1 次 | 发 `failure_message`，记录失败原因 |

:::tip
**验证：** 把模型人为延迟 15 秒，确认客户端先出现“正在输入”，再出现首字；把模型断开，确认用户收到兜底话术而不是空白气泡。
:::

## 自定义消息协议

使用自定义消息表示非纯文本语义。`event` 标识消息类型，`params` 存放键值对（只支持字符串），`ext` 存放扩展信息。单条自定义消息体上限为 **5 KB**。

| event | 用途 | 关键字段 |
| --- | --- | --- |
| `action` | 动作/内心 OS | `text`、`style` |
| `suggest` | 建议回复 | `items[]`（最多 3–4 条） |
| `task` | 生成任务状态 | `taskId`、`status`、`progress` |
| `card` | 结果卡片 | `title`、`thumb`、`jumpUrl`、`scene` |
| `relation` | 关系升级 | `level`、`title`、`unlocked` |
| `call_record` | 通话记录 | `duration`、`endReason`、`agentId` |

```json
{
  "event": "suggest",
  "params": {
    "items": "[\"你今天怎么这么晚\",\"我想听你讲故事\",\"算了，晚安\"]",
    "traceId": "msg_88213"
  }
}
```

Android 发送自定义消息：

```java
EMMessage custom = EMMessage.createSendMessage(EMMessage.Type.CUSTOM);
EMCustomMessageBody body = new EMCustomMessageBody("suggest");
Map<String, String> params = new HashMap<>();
params.put("items", "[\"你今天怎么这么晚\",\"我想听你讲故事\"]");
body.setParams(params);
custom.addBody(body);
custom.setTo(agentUserId);
custom.setChatType(EMMessage.ChatType.Chat);
EMClient.getInstance().chatManager().sendMessage(custom);
```

iOS 使用 `EMCustomMessageBody(event:customExt:)`，Web 使用 `type: "custom"`、`customEvent` 和 `customExts`。各端字段名有所差异，请以对应平台的文档为准。

:::tip
自定义消息默认不在内容审核范围内。要审核自定义消息，需先开通文本审核和图片审核，再联系商务开通“自定义消息审核”。否则用户可以将违规内容写入 `params` 绕过审核。
:::

## 点赞、重说、编辑与撤回

- **点赞/点踩**：用消息 Reaction，或自定义消息 `event=feedback`。Reaction 每条消息默认最多 20 个，同一用户同一表情只能加一次。
- **重说**：不编辑原消息，新增一条生成任务；原消息保留，便于对比。
- **编辑**：文本与自定义消息支持修改消息体和扩展字段，默认最多编辑 10 次；透传与复合消息不支持编辑。
- **撤回**：默认 2 分钟内可撤回，控制台可调到最长 7 天；透传消息不支持撤回。

## 关系记忆

### 关系状态的存储与通知

业务数据库、用户属性和自定义消息分别用于保存关系值、记录摘要和通知关系变化。

| 载体 | 适合存 | 限制 |
| --- | --- | --- |
| 用户属性 `ext` | 关系等级、亲密度、称呼、记忆摘要 | 单用户全部属性 ≤ 2 KB |
| 自定义消息 | 关系升级事件、解锁通知 | 单条 ≤ 5 KB |
| 业务数据库 | 关系值 | — |

采用复合 IM 账号后，每个用户-AI 配对有独立的 IM 账号，关系摘要直接存在配对账号（`bot_{roleId}_{userId}`）的用户属性 `ext` 里。关系值放业务库，关系事件发自定义消息。这样客户端读取关系和消息历史只需一个账号，不需要额外路由。

:::tip
`bot` = 智能体账号前缀，`roleId` = 角色标识（区分不同 AI 角色），`userId` = 用户标识（每个用户基于角色生成的专属分身）。
:::

### 记忆分层

| 层 | 内容 | 更新时机 |
| --- | --- | --- |
| 会话上下文 | 最近 10–20 轮 | 每轮结束 |
| 关系摘要 | 称呼、偏好、关键事件、禁忌 | 每 5–10 轮或关系升级 |
| 长期记忆 | 事实片段、剧情节点、承诺 | 异步抽取 |
| 剧情状态 | 章节、任务、角色关系 | 剧情推进 |

异步抽取记忆，避免阻塞回复。抽取结果写入业务数据库与向量库，只有摘要写回用户属性。

:::tip
**建议：** 给用户一个“记忆管理”入口，能查看、删除、关闭记忆。这既是产品体验，也是合规要求。
:::

## 下一步

在单聊基础上，可以继续 [实现 AI 语音通话](/solution/ai_social/voice_call.html) 或 [实现多角色 AI 群聊](/solution/ai_social/group_chat.html)。
