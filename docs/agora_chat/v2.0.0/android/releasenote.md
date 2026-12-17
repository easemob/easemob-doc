# AgoraChat Android SDK 2.0.0 更新日志

## 新增功能

### 复合消息

一条消息可按顺序包含文本、图片、视频、语音、文件、位置和自定义消息体，最多支持 20 个消息体，可用于图文混排和多图消息。

- 使用 `ChatMessage#createMultiBodySendMessage(...)` 创建复合消息。
- 通过 `getBodies()` 和 `setBodies(...)` 读取或设置完整的有序消息体列表。
- 通过 `appendBody(...)` 追加消息体，通过 `getContentType()` 判断消息内容类型。
- 复合消息的 `ChatMessage.Type` 为 `MULTIBODY`。
- 附件上传和下载进度按文件大小加权，汇总为消息级进度。

### 流式消息接收

支持接收服务端 REST API 下发的流式消息，客户端不提供流式消息发送能力。

- 支持流式分片合并、完整消息更新及流式状态处理。
- 后续分片或完整消息中的扩展字段会整体覆盖本地旧值；新扩展字段为空时清空旧值。

### 用户信息自动管理

开启 `ChatOptions#setEnableUserInfo(true)` 后，SDK 自动同步、缓存和更新用户信息与群成员名片：登录后同步当前用户信息；发送消息时携带发送方信息和群名片更新时间；接收消息时根据更新时间更新本地缓存。

- `ChatMessage#getSenderInfo()`：获取消息发送方信息。
- `UserInfoManager#getUserInfoWithUserIds(...)`：查询本地内存中的用户信息。
- `UserInfoManagerListener`：监听当前用户及其他用户的信息更新。

### 群成员名片

支持群名片设置、本地查询、服务端获取、通过消息自动同步和变更监听。

- `GroupManager#asyncUpdateGroupNamecard(...)`：更新当前用户在指定群组中的名片。
- `GroupManager#getGroupNamecard(...)`：查询本地群名片。
- `GroupManager#asyncFetchGroupMembersInfo(...)`：获取群成员信息，返回的 `GroupMemberInfo` 包含名片内容。
- `GroupChangeListener#onUserGroupNamecardUpdated(...)`：监听群名片变化。

### 好友同步及非好友用户属性订阅

支持好友列表自动同步和同步状态通知。好友对象除用户 ID、备注外，还提供用户属性和好友添加时间。

支持订阅非好友用户的属性变化，使用前需 Contact [support@agora.io](mailto:support@agora.io)：

- `UserInfoManager#subscribeUsersInfo(...)`：订阅。
- `UserInfoManager#unsubscribeUsersInfo(...)`：取消订阅。
- `UserInfoManager#fetchSubscribedUsers(...)`：查询已订阅用户。

### 消息回调路由

通过 `ChatMessage#setWebhookEnv(...)` 设置回调路由标识，使消息按指定路由触发发送前、发送后回调；可通过 `getWebhookEnv()` 获取当前设置。

### 会话管理增强

- 通过 `ChatManager#asyncGetConversationsFromDB(...)` 分页获取本地会话。
- 通过 `Conversation#getConversationName()` 和 `getConversationAvatar()` 获取会话展示名称与头像。
- 通过 `ChatManager#asyncDeleteConversations(...)` 批量删除会话，并选择是否删除本地消息。
- 通过 `GroupManager#asyncUpdateGroupExtension(...)` 异步更新群组扩展字段。
- 通过 `PushManager#asyncGetPushConfigsFromServer(...)` 异步获取服务端推送配置。

## 架构与接口调整

### 统一数据同步

通过 `ChatOptions#setDataSyncType(...)` 配置登录后自动同步的数据类型，包括会话、好友和已加入群组，可组合多种类型，也可选择不同步。

- `ConnectionListener#onDatabaseOpened(...)` 表示本地数据库已打开，此时即可读取本地数据。
- `ConnectionListener#onDataSyncStart(...)` 通知指定类型的数据开始同步。
- `ConnectionListener#onDataSyncFinish(...)` 通知指定类型的数据同步结束。

如需展示本次登录后从服务端同步的最新数据，应等待对应类型同步成功，再读取本地数据并刷新界面。

### 群组配置模型重构

使用 `GroupConfigs` 替代旧群组选项与样式模型，分别配置群组公开性、入群审批、成员邀请、人数上限、邀请确认和扩展信息等属性。

- 创建群组及更新群组配置的接口改用 `GroupConfigs`。
- 通过 `GroupConfigsType` 指定需要更新的字段。
- 使用 `GroupManager#asyncUpdateGroupConfigs(...)` 更新指定配置。
- 通过 `Group#getMembers()` 获取成员用户 ID 列表，具体内容取决于是否已获取完整群详情。
- 通过 `Group#isInviteNeedConfirm()` 查询邀请成员是否需要被邀请人确认。
- 新增多设备群组信息更新事件 `MultiDeviceListener.GROUP_UPDATE`，事件码为 `34`。

