# Agora Chat React Native SDK 2.0.0 更新汇总

## 新增功能

### 复合消息

一条消息可携带多个消息体（例如文本加文件），原生 SDK 每条消息最多支持 20 个消息体，发送时校验消息体类型组合。

- `ChatMessage.bodies`：完整的有序消息体列表。
- `ChatMessage.contentType`：消息包含多个消息体时为 `ChatMessageType.MULTIBODY`，否则为唯一消息体的类型。
- `ChatMessage.createSendMessage`：支持以 `bodies` 替代 `body` 创建多消息体消息。

### 流式消息接收

支持接收服务端下发的流式消息，客户端不提供流式消息发送能力。

- 通过 `ChatMessageEventListener.onStreamMessagesReceived` 接收流式消息。
- 通过 `ChatMessage.streamChunk`（`ChatStreamChunk`）获取分片状态、错误码和文本内容。

### 用户信息自动管理

开启 `ChatOptions.enableUserInfo` 后，SDK 自动同步、缓存和更新用户信息：发送消息时携带发送方信息，接收消息时根据更新时间更新本地缓存。

- `ChatMessage.senderInfo`（`ChatMessageSenderInfo`）：消息发送方信息。
- `ChatUserInfoManager.getLocalUserInfoByIds`：查询本地内存中的用户信息。
- `ChatUserInfoEventListener`：监听用户信息更新。

### 群成员名片

支持群名片设置、本地查询和变更监听。

- `ChatGroupManager.updateGroupNamecard`：更新当前用户在群组中的名片。
- `ChatGroupManager.getGroupNamecard`：查询本地群名片。
- `ChatGroupEventListener.onUserGroupNamecardChanged`：监听群名片变化。
- `ChatGroupMember.namecard`、`nickname`、`avatarUrl`：群成员名片、昵称和头像。

### 好友同步及非好友用户属性订阅

好友对象除用户 ID、备注外，还提供用户属性和好友添加时间：

- `ChatContact.userInfo`：好友用户属性。
- `ChatContact.addTimestamp`：好友添加时间。
- `ChatContactEventListener.onContactInfoUpdate`：好友用户信息更新通知。

支持订阅非好友用户的属性变化，使用前需开通相应服务：

- `ChatUserInfoManager.subscribeUsersInfo` / `unsubscribeUsersInfo`：订阅与取消订阅。
- `ChatUserInfoManager.fetchSubscribedUsers`：查询已订阅用户。

### 消息回调路由

通过 `ChatMessage.webhookEnv` 设置回调路由标识，使消息按指定路由触发发送前、发送后回调。

### 会话管理增强

- `ChatManager.getConversationsFromDB`：分页获取本地会话；配套 `ChatOptions.autoLoadConversations`（默认 `true`），使用分页前需在初始化时设为 `false`。
- `ChatManager.getAllConversations` 新增 `isSort` 参数（默认 `true`）：置顶会话在前，其余按最新消息时间倒序；传 `false` 跳过排序。
- `ChatConversation.displayName`、`displayAvatar`：会话展示名称与头像（可能为空）。
- `ChatManager.deleteConversations`：批量删除本地会话，可选是否同时删除会话内消息。

### 多设备事件

- `GROUP_UPDATE`（34）：当前账号其他设备更新群信息时触发，双端均支持。
- `ConversationUnreadMessageCountCleared`（65）、`AllConversationUnreadMessageCountCleared`（66）：当前账号其他设备清理会话未读数时触发。

## 架构与接口调整

### 统一数据同步

通过 `ChatOptions.dataSyncType`（`ChatDataSyncType` 枚举，可按位组合）配置登录后自动同步的数据类型：会话、好友和已加入群组。

- `ChatConnectEventListener.onDatabaseOpened`：本地数据库已打开，此时即可读取本地数据。
- `ChatConnectEventListener.onDataSyncStart` / `onDataSyncFinish`：指定类型数据开始 / 结束同步。

