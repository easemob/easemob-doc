# 自定义 IM 信令接入

[服务端编排接口、频道与凭证约定见参考呼叫协议。](/solution/1v1_video/call_protocol.html)

## 通话流程图

下图展示自建信令路线的完整通话流程。图中的 /call/* 为业务服务端自定义接口，各端具体实现见后续章节。

![img](/images/solution/1v1_video/1v1_video_signaling_time_sequence_chart.png)

## 通话流程

### 1. 初始化 IM 并登录

:::: tabs#code

@tab Android


初始化 IM SDK，使用业务服务端下发的 `userId + token` 登录，并注册消息监听。Android 可使用 `EMClient` / `EMOptions`。

```kotlin
import com.hyphenate.chat.EMClient
import com.hyphenate.chat.EMCallBack
import com.hyphenate.chat.EMOptions

val options = EMOptions().apply {
    appKey = "org#app"
    autoLogin = false
}
EMClient.getInstance().init(applicationContext, options)

EMClient.getInstance().loginWithToken(userId, token, object : EMCallBack {
    override fun onSuccess() { /* 可开始收发消息 */ }
    override fun onError(code: Int, error: String?) { }
})
```

自建信令使用 CMD 消息传递接听、拒绝、取消与挂断状态。收到 CMD 后，以 `callId + action` 去重，再交给通话状态机；CMD 不保存、不参与消息漫游。

官方文档入口：[登录与鉴权](https://doc.easemob.com/v4/android/login.html)。


@tab iOS


初始化 IM SDK，使用业务服务端下发的 `userId + token` 登录，并注册消息监听。配置 APNs 证书名称，供离线消息与来电提醒使用。

```swift
import HyphenateChat

let options = EMOptions(appkey: "org#app")
options.apnsCertName = "Your_APNS_Product"
EMClient.shared().initializeSDK(with: options)

EMClient.shared().login(withUsername: userId, token: token) { _, error in
    if let error = error {
        print("login failed: \(error.errorDescription ?? "")")
    }
}
```

自建信令使用 CMD 消息传递接听、拒绝、取消与挂断状态。收到 CMD 后，以 `callId + action` 去重，再交给通话状态机；CMD 不保存、不参与消息漫游。

官方文档入口：[登录与鉴权](https://doc.easemob.com/v4/ios/login.html)。


@tab Web


初始化 IM 连接，注册消息监听，再使用业务服务端下发的 `userId + token` 登录。Web 页面关闭后，通过消息漫游补齐离线消息。

```javascript
import WebIM from 'easemob-websdk';

const conn = new WebIM.connection({ appKey: 'org#app' });

conn.addEventHandler('message', {
  onTextMessage: (message) => {
    // message.type: 'txt' | 'img' | 'audio' | 'video' | 'custom' ...
    handleIncoming(message);
  },
});

