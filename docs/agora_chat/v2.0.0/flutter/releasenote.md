# Agora Chat Flutter SDK 2.0.0 更新汇总

## 新增功能

### 复合消息

一条消息可携带多个消息体（例如文本加文件），原生 SDK 每条消息最多支持 20 个消息体。

- `ChatMessage.bodies`：完整的有序消息体列表。
- `ChatMessage.appendBody`：发送前追加消息体。
- `ChatMessage.createMultiBodySendMessage`：创建复合消息。
- `ChatMessage.contentType`：消息包含多个消息体时为 `MessageType.MULTIBODY`，否则为唯一消息体的类型。

### 流式消息接收

支持接收服务端下发的流式消息，客户端不提供流式消息发送能力。

- 通过 `ChatEventHandler.onStreamMessagesReceived` 接收流式消息。
- 通过 `ChatMessage.streamChunk`（`ChatStreamChunk`）获取分片状态、错误码和文本内容。

### 用户信息自动管理

开启 `ChatOptions.enableUserInfo` 后，SDK 自动同步、缓存和更新用户信息：发送消息时携带发送方信息，接收消息时根据更新时间更新本地缓存。

- `ChatMessage.senderInfo`（`ChatMessageSenderInfo`）：消息发送方信息。
- `ChatUserInfoManager.getLocalUserInfoByIds`：查询本地内存中的用户信息。
- `ChatUserInfoEventHandler.onSelfUserInfoUpdate` / `onUserInfoUpdate`：监听当前用户及其他用户信息更新。

### 群成员名片

支持群名片设置、本地查询和变更监听。

- `ChatGroupManager.updateGroupNamecard` / `getGroupNamecard`：更新与查询群名片。
- `ChatGroupEventHandler.onUserGroupNamecardChanged`：监听群名片变化。
- `GroupMemberInfo.namecard`、`nickname`、`avatarUrl`：群成员名片、昵称和头像。

### 好友同步及非好友用户属性订阅

好友对象除用户 ID、备注外，还提供用户属性和好友添加时间：

- `ChatContact.userInfo`：好友用户属性。
- `ChatContact.addTimestamp`：好友添加时间。
- `ChatContactEventHandler.onContactInfoUpdate`：好友用户信息更新通知。

支持订阅非好友用户的属性变化，使用前需 Contact [support@agora.io](mailto:support@agora.io) 开通相应服务：

- `ChatUserInfoManager.subscribeUsersInfo` / `unsubscribeUsersInfo`：订阅与取消订阅。
- `ChatUserInfoManager.fetchSubscribedUsers`：查询已订阅用户。

### 消息回调路由

通过 `ChatMessage.webhookEnv` 设置回调路由标识，使消息按指定路由触发发送前、发送后回调。

### 会话管理增强

- `ChatManager.getConversationsFromDB`：分页获取本地会话；使用前需在初始化时设置 `ChatOptions.autoLoadConversations: false`（默认 `true`）。
- `ChatManager.loadAllConversations` 新增 `isSort` 参数（默认 `true`）：置顶会话在前，其余按最新消息时间倒序；传 `false` 返回未排序的本地会话列表。
- `ChatConversation.name`、`avatar`：会话展示名称与头像（只读，可能为空）。
- `ChatManager.deleteConversations`：批量删除本地会话，可选是否同时删除会话内消息；不存在的会话 ID 会被忽略。

### 群共享文件下载回调

- 新增 `ChatGroupManager.downloadCallback`（`ChatDownloadCallback`）：汇报群共享文件下载进度和最终成功/失败事件。`downloadGroupSharedFile` 的 Future 在下载开始时完成，最终状态通过该回调送达。

### 多设备事件

- `ChatMultiDevicesEvent.GROUP_UPDATE`（34）：当前账号其他设备更新群信息时触发，双端均支持。
- `CONVERSATION_UNREAD_MESSAGE_COUNT_CLEARED`、`ALL_CONVERSATION_UNREAD_MESSAGE_COUNT_CLEARED`：当前账号其他设备清理会话未读数时触发。

