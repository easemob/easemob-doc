---
headerDepth: 2
---

# 平台支持

本方案的 SDK 自定义接入覆盖 Android、iOS、Web 和 HarmonyOS。使用 ChatroomUIKit 时还需同时满足对应 UI 组件的环境要求，不能直接用 IM SDK 的最低系统版本代替 UI 组件或 RTC SDK 的要求。

## 支持平台与系统版本

| 端/组件 | 要求 | 说明 |
| --- | --- | --- |
| Android SDK | API 21+，targetVersion 33+，JDK 17+ | Android Studio Meerkat 及以上 |
| iOS SDK | iOS 10.0+ | SPM 推荐，CocoaPods 即将废弃 |
| HarmonyOS SDK | API 12+，DevEco Studio NEXT 5.0.3.900+ | 1.3.0+ 采用字节码 HAR，需 `useNormalizedOHMUrl` |
| Web SDK | 4.x | 浏览器与服务端 Node 环境 |
| RTC SDK | Android 音频 SDK v4.7.1：Gradle `cn.shengwang.rtc:voice-sdk:4.7.1`，Java 包名 `io.agora.rtc2` | 纯音频场景用音频 SDK，包体更小；ProGuard 保留 `-keep class io.agora.**{*;}` |
| 服务端 | JDK 17+ | 示例不依赖第三方库 |

:::tip
**平台差异：** Android、iOS、Web 和 HarmonyOS 使用相同的架构，差异主要在 SDK 类名、事件名和系统权限申请。RTC SDK 分为纯音频版和全量音视频版，语聊房可使用纯音频版。HarmonyOS 的 IM 能力与其他三个平台一致，支持麦位 KV 和消息接口。
:::

上述环境为原方案示例的基线。实际最低系统版本取 IM SDK、RTC SDK、UI 组件三者要求的交集，并以采用版本的集成文档为准。例如 iOS ChatroomUIKit 当前快速开始要求 iOS 13+，高于上表 IM SDK 基线；不要据此宣称所有组合都支持 iOS 10。

本组文档为 Android、iOS、Web 提供 ChatroomUIKit 接入说明，HarmonyOS 使用 SDK 自定义接入。Flutter、React Native 等组件资料可从 [下载](/solution/chatroom/reference/downloads.html) 进入，本文未提供这些平台完整的麦位与 RTC 集成代码。

## 浏览器要求

Web 语聊房需要同时满足 IM Web SDK、ChatroomUIKit（如使用）和 RTC Web SDK 的浏览器要求。IM 文档列出的可运行浏览器，不等于能进行实时语音。

- 使用满足所选 RTC SDK 要求的现代 Chrome、Edge、Firefox 或 Safari，并以官方兼容表为准。
- 麦克风采集需要 HTTPS 或浏览器认可的本机安全上下文；授权通常应在用户操作后请求。
- 首次播放可能受自动播放策略影响，提供“点击收听”入口。
- 页面挂起、锁屏、切后台和音频设备切换可能中断采集或播放，需真机验证。
- 不以旧版 IE 等 IM 兼容信息作为 RTC 语聊房的兼容承诺。

## 跨平台语聊房

各端使用同一 IM 应用、RTC 项目及兼容协议；业务服务端统一下发聊天室 ID、频道名和 RTC UID。保持 `seat_n` 的 JSON 字段类型、版本、请求号和消息扩展字段一致。

同一个概念在各平台的类名、参数标签和回调名可能不同，应使用对应平台代码。纯音频和全量 RTC SDK 的引入方式不同，不能在同一应用中重复引入冲突版本。

<details id="各端-api-速查">
<summary>各端 API 速查</summary>

Android、iOS、Web 和 HarmonyOS的方法名不同，混用是最常见的编译错误来源。

