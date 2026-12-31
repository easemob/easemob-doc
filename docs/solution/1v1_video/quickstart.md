# 实现首次视频通话

本节通过两台设备验证 IM 登录、呼叫信令和音视频接通的最小流程。

## 接入流程

### 1. 准备测试账号与凭证

[按接入准备创建测试账号、开通服务并获取凭证。](/solution/1v1_video/setup_and_access.html)

### 2. 初始化、登录并完成视频通话

按以下五步完成最小接入。IM SDK 初始化 → CallKit 初始化 → 监听 → 登录 → 呼叫。三端任选两端组合即可互打（例如 Android 主叫、iOS 被叫，或 Web 主叫、Android 被叫）。

:::: tabs#code

@tab Android


```kotlin
dependencies {
    // IM SDK + CallKit，版本建议保持同一批（最新版本见 Maven 仓库）
    implementation("io.hyphenate:hyphenate-chat:4.16.0")
    implementation("io.hyphenate:chat-call-kit:4.16.0")
}
```

```kotlin
// 初始化 IM SDK（CallKit 以 IM 作为信令通道）
val options = ChatOptions().apply {
    appKey = "your_org#your_app"
    autoLogin = false
}
ChatClient.getInstance().init(this, options)

// 初始化 CallKit（全局一次）
val config = CallKitConfig().apply {
    incomingRingFile = "assets://incoming_ring.mp3"   // 可选：自定义铃声
    callTimeout = 30                                  // 呼叫超时（秒）
}
CallKitClient.init(this, config)
```

```kotlin
// 通话事件监听
private val listener = object : CallKitListener {
    override fun onReceivedCall(userId: String, callType: CallType, ext: JSONObject?) {
        // 收到来电：CallKit 已自动弹来电页、播放铃声
    }
    override fun onEndCallWithReason(reason: CallEndReason, callInfo: CallInfo?) {
        // 上报业务服务端：结束原因 + 通话时长，用于通话记录与风控
    }
    override fun onCallError(errorType: CallKitClient.CallErrorType, errorCode: Int, description: String?) {
        // 呼叫失败：给用户可解释的提示
    }
}
CallKitClient.callKitListener = listener

// 登录 IM（token 由你的服务端下发）
ChatClient.getInstance().loginWithToken(userId, token, object : ChatCallback {
    override fun onSuccess() { /* 进入主界面 */ }
    override fun onError(code: Int, error: String?) { /* 提示重新登录 */ }
})

// 发起呼叫
val ext = JSONObject().apply { put("callId", "c_20261124_001") }
CallKitClient.startSingleCall(CallType.SINGLE_VIDEO_CALL, "peer_user_id", ext)
```

:::tip
**类名说明：** 上例的 `ChatClient` / `ChatOptions` / `ChatCallback` 是 CallKit 提供的类型别名（`import com.hyphenate.callkit.utils.*`），分别等价于 IM SDK 的 `EMClient` / `EMOptions` / `EMCallBack`。只集成 IM、未引入 CallKit 的模块请直接使用后者；引进 CallKit 后两种写法都可以，但同一文件内不应混用。
:::


@tab iOS


```swift
// 添加依赖：Xcode > File > Add Package Dependencies…
//   https://github.com/easemob/easemob-callkit-iOS
//   依赖规则选 Exact Version（与 IM SDK 同批，如 4.26.1），产品选 EaseCallUIKit 加入 App Target
// Info.plist 需声明 NSCameraUsageDescription / NSMicrophoneUsageDescription

import HyphenateChat
import EaseCallUIKit

// 1) 初始化 IM SDK 与 CallKit（App 启动时各一次，顺序不可颠倒：先 IM，后 CallKit）
let options = EMOptions(appkey: "org#app")
options.apnsCertName = "Your_APNS_Dev"      // 离线来电需要；仅联调在线通话可先不配
EMClient.shared().initializeSDK(with: options)

let config = CallKitConfig()                 // EaseCallUIKit.CallKitConfig
CallKitManager.shared.setup(config)
```