## 架构与接口调整

### 统一数据同步

通过 `ChatOptions.dataSyncType`（`int?`）配置登录后自动同步的数据类型。使用 `ChatDataSyncType` 提供的整型常量，按位或组合会话、好友和已加入群组的同步标志。

- `ConnectionEventHandler.onDatabaseOpened` 报告本地数据库打开结果。仅当 `error == null` 时读取本地数据。
- `ConnectionEventHandler.onDataSyncStart` / `onDataSyncFinish`：指定类型数据开始 / 结束同步。

如需展示本次登录后从服务端同步的最新数据，应等待对应类型同步成功，再读取本地数据并刷新界面。省略 `dataSyncType` 时双端默认同步会话。

### 群组配置模型重构

- 移除 `ChatGroupStyle` 和 `ChatGroupOptions`；新增 `ChatGroupConfigs` 类和 `ChatGroupConfigsType` 常量类，可按位或组合多个配置字段的整型标志。
- `ChatGroupManager.createGroup` 的 `options` 参数改为 `configs`。
- `ChatGroup.isMemberOnly` 更名为 `isJoinApprovalRequired`。
- 新增 `ChatGroupManager.updateGroupConfigs`，建群后按类型更新配置。

### 已读回执与未读数管理

单聊和群聊已读回执统一为消息级设置、批量发送和统一接收：

- `ChatMessage.isNeedReadReceipt`：发送前设置，控制单条消息是否需要已读回执。
- `ChatManager.sendMessageReadReceipts`：批量发送已读回执。
- `ChatEventHandler.onMessageReadReceipts`：统一接收单聊和群聊实时已读回执。
- `ChatManager.getGroupMessageReadReceipts` / `fetchGroupMessageReadReceipts`：查询群消息已读回执汇总；分页结果包含 `totalCount` 字段（`ChatCursorResult` 新增可空 `totalCount`）。
- 移除 `sendMessageReadAck`、`sendGroupMessageReadAck`、`sendConversationReadAck`、`markAllConversationsAsRead`、`ChatConversation.markMessageAsRead` / `markAllMessagesAsRead`、`fetchGroupAcks`、`ChatMessage.groupAckCount` 及 `ChatGroupMessageAck` 模型；新增 `ChatMessageReadReceipt` 和 `ChatGroupReadReceipt` 模型。

`ChatMessage` 已读相关属性重命名：

| 原属性 | 新属性 |
| --- | --- |
| `hasReadAck` | `isPeerRead`（只读） |
| `hasRead` | `isRead`（只读） |
| `needGroupAck` | `isNeedReadReceipt`（可写，发送前设置） |
| `groupAckCount` | `groupReadReceiptCount`（只读，新增） |

本地未读数清理与发送已读回执相互独立：

- `ChatManager.getUnreadMessageCount`：统计范围包含单聊和群聊中推送通知方式为 `ChatPushRemindType.ALL` 的会话，不包含聊天室和消息话题。
- `clearConversationUnreadMessageCount` / `clearAllConversationUnreadMessageCount`：清除指定 / 全部会话未读数，不发送已读回执；清理结果同步到当前账号其他设备。

### 推送凭证

- 移除 `ChatOptions` 的 8 个厂商推送开关（`enableOppoPush`、`enableMiPush`、`enableMeiZuPush`、`enableFCM`、`enableVivoPush`、`enableHWPush`、`enableAPNs`、`enableHonorPush`）。`ChatPushConfig` 类及其文件一并删除，`ChatOptions` 不再序列化 `pushConfig` 字段。
- 使用 `ChatPushManager.bindDeviceToken` 绑定普通推送设备 Token。Android 仅支持 Google FCM，`notifierName` 必须传 FCM Sender ID，`deviceToken` 传 FCM 注册 Token。iOS 忽略 `notifierName`，APNs 证书名来自 `ChatOptions.apnsCertName`。
- iOS 证书名改为初始化选项：新增 `ChatOptions.apnsCertName`（APNs）和 `ChatOptions.pushKitCertName`（PushKit），初始化时传入，运行时不可修改。此前只向 `bindDeviceToken` 传证书名的应用，必须改为设置 `ChatOptions.apnsCertName`。
- 新增 iOS 专属 PushKit（VoIP 推送）接口：`ChatPushManager.bindPushKitToken({deviceToken})` / `unbindPushKitToken()`；其他平台调用不执行任何操作。

