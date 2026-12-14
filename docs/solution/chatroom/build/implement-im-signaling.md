---
headerDepth: 2
---

# 自定义 IM 信令接入

当需要自行实现语聊房界面、麦位交互或支持 HarmonyOS 时，使用 IM SDK 传递麦位动作并同步 KV，通过 RTC SDK 传输音频。本页按完整实现顺序组织；字段、幂等和错误约定见 [参考麦位协议](/solution/chatroom/build/seat-protocol.html)。

代码示例用于说明各平台 SDK 的调用位置，`enqueueApply`、`renderSeats`、`refreshAllSeats`、`retryWithBackoff` 及业务接口均需自行实现。

## 房间与上麦流程

服务端建房 → 客户端登录并加入聊天室 → 全量获取 KV → 以观众角色进入 RTC → 申请或接受上麦 → 服务端仲裁并写 KV → 客户端发布音频 → 确认音频就绪 → 下麦与退房。

KV 表示当前房间状态，CMD 传递一次性动作。两者都不替代业务授权和服务端的并发控制。一次申请被批准也不等于设备已经开始发布音频。

## 业务接口约定

| 接口或能力 | 业务服务端职责 |
| --- | --- |
| 凭证接口 | 验证业务登录态，返回本人 IM User Token、RTC UID 和所需 Token |
| 建房与进房接口 | 返回统一的聊天室 ID、RTC 频道名、房间状态和麦位快照 |
| `POST /seat/assign` | 校验房间、角色、申请和版本，串行分配麦位 |
| `POST /seat/release` | 校验占用者与本次 `reqId`，幂等释放麦位 |
| 查询、心跳与就绪确认 | 校验会话是否仍有效，确认当前麦位和实际音频状态 |

表中的业务接口需要自行实现；环信 REST 仅作为其中的消息、成员及 KV 操作能力。CMD 发给房主或管理员时，由其客户端调用经过鉴权的业务接口，不能假定业务服务端会自动收到聊天室消息。

## 信令消息约定

使用 `action` 区分动作，业务参数放入消息扩展字段。所有端必须使用相同的 `chatroomId`、`uid`、`seat`、`reqId` 与 `ver` 含义。协议定义及业务 ACK 规则见 [参考麦位协议](/solution/chatroom/build/seat-protocol.html)。

## 1. 安装 SDK 并配置权限

