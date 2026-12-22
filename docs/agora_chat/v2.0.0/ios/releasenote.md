# AgoraChat iOS SDK 2.0.0 更新汇总

## 新增功能

### 复合消息

一条消息可按顺序包含文本、图片、视频、语音、文件、位置和自定义消息体，最多支持 20 个消息体，可用于图文混排和多图消息。

- 使用 `[AgoraChatMessage initWithConversationID:bodies:ext:]` 创建消息。
- 通过 `AgoraChatMessage.bodies` 设置或读取完整的有序消息体列表。
- 通过 `appendBody:` 追加消息体，通过 `contentType` 判断消息内容类型。

### 流式消息接收

支持接收服务端 REST API 下发的流式消息，客户端不提供流式消息发送能力。

- 通过 `AgoraChatManagerDelegate.onStreamMessagesReceived:` 接收流式消息。
- 通过 `AgoraChatMessage.streamChunk` 获取分片信息。
- 通过 `AgoraChatStreamChunk.isComplete` 判断是否完成。

### 用户信息自动管理

开启 `AgoraChatOptions.enableUserInfo` 后，SDK 自动同步、缓存和更新用户信息与群成员名片：登录后同步当前用户信息；发送消息时携带发送方信息和群名片更新时间；接收消息时根据更新时间更新本地缓存。

- `AgoraChatMessage.senderInfo`：获取消息发送方信息。
- `IAgoraChatUserInfoManager.getUserInfoByIds:`：查询本地内存中的用户信息。
- `AgoraChatUserInfoManagerDelegate.onSelfUserInfoUpdate:`：监听当前用户信息更新。
- `AgoraChatUserInfoManagerDelegate.onUserInfoUpdate:`：监听其他用户信息更新。

### 群成员名片

支持群名片设置、本地查询、服务端获取、通过消息自动同步和变更监听。

- `IAgoraChatGroupManager.updateGroupNamecard:namecard:completion:`：更新当前用户在群组中的名片。
- `IAgoraChatGroupManager.getGroupNamecardWithGroupId:userId:`：查询本地群名片。
- `IAgoraChatGroupManager.fetchGroupMemberInfoListFromServerWithGroupId:cursor:limit:completion:`：获取群成员信息，结果中的 `AgoraChatGroupMemberInfo.namecard` 提供名片内容。
- `AgoraChatGroupManagerDelegate.onUserGroupNamecardChanged:userId:namecard:`：监听群名片变化。

### 好友同步及非好友用户属性订阅

支持好友列表自动同步和同步状态通知。好友对象除用户 ID、备注外，还提供用户属性和好友添加时间：

- `AgoraChatContact.userInfo`：好友用户属性。
- `AgoraChatContact.addTimestamp`：好友添加时间。

支持订阅非好友用户的属性变化，使用前需 Contact [support@agora.io](mailto:support@agora.io)：

- `IAgoraChatUserInfoManager.subscribeUsersInfo:completion:`：订阅。
- `IAgoraChatUserInfoManager.unsubscribeUsersInfo:completion:`：取消订阅。
- `IAgoraChatUserInfoManager.fetchSubscribedUsers:`：查询已订阅用户。

### 消息回调路由

通过 `AgoraChatMessage.webhookEnv` 设置回调路由标识，使消息按指定路由触发发送前、发送后回调。

### 会话管理增强

- 通过 `IAgoraChatManager.getConversationsFromDBWithCursor:pageSize:completion:` 分页获取本地会话。
- 新增 `AgoraChatConversationDelegate` 监听会话列表变化。
- 通过 `AgoraChatConversation.conversationName` 和 `conversationAvatar` 获取会话展示名称与头像。
- 通过 `IAgoraChatManager.deleteConversations:isDeleteMessages:completion:` 批量删除会话，并选择是否删除本地消息。

## 架构与接口调整

### 统一数据同步

通过 `AgoraChatOptions.dataSyncType` 配置登录后自动同步的数据类型，包括会话、好友和已加入群组，可按位组合，也可选择不同步。

- `AgoraChatClientDelegate.onDatabaseOpened:username:` 表示本地数据库已打开，此时即可读取本地数据。
- `AgoraChatClientDelegate.syncDataStartWithType:` 通知指定类型的数据开始同步。
- `AgoraChatClientDelegate.syncDataFinished:type:` 通知指定类型的数据同步结束。

如需展示本次登录后从服务端同步的最新数据，应等待对应类型同步成功，再读取本地数据并刷新界面。

### 群组配置模型重构

使用 `AgoraChatGroupConfigs` 替代旧群组选项与样式模型，分别配置群组公开性、入群审批、成员邀请、人数上限和扩展信息等属性。通过 `AgoraChatGroupConfigsType` 指定需要更新的字段，使用 `IAgoraChatGroupManager.updateGroupWithId:types:configs:completion:` 更新配置。