await conn.open({ user: userId, accessToken: token });
```

自建信令使用 CMD 消息传递接听、拒绝、取消与挂断状态。收到 CMD 后，以 `callId + action` 去重，再交给通话状态机；CMD 不保存、不参与消息漫游。

官方文档入口：[登录与鉴权](https://doc.easemob.com/v4/web/login.html)。


@tab HarmonyOS


HarmonyOS 使用 `ChatClient.getInstance().init(...)` 初始化，使用 `loginWithToken(...)` 登录，并通过 `onCmdMessageReceived` 接收 CMD。注册监听器后，按 `callId + action` 去重，再交给通话状态机。

官方文档入口：[HarmonyOS 初始化](https://doc.easemob.com/v4/harmonyos/initialization.html)｜[HarmonyOS 登录](https://doc.easemob.com/v4/harmonyos/login.html)｜[发送消息](https://doc.easemob.com/v4/harmonyos/message_send.html)｜[接收消息](https://doc.easemob.com/v4/harmonyos/message_receive.html)。


::::

### 2. 初始化 RTC 引擎并注册监听

:::: tabs#code

@tab Android


适用范围：RTC Android 4.7.1 与 IM Android 4.x 的调用方式（核对日期：2026-11-30）。本步骤使用本端已登录的 IM 连接和服务端分配的通话参数。`call`、`callee` 分别是主叫调用 `/call/create`、被叫调用 `/call/{callId}/accept` 的返回值；下文 `params` 指当前端持有的对应参数，`currentCall` 指本地通话状态，`receivedAction` 来自收到的 CMD。`api.*`、界面、计时和心跳函数属于业务代码；代码块只展示 SDK 的最小调用位置。工程集成时以实际锁定版本的类型定义为准。

**初始化 RTC 引擎并注册监听**

IM 登录成功后创建一次 RTC 引擎，注册事件，再申请权限和配置本地预览；每通入会前启动预览，结束时停止预览。后续通话复用引擎，不在每次来电时重新创建。Web 的 `user-published` 监听须早于首次 `join`。

```kotlin
val cfg = RtcEngineConfig().apply {
    mContext = applicationContext
    mAppId = appId
    mEventHandler = rtcHandler // 实现 IRtcEngineEventHandler
}
val rtc = RtcEngine.create(cfg) // IM 登录后创建一次
rtc.enableVideo()
rtc.setupLocalVideo(VideoCanvas(localView, VideoCanvas.RENDER_MODE_FIT, 0))
```


@tab iOS


适用范围：RTC iOS 4.7.1 与 IM iOS 4.x 的调用方式（核对日期：2026-11-30）。本步骤使用本端已登录的 IM 连接和服务端分配的通话参数。`call`、`callee` 分别是主叫调用 `/call/create`、被叫调用 `/call/{callId}/accept` 的返回值；下文 `params` 指当前端持有的对应参数，`currentCall` 指本地通话状态，`receivedAction` 来自收到的 CMD。`api.*`、界面、计时和心跳函数属于业务代码；代码块只展示 SDK 的最小调用位置。工程集成时以实际锁定版本的类型定义为准。

**初始化 RTC 引擎并注册监听**

IM 登录成功后创建一次 RTC 引擎，注册事件，再申请权限和配置本地预览；每通入会前启动预览，结束时停止预览。后续通话复用引擎，不在每次来电时重新创建。Web 的 `user-published` 监听须早于首次 `join`。

```swift
let rtc = AgoraRtcEngineKit.sharedEngine(withAppId: appId, delegate: self)
rtc.enableVideo()
let localCanvas = AgoraRtcVideoCanvas()
localCanvas.view = localView
rtc.setupLocalVideo(localCanvas)
// IM 登录后初始化一次；先申请摄像头和麦克风权限
```


@tab Web


适用范围：RTC Web 4.24.10 与 IM Web 4.x 的调用方式（核对日期：2026-11-30）。本步骤使用本端已登录的 IM 连接和服务端分配的通话参数。`call`、`callee` 分别是主叫调用 `/call/create`、被叫调用 `/call/{callId}/accept` 的返回值；下文 `params` 指当前端持有的对应参数，`currentCall` 指本地通话状态，`receivedAction` 来自收到的 CMD。`api.*`、界面、计时和心跳函数属于业务代码；代码块只展示 SDK 的最小调用位置。工程集成时以实际锁定版本的类型定义为准。

**初始化 RTC 引擎并注册监听**

IM 登录成功后创建一次 RTC 引擎，注册事件，再申请权限和配置本地预览；每通入会前启动预览，结束时停止预览。后续通话复用引擎，不在每次来电时重新创建。Web 的 `user-published` 监听须早于首次 `join`。

```javascript
const rtc = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
let localTracks = [];
rtc.on('user-published', onUserPublished); // 必须在首次 join 前注册
rtc.on('user-left', onUserLeft);
rtc.on('connection-state-change', onConnectionStateChange);
rtc.on('token-privilege-will-expire', renewCurrentCallToken);
```


@tab HarmonyOS


适用范围：RTC HarmonyOS `@shengwang/rtc-full` 当前官方 API 与 IM HarmonyOS 1.x 的调用方式（核对日期：2026-11-30）。RTC 包版本须在工程中锁定。本步骤使用本端已登录的 IM 连接和服务端分配的通话参数。`call`、`callee` 分别是主叫调用 `/call/create`、被叫调用 `/call/{callId}/accept` 的返回值；下文 `params` 指当前端持有的对应参数，`currentCall` 指本地通话状态，`receivedAction` 来自收到的 CMD。`api.*`、界面、计时和心跳函数属于业务代码；代码块只展示 SDK 的最小调用位置。工程集成时以实际锁定版本的类型定义为准。

**初始化 RTC 引擎并注册监听**

IM 登录成功后创建一次 RTC 引擎，注册事件，再申请权限和配置本地预览；每通入会前启动预览，结束时停止预览。后续通话复用引擎，不在每次来电时重新创建。Web 的 `user-published` 监听须早于首次 `join`。

```typescript
let rtcHandler = {
  onJoinChannelSuccess: onLocalJoined,
  onUserJoined: onRemoteJoined,
  onUserOffline: onRemoteLeft,
  onConnectionStateChanged: onConnectionChanged,
};
let cfg = new RtcEngineConfig();
cfg.mContext = context;
cfg.mAppId = appId;
cfg.mEventHandler = rtcHandler; // 先设置回调，再创建引擎
let rtc = RtcEngine.create(cfg);
rtc.enableVideo();
rtc.setupLocalVideo(new VideoCanvas('local')); // XComponent 的 ID
```


::::

### 3. 主叫申请通话并发送邀请

:::: tabs#code

@tab Android


主叫先调用业务服务端 `/call/create`，取得 `callId`、`channel`、本端 `uid` 和 RTC Token；再用 IM 文本消息发送邀请。消息扩展只携带 `callId`、`channel`、`media`，不携带 RTC Token。服务端需先完成在线状态、黑名单、忙碌和频次校验。

```kotlin
val call = api.createCall(peerId, "video") // 返回 callId/channel/uid/rtcToken/appId
val invite = EMMessage.createTextSendMessage("邀请你进行视频通话", peerId).apply {
    setAttribute("callId", call.callId)
    setAttribute("channel", call.channel)
    setAttribute("media", "video")
}
EMClient.getInstance().chatManager().sendMessage(invite)
```


@tab iOS


主叫先调用业务服务端 `/call/create`，取得 `callId`、`channel`、本端 `uid` 和 RTC Token；再用 IM 文本消息发送邀请。消息扩展只携带 `callId`、`channel`、`media`，不携带 RTC Token。服务端需先完成在线状态、黑名单、忙碌和频次校验。

```swift
let call = try await api.createCall(peerId: peerId, media: "video")
let body = EMTextMessageBody(text: "邀请你进行视频通话")
let msg = EMChatMessage(conversationID: peerId, body: body,
                        ext: ["callId": call.callId, "channel": call.channel, "media": "video"])