### iOS 集成方式

iOS 支持 Swift Package Manager（SPM）集成，与 CocoaPods 共存（共享同一套源码）；SPM 方式通过插件自动引入原生 Chat SDK。最低支持 iOS 13.0。

### 其他签名调整

- `ChatError.hasErrorFromResult` 返回值明确为 `void`，`ChatPageResult.pageCount` 返回值明确为 `int?`；依赖 dynamic 调用的代码需相应调整。

### 历史接口清理

#### 1. 数据同步后不再需要的服务端拉取接口

开启 `ChatOptions.dataSyncType` 相应类型的自动同步，通过 `onDataSyncStart` / `onDataSyncFinish` 监听同步进度，之后读取本地数据。

| 数据类型 | 清理接口 | 替代方式 |
| --- | --- | --- |
| 会话 | `ChatManager.getConversationsFromServer`、`fetchConversationListFromServer`、`fetchConversation`、`fetchConversationsByOptions`、`fetchPinnedConversations` | 自动同步后使用 `loadAllConversations` 或 `getConversationsFromDB` 查询本地会话。 |
| 好友 | `ChatContactManager.getAllContactsFromServer`、`fetchAllContacts`、`fetchAllContactIds`、`fetchContacts` | 在 `ChatOptions.dataSyncType` 中包含 `ChatDataSyncType.contacts`，通过 `ConnectionEventHandler.onDataSyncFinish` 确认好友同步成功后读取本地数据。 |
| 群组 | `ChatGroupManager.fetchJoinedGroupsFromServer`、`fetchPublicGroupsFromServer` | 自动同步后读取本地群组列表；群详情、成员等按需查询接口保留。 |

#### 2. 改为由业务服务器调用的接口

| 能力 | 清理接口 | 迁移方式 |
| --- | --- | --- |
| 聊天室创建、销毁 | `ChatRoomManager.createChatRoom`、`destroyChatRoom` | 由业务服务器通过 REST API 管理聊天室生命周期。 |
| 消息举报 | `ChatManager.reportMessage` | 客户端将举报信息提交至业务服务器，由业务服务器对接举报处理。 |

#### 3. 移除或替换的旧接口

