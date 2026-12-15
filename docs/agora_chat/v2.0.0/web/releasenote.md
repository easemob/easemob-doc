# AgoraChat Web SDK 2.0.0 更新汇总

2.0.0 是一次重要的架构升级。本文重点说明功能和行为变化，具体的接口删除、重命名及替代方式请参见 [AgoraChat Web SDK 1.x 到 2.0.0 迁移指南](AgoraChat-Migration-Guide.md)。

## 不兼容变更

> 从 1.x 升级前请重点阅读本节。以下变更会直接影响现有代码，详细的接口对应关系见迁移指南。

### 初始化与功能模块

使用 `ChatClient.init({ appId })` 创建客户端。要使用的模块通过 `managers` 传入，或在初始化后调用 `.use()` 注册。未注册的模块不会挂到 `client` 上，对应能力也无法调用。

接口按业务能力拆分到各 Manager：消息与会话使用 `client.chatManager`，好友使用 `client.contactManager`，用户属性使用 `client.userInfoManager`，群组使用 `client.groupManager`，聊天室使用 `client.chatRoomManager`，消息话题使用 `client.chatThreadManager`，在线状态使用 `client.presenceManager`，推送使用 `client.pushManager`。

### 统一数据同步

通过 `enableSyncData` 配置登录后自动同步的数据类型，取值为 `'conversation'`、`'contact'`、`'group'`，可组合。未传入时默认仅同步会话。读取好友或已加入群组前，需已注册对应 Manager。

`client.login()` 在连接建立后即返回，不等待这些同步结束。

- `onSyncDataStart` 通知指定类型开始同步，载荷包含 `dataType`。
- `onSyncDataFinished` 通知该类型同步结束，载荷包含 `dataType` 和 `status`。`status` 为 `'success'` 或 `'failed'`，失败时带 `error`。

要展示本次登录后从服务端同步的最新数据，应等对应类型的 `status` 为 `'success'` 后，再读取本地数据：

- 会话：`chatManager.getConversationList()`。
- 好友：`contactManager.getContacts()`。
- 已加入群组：`groupManager.getJoinedGroupList()`。

### 消息创建、发送与会话定位

消息按类型调用 `chatManager.createXxxMessage(...)` 创建。发送统一使用 `chatManager.sendMessage(message)`，上传进度等回调放在可选的第二个参数中。

会话定位使用 `conversationId` 和 `conversationType`。`conversationType` 取值为 `'singleChat'`、`'groupChat'` 或 `'chatRoom'`。

### 登录与 Token 续期

登录参数为 `{ userId, token }`，客户端不再提供用户名/密码登录。Token 即将过期时触发 `onTokenWillExpire`，业务侧取得新 Token 后调用 `client.renewToken(newToken)`。Token 已过期时触发 `onTokenExpired`，需要重新登录。

### 事件分发

收到的消息统一通过 `onMessage` 分发，再用 `message.type` 区分类型，每次回调一条消息。

群组、聊天室、消息话题、在线状态和推送使用各自的事件名，在对应 Manager 上监听。连接、Token 续期和数据同步在 `client` 上监听。

### 异常处理

全局 `onError` 已移除。异步方法直接返回业务对象，调用失败时 Promise 被拒绝。请用 `try...catch` 接收，再按 `ValidationError`、`ConnectionError`、`AuthenticationError`、`SDKError`、`MessageSendError` 分类处理。

## 新增功能

### 复合消息

一条消息可按顺序包含文本、图片、视频、语音、文件、位置和自定义消息体。`bodies` 包含 2 到 20 个分段，顺序即展示顺序，可用于图文混排和多图消息。

- 分段通过 `chatManager.createTextMessageBody`、`createImageMessageBody`、`createFileMessageBody`、`createVoiceMessageBody`、`createVideoMessageBody`、`createLocationMessageBody`、`createCustomMessageBody` 创建。
- 使用 `chatManager.createMultiBodyMessage({ conversationId, conversationType, bodies })` 创建消息。
- 通过 `message.body` 读取完整的有序分段列表，通过分段的 `type` 判断内容类型。

### 流式消息接收

支持接收服务端 REST API 下发的流式消息。客户端不提供流式消息发送能力。