msg.chatType = .chat
EMClient.shared().chatManager?.sendMessage(msg, progress: nil, completion: nil)
```


@tab Web


主叫先调用业务服务端 `/call/create`，取得 `callId`、`channel`、本端 `uid` 和 RTC Token；再用 IM 文本消息发送邀请。消息扩展只携带 `callId`、`channel`、`media`，不携带 RTC Token。服务端需先完成在线状态、黑名单、忙碌和频次校验。

```javascript
const call = await api.createCall({ peerId, media: 'video' });
await conn.send(WebIM.message.create({
  type: 'txt', to: peerId, chatType: 'singleChat',
  msg: '邀请你进行视频通话',
  ext: { callId: call.callId, channel: call.channel, media: 'video' },
}));
```


@tab HarmonyOS


主叫先调用业务服务端 `/call/create`，取得 `callId`、`channel`、本端 `uid` 和 RTC Token；再用 IM 文本消息发送邀请。消息扩展只携带 `callId`、`channel`、`media`，不携带 RTC Token。服务端需先完成在线状态、黑名单、忙碌和频次校验。

```typescript
let call = await api.createCall(peerId, 'video');
let msg = ChatMessage.createTextSendMessage(peerId, '邀请你进行视频通话');
let ext = new Map<string, MessageExtType>();
ext.set('callId', call.callId);
ext.set('channel', call.channel);
ext.set('media', 'video');
msg?.setExt(ext);
if (msg) ChatClient.getInstance().chatManager()?.sendMessage(msg);
```


::::

### 4. 接听或拒绝邀请

:::: tabs#code

@tab Android


被叫在 IM 登录成功后调用监听注册函数，并在等待来电前完成注册；随后从文本邀请读取 `callId` 并展示来电页。点击接听时先调用 `/call/{callId}/accept` 领取本端入会参数，再发送 `call_accept` CMD；拒绝时发送 `call_reject`，不加入 RTC 频道。振铃 30 秒无响应，主叫发送 `call_cancel` 并结束本次呼叫。

CMD 回调实现见 [确认信令并停止重发](/solution/1v1_video/implement_im_signaling.html#_6-确认信令并停止重发)；本段监听与该回调需由同一对象实现。

```kotlin
// 将本段和“确认信令并停止重发”的 CMD 回调实现放在同一个 EMMessageListener 中。
val callMessageListener = object : EMMessageListener {
    override fun onMessageReceived(messages: MutableList<EMMessage>) {
        messages.forEach { msg ->
            val callId = msg.getStringAttribute("callId", null) ?: return@forEach
            showIncomingCall(msg.from, callId)
        }
    }
    override fun onCmdMessageReceived(messages: MutableList<EMMessage>) {
        handleCmdMessages(messages)
    }
}
fun registerCallMessages() {
    EMClient.getInstance().chatManager().addMessageListener(callMessageListener)
}
// 点击接听；拒接时将 action 改为 call_reject。
val callee = api.acceptCall(callId)
val cmd = EMMessage.createSendMessage(EMMessage.Type.CMD).apply {
    to = peerId
    addBody(EMCmdMessageBody("call_accept"))
    setAttribute("callId", callId)
}
EMClient.getInstance().chatManager().sendMessage(cmd)
```


@tab iOS


被叫在 IM 登录成功后调用监听注册函数，并在等待来电前完成注册；随后从文本邀请读取 `callId` 并展示来电页。点击接听时先调用 `/call/{callId}/accept` 领取本端入会参数，再发送 `call_accept` CMD；拒绝时发送 `call_reject`，不加入 RTC 频道。振铃 30 秒无响应，主叫发送 `call_cancel` 并结束本次呼叫。

CMD 回调实现见 [确认信令并停止重发](/solution/1v1_video/implement_im_signaling.html#_6-确认信令并停止重发)；本段监听与该回调需由同一对象实现。

```swift
// 在等待来电前注册 EMChatManagerDelegate；本段和“确认信令并停止重发”的 CMD 回调由同一对象实现。
func registerCallMessages() {
    EMClient.shared().chatManager?.add(self, delegateQueue: nil)
}
func messagesDidReceive(_ messages: [EMChatMessage]) {
    for msg in messages {
        guard let callId = msg.ext?["callId"] as? String else { continue }
        showIncomingCall(from: msg.from, callId: callId)
    }
}
let callee = try await api.acceptCall(callId: callId)
let body = EMCmdMessageBody(action: "call_accept") // 拒接改为 call_reject
let cmd = EMChatMessage(conversationID: peerId, body: body, ext: ["callId": callId])
cmd.chatType = .chat
EMClient.shared().chatManager?.sendMessage(cmd, progress: nil, completion: nil)
```


@tab Web


被叫在 IM 登录成功后调用监听注册函数，并在等待来电前完成注册；随后从文本邀请读取 `callId` 并展示来电页。点击接听时先调用 `/call/{callId}/accept` 领取本端入会参数，再发送 `call_accept` CMD；拒绝时发送 `call_reject`，不加入 RTC 频道。振铃 30 秒无响应，主叫发送 `call_cancel` 并结束本次呼叫。

```javascript
conn.addEventHandler('call-signals', {
  onTextMessage: (msg) => {
    if (msg.ext?.callId) showIncomingCall(msg.from, msg.ext.callId);
  },
  onCmdMessage: (msg) => handleCallAction(msg.action, msg.ext, msg.from),
});
const callee = await api.acceptCall(callId);
await sendCmd(peerId, 'call_accept', { callId }); // 拒接用 call_reject
```


@tab HarmonyOS


被叫在 IM 登录成功后调用监听注册函数，并在等待来电前完成注册；随后从文本邀请读取 `callId` 并展示来电页。点击接听时先调用 `/call/{callId}/accept` 领取本端入会参数，再发送 `call_accept` CMD；拒绝时发送 `call_reject`，不加入 RTC 频道。振铃 30 秒无响应，主叫发送 `call_cancel` 并结束本次呼叫。

```typescript
ChatClient.getInstance().chatManager()?.addMessageListener({
  onMessageReceived: (messages: ChatMessage[]) => {
    messages.forEach(msg => showIncomingCall(msg.getFrom(), msg.ext().get('callId')));
  },
  onCmdMessageReceived: (messages: ChatMessage[]) => handleCmdMessages(messages),
});
let callee = await api.acceptCall(callId);
let cmd = ChatMessage.createSendMessage(peerId, new CmdMessageBody('call_accept'), ChatType.Chat);
cmd?.setExt(new Map([['callId', callId]])); // 拒接改为 call_reject
if (cmd) ChatClient.getInstance().chatManager()?.sendMessage(cmd);
```


::::

### 5. 加入 RTC 并发布媒体

:::: tabs#code

@tab Android


主叫收到 `call_accept` 后使用 `/call/create` 保存的参数，被叫使用 `/call/{callId}/accept` 的返回值。双端的 `appId`、`channel` 相同，`uid` 和 RTC Token 各自独立；每个 `callId` 只允许执行一次入会。原生端在 `ChannelMediaOptions` 中设置发布与自动订阅，入会时即开始发布。接听后 10 秒未成功入会时按失败结束。

```kotlin
val options = ChannelMediaOptions().apply {
    publishMicrophoneTrack = true
    publishCameraTrack = true // 语音通话设为 false
    autoSubscribeAudio = true
    autoSubscribeVideo = true
}
// 主叫用 createCall 的返回值；被叫用 acceptCall 的返回值。
rtc.startPreview() // 每通开始前启动；结束时 stopPreview()
rtc.joinChannel(params.rtcToken, params.channel, params.uid, options)
```


@tab iOS


主叫收到 `call_accept` 后使用 `/call/create` 保存的参数，被叫使用 `/call/{callId}/accept` 的返回值。双端的 `appId`、`channel` 相同，`uid` 和 RTC Token 各自独立；每个 `callId` 只允许执行一次入会。原生端在 `ChannelMediaOptions` 中设置发布与自动订阅，入会时即开始发布。接听后 10 秒未成功入会时按失败结束。

```swift
let options = AgoraRtcChannelMediaOptions()
options.publishMicrophoneTrack = true
options.publishCameraTrack = true // 语音通话设为 false
options.autoSubscribeAudio = true
options.autoSubscribeVideo = true
// 主叫用 createCall 的返回值；被叫用 acceptCall 的返回值。
rtc.startPreview() // 每通开始前启动；结束时 stopPreview()
rtc.joinChannel(byToken: params.rtcToken, channelId: params.channel,
                uid: UInt(params.uid), mediaOptions: options)
