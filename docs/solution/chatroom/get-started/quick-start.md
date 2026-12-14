---
headerDepth: 2
---

# 跑通第一个语聊房

在两台设备或两个独立浏览器会话中，使用房主与观众两个账号验证“进房 → 收听 → 文字互动 → 上麦 → 退房”。本文使用 IM SDK 与 RTC SDK；希望复用互动界面时，可在主流程验证后接入 [ChatroomUIKit](/solution/chatroom/build/integrate-chatroomuikit.html)。

示例中的 `enterHall`、`fetchAllSeats`、`renderSeats`、`rtcHandler`、`rtcDelegate` 和提示函数由应用实现，不是 SDK 内置方法。先按 [接入准备](/solution/chatroom/build/setup-and-access.html) 准备凭证和服务端，并从 [下载](/solution/chatroom/reference/downloads.html) 获取对应平台 SDK。

## 1. 准备两个测试账号

准备房主 `host_001` 和观众 `guest_001`，由服务端分别换发 IM User Token。服务端创建一个包含这两个账号的聊天室，建立 RTC 频道映射，再将以下信息返回对应客户端：

~~~json
{
  "userId": "host_001",
  "userToken": "IM_USER_TOKEN",
  "chatroomId": "CHATROOM_ID",
  "channelName": "room_CHATROOM_ID",
  "rtcAppId": "RTC_APP_ID",
  "rtcUid": 10001,
  "rtcToken": "RTC_TOKEN"
}
~~~

