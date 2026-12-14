---
headerDepth: 2
---

# 实现聊天室消息收发

房间消息用于弹幕、表情、礼物与系统提示；麦位动作使用定向 CMD，实时音频由 RTC 传输。本页按接入条件、消息收发、消息展示和验收组织，不把聊天室当作持久化单聊会话。

## 1. 确认接入条件

- 已完成 IM 登录并加入目标聊天室，两端使用同一 `chatroomId`。
- 使用 ChatroomUIKit 时复用组件连接，避免重复注册同一消息监听。
- 使用 SDK 自定义界面时，先注册监听再发消息，并在退房时清理本页面的监听。
- 服务端已配置房间权限、消息优先级与所需增值能力。

## 2. 接入消息收发

### 文本消息

发送聊天室消息时，必须 **显式指定 `chatRoom` 类型**，否则消息会被按单聊类型处理，导致发送失败。各客户端平台使用的类型常量不同，应使用对应平台的示例。

**步骤 1：初始化、登录并加入聊天室**

::: tabs#code

@tab Android

```kotlin
val options = EMOptions().apply { appKey = "YOUR_APP_KEY" }
EMClient.getInstance().init(applicationContext, options)
EMClient.getInstance().loginWithToken(userId, userToken, object : EMCallBack {
    override fun onSuccess() { joinRoom() }
    override fun onError(code: Int, error: String) { toast("登录失败 $code") }
})

fun joinRoom() {
    EMClient.getInstance().chatroomManager()
        .joinChatRoom(roomId, object : EMValueCallBack<EMChatRoom> {
            override fun onSuccess(room: EMChatRoom) { sendWelcome() }
            override fun onError(code: Int, error: String) { toast("进房失败 $code") }
        })
}
```

@tab iOS

```swift
let options = EMOptions(appkey: "YOUR_APP_KEY")
EMClient.shared().initializeSDK(with: options)
EMClient.shared().login(withUsername: userId, token: userToken) { _, error in
    if let error = error { return showToast("登录失败 \(error.code)") }
    EMClient.shared().roomManager?.joinChatroom(roomId, ext: nil, leaveOtherRooms: true) { room, error in
        if let error = error { return showToast("进房失败 \(error.code)") }
        sendWelcome()
    }
}
```

@tab Web

```javascript
WebIM.conn = new WebIM.connection({ appKey: "YOUR_APP_KEY", isHttpDNS: true });
await WebIM.conn.open({ user: userId, accessToken: userToken });
await WebIM.conn.joinChatRoom({ roomId });
sendWelcome();
```

@tab HarmonyOS

```typescript
let options = new ChatOptions({ appKey: "YOUR_APP_KEY" });
ChatClient.getInstance().init(context, options);
await ChatClient.getInstance().loginWithToken(userId, userToken);
await ChatClient.getInstance().chatroomManager()?.joinChatroom(roomId);
sendWelcome();
```

:::

**步骤 2：发送文本消息并接收**

::: tabs#code

@tab Android

```kotlin
// 发送：聊天室类型必须显式指定
val msg = EMMessage.createTextSendMessage("欢迎来到深夜电台", roomId)
msg.setChatType(EMMessage.ChatType.ChatRoom)
msg.setPriority(EMChatRoomMessagePriority.PriorityNormal)
EMClient.getInstance().chatManager().sendMessage(msg)

// 接收：注册 EMMessageListener，在 onMessageReceived 里按 chatType == ChatRoom 过滤后上屏
EMClient.getInstance().chatManager().addMessageListener(messageListener)
```

@tab iOS

```swift
// 发送
let body = EMTextMessageBody(text: "欢迎来到深夜电台")
let msg = EMChatMessage(conversationID: roomId, body: body, ext: ["role": "audience"])
msg.chatType = EMChatTypeChatRoom
EMClient.shared().chatManager?.sendMessage(msg, progress: nil, completion: nil)

// 接收：实现 EMChatManagerDelegate 的 messagesDidReceive(_:)，按 chatType == EMChatTypeChatRoom 过滤
EMClient.shared().chatManager?.add(self, delegateQueue: nil)
```

@tab Web

```javascript
// 发送：chatType 必填，漏了会按单聊处理
const msg = WebIM.message.create({
  type: "txt",
  msg: "欢迎来到深夜电台",
  to: roomId,
  chatType: "chatRoom",
  ext: { role: "audience" },
});
await WebIM.conn.send(msg);

// 接收：监听文本消息回调
WebIM.conn.addEventHandler("connection&message", {
  onTextMessage: (message) => renderDanmaku(message),
});
```