```


@tab Web


主叫收到 `call_accept` 后使用 `/call/create` 保存的参数，被叫使用 `/call/{callId}/accept` 的返回值。双端的 `appId`、`channel` 相同，`uid` 和 RTC Token 各自独立；每个 `callId` 只允许执行一次入会。Web 端先 `join`，再创建本地麦克风和摄像头轨道并调用 `publish`；语音通话不创建摄像头轨道。接听后 10 秒未成功入会时按失败结束。

```javascript
// 主叫收到 call_accept 后用 call；被叫点击接听后用 callee。
await rtc.join(params.appId, params.channel, params.rtcToken, params.uid);
const mic = await AgoraRTC.createMicrophoneAudioTrack();
const tracks = [mic];
if (currentCall.media === 'video') tracks.push(await AgoraRTC.createCameraVideoTrack());
await rtc.publish(tracks);
tracks.find(track => track.trackMediaType === 'video')?.play('local-video');
localTracks = tracks; // 本通挂断时逐条 close()
```


@tab HarmonyOS


主叫收到 `call_accept` 后使用 `/call/create` 保存的参数，被叫使用 `/call/{callId}/accept` 的返回值。双端的 `appId`、`channel` 相同，`uid` 和 RTC Token 各自独立；每个 `callId` 只允许执行一次入会。原生端在 `ChannelMediaOptions` 中设置发布与自动订阅，入会时即开始发布。接听后 10 秒未成功入会时按失败结束。

```typescript
let options = new ChannelMediaOptions();
options.publishMicrophoneTrack = true;
options.publishCameraTrack = true; // 语音通话设为 false
options.autoSubscribeAudio = true;
options.autoSubscribeVideo = true;
// 主叫用 createCall 的返回值；被叫用 acceptCall 的返回值。
rtc.startPreview(); // 每通开始前启动；结束时 stopPreview()
rtc.joinChannelWithOptions(params.rtcToken, params.channel, params.uid, options);
```


::::

### 6. 确认信令并停止重发

:::: tabs#code

@tab Android


收到 `call_accept`、`call_reject` 或 `call_end` 后，按动作返回 `call_ack`（`stage` 分别为 `accept`、`reject`、`end`）。发送方 3 秒内未收到 ACK 可重发，最多重试 2 次；以 `callId + action` 去重，避免重复入会或重复结束。此处的 ACK、重试和去重由业务状态机实现。

```kotlin
fun handleCmdMessages(messages: MutableList<EMMessage>) {
    messages.forEach { msg ->
        val action = (msg.body as? EMCmdMessageBody)?.action() ?: return@forEach
        val callId = msg.getStringAttribute("callId", null) ?: return@forEach
        if (action == "call_accept") joinRtc(callerParams) // 主叫入会
        if (action == "call_end") endLocalCall(callId)
        if (action in setOf("call_accept", "call_reject", "call_end")) {
            val ack = EMMessage.createSendMessage(EMMessage.Type.CMD).apply {
                to = msg.from
                addBody(EMCmdMessageBody("call_ack"))
                setAttribute("callId", callId)
                setAttribute("stage", action.removePrefix("call_"))
            }
            EMClient.getInstance().chatManager().sendMessage(ack)
        }
    }
}
```


@tab iOS


收到 `call_accept`、`call_reject` 或 `call_end` 后，按动作返回 `call_ack`（`stage` 分别为 `accept`、`reject`、`end`）。发送方 3 秒内未收到 ACK 可重发，最多重试 2 次；以 `callId + action` 去重，避免重复入会或重复结束。此处的 ACK、重试和去重由业务状态机实现。

```swift
func cmdMessagesDidReceive(_ messages: [EMChatMessage]) {
    for msg in messages {
        guard let body = msg.body as? EMCmdMessageBody,
              let callId = msg.ext?["callId"] as? String else { continue }
        if body.action == "call_accept" { joinRtc(callerParams) }
        if body.action == "call_end" { endLocalCall(callId) }
        if ["call_accept", "call_reject", "call_end"].contains(body.action) {
            let stage = body.action.replacingOccurrences(of: "call_", with: "")
            let ack = EMChatMessage(conversationID: msg.from,
                                    body: EMCmdMessageBody(action: "call_ack"),
                                    ext: ["callId": callId, "stage": stage])
            ack.chatType = .chat
            EMClient.shared().chatManager?.sendMessage(ack, progress: nil, completion: nil)
        }
    }
}
```


@tab Web


收到 `call_accept`、`call_reject` 或 `call_end` 后，按动作返回 `call_ack`（`stage` 分别为 `accept`、`reject`、`end`）。发送方 3 秒内未收到 ACK 可重发，最多重试 2 次；以 `callId + action` 去重，避免重复入会或重复结束。此处的 ACK、重试和去重由业务状态机实现。

```javascript
async function sendCmd(to, action, ext) {
  await conn.send(WebIM.message.create({
    type: 'cmd', to, chatType: 'singleChat', action, ext,
  }));
}
const stage = receivedAction.replace('call_', ''); // accept / reject / end
await sendCmd(peerId, 'call_ack', { callId, stage });
```


@tab HarmonyOS


收到 `call_accept`、`call_reject` 或 `call_end` 后，按动作返回 `call_ack`（`stage` 分别为 `accept`、`reject`、`end`）。发送方 3 秒内未收到 ACK 可重发，最多重试 2 次；以 `callId + action` 去重，避免重复入会或重复结束。此处的 ACK、重试和去重由业务状态机实现。

```typescript
let stage = receivedAction.replace('call_', ''); // accept / reject / end
let ack = ChatMessage.createSendMessage(peerId, new CmdMessageBody('call_ack'), ChatType.Chat);
ack?.setExt(new Map([['callId', callId], ['stage', stage]]));
if (ack) ChatClient.getInstance().chatManager()?.sendMessage(ack);
```


::::

### 7. 结束与资源释放

:::: tabs#code

@tab Android


本地主动挂断时发送 `call_end` CMD；主叫在振铃期取消时发送 `call_cancel`，被叫拒绝时发送 `call_reject`。已入会的一方主动离会并停止采集；未入会的路径只关闭来电界面和计时器。远端收到结束 CMD 后执行同一清理逻辑，不回发 `call_end`。RTC 引擎保留供下一通复用，仅应用不再使用 RTC 时销毁。

```kotlin
// 本地主动挂断；远端 call_end 只执行离会，不再回发 call_end。
val end = EMMessage.createSendMessage(EMMessage.Type.CMD).apply {
    to = peerId
    addBody(EMCmdMessageBody("call_end"))
    setAttribute("callId", callId)
    setAttribute("reason", reason)
}
EMClient.getInstance().chatManager().sendMessage(end)
rtc.stopPreview()
rtc.leaveChannel()
```


@tab iOS


本地主动挂断时发送 `call_end` CMD；主叫在振铃期取消时发送 `call_cancel`，被叫拒绝时发送 `call_reject`。已入会的一方主动离会并停止采集；未入会的路径只关闭来电界面和计时器。远端收到结束 CMD 后执行同一清理逻辑，不回发 `call_end`。RTC 引擎保留供下一通复用，仅应用不再使用 RTC 时销毁。

```swift
// 本地主动挂断；远端 call_end 只执行离会。
let end = EMChatMessage(conversationID: peerId,
                        body: EMCmdMessageBody(action: "call_end"),
                        ext: ["callId": callId, "reason": reason])
