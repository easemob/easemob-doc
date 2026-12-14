# 平台支持与接口参考

## 支持平台与环境要求

| 端 | 要求 | 备注 |
| --- | --- | --- |
| Android | API Level 24+；JDK 17；Gradle 8.13；Kotlin 2.0.21 | CallKit 需悬浮窗、锁屏、录音、摄像头权限 |
| iOS | Xcode 16+；最低 iOS 15.0；SPM（推荐）或 CocoaPods 1.14.3+ | VoIP / 画中画需额外证书与后台权限 |
| Web | React 18+；Node 18+；IM SDK 4.16.0+ 或 UIKit 2.0.0+；现代浏览器（Chrome / Firefox / Safari / Edge） | CallKit 为 easemob-chat-uikit 组件；生产环境必须 HTTPS，本地可用 localhost |
| HarmonyOS | DevEco Studio NEXT 5.0.3.900+；API 12+；HarmonyOS 5.x 真机或模拟器 | SDK 为字节码 HAR，需 useNormalizedOHMUrl=true |
| 服务端 | 可访问公网 HTTPS；JDK 11+（Token 服务）／17+（Spring Boot 3 示例） | 需能访问 IM REST 与 RTC 服务 |

## API 速查表

| API / 类 | 平台 | 说明 |
| --- | --- | --- |
| EMClient.getInstance().init(context, options)｜ChatClient.getInstance().init(context, options)｜EMClient.shared().initializeSDK(with:)｜new WebIM.connection({appKey}) | Android｜HarmonyOS｜iOS｜Web | 初始化 IM SDK，传入 App Key（Android 用 EMClient/EMOptions；HarmonyOS 用 ChatClient/ChatOptions；CallKit 的 ChatClient 只是 EMClient 别名） |
| loginWithToken｜login(withUsername:token:)｜open({user, accessToken}) | Android·HarmonyOS｜iOS｜Web | 用户 ID + Token 登录 |
| CallKitClient.init(context, config) | Android | 初始化 CallKit，可配铃声与超时 |
| CallKitClient.startSingleCall(type, userId, ext) | Android | 发起一对一通话 |
| CallKitManager.shared.setup(config) | iOS | 初始化 CallKit（EaseCallUIKit） |
| CallKitManager.shared.call(with:type:extensionInfo:) | iOS | 发起一对一通话（.singleVideo / .singleAudio） |
| CallKitListener / CallServiceListener | Android / iOS | 来电、加入/离开、结束原因、错误、RTC 引擎回调 |
| EMMessage.createSendMessage(EMMessage.Type.CUSTOM) + sendMessage｜WebIM.message.create({type:'custom'}) + conn.send | Android｜Web | 自建信令：发送/接收自定义消息（可选） |
| EMMessage.createSendMessage(EMMessage.Type.CMD) + EMCmdMessageBody(action)｜ChatMessage.createSendMessage + CmdMessageBody｜WebIM.message.create({type:'cmd', action}) | Android｜HarmonyOS｜iOS｜Web | 自建信令：CMD 透传消息，接收回调 onCmdMessageReceived / cmdMessagesDidReceive / onCmdMessage；不存储、无离线 |
| AgoraRTC.createClient / join / publish / subscribe / leave | Web | 自建信令路线的入会、媒体发布、远端订阅与离会，见 [Web：发起和接听通话（自建信令）](/solution/1v1_video/implement_im_signaling.html#_2-初始化-rtc-引擎并注册监听) |
| RtcEngine.create / joinChannel / leaveChannel | Android | 通过 ChannelMediaOptions 设置发布与自动订阅，见 [Android：发起和接听通话（自建信令）](/solution/1v1_video/implement_im_signaling.html#_2-初始化-rtc-引擎并注册监听) |
| AgoraRtcEngineKit.sharedEngine / joinChannel / leaveChannel | iOS | 通过 AgoraRtcChannelMediaOptions 设置发布与自动订阅，见 [iOS：发起和接听通话（自建信令）](/solution/1v1_video/implement_im_signaling.html#_2-初始化-rtc-引擎并注册监听) |
| RtcEngine.create / joinChannelWithOptions / leaveChannel | HarmonyOS | 通过 ChannelMediaOptions 设置发布与自动订阅，见 [HarmonyOS：发起和接听通话（自建信令）](/solution/1v1_video/implement_im_signaling.html#_2-初始化-rtc-引擎并注册监听) |
| voiceMessageToText | 全平台 | 语音消息转文字 |
| POST /token | 服务端 | App Token 与 User Token |
| GET /users/{username}/status | 服务端 | 查询在线状态，返回 data.<用户ID> |

:::tip
方法签名以项目锁定的 SDK 版本和对应官方文档为准。升级 SDK 前请核对 CallKit 依赖的 IM 版本范围（CallKit 基于 IM 4.16.0 及以上）。另：官方 CallKit API 参考只列出方法与回调签名，`CallInfo`、`CallError` 的字段清单未公开列出，字段名请对照 SDK 类型定义使用。
:::

## 限制与配额

| 项目 | 限制 / 额度 | 备注 |
| --- | --- | --- |
| CallKit 群组通话人数 | ≤ 16 人（含发起者） | 1V1 场景不受限 |
| 呼叫超时 | Android 默认 30s，可配置 | CallKitConfig.callTimeout（默认值 30）；iOS 以 CallKitConfig 默认值为准 |
| Token 接口频率 | 300 次/秒/App Key | App Token 与 User Token 共用 |
| 用户/推送接口频率 | 100 次/秒/App Key | 合计口径 |
| 内容审核试用 | 7 天 | 开通即用，无需额外集成 |
| 消息翻译 | 单次 10,000 字符 | 仅支持普通文本消息 |
| 语音转文字调用频率 | 50 次/秒/App Key | 语音消息与语音文件转文字两个接口合计 |
| 推送任务并发 | 3 个 / 5 分钟周期 | 全量与标签任务 |


## 问题排查

**Web 端 CallKit 支持范围**

CallKit 支持 **Android / iOS / Web** 三端，Web 版是 `easemob-chat-uikit` 里的 React 组件（`Provider` + `CallKit`），依赖 IM SDK 4.16.0+ 或 UIKit 2.0.0+。只有 **HarmonyOS** 目前没有 CallKit，所以技术栈一旦包含鸿蒙，所有客户端统一按 [开发与集成（自建信令）](/solution/1v1_video/implement_im_signaling.html) 用“IM 消息 + RTC SDK”自建信令。若只做三端，在 Web 上重复实现一套信令与通话状态机属于不必要的重复开发。

## 下一步

- [下载与官方文档](/solution/1v1_video/downloads.html)
