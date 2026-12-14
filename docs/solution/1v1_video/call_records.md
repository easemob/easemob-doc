# 通话记录与时长

## CallKit 通话记录与结束处理

#### 通话记录与结束处理

通话记录以**服务端记录为准**，客户端只做展示。建议记录规则如下：

- 记录起点：`CONNECTED`（双方入会）时刻，而非振铃；

- 记录终点：收到 `call_end` 与心跳超时的较晚者；

- 落库字段：`callId`、主被叫、开始/结束时间、通话时长、`CallEndReason`、异常标记、留证链接；

- 异常结束（强制杀进程、断网）以心跳缺失判定，超时 15–30s 结束处理，避免挂断状态未同步。

:::tip
CallKit 的 `CallEndReason`（忙线、无响应、其他设备接听、通话中断等）可直接作为记录依据，务必与客户端上报的时长一起落库，供风控与客诉核查。注意字段名因端而异：Android 取 `CallInfo.callTime`（秒），iOS 取 `CallInfo.duration`，Web 取 `callInfo.duration`。
:::

状态与回调的官方说明：[Android 信令逻辑](https://doc.easemob.com/callkit/v5/android/signaling.html)｜[iOS 信令交互逻辑](https://doc.easemob.com/callkit/v5/ios/signaling.html)｜[Web 信令逻辑](https://doc.easemob.com/callkit/v4/web/signaling.html)。

## 自建信令：远端媒体到达后确认接通

:::: tabs#code

@tab Android


本端入会成功后等待远端加入或发布媒体。确认双方进入同一频道后设置远端画面、播放音频并启动计时；客户端每 15 秒调用 `/call/{callId}/heartbeat`。不应将本端点击接听或仅本端入会成功的时间视为通话接通时间。

```kotlin
override fun onJoinChannelSuccess(channel: String, uid: Int, elapsed: Int) {
    markLocalJoined(channel, uid)
}
override fun onUserJoined(uid: Int, elapsed: Int) {
    rtc.setupRemoteVideo(VideoCanvas(remoteView, VideoCanvas.RENDER_MODE_FIT, uid))
    markConnected(callId) // 双方入会后开始计时、每 15 秒上报心跳
}
```


@tab iOS


本端入会成功后等待远端加入或发布媒体。确认双方进入同一频道后设置远端画面、播放音频并启动计时；客户端每 15 秒调用 `/call/{callId}/heartbeat`。不应将本端点击接听或仅本端入会成功的时间视为通话接通时间。

```swift
func rtcEngine(_ engine: AgoraRtcEngineKit, didJoinChannel channel: String,
               withUid uid: UInt, elapsed: Int) {
    markLocalJoined(channel: channel, uid: uid)
}
func rtcEngine(_ engine: AgoraRtcEngineKit, didJoinedOfUid uid: UInt, elapsed: Int) {
    let remote = AgoraRtcVideoCanvas()
    remote.uid = uid
    remote.view = remoteView
    engine.setupRemoteVideo(remote)
    markConnected(callId) // 双方入会后开始计时和心跳
}
```


@tab Web


本端入会成功后等待远端加入或发布媒体。确认双方进入同一频道后设置远端画面、播放音频并启动计时；客户端每 15 秒调用 `/call/{callId}/heartbeat`。不应将本端点击接听或仅本端入会成功的时间视为通话接通时间。

```javascript
async function onUserPublished(user, mediaType) {
  const track = await rtc.subscribe(user, mediaType);
  if (mediaType === 'video') track.play('remote-video');
  if (mediaType === 'audio') track.play();
  if (mediaType === 'audio') markConnected(callId); // 幂等计时与业务心跳
}
```


@tab HarmonyOS


本端入会成功后等待远端加入或发布媒体。确认双方进入同一频道后设置远端画面、播放音频并启动计时；客户端每 15 秒调用 `/call/{callId}/heartbeat`。不应将本端点击接听或仅本端入会成功的时间视为通话接通时间。

```typescript
function onLocalJoined(channel: string, uid: number, elapsed: number): void {
  markLocalJoined(channel, uid);
}
function onRemoteJoined(uid: number, elapsed: number): void {
  let canvas = new VideoCanvas('remote'); canvas.uid = uid;
  rtc.setupRemoteVideo(canvas);
  markConnected(callId); // 开始计时和每 15 秒一次的业务心跳
}
```


::::

## 自建信令：在 Token 到期前续期

:::: tabs#code

@tab Android


RTC Token 即将过期时，调用业务服务端 `/call/{callId}/rtc-token/renew`，领取当前频道和 UID 对应的新 Token，再调用 RTC 的 `renewToken`。Token 鉴权密钥始终保留在服务端。

```kotlin
// 在 onTokenPrivilegeWillExpire / onRequestToken 回调中执行。
val nextToken = api.renewRtcToken(callId).rtcToken
rtc.renewToken(nextToken)
```


@tab iOS


RTC Token 即将过期时，调用业务服务端 `/call/{callId}/rtc-token/renew`，领取当前频道和 UID 对应的新 Token，再调用 RTC 的 `renewToken`。Token 鉴权密钥始终保留在服务端。

```swift
// 在 rtcEngine:tokenPrivilegeWillExpire: 回调中执行。
let nextToken = try await api.renewRtcToken(callId: callId)
rtc.renewToken(nextToken.rtcToken)
```


@tab Web


RTC Token 即将过期时，调用业务服务端 `/call/{callId}/rtc-token/renew`，领取当前频道和 UID 对应的新 Token，再调用 RTC 的 `renewToken`。Token 鉴权密钥始终保留在服务端。

```javascript
async function renewCurrentCallToken() {
  const { rtcToken } = await api.renewRtcToken(callId);
  await rtc.renewToken(rtcToken);
}
```


@tab HarmonyOS


RTC Token 即将过期时，调用业务服务端 `/call/{callId}/rtc-token/renew`，领取当前频道和 UID 对应的新 Token，再调用 RTC 的 `renewToken`。Token 鉴权密钥始终保留在服务端。

```typescript
// 在 onTokenPrivilegeWillExpire / onRequestToken 回调中执行。
let nextToken = await api.renewRtcToken(callId);
rtc.renewToken(nextToken.rtcToken);
```


::::

## 自建信令：上报结束原因与时长

:::: tabs#code

@tab Android


以 `callId` 对本地挂断、远端挂断、超时和异常断线做幂等处理。服务端保存主被叫、频道、开始和结束时间、已接通秒数及结束原因；未接通的呼叫时长为 0。`onUserOffline` 仅反映远端 RTC 状态，服务端仍需结合 IM 信令和心跳判定最终结果。

```kotlin
// 本地挂断与远端 call_end 进入同一个幂等收尾函数。
if (endOnce.add(callId)) {
    stopHeartbeat(callId)
    api.endCall(callId, reason, connectedSeconds)
    saveCallRecord(callId, reason, connectedSeconds)
}
```

官方文档入口：[Android RTC 快速开始](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/quick-start/android)｜[Android IM 消息](https://doc.easemob.com/v4/android/message_send.html)｜[RTC Token 鉴权与续期](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication/)。


@tab iOS


以 `callId` 对本地挂断、远端挂断、超时和异常断线做幂等处理。服务端保存主被叫、频道、开始和结束时间、已接通秒数及结束原因；未接通的呼叫时长为 0。`onUserOffline` 仅反映远端 RTC 状态，服务端仍需结合 IM 信令和心跳判定最终结果。

```swift
// 本地挂断与远端 call_end 进入同一个幂等收尾函数。
guard endedCallIds.insert(callId).inserted else { return }
stopHeartbeat(callId)
try await api.endCall(callId: callId, reason: reason, duration: connectedSeconds)
saveCallRecord(callId: callId, reason: reason, duration: connectedSeconds)
```

官方文档入口：[iOS RTC 快速开始](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/quick-start/ios)｜[iOS IM 发送消息](https://doc.easemob.com/v4/ios/message_send.html)｜[iOS IM 接收消息](https://doc.easemob.com/v4/ios/message_receive.html)｜[RTC Token 鉴权与续期](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication/)。


@tab Web


以 `callId` 对本地挂断、远端挂断、超时和异常断线做幂等处理。服务端保存主被叫、频道、开始和结束时间、已接通秒数及结束原因；未接通的呼叫时长为 0。`onUserOffline` 仅反映远端 RTC 状态，服务端仍需结合 IM 信令和心跳判定最终结果。

```javascript
// call_end 与本地挂断共用此函数；callId 只处理一次。
if (!endedCallIds.has(callId)) {
  endedCallIds.add(callId);
  stopHeartbeat(callId);
  await api.endCall(callId, reason, connectedSeconds);
  saveCallRecord({ callId, reason, duration: connectedSeconds });
}
```

官方文档入口：[Web RTC 快速开始](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/quick-start/web)｜[Web RTC 客户端 API](https://docs.shengwang.cn/api-reference/rtc/web/interfaces/iagorartcclient)｜[Web IM 消息](https://doc.easemob.com/v4/web/message_send.html)｜[RTC Token 鉴权与续期](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication/)。


@tab HarmonyOS


以 `callId` 对本地挂断、远端挂断、超时和异常断线做幂等处理。服务端保存主被叫、频道、开始和结束时间、已接通秒数及结束原因；未接通的呼叫时长为 0。`onUserOffline` 仅反映远端 RTC 状态，服务端仍需结合 IM 信令和心跳判定最终结果。

```typescript
// 本地挂断与远端 call_end 进入同一个幂等收尾函数。
if (!endedCallIds.has(callId)) {
  endedCallIds.add(callId);
  stopHeartbeat(callId);
  await api.endCall(callId, reason, connectedSeconds);
  saveCallRecord(callId, reason, connectedSeconds);
}
```

官方文档入口：[HarmonyOS RTC 快速开始](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/quick-start/harmonyos)｜[HarmonyOS IM 发送消息](https://doc.easemob.com/document/harmonyos/message_send.html)｜[HarmonyOS IM 接收消息](https://doc.easemob.com/document/harmonyos/message_receive.html)｜[RTC Token 鉴权与续期](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication/)。


::::

## 通话结束原因（CallEndReason）

| Android 枚举值 | iOS（Swift）/ Web 回调值 | 含义 | 业务处置建议 |
| --- | --- | --- | --- |
| CallEndReasonHangup | hangup | 正常挂断 | 正常结束 |
| CallEndReasonCancel | cancel | 本地用户取消 | 不计时，记录主叫放弃 |
| CallEndReasonRemoteCancel | remoteCancel | 对方取消 | 不计时 |
| CallEndReasonRefuse | refuse | 本地用户拒接 | 不计时，计入拒接率 |
| CallEndReasonRemoteRefuse | remoteRefuse | 对方拒接 | 不计时，计入拒接率 |
| CallEndReasonBusy | busy | 忙线中 | 提示“对方忙线”，引导稍后再拨 |
| CallEndReasonNoResponse | noResponse | 本地用户无响应 | 超时结束，不计时 |
| CallEndReasonRemoteNoResponse | remoteNoResponse | 对方无响应 | 超时结束，不计时 |
| CallEndReasonHandleOnOtherDevice | handleOnOtherDevice | 在其他设备接听 | 本端退出，通话继续；多端一致性处理 |
| CallEndReasonRemoteDrop | remoteDrop（iOS）/ abnormalEnd（Web） | 通话中断 / 异常结束 | 按已通话时长记录，标记异常 |

:::tip
iOS 使用 Swift 枚举 case 时去掉 `CallEndReason` 前缀（如 `.hangup`、`.remoteDrop`）；Web 使用 `HANGUP_REASON` 枚举字符串。`abnormalEnd` 仅 Web 存在，iOS 对应值为 `.remoteDrop`。
:::

## 验证通话接通时间

以“双方都成功加入同一频道”为准，可通过 RTC 的远端用户加入回调或服务端记录双向入会时间判定；不应以本地点击接听的时间作为通话时长的起点。

## 下一步

- [离线来电与异常处理](/solution/1v1_video/offline_and_recovery.html)