如需展示本次登录后从服务端同步的最新数据，应等待对应类型同步成功，再读取本地数据并刷新界面。省略 `dataSyncType` 时双端默认同步会话。

### 群组配置模型重构

- 移除 `ChatGroupStyle` 枚举和 `ChatGroupOptions` 类；新增 `ChatGroupConfigs` 类（`isPublic`、`joinApprovalRequired`、`allowInvites`、`maxCount`、`inviteNeedConfirm`、`ext`）和 `ChatGroupConfigsType` 枚举。
- `ChatGroup.options` 替换为 `configs`；`isDisabled` 上移至 `ChatGroup` 顶层。
- `createGroupEx` 以 `configs` 替代 `options`，废弃的 `createGroup` 移除。
- 新增 `ChatGroupManager.updateGroupConfigs`，建群后按类型更新配置。
- 移除 `ChatGroupManager.fetchPublicGroupsFromServer`。

### 已读回执与未读数管理

单聊和群聊已读回执统一为消息级设置、批量发送和统一接收：

- `ChatMessage.isNeedReadReceipt`：发送前设置，控制单条消息是否需要已读回执。
- `ChatManager.sendMessageReadReceipts`：批量发送已读回执。
- `ChatMessageEventListener.onMessageReadReceipts`：统一接收单聊和群聊实时已读回执，替代 `onMessagesRead`、`onGroupMessageRead`、`onConversationRead`。
- `ChatManager.getGroupMessageReadReceipts` / `fetchGroupMessageReadReceipts`：查询群消息已读回执汇总。
- `ChatGroupMessageAck` 模型替换为 `ChatGroupReadReceipt`（`from` 由用户 ID 字符串改为 `ChatGroupMemberInfo` 对象，移除 `content` 字段），新增 `ChatMessageReadReceipt` 模型。

`ChatMessage` 已读相关属性重命名并改为只读：

| 原属性 | 新属性 |
| --- | --- |
| `hasReadAck` | `isPeerRead`（只读） |
| `hasRead` | `isRead`（只读） |
| `needGroupAck` | `isNeedReadReceipt`（发送前设置） |
| `groupAckCount` | `groupReadReceiptCount`（只读） |

本地未读数清理与发送已读回执相互独立：

- `ChatManager.getUnreadCount`：获取本地会话未读总数，统计范围不再包含聊天室会话、消息话题及推送提醒类型为 `MentionOnly` 或 `None` 的会话。
- `clearConversationUnreadMessageCount` / `clearAllConversationUnreadMessageCount`：清除指定 / 全部会话未读数，不再发送已读回执；清理结果同步到当前账号其他设备（见多设备事件 65 / 66）。

### 推送凭证

