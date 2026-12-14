---
headerDepth: 2
---

# 使用 CallKit 实现通话

[完成账号与凭证准备后，按以下步骤接入。](/solution/1v1_video/setup_and_access.html)

## 实现流程

### 1. 初始化与登录

:::: tabs#code

@tab Android


初始化 IM SDK，使用业务服务端下发的 `userId + token` 登录，并注册消息监听。Android 可使用 `EMClient` / `EMOptions`；接入 CallKit 时也可使用其对应类型别名。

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

官方文档入口：[登录与鉴权](https://doc.easemob.com/v4/web/login.html)。


::::

### 2. 发起与接听

:::: tabs#code

@tab Android


初始化组件 → 注册通话回调 → 发起或接听通话 → 上报结束原因。RTC App ID、Token 与 UID 由 CallKit 内部通过 IM SDK 获取，频道加入与媒体协商由组件完成，业务代码不重复入会。

Android 使用 `CallKitClient.init(context, config)` 初始化，设置 `CallKitClient.callKitListener`，调用 `startSingleCall` 发起通话。需要昵称和头像时实现 `CallInfoProvider`。

```kotlin
// settings.gradle.kts：确保 mavenCentral() 已加入 repositories
// app/build.gradle.kts：
implementation("io.hyphenate:chat-call-kit:4.16.0")

// 初始化顺序不可颠倒：先 IM，后 CallKit
val options = ChatOptions().apply {
    appKey = "org#app"
    autoLogin = false
}
ChatClient.getInstance().init(this, options)

val config = CallKitConfig().apply {
    incomingRingFile = "assets://incoming_ring.mp3"
    outgoingRingFile = "assets://outgoing_ring.mp3"
    dingRingFile     = "assets://ding.mp3"
    callTimeout      = 30
}
CallKitClient.init(this, config)
```

```kotlin
private val listener = object : CallKitListener {
    override fun onReceivedCall(userId: String, callType: CallType, ext: JSONObject?) {
        // 收到来电；ext 是对端 startSingleCall 时透传的业务字段（业务单号、场景来源）
        report("ringing", ext?.optString("callId"))
    }

    override fun onRemoteUserJoined(userId: String, callType: CallType, channelName: String) {
        // 对端已加入频道：此处开始计时
        session.start(channelName)
    }

    override fun onRemoteUserLeft(userId: String, callType: CallType, channelName: String) {
        session.stop(channelName)
    }

    override fun onEndCallWithReason(reason: CallEndReason, callInfo: CallInfo?) {
        // 统一收口：上报原因 + 时长，服务端据此落通话记录与风控
        // 注意：Android 的 CallInfo 没有 duration 字段；callTime 是已接通秒数（由内部计时器每秒刷新，未接通为 0）
        api.reportCallEnd(callInfo?.callId, reason.name, callInfo?.callTime)
    }

    override fun onCallError(errorType: CallKitClient.CallErrorType, errorCode: Int, description: String?) {
        toast(description ?: "通话异常")
    }

    override fun onRtcEngineCreated(engine: RtcEngine) {
        // 定制视频分辨率/美颜等，见“体验与质量优化”一节
    }
}
CallKitClient.callKitListener = listener
```

```kotlin
if (!ChatClient.getInstance().isLoggedInBefore) {
    toast("请先登录"); return
}
val ext = JSONObject().apply {
    put("callId", "c_20261124_001")
    put("scene", "match")
}
CallKitClient.startSingleCall(CallType.SINGLE_VIDEO_CALL, "peer_user_id", ext)
```

```kotlin
class MyCallInfoProvider : CallInfoProvider {
    override fun asyncFetchUsers(
        userIds: List<String>,
        onValueSuccess: OnValueSuccess<List<CallKitUserInfo>>
    ) {
        // 从业务接口批量取昵称/头像（建议本地缓存）
        val list = userIds.map { userId ->
            CallKitUserInfo().apply {
                this.userId = userId
                this.nickName = cache.nickname(userId)
                this.avatar = cache.avatar(userId)
            }
        }
        onValueSuccess.onSuccess(list)   // 异步取数时在数据返回后回调 onSuccess
    }

    override fun asyncFetchGroupInfo(
        groupId: String,
        onValueSuccess: OnValueSuccess<CallKitGroupInfo>
    ) {
        // 1V1 场景返回占位群信息即可；群聊场景换成真实群名/群头像
        onValueSuccess.onSuccess(
            CallKitGroupInfo().apply { this.groupID = groupId }
        )
    }
}
CallKitClient.callInfoProvider = MyCallInfoProvider()
```

语音通话调用 `CallKitClient.startSingleCall(CallType.SINGLE_VOICE_CALL, peerId, ext)`。语音模式不采集摄像头，只发布音频；结束后按回调上报原因与时长。视频呼叫连续失败 2 次或上行带宽持续不足时，提示用户改用语音，由用户确认后再发起。

官方文档入口：[CallKit 产品概述](https://doc.easemob.com/callkit/v5/android/product_overview.html)。


@tab iOS


初始化组件 → 注册通话回调 → 发起或接听通话 → 上报结束原因。RTC App ID、Token 与 UID 由 CallKit 内部通过 IM SDK 获取，频道加入与媒体协商由组件完成，业务代码不重复入会。

iOS 使用 `CallKitManager.shared.setup(config)` 初始化，添加 `CallServiceListener`，调用 `call(with:type:)` 发起通话。需要昵称和头像时配置 `profileProvider`。

```swift
// File > Add Package Dependencies… 输入：
// https://github.com/easemob/easemob-callkit-iOS
// 依赖规则选择 Exact Version，如 4.26.1
// 产品选择 EaseCallUIKit 加入 App Target

private func setupCallKit() {
    let options = EMOptions(appkey: appKey)
    // 生产/开发证书分开配置
    options.apnsCertName = "Your_APNS_Product"
    options.pushKitCertName = "YourVoipPro"
    EMClient.shared().initializeSDK(with: options)

    let config = EaseCallUIKit.CallKitConfig()
    config.enableVOIP = true                 // 自动启用 LiveCommunicationKit
    config.enablePIPOn1V1VideoScene = true   // 一对一视频画中画
    CallKitManager.shared.setup(config)
}
```

```swift
extension MainViewController: CallServiceListener {

  func didUpdateCallEndReason(reason: CallEndReason, info: CallInfo) {
    // reason 见“通话结束原因（CallEndReason）”表
    // inviteMessageId 为非可选 String；duration 为 UInt（秒）
    api.reportCallEnd(callId: info.inviteMessageId, reason: reason, duration: Int(info.duration))
  }

  func remoteUserDidJoined(userId: String, channelName: String, type: CallType) {
    session.start(channelName: channelName)
  }

  func remoteUserDidLeft(userId: String, channelName: String, type: CallType) {
    session.stop(channelName: channelName)
  }

  func didOccurError(error: CallError) {
    // 错误类型：CallErrorModule → business / rtc / im / unknown
    showToast("通话异常：\(error.errorMessage)")
  }

  func onRtcEngineCreated(engine: AgoraRtcEngineKit) {
    // 私有化部署或分辨率定制
  }
}
CallKitManager.shared.addListener(self)
```

:::tip
以上签名按 EaseCallUIKit 4.26.1 源码核对：`CallServiceListener` 的方法均带 `@objc optional`，但签名必须与头文件一致才会被调用——`remoteUserDidJoined / Left` 是 `(userId:channelName:type:)` 三参数，官方“集成”页示例中多出的 `uid: UInt` 在 4.26.1 / 5.0.0 源码中不存在，直接复制该签名会导致回调不触发且不返回错误。`CallInfo` 的 `inviteMessageId` 是非可选 `String`、`duration` 是 `UInt`。
:::

```swift
CallKitManager.shared.call(with: peerId, type: .singleVideo)
```

语音通话调用 `CallKitManager.shared.call(with: peerId, type: .singleAudio)`。语音模式不采集摄像头，只发布音频；结束后按回调上报原因与时长。视频呼叫连续失败 2 次或上行带宽持续不足时，提示用户改用语音，由用户确认后再发起。


@tab Web


初始化组件 → 注册通话回调 → 发起或接听通话 → 上报结束原因。RTC App ID、Token 与 UID 由 CallKit 内部通过 IM SDK 获取，频道加入与媒体协商由组件完成，业务代码不重复入会。

Web 在 React `Provider` 中配置 IM 凭证，挂载 `CallKit` 组件并接入回调。发起通话时调用组件的 `startSingleCall`，结束时使用结束回调中的 `callInfo.callId` 关联记录。

```bash
npm install easemob-chat-uikit
# 或 yarn add easemob-chat-uikit
```

```jsx
import { Provider, CallKit, rootStore } from "easemob-chat-uikit";
import "easemob-chat-uikit/style.css";

const callKitRef = useRef(null);

<Provider initConfig={{ appKey, userId, token }}>
  <CallKit
    ref={callKitRef}
    chatClient={rootStore.client}            // Provider 外首帧为空，正式接入建议在子组件里 useClient() 取 IM 实例
    userInfoProvider={userInfoProvider}      // 昵称/头像，建议带本地缓存
    enableRingtone
    draggable
    resizable
    encoderConfig="480p_1"                   // 默认 720p，可按弱网降档
    onReceivedCall={(callType, userId, ext) => { /* 已自动弹来电窗并响铃 */ }}
    onCallStart={() => session.start()}           // 计时起点，不需要业务 callId
    onEndCallWithReason={(reason, callInfo) =>
      api.reportCallEnd({ reason, callId: callInfo.callId, duration: callInfo.duration })}
    onCallError={(err) => toast(err.message)}
  />
</Provider>
```

```jsx
// 一对一：callType 取 "video" / "audio"
callKitRef.current?.startSingleCall({
  to: "peer_user_id",
  callType: "video",
  msg: "邀请你进行视频通话",
});

// 群组：上限 16 人（含发起者）
callKitRef.current?.startGroupCall({ groupId, callType: "video", msg: "邀请加入通话" });

// 组件卸载时结束通话并释放媒体资源
useEffect(() => () => callKitRef.current?.exitCall(), []);
```

语音通话调用 `callKitRef.current?.startSingleCall({ to: peerId, callType: "audio", msg })`。语音模式不采集摄像头，只发布音频；结束后按回调上报原因与时长。视频呼叫连续失败 2 次或上行带宽持续不足时，提示用户改用语音，由用户确认后再发起。

官方文档入口：[Web CallKit API 参考](https://doc.easemob.com/callkit/v4/web/api_overview.html)。


::::

### 3. 处理接通状态与业务校验

#### 接通状态

通话状态与业务规则如下：

流程：IDLE→ CALLING→ RINGING→ CONNECTED→ ENDED

| 状态 | 进入条件 | 退出与超时 | UI 要点 |
| --- | --- | --- | --- |
| CALLING | 主叫发出邀请 | 收到接听 → CONNECTED；收到拒绝/取消 → ENDED；30s 无响应 → 超时 | 显示“正在呼叫”，可取消 |
| RINGING | 被叫收到邀请 | 接听 → CONNECTED；拒接 → ENDED；超时同主叫 | 来电页 + 铃声 + 通知栏，接听/挂断双按钮 |
| CONNECTED | 双方加入同一频道 | 任一方挂断 / 断线超时 → ENDED | 计时、静音、翻转摄像头、切换扬声器、礼物、举报 |
| ENDED | 收到 call_end 或本地结束 | — | 展示时长；弹出评价与举报入口 |

#### 呼叫前的服务端校验

1. **在线状态**：查询对方是否在线（离线则直接走推送或提示“对方当前不在线”）。

2. **忙碌锁**：Redis 以用户为 key 做互斥，通话中拒绝新呼叫，返回“对方忙线中”。

3. **关系与黑名单**：拉黑、举报冷却期内不可呼叫。

4. **额度**：按业务规则校验当日呼叫次数或累计时长上限，超限时在呼叫前拒绝请求，避免接通后强制挂断。

5. **频次**：同一对用户 N 分钟内呼叫次数上限，防骚扰。

[通话结束后的记录与时长处理见通话记录与时长。](/solution/1v1_video/call_records.html)

### 4. 优化体验并完成上线验证

:::: tabs#code

@tab Android


- **分辨率与帧率**：CallKit 默认 1280×720。移动端 1V1 建议 720p / 15–20fps 作为初始配置，弱网由 RTC 自动降级，不建议客户端固定使用高码率。

- **首帧与接通速度**：CallKit 接听后自动入会，组件内先推音频轨、视频轨到位后再显示画面，避免“接通后长时间黑屏”；如需调整编码参数，用 `onRtcEngineCreated` 微调。

- **弱网与断线**：监听 `connection-state-change`，断线 5s 内展示“网络不稳定”，超过 30s 自动结束并记异常。

- **功耗与发热**：后台/画中画时降低采集帧率；长时间通话关闭不必要的美颜滤镜，减少 GPU 占用。

```kotlin
override fun onRtcEngineCreated(engine: RtcEngine) {
    val cfg = VideoEncoderConfiguration()
    cfg.dimensions = VideoEncoderConfiguration.VD_1280x720
    engine.setVideoEncoderConfiguration(cfg)
}
```

- **凭证安全**：Client Secret、App Token 只在服务端；客户端包内无硬编码密钥。

- **权限合规**：摄像头/麦克风/通知权限首次使用前说明用途，提供拒绝后的降级路径（如仅语音）。

- **未成年人保护**：实名/年龄校验、付费上限、夜间呼叫限制，按当地法规落地。

- **举报与留证**：通话页常驻举报入口；1V1 通话可开启录制留证（需双方告知与本地合规确认）。

- **灰度与降级**：RTC 不可用时降级为纯语音或文字，避免整场景不可用。

- **埋点**：呼叫发起/振铃/接通/挂断/失败原因全链路埋点，用于定位转化漏斗。

- **压测**：按峰值并发预留 RTC 套餐与 IM 配额，提前做 100 对并发通话验证。

上线相关官方文档入口：[CallKit 开通服务](https://doc.easemob.com/callkit/v5/android/product_activation.html)｜[购买指南](https://doc.easemob.com/callkit/v5/android/product_purchase.html)｜[权限与业务逻辑](https://doc.easemob.com/callkit/v5/android/permission.html)｜[常见问题](https://doc.easemob.com/callkit/v5/android/common_issue.html)｜[GDPR 安全合规](https://doc.easemob.com/product/GDPR.html)。


@tab iOS


- **分辨率与帧率**：CallKit 默认 1280×720。移动端 1V1 建议 720p / 15–20fps 作为初始配置，弱网由 RTC 自动降级，不建议客户端固定使用高码率。

- **首帧与接通速度**：CallKit 接听后自动入会，组件内先推音频轨、视频轨到位后再显示画面，避免“接通后长时间黑屏”；如需调整编码参数，用 `onRtcEngineCreated` 微调。

- **弱网与断线**：监听 `connection-state-change`，断线 5s 内展示“网络不稳定”，超过 30s 自动结束并记异常。

- **功耗与发热**：后台/画中画时降低采集帧率；长时间通话关闭不必要的美颜滤镜，减少 GPU 占用。

- **凭证安全**：Client Secret、App Token 只在服务端；客户端包内无硬编码密钥。

- **权限合规**：摄像头/麦克风/通知权限首次使用前说明用途，提供拒绝后的降级路径（如仅语音）。

- **未成年人保护**：实名/年龄校验、付费上限、夜间呼叫限制，按当地法规落地。

- **举报与留证**：通话页常驻举报入口；1V1 通话可开启录制留证（需双方告知与本地合规确认）。

- **灰度与降级**：RTC 不可用时降级为纯语音或文字，避免整场景不可用。

- **埋点**：呼叫发起/振铃/接通/挂断/失败原因全链路埋点，用于定位转化漏斗。

- **压测**：按峰值并发预留 RTC 套餐与 IM 配额，提前做 100 对并发通话验证。

上线相关官方文档入口：[CallKit 开通服务](https://doc.easemob.com/callkit/v5/android/product_activation.html)｜[购买指南](https://doc.easemob.com/callkit/v5/android/product_purchase.html)｜[权限与业务逻辑](https://doc.easemob.com/callkit/v5/android/permission.html)｜[常见问题](https://doc.easemob.com/callkit/v5/android/common_issue.html)｜[GDPR 安全合规](https://doc.easemob.com/product/GDPR.html)。


@tab Web


- **分辨率与帧率**：CallKit 默认 1280×720。移动端 1V1 建议 720p / 15–20fps 作为初始配置，弱网由 RTC 自动降级，不建议客户端固定使用高码率。

- **首帧与接通速度**：CallKit 接听后自动入会，组件内先推音频轨、视频轨到位后再显示画面，避免“接通后长时间黑屏”；如需调整编码参数，用 `onRtcEngineCreated` 微调。

- **弱网与断线**：监听 `connection-state-change`，断线 5s 内展示“网络不稳定”，超过 30s 自动结束并记异常。

- **功耗与发热**：后台/画中画时降低采集帧率；长时间通话关闭不必要的美颜滤镜，减少 GPU 占用。

- **凭证安全**：Client Secret、App Token 只在服务端；客户端包内无硬编码密钥。

- **权限合规**：摄像头/麦克风/通知权限首次使用前说明用途，提供拒绝后的降级路径（如仅语音）。

- **未成年人保护**：实名/年龄校验、付费上限、夜间呼叫限制，按当地法规落地。

- **举报与留证**：通话页常驻举报入口；1V1 通话可开启录制留证（需双方告知与本地合规确认）。

- **灰度与降级**：RTC 不可用时降级为纯语音或文字，避免整场景不可用。

- **埋点**：呼叫发起/振铃/接通/挂断/失败原因全链路埋点，用于定位转化漏斗。

- **压测**：按峰值并发预留 RTC 套餐与 IM 配额，提前做 100 对并发通话验证。

上线相关官方文档入口：[CallKit 开通服务](https://doc.easemob.com/callkit/v5/android/product_activation.html)｜[购买指南](https://doc.easemob.com/callkit/v5/android/product_purchase.html)｜[权限与业务逻辑](https://doc.easemob.com/callkit/v5/android/permission.html)｜[常见问题](https://doc.easemob.com/callkit/v5/android/common_issue.html)｜[GDPR 安全合规](https://doc.easemob.com/product/GDPR.html)。


::::

## 下一步

- [离线来电与异常处理](/solution/1v1_video/offline_and_recovery.html)
- [通话记录与时长](/solution/1v1_video/call_records.html)
