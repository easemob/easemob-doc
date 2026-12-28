# RTC 语音接入与麦位管理

用户进入语聊房后，先以观众身份收听。服务端分配麦位后，客户端再切换 RTC 角色并发布麦克风音频。本文介绍 Android、iOS、Web 和 HarmonyOS 如何实现这一流程，以及房主和管理员如何管理麦位。

## 初始化与进房

1. 按 [接入准备](/solution/chatroom/setup_and_access.html) 开通服务，由业务服务端下发聊天室 ID、RTC 频道名、RTC UID 和 RTC Token。
2. 参考 [快速开始](/solution/chatroom/quick_start.html#_3-初始化、登录并进入房间) 登录 IM、加入聊天室、获取麦位属性并初始化 RTC 引擎。Web 端需在加入频道前注册远端音轨监听。
3. 参考 [自定义 IM 信令接入](/solution/chatroom/implement_im_signaling.html) 注册麦位信令和属性变更监听。消息收发和麦位管理共用同一条 IM 连接，无需重复登录。

## RTC 角色与上下麦

全房间共用一个频道，频道名由服务端生成并下发（如 `room_{chatroomId}`）。角色只有两种：

- **观众（audience）**：只订阅音频，不发布。进房默认角色，必须显式设置。
- **主播（broadcaster）**：发布自己的音频，房间内其他人自动订阅。

以下示例中的进房、上麦和下麦代码分别在对应事件发生时执行。上麦前，先核对麦位属性中的用户 ID 和请求号，确认当前用户已获得本次申请的麦位。上下麦时直接在当前频道切换角色，无需重新加入频道。

Android 和 iOS 端先调用 `muteLocalAudioStream(true)` 静音，再切换为主播并开启麦克风音轨发布，避免切换期间意外发声。Web 端上麦时创建麦克风轨道，切换为 `host` 后调用 `publish`。如需静音，调用 `micTrack.setMuted(true)`。

::: tabs#code

@tab Android

```kotlin
// 观众入会（只听）：v4 用 ChannelMediaOptions 指定角色
rtc.setChannelProfile(Constants.CHANNEL_PROFILE_LIVE_BROADCASTING)
rtc.joinChannel(rtcToken, channelName, uid, ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_AUDIENCE
})

// 上麦：先静音，再切主播并发流
rtc.muteLocalAudioStream(true)
rtc.updateChannelMediaOptions(ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_BROADCASTER
    publishMicrophoneTrack = true
})
rtc.muteLocalAudioStream(false)

// 下麦：先停发流，再切回观众
rtc.updateChannelMediaOptions(ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_AUDIENCE
    publishMicrophoneTrack = false
})
```

@tab iOS

```swift
// 观众入会
rtcKit.setChannelProfile(.liveBroadcasting)
let joinOptions = AgoraRtcChannelMediaOptions()
joinOptions.clientRoleType = .audience
rtcKit.joinChannel(byToken: rtcToken, channelId: channelName, uid: uid, mediaOptions: joinOptions)

// 上麦 / 下麦：用媒体选项同时切角色与发流，先静音再切
rtcKit.muteLocalAudioStream(true)
let onMicOptions = AgoraRtcChannelMediaOptions()
onMicOptions.clientRoleType = .broadcaster
onMicOptions.publishMicrophoneTrack = true
rtcKit.updateChannelMediaOptions(onMicOptions)
rtcKit.muteLocalAudioStream(false)

// 下麦：先停发流，再切回观众
let offMicOptions = AgoraRtcChannelMediaOptions()
offMicOptions.clientRoleType = .audience
offMicOptions.publishMicrophoneTrack = false
rtcKit.updateChannelMediaOptions(offMicOptions)
```

@tab Web

```javascript
// 观众入会：不创建、不发布任何轨道
await rtcClient.setClientRole("audience");
await rtcClient.join(appId, channelName, rtcToken, uid);

// 上麦：先创建麦克风轨道，再切 host 并 publish
const micTrack = await AgoraRTC.createMicrophoneAudioTrack();
await rtcClient.setClientRole("host");
await rtcClient.publish([micTrack]);
// 发布成功后，确认当前麦位仍属于本次请求，再显示“在麦”。
// 静音是轨道级操作：await micTrack.setMuted(true)

// 下麦：先取消发布并销毁本地轨道，再切回观众
await rtcClient.unpublish([micTrack]);
micTrack.stop();
micTrack.close();
await rtcClient.setClientRole("audience");
```

@tab HarmonyOS

```typescript
// RTC 客户端示例：接口以官方 SDK 文档与示例工程为准
rtcEngine.setChannelProfile(Constants.ChannelProfile.LIVE_BROADCASTING);
const options = new ChannelMediaOptions();
options.clientRoleType = Constants.ClientRole.AUDIENCE;
rtcEngine.joinChannelWithOptions(rtcToken, channelName, uid, options);

// 上麦：切主播并发流
const onMicOptions = new ChannelMediaOptions();
onMicOptions.clientRoleType = Constants.ClientRole.BROADCASTER;
onMicOptions.publishMicrophoneTrack = true;
rtcEngine.updateChannelMediaOptions(onMicOptions);

// 上麦成功确认：回调注册在初始化时的 rtcHandler 中
// onClientRoleChanged(oldRole, newRole)：newRole === Constants.ClientRole.BROADCASTER
// onAudioPublishStateChanged(channel, oldState, newState, elapsed)：
//   newState === Constants.StreamPublishState.PUBLISHED 才算真正发流成功

// 下麦：先停发流，再切回观众
const offMicOptions = new ChannelMediaOptions();
offMicOptions.clientRoleType = Constants.ClientRole.AUDIENCE;
offMicOptions.publishMicrophoneTrack = false;
rtcEngine.updateChannelMediaOptions(offMicOptions);
```

:::

**下麦流程：** 先停止发布音频（原生端设置 `publishMicrophoneTrack=false`；Web 端调用 `unpublish` 后销毁本地轨道），再切换为观众，最后向服务端发送 `seat_leave`（详见 [信令表](/solution/chatroom/implement_im_signaling.html#信令表)）以释放 `seat_n`。单独静音不等于下麦。用户断网或进程被终止时，KV 的 `autoDelete` 在用户离开聊天室时执行自动清理，因此服务端不能仅依赖客户端发送 `seat_leave`。

官方参考：[Android API 概览](https://docs.shengwang.cn/api-reference/rtc/android/rtc-api-overview)、[iOS API 概览](https://docs.shengwang.cn/api-reference/rtc/ios/rtc-api-overview)、[HarmonyOS API 概览](https://docs.shengwang.cn/api-reference/rtc/harmonyos/rtc-api-overview)、[Web API 参考入口](https://docs.shengwang.cn/api-reference/api)；`updateChannelMediaOptions` 与 `setClientRole` 均在“频道相关”分组。

:::tip
**一致性要求：** ① `uid` 必须为服务端维护的稳定数字映射，不得在每次连接时随机生成；② 同一房间的客户端必须使用由服务端统一下发的频道名；③ 角色切换必须具有幂等控制和超时处理，切换失败时需回滚 UI 状态，避免麦位显示为“在麦”但实际未发布音频。
:::

<details id="音频参数与首帧体验">
<summary>音频参数与首帧体验</summary>

语聊房仅需音频能力，优先使用纯音频 SDK 以减小安装包体积。配置音频参数时，应先保障语音清晰可辨，再优化音质：

| 场景 | 建议 | 说明 |
| --- | --- | --- |
| 普通语聊 | 单声道、16kHz 及以上采样率、语音场景 | 兼顾清晰度与带宽 |
| 音乐/电台房 | 立体声、更高采样率、音乐场景 | 需要播放背景音乐时切换 |
| 弱网 | 降低码率、开启弱网对抗 | 优先保障音频连续性，再考虑音质 |
| 进场体验 | 先渲染麦位图再出首帧音频 | 先显示麦位信息，避免音频播放时麦位图仍为空白 |

::: tabs#code

@tab Android

```kotlin
// 默认语聊场景：频繁上下麦/静音时音量更稳；电台房再切 GAME_STREAMING
rtc.setAudioScenario(Constants.AUDIO_SCENARIO_CHATROOM)
rtc.enableAudioVolumeIndication(200, 3, true)   // 200ms；官方建议 >100ms，驱动麦位波纹
// 音乐/电台房改用：rtc.setAudioScenario(Constants.AUDIO_SCENARIO_GAME_STREAMING)
```

@tab iOS

```swift
// 默认语聊场景；电台房再切 .gameStreaming
rtcKit.setAudioScenario(.chatRoom)
rtcKit.enableAudioVolumeIndication(200, smooth: 3, reportVad: true)   // 官方建议 >100ms
```

@tab Web

```javascript
// Web 端音频编码由客户端配置与浏览器采集参数决定；音量回调驱动麦位波纹
rtcClient.enableAudioVolumeIndicator();
rtcClient.on("volume-indicator", (volumes) => renderVolume(volumes));
```

@tab HarmonyOS

```typescript
// RTC 客户端示例：接口以官方 SDK 文档与示例工程为准
rtcEngine.setAudioScenario(Constants.AudioScenarioType.CHATROOM);
rtcEngine.enableAudioVolumeIndication(200, 3, true);   // 官方建议 >100ms
```

:::

官方参考：iOS 音量回调的完整 Swift 签名为 `enableAudioVolumeIndication(_:smooth:reportVad:)`，详见 [音频基础功能](https://docs.shengwang.cn/api-reference/rtc/ios/audio/audio-basic)；Android、HarmonyOS 的对应接口详见各自 [API 概览](https://docs.shengwang.cn/api-reference/rtc/android/rtc-api-overview)“音频基础功能”；Web 端音量回调与静音兼容建议详见 [浏览器兼容性](https://docs.shengwang.cn/realtime-media/rtc/reference/browser-compatibility)。`interval` 须大于 10ms，官方建议大于 100ms，本文统一取 200ms；音频场景 Android 为 `AUDIO_SCENARIO_CHATROOM`、iOS 为 `.chatRoom`、HarmonyOS 为 `Constants.AudioScenarioType.CHATROOM`，音乐/电台房再切 `GAME_STREAMING`。

</details>

<details id="背景音乐、音效与音频路由">
<summary>背景音乐、音效与音频路由</summary>

背景音乐和音效会影响房间内的音频收听内容，应为房主提供相应控制开关：

- **播放背景音乐**：房主端播放的背景音乐可由其他房间成员收听。若仅需发布背景音乐，应将房主端的采集音量设为 0，以停止发布房主语音。
- **分别控制背景音乐与人声**：仅发布背景音乐时，房主端将采集音量设为 0；若某个客户端不希望收听指定用户的语音，则将该用户在本地的播放音量设为 0。
- **音效**：鼓掌、入场等短音效通过短音效通道播放，避免与背景音乐争用资源。
- **第三方播放器共存**：接入第三方播放器时，入会前调用 `setParameters("{\"che.audio.keep.audiosession\":true}")`，避免相互打断；需要与其他 App 音频共存时用 `setParameters("{\"che.audio.mix_with_others\":true}")`。
- **音频路由**：Android 切后台或插入耳机时路由会变，需监听路由变化并恢复外放/听筒状态。

::: tabs#code

@tab Android

```kotlin
// RTC 集成示例：方法名与参数以官方 SDK 文档与示例工程为准
// 与第三方播放器共存：入会前设置，以避免音频中断
rtc.setParameters("{\"che.audio.keep.audiosession\":true}")
// 房主放歌：其他人能听到背景音乐（v4 签名：filePath, loopback, cycle, startPos）
rtc.startAudioMixing(musicPath, false, 0, 0)
// 仅发布背景音乐，不发布本地麦克风采集的语音
rtc.adjustRecordingSignalVolume(0)

// 停止在本地播放指定用户的语音
rtc.adjustUserPlaybackSignalVolume(targetUid, 0)
```

@tab iOS

```swift
// RTC 集成示例：方法名与参数以官方 SDK 文档与示例工程为准
rtcKit.startAudioMixing(musicPath, loopback: false, cycle: 0, startPos: 0)
rtcKit.adjustRecordingSignalVolume(0)
rtcKit.adjustUserPlaybackSignalVolume(targetUid, volume: 0)
```

@tab Web

```javascript
// RTC 集成示例：Web 端用 BufferSourceAudioTrack 播放，并单独 publish
const musicTrack = await AgoraRTC.createBufferSourceAudioTrack({ source: musicUrl });
musicTrack.startProcessAudioBuffer();
await rtcClient.publish([musicTrack]);
```

@tab HarmonyOS

```typescript
// RTC 客户端示例：接口以官方 SDK 文档与示例工程为准
rtcEngine.startAudioMixing(musicPath, false, 0, 0);
rtcEngine.adjustRecordingSignalVolume(0);
```

:::

官方参考：[播放音效或音乐文件（四端集成指南）](https://docs.shengwang.cn/realtime-media/rtc/build/audio/audio-effect-mixing)；`startAudioMixing` 参数按端区分——Android/HarmonyOS 为 `(filePath, loopback, cycle, startPos)`，iOS 为 `(_:loopback:cycle:startPos:)`。注意：S11 合规页面仍残留带 `replace:` 的旧签名，以 [iOS API 参考](https://docs.shengwang.cn/api-reference/rtc/ios/play/audio-mixing) 为准。

:::tip
**音量控制：** 背景音乐与语音共用音频链路，叠加后的音量受同一上限约束。仅播放背景音乐时，可将采集音量设为 0，再通过 `adjustPlaybackSignalVolume` 调整总播放音量，以降低多处音量调节造成失真的风险。
:::

</details>

## 更新房间界面

客户端分别根据消息发送结果、麦位分配结果和音频发布状态更新界面。例如，申请获批后可先显示“正在上麦”，待音频发布成功后再显示“在麦”。

| 结果 | 判断依据 | 界面反馈 |
| --- | --- | --- |
| 消息发送 | IM SDK 的发送结果 | 更新消息发送状态；失败可重试 |
| 麦位分配 | 服务端结果与最新 KV 中的 `uid + reqId` | 显示等待、拒绝或已分配 |
| 音频就绪 | RTC 发布回调，Web 则检查 `publish` 结果 | 发布成功后显示发言状态；失败停止采集并释放占用 |

如果音频发布失败，客户端应切回观众角色，并通知业务服务端释放本次请求占用的麦位。具体流程见 [上麦失败处理](/solution/chatroom/implement_im_signaling.html#_5-加入-rtc-并发布音频)。

## 主播端工作台

房主或管理员进房后，客户端根据用户权限显示主播端工作台。房主可以在工作台开播，房主和管理员可以查看麦位、处理上麦申请，并通过麦位菜单执行踢麦、锁麦和抱麦等操作。

| 主播端操作 | 触发方式 | 麦位处理方式 | 界面表现 |
| --- | --- | --- | --- |
| 开播 | 按 [房主开播](/solution/chatroom/quick_start.html#房主开播) 切换为主播并发布麦克风音频 | 使用建房时预留的 `seat_0`，无需另行申请 | 开播后显示“下播”按钮，下播后切回观众，保留房主麦位 |
| 处理申请 | 收 `seat_apply` CMD，点击“通过”后调用业务服务端分配接口（[上下麦流程与失败处理](/solution/chatroom/implement_im_signaling.html#_5-加入-rtc-并发布音频)） | 服务端校验空麦、锁麦、上限后 CAS 写 `seat_n` | 申请按到达时间排队；通过/拒绝均返回处理结果提示 |
| 邀请上麦 | 发 `seat_invite`（带 `ttl`） | 被邀请者返回 `seat_accept` 后，服务端写入 KV | 邀请进入等待态，超时自动撤回 |
| 抱麦 | 点击麦位中的“抱上麦”并发送 `seat_pull` | 服务端调用带 `/forced` 后缀的接口，以目标用户身份写入麦位属性（[信令表](/solution/chatroom/implement_im_signaling.html#信令表)） | 直接将目标用户移入麦位，无需其确认 |
| 踢下麦 | 通过麦位菜单发送 `seat_kick`（带 `reason`） | 服务端删除 KV，并通知被移下麦位的用户停止发布音频、切换为观众 | 麦位立即清空，被踢者收到理由提示 |
| 锁麦/解锁 | 通过麦位菜单发送 `seat_lock` | 服务端写 `seat_lock_n` | 锁图标；锁定后不允许观众自助上麦，仅允许房主抱麦 |

主播端工作台的基本操作流程如下：

1. **开播前**：确认建房时已设置 `seat_0` 与 `seat_mode`（详见 [建房流程](/solution/chatroom/setup_and_access.html#建房流程)）；若尚未设置，应先写入这些属性，再开播。
2. **进房后**：全量获取 `seat_*` 并渲染麦位，随后通过 KV 变更回调刷新界面（详见 [客户端读写 KV](/solution/chatroom/implement_im_signaling.html#客户端读写-kv)）。不应通过轮询更新界面，也不应另行维护独立于 KV 的本地麦位状态。
3. **运行中**：CMD 仅更新新申请、邀请超时等待处理事项；麦位显示在收到 KV 变更回调后更新。
4. **每次操作后**：以 KV 回调确认麦位状态变更成功。请求发出后，若 3 秒内 KV 未变化，则提示失败并允许重试；对账与冲突处理详见 [并发冲突与仲裁规则](/solution/chatroom/seat_protocol.html#结束与竞争处理) 和 [与 RTC 在线状态对账：处理僵尸麦与鬼麦](/solution/chatroom/offline_and_recovery.html#与-rtc-在线状态对账-处理僵尸麦与鬼麦)。

:::tip
**全房间禁麦与本地静音：** 主播端调用 `muteRemoteAudioStream` 仅停止本机播放对应用户的音频，其他观众仍可收听。若需让全房间停止收听某个麦位的音频，应由服务端将该麦位的 `state` 改为 `muted`，占麦客户端收到 KV 变更后调用 `muteLocalAudioStream(true)` 停止发布本地音频。隐藏管理按钮仅属于界面限制；服务端仍须逐项校验操作发起者是否具有房主或管理员权限。
:::

## 处理断线与退房

- 断线重连后，先确认用户仍在聊天室中，再获取最新麦位属性，按 [异常恢复流程](/solution/chatroom/offline_and_recovery.html#恢复麦位与音频) 恢复收听或发言。
- 用户被移出聊天室或房间解散时，立即停止音频采集和播放，退出 RTC 频道并关闭房间界面。
- 用户主动退房时，先停止发布音频并释放麦位，再退出 RTC 频道和聊天室。移除当前房间的监听并取消计时器，保留其他页面仍在使用的 IM 连接。示例见 [结束与资源释放](/solution/chatroom/implement_im_signaling.html#_7-结束与资源释放)。

## 检查集成结果

- 两个账号进入同一房间，能看到彼此的文字消息。
- 观众仅收听，未意外采集或发布音频。
- 申请、邀请和管理动作均由服务端校验，KV 更新后才改变麦位归属。
- 消息失败、麦位拒绝与音频失败分别提示，音频失败会回收麦位。
- 被踢或解散后，消息界面和音频均退出。
- 重复进入和退出房间不会重复注册监听或保留旧音轨。