| 模块 | 清理接口或字段 | 迁移方式 |
| --- | --- | --- |
| 账号登录 | `ChatClient.login`、`loginWithPassword`、`loginWithAgoraToken`、`isLoginBefore` 和 `ChatOptions.autoLogin` | 统一使用 `ChatClient.loginWithToken`；应用启动后主动登录，不再使用自动登录。 |
| 用户注册 | `ChatClient.createAccount` | 由业务服务器注册用户、获取并下发 Token。 |
| 设备管理 | `fetchLoggedInDevices`、`kickDevice`、`kickAllDevices` 的 `isPwd` 密码鉴权分支，以及废弃的 `getLoggedInDevicesFromServer` 别名 | 仅使用 Token 鉴权，查询已登录设备改用 `fetchLoggedInDevices`。 |
| Token 续期 | `ChatClient.renewAgoraToken` | 更名为 `ChatClient.renewToken`。 |
| 消息已读回执 | `ChatOptions.requireAck`、`ChatClient.updateRequireAckSetting` | 发送前通过 `ChatMessage.isNeedReadReceipt` 设置单条消息是否需要已读回执。 |
| 历史消息 | `ChatManager.fetchHistoryMessages` | 使用 `fetchHistoryMessagesByOption`。 |
| 消息搜索 | `ChatManager.searchMsgFromDB` | 使用关键词/类型搜索接口。 |
| 好友 | `ChatContactManager.getAllContactsFromDB`、`getBlockListFromServer`、`getBlockListFromDB` | 使用对应的现行接口。 |
| 群组 | `ChatGroupManager.changeGroupName`、`changeGroupDescription` | 使用 `updateGroupName`、`updateGroupDesc`。 |
| 群资料字段 | `ChatGroup.name`、`ChatGroup.description`（含构造参数） | 使用 `ChatGroup` 现行字段。 |
| 推送 Token | `ChatPushManager.updateHMSPushToken`、`updateFCMPushToken`、`updateAPNsDeviceToken` | FCM 和 APNs 改用 `bindDeviceToken`。Android 不支持 HMS 推送，`updateHMSPushToken` 无对应替代接口。 |
| 漫游消息选项 | `FetchMessageOptions.from`（含构造参数） | 使用 `senders`。 |
| 关键词搜索参数 | `ChatConversation.loadMessagesWithKeyword` 的 `sender` 参数 | 使用 `senders`。 |
| 群/聊天室详情 | `fetchGroupInfoFromServer`、`fetchChatRoomInfoFromServer` 的 `fetchMembers` 参数 | 按需单独获取成员。 |
| 图片消息体 | `ChatImageMessageBody.thumbnailSecret` | 使用 `secret`（图片与缩略图共用一个密钥）。 |
| 消息撤回回调 | `ChatEventHandler.onMessagesRecalled` | 使用 `onMessagesRecalledInfo`。 |
| 群成员回调 | `onMemberJoinedFromGroup` / `onMemberExitedFromGroup` | 使用批量回调 `onMembersJoinedFromGroup` / `onMembersExitedFromGroup`。 |

## 优化与行为变化

### 网络连接优化

- 长连接支持 WebSocket 协议。
- 使用 `await ChatClient.getInstance.getConnectionState()` 查询连接状态，返回三态 `ChatConnectionState`（`connected` / `disconnected` / `connecting`）；`ChatClient.isConnected()` 废弃。
- 新增 `ChatOptions.disconnectNotifyThreshold`（单位：秒，默认 `10`，小于等于 `0` 关闭延迟）：连接发生可恢复断开且在宽限时间内恢复时，不回调 `onDisconnected`，减少短暂网络波动造成的断线提示。
- 新增 `ChatOptions.ntpServers`，支持自定义 NTP 服务器；开启 NTP 对时后，使用校准时间判断 Token 是否过期，减少设备时间偏差的影响。
- （Android）整体登录超时由 30 秒提升至 70 秒，TCP/WebSocket 连接超时由 5 秒提升至 20 秒，非附件 HTTP 请求超时由 10 秒提升至 20 秒。

服务端断连回调整合：