```swift
// 2) 通话事件监听
extension HomeViewController: CallServiceListener {
    func didUpdateCallEndReason(reason: CallEndReason, info: CallInfo) {
        // 上报业务服务端：结束原因 + 通话时长，用于通话记录与风控
        api.reportCallEnd(callId: info.inviteMessageId, reason: reason, duration: Int(info.duration))
    }
    func remoteUserDidJoined(userId: String, channelName: String, type: CallType) {
        // 对端已加入频道：开始计时
        session.start(channelName: channelName)
    }
    func didOccurError(error: CallError) {
        // 呼叫失败：给用户可解释的提示
    }
}
CallKitManager.shared.addListener(self)

// 3) 登录 IM（token 由你的服务端下发）
EMClient.shared().login(withUsername: userId, token: token) { _, error in
    if let error = error { print("login failed: \(error.errorDescription ?? "")") }
}

// 4) 发起呼叫（需要透传扩展信息时用 call(with:type:extensionInfo:)）
CallKitManager.shared.call(with: "peer_user_id", type: .singleVideo)
```

:::tip
以上签名按 EaseCallUIKit 4.26.1 源码核对：`remoteUserDidJoined / Left` 为 `(userId:channelName:type:)` 三参数；`CallInfo.inviteMessageId` 是非可选 `String`，`CallInfo.duration` 为 `UInt`（秒）。官方“集成”页示例里的 `uid: UInt` 参数在 4.26.1 / 5.0.0 源码中都不存在，以头文件为准。
:::


@tab Web


```bash
npm install easemob-chat-uikit
# 或 yarn add easemob-chat-uikit；生产环境必须 HTTPS，本地联调可用 localhost
```

```jsx
import { Provider, CallKit, rootStore } from "easemob-chat-uikit";
import "easemob-chat-uikit/style.css";

const callKitRef = useRef(null);

// Provider 内部完成 IM 登录（等价于 conn.open({ user, accessToken })）
<Provider initConfig={{ appKey: "org#app", userId, token }}>
  <CallKit
    ref={callKitRef}
    chatClient={rootStore.client}            // Provider 外首帧为空，正式接入建议在子组件里 useClient() 取 IM 实例
    enableRingtone
    onReceivedCall={(callType, userId, ext) => { /* 已自动弹来电窗并响铃 */ }}
    onEndCallWithReason={(reason, callInfo) =>
      api.reportCallEnd({ reason, callId: callInfo.callId, duration: callInfo.duration })}
    onCallError={(err) => toast(err.message)}
  />
</Provider>

// 发起呼叫：callType 取 "video" / "audio"
callKitRef.current?.startSingleCall({
  to: "peer_user_id",
  callType: "video",
  msg: "邀请你进行视频通话",
});
```


::::

在另一台设备、浏览器标签页或模拟器中使用 `peer_user_id` 登录，验证来电页面。挂断后，各端通过结束回调获取 `reason` 与通话信息（Android 取 `CallInfo.callTime`，iOS / Web 取 `duration`），上报业务服务端保存通话记录。

官方文档入口：[Android 快速开始](https://doc.easemob.com/callkit/v5/android/quickstart.html)｜[Android 跑通示例项目](https://doc.easemob.com/callkit/v5/android/sample_runthrough.html)｜[iOS 快速开始](https://doc.easemob.com/callkit/v5/ios/quickstart.html)｜[iOS 运行示例项目](https://doc.easemob.com/callkit/v5/ios/sample_runthrough.html)｜[Web 快速开始](https://doc.easemob.com/callkit/v4/web/quickstart.html)｜[Web 跑通示例项目](https://doc.easemob.com/callkit/web/v4/sample_runthrough.html)。

## 排查首次通话失败

| 现象 | 最常见原因 | 处理 |
| --- | --- | --- |
| 登录失败 Unable to authenticate | User Token 与 App Key 不属于同一应用，或用户 ID 不匹配 | 核对 token 所属 App 与登录用户；确认未被封禁 |
| 发起通话立即失败 | 对方不在线 / 自己未登录成功 / 未开通 RTC | 先查在线状态，再确认 RTC 服务已开通 |
| 能振铃，接通黑屏 | 摄像头权限未授予，或频道/Uid 不一致 | 动态申请权限；核对两端 channelName 与 uid |
| 被叫收不到来电（App 已退出） | 未配置离线推送或证书错误 | 按“建立单聊与通知链路”（CallKit：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)；自建信令：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)、[HarmonyOS](/solution/1v1_video/implement_private_chat.html#单聊会话)）中的离线推送说明配置 APNs / 厂商通道并上传设备 Token |
| Web 端无法采集音视频 | 非 HTTPS 或未 localhost | 改用 HTTPS 域名；浏览器需用户手势触发采集 |

## 下一步

- [使用 CallKit 实现通话](/solution/1v1_video/integrate_callkit.html)
- [实现私聊消息收发](/solution/1v1_video/implement_private_chat.html)
- [离线来电与异常处理](/solution/1v1_video/offline_and_recovery.html)