| 能力 | Web（4.x） | Android（4.x） | iOS（4.x） | HarmonyOS |
| --- | --- | --- | --- | --- |
| 初始化 | `new WebIM.connection({appKey})` | `EMClient.getInstance().init(ctx, EMOptions)` | `EMClient.shared().initializeSDK(with:)` | `ChatClient.getInstance().init(ctx, ChatOptions)` |
| 登录 | `conn.open({user, accessToken})` | `loginWithToken(user, token, EMCallBack)` | `login(withUsername:token:)` | `loginWithToken(userId, token)` |
| 加入聊天室 | `conn.joinChatRoom({roomId})` | `chatroomManager().joinChatRoom(roomId, cb)` | `roomManager?.joinChatroom(_:ext:leaveOtherRooms:)` | `chatroomManager()?.joinChatroom(roomId)` |
| RTC 退房 | `track.stop()` + `track.close()` + `await client.leave()` | `leaveChannel()` + `RtcEngine.destroy()` | `leaveChannel(_:)` + `AgoraRtcEngineKit.destroy()` | `leaveChannel()` + `RtcEngine.destroy()` |
| 发聊天室消息 | `conn.send(WebIM.message.create(...))` | `EMMessage.createTextSendMessage` + `setChatType(ChatRoom)` + `sendMessage` | `EMChatMessage(conversationID:body:ext:)` + `chatType = .chatRoom` + `chatManager?.sendMessage(...)` | `ChatMessage.createTextSendMessage` + `setChatType(ChatType.ChatRoom)` + `sendMessage` |
| 发自定义消息 | `type:"custom"` + `customEvent` + `customExts` + `ext` | `EMCustomMessageBody(event)` | `EMCustomMessageBody(event:customExt:)` | `CustomMessageBody(event)` + `setParams` |
| 发透传消息（CMD） | `type:"cmd"` + `action` + `ext` + `receiverList` | `EMMessage.createSendMessage(Type.CMD)` + `EMCmdMessageBody(action)` + `setChatType(ChatRoom)` + `setReceiverList` | `EMCmdMessageBody(action:)` + `chatType = .chatRoom` + `receiverList` | `CmdMessageBody(action)` + `createSendMessage(to, body, ChatType.ChatRoom)` + `setReceiverList` |
| 收透传消息（CMD） | `onCmdMessage` | `onMessageReceived`（`Type.CMD`） | `messagesDidReceive`（`EMCmdMessageBody`） | `onMessageReceived`（`CmdMessageBody`） |
| 设置麦位 KV | `conn.setChatRoomAttribute({...})` | `asyncSetChatroomAttribute(roomId,key,value,autoDelete,cb)` | `setChatroomAttributes(_:key:value:autoDelete:)` | `setChatroomAttributes(params)` |
| 强制写 KV | `isForced: true` | `asyncSetChatroomAttributeForced(...)` | `setChatroomAttributesForced(...)` | `params.isForced = true` |
| 全量获取 KV | `getChatRoomAttributes({chatRoomId})` | `asyncFetchChatRoomAllAttributesFromServer` | `fetchChatroomAttributes(_:keys:)` | `fetchChatroomAttributes(roomId)` |
| 属性变更回调 | `updateChatRoomAttributes` | `onAttributesUpdate` | `chatroomAttributesDidUpdated` | `onAttributesUpdate` |
| 被移出房间 | `removeMember`（被踢）/ `destroy`（解散） | `onRemovedFromChatRoom`/`onChatRoomDestroyed` | `didDismissFromChatroom` | `onRemovedFromChatroom` |
| 收文本消息 | `addEventHandler("connection&message",{onTextMessage})` | `addMessageListener`（`onMessageReceived`） | `add(_:delegateQueue:)`（`messagesDidReceive`） | `addMessageListener`（`ChatMessageListener`） |
| 公开聊天室列表 | `getChatRooms({pagenum,pagesize})` | `fetchPublicChatRoomsFromServer(pageNum,pageSize)` | `getChatroomsFromServer(withPage:pageSize:)` | `fetchPublicChatroomsFromServer(pageNumber,pageSize)` |

:::tip
**平台接口注意事项：** Web 创建自定义消息时，缺少 `ext` 会导致创建失败；Android 的 `autoDelete` 与 `isForced` 分属不同方法的参数，不应传入同一方法；iOS 属性接口的参数标签以 SDK 头文件为准，不应直接使用 Android 的参数顺序。
:::

</details>

<details id="配额与限制">
<summary>配额与限制</summary>

| 项目 | 上限 | 备注 |
| --- | --- | --- |
| 聊天室成员 | 10,000 | 房间容量规划按此倒推 |
| 房主 + 管理员 | 100 | 层级管理最多 100 人 |
| 聊天室名称/描述 | 128/512 字符 | 建房时校验 |
| 聊天室公告 | 512 字符 | 更新公告接口 |
| 自定义属性数量 | 100 个/房间 | 每个麦位使用一个键即可满足本方案需求 |
| 属性 key/value | 128/4096 字符 | value 仅保存必要字段 |
| 单次设置属性 | 10 个 | 初始化麦位分 2 次 |
| 聊天室消息频率 | 20 条/秒/房间 | 超限先丢低优先级 |
| 消息体/附件 | 5KB/10MB | 较大内容使用文件传输 |
| 定向消息 | 20 人 | 定向发送时按接收人数上限拆分 |
| 创建聊天室 | 50 次/秒/AppKey | 建房要限流 |
| 属性设置/翻译 | 100 次/秒/AppKey | 全应用共用 |
| 聊天室消息 REST | 100 次/秒、100 条/秒 | 服务端广播需遵守该上限 |
| 推送目标 | 100 个/次 | 批量推送 |
| 推送标题/内容 | 32/100 字符 | 汉字算 2 字符 |
| 推送 ext | 10 个键值对、1024 字符 | 只放路由信息 |
| 翻译文本 | 10,000 字符（×目标语言数） | 长文分段 |
| 语音转文字 | 10MB/60 秒/50 次/秒 | 语音消息不支持 PCM；本地文件支持 PCM |

</details>

配额和接口频率应结合应用实际开通能力再次确认，不能把静态文档中的容量表当作压测结果或服务承诺。