- 移除 `ChatOptions.pushConfig` 和 `ChatPushConfig` 类，以及 `ChatClient.updatePushConfig`。
- 改用 `ChatClient.bindDeviceToken({ deviceToken, notifierName? })` 绑定普通推送 Token。Android 仅支持 FCM，`notifierName` 必须传入 FCM Sender ID。iOS 使用 APNs，忽略 `notifierName`。
- Android 应用需在原生工程中集成并初始化 FCM，获取 FCM Token 后再调用 `bindDeviceToken`。
- iOS 证书名改为初始化选项：新增 `ChatOptions.apnsCertName`（APNs）和 `ChatOptions.pushKitCertName`（PushKit），初始化时传入，运行时不可修改。
- iOS 使用 `ChatClient.bindPushKitToken({ deviceToken })` 和 `unbindPushKitToken()` 管理 VoIP 推送。登录前尝试绑定时，原生 SDK 会缓存有效的 Token，并在登录成功后重试。
- iOS 调用 `logout(true)` 时，只有配置了 `apnsCertName` 且普通推送 Token 解绑成功，SDK 才会继续解绑 PushKit Token。仅使用 PushKit 时，请先等待 `unbindPushKitToken()` 成功，再退出登录。解绑失败时请按[退出登录](login.html#退出登录)中的说明处理。

### iOS 集成方式

默认使用 CocoaPods 安装 `HyphenateChat`。如果宿主工程提供 `spm_dependency` 并使用 `USE_FRAMEWORKS=dynamic` 安装依赖，`ChatSdk.podspec` 会选择推荐的 Swift Package Manager（SPM）方式。详见 [iOS 集成方式选择](migration_guide.html#ios-集成方式选择)。

### 历史接口清理

#### 1. 数据同步后不再需要的服务端拉取接口

开启 `ChatOptions.dataSyncType` 相应类型的自动同步，通过 `onDataSyncStart` / `onDataSyncFinish` 监听同步进度，之后读取本地数据。

| 数据类型 | 清理接口 | 替代方式 |
| --- | --- | --- |
| 会话 | `ChatManager.fetchAllConversations`、`fetchConversationsFromServerWithPage`、`fetchConversationsFromServerWithCursor`、`fetchPinnedConversationsFromServerWithCursor`、`fetchConversationsByOptions` | 自动同步后使用 `getAllConversations` 或 `getConversationsFromDB` 查询本地会话；`ChatConversationFetchOptions` 类一并移除。 |
| 好友 | `ChatContactManager.getAllContactsFromServer`、`fetchAllContacts`、`fetchContacts` | 自动同步后读取本地好友数据；`onContactSyncStart`、`onContactSyncFinish` 回调及 `ChatOptions.requireAck`、`enableAutoSyncContacts` 属性一并移除。 |
| 已加入群组 | `ChatGroupManager.fetchJoinedGroupsFromServer` | 自动同步后读取本地群组列表；群详情、成员等按需查询接口保留。 |

#### 2. 改为由业务服务器调用的接口

| 能力 | 清理接口 | 迁移方式 |
| --- | --- | --- |
| 聊天室创建、销毁 | `ChatRoomManager.createChatRoom`、`destroyChatRoom`（原生 SDK 同时移除 `getAllChatRooms`） | 由业务服务器通过 REST API 管理聊天室生命周期。 |
| 消息举报 | `ChatManager.reportMessage` | 客户端将举报信息提交至业务服务器，由业务服务器对接举报处理。 |

#### 3. 删除已废弃（deprecated）接口

| 模块 | 清理接口 | 迁移方式 |
| --- | --- | --- |
| 账号登录 | 密码登录 `ChatClient.login`、Agora Token 登录 `ChatClient.loginWithAgoraToken`、`ChatClient.isLoginBefore`、`ChatOptions.autoLogin` 和 `onUserDidLoginFromOtherDevice` 回调 | 统一使用 `ChatClient.loginWithToken` 异步登录；应用启动后主动登录，不再使用自动登录。 |
| 用户注册 | `ChatClient.createAccount` | 由业务服务器注册用户、获取并下发 Token。 |
| 设备管理 | `getLoggedInDevicesFromServer`、`kickDevice`、`kickAllDevices` 的旧鉴权方式 | 改用 Token 鉴权：`getLoggedInDevicesFromServer(userId, token)`、`kickDevice(userId, token, resource)`、`kickAllDevices(userId, token)`。 |
| Token 续期 | `ChatClient.renewAgoraToken` | 更名为 `ChatClient.renewToken`。 |
| 初始化 | `ChatOptions` 公开构造器 | 使用 `ChatOptions.withAppKey` 或 `ChatOptions.withAppId`。 |
| 聊天室 | `ChatRoomManager.joinChatRoom` | 使用 `joinChatRoomEx`。 |
| 群组 | `ChatGroupManager.fetchGroupInfoFromServer` | 使用 `fetchGroupInfoWithoutMembersFromServer`。 |
| 消息查询 | `ChatManager.searchMsgFromDB` / `getMessagesWithMsgType` / `getMessages` / `getMessagesWithKeyword` / `getMessageWithTimestamp` 及 `ChatConversation` 同名四个废弃方法 | 使用 `getMsgsWithMsgType` / `getMsgs` / `getMsgsWithKeyword` / `getMsgWithTimestamp`。 |
| 消息修改 | `ChatManager.modifyMessageBody` | 使用 `modifyMsgBody`。 |
| 历史消息 | `ChatManager.fetchHistoryMessages` | 使用 `fetchHistoryMessagesByOptions`。 |
| 图片消息体 | `ChatImageMessageBody.thumbnailSecret` | 使用 `secret`。 |
| 漫游消息选项 | `ChatFetchMessageOptions.from` | 使用 `senders`。 |
| 关键词搜索参数 | `ChatManager.getConvMsgsWithKeyword`、`ChatConversation.getMsgsWithKeyword` 的废弃 `sender` 参数 | 使用 `senders`。 |
| 聊天室 | `ChatRoom.muteList` | 使用 `muteKVList`。 |
| 群组回调 | `onMemberJoined` / `onMemberExited` | 使用批量回调 `onMembersJoined` / `onMembersExited`。 |
| 聊天室回调 | `onMuteListAdded` | 使用 `onMuteListAddedV2`。 |
| 事件常量 | `onMessagesRecalled`、`onMessageReadAck`、`onMessageDeliveryAck`、`onMessageStatusChanged` | 使用对应的新事件回调。 |

## 优化与行为变化

### 网络连接优化

- 底层支持 LZ4 协议压缩。
- 使用 `ChatClient.getConnectionState` 查询连接状态，返回三态 `ChatConnectionState`（`connected` / `connecting` / `disconnected`）；`ChatClient.isConnected` 废弃。
- 新增 `ChatOptions.disconnectNotifyThreshold`（单位：秒，默认 10）：连接成功后发生可恢复断线且在阈值内恢复时，不回调 `onDisconnected`，减少短暂网络波动造成的断线提示。
- 新增 `ChatOptions.ntpServers`；开启 NTP 对时后，使用校准时间判断 Token 是否过期，减少设备时间偏差的影响。
- （Android）TCP/WebSocket 连接超时由 5 秒提升至 20 秒，非附件 HTTP 请求超时由 10 秒提升至 20 秒，整体登录超时由 30 秒提升至 70 秒。

服务端断连回调整合：

- `ChatConnectEventListener` 的各类断连回调统一为 `onDisconnected(errorCode?, info?)`，通过错误码携带原因，见 `ChatDisconnectErrorCode` 枚举（取值与原生 `EMError` 一致；未列入枚举的错误码也可能收到）。
- 移除 `onAppActiveNumberReachLimit`、`onUserDidLoginFromOtherDeviceWithInfo`、`onUserDidRemoveFromServer`、`onUserDidForbidByServer`、`onUserDidChangePassword`、`onUserDidLoginTooManyDevice`、`onUserKickedByOtherDevice`、`onUserAuthenticationFailed`。
- 登出类错误码（8、104、110、202、204、206、207、213、214、216、217、220、304、305）使登录态失效，需重新登录；连接类错误码（2、4、300、303、306）及其他未列出错误码保持登录态，SDK 自动重连。Token 过期导致的登出仍只触发 `onTokenDidExpire`。

### 消息与附件处理优化

- 图片消息区分原图、大图和缩略图，优化非原图发送及资源路径处理。
- 使用 `ChatManager.downloadBigImage` 下载大图。
- `ChatImageMessageBody.bigImageLocalPath`、`bigImageRemotePath`、`bigImageDownloadStatus`、`isOriginalImage`：读取图片资源信息。
- `ChatMessage.body` 变为 `bodies` 的访问器：读取返回首个消息体，赋值则以该消息体替换整个列表。单消息体消息行为不变；由于不再是自有属性，`JSON.stringify(message)` 输出包含 `bodies` 而非 `body`。

### 本地数据与会话行为

- 本地会话列表默认不包含聊天室会话；`ChatOptions.enableChatroomConversation`（默认 `false`）仅控制获取本地会话列表时是否包含聊天室会话，不控制会话的创建与存储，也不影响聊天室消息收发。
- 本地数据库启用 WAL 模式，提升并发读写性能；Android 同时优化读连接池、好友备注懒加载和数据库迁移。
- （Android）后台断连行为调整：仅在开启 `usePushInBackground` 且已绑定推送 Token 时，进入后台 10 秒后断开连接。本 SDK 未暴露 `usePushInBackground`，默认情况下不再因进入后台而断开连接。

## 问题修复

### 网络与稳定性

- 修复网络错误后重连失败的问题；Android 同时修复重连挂起和偶发死锁。
- （Android）修复推送 Token 上传与登出并发时的崩溃，以及过期上传任务错误更新本地 Token 状态的问题。
- （Android）修复网络传输、任务队列和数据库缓存的多处并发安全问题。
- （Android）修复重置连接地址列表时的崩溃。
- （iOS）修复遍历 DNS 配置时可能崩溃的问题。
- 修复账号被服务端强制下线（其他设备登录、账号移除或禁用）后本地登录态清理不及时的问题。

### 消息与附件

- （Android）修复空消息 ID 导致的崩溃和空消息体导致的数据库错误，空消息体消息不再入库和回调。
- （Android）修复附件远端路径非法时缺少发送回调、附件上传 HTTP 超时单位换算错误的问题。
- （Android）修复关闭附件 MD5 校验后上传仍可能执行预校验的问题。
- （Android）修复修改消息时复用请求标识可能导致响应匹配错误的问题。
- （iOS）修复未设置 `displayName` 时上传附件可能触发 2 MB 大小限制的问题，SDK 回退使用本地文件名。
- （iOS）修复关闭自动附件上传且附件远端路径为空时缺少发送回调的问题。
- （Android）修复从服务端拉取历史消息后，会话最后一条消息未更新的问题。
- 修复群消息与群事件回调顺序异常的问题。

### 用户、好友、群组与聊天室

- （iOS）修复 `ChatContactManager.deleteContact` 的 `keepConversation` 行为反转的问题：该值此前被直接传给原生 `isDeleteConversation` 参数，导致传 `true` 时删除会话、传 `false` 时保留，现行为与文档一致（Android 不受影响）。
- （Android）修复更新用户属性时的崩溃和用户属性回调中的 JNI 局部引用泄漏。
- （Android）修复退出或解散群组时本地清理与回调线程时序导致的崩溃。
- （Android）修复 Presence 时间戳未初始化和缺少分页大小校验的问题。
- （Android）修复切换账号时可能复用上一账号数据库缓存的问题。
- （Android）修复登录前调用 `ChatManager.deleteAllMessageAndConversation` 导致的崩溃。
- （iOS）修复多设备同步解析异常导致会话免打扰信息不准确的问题。

### React Native 层

- 修复原生桥与 TypeScript 层事件字段不一致：`onAdminAdded` / `onAdminRemoved` 正确携带 `admin`，`onAllGroupMemberMuteStateChanged` / `onAllChatRoomMemberMuteStateChanged` 正确携带 `isAllMuted`，iOS 端 `onRequestToJoinDeclined` 正确携带 `decliner`，`ChatRecalledMessageInfo.recalledConvId` 正确填充。
- 修复 Android 端 `ChatManager.getConvMsgsWithKeyword` 省略 `senders` 参数时搜索永远返回空结果的问题。
- 修复原生入参转换：可选字段仅在提供时生效，不再被桥接层默认值覆盖；TypeScript 消息工厂及文件、图片、视频、语音、位置消息体构造参数与原生 SDK 语义对齐。
- 修正 `ChatPresence.lastTime`、`expiryTime`、`ChatRoom.memberCount`、`maxUsers` 类型由字符串改为数字。