- 通过 `onStreamMessage` 接收流式消息，每次回调一条分片。
- 通过 `message.stream` 获取分片信息，包括 `seq`、`deltaText` 和 `fullText`。
- 通过 `message.stream.status` 判断进度。整条流式消息结束时状态为 `STREAM_COMPLETED`；若整条消息只有一个分片，则结束状态为 `STREAM_START_COMPLETED`。

### 用户信息自动管理

开启 `enableUserInfoSync` 后，SDK 在登录后拉取并缓存当前用户资料。发送消息时携带用户资料更新时间，群聊场景下还会携带群名片更新时间。收到消息后，SDK 按这些时间补拉过期或缺失的用户资料和群名片，并更新本地缓存。未开启时，`message.sender` 仅保证包含 `userId`。

- 通过 `message.sender` 读取发送方的 `userId`、`nickname` 和 `avatarUrl`。
- 通过 `userInfoManager.getUserInfoByUserId` 查询用户资料，查询结果写入本地缓存。
- 通过 `onOwnInfoUpdated` 监听当前用户资料更新。
- 通过 `onUserInfoUpdated` 监听其他用户资料更新，载荷为用户资料数组。

### 群成员名片

支持群名片的设置、查询、服务端获取、通过消息自动同步和变更监听。下面的 `group` 由 `groupManager.getGroup(groupId)` 获取。

- 通过 `group.setMemberAttributes({ userId, memberAttributes: { groupNamecard } })` 更新群成员名片。
- 通过 `group.getMembers()` 获取成员列表，名片在 `items[i].user.nameCard`。本地无缓存名片时，该字段可能不存在。
- 通过 `group.getMembersAttributes({ userIds, keys: ['groupNamecard'] })` 从服务端获取群名片，并写入本地缓存。
- 通过 `onUserGroupNamecardUpdated` 监听群名片变化，回调参数依次为 `groupId`、`userId` 和 `namecard`。

### 好友同步及非好友用户属性订阅

在 `enableSyncData` 中加入 `'contact'` 后，登录会自动同步好友列表。同步是否完成见「不兼容变更」中的「统一数据同步」。同步成功后通过 `contactManager.getContacts()` 读取好友列表。好友对象除 `userId`、`remark` 外，还提供：

- `userInfo`：好友用户属性。
- `addTs`：好友添加时间。

支持订阅非好友用户的属性变化，使用前需开通相应服务：

- `userInfoManager.subscribeUsersInfo({ userIds })`：订阅。
- `userInfoManager.unsubscribeUsersInfo({ userIds })`：取消订阅。
- `userInfoManager.getSubscribedUsers()`：查询已订阅用户。

### 消息回调路由

创建消息时传入 `webhookEnv`，它会写到 `message.webhookEnv`。发送时 SDK 把它作为回调路由标识，使消息按指定路由触发发送前、发送后回调。

### 会话管理增强

- 通过 `chatManager.getConversationList()` 读取本地会话列表，可按 `isPinned` 或 `mark` 筛选。该接口不请求服务端。
- 要展示本次登录后从服务端同步的最新列表，等 `'conversation'` 类型同步成功后再读；需要立刻拉取时，先调用 `chatManager.refreshSessionList()`。
- 通过 `onConversationListUpdate` 监听会话列表变化，载荷 `items` 是当前完整且已排序的会话列表。
- 通过会话的 `conversationName` 和 `conversationAvatar` 获取展示名称与头像。
- 通过 `chatManager.deleteConversation({ conversationId, conversationType, deleteRoamingMessages })` 删除一个会话。删除成功后从本地会话列表移除，并触发 `onConversationListUpdate`。`deleteRoamingMessages` 为 `true` 时同时删除服务端漫游消息。

### 聊天室全员禁言状态

聊天室详情包含 `muteAllMembers`，用于判断该聊天室是否已开启全员禁言。下面的 `chatRoom` 由 `chatRoomManager.getChatRoom(chatRoomId)` 获取。

- 通过 `chatRoom.getInfo()` 获取详情，全员禁言状态在 `muteAllMembers`。值为 `true` 时表示已开启全员禁言。
- 通过 `chatRoomManager.getChatRoomInfo({ chatRoomId })` 获取同一详情和字段。