群组对象提供成员用户 ID 列表，具体内容取决于是否已获取完整群详情。

### 已读回执与未读数管理

单聊和群聊已读回执统一为消息级设置、批量发送和统一接收：

- `AgoraChatMessage.isNeedReadReceipt`：控制单条消息是否需要已读回执。
- `IAgoraChatManager.sendMessageReadReceipts:completion:`：批量发送已读回执。
- `AgoraChatManagerDelegate.onMessageReadReceipts:`：接收单聊和群聊实时已读回执。
- `IAgoraChatManager.getGroupMessageReadReceipts:completion:`：批量查询群消息已读回执汇总。

本地未读数清理与发送已读回执相互独立：

- `IAgoraChatManager.getUnreadMessageCount`：获取本地会话未读总数，不包含聊天室、消息话题及推送提醒类型非 `AgoraChatPushRemindTypeAll` 的会话。
- `clearConversationUnreadMessageCount:completion:`：清除指定会话未读数。
- `clearAllConversationUnreadMessageCount:`：清除全部会话未读数。

清理结果同步到当前账号的其他设备，但不会向消息发送方发送已读回执；其他设备清理未读数时，本端收到多设备会话事件后应重新读取数据。

### 历史接口清理

#### 1. 删除已废弃（deprecated）接口

删除旧版已标记为废弃的接口：

| 模块 | 清理接口 | 迁移方式 |
| --- | --- | --- |
| 账号登录 | `loginWithUsername:password:`、`loginWithUsername:password:completion:`、`loginWithUsername:agoraToken:`、`loginWithUsername:agoraToken:completion:` | 统一使用 `loginWithUsername:token:completion:`。 |
| 历史消息 | `fetchHistoryMessagesFromServer:...`、`asyncFetchHistoryMessagesFromServer:...` 的旧重载 | 使用 `fetchMessagesFromServerBy:conversationType:cursor:pageSize:option:completion:`。 |
| 会话列表 | `getConversationsFromServer:`、`getConversationsFromServerByPage:pageSize:completion:` | 使用会话数据自动同步及本地查询，见第 4 类。 |
| 账号回调 | `userAccountDidLoginFromOtherDevice`、`userAccountDidLoginFromOtherDevice:` | 使用 `userAccountDidLoginFromOtherDeviceWithInfo:`。 |
| 群组回调 | `userDidJoinGroup:user:`、`userDidLeaveGroup:user:` | 使用批量回调 `userDidJoinGroup:users:`、`userDidLeaveGroup:users:`。 |
| 入群申请回调 | `joinGroupRequestDidDecline:reason:` | 使用 `joinGroupRequestDidDecline:reason:decliner:applicant:`；旧版带 `applicant:` 的重载也已移除。 |
| 群推送设置 | `getGroupsWithoutPushNotification:` | 使用 `IAgoraChatPushManager` 的会话免打扰接口管理推送设置。 |
| 服务诊断 | `serviceCheckWithUsername:password:completion:` | 移除旧服务检查入口。 |

#### 2. 改为由业务服务器调用的接口

客户端移除以下入口，由业务服务器通过 REST API 承接，再向客户端提供业务所需的数据或结果：

| 能力 | 清理接口 | 迁移方式 |
| --- | --- | --- |
| 用户注册、获取登录 Token | `AgoraChatClient.registerWithUsername:password:` 及其 `completion:` 重载、`fetchTokenWithUsername:password:completion:` | 由业务服务器注册用户、获取并下发 Token，客户端使用 Token 异步登录。 |
| 公开群列表与搜索 | `IAgoraChatGroupManager.getPublicGroupsFromServerWithCursor:pageSize:error:` 及其 `completion:` 重载、`searchPublicGroupWithId:error:` 及其 `completion:` 重载 | 由业务服务器提供公开群列表及搜索能力。已知群 ID 时，客户端仍可使用 `getGroupSpecificationFromServerWithId:completion:` 获取详情，并使用 `joinPublicGroup:completion:` 或 `requestToJoinPublicGroup:message:completion:` 入群。 |
| 聊天室创建、销毁 | `IAgoraChatroomManager.createChatroomWithSubject:description:invitees:message:maxMembersCount:error:` 及其 `completion:` 重载、`destroyChatroom:`、`destroyChatroom:completion:` | 由业务服务器管理聊天室生命周期，并向客户端提供业务侧可加入的聊天室列表。 |
| 消息举报 | `IAgoraChatManager.reportMessageWithId:tag:reason:completion:` | 客户端将举报信息提交至业务服务器，由业务服务器对接举报处理。 |