end.chatType = .chat
EMClient.shared().chatManager?.sendMessage(end, progress: nil, completion: nil)
rtc.stopPreview()
rtc.leaveChannel(nil)
```


@tab Web


本地主动挂断时发送 `call_end` CMD；主叫在振铃期取消时发送 `call_cancel`，被叫拒绝时发送 `call_reject`。已入会的一方主动离会并停止采集；未入会的路径只关闭来电界面和计时器。远端收到结束 CMD 后执行同一清理逻辑，不回发 `call_end`。RTC 引擎保留供下一通复用，仅应用不再使用 RTC 时销毁。

```javascript
// 本地主动挂断；远端 call_end 只执行 leave 和轨道 close。
await sendCmd(peerId, 'call_end', { callId, reason });
try { await rtc.leave(); }
finally { localTracks.forEach(track => track.close()); localTracks = []; }
```


@tab HarmonyOS


本地主动挂断时发送 `call_end` CMD；主叫在振铃期取消时发送 `call_cancel`，被叫拒绝时发送 `call_reject`。已入会的一方主动离会并停止采集；未入会的路径只关闭来电界面和计时器。远端收到结束 CMD 后执行同一清理逻辑，不回发 `call_end`。RTC 引擎保留供下一通复用，仅应用不再使用 RTC 时销毁。

```typescript
// 本地主动挂断；远端 call_end 只执行离会。
let end = ChatMessage.createSendMessage(peerId, new CmdMessageBody('call_end'), ChatType.Chat);
end?.setExt(new Map([['callId', callId], ['reason', reason]]));
if (end) ChatClient.getInstance().chatManager()?.sendMessage(end);
rtc.stopPreview(); rtc.leaveChannel();
```


::::

## 检查集成结果

:::: tabs#code

@tab Android


- **首帧**：登录后创建并复用 RTC 引擎。接听后完成入会与媒体发布；音频接通后先更新通话状态，视频首帧到达后再显示画面。

- **分辨率与帧率**：1V1 建议 720p / 15–20fps 作为初始配置，弱网由 RTC 自动降级，客户端不应固定使用高码率。

- **弱网与重连**：Web 监听 `connection-state-change`，原生端监听相应连接状态回调。短暂断线时提示“网络不稳定”并等待 SDK 重连；超过 30s 仍未恢复时结束并记异常。确认已离会后，才使用有效 Token 重新入会。

- **心跳**：客户端每 15s 调 `/call/{callId}/heartbeat`，服务端据此判定存活；心跳缺失用于处理未收到挂断消息的情况。

- **功耗**：后台或画中画时降低采集帧率，关闭不必要的美颜滤镜。

排障与运营官方文档入口：[查询频道列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-channel-list)｜[查询用户列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list)｜[云端录制 API](https://docs.shengwang.cn/api-reference/api-ref/cloud-recording)｜[RTC 错误码](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/error-code)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[声网常见问题](https://docs.shengwang.cn/reference/faq)。

- **凭证安全**：RTC Token 鉴权密钥、Client Secret、App Token 只在服务端；`App ID` 可放客户端配置，但包内无硬编码密钥。

- **信令健壮性**：`callId + action` 幂等、ack 重发、30s 振铃超时、15s 心跳全部联调通过。

- **离线处理**：被叫离线时通过 APNs / 厂商离线推送提醒，点击通知后按 `callId` 校验通话是否仍有效。

- **RTC 生命周期**：登录后只初始化一次引擎或客户端；每通结束调用原生端 `leaveChannel` 或 Web 端 `leave`，停止预览并释放本地采集资源；连续两通不得重复注册监听器或遗留采集。

- **权限与合规**：摄像头 / 麦克风 / 通知权限有说明与降级路径；通话页常驻举报入口。

- **埋点与压测**：呼叫发起 / 振铃 / 接通 / 挂断 / 失败原因全链路埋点；按峰值并发做 100 对通话压测。


@tab iOS


- **首帧**：登录后创建并复用 RTC 引擎。接听后完成入会与媒体发布；音频接通后先更新通话状态，视频首帧到达后再显示画面。

- **分辨率与帧率**：1V1 建议 720p / 15–20fps 作为初始配置，弱网由 RTC 自动降级，客户端不应固定使用高码率。

- **弱网与重连**：Web 监听 `connection-state-change`，原生端监听相应连接状态回调。短暂断线时提示“网络不稳定”并等待 SDK 重连；超过 30s 仍未恢复时结束并记异常。确认已离会后，才使用有效 Token 重新入会。

- **心跳**：客户端每 15s 调 `/call/{callId}/heartbeat`，服务端据此判定存活；心跳缺失用于处理未收到挂断消息的情况。

- **功耗**：后台或画中画时降低采集帧率，关闭不必要的美颜滤镜。

排障与运营官方文档入口：[查询频道列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-channel-list)｜[查询用户列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list)｜[云端录制 API](https://docs.shengwang.cn/api-reference/api-ref/cloud-recording)｜[RTC 错误码](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/error-code)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[声网常见问题](https://docs.shengwang.cn/reference/faq)。

- **凭证安全**：RTC Token 鉴权密钥、Client Secret、App Token 只在服务端；`App ID` 可放客户端配置，但包内无硬编码密钥。

- **信令健壮性**：`callId + action` 幂等、ack 重发、30s 振铃超时、15s 心跳全部联调通过。

- **离线处理**：被叫离线时通过 APNs / 厂商离线推送提醒，点击通知后按 `callId` 校验通话是否仍有效。

- **RTC 生命周期**：登录后只初始化一次引擎或客户端；每通结束调用原生端 `leaveChannel` 或 Web 端 `leave`，停止预览并释放本地采集资源；连续两通不得重复注册监听器或遗留采集。

- **权限与合规**：摄像头 / 麦克风 / 通知权限有说明与降级路径；通话页常驻举报入口。

- **埋点与压测**：呼叫发起 / 振铃 / 接通 / 挂断 / 失败原因全链路埋点；按峰值并发做 100 对通话压测。


@tab Web


- **首帧**：登录后创建并复用 RTC 引擎。接听后完成入会与媒体发布；音频接通后先更新通话状态，视频首帧到达后再显示画面。

- **分辨率与帧率**：1V1 建议 720p / 15–20fps 作为初始配置，弱网由 RTC 自动降级，客户端不应固定使用高码率。

- **弱网与重连**：Web 监听 `connection-state-change`，原生端监听相应连接状态回调。短暂断线时提示“网络不稳定”并等待 SDK 重连；超过 30s 仍未恢复时结束并记异常。确认已离会后，才使用有效 Token 重新入会。

- **心跳**：客户端每 15s 调 `/call/{callId}/heartbeat`，服务端据此判定存活；心跳缺失用于处理未收到挂断消息的情况。

- **功耗**：后台或画中画时降低采集帧率，关闭不必要的美颜滤镜。

排障与运营官方文档入口：[查询频道列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-channel-list)｜[查询用户列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list)｜[云端录制 API](https://docs.shengwang.cn/api-reference/api-ref/cloud-recording)｜[RTC 错误码](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/error-code)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[声网常见问题](https://docs.shengwang.cn/reference/faq)。

- **凭证安全**：RTC Token 鉴权密钥、Client Secret、App Token 只在服务端；`App ID` 可放客户端配置，但包内无硬编码密钥。

- **信令健壮性**：`callId + action` 幂等、ack 重发、30s 振铃超时、15s 心跳全部联调通过。

- **离线处理**：被叫离线时通过 APNs / 厂商离线推送提醒，点击通知后按 `callId` 校验通话是否仍有效。

- **RTC 生命周期**：登录后只初始化一次引擎或客户端；每通结束调用原生端 `leaveChannel` 或 Web 端 `leave`，停止预览并释放本地采集资源；连续两通不得重复注册监听器或遗留采集。

- **权限与合规**：摄像头 / 麦克风 / 通知权限有说明与降级路径；通话页常驻举报入口。

- **埋点与压测**：呼叫发起 / 振铃 / 接通 / 挂断 / 失败原因全链路埋点；按峰值并发做 100 对通话压测。


@tab HarmonyOS


- **首帧**：登录后创建并复用 RTC 引擎。接听后完成入会与媒体发布；音频接通后先更新通话状态，视频首帧到达后再显示画面。

- **分辨率与帧率**：1V1 建议 720p / 15–20fps 作为初始配置，弱网由 RTC 自动降级，客户端不应固定使用高码率。

- **弱网与重连**：Web 监听 `connection-state-change`，原生端监听相应连接状态回调。短暂断线时提示“网络不稳定”并等待 SDK 重连；超过 30s 仍未恢复时结束并记异常。确认已离会后，才使用有效 Token 重新入会。

- **心跳**：客户端每 15s 调 `/call/{callId}/heartbeat`，服务端据此判定存活；心跳缺失用于处理未收到挂断消息的情况。

- **功耗**：后台或画中画时降低采集帧率，关闭不必要的美颜滤镜。

排障与运营官方文档入口：[查询频道列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-channel-list)｜[查询用户列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list)｜[云端录制 API](https://docs.shengwang.cn/api-reference/api-ref/cloud-recording)｜[RTC 错误码](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/error-code)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[声网常见问题](https://docs.shengwang.cn/reference/faq)。

- **凭证安全**：RTC Token 鉴权密钥、Client Secret、App Token 只在服务端；`App ID` 可放客户端配置，但包内无硬编码密钥。

- **信令健壮性**：`callId + action` 幂等、ack 重发、30s 振铃超时、15s 心跳全部联调通过。

- **离线处理**：被叫离线时通过 APNs / 厂商离线推送提醒，点击通知后按 `callId` 校验通话是否仍有效。

- **RTC 生命周期**：登录后只初始化一次引擎或客户端；每通结束调用原生端 `leaveChannel` 或 Web 端 `leave`，停止预览并释放本地采集资源；连续两通不得重复注册监听器或遗留采集。

- **权限与合规**：摄像头 / 麦克风 / 通知权限有说明与降级路径；通话页常驻举报入口。

- **埋点与压测**：呼叫发起 / 振铃 / 接通 / 挂断 / 失败原因全链路埋点；按峰值并发做 100 对通话压测。


::::

## 下一步

- [参考呼叫协议](/solution/1v1_video/call_protocol.html)
- [离线来电与异常处理](/solution/1v1_video/offline_and_recovery.html)
- [通话记录与时长](/solution/1v1_video/call_records.html)