### 已读回执与未读数管理

单聊和群聊已读回执统一为消息级设置、批量发送和统一接收：

- `ChatMessage#setIsNeedReadReceipt(true)`：控制单条消息是否需要已读回执。
- `ChatManager#asyncSendMessageReadReceipts(...)`：批量发送已读回执。
- `MessageListener#onMessageReadReceipts(...)`：接收单聊和群聊实时已读回执。
- `ChatManager#asyncGetGroupMessageReadReceipts(...)`：批量查询群消息已读回执汇总。

本地未读数清理与发送已读回执相互独立：

- `ChatManager#getUnreadMessageCount()`：获取本地会话未读总数，不包含聊天室会话及推送提醒类型非 `PushManager.PushRemindType.ALL` 的会话。
- `ChatManager#asyncClearConversationUnreadMessageCount(...)`：清除指定会话未读数。
- `ChatManager#asyncClearAllConversationUnreadMessageCount(...)`：清除全部会话未读数。

清理结果同步到当前账号的其他设备，但不会向消息发送方发送已读回执；其他设备清理未读数时，本端收到多设备会话事件后应重新读取数据。

### 历史接口清理

| 模块 | 调整内容 | 迁移方式 |
| --- | --- | --- |
| 账号登录 | 移除密码登录、自动登录、`ChatOptions#setAutoLogin(...)`、`getAutoLogin()` 和 `ChatClient#isLoggedInBefore()` | 统一使用 `ChatClient#loginWithToken(...)`。 |
| 用户注册与设备管理 | 移除客户端注册及密码鉴权设备管理接口 | 由业务服务器注册用户、获取并下发 Token，按需通过服务端管理设备。 |
| 公开群与聊天室管理 | 移除公开群列表、聊天室创建和销毁等接口 | 由业务服务器提供相应数据和生命周期管理。 |
| 消息举报 | 移除客户端消息举报接口 | 由应用将举报信息提交至业务服务器处理。 |
| 服务诊断与消息统计 | 移除 `ChatClient#check(...)`、`ChatCheckType` 和 `ChatStatisticsManager` 等接口 | 统计及诊断需求由业务侧实现。 |
| 会话、好友和已加入群组 | 清理原有的服务端列表拉取接口 | 开启对应类型的数据自动同步，同步完成后读取本地数据。 |
| 历史消息与成员管理 | 部分同步接口及旧重载被移除或调整 | 使用推荐的异步、分页接口及新的回调签名。 |

### 其他接口调整

- `ChatOptions.AreaCode` 由整型常量改为枚举，`setAreaCode(int)` 调整为 `setAreaCode(AreaCode)`。
- `ImageMessageBody#isSendOriginalImage()` 废弃，改用 `isOriginalImage()`。
- 无回调的 `ChatManager#downloadAttachment(ChatMessage)` 废弃，改用带 `CallBack` 的版本。
- `ImageMessageBody#setThumbnailSecret(...)` 和 `getThumbnailSecret()` 废弃，改用 `FileMessageBody#setSecret(...)` 和 `getSecret()`。
- `ChatClient#isConnected()` 标记为废弃，建议改用 `ChatClient#getConnectionState()`。

## 优化与行为变化

### 网络连接优化

- 长连接支持 WebSocket 协议。
- 支持 DoH 安全 DNS 解析，提高连通性。
- 使用 `ChatClient#getConnectionState()` 区分 `DISCONNECTED`、`CONNECTING` 和 `CONNECTED`。
- 新增 `ChatOptions#setDisconnectNotifyThreshold(int)` 和 `getDisconnectNotifyThreshold()`，默认 10 秒。成功连接后发生可恢复断线时，可暂缓通知应用，减少短暂网络波动造成的断线提示。
- 宽限时间内重连成功时不触发 `onDisconnected(int)`；设置为小于或等于 0 时立即回调。首次连接失败、Token 失效和被踢下线等情况仍立即通知。
- TCP/WebSocket 单次连接超时由 5 秒调整为 20 秒，非附件 HTTP 请求超时由 10 秒调整为 20 秒，整体登录超时由 30 秒调整为 70 秒。
- HTTP 请求及 DoH 分片上传启用证书校验。

### 消息与附件处理优化

- 图片消息区分原图、大图和缩略图，优化非原图发送及资源路径处理。
- 使用 `ChatManager#downloadBigImage(...)` 下载大图。
- 原文件和大图下载按文件大小计算进度，缩略图下载不提供进度回调。
- 优化附件分片上传、下载状态处理和主线程回调。

### 本地数据与后台行为