密码认证的多设备接口 `getLoggedInDevicesFromServerWithUsername:password:...`、`kickDeviceWithUsername:password:resource:...`、`kickAllDevicesWithUsername:password:...` 同时移除；客户端可分别迁移到保留的 Token 异步接口 `getLoggedInDevicesFromServerWithUserId:token:completion:`、`kickDeviceWithUserId:token:resource:completion:`、`kickAllDevicesWithUserId:token:completion:`。

#### 3. 去掉同步接口，使用异步接口

以下列出移除的同步入口及迁移方向；调用方在异步完成回调中处理结果和错误。

| 模块 | 清理接口或能力 | 迁移方式 |
| --- | --- | --- |
| Token 登录 | `AgoraChatClient.loginWithUsername:token:` | 使用 `loginWithUsername:token:completion:`。 |
| 好友管理 | `addContact:message:`、`addUserToBlackList:`、`removeUserFromBlackList:`、`getBlackListFromServerWithError:`、`getSelfIdsOnOtherPlatformWithError:` | 使用对应的 `completion:` / `WithCompletion:` 异步方法。 |
| 好友申请 | `acceptInvitationForUsername:`、`declineInvitationForUsername:` | 使用 `approveFriendRequestFromUser:completion:`、`declineFriendRequestFromUser:completion:`。 |
| 群组查询 | 群详情（含 `fetchMembers:` 重载）、成员列表、黑名单、禁言列表、白名单、共享文件列表、公告及白名单成员检查等带 `error:` 的同步方法 | 使用对应的 `completion:` 异步方法。 |
| 群成员与权限管理 | `addOccupants:toGroup:welcomeMessage:error:`、`removeOccupants:fromGroup:error:`、`blockOccupants:fromGroup:error:`、`unblockOccupants:forGroup:error:` | 分别使用 `addMembers:toGroup:message:completion:`、`removeMembers:fromGroup:completion:`、`blockMembers:fromGroup:completion:`、`unblockMembers:fromGroup:completion:`。 |
| 群资料与生命周期 | 修改群名称、描述、扩展信息、公告，退群、解散群、屏蔽/取消屏蔽群及删除共享文件等同步方法 | 使用 `updateGroupSubject:forGroup:completion:`、`updateDescription:forGroup:completion:`、`updateGroupExtWithId:ext:completion:`、`updateGroupAnnouncementWithId:announcement:completion:`、`leaveGroup:completion:`、`destroyGroup:finishCompletion:` 等异步方法。 |
| 群权限与入群处理 | 转让群主、增删管理员、成员/全员禁言及解除、增删白名单、加入公开群、申请入群、审批申请及处理邀请等同步方法 | 使用对应异步方法；申请入群改用 `requestToJoinPublicGroup:message:completion:`，审批改用 `approveJoinGroupRequest:sender:completion:` / `declineJoinGroupRequest:sender:reason:completion:`。 |
| 创建群组 | `createGroupWithSubject:description:invitees:message:setting:error:` | 使用带 `avatar:` 的异步创建接口及 `AgoraChatGroupConfigs`；旧异步创建重载也随群组配置重构移除。 |
| 本地消息搜索（`IAgoraChatManager`） | 不带完成回调的 `loadMessagesWithType:timestamp:count:fromUser:searchDirection:`、`loadMessagesWithKeyword:timestamp:count:fromUser:searchDirection:` | 分别使用 `searchMessagesWithTypes:timestamp:count:fromUser:searchDirection:completion:`、带 `scope:completion:` 的关键词搜索接口。旧单类型异步搜索及不带 `scope:` 的异步关键词搜索也已移除。 |
| 推送设置 | `updatePushDisplayStyle:`、`updatePushDisplayName:`、`getPushOptionsFromServerWithError:` | 使用 `updatePushDisplayStyle:completion:`、`updatePushDisplayName:completion:`、`getPushNotificationOptionsFromServerWithCompletion:`。 |

#### 4. 使用会话、好友、群组数据同步后不再需要的接口

通过 `AgoraChatOptions.dataSyncType` 开启相应类型的自动同步，使用 `AgoraChatClientDelegate.syncDataStartWithType:`、`syncDataFinished:type:` 监听同步进度。需要本次登录后的最新数据时，等待对应类型同步成功，再读取本地数据。

| 数据类型 | 清理接口 | 替代方式 |
| --- | --- | --- |
| 会话 | `getConversationsFromServerWithCursor:pageSize:completion:`、`getPinnedConversationsFromServerWithCursor:pageSize:completion:`、`getConversationsFromServerWithCursor:filter:completion:`，以及第 1 类中的旧会话拉取接口 | 自动同步后使用 `getAllConversations` 或 `getConversationsFromDBWithCursor:pageSize:completion:` 查询本地会话；使用 `AgoraChatConversationDelegate` 监听变化。 |
| 好友 | `getAllContactsFromServerWithCompletion:`、`getContactsFromServerWithCursor:pageSize:completion:`、`getContactsFromServerWithCompletion:`、`getContactsFromServerWithError:` | 自动同步后使用 `getAllContacts`、`getContacts` 或 `getContact:` 读取本地好友数据。 |
| 已加入群组 | `getJoinedGroupsFromServerWithPage:pageSize:needMemberCount:needRole:completion:` | 自动同步后使用 `getJoinedGroups` 读取本地群组列表；群详情、成员等按需查询接口仍保留。 |