@tab HarmonyOS

```typescript
// 发送
let msg = ChatMessage.createTextSendMessage(roomId, "欢迎来到深夜电台");
msg?.setChatType(ChatType.ChatRoom);
ChatClient.getInstance().chatManager()?.sendMessage(msg);

// 接收：注册 ChatMessageListener，在 onMessageReceived 里遍历并上屏
ChatClient.getInstance().chatManager()?.addMessageListener(msgListener);
```

:::

### 消息类型与礼物卡片

弹幕使用文本消息，礼物及其他互动功能使用 **自定义消息**，其中 `event` 标识动作，`params` 携带业务字段。**消息用于展示互动结果，资金记账与余额处理仅由服务端执行**。麦位动作使用 **透传消息（CMD）** 通知接收方执行操作，不展示给用户，也不保存到本地数据库；字段详见 [信令表](/solution/chatroom/build/implement-im-signaling.html#信令表)。

| 用途 | 消息类型 | 关键字段 | 说明 |
| --- | --- | --- | --- |
| 弹幕、欢迎语 | 文本 | `msg`、`ext.role` | 高频，注意 20 条/秒上限 |
| 表情、贴纸 | 文本/图片 | `ext.stickerId` | 建议用 `ext` 传表情 ID，不传输图片数据 |
| 礼物动效 | 自定义 | `customEvent="gift"`、`customExts{giftId,num,sender}` | 客户端收到消息后播放动画，服务端单独记账 |
| 系统提示 | 自定义 | `customEvent="room_notice"` | 上下麦、成员管理操作、房间变更 |
| 麦位信令 | 透传（CMD） | `action="seat_apply"` 等 | 见 [信令表](/solution/chatroom/build/implement-im-signaling.html#信令表)，不保存到本地数据库、不支持撤回，仅点对点/房主处理 |

::: tabs#code

@tab Android

```kotlin
// 文本消息
val msg = EMMessage.createTextSendMessage(content, roomId)
msg.setChatType(EMMessage.ChatType.ChatRoom)
msg.setPriority(EMChatRoomMessagePriority.PriorityNormal)
EMClient.getInstance().chatManager().sendMessage(msg)

// 自定义礼物消息
val msg = EMMessage.createSendMessage(EMMessage.Type.CUSTOM)
val body = EMCustomMessageBody("gift").apply {
    params = mapOf("giftId" to "rose", "num" to "1", "sender" to myUserId)
}
msg.addBody(body)
msg.setTo(roomId)
msg.setChatType(EMMessage.ChatType.ChatRoom)
msg.setPriority(EMChatRoomMessagePriority.PriorityHigh)  // 礼物别被丢弃
EMClient.getInstance().chatManager().sendMessage(msg)
```

@tab iOS

```swift
// 文本消息（聊天室）
let body = EMTextMessageBody(text: content)
let message = EMChatMessage(conversationID: roomId, body: body, ext: ["role": "audience"])
message.chatType = EMChatTypeChatRoom
EMClient.shared().chatManager?.sendMessage(message, progress: nil, completion: nil)

// 自定义礼物消息
let giftBody = EMCustomMessageBody(event: "gift", customExt: ["giftId": "rose", "num": "1"])
let gift = EMChatMessage(conversationID: roomId, body: giftBody, ext: nil)
gift.chatType = EMChatTypeChatRoom
gift.priority = .high                                    // 礼物别被丢弃
EMClient.shared().chatManager?.sendMessage(gift, progress: nil, completion: nil)
```

@tab Web

```javascript
// 文本
const txt = WebIM.message.create({
  type: "txt", msg: "欢迎", to: roomId, chatType: "chatRoom",
  priority: "normal",
});
await WebIM.conn.send(txt);

// 自定义礼物：customExts 必须是 object，ext 必须传（可传空对象）
const gift = WebIM.message.create({
  type: "custom", to: roomId, chatType: "chatRoom",
  customEvent: "gift", customExts: { giftId: "rose", num: 1 },
  ext: {}, priority: "high",
});
await WebIM.conn.send(gift);
```

@tab HarmonyOS

```typescript
// 文本消息
let message = ChatMessage.createTextSendMessage(roomId, content);
message?.setChatType(ChatType.ChatRoom);
ChatClient.getInstance().chatManager()?.sendMessage(message);

// 自定义礼物消息
let body = new CustomMessageBody("gift");
body.setParams(new Map<string, string>([["giftId", "rose"], ["num", "1"]]));
let giftMsg = ChatMessage.createSendMessage(roomId, body, ChatType.ChatRoom);
giftMsg.setPriority(ChatroomMessagePriority.PriorityHigh);   // 礼物别被丢弃
ChatClient.getInstance().chatManager()?.sendMessage(giftMsg);
```

:::

## 3. 处理房间状态、已读与未读数

聊天室消息用于在线互动，不能直接套用单聊的离线消息、已读回执和持久会话未读数模型。离线期间错过的消息不作为房间当前状态的依据；进房后通过业务房间信息与 KV 恢复公告、麦位和规则。

消息列表中的未查看提示可由应用按当前在线会话维护，但不要把该计数宣称为所有成员的可靠未读统计。历史消息展示能力及保存策略应按实际产品配置确认，不能将 CMD 作为历史事件日志。

### 消息展示与业务结果

按消息 ID 去重，失败消息保留重试入口。礼物消息仅用于播放动效或展示卡片；送礼金额、余额和榜单以服务端账本为准。聊天室被踢、封禁、解散和 IM 禁言要分别提示；禁止文字消息不等于禁止 RTC 发言。

### 消息洪峰与优先级

单个聊天室 **每秒消息数超过 20 条时会触发丢弃策略**：先丢弃低优先级消息，再按发送时间丢弃较晚发送的消息。高并发房间应区分消息优先级，以降低礼物、公告和麦位动作消息被丢弃的概率。

- 弹幕、普通聊天：普通优先级。
- 礼物、房主公告、系统提示：高优先级。
- 麦位控制（申请、批准、邀请、抱麦、踢麦）：高优先级，避免在集中进房时排在弹幕消息之后。
- 统计、埋点类旁路消息：低优先级，允许丢弃。

:::tip
**投递可靠性：** 高优先级只能降低消息被丢弃的概率，不保证消息必达。送礼、上麦等重要操作必须以服务端处理结果为准，不能仅根据消息送达判断成功。
:::

### 房间秩序：禁言、踢出、黑名单

禁言、移除成员、加入黑名单、添加管理员、更新公告和解散房间等管理操作均由服务端调用 REST 接口完成，客户端负责提交请求与刷新界面。

| 动作 | 方法 | 关键参数/说明 |
| --- | --- | --- |
| 禁言成员（支持批量） | `POST /chatrooms/{chatroom_id}/mute` | `mute_duration` 毫秒；`0` 解除禁言，`-1` 永久禁言 |
| 移除单个成员 | `DELETE /chatrooms/{chatroom_id}/users/{username}` | 被移除者收到“被移出”事件（Android `onRemovedFromChatRoom`、iOS `didDismissFromChatroom`、Web `removeMember`、鸿蒙 `onRemovedFromChatroom`） |
| 加入黑名单 | `POST /chatrooms/{chatroom_id}/blocks/users/{username}` | 黑名单成员无法再加入该房间 |
| 添加管理员 | `POST /chatrooms/{chatroom_id}/admin` | 房主+管理员最多 100 人 |
| 更新公告 | `POST /chatrooms/{chatroom_id}/announcement` | 公告上限 512 字符 |
| 解散房间 | `DELETE /chatrooms/{chatroom_id}` | App Token 调用，接口本身不校验房主身份，业务侧自行校验 |

:::tip
**管理操作的作用范围：** IM 禁言仅限制消息发送，不限制 RTC 音频发布。需要停止用户发言时，必须同时将用户移下麦位或在 RTC 端静音。移除成员后，该用户仍可重新加入房间；如需禁止再次加入，必须同时将其加入黑名单。产品文案应明确这些区别。
:::

<details id="可选消息能力与开通方式">
<summary>可选消息能力与开通方式</summary>

<a id="增值能力概览"></a>

**增值能力概览**

| 能力 | 开通入口 | 是否需要写代码 | 语聊房适用场景 | 验收方式 |
| --- | --- | --- | --- | --- |
| 内容审核 | 控制台：应用 → 管理 → 增值服务 → 内容审核 | **0 行**，服务端自动审核 | 房名、公告、弹幕、礼物文案、自定义消息 | 发违规文本，确认被拦截/替换 |
| 消息翻译 | 联系环信商务开通 | 1 个 REST 调用 | 跨语言房间的弹幕互译 | 中英互译返回正确 |
| 语音转文字 | 联系环信商务开通 | 1 个 SDK 方法 | 语音消息转文本（ **不是** 麦位上的实时语音） | 60 秒内语音消息能返回识别文本 |
| 即时推送 | 控制台 → 消息推送 → 即时推送 | 1 个 REST 调用 | 开播提醒、活动召回、全服公告 | 终止 App 进程后仍能收到通知，点击后可进入目标房间 |

:::tip
**语音转文字的适用范围：** 该能力处理 **已发送成功的语音消息** 或 **本地语音文件**，不处理麦位上的实时音频流。房间内的实时字幕需要另行接入实时 ASR 服务。
:::

<a id="内容审核"></a>

**内容审核**

开通内容审核后，服务端会自动审核相关消息，客户端无需修改发送逻辑。审核范围包括房间名、公告、弹幕和礼物文案。

**开通步骤**

1. 控制台进入“应用列表 → 管理 → 增值服务 → 内容审核”。
2. 按需开通：文本、图片、音频、视频、消息举报。语聊房至少要开 **文本 + 图片** （弹幕与封面），有语音消息就再开 **音频**。
3. 在“审核规则”页配置规则与处置方式（拦截、替换、仅记录）。
4. 自定义消息审核需 **先开通文本与图片审核**，再联系环信商务开通自定义消息审核；未完成该步骤时，礼物类自定义消息不会被审核。麦位信令使用 CMD，不保存到本地数据库，也不属于内容审核范围；服务端应在写入 KV 前校验信令权限与合法性。

**审核范围与命中表现**

| 对象 | 审核字段 | 命中后 |
| --- | --- | --- |
| 文本/图片/音频消息 | 消息体 `body` | 按规则拦截或替换 |
| 自定义消息 | `body`（重点），`ext` 为业务透传字段 | 需单独开通自定义消息审核 |
| 房间名/公告 | 对应字段 | 按规则处置 |

:::tip
**字段划分：** 业务逻辑字段存放在 `ext` 中，`body` 仅存放需要展示的内容，以减少内容审核对业务处理的影响，并避免 `body` 中的 JSON 影响审核判断。不展示给用户的动作信令应使用透传消息（CMD），不占用内容审核与消息存储资源。
:::

**审核拦截后的客户端表现：** 消息被服务端拦截时，发送方可能收到失败结果或无法收到回执。若需要向发送方展示替换后的内容，应联系环信商务开通相应能力，并在客户端启用“使用替换后的消息内容”策略。默认情况下，发送方看到的仍是发送原文。因此，接收方未响应时，还应检查内容审核结果，不能直接判断为网络故障。

<a id="消息翻译"></a>

**消息翻译**

翻译由 Microsoft Azure 翻译服务提供，需要联系环信商务开通；只支持 **文本消息**，图片、语音、自定义消息都不在范围内。

- 单次上限：`text` 字符数 × 目标语言数量 ≤ 10,000。
- 频率上限：100 次/秒/App Key。
- 语言代码应通过“获取翻译语言列表”接口获取，不应手动填写。

```bash
# 查询支持的语言
curl -X GET 'https://a1.easemob.com/your_org/your_app/translate/support/language' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN'

# 翻译一条弹幕：一条文本 -> 两种目标语言
curl -X POST 'https://a1.easemob.com/your_org/your_app/translate' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '{
    "from": "zh-Hans",
    "text": "欢迎来到深夜电台，一起聊聊天",
    "to": ["en", "ja"]
  }'
```

**语聊房集成建议**

- 仅在 **跨语言房间** 开启消息翻译，并通过房间配置控制开关，不应全局默认开启。
- 服务端调用翻译接口，并按 `messageId` 缓存同一条消息的翻译结果，以减少重复请求与额度消耗。
- 客户端提供“原文/译文”切换并保留原文，以便用户核对原始内容。
- 翻译失败时显示原文并给出简要提示，不应将弹幕内容置空。

<a id="语音转文字"></a>

**语音转文字**

语音转文字适用于用户不便收听语音的场景，例如礼物附言、私聊语音和房内语音留言。**该能力不适用于麦位上的实时语音**。

**开通与版本**：语音转文字为增值服务，需联系环信商务开通；客户端要求 SDK 4.21.0 及以上。

**使用限制**

| 限制 | 数值 |
| --- | --- |
| 单个本地语音文件大小 | ≤10 MB |
| 音频时长 | ≤60 秒 |
| 调用频率 | 语音消息转文字 + 语音文件转文字合计 50 次/秒/App Key |
| 支持格式（语音消息） | AMR、MP3、WAV、M4A、AAC； **不支持 PCM 语音消息** |
| 支持格式（本地文件） | AMR、MP3、WAV、M4A、AAC、 **PCM** （PCM 无文件头，必须传采样率/位深/声道） |

:::tip
**建议用 MP3 或 PCM**：官方明确推荐标准 MP3（语音消息）与 PCM/MP3（本地文件）以获得更好性能；PCM 本地文件必须传采样率、位深、声道等参数。
:::

::: tabs#code

@tab Android

```kotlin
// 仅支持已发送成功的语音消息；结果可从 EMVoiceMessageBody#getText() 读取持久化文本
EMClient.getInstance().chatManager().voiceMessageToText(voiceMessage, object : EMValueCallBack<String> {
    override fun onSuccess(value: String) {
        val body = voiceMessage.body as EMVoiceMessageBody
        renderAsr(body.text)     // 持久化文本
    }
    override fun onError(error: Int, errorMsg: String) {
        showTranscribeFailed(error)
    }
})
```

@tab iOS

```swift
// voiceMessageToText:completion:，结果同样可从 EMVoiceMessageBody.text 读取
EMClient.shared().chatManager?.voiceMessageToText(voiceMessage) { text, error in
    if let error = error { return showTranscribeFailed(error.code) }
    if let body = voiceMessage.body as? EMVoiceMessageBody {
        renderAsr(body.text ?? text ?? "")
    }
}
```

@tab Web

```javascript
// 异步接口，结果在 res.data.text；不会回写到原消息体
const res = await WebIM.conn.voiceMessageToText(messageBody);
renderAsr(res.data.text);
```

@tab HarmonyOS

```typescript
// HarmonyOS 端语音转文字支持范围以官方文档为准；未开通时请在 UI 层隐藏入口
// 相关能力见 value-added/stt 分区的 HarmonyOS 页
```

:::

**常见失败码（各平台错误码不同）**：Android/iOS 为 `400 FILE_NOT_FOUND`（附件不存在）、`401 FILE_INVALID`（文件无效或格式不支持）、`403 FILE_DOWNLOAD_FAILED`（服务端拉取附件失败）、`408 FILE_DURATION_TOO_LONG`（超 60 秒）、`409 FILE_VOICE_TO_TEXT_FAILED`（识别失败）；Web 为 `410 FILE_NOT_FOUND`、`411 FILE_TOO_LARGE`（超 10MB），没有 400/401。Android/iOS 与 Web 共有的 `408`、`409` 错误码含义一致。应根据各平台的错误码分别提供提示，不得直接使用其他平台的码表，也不应统一显示为“转换失败”。

</details>

## 检查集成结果

- 两个在线账号互发文本，接收端仅展示目标房间的消息。
- 文本、礼物、系统提示与 CMD 分别路由，CMD 不进入可见聊天列表。
- 高流量下按优先级处理，丢失展示消息不会改变余额或麦位归属。
- 重连后恢复 KV 与业务状态，不依赖离线期间的聊天室消息补齐状态。
- 禁言、踢出和黑名单分别验证，RTC 端同步执行相应业务处置。
- 按需验证审核拦截、译文回退原文及语音文件转文字；实时音频字幕需另接实时 ASR。

<details id="消息相关常见问题">
<summary>消息相关常见问题</summary>

<a id="q5-单聊正常-但聊天室消息无法送达时如何排查"></a>

**Q5：单聊正常，但聊天室消息无法送达时如何排查？**
先检查 `chatType` 是否显式设置为 `chatRoom`；Web 端缺少该字段时会按单聊处理。再检查发送方是否被禁言，以及消息是否因发送量超过上限而被丢弃。

<a id="q7-语音转文字能力是否支持麦位上的实时语音字幕"></a>

**Q7：语音转文字能力是否支持麦位上的实时语音字幕？**
本文的语音转文字能力不支持实时字幕，仅处理已发送的语音消息和本地语音文件。实时字幕需另行接入实时自动语音识别（ASR）服务。

</details>
