---
headerDepth: 2
---

# 参考麦位协议

本页给出语聊房的业务协议参考，用于统一 Android、iOS、Web 和 HarmonyOS 的上下麦行为。`POST /seat/assign`、`POST /seat/release`、请求状态及业务错误码由业务服务端实现，不是环信 SDK 或 REST 的内置协议。

## 标识与授权

| 标识 | 含义与校验 |
| --- | --- |
| `roomId` / `chatroomId` | 业务房间与 IM 聊天室的关联，服务端解析并校验 |
| `channelName` / `rtcUid` | 服务端确定的 RTC 频道与数字用户标识 |
| `seat` | 麦位编号，范围由房间策略决定 |
| `uid` | 业务与 IM 用户 ID；以已鉴权身份为准，不能信任请求体自报身份 |
| `reqId` | 一次申请、接受或分配的唯一标识，重复提交须幂等 |
| `ver` | 服务端维护的状态版本；麦位释放后仍需防止旧事件覆盖新占用 |

房主、管理员、普通观众与占麦者具有不同权限。房间封禁、锁麦、邀请有效期和麦位归属均在写入 KV 前校验。

### 麦位数据模型

每个麦位使用一个 KV 键，值为 JSON。1 个房主麦位、8 个嘉宾麦位、8 个锁麦键和 1 个房间策略键合计 18 个属性，低于单房间 100 个属性的上限。

| Key | 示例 value | 归属 | 说明 |
| --- | --- | --- | --- |
| `seat_0` | `{"uid":"u_1001","role":"host","state":"on_mic","at":1732000000,"ver":3,"reqId":"r_9f2c"}` | 占麦者 | 0 号房主麦 |
| `seat_1`…`seat_8` | `{"uid":"u_2002","role":"guest","state":"muted","at":1732000010,"ver":7,"reqId":"r_a1b8"}` | 占麦者 | 嘉宾麦，空位不写 key |
| `seat_lock_1`…`seat_lock_8` | `{"locked":true,"by":"u_1001"}` | 房主/管理员 | 锁麦后可被房主抱麦，观众不能自助上麦 |
| `seat_mode` | `{"maxGuest":8,"applyEnabled":true,"ver":12}` | 房主 | 房间级麦位策略 |

`ver` 为单调递增的版本号，写入时用于与旧版本比较；`reqId` 标识本次占麦请求。释放 KV 时，必须同时匹配 `uid` 与 `reqId` 才允许删除，以防止用户 A 的旧请求误删已分配给用户 B 的麦位。

约束来自官方限制，直接决定字段设计：

| 约束 | 数值 | 对设计的影响 |
| --- | --- | --- |
| 单房间自定义属性数量 | 最多 100 个 | 一麦一键可行，不要为每个麦位拆多个 key |
| key 长度 | ≤ 128 字符 | 使用简短的键名，不在键名中保存 JSON |
| value 长度 | ≤ 4096 字符 | 麦位 value 仅保存必要字段，头像和昵称由客户端另行补充 |
| 单次设置属性数量 | 10 个 | 批量初始化麦位要分 2 次调用 |
| 属性设置频率 | 100 次/秒/App Key | 所有房间共用该额度，麦位变更按 200ms 窗口合并 |

:::tip
**自动删除属性的条件：** 客户端设置属性时，`autoDelete` 决定 **属性设置者退出聊天室时，是否自动删除该属性**。因此，麦位属性的设置者必须为占麦用户。普通成员离线超过 2 分钟被自动移出聊天室时，其麦位属性会随之删除，无需为这一情形单独执行清理任务。
:::

## 状态与流转规则

区分“申请状态”和“麦位状态”：申请可以是等待、批准、拒绝、取消、过期；只有批准且分配成功才产生麦位占用。申请状态由业务服务端维护。

麦位包含以下五种状态。麦位状态变更必须由服务端驱动；`invited` 为被邀请者客户端的临时状态，不写入 KV。

![麦位状态转换：free、invited、on_mic、muted 与 locked](/images/solution/chatroom_solution/mic_seat.png)