- `ConnectionEventHandler` 的各类断连回调统一为 `onDisconnected(int? errorCode, LoginExtensionInfo? info)`，通过错误码携带原因。
- 移除 8 个回调：`onUserDidLoginFromOtherDevice`、`onUserDidRemoveFromServer`、`onUserDidForbidByServer`、`onUserDidChangePassword`、`onUserDidLoginTooManyDevice`、`onUserKickedByOtherDevice`、`onUserAuthenticationFailed`、`onAppActiveNumberReachLimit`。
- `ChatDisconnectErrorCode` 定义了 13 个退出原因码和 5 个连接原因码。Android 保留原生原因码，其中 `206` 通过原生登出回调获取。iOS 根据原生回调映射原因码，通用断开通知可能不携带原因码。应用还需处理 `null` 和未列出的原因码，详见[连接恢复与异常处理](connection.html#连接恢复与异常处理)。
- 仅"其他设备登录"通过 `info` 携带设备信息；Token 过期仍只通过 `onTokenDidExpire` 通知，不触发 `onDisconnected`。

### 消息与附件处理优化

- 图片消息区分原图、大图和缩略图，优化非原图发送及资源路径处理。
- 使用 `ChatManager.downloadBigImage` 下载大图。
- `ChatImageMessageBody.bigImageLocalPath`、`bigImageRemotePath`、`bigImageDownloadStatus`：读取大图资源信息。
- 批量已读回执不再由封装层预校验：`sendMessageReadReceipts` / `getGroupMessageReadReceipts` 遇到无法解析为本地消息的 messageId 时跳过该条；整批均无法解析时返回原生 110 INVALID_PARAM。

### 本地数据与会话行为

- 本地会话列表默认不包含聊天室会话；`ChatOptions.enableChatroomConversation`（默认 `false`）仅控制获取本地会话列表时是否包含聊天室会话，不控制聊天室会话的创建与存储，也不影响聊天室消息收发。
- 本地数据库启用 WAL 模式，提升并发读写性能。

### 平台能力对齐

- 调用平台未实现的方法时，统一以 `ChatError`（code 111，operation unsupported，描述中携带方法名）失败，不再抛出 `MissingPluginException`；可通过 `ChatError.code == 111` 判断平台不支持的能力。
- （Android）请求参数无法解析时以 `ChatError`（code 110，invalid parameter）失败，此前 `ChatMessage` 相关方法（Reaction、话题、置顶信息）在这种情况下永不返回。

## 问题修复

### 网络与稳定性

- 修复网络错误后重连失败的问题。
- 修复群消息与群事件回调顺序异常的问题。

### 消息与附件

- 修复附件发送缺少回调的问题：iOS 为关闭自动附件传输且 `remotePath` 为空时，Android 为附件远端路径非法时。
- （Android）修复附件上传 HTTP 超时因秒与毫秒换算错误而过短的问题。
- （Android）修复从服务端拉取历史消息后，会话最后一条消息未更新的问题。
- （Android）空内容消息不再入库，也不再通过消息回调下发。
- 修复修改消息（`modifyMessage`）省略 `attributes` 时 Android 端清空消息扩展的问题：封装层此前传空 Map（覆盖扩展）而非 null（保持不变），现双端均保留原有扩展。
- 修复 `Thread` 话题被加入会话列表的问题。
- 修复修改文本、自定义以外的消息时，`onMessageContentChanged` 回调不返回修改信息的问题。
- 修复关闭保存（`FetchMessageOptions.needSave` 为 `false`）拉取漫游消息仍生成新本地会话的问题。

### 用户、好友、群组与聊天室

- （iOS）修复 `ChatContactManager.deleteContact` 的 `keepConversation` 行为反转的问题：传 `true` 时删除了会话、传 `false` 时保留，现行为与文档一致（Android 不受影响）。
- （iOS）修复多设备同步后会话免打扰设置不准确的问题。
- 修复群组或聊天室解散后，成员收到回调仍从服务器获取详情的问题。
- 修复更新群属性影响群头像的问题。
- 修复群事件 `onMembersJoinedFromGroup` / `onMembersExitedFromGroup` 触发错误回调的问题。

### Flutter 层

- （iOS）修复 `onRequestToJoinDeclinedFromGroup` 事件携带空 `reason` 或 `decliner` 时构建事件内容崩溃的问题；事件现在始终携带 `decliner`（为空时传空字符串）。
- 修复多设备事件映射：补齐群白名单和全员禁言事件（原生 30-33），纠正话题更新/踢出事件互换（原生 44/45），未知事件值不再抛异常。
- 修复 `onUserAuthenticationFailed` 被错误转发为 `onDisconnected` 的问题。
- （iOS）修复达到设备活跃数上限（原因码 8）不上报的问题。
- 修复 `ChatConversation.deleteLocalAndServerMessagesByTime` 未传递原生解析会话所需的会话 ID 和类型的问题。
- 修复 `CombineMessageBody.fromJson` 丢失 `messageList` 和 `compatibleText`，导致合并消息传回 SDK（如重发）时丢失内容的问题。