此外，文件和图片消息体移除基于 `NSData` 的初始化方式，改用本地文件路径；消息修改统一使用带 `ext:` 的接口，重发使用 `sendMessage:progress:completion:`。客户端消息统计接口 `IAgoraChatStatisticsManager` 已移除，统计需求由业务侧实现。已读回执与未读数接口的迁移见前文“已读回执与未读数管理”。

## 优化与行为变化

### 网络连接优化

- 长连接支持 WebSocket 协议。
- 支持 DoH 安全 DNS 解析，提高连通性。
- 使用 `AgoraChatClient.connectionState` 和 `AgoraChatConnectionState` 区分已断开、连接中和已连接，`isConnected` 标记为废弃。
- 新增 `AgoraChatOptions.disconnectNotifyThreshold`，默认 10 秒。成功连接后发生可恢复断线时，可暂缓通知应用，减少短暂网络波动造成的断线提示。

### 消息与附件处理优化

- 图片消息区分原图、大图和缩略图，优化非原图发送及资源路径处理。
- `AgoraChatImageMessageBody.bigImageLocalPath`、`bigImageRemotePath`、`bigImageDownloadStatus` 提供大图资源信息，使用 `IAgoraChatManager.downloadBigImageAttachment:progress:completion:` 下载大图。

### 本地数据与会话行为

- 本地会话列表默认不包含聊天室会话。如需包含，在 SDK 初始化前设置 `AgoraChatOptions.enableChatroomConversation = YES`。
- 本地数据库支持 WAL 模式，提升并发读写性能。
- 开启 NTP 对时后，使用校准时间判断 Token 是否过期，减少设备时间偏差的影响。

### 错误码与依赖

新增连接相关错误码：

| 错误码 | AgoraChat 枚举 | 含义 |
| --- | --- | --- |
| 350 | `AgoraChatErrorConnectionTimeout` | 连接服务器超时 |
| 351 | `AgoraChatErrorConnectionDNSError` | 连接服务器时发生 DNS 错误 |
| 352 | `AgoraChatErrorConnectionIOError` | 连接服务器时发生 IO 错误 |
| 353 | `AgoraChatErrorConnectionStreamClosed` | 连接服务器时流被关闭 |
| 354 | `AgoraChatErrorConnectionProvisionTimeout` | 连接服务器时认证超时 |

消息翻译失败返回 `AgoraChatErrorTranslateServiceFail`（1113）。

## 问题修复

### 网络与稳定性

- 修复登录拉取离线消息期间，断开 Agora Chat 长连接偶发崩溃的问题。

### 消息与附件

- 修复附件消息远端地址与密钥信息丢失的问题。
- 修复合并转发消息中内部附件偶发下载失败的问题。
- 修复发送 HEIF 图片时 Exif 信息丢失的问题。
- 修复附件下载失败且服务端错误响应为空时，解析错误信息可能崩溃的问题。
- 修复附件下载回调覆盖发送回调，导致结果相互干扰的问题。
- 修复发送前校验失败后，消息状态仍停留在发送中的问题。
- 修复关闭自动附件传输且远端路径为空时，发送消息没有回调的问题。
- 修复开启消息去重后，多次修改同一条消息失败的问题。
- 修复相同时间戳消息替换 ID 后缓存排序异常的问题。
- 修复会话置顶、取消置顶或收到消息时排序崩溃的问题。
- 修复离线消息同步期间队列并发访问导致崩溃的问题。

### 用户、好友、群组与聊天室

- 修复添加不存在的用户时错误码不准确的问题，改为返回 `AgoraChatErrorUserNotFound`（204）。
- 修复群组或聊天室进出事件先于接口结果到达时，成员人数不准确的问题。
- 修复群消息与群事件回调顺序异常的问题。
- 修复更新群属性影响群头像的问题。
- 修复获取群详情及成员时，同步和异步方法在错误情况下行为不一致的问题。
- 修复聊天室属性请求参数异常时完成回调不执行的问题。

### 账号、多设备与推送

- 修复账号在其他设备登录、被服务端移除或被禁用时，本地登出状态不完整的问题。
- 修复应用挂起期间其他设备登录后，推送 Token 不更新的问题。
- 修复多设备免打扰通知解析异常，导致会话免打扰信息不准确的问题。