- 本地会话列表默认不包含聊天室会话。如需包含，在 SDK 初始化前调用 `ChatOptions#setEnableChatroomConversation(true)`。
- SQLCipher 默认启用 WAL，并使用最多 3 个连接的有界只读连接池，提升并发读取性能。
- 优化批量消息写入、消息查询、会话索引、未读数持久化及好友备注懒加载。
- 使用 NTP 校准时间判断 Token 是否过期，减少设备时间偏差的影响。
- 新增 `ChatOptions#setUsePushInBackground(...)` 和 `PushHelper#isPushTokenBound()`。后台推送开关默认为 `false`，SDK 不会因应用进入后台而主动断开长连接。
- 开启后台推送且推送 Token 已成功绑定时，SDK 会在应用进入后台约 10 秒后断开长连接，通过推送通道接收离线消息通知。如需启用，请在 SDK 初始化前设置。

### 错误码与平台依赖

新增连接相关错误码：

| 错误码 | AgoraChat 枚举 | 含义 |
| --- | --- | --- |
| 350 | `Error#CONNECTION_TIMEOUT` | 连接服务器超时 |
| 351 | `Error#CONNECTION_DNS_ERROR` | 连接服务器时发生 DNS 错误 |
| 352 | `Error#CONNECTION_IO_ERROR` | 连接服务器时发生 IO 错误 |
| 353 | `Error#CONNECTION_STREAM_CLOSED` | 连接服务器时流被关闭 |
| 354 | `Error#CONNECTION_PROVISION_TIMEOUT` | 连接服务器时认证超时 |

消息翻译失败返回 `Error#TRANSLATE_MESSAGE_FAIL`（1113）；DNS 获取失败的错误码由 `305` 调整为 `304`。

SDK 迁移至 AndroidX，使用 `ProcessLifecycleOwner` 监听应用前后台状态；数据库原生组件使用 NDK 29 重新编译，改善 Google Play 16 KB 页面大小兼容性。

## 问题修复

以下仅列出对起始版本已有能力的修复，不包含本区间新增功能的自身缺陷或中间版本回归修复。

### 网络与稳定性

- 修复既有 DNS 查询中的死锁、并发访问崩溃和并发获取配置超时的问题。
- 修复连接计时器、连接等待及信号量生命周期导致的重连卡死或偶发死锁。
- 修复离线消息同步与断开连接流程中可能出现的锁等待问题。

### 消息与附件

- 修复附件消息远端地址与密钥信息丢失的问题。
- 修复附件消息转发及合并转发消息中内部附件偶发下载失败的问题。
- 修复空消息 ID、空消息体及异常扩展 JSON 导致的崩溃或解析异常。
- 修复拉取漫游消息后，会话最后一条消息未同步更新的问题。
- 修复相同时间戳消息替换 ID 后缓存排序异常的问题。
- 修复多次修改同一条消息时，请求标识复用导致响应匹配异常的问题。
- 修复上传下载超时单位换算错误，以及下载内容不完整仍被判定为成功的问题。
- 修复附件失败重试过程中先回调错误、随后又回调成功的问题。
- 修复附件远端路径非法时，发送消息没有失败回调或消息状态停留在发送中的问题。
- 修复分片上传的文件 URI 识别、文件偏移及分片长度边界校验问题。
- 修复关闭 MD5 校验后，上传附件仍执行 MD5 预校验的问题。
- 修复缩略图缺失、置空或拷贝失败导致图片和视频消息发送异常的问题。
- 修复部分视频无法生成缩略图时的空指针异常。
- 修复消息撤回时会话对象不存在导致的空指针异常。
- 修复会话置顶、取消置顶或收发消息时并发排序崩溃的问题。

### 用户、好友、群组与聊天室

- 修复添加不存在的用户时错误码不准确的问题。
- 修复群成员变更通知先于接口结果到达时，群成员人数不准确的问题。
- 修复群组退出、群组解散或联系人移除事件与离线消息处理顺序异常时，已删除会话被重新创建的问题。
- 修复群消息与群事件回调顺序异常的问题。
- 修复更新群组扩展字段时影响群头像的问题。
- 修复自己退群或群解散时，本地清理与回调线程时序导致的崩溃。
- 修复聊天室旧退出请求重试误清除重新加入后的聊天室状态的问题。
- 修复既有用户属性更新接口在部分场景下的崩溃。
- 修复 Presence 时间戳未初始化及分页参数未校验的问题。

### 账号、多设备与推送

- 修复账号被服务端强制断开后，本地登录状态未及时清理的问题。
- 修复切换账号登录时复用上一账号数据库缓存的问题。
- 修复推送 Token 绑定及重新登录后重新绑定失败的问题。
- 修复推送 Token 上传与登出并发时的崩溃和状态污染。
- 修复其他设备可能收不到群组或聊天室白名单添加、全员禁言及解除全员禁言事件的问题。
- 修复多设备免打扰通知后，本地会话免打扰状态未同步的问题。
- 修复未登录时删除全部消息和会话导致崩溃的问题。