| 状态 | 含义 | 可迁移到 |
| --- | --- | --- |
| `free` | 空麦（不设置对应键） | `on_mic`（申请通过/被抱麦） |
| `invited` | 已发出邀请并等待接受；为被邀请者客户端的临时状态，不写入 KV | `on_mic`、`free`（超时撤回） |
| `on_mic` | 已在麦上发言 | `muted`、`free`（下麦/被踢/离线释放） |
| `muted` | 在麦但被静音 | `on_mic`、`free` |
| `locked` | 麦位锁定（由 `seat_lock_n` 表达） | 锁定时仅房主可抱麦 |

**用户被移出房间的常见原因** 包括被房主或管理员移除、被加入黑名单、房间被解散和账号异常。各平台需分别监听事件：Web 为 `removeMember`（被移除）和 `destroy`（房间解散），Android 为 `onRemovedFromChatRoom` 和 `onChatRoomDestroyed`，iOS 为 `didDismissFromChatroom`，HarmonyOS 为 `onRemovedFromChatroom`。收到事件后，客户端应停止音频、清理麦位 UI，并跳转到提示页。具体 `reason` 枚举值以 SDK 头文件为准，不应使用未经确认的硬编码值。

## 创建上麦请求

客户端为一次操作生成 `reqId`，向房主发送定向 CMD，或直接调用业务申请接口。申请列表保存请求 ID、申请人、房间、目标麦位、创建时间及过期时间。

~~~json
{
  "action": "seat_apply",
  "ext": {
    "chatroomId": "ROOM_ID",
    "uid": "guest_001",
    "seat": 1,
    "reqId": "UNIQUE_REQUEST_ID"
  }
}
~~~