这段 JSON 是业务接口返回示例，不是环信 REST 的直接返回值。观众使用不同的 `userId`、`rtcUid` 及匹配的 Token，但两端必须使用相同的 `chatroomId` 和 `channelName`。建房请求与麦位初始化见 [服务端职责](/solution/chatroom/build/setup-and-access.html#_5-了解服务端职责)。

## 2. 安装依赖并配置权限

| 平台 | IM 接入 | RTC 与系统权限 |
| --- | --- | --- |
| Android | 按对应 IM SDK 集成文档添加依赖 | 集成 RTC 音频 SDK；声明并在发言前申请麦克风权限 |
| iOS | 按对应 IM SDK 集成文档添加依赖 | 集成 RTC SDK；配置 `NSMicrophoneUsageDescription` 并申请权限 |
| Web | 安装 IM Web SDK 与 RTC Web SDK | 使用 HTTPS 或本机开发环境；用户点击上麦后再请求麦克风权限 |
| HarmonyOS | 集成 IM HAR 与 RTC 音频 HAR | 声明并申请 `ohos.permission.MICROPHONE` |

SDK 入口与推荐环境见 [下载](/solution/chatroom/reference/downloads.html) 和 [平台支持](/solution/chatroom/reference/supported-platforms.html)。观众不发布音频；仅收听时不要提前创建麦克风轨道。

## 3. 初始化、登录并进入房间

### 初始化与登录

::: tabs#code

@tab Android

```kotlin
// App 启动时初始化一次（主进程）
val options = EMOptions().apply {
    appKey = "YOUR_APP_KEY"
    // 自动下载附件等开关按业务需要配置
}
EMClient.getInstance().init(applicationContext, options)

// 用户登录：账号用服务端换来的 userId + userToken
EMClient.getInstance().loginWithToken(userId, userToken, object : EMCallBack {
    override fun onSuccess() {
        // 回调在异步线程，更新 UI 需切主线程
        runOnUiThread { enterHall() }
    }
    override fun onError(code: Int, error: String) {
        runOnUiThread { toast("登录失败 $code $error") }
    }
})
```

@tab iOS

```swift
// App 启动时初始化一次
let options = EMOptions(appkey: "YOUR_APP_KEY")
EMClient.shared().initializeSDK(with: options)

// 登录：参数标签以 SDK 头文件为准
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
  .then(() => { enterHall(); })
  .catch((e: ChatError) => { toast("登录失败"); });
```

:::

### 加入聊天室并获取麦位

先注册属性与成员事件监听，再加入聊天室并全量获取 KV。`fetchAllSeats` 的各端实现见 [客户端读写 KV](/solution/chatroom/build/implement-im-signaling.html#客户端读写-kv)。

::: tabs#code

@tab Android

```kotlin
// 加入聊天室：成功回调里的 room 含当前成员列表
EMClient.getInstance().chatroomManager()
    .joinChatRoom(roomId, object : EMValueCallBack<EMChatRoom> {
        override fun onSuccess(room: EMChatRoom) {
            // 加入房间后立即获取麦位 KV，参见“麦位线：KV 状态与信令”
            fetchAllSeats(roomId)
        }
        override fun onError(code: Int, error: String) {
            toast("进房失败 $code $error")
        }
    })
```

@tab iOS

```swift
// joinChatroom(_:ext:leaveOtherRooms:completion:)
EMClient.shared().roomManager?.joinChatroom(roomId, ext: nil, leaveOtherRooms: true) { room, error in
    if let error = error { return showToast("进房失败 \(error.code)") }
    fetchAllSeats(roomId)
}
```

@tab Web

```javascript
// 加入聊天室；成员事件监听参见“房间生命周期与成员事件”
await WebIM.conn.joinChatRoom({ roomId });
fetchAllSeats(roomId);
```

@tab HarmonyOS

```typescript
ChatClient.getInstance().chatroomManager()?.joinChatroom(roomId)
  .then((room) => { fetchAllSeats(roomId); })
  .catch((e: ChatError) => { showToast("进房失败"); });
```

:::

### 以观众角色进入 RTC 频道

代码中的 `uid` 使用服务端返回的 `rtcUid`；`appId` 使用 `rtcAppId`。IM 进房成功与 RTC 入会成功是独立事件，需要分别处理失败。

::: tabs#code

@tab Android

```kotlin
// RTC 客户端示例：方法名与参数以官方 SDK 文档和示例工程为准
val config = RtcEngineConfig().apply {
    mAppId = "YOUR_RTC_APP_ID"
    mContext = applicationContext
    mEventHandler = rtcHandler   // 实现 IRtcEngineEventHandler
}
val rtc = RtcEngine.create(config)
rtc.setChannelProfile(Constants.CHANNEL_PROFILE_LIVE_BROADCASTING)
rtc.setClientRole(Constants.CLIENT_ROLE_AUDIENCE)    // 观众：只听不说
rtc.enableAudioVolumeIndication(200, 3, true)        // 200ms；官方建议 >100ms，驱动麦位波纹
// v4 起通过 ChannelMediaOptions 配置入会参数；channelName 由服务端下发，客户端不自行拼接
val options = ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_AUDIENCE
}
rtc.joinChannel(rtcToken, channelName, uid, options)
```

@tab iOS

```swift
// RTC 客户端示例：方法名与参数以官方 SDK 文档和示例工程为准
let config = AgoraRtcEngineConfig()
config.appId = "YOUR_RTC_APP_ID"
let rtcKit = AgoraRtcEngineKit.sharedEngine(with: config, delegate: rtcDelegate)
rtcKit.setChannelProfile(.liveBroadcasting)
rtcKit.setClientRole(.audience)
rtcKit.enableAudioVolumeIndication(200, smooth: 3, reportVad: true)
// v4 入会签名是 uid + mediaOptions；带 userInfo 的版本属于 v3，不要照抄旧示例
let options = AgoraRtcChannelMediaOptions()
options.clientRoleType = .audience
rtcKit.joinChannel(byToken: rtcToken, channelId: channelName, uid: uid, mediaOptions: options)
```

@tab Web

```javascript
// RTC 客户端示例：接口以官方 SDK 文档与示例工程为准
const rtcClient = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
rtcClient.on("user-published", async (user, mediaType) => {
  if (mediaType !== "audio") return;
  await rtcClient.subscribe(user, mediaType);
  user.audioTrack?.play();
});
await rtcClient.setClientRole("audience");
await rtcClient.join(appId, channelName, rtcToken, uid);
```

@tab HarmonyOS

```typescript
// 鸿蒙 v4：先 create(config) 初始化，再用 joinChannelWithOptions 入会
import { ChannelMediaOptions, Constants, RtcEngine, RtcEngineConfig } from "@shengwang/rtc-voice";

const config = new RtcEngineConfig();
config.mContext = getContext(this) as common.UIAbilityContext;
config.mAppId = "YOUR_RTC_APP_ID";
config.mEventHandler = rtcHandler;                        // 实现 IRtcEngineEventHandler
const rtcEngine = RtcEngine.create(config);

const options = new ChannelMediaOptions();
options.channelProfile = Constants.ChannelProfile.LIVE_BROADCASTING;
options.clientRoleType = Constants.ClientRole.AUDIENCE;   // 观众：只听不说
rtcEngine.joinChannelWithOptions(rtcToken, channelName, uid, options);
```

:::

官方参考：[Android API 概览](https://docs.shengwang.cn/api-reference/rtc/android/rtc-api-overview)、[iOS API 概览](https://docs.shengwang.cn/api-reference/rtc/ios/rtc-api-overview)、[HarmonyOS API 概览](https://docs.shengwang.cn/api-reference/rtc/harmonyos/rtc-api-overview)、[Web API 参考入口](https://docs.shengwang.cn/api-reference/api)；入会与角色接口在各端“频道相关”分组。

:::tip
**入会要求：** ① 观众必须先设置 `audience` 角色再加入 RTC 频道，以避免误开启音频采集并发布环境音；② 频道名由服务端统一下发，客户端不得使用房间名、城市名等可预测字符串自行拼接。<br/>
**Token 为空只适用于调试：** 仅当环信控制台未启用 App Certificate 时，RTC Token 才允许传空字符串；一旦启用证书，必须由服务端用 RTC Token 鉴权密钥签发，客户端不得内置密钥。
:::

Web 示例在加入频道前注册远端发布事件，并订阅和播放音轨。仅调用加入频道接口不会自动播放远端音频。

浏览器若阻止自动播放，应显示“点击收听”按钮，由用户操作后恢复播放；不要循环重新进房。

## 4. 上麦、互动与退房

### 房主开播

先确认服务端已为房主写入 `seat_0`，且系统麦克风权限获批，再调用以下代码发布音频。观众保持收听角色；观众申请上麦需走 [麦位协议](/solution/chatroom/build/seat-protocol.html)，不能直接复制房主的权限路径。

::: tabs#code

@tab Android

```kotlin
// 房主开播：已在频道内，用 updateChannelMediaOptions 切主播并发流
rtc.updateChannelMediaOptions(ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_BROADCASTER
    publishMicrophoneTrack = true
})
```

@tab iOS

```swift
// 房主开播：切主播并发流
let hostOptions = AgoraRtcChannelMediaOptions()
hostOptions.clientRoleType = .broadcaster
hostOptions.publishMicrophoneTrack = true
rtcKit.updateChannelMediaOptions(hostOptions)
```

@tab Web

```javascript
// 房主开播：创建麦克风轨道，切 host 并发布
const micTrack = await AgoraRTC.createMicrophoneAudioTrack();
await rtcClient.setClientRole("host");
await rtcClient.publish([micTrack]);
```

@tab HarmonyOS

```typescript
// 房主开播：切主播并发流
const hostOptions = new ChannelMediaOptions();
hostOptions.clientRoleType = Constants.ClientRole.BROADCASTER;
hostOptions.publishMicrophoneTrack = true;
rtcEngine.updateChannelMediaOptions(hostOptions);
```

:::

房主也可以在加入 RTC 时直接使用 `broadcaster` 角色加入 RTC 频道，以省略后续角色切换。房主开播成功后，客户端根据服务端预先写入的 `seat_0` KV 渲染麦位，无需额外发送消息。观众申请上麦、审批与失败回滚流程详见 [上下麦流程与失败处理](/solution/chatroom/build/implement-im-signaling.html#_5-加入-rtc-并发布音频) 和 [信令表](/solution/chatroom/build/implement-im-signaling.html#信令表)；主播端的界面与操作要求详见 [主播端工作台](/solution/chatroom/build/integrate-chatroomuikit.html#主播端工作台)。

### 发送文字消息

按照 [实现聊天室消息收发](/solution/chatroom/build/implement-room-chat.html#_2-接入消息收发) 为消息显式设置聊天室类型，发送一句测试文字。预期另一台设备收到消息，观众能听见房主发言，麦位图显示房主占用 0 号麦。

### 下麦与退房

先停止发布音频并释放本次占用的麦位，再退出 RTC 频道，最后退出 IM 聊天室。具体资源释放示例见 [结束与资源释放](/solution/chatroom/build/implement-im-signaling.html#_7-结束与资源释放)。仅静音不会释放麦位。

## 排查首次进房失败

| 现象 | 优先检查 |
| --- | --- |
| IM 登录失败 | App Key、用户 ID、User Token 是否属于同一应用及是否过期 |
| IM 进房失败 | 房间是否存在、用户是否被加入黑名单、房间容量是否已满 |
| RTC 入会失败 | App ID、频道名、UID、Token 是否匹配；两端是否使用相同频道 |
| 已进房但无声 | 发言端是否成功发布、观众是否订阅并播放、麦克风权限是否获批 |
| 麦位空白或显示错人 | 是否进房后全量获取 KV、监听是否注册、属性设置者是否正确 |
| 聊天室消息收不到 | 是否显式指定 `chatRoom`、发送方是否被禁言 |

继续排查见 [离线召回与异常处理](/solution/chatroom/build/offline-and-recovery.html)。

## 下一步

完成以下检查后，再继续 [开发与集成](/solution/chatroom/build/setup-and-access.html#_6-开始集成)。

- 服务端能够稳定返回 `userId` 和 `userToken`，已缓存 App Token，并能在收到 HTTP 401 后重新获取 App Token。
- 客户端登录成功后能看到聊天室列表或直接进入指定房间。
- 进房后 1 秒内显示麦位图（说明 KV 全量拉取成功）。
- 客户端发送聊天室消息后，另一台设备能在 2 秒内接收并显示该消息。
- 观众入会后没有回声（说明没有意外开启音频采集）。
- 终止 App 进程后重新进入房间，麦位图与房间状态与退出前一致，状态由 KV 恢复，未使用残留的本地状态。

- 使用 [ChatroomUIKit](/solution/chatroom/build/integrate-chatroomuikit.html) 接入互动界面，或按 [自定义 IM 信令接入](/solution/chatroom/build/implement-im-signaling.html) 完善麦位流程。
- 接入 [聊天室消息](/solution/chatroom/build/implement-room-chat.html)，再验证 [异常恢复](/solution/chatroom/build/offline-and-recovery.html) 和 [房间记录](/solution/chatroom/build/room-records.html)。