先按 [下载](/solution/chatroom/reference/downloads.html) 与 [平台支持](/solution/chatroom/reference/supported-platforms.html) 安装对应 SDK，并按 [快速开始](/solution/chatroom/get-started/quick-start.html#_2-安装依赖并配置权限) 配置系统权限。麦克风授权失败时应保持观众身份，不预占麦位。

### 初始化并登录 IM

各客户端平台的初始化与登录接口不同，**应使用对应平台的代码**：Android 使用 `EMClient`，iOS 使用 `EMClient.shared()`，Web 使用 `WebIM.connection`，HarmonyOS 使用 `ChatClient`。

::: tabs#code

@tab Android

```kotlin
val options = EMOptions().apply {
    appKey = "YOUR_APP_KEY"
    // 消息与附件相关开关按业务配置
}
EMClient.getInstance().init(applicationContext, options)

EMClient.getInstance().loginWithToken(userId, userToken, object : EMCallBack {
    override fun onSuccess() { /* 切主线程后进房 */ }
    override fun onError(code: Int, error: String) { /* 失败提示 + 重试策略 */ }
})
```

@tab iOS

```swift
// App 启动时初始化一次
let options = EMOptions(appkey: "YOUR_APP_KEY")
options.apnsCertName = nil
EMClient.shared().initializeSDK(with: options)

// 用户登录：参数标签以 SDK 头文件为准
EMClient.shared().login(withUsername: userId, token: userToken) { username, error in
    if let error = error {
        print("login failed: \(error.code) \(error.errorDescription ?? "")")
    } else {
        enterHall()
    }
}
```

@tab Web

```javascript
WebIM.conn = new WebIM.connection({ appKey: "YOUR_APP_KEY", isHttpDNS: true });
await WebIM.conn.open({ user: userId, accessToken: userToken });
```

@tab HarmonyOS

```typescript
import { ChatClient, ChatOptions } from '@easemob/chatsdk';

let options = new ChatOptions({ appKey: "YOUR_APP_KEY" });
ChatClient.getInstance().init(context, options);

ChatClient.getInstance().loginWithToken(userId, userToken)
  .then(() => { /* 进房 */ })
  .catch((e: ChatError) => { /* 失败处理 */ });
```

:::

:::tip
**登录后的操作：** Android 需调用 `loadAllConversations()` 与 `loadAllGroups()`，否则主页面可能显示空会话列表。登录后的 SDK 业务操作必须在登录成功后发起。
:::

## 2. 初始化 RTC 与房间界面

按 [快速开始](/solution/chatroom/get-started/quick-start.html#_3-初始化、登录并进入房间) 初始化 RTC、加入聊天室并全量读取属性。观众默认仅订阅；Web 需要在加入前注册远端发布事件并订阅、播放音轨。

房间界面至少包含麦位图、消息区、申请入口和退出入口。`seat_0` 对应房主麦，`seat_1` 到 `seat_8` 对应嘉宾麦；空麦、锁麦和静音分别渲染，不能只用“有人/无人”区分。

各端 RTC 角色切换及完整音频代码见 [RTC 角色与上下麦](/solution/chatroom/build/integrate-chatroomuikit.html#rtc-角色与上下麦)，这部分也适用于完全自定义界面的应用。

## 3. 发送并接收上麦请求

### 信令表

麦位动作使用透传消息（CMD），通过 `action` 区分动作类型；处理结果由服务端写入 KV 并广播。CMD 应使用 **定向消息**，仅发送给需要处理该请求的接收方，每条消息最多 20 个接收人，不应向全房间广播动作请求。`action` 仅保存动作名称，`seat`、`uid`、`reqId`、`targetUid` 等业务字段保存到消息扩展字段中（Android `setAttribute`、iOS `ext`、Web `ext`、HarmonyOS `setExt`）。

| 信令 | action | 方向 | 关键字段 | 处理方 | 处理结果 |
| --- | --- | --- | --- | --- | --- |
| 申请上麦 | `seat_apply` | 观众 → 房主/管理员 | `seat`（期望麦位，可空）、`uid`、`reqId` | 房主/服务端 | 通过：写 `seat_n`；拒绝：返回拒绝提示 |
| 邀请上麦 | `seat_invite` | 房主 → 观众 | `seat`、`uid`、`reqId`、`ttl` | 被邀请者 | 接受后返回 `seat_accept` |
| 接受邀请 | `seat_accept` | 观众 → 服务端 | `seat`、`uid`、`reqId` | 服务端 | 校验后写 KV |
| 主动下麦 | `seat_leave` | 占麦者 → 服务端 | `seat`、`uid`、`reqId` | 服务端 | 按 `uid + reqId` CAS 删除该 key，或 autoDelete 自动释放 |
| 房主抱麦 | `seat_pull` | 房主 → 服务端 | `seat`、`targetUid`、`reqId` | 服务端 | 以 `targetUid` 为设置者强制写 KV |
| 踢下麦 | `seat_kick` | 房主 → 服务端 | `seat`、`targetUid`、`reason` | 服务端 | 删除 KV，并通知被移下麦位的用户停止音频采集 |
| 锁麦/解锁 | `seat_lock` | 房主 → 服务端 | `seat`、`locked` | 服务端 | 写 `seat_lock_n` |

业务服务端将上麦与下麦分别封装为内部接口：`POST /seat/assign` 用于申请通过、接受邀请和抱麦，`POST /seat/release` 用于主动下麦和踢麦，两者均接收 `uid`、`seat`、`reqId`。这两个接口为业务自定义接口，由业务服务端实现，并在内部调用环信 REST 接口写入或删除 KV。`assign` 将 `uid` 作为 `username`，抱麦时使用带 `/forced` 后缀的接口；`release` 先校验 `uid + reqId`，通过 CAS 校验后再删除 KV。

::: tabs#code

@tab Android

```kotlin
// 发送：定向给房主（最多 20 人）；action 只放动作名，业务字段放扩展字段
val cmd = EMMessage.createSendMessage(EMMessage.Type.CMD)
cmd.to = roomId
cmd.chatType = EMMessage.ChatType.ChatRoom
cmd.setBody(EMCmdMessageBody("seat_apply"))
cmd.setReceiverList(listOf(hostUid))
cmd.setAttribute("seat", seatIndex)
cmd.setAttribute("uid", myUid)
cmd.setAttribute("reqId", reqId)
cmd.setPriority(EMChatRoomMessagePriority.PriorityHigh)   // 麦位信令高优先级
EMClient.getInstance().chatManager().sendMessage(cmd)

// 接收：只处理 CMD，按 action 分发；字段从扩展字段取
override fun onMessageReceived(messages: MutableList<EMMessage>) {
    messages.filter { it.type == EMMessage.Type.CMD }.forEach { msg ->
        val action = (msg.body as EMCmdMessageBody).action
        val seat = msg.getStringAttribute("seat")?.toIntOrNull() ?: -1
        val reqId = msg.getStringAttribute("reqId")
        if (action == "seat_apply") enqueueApply(msg.from, seat, reqId)
    }
}
```

@tab iOS

```swift
let body = EMCmdMessageBody(action: "seat_apply")
let cmd = EMChatMessage(
    conversationID: roomId,
    body: body,
    ext: ["seat": seatIndex, "uid": myUid, "reqId": reqId]
)
cmd.chatType = .chatRoom
cmd.receiverList = [hostUid]
cmd.priority = .high
EMClient.shared().chatManager?.sendMessage(cmd, progress: nil) { _, error in
    if let error = error { retryOrToast(error) }
}

// 接收：messagesDidReceive 里按消息体类型分发
func messagesDidReceive(_ messages: [EMChatMessage]) {
    for msg in messages {
        guard let body = msg.body as? EMCmdMessageBody else { continue }
        if body.action == "seat_apply" {
            enqueueApply(from: msg.from, seat: msg.ext?["seat"] as? Int ?? -1,
                         reqId: msg.ext?["reqId"] as? String)
        }
    }
}
```

@tab Web

```javascript
const cmd = WebIM.message.create({
  type: "cmd",
  to: roomId,
  chatType: "chatRoom",
  action: "seat_apply",
  ext: { seat: seatIndex, uid: myUid, reqId },
  receiverList: [hostUid],   // 最多 20 人；不传则全房间可见
  priority: "high",          // 麦位信令高优先级
});
await WebIM.conn.send(cmd);

// 接收：onCmdMessage 里读 action 与 ext
WebIM.conn.addEventHandler("message", {
  onCmdMessage: (msg) => {
    if (msg.action === "seat_apply") {
      enqueueApply(msg.from, msg.ext?.seat, msg.ext?.reqId);
    }
  },
});
```

@tab HarmonyOS

```typescript
let cmd = ChatMessage.createSendMessage(
  roomId, new CmdMessageBody("seat_apply"), ChatType.ChatRoom
);
let ext = new Map<string, MessageExtType>();
ext.set("seat", seatIndex);
ext.set("uid", myUid);
ext.set("reqId", reqId);
cmd.setExt(ext);
cmd.setReceiverList([hostUid]);
cmd.setPriority(ChatroomMessagePriority.PriorityHigh);
ChatClient.getInstance().chatManager()?.sendMessage(cmd);

// 接收：ChatMessageListener#onMessageReceived，按消息体类型分发
onMessageReceived(messages: ChatMessage[]): void {
  for (const msg of messages) {
    const body = msg.getBody();
    if (body instanceof CmdMessageBody && body.action === "seat_apply") {
      enqueueApply(msg.getFrom(), msg.getExt()?.get("seat"), msg.getExt()?.get("reqId"));
    }
  }
}
```

:::

:::tip
**抱麦时的属性归属：** 房主将用户 A 移入麦位时，服务端必须以 **用户 A 的 `username`** 写入 `seat_n`，并调用强制覆盖接口 `PUT /metadata/chatroom/{chatroom_id}/user/{A}/forced`。如果使用房主身份设置该属性，房主退出聊天室时会触发该麦位属性的自动删除。<br/>
**CMD 的适用性：** 麦位动作信令仅需由接收方执行一次，不展示给用户，无需补拉，也不应撤回。透传消息不保存到本地数据库，发送后不可撤回，符合上述要求。用户可见的礼物卡片仍使用自定义消息，详见 [消息类型与礼物卡片](/solution/chatroom/build/implement-room-chat.html#消息类型与礼物卡片)。
:::

## 4. 批准、拒绝或取消

房主批准申请或用户接受邀请后，客户端调用业务服务端的分配接口。服务端在房间维度串行校验权限、锁麦状态、请求有效期与版本，成功后写 KV；拒绝、取消或过期不创建麦位。

迟到的批准结果不能覆盖用户已经取消的申请。客户端只接受与当前 `reqId` 相符的结果，并重新获取 KV 校验归属。邀请记录属于业务状态，等待接受的 `invited` 不写成已占用麦位。

### 客户端读写 KV

以下代码展示 SDK 的属性调用方式。生产主流程应由业务服务端仲裁后写入，或在明确授权后由占麦者写入自己的属性；直接调用写属性接口不代表完成了并发仲裁。

麦位 KV 仅允许以下两种写入方式：占麦者为自己的麦位写入属性（`autoDelete=true`），或房主、服务端以 **占麦者身份** 强制写入。客户端强制写入使用 `isForced=true`；REST 强制写入将路径中的 `username` 设置为占麦者，并使用 `/forced` 后缀。禁止使用其他属性归属方式。各平台接口详见 [Android](/v4/android/room_attributes.html)、[iOS](/v4/ios/room_attributes.html)、[Web](/v4/web/room_attributes.html)、[HarmonyOS](/v4/harmonyos/room_attributes.html) 的自定义属性文档；REST 写入路径详见 [设置聊天室自定义属性](/document/server-side/chatroom_custom_attribute_set.html) 和 [强制覆盖](/document/server-side/chatroom_custom_attribute_set_force.html)。

::: tabs#code

@tab Android

```kotlin
// 占麦者写自己的麦位：第 5 个参数 autoDelete=true，退出即释放
EMClient.getInstance().chatroomManager().asyncSetChatroomAttribute(
    roomId, "seat_$seatIndex", seatJson, true,
    object : EMValueCallBack<String> {
        override fun onSuccess(key: String) { /* 等 KV 广播，不本地抢先渲染 */ }
        override fun onError(code: Int, error: String) { /* 提示并刷新全量 */ }
    }
)

// 客户端 Forced 只用于管理员纠错/清理（如清占位、纠错写错人）；
// 抱麦必须由服务端以占麦者 username 调用 REST PUT /metadata/chatroom/{id}/user/{A}/forced，不能以房主身份写
// 第 4 个参数是 autoDelete（不是 isForced）；此处传 false，避免管理员退房时自动删除已修正的麦位属性
EMClient.getInstance().chatroomManager().asyncSetChatroomAttributeForced(
    roomId, "seat_$seatIndex", seatJson, false,
    object : EMValueCallBack<String> {
        override fun onSuccess(key: String) {}
        override fun onError(code: Int, error: String) {}
    }
)

// 进房全量拉取
EMClient.getInstance().chatroomManager()
    .asyncFetchChatRoomAllAttributesFromServer(roomId, object : EMValueCallBack<Map<String, String>> {
        override fun onSuccess(value: Map<String, String>) { renderSeats(value) }
        override fun onError(code: Int, error: String) { retryWithBackoff() }
    })
```

@tab iOS

```swift
// 写自己的麦位（参数含义同 Android，Swift 调用形式以 SDK 头文件为准）
EMClient.shared().roomManager?.setChatroomAttributes(
    roomId, key: "seat_\(seatIndex)", value: seatJson, autoDelete: true
) { error, failureKeys in
    if let error = error { self.refreshAllSeats() }
}

// 进房全量拉取
EMClient.shared().roomManager?.fetchChatroomAttributes(roomId, keys: nil) { map, error in
    if let map = map { self.renderSeats(map) }
}
```

@tab Web

```javascript
// 写自己的麦位：autoDelete 默认 true
await WebIM.conn.setChatRoomAttribute({
  chatRoomId: roomId, attributeKey: "seat_" + index,
  attributeValue: JSON.stringify(seat), autoDelete: true, isForced: false,
});

// 全量拉取（不传 attributeKeys 即全部）
const attrs = await WebIM.conn.getChatRoomAttributes({ chatRoomId: roomId });
renderSeats(attrs);
```

@tab HarmonyOS

```typescript
let params: SetChatroomAttributeParams = {
  chatroomId: roomId,
  attributeKeyOrMap: "seat_" + index,
  attributeValue: seatJson,
  autoDelete: true,
  isForced: false,
};
ChatClient.getInstance().chatroomManager()?.setChatroomAttributes(params).then(result => {
  if (result.code !== ChatError.EM_NO_ERROR) {
    result.errorKeyMap?.forEach((errorCode, key) => { refreshAllSeats(); });
  }
});

// 全量拉取：不传 keyArr 即取全部
ChatClient.getInstance().chatroomManager()?.fetchChatroomAttributes(roomId)
  .then(map => renderSeats(map));
```

:::

## 5. 加入 RTC 并发布音频

进房时已经以观众身份加入 RTC，获批上麦后只需切换角色并发布，无需重复进频道。执行前再次确认当前 KV 的占用者与请求号属于自己；收到旧请求的回调时不发布音频。

上麦流程涉及业务服务端、IM 麦位 KV 和 RTC 音频频道。任一步骤失败时，客户端均应恢复为观众状态：

1. **仲裁**：服务端检查麦位空闲、用户未被禁麦、房间允许上麦，写 KV 占用。
2. **切角色**：客户端以主播角色发布音频；失败则回滚角色并通知服务端释放 KV。
3. **确认**：客户端收到 KV 变更回调后，还需确认 RTC 已切换为主播并成功发布音频。原生端通过 `onClientRoleChanged` 确认角色切换，通过 `onAudioPublishStateChanged(channel, oldState, newState, elapseSinceLastState)` 确认发布状态为 `newState == Constants.PUB_STATE_PUBLISHED`；HarmonyOS 的发布状态值为 `Constants.StreamPublishState.PUBLISHED`，Web 端通过 `publish()` 返回的 Promise 成功完成确认音频发布。满足上述条件后，客户端才将 UI 置为“在麦”。观众已在 RTC 频道中，角色切换不会再次触发 `onJoinChannelSuccess`，因此不能以该回调作为上麦成功信号。

| 失败点 | 表现 | 处置 |
| --- | --- | --- |
| 麦位已被占 | 服务端返回占麦失败 | 提示“麦位已被占用”，刷新麦位图 |
| 被禁麦 | 服务端拒绝 | 提示禁麦剩余时长 |
| RTC 发布失败 | 角色是主播但无音频 | 5 秒超时回滚为观众，服务端释放麦位 |
| 网络断开 | 断线重连 | 重连成功后重新获取 KV 并核对状态，不一致则退出 RTC 频道后重新加入 |

申请上麦成功与 RTC 发布失败回滚的流程如下。释放麦位的回滚请求必须携带与本次占麦请求关联的 `reqId`。其中，A 为本次占麦用户。服务端执行 CAS 校验，确认 `seat_n.uid == A` 且 `reqId` 匹配后，才删除对应 KV，以避免误删已分配给其他用户的麦位：

![申请上麦时序：服务端仲裁、写入 KV、发布音频、成功确认、失败回滚与异常回收](/images/solution/chatroom_solution/mic_application.png)

官方参考：`setClientRole` 的回调行为见 [频道相关](https://docs.shengwang.cn/api-reference/rtc/android/channel)——本地切角色成功触发 `onClientRoleChanged`，失败触发 `onClientRoleChangeFailed`；音频发布状态见 [发布和订阅](https://docs.shengwang.cn/api-reference/rtc/android/publishnsubscribe)。各端回调名以对应平台的 API 概览为准。

发布成功后向业务服务端确认音频就绪，用于超时回收和 [在麦时长](/solution/chatroom/build/room-records.html) 记录。发布失败则停止采集、回退观众角色，并仅释放本次 `uid + reqId` 对应的麦位。

## 6. 维护状态与 Token

IM Token 失效后向业务服务端换发；RTC Token 到期前通过对应 SDK 的续期回调刷新。刷新成功不代表原麦位仍有效，重连后仍需校验房间、成员身份和最新 KV。

### 成员与属性事件

房间由服务端创建与销毁，客户端负责加入、退出和处理相关事件。**普通成员离线超过 2 分钟会自动退出聊天室**；房主与管理员默认在聊天室白名单中，不受此限制。因此，判断用户是否仍在房间内，应依据成员事件与 KV 状态，不能仅依赖客户端本地成员列表。

::: tabs#code

@tab Android

```kotlin
// 加入聊天室（可携带扩展信息、可指定是否退出其他房间）
EMClient.getInstance().chatroomManager()
    .joinChatRoom(roomId, object : EMValueCallBack<EMChatRoom> {
        override fun onSuccess(room: EMChatRoom) { fetchAllSeats(roomId) }
        override fun onError(code: Int, error: String) { /* 提示重试 */ }
    })

// 监听成员与属性事件
EMClient.getInstance().chatroomManager()
    .addChatRoomChangeListener(object : EMChatRoomChangeListener {
        override fun onMemberJoined(roomId: String, participant: String) { renderSeatList() }
        override fun onMemberExited(roomId: String, roomName: String, participant: String) { renderSeatList() }
        override fun onRemovedFromChatRoom(reason: Int, roomId: String, roomName: String, participant: String?) {
            leaveRoom(roomId, "removed_$reason")   // 被踢 / 被加入黑名单
        }
        override fun onChatRoomDestroyed(roomId: String, roomName: String) {
            leaveRoom(roomId, "room_destroyed")    // 房间被解散
        }
        override fun onAttributesUpdate(roomId: String, attributes: Map<String, String>, from: String) {
            applySeatPatch(attributes)
        }
        override fun onAttributesRemoved(roomId: String, removedKeys: List<String>, from: String) {
            clearSeats(removedKeys)
        }
    })

// 退房：先停发流，再离开聊天室；麦位由 autoDelete 自动释放
EMClient.getInstance().chatroomManager().leaveChatRoom(roomId)
```

@tab iOS

```swift
EMClient.shared().roomManager?.joinChatroom(roomId, ext: nil, leaveOtherRooms: true) { room, error in
    if let error = error { return showToast("进房失败 \(error.code)") }
    self.fetchAllSeats(roomId)
}

// 实现 EMChatroomManagerDelegate 并 addDelegate
EMClient.shared().roomManager?.add(self, delegateQueue: nil)
// 成员进出：userDidJoinChatroom / userDidLeaveChatroom
// 属性变更：chatroomAttributesDidUpdated / chatroomAttributesDidRemoved
// 自己被移出或被解散：didDismissFromChatroom 内做退房收尾

// 退房：先停发流，再离开聊天室
EMClient.shared().roomManager?.leaveChatroom(roomId, completion: nil)
```

@tab Web

```javascript
await WebIM.conn.joinChatRoom({ roomId });
// 属性事件不携带完整键值；收到事件后全量获取属性，避免依赖官方文档未说明的字段
const syncSeats = () =>
  WebIM.conn.getChatRoomAttributes({ chatRoomId: roomId }).then(renderSeats);

WebIM.conn.addEventHandler("CHATROOM", {
  onChatroomEvent: (e) => {
    if (e.operation === "memberPresence") renderMemberCount(e.memberCount);
    if (e.operation === "memberAbsence") renderMemberCount(e.memberCount);
    if (e.operation === "removeMember") leaveRoom("removed");
    if (e.operation === "updateChatRoomAttributes") syncSeats();
    if (e.operation === "removeChatRoomAttributes") syncSeats();
    if (e.operation === "destroy") leaveRoom("room_destroyed");
  },
});

// 退房：先停轨道/切观众，再离开聊天室
await WebIM.conn.leaveChatRoom({ roomId });
```

@tab HarmonyOS

```typescript
ChatClient.getInstance().chatroomManager()?.joinChatroom(roomId)
  .then((room) => { fetchAllSeats(roomId); })
  .catch((e: ChatError) => { /* 失败处理 */ });

// 实现 ChatroomListener：成员进出 onMemberJoined / onMemberExited，被移出 onRemovedFromChatroom
// 属性变更回调：onAttributesUpdate / onAttributesRemoved
ChatClient.getInstance().chatroomManager()?.addListener(chatroomListener);

// 退房：先停发流，再离开聊天室
ChatClient.getInstance().chatroomManager()?.leaveChatroom(roomId);
```

:::

:::tip
**HarmonyOS 属性回调验证：** 官方 `room_attributes` 与 `room_manage` 文档对 `onAttributesUpdate`/`onAttributesRemoved` 所属监听列表的说明不同，实际行为可能随 SDK 版本变化。上线前必须在真机验证。若无法收到回调，应使用“CMD/自定义消息通知 → 收到通知后全量获取 KV”，并每 30 秒对账，避免仅依赖属性回调。
:::

断线恢复、事件重复或乱序、RTC 与 KV 对账的完整处理见 [离线召回与异常处理](/solution/chatroom/build/offline-and-recovery.html)。不要用本地缓存中的“在麦”标识直接恢复音频发布。

## 7. 结束与资源释放

主动下麦时，先停止发布并回到观众角色，再由服务端校验 `uid + reqId` 后释放 KV。退出房间时，还需分别离开 RTC 和 IM 聊天室，移除监听并取消心跳。应用仍需使用全局 IM 连接时，不要误退出整个账号。

聊天室与 RTC 使用独立连接，退房时需要分别退出聊天室和 RTC 频道。RTC 端先退出频道，再销毁引擎；销毁后的引擎实例不可复用：

::: tabs#code

@tab Android

```kotlin
// 退房：先离开 RTC 频道，再销毁引擎（destroy 为同步调用，建议放到后台线程）
rtc.leaveChannel()
RtcEngine.destroy()          // 之后所有方法和回调都不可用，需要时重新 RtcEngine.create
```

@tab iOS

```swift
// 退房：离开频道后销毁引擎；再次使用需重新 sharedEngine
rtcKit.leaveChannel(nil)
AgoraRtcEngineKit.destroy()
```

@tab Web

```javascript
// 退房：先停并关闭本地轨道，再离开频道
micTrack?.stop();
micTrack?.close();
await rtcClient.leave();
```

@tab HarmonyOS

```typescript
// 退房：离开频道后销毁引擎，销毁后不可复用
rtcEngine.leaveChannel();
RtcEngine.destroy();
```

:::

IM 退房使用对应端的聊天室退出接口。退出音频和聊天室失败时，应记录清理任务并由服务端兜底回收，而不是仅删除本地界面。房间记录与资源回收规则见 [房间记录与在麦时长](/solution/chatroom/build/room-records.html)。

## 检查集成结果

- 两人并发申请同一麦位，最终只能有一个合法占用者。
- 取消、超时、拒绝和重复请求不会残留麦位或重复发布。
- 抱麦时属性归属于目标用户，房主离开不会误删其他人的麦位。
- 网络恢复后重新核对 KV 与音频，已失去麦位的用户不会继续发流。
- 下麦先停流再释放，旧请求不能释放其他用户的新麦位。
- 被踢、解散、退出和销毁引擎后，均不残留采集、监听或计时器。