以上是业务字段示意，实际 SDK 的 `to`、`chatType`、`receiverList` 等字段见 [信令发送示例](/solution/chatroom/build/implement-im-signaling.html#信令表)。服务端重复收到同一个 `reqId` 时返回已保存的结果，不能再次分配。

## 查询与接受邀请

1. 房主发出 `seat_invite`，关联目标用户、麦位、`reqId` 与有效期。
2. 被邀请者展示邀请，接受时提交 `seat_accept`，拒绝或超时则结束该邀请。
3. 服务端重新校验邀请归属、有效期、房间状态和麦位是否可用，再调用分配流程。
4. 客户端依据返回结果与最新 KV 恢复界面，不能把收到邀请直接当作上麦成功。

本文的 `ttl` 使用秒。过期判断使用服务端记录的时间；客户端倒计时只用于提示。查询、批准、拒绝、取消的业务响应应包含 `reqId`、最终状态及当前版本，便于多端核对。

## 心跳与音频就绪

占麦成功后，客户端发布音频并确认就绪。服务端分别记录“分配麦位”和“音频已发布”，并为尚未就绪的占用设置超时回收策略。

- 客户端可按业务设计每 30 秒发送会话心跳，携带当前房间、`uid`、`reqId` 和版本。
- 服务端维护心跳租约；租约过期先标记疑似离线，再结合 RTC 状态和宽限时间处置。
- RTC 与 KV 对账可从单房间每 10 秒巡检开始，按规模调整分片与频率；这是业务建议，不是 SDK 保证。
- 重连后先确认房间与麦位仍有效，再恢复发布。音频就绪和续期事件见 [房间记录与在麦时长](/solution/chatroom/build/room-records.html)。

## 结束与竞争处理

主动下麦发送 `seat_leave`；房主或管理员踢麦发送 `seat_kick`；锁麦使用 `seat_lock`。释放时必须校验当前占用的 `uid + reqId`，不能直接按麦位编号删除。

下面的版本比较与串行化需要由业务服务端实现，不能把两次独立的 KV“先读后写”当作原子 CAS。多实例部署时，应使用共享锁、事务或同一房间的单一处理队列。

多个用户同时申请同一麦位时，仅依赖客户端按请求到达顺序处理，会导致重复占麦。服务端负责仲裁，客户端根据 KV 更新状态：

1. **唯一仲裁方**：服务端串行处理同一房间的麦位请求，按“锁麦优先 → 房主抱麦 → 管理员操作 → 观众申请时间序”裁决。
2. **占麦必须带版本与请求号**：`seat_n` 的 value 同时写 `ver`（单调递增）与 `reqId`（本次请求 ID）；写入时校验旧版本，释放时校验 `uid + reqId`，防止用户 A 的旧请求覆盖或误删用户 B 新建立的麦位记录。
3. **写后读校验**：服务端写入成功后重新读取该键，确认 `uid` 与本次占麦用户一致，以检查是否发生并发覆盖。
4. **客户端以广播为准**：客户端不得在本地预先显示操作成功；收到 `onAttributesUpdate`/`updateChatRoomAttributes` 后再刷新麦位，避免先显示成功、随后又回退。
5. **幂等**：同一 `uid + seat + ver` 的重复请求直接返回成功，不重复通知。

```text
仲裁伪代码（服务端）
seat = read(seat_n)
if seat.uid not empty and seat.uid != me:        reject(SEAT_OCCUPIED)
if is_muted(me) or is_blocked(me):               reject(SEAT_FORBIDDEN)
if is_locked(seat_n) and not host(me):           reject(SEAT_LOCKED, host_pull_pending=true)
write(seat_n, {uid: me, ver: seat.ver + 1, reqId: reqId}, autoDelete=DELETE)
verify(seat_n.uid == me and seat_n.reqId == reqId) else reject(SEAT_CONFLICT)
broadcast(seat_n)   // 由 KV 变更自动广播，无需额外发消息

释放（下麦/踢麦）伪代码：
if seat_n.uid != me or seat_n.reqId != reqId:  abort   // CAS，防误删新麦位
delete(seat_n)
```

<details id="并发与属性归属常见问题">
<summary>并发与属性归属常见问题</summary>

<a id="q3-同一麦位出现两个用户上麦成功的原因是什么"></a>

**Q3：同一麦位出现两个用户上麦成功的原因是什么？**
仅依赖客户端按先到先得的方式处理并发请求，会导致同一麦位被重复占用。必须由服务端串行仲裁，并执行 `ver` 版本校验和写后读校验。

<a id="q4-为什么房主退房后所有麦位都被释放"></a>

**Q4：为什么房主退房后所有麦位都被释放？**
麦位属性归属于属性设置者。如果服务端以房主账号设置其他用户的麦位，房主退出时会触发这些属性的自动删除。应 **以占麦者账号写入麦位属性**。

</details>

## IM 事件、ACK 与恢复

动作列表与各端代码见 [信令表](/solution/chatroom/build/implement-im-signaling.html#信令表)。各条链路的确认含义不同：

| 确认 | 表示什么 | 不代表什么 |
| --- | --- | --- |
| IM 发送结果 | SDK 已处理本次发送请求 | 房主已批准或对方已处理 |
| 业务 ACK | 业务处理方已收到并记录事件 | 麦位已分配或音频已就绪 |
| KV 更新 | 当前麦位状态已经变化 | 设备已经成功发流 |
| RTC 发布结果 | 本地媒体发布达到对应成功状态 | 已完成资金结算 |

需要业务 ACK 时，自行约定 `eventId`、`reqId`、`ver`、服务端时间和处理结果；ACK 不是本方案声称的 SDK 内置能力。业务事件需幂等处理，重复 ACK 不重复触发动作。

CMD 不作为持久状态，也不能用来补齐离线期间的完整变化。超时或事件缺失时，客户端查询业务请求结果并全量获取 KV；发现版本跳跃或乱序时以服务端和最新快照恢复，不重放过期动作。重连与对账流程见 [异常处理](/solution/chatroom/build/offline-and-recovery.html)。

## 业务错误

以下为业务服务端可采用的示例错误码，与各平台 SDK 错误码分开处理：

| 示例错误 | 处理建议 |
| --- | --- |
| `SEAT_OCCUPIED` | 刷新麦位并提示用户选择其他位置 |
| `SEAT_LOCKED` | 提示该位置锁定，不自动反复重试 |
| `SEAT_FORBIDDEN` | 提示当前无上麦权限，按业务规则恢复 |
| `SEAT_CONFLICT` | 查询最新版本与占用结果，避免覆盖他人 |
| `REQUEST_EXPIRED` / `REQUEST_CANCELLED` | 关闭旧请求，不继续发布音频 |
| `ROOM_ENDED` | 停止媒体、清理界面并返回大厅 |

## 下一步

- 按 [自定义 IM 信令接入](/solution/chatroom/build/implement-im-signaling.html) 实现消息、KV 与 RTC 的协作。
- 按 [离线召回与异常处理](/solution/chatroom/build/offline-and-recovery.html) 验证失联、重连和状态对账。
- 按 [房间记录与在麦时长](/solution/chatroom/build/room-records.html) 保存完整的操作与音频记录。
