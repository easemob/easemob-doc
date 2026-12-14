# 离线来电与异常处理

## 按平台配置推送与通知路由

:::: tabs#code

@tab Android


- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端无需重复存储；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成以下配置：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不进入通话页面。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页通过状态同步关闭。


消息收发、回执与漫游的官方文档入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。


@tab iOS


- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端无需重复存储；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成以下配置：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不进入通话页面。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页通过状态同步关闭。

消息收发、回执与漫游的官方文档入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。


@tab Web


- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端无需重复存储；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成以下配置：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不进入通话页面。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页通过状态同步关闭。

- **Web 端**：Web SDK 不支持离线推送，页面关闭后的消息与来电靠重登后的消息漫游补齐；需要运营型强提醒时，用 [即时推送（运营触达）](/solution/1v1_video/implement_private_chat.html#即时推送-运营触达) 补充。

消息收发、回执与漫游的官方文档入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

[自建信令的邀请、通知与控制信令约定见参考呼叫协议。](/solution/1v1_video/call_protocol.html)


::::

## 自建信令的连接异常与超时

:::: tabs#code

@tab Android


监听连接状态和远端离开回调。短暂断线先展示重连状态；断线超过 30 秒，或接听后 10 秒仍未入会，发送结束信令并记录异常。`onUserOffline` / `user-left` 是事件回调，不代替本端 `leaveChannel` / `leave`。

```kotlin
override fun onConnectionStateChanged(state: Int, reason: Int) {
    updateConnectionUI(state, reason)
}
override fun onUserOffline(uid: Int, reason: Int) {
    showReconnecting(uid) // 等待重连，不将此回调当作本地挂断方法
}
```


@tab iOS


监听连接状态和远端离开回调。短暂断线先展示重连状态；断线超过 30 秒，或接听后 10 秒仍未入会，发送结束信令并记录异常。`onUserOffline` / `user-left` 是事件回调，不代替本端 `leaveChannel` / `leave`。

```swift
func rtcEngine(_ engine: AgoraRtcEngineKit, connectionChangedTo state: AgoraConnectionStateType,
               reason: AgoraConnectionChangedReason) {
    updateConnectionUI(state, reason)
}
func rtcEngine(_ engine: AgoraRtcEngineKit, didOfflineOfUid uid: UInt,
               reason: AgoraUserOfflineReason) {
    showReconnecting(uid) // 等待重连；不直接判定通话结束
}
// 同时处理 rtcEngine:didOccurError: 错误回调。
```


@tab Web


监听连接状态和远端离开回调。短暂断线先展示重连状态；断线超过 30 秒，或接听后 10 秒仍未入会，发送结束信令并记录异常。`onUserOffline` / `user-left` 是事件回调，不代替本端 `leaveChannel` / `leave`。

```javascript
function onConnectionStateChange(state) { updateConnectionUI(state); }
function onUserLeft(user) { showReconnecting(user.uid); }
// 入会超过 10 秒、断线超过 30 秒时，由业务状态机结束通话。
```


@tab HarmonyOS


监听连接状态和远端离开回调。短暂断线先展示重连状态；断线超过 30 秒，或接听后 10 秒仍未入会，发送结束信令并记录异常。`onUserOffline` / `user-left` 是事件回调，不代替本端 `leaveChannel` / `leave`。

```typescript
function onRemoteLeft(uid: number, reason: number): void { showReconnecting(uid); }
function onConnectionChanged(state: number, reason: number): void {
  updateConnectionUI(state, reason);
}
```


::::

## 离线来电、多设备与媒体中断

**被叫离线时的来电通知**

两层：IM 的离线推送负责在 App 退出时弹通知（需配置 APNs / 厂商通道并上传 Device Token）；即时推送可补一条运营型提醒。客户端点击通知后按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**多设备登录时的来电处理**

CallKit 已处理“其他设备接听”场景（`CallEndReasonHandleOnOtherDevice`）。业务侧建议约定优先级（手机 > 平板 > Web），非优先端仅展示提示，避免多端同时响铃打扰。

**系统事件中断通话的处理**

移动端需处理音频焦点与中断事件：系统来电时暂停采集并提示；回到前台自动恢复。iOS 使用画中画可降低切后台断流概率，但需申请后台摄像头权限。

## 下一步

- [通话记录与时长](/solution/1v1_video/call_records.html)
- [CallKit 上线验证](/solution/1v1_video/integrate_callkit.html)
- [自建信令上线验证](/solution/1v1_video/implement_im_signaling.html)
