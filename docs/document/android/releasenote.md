# Android IM SDK 更新日志

## v5.2.1 Dev 2026-11-5

#### 新增特性

- **[支持复合消息](message_send.html#发送复合消息)**：单条消息可按顺序携带多个消息体，最多支持 20 个，便于组合发送和展示多种内容。新增 `EMMessage#createMultiBodySendMessage(...)`、`getBodies()`、`setBodies(...)` 和 `appendBody(...)`，用于创建、读取和修改消息体列表；新增 `getContentType()` 和 `EMMessage.Type.MULTIBODY`，用于识别复合消息。`EMClient#isConnected()` 标记为废弃。
- **[支持查询完整连接状态](connection.html#获取连接状态)**：可区分已断开、连接中和已连接三种状态，便于应用展示连接进度、判断当前连接状态。新增 `EMClient#getConnectionState()`，返回 `EMConnectionState` 中的 `DISCONNECTED`、`CONNECTING` 或 `CONNECTED`。
- **[支持配置断开通知宽限时间](connection.html#配置断线通知宽限期)**：成功建立连接后，发生网络异常等可恢复断开时，SDK 可暂缓通知应用，减少短暂网络波动引起的断线提示。新增 `EMOptions#setDisconnectNotifyThreshold(int seconds)` 和 `getDisconnectNotifyThreshold()`，用于设置和查询宽限时间，默认为 10 秒。
- **[支持配置后台消息接收策略](/document/android/push/push_overview.html#配置后台消息接收策略)**：应用可选择在进入后台后断开 IM 长连接，通过有效的推送通道接收离线消息通知。新增 `EMOptions#setUsePushInBackground(boolean)` 和 `isUsePushInBackground()`，用于设置和查询后台推送开关。开启且推送通道有效时，SDK 会在应用切入后台约 10 秒后主动断开长连接。
- **[支持查询推送通道是否有效](/document/android/push/push_overview.html#确认推送通道有效)**：应用可判断当前是否已建立有效的厂商推送通道，辅助选择后台消息接收策略。新增 `EMPushHelper#isPushTokenBound()`，用于查询当前推送 Token 的绑定状态。

#### 优化

- **[调整流式消息扩展字段的更新逻辑](/v4/android/message_stream_receive.html#扩展字段)**：此前，本地保留消息首次入库时的扩展字段，后续分片或完整消息更新不会同步更新这些字段。现改为使用最新处理的分片或完整消息更新中的扩展字段整体覆盖本地旧值；若新扩展字段为空，则清空本地原有扩展字段。
- **[优化复合消息的附件传输进度和下载结果回调](message_receive.html#附件下载接口与回调)**：[附件上传](message_send.html#获取发送附件消息的进度)、原文件下载及大图下载的进度按文件大小加权，汇总为消息级 0–100 总进度；缩略图下载不提供进度回调。每次下载请求仅返回一次最终结果，任一适用附件下载失败时，终止剩余下载。

#### API 与行为变更

- 复合消息的 [`getType()` 和 `getContentType()`](message_send.html#发送复合消息) 返回 `EMMessage.Type.MULTIBODY`；`getBody()` 返回首个消息体，完整消息体列表请通过 `getBodies()` 获取。`setBody()` 会替换整个消息体列表，`addBody()` 和 `appendBody()` 为追加操作。
- `EMClient#isConnected()` 标记为废弃，现有调用仍可使用，建议改用 [`EMClient#getConnectionState()`](connection.html#获取连接状态)。
- [可恢复断开的 `onDisconnected(int errorCode)` 回调](connection.html#配置断线通知宽限期)默认延迟 10 秒；宽限时间内重连成功则不触发断开回调，到期仍未恢复才触发。将宽限时间设置为小于或等于 0 时，立即回调。首次连接失败、Token 失效或被踢下线等情况仍立即通知。宽限时间仅影响回调时机，连接状态会即时变化。
- [`usePushInBackground`](/document/android/push/push_overview.html#配置后台消息接收策略) 默认为 `false`，SDK 不会因应用进入后台而主动断开长连接，连接能否持续保持仍受系统后台限制和应用保活策略影响。如需启用后台推送策略，请在调用 `EMClient#init(Context, EMOptions)` 前设置为 `true`。若连接成功时应用已处于后台，且开关已开启、推送通道有效，SDK 会直接断开连接，不再等待约 10 秒。
- [下载复合消息附件](message_receive.html#附件下载接口与回调) 时，不适用的消息体会自动跳过；若没有适用的消息体，则回调成功，但不下载任何内容。语音消息体通过大图或缩略图下载接口下载时，均下载语音原文件。单消息体的其他下载行为保持与历史版本一致。

#### 修复

- 修复自动重连在遍历完服务器地址列表后停止、可能导致登录状态异常的问题。现在会 [按退避策略继续尝试连接](connection.html#自动重连)，提升弱网及服务异常场景下的连接恢复能力。
- 修复 [单消息体附件下载行为](message_receive.html#附件下载接口与回调) 与历史版本不一致的问题：单视频消息调用大图下载接口时，恢复为下载原始视频文件；对于不支持的资源或下载类型，返回下载失败。复合消息的适用性筛选规则保持不变。
- 修复消息经 Parcel 反序列化后消息体缓存未同步的问题，避免消息体为空以及消息发送、附件下载异常。
- 修复 [重发消息时缺少发送前校验](message_send.html#重新发送失败消息) 的问题。消息体为空、数量超限或复合消息附件缺失时，SDK 会拒绝发送，避免异常发送或崩溃。
- 修复流式消息后续分片或完整消息更新时，[扩展字段未正确覆盖并持久化](message_stream_receive.html#扩展字段) 的问题。最新处理的更新中的扩展字段会整体替换本地旧值；若新扩展字段为空，则清空原值。
- 修复退出聊天室后重新加入时，旧退出请求的重试可能导致聊天室加入状态异常的问题。
- 修复多设备场景下，其他设备可能收不到群组或聊天室白名单添加、全员禁言及解除全员禁言事件的问题。
- 修复群成员名片长度超限时返回的错误码不准确的问题，现返回 `EMError.INVALID_PARAM`。
- 修复单独修改群组公开状态、入群审批或邀请权限时，请求连带提交其他群属性、可能导致配置被误改的问题。
- 恢复 [`EMChatManager#downloadBigImage(...)` 的大图下载进度回调](message_receive.html#附件下载接口与回调)；缩略图下载仍不提供进度回调。

## v5.1.0 Dev 2026-9-24

#### 重大变更

**1. 登录后默认自动同步会话**

`EMOptions#setDataSyncType` 的默认值由 `NONE` 调整为 `CONVERSATIONS`，即登录后默认自动同步会话列表。

详见 [登录后自动同步会话列表](conversation_list.html#登录后自动同步会话列表) 文档。

**2. 本地会话列表默认不包含聊天室会话**

默认情况下，获取本地会话列表时不包含聊天室会话。如需包含，需在 SDK 初始化前调用 `EMOptions#setEnableChatroomConversation(true)`。你可以通过 `EMOptions#isEnableChatroomConversation()` 查询当前配置下获取本地会话列表时是否包含聊天室会话。

详见 [获取会话列表](conversation_list.html#获取会话列表) 文档。

**3. 移除数据同步 WebSocket 配置属性**

数据同步 WebSocket 地址改为根据 REST 服务器配置自动获取，不再需要单独配置。以下接口已移除：
- `EMOptions#setSyncDataWebSocketServer(String)`
- `EMOptions#getSyncDataWebSocketServer()`
- `EMOptions#setSyncDataWebSocketPort(int)`
- `EMOptions#getSyncDataWebSocketPort()`

#### 新增特性

- 支持 [分页获取本地会话列表](conversation_list.html#分页获取本地会话)。
- 支持 [查询群组邀请确认配置](group_manage.html#邀请用户入群)：新增 `EMGroup#isInviteNeedConfirm()`，用于获取群组“邀请成员是否需要被邀请人确认”的配置。
- 新增多设备登录场景下的 [群组信息更新事件](multi_device.html#监听多设备事件) `GROUP_UPDATE`（事件码 `34`）。

#### 优化

- **本地数据库性能优化**
   - SQLCipher 数据库默认启用 WAL 模式，已移除开关，始终开启；
   - 单读连接升级为有界读连接池（容量 3），无过滤条件的会话加载走读连接池，提升并发读性能；
   - 好友备注（remark）缓存改为懒加载；
   - 会话/群组同步时间戳读取适配 WAL，并优化 `performMigrationToVersion51` 迁移流程。

- **网络超时调优**
   - TCP/WebSocket 单次连接超时：5s 调整为 20s；
   - 非附件类 HTTP 请求超时：10s 调整为 20s；
   - 整体登录超时：30s 调整为 70s；
   - `sendMessage` 内部重连等待与 DNS 列表获取超时统一为 20s。

- **Token 过期判断使用 NTP 校准时间**，避免设备本地时间不准导致 token 过期误判。
- **安全与合规**：
   - `libcipherdb.so` 按 NDK 29 重新编译；
   - DoH 分片上传启用证书校验。

#### 修复

1. 修复推送 token 上传与登出并发时的 NPE 崩溃，以及过期上传任务污染本地 token 状态的问题。
2. 修复拉取漫游消息后未更新会话最后一条消息的问题。
3. 修复收到空 `msgid` 消息导致的崩溃。
4. 修复未登录状态下调用 `asyncDeleteAllMsgsAndConversations` 导致的崩溃。
5. 修复附件远端路径非法时 `sendMessage` 无回调的问题。
6. 消息内容为空时不再入库、不再回调上层；数据库读写路径拒绝空 body 消息，修复相关异常。
7. 修复更新用户属性（`userinfo`）时的崩溃，以及 `userinfo` 回调中的 JNI 局部引用泄漏。
8. 修复信号量/定时器生命周期问题导致的重连卡死与偶发死锁（`EMSemaphoreTracker`/`EMTimer`/连接等待被替换后的时序问题）。
9. 修复自己退群/群被销毁时本地清理与回调线程的时序崩溃；修复 MUC/ROSTER 事件先于消息落盘分发导致的消息乱序。
10. 修复第二次设置私有 REST 服务器地址不生效的问题。
11. 修复 `resetLinkVector()` 崩溃；修复 [Presence](presence.html) 时间戳未初始化及 `pageSize` 未校验的问题。
12. 修复附件上传 HTTP 超时单位换算错误（秒未换算为毫秒导致超时设置偏小）。

## v5.0.0 Dev 2026-8-12

Android IM SDK 5.0.0 是一次重要的架构升级。本文重点说明功能和行为变化，具体的接口删除、重命名及替代方式请参见 [IM Android SDK 4.x 到 5.x 迁移指南](migration_guide.html)。

#### 重要变更

**数据同步与本地数据访问**

SDK 新增统一的数据同步机制。应用可配置登录后需要自动同步的数据类型，包括会话、好友和已加入群组，并通过统一的同步状态回调监听同步进度。

数据库打开和服务端数据同步分别对应不同阶段，应用可按以下步骤处理：

1. **配置同步范围**：通过 `EMOptions#setDataSyncType(EnumSet<EMDataSyncType>)` 配置登录后自动同步的数据类型，包括会话、好友、已加入群组和不同步数据等。多个数据类型可按位组合，建议在调用 `EMClient.getInstance().init(context, options)` 前显式设置。
2. **读取本地数据**：`EMConnectionListener#onDatabaseOpened(String username)` 回调表示当前账号的本地数据库已打开。收到该回调后即可读取本地数据，不必等待登录后同步完成，有助于加快冷启动时的首屏展示。
3. **监听服务端数据同步**：通过 `EMConnectionListener#onDataSyncStart(EMDataSyncType type)` 和 `EMConnectionListener#onDataSyncFinish(EMDataSyncType type, int errorCode)` 监听指定类型的数据同步开始和结束。
4. **读取本次同步后的最新数据**：如需展示本次登录后从服务端同步的最新数据，应等待对应类型的 `onDataSyncFinish(...)` 回调成功后，再读取本地会话、好友或已加入群组数据并刷新界面。

**群组配置模型重构**

群组配置从单一样式枚举改为多个独立字段，建群后也可以按需更新指定配置。

- `EMGroupConfigs` 用于保存群组配置值，包含 `isPublic`、`joinApprovalRequired`、`allowInvites`、`maxUsers`、`inviteNeedConfirm` 和 `extField` 等字段。
- `EMGroupConfigsType` 用于标记需要更新的配置项。
- 建群接口和群组配置更新接口已切换到新的配置模型。

**消息已读回执与未读数管理**

消息回执和未读数清理机制已统一调整为批量处理方式，单聊和群聊共用一套回执体系。

1. 消息已读回执

- 已读回执改为批量发送，单聊和群聊统一处理。
- 是否需要发送已读回执，由每条消息的 `EMMessage#setIsNeedReadReceipt(true)` 单独控制。
- 单聊和群聊的已读回执统一通过 `EMMessageListener#onMessageReadReceipts(List<EMMessageReadReceipt>)` 接收。
- 群聊支持批量查询消息已读回执汇总。

2. 会话未读数管理

- SDK 提供本地会话未读消息总数统计，该统计不包含聊天室会话，也不包含推送通知方式不是 `EMPushRemindType.ALL` 的会话。
- 清除指定会话或全部会话的本地未读数后，清理结果会同步至当前账号的其他设备，但不会向消息发送方发送消息已读回执。
- 当其他设备清除会话未读数时，本端会收到多设备会话事件，应用应据此重新读取本地会话并刷新界面。

**会话与群成员能力**

SDK 补充会话展示信息、批量删除会话和群成员读取等能力：

- 新增会话显示名称和头像接口，方便列表展示。
- 支持批量删除会话，并可按需删除会话消息。
- 新增群成员读取接口，可直接从群对象中读取成员信息。

#### 优化

**登录、鉴权与 API 整理**

- 客户端注册接口已移除，账号注册应由业务服务器实现。
- 登录和设备管理统一使用 Token 鉴权，移除密码登录及密码鉴权设备管理接口。
- SDK 不再支持自动登录：移除 `EMOptions#setAutoLogin(...)`、`getAutoLogin()` 和 `EMClient#isLoggedInBefore()`，改为通过 `loginWithToken(...)` 登录。
- 好友自动同步开关并入 `EMOptions#setDataSyncType(...)`。
- `EMOptions.AreaCode` 由整型常量类改为枚举，`EMOptions#setAreaCode(int)` 调整为 `setAreaCode(AreaCode)`；原 `AREA_CODE_*` 常量改为 `CN`、`NA`、`EU`、`AS`、`JP`、`IN` 和 `GLOB`。

**低频与历史 API 清理**

- 移除消息举报 `reportMessage(...)`、`asyncReportMessage(...)`，改由业务服务器处理。
- 移除客户端注册、公开群列表、聊天室创建和销毁、消息统计等低频 API。
- 移除 `EMClient#check(...)`、`EMCheckType`、上报服务器配置和全量聊天室列表等历史接口。
- 统一 Token 登录、消息撤回、退出登录、群组成员和聊天室成员变更等 API 的命名与回调签名。
- 历史消息获取、消息搜索以及群组和聊天室成员获取统一使用推荐的异步或分页接口。

**平台与性能**

- 迁移至 AndroidX，并使用 `ProcessLifecycleOwner` 监听应用前后台状态。
- 优化本地数据库性能：复用批量消息写入语句、减少未读数持久化次数、优化消息查询，并增加不区分会话 ID 大小写的查询索引。
- 调整 `EMChatManager#getUnreadMessageCount()` 的统计规则，不再统计推送通知方式 `EMPushRemindType` 不是 `ALL` 的会话。
- 优化附件分片上传的超时策略，减少日志记录过程中的非必要序列化。

#### 修复

- 修复账号被服务端强制断开后，本地登录状态可能未及时清理的问题。
- 修复切换账号登录时，Android 层可能复用上一账号数据库缓存的问题。
- 修复修改消息时复用请求标识可能导致响应匹配异常的问题。
- 修复部分场景下群名片无法设置为空字符串的问题。
- 修复关闭附件 MD5 校验后，上传附件仍可能执行 MD5 预校验的问题。
- 修复网络传输、任务队列和数据库缓存中的若干并发安全问题。

## v4.27.0 Dev 2026-12-24（开发版）

#### 新增特性

- **[支持设置消息控制项](/v4/android/message_control.html#发送带控制项的消息)**。发送普通单聊或群聊消息前，可为每条消息单独设置控制项。`EMMessage` 新增以下三个设置方法。各控制项相互独立，默认均开启。
  - `setConversationUpdateEnabled(boolean)` 控制是否更新会话的最后一条消息、最近更新时间和会话列表排序。
  - `setUnreadEnabled(boolean)` 控制是否增加接收方的会话未读数。
  - `setHistoryStorageEnabled(boolean)` 控制是否将消息保存到云端漫游历史。关闭后，消息仍可正常投递并保存在本地。
- **[支持批量查询 Reaction 的添加用户](/v4/android/reaction.html#批量查询-reaction-的添加用户)**。开通 Reaction 功能后，可调用 `EMChatManager#asyncGetReactionDetailBatch(...)`，传入一条单聊或群聊消息的 ID，一次查询该消息下的所有表情。查询结果包含每种表情的添加人数、添加者的用户 ID 列表及当前用户的添加状态。每种表情的用户 ID 列表按添加时间正序排列。调用时需设置 `limit`，指定每种表情最多返回的用户数，取值范围为 1-50。

## v4.26.1 Dev 2026-11-16（开发版）

#### 优化

更新 AOSL 库版本为 1.3.5。

#### 修复

- 修复遍历完服务器地址列表后自动重连停止、可能导致登录状态异常的问题。SDK 现会按退避策略持续尝试重连，提升弱网和服务异常场景下的连接恢复能力。
- 修复本地缺少已加入聊天室的缓存时，调用 `EMChatRoomManager#leaveChatRoom(...)` 直接返回 `EMError.CHATROOM_NOT_JOINED`、无法向服务器发起退出请求的问题。SDK 现在会继续执行退出流程；若通过 `EMOptions#allowChatroomOwnerLeave(false)` 禁止聊天室所有者退出，仍会根据本地保存的所有者信息进行权限校验。
- 修复本地聊天室缓存缺失时，退出聊天室后本地数据清理不完整的问题。退出成功后，SDK 会清理本地聊天室记录，并根据 `EMOptions#setDeleteAsExitChatRoom(boolean)` 的配置删除相关会话及消息。

## v4.26.0 Dev 2026-10-29（开发版）

#### 新增特性

- **[支持按时间点批量标记消息已读](/v4/android/conversation_unread.html#按时间点批量标记消息已读)**：可将会话中指定时间点及以前的未读接收消息批量标记为已读，并按实际标记条数更新会话未读数。该操作仅作用于本地，不向服务器发送已读回执。新增 `EMConversation.markMessagesAsReadWithTimestamp(long timestamp)` 接口。
- **[支持查询完整的连接状态](/v4/android/connection.html#查询连接状态)**：可区分已断开、连接中和已连接三种状态，便于应用展示连接进度、判断当前连接状态。新增 `EMClient#getConnectionState()`，返回 `EMConnectionState` 中的 `DISCONNECTED`、`CONNECTING` 或 `CONNECTED`。
- **[支持配置断线通知宽限期](/v4/android/connection.html#配置断线通知宽限期)**：成功建立连接后，发生网络异常等可恢复断开时，SDK 可暂缓通知应用，减少短暂网络波动引起的断线提示。新增 `EMOptions#setDisconnectNotifyThreshold(int seconds)` 和 `getDisconnectNotifyThreshold()`，用于设置和查询宽限时间，默认为 10 秒。
- **[支持配置后台消息接收策略](/v4/android/push/push_overview.html#配置后台消息接收策略)**：应用可选择在进入后台后断开 IM 长连接，通过有效的推送通道接收离线消息通知。新增 `EMOptions#setUsePushInBackground(boolean)` 和 `isUsePushInBackground()`，用于设置和查询后台推送开关。开启且推送通道有效时，SDK 会在应用切入后台约 10 秒后主动断开长连接。
- **[支持查询推送通道是否有效](/v4/android/push/push_overview.html#确认推送通道有效)**：通过 `EMPushHelper.isPushTokenBound()` 判断当前是否已建立有效的厂商推送通道，辅助选择后台消息接收策略。

#### 优化

- **[调整 FCM 后台连接策略](/v4/android/push/push_overview.html#配置后台消息接收策略)**：不再默认于应用进入后台 3 分钟后主动断开长连接。后台断连行为统一由新增的后台推送开关 `usePushInBackground` 控制，通过 `EMOptions.setUsePushInBackground(boolean)` 设置；未开启时，SDK 不会因应用进入后台而主动断开长连接。
- **[调整流式消息扩展字段的更新逻辑](/v4/android/message_stream_receive.html#扩展字段)**：此前，本地保留消息首次入库时的扩展字段，后续分片或完整消息更新不会同步更新这些字段。现改为使用最新处理的分片或完整消息更新中的扩展字段整体覆盖本地旧值；若新扩展字段为空，则清空本地原有扩展字段。

#### 修复

- 修复其他设备修改会话免打扰设置后，本机虽收到通知但本地状态未同步的问题，同时支持正确处理取消免打扰的通知。
- 修复退出聊天室失败后的重试请求与重新加入操作并发时，旧退出请求可能误清除重新加入后的聊天室状态的问题。

## v4.25.1 Dev 2026-9-18（开发版）

#### 重大变更

**1. 本地会话列表默认不包含聊天室会话**

默认情况下，获取本地会话列表时不包含聊天室会话。如需在本地会话列表中包含聊天室会话，需在 SDK 初始化前调用 `EMOptions#setEnableChatroomConversation(true)`。你可以通过 `EMOptions#isEnableChatroomConversation()` 查询当前配置下获取本地会话列表时是否包含聊天室会话。
详见 [获取本地会话列表](/v4/android/conversation_list.html#从本地获取会话列表) 文档。
  
**2. 移除第二通道（数据同步 WebSocket）配置属性**

数据同步 WebSocket 地址改为根据 REST 服务器配置自动获取，不再单独配置。移除以下接口：
- `EMOptions#setSyncDataWebSocketServer(String)`
- `EMOptions#getSyncDataWebSocketServer()`
- `EMOptions#setSyncDataWebSocketPort(int)`
- `EMOptions#getSyncDataWebSocketPort()`

#### 新增功能

- 支持 [分页获取本地会话列表](/v4/android/conversation_list.html#分页获取本地会话) 功能。
- 新增默认服务域名切换接口，用于在 IM 官方域名与私有部署域名之间切换：
  - `EMOptions#setUseAgoraChatDomain(boolean)`：设置是否使用 IM 官方默认域名。
  - `EMOptions#getUseAgoraChatDomain()`：查询当前设置。

#### 优化

- 优化本地数据库并发读取能力，启用 WAL 模式并使用有界只读连接池。WAL 或共享内存环境不可用时，SDK 会回退至单写连接模式，避免影响基础数据库访问。
- 优化 Token 有效期计算，使用 NTP 校正后的时间判断 Token 即将过期和已经过期，避免设备系统时间偏差导致通知时机不准确。
- 编译 SDK 时使用 NDK r28 或更高版本，并更新 `libcipherdb.so`，规避 Google Play 16 KB 页面大小兼容性警告。

#### 修复

- 修复连接计时器取消并重新启动后状态未正确重置，可能导致心跳回调连续触发的问题。
- 修复并发或连续发起连接时，旧连接等待器影响当前连接结果，可能导致连接等待异常或死锁的问题。
- 修复群组退出、群组解散或联系人移除事件与离线消息处理顺序异常时，导致已删除会话被重新创建的问题。
- 修复发送附件消息时远程路径无效，可能无法收到发送失败回调的问题。
- 修复未登录状态下调用删除全部消息和会话接口可能引发崩溃的问题。
- 修复并发更新用户属性时可能引发崩溃的问题。
- 修复刷新 DNS 链路列表时可能因并发访问引发崩溃的问题。
- 修复多次设置私有化 REST 服务器地址时，后续设置可能不生效的问题。
- 修复部分 JNI 对象转换和撤回消息回调中的局部引用未释放问题。
- 修复从服务器拉取漫游消息后，会话内存缓存和最近一条消息未同步更新的问题。使用 `EMFetchMessageOption#setIsSave(true)` 保存历史消息时，SDK 会同时更新对应会话的消息缓存。
- 修复推送 Token 上传偶现崩溃的问题。
- 增强异常消息防护：接收到消息体为空的消息时，不再解析、写入数据库或向上层回调；读取会话及历史消息时跳过无效消息，避免产生空消息对象或引发崩溃。

## v4.24.3 Dev 2026-9-23（开发版）

#### 新增特性

- 新增后台断连开关 `EMOptions#setUsePushInBackground(boolean)`。
  - 该开关默认为 `false`，即应用进入后台后继续保持长连接。
  - 开启该开关且推送 token 已绑定时，应用进入后台约 10 秒后断开长连接，离线消息改由厂商推送通道下发。
  - 该开关适用于所有厂商推送通道，不再仅限于 FCM。
  - 需在调用 `EMClient#init` 初始化 SDK 前设置。
  - 在 4.24.2 及之前版本中，FCM 场景下应用进入后台约 3 分钟后会自动断开长连接；从 4.24.3 起，该行为默认关闭。依赖原有行为的 FCM 集成需显式调用 `setUsePushInBackground(true)`，断连等待时间同时由 3 分钟缩短为约 10 秒。

详见 [推送概述文档](/v4/android/push/push_overview.html#配置后台消息接收策略)。

## v4.24.2 Dev 2026-9-3（开发版）

#### 优化

- 网络超时调优：
  - TCP/WebSocket 单次连接超时：5s 调整为 20s；
  - 非附件类 HTTP 请求超时：10s 调整为 20s；
  - 整体登录超时：30s 调整为 70s；
  - `sendMessage` 内部重连等待与 DNS 列表获取超时统一为 20s。
  - 详见 [连接文档](/v4/android/connection.html#网络超时)。
- 优化 `EMPresenceManager#fetchSubscribedMembers` 的参数校验逻辑：当 `pageSize <= 0` 时直接回调 `EMError.INVALID_PARAM`，不再发起请求。详见 [用户状态订阅文档](/v4/android/presence.html#查询被订阅用户列表)。

#### 修复

- 修复附件上传/下载超时单位换算错误（秒未换算为毫秒导致超时设置偏小）。
- 修复多线程场景下 DNS 链路排序因并发访问导致崩溃的问题。
- 修复 Presence 时间戳未初始化可能返回脏数据的问题。

## v4.24.1 Dev 2026-9-2（开发版）

#### 优化

- 将 libwebsockets 升级至 4.5.8，提升网络通信的稳定性和兼容性。
- 优化单聊会话已读回执的内存缓存更新逻辑，无需重新从数据库加载全部缓存消息。
- 优化会话内存缓存清理逻辑，确保底层会话缓存与 Java 层会话对象缓存同步清理。
- 优化消息附件状态变更回调，将回调统一切换至主队列，并增强主队列任务的异常保护。

#### 修复

- 修复并发获取 DNS 配置时，后发调用可能等待超时的问题。
- 修复发送消息后替换消息 ID 时，相同时间戳的多条消息可能出现缓存排序异常的问题。
- 修复附件下载内容不完整时仍可能被判定为成功，以及通过 Content URI 下载时文件大小判断不正确的问题。
- 修复附件上传或下载在失败重试过程中可能先回调 `onError`、随后又回调 `onSuccess` 的问题。
- 修复分片上传时，文件偏移跳转失败或分片长度超出剩余文件大小未被正确识别的问题。
- 修复消息撤回时会话对象不存在可能导致空指针异常的问题。
- 修复部分视频无法生成缩略图时可能导致空指针异常的问题。

## v4.24.0 Dev 2026-7-10（开发版）

#### 新增功能

- 支持 [服务端消息搜索](/value-added/search/message_search_android.html)，可根据关键词组合、会话 ID、消息类型、时间范围及消息内容或扩展属性进行筛选。该功能需联系环信商务开通后方可使用，详见 [开通说明](/product/console/purchase_value_added.html#消息搜索)。
  消息搜索默认不支持扩展字段 `ext`，如需支持该字段搜索，请联系环信商务。
- 新增异步接口，用于 [更新群组扩展字段](/v4/android/group_attributes.html#更新群扩展字段)。
- 新增异步接口，用于 [获取服务器端推送配置](/v4/android/push/push_display_attribute.html#获取推送通知的显示属性)。

#### 优化

- 优化好友自动同步的状态与结果上报逻辑。
- 优化停止消息接收时的数据同步处理，现会同时断开数据同步 WebSocket 连接。
- 优化数据同步连接的重试策略，仅在启用 DNS 功能时刷新 DNS 配置。

#### 修复

- 修复退出登录或推送 Token 上传失败后，重新登录时可能无法重新绑定推送 Token 的问题。
- 修复离线消息同步与断开连接流程中可能出现的锁等待问题。
- 修复消息扩展属性中包含格式错误 JSON 数据时可能触发 JNI 异常的问题。
- 修复部分场景下语音文件发送失败的问题。

## v4.23.0 Dev 2026-6-10（开发版）

####  新增功能

支持 [为消息配置回调路由标识，使消息可按指定路由触发发送前回调和发送后回调](/v4/android/message_send.html#发消息时设置回调路由)。目前，该功能仅面向国内 1 区和国内 2 区开放。

#### 优化

- 新增 [登录失败相关错误码](/v4/android/error.html)：
  - `350`：`EMError#CONNECTION_TIMEOUT`：连接服务器超时。
  - `351`：`EMError#CONNECTION_DNS_ERROR`：连接服务器时发生 DNS 错误。
  - `352`：`EMError#CONNECTION_IO_ERROR`：连接服务器时发生 IO 错误。
  - `353`：`EMError#CONNECTION_STREAM_CLOSED`：连接服务器时流被关闭。
  - `354`：`EMError#CONNECTION_PROVISION_TIMEOUT`：连接服务器时认证超时。
- 优化 `EMClient#changeAppkey` 和 `EMClient#changeAppId` 的参数校验逻辑，新增空值校验。

#### 修复

- 修复合并转发消息偶现附件下载失败的问题。
- 修复客户端无法解析 DoH 配置信息的问题。
- 修复发送图片或视频消息时，因平台层图片拷贝失败导致消息发送失败后，消息状态未从 `inprogress` 更新为 `fail` 的问题。
- 修复 [获取群成员列表接口](/v4/android/group_manage.html#获取群成员列表) `asyncFetchGroupMembersInfo` 获取不到昵称和图像的问题。

## v4.22.0 Dev 2026-6-5（开发版）

#### 新增特性

- 支持图片消息分层资源管理及相关处理逻辑优化：
  - 新增 [“大图”资源类型](/v4/android/message_send.html#发送图片消息)，用于区分原图与压缩后的图片资源。
  - 优化 [非原图发送场景下的图片处理逻辑](/v4/android/message_send.html#发送图片消息)。
  - 优化 [图片](/v4/android/message_receive.html#接收图片消息) 和 [视频消息的缩略图及附件路径处理逻辑](/v4/android/message_receive.html#接收视频消息)。
- 支持好友列表自动同步：
  - 新增 [好友列表自动同步配置功能](/v4/android/user_relationship.html#开启自动同步)。
  - 新增 [好友列表及好友信息同步状态回调](/v4/android/user_relationship.html#监听同步状态和好友信息变更)。
  - 增强好友对象能力：从 [服务器](/v4/android/user_relationship.html#从服务器获取好友列表) 和 [本地获取好友列表](/v4/android/user_relationship.html#从本地获取好友列表) 支持获取好友的用户属性和好友添加时间。之前仅能获取好友用户 ID 和好友备注。
- 支持 [非好友用户的属性变更订阅功能](/v4/android/userprofile.html#订阅非好友用户的属性变更)，使用前需要联系环信商务开通。
- 新增同步数据 WebSocket 服务地址和端口配置接口。

#### 优化

获取 DNS 失败时的错误码由 `305` 调整为 `304`。
- 废弃原有的判断是否发送原图的方法 `EMImageMessageBody#isSendOriginalImage()`，使用 [EMImageMessageBody#isOriginalImage()](/v4/android/message_send.html#发送图片消息) 替代。
- 废弃原有的下载消息附件方法 `EMChatManager#downloadAttachment(EMMessage msg)`，使用带回调的附件下载方法 [EMChatManager#downloadAttachment(EMMessage msg, EMCallBack callback)](/v4/android/message_receive.html#接收图片消息) 替代。
- 废弃原有的设置缩略图密钥方法 `EMImageMessageBody#setThumbnailSecret(String)`，使用 `EMFileMessageBody#setSecret(String)` 替代。
- 废弃原有的获取缩略图密钥方法 `EMImageMessageBody#getThumbnailSecret()`，使用 `EMFileMessageBody#getSecret()` 替代。

#### 修复

- 修复 `checkdns` 函数在部分场景下的死锁问题。
- 修复发送消息前将缩略图设置为空时，导致图片和视频消息发送异常的问题。
- 部分场景下会话列表排序时产生的崩溃

## v4.21.0 Dev 2026-4-28（开发版）

#### 新增特性

新增 [语音转文字功能](/value-added/stt/voice_to_text_android.html)。

#### 优化

- 底层 curl HTTP 请求支持 SSL 证书校验。
- 发送消息时，若翻译失败，SDK 返回错误码 1113，提示消息翻译失败（`TRANSLATE_MESSAGE_FAIL`）。

#### 修复

- 修复添加好友时，用户不存在场景下返回错误码不准确的问题。
- 修复群成员变更通知先于 REST 接口返回时导致的群人数不准确问题。
- 修复分片上传文件时 Android 平台层缺少对应实现，以及无法识别 `file://` 格式的本地文件 URI 导致上传失败的问题。

## v4.20.0 Dev 2026-3-30（开发版）

#### 新增特性

1. 新增 [用户信息自动管理功能](/v4/android/userinfo_provider.html)。

   用户信息指用于业务展示的用户相关信息，包括 [用户属性](/v4/android/userprofile.html)、[好友备注](/v4/android/user_relationship.html#设置好友备注) 和 [群成员名片](/v4/android/group_namecard.html)。
   
   开启 `EMOptions#setEnableUserInfo(true)` 后，SDK 支持自动同步、缓存和更新用户信息。主要功能如下：
   - 用户登录成功后自动同步当前登录用户信息。
   - 发送消息时自动附带发送方信息及群成员名片更新时间。
   - 接收消息后根据更新时间自动更新本地内存。
  
   为了实现用户信息自动管理功能，新增如下接口：
   - `EMMessage#getSenderInfo()`：获取消息发送方信息。
   - `EMUserInfoManagerListener`：监听用户信息更新事件。
   - `EMUserInfoManager#getUserInfoWithUserIds`：从本地内存查询用户信息。

2. 新增 [群成员名片管理功能](/v4/android/group_namecard.html)。
   
   支持群成员名片的设置、本地查询、服务端获取（写入本地内存）、通过消息自动同步以及变更监听。新增如下接口或回调：
   - 新增 `EMGroupManager#asyncUpdateGroupNamecard`，支持更新当前用户在指定群组中的群名片。
   - 新增 `EMGroupManager#getGroupNamecard`，支持从本地内存获取群成员名片。
   - `EMGroupManager#asyncFetchGroupMembersInfo` 返回的 `EMGroupMemberInfo` 新增群成员名片 `namecard` 字段。
   - 新增 `EMGroupChangeListener#onUserGroupNamecardUpdated`，支持监听群名片变更。

## v4.19.5 2026-11-9

#### 修复

- **优化 Token 过期提醒的准确性**：修复设备系统时间不准确、被修改或设备休眠导致 Token 过期倒计时出现偏差的问题。SDK 现在结合服务端时间与单调时钟计算倒计时，使 `EMConnectionListener#onTokenWillExpire()` 和 `onTokenExpired()` 的触发时机更准确；登录及调用 `EMClient#renewToken()` 更新 Token 后均生效。

- **修复连接地址耗尽后停止重连的问题**：修复自动登录或已登录状态下，所有长连接地址均尝试失败后 SDK 停止重连并清除登录状态的问题。现在 SDK 会重新遍历连接地址，按需刷新 DNS 配置并进行退避重试。登录过程中无可用连接地址时，返回 `EMError#SERVER_NOT_REACHABLE`，不再直接退出登录。

## v4.19.4 2026-9-22

该版本进行了如下修复：

- 修复频繁切换前后台等场景下，离线消息同步与连接断开回调之间可能发生死锁，导致连接断开后无法自动重连、消息发送持续失败的问题。
- 修复多设备场景下，在其他设备设置或移除会话免打扰后，本端收到多设备回调但本地免打扰状态未同步更新的问题。
- 修复会话列表排序过程中，会话状态被并发修改可能导致的崩溃。
- 修复离线消息同步过程中并发访问会话跟踪数据可能导致的崩溃。
- 修复 DNS 配置解析过程中的并发访问可能导致的崩溃。

## v4.19.3 Dev 2026-5-27（开发版）

修复发送图片或视频消息时，缩略图缺失或拷贝失败导致整条消息发送失败的问题。缩略图处理失败不再影响消息正常发送。

## v4.19.2 Dev 2026-4-15（开发版）

修复 Flutter 集成场景下，发送大图片消息失败的问题。

## v4.19.1 Dev 2026-2-27（开发版）

#### 优化

优化调用登录方法 `login` 时对未初始化 SDK 的处理逻辑。

#### 修复

修复转发附件类型消息时发送失败的问题。

## v4.19.0 Dev 2026-2-2（开发版）

#### 新增特性

支持 [接收服务端发送的流式消息](/v4/android/message_stream_receive.html)。

目前，流式消息仅支持通过 [服务端 RESTful API](/document/server-side/message_stream_send_single.html) 下发，SDK 负责接收，但不提供发送能力。

#### 优化

SDK 依赖的 crash 上报库 AOSL 替换为 `cn.shengwang.infra:aosl:1.3.0`。

#### 修复

- **推送服务**：修复推送访问令牌绑定异常的问题。
- **初始化校验**：为 `EMClient` 类中的方法增加初始化状态检查，避免未初始化时调用。
- **附件消息**：修复发送附件消息时，`remote_url` 与 `secret` 信息丢失的问题。
- **网络兼容**：修复 WebSocket 在 IPv6 网络环境下无法正常连接的问题。
- **连接状态**：修复 msync 连接状态上报不准确的情况。

## v4.18.1 Dev 2025-11-12（开发版）

#### 优化

私有化部署底层链路支持 TCP 和 WebSocket 之间切换。

#### 修复

修复 4.17.0 引入的特定 WebSocket 服务器配置下无法登录的问题。

## v4.18.0 Dev 2025-10-31（开发版）

:::tip
推荐使用 v4.18.1 版本。
:::

#### 新增特性 

1. 底层支持安全 DNS 解析 DoH，提高连通性。
2. 支持私有部署时设置 IPv6 格式的 REST 地址。

#### 修复

1. 修复消息带 JSONString 类型扩展时导致的偶现崩溃。
2. 修复底层 WebSocket 使用时出现的文件描述符（FD）溢出问题。
3. 修复使用 WebSocket 时偶现的网络异常断开连接时的崩溃。

## v4.17.1 Dev 2025-11-12（开发版）

#### 优化

私有化部署底层链路支持 TCP 和 WebSocket 之间切换。

#### 修复

1. 修复 4.17.0 引入的特定 WebSocket 服务器配置下无法登录的问题。
2. 修复 WebSocket 使用时出现的文件描述符（FD）溢出的问题。
3. 修复使用 WebSocket 时偶现的网络异常断开连接时的崩溃。

## v4.17.0 Dev 2025-9-25（开发版）

:::tip
推荐使用 v4.17.1 版本。
:::

#### 新增特性 

1. 长连接支持 WebSocket 协议。 
2. 支持 WebSocket 私有部署:
   - `EMOptions#setWebSocketServer`：设置 WebSocket 服务器地址。
   - `EMOptions#getWebSocketServer`：获取设置的 WebSocket 服务器地址。
   - `EMOptions#setWebSocketPort`：设置 WebSocket 服务器端口号。
   - `EMOptions#getWebSocketPort`：获取设置的 WebSocket 服务器端口号。
3. 主动退出账号时添加 logout 协议。

#### 优化

- 支持 Google Play SDK Index 上检索到 SDK。
- 更新 AOSL 库版本为 1.3.0。

#### 修复

- 修复更新群组属性时影响群组头像问题。
- 修复多线程场景下通过 `messagebody` 获取 `content` 时引起的崩溃问题。

## v4.16.4 2026-08-14

#### 优化

- 调整 SDK 底层默认服务器域名配置。

#### 修复

- 修复私有部署场景下，第二次调用 `EMOptions#setRestServer` 设置 REST 服务器地址不生效的问题。

## v4.16.3 2026-06-16

#### 优化

- `EMImageMessageBody#setSize(int, int)` 方法访问权限调整为 public，支持设置图片消息的图片宽高。
- 更新 AOSL 库版本为 1.3.10。

#### 修复

- 修复多线程场景下对会话列表排序时，并发修改会话属性（如置顶状态、收发消息）可能导致的崩溃问题。
- 修复离线消息同步过程中并发访问会话同步队列可能导致的崩溃问题。
- 修复离线消息同步完成事件 `EMConnectionListener#onOfflineMessageSyncFinish` 回调中嵌套调用 SDK 接口可能导致的死锁问题。

## v4.16.2 2026-01-28

#### 修复

- 修复查询当前用户是否在群组禁言名单（`EMGroupManager#asyncCheckIfInMuteList`）或群组白名单（`EMGroupManager#checkIfInGroupWhiteList`）时，本地无对应群组缓存可能导致的崩溃问题。
- 修复查询当前用户是否在聊天室禁言名单或白名单（`EMChatRoomManager#checkIfInWhiteList`）时，本地无对应聊天室缓存可能导致的崩溃问题。

## v4.16.1 2025-11-12

#### 新增特性

支持私有部署时设置 IPv6 格式的 REST 地址。

#### 优化

更新 AOSL 库版本为 1.3.0。

#### 修复

修复更新群组属性时影响群组头像问题。

## v4.16.0 Dev 2025-8-19（开发版）

#### 修复

1. IM SDK 进行如下修复：
  - 修复群组或聊天室解散后，成员收到回调后，仍然会从服务器获取群组或聊天室详情的问题。
  - 修复数据库遇到 `SQLITE_BUSY` 后导致数据库重建的问题。
2. IM Demo 增加反诈提示：
  - 聊天页面增加反诈背景。
  - 发送和接收消息都会插入一个反诈提示消息。

## v4.15.2 Dev 2025-7-22（开发版）

#### 优化

- 优化最新一条消息为附件消息的本地会话列表的加载性能，减少不必要的获取文件长度的操作。

## v4.15.1 Dev 2025-6-23（开发版）

#### 新增特性 

1. [根据关键字从本地数据库中获取会话的消息](/v4/android/message_retrieve.html#根据关键字获取本地会话中的消息)，SDK 返回会话 ID 及消息 ID 列表。
2. [根据消息 ID 从本地数据库获取单个或多个消息](/v4/android/message_retrieve.html#根据消息-id-获取本地消息)。

#### 修复

1. 修复当修改文本和自定义消息之外的消息时，`EMMessageListener#onMessageContentChanged` 回调中不返回修改的信息的问题。
2. 修复 [拉取漫游消息](/v4/android/message_retrieve.html#从服务器获取指定会话的消息) 时，设置为不保存消息时（`EMFetchMessageOption#setIsSave` 设置为 `false`）时，也会生成新的本地会话的问题。
3. 修复部分场景下 [发送 GIF 图片消息](/v4/android/message_send.html#发送-gif-图片消息) 失败的问题。

## v4.15.0 Dev 2025-5-21（开发版）

#### 新增特性

- [撤回消息](/v4/android/message_recall.html)时，支持群主/聊天室所有者和管理员撤回其他用户发送的消息。
- 群组成员进出事件支持一次通知多个成员进出群组。调整前，SDK 会为每个加入/退出的成员单独回调一条事件。
  - 新增群成员进出事件 [onMembersJoined](/v4/android/group_manage.html#监听群组事件) 和 [onMembersExited](/v4/android/group_manage.html#监听群组事件)。已废弃原事件 `onMemberJoined` 和 `onMemberExited`，请使用新事件代替。
  
#### 优化

- 修改 Token 即将过期事件 [onTokenWillExpire](/v4/android/connection.html#监听连接状态) 的触发时机。SDK 会在 Token 有效期达到 80% 时（之前版本为 50% ）回调即将过期通知。
- [IM Demo] 跑通即时通讯 IM Demo 时，无需部署 App Server。Demo 跑通详情，请参见 [Demo 跑通文档](/v4/android/demo.html#快速跑通-demo-源码)。

#### 修复

- 修复 [EMChatThreadChangeListener#onChatThreadUserRemoved](/v4/android/thread.html#消息话题成员被移出消息话题) 事件回调出的 `EMChatThreadEvent` 的 `TYPE` 为 `null` 问题。
- 修复获取会话免打扰开始及结束时间时在部分机型上产生的 crash。

## v4.14.0 Dev 2025-4-21（开发版）

#### 新增特性

- 支持 [发送](/v4/android/message_send.html#发送-gif-图片消息) 和 [接收 GIF 图片消息](/v4/android/message_receive.html#接收-gif-图片消息)。
- 支持 [群组头像功能](/v4/android/group_attributes.html#管理群组头像)。
- 支持 [消息附件鉴权功能](/v4/android/message_receive.html#接收附件消息)。该功能需要联系商务开通，开通后必须调用 SDK 的 API 才能下载消息附件。
- 支持拉取漫游消息时，只 [拉取指定的群成员发送的消息](/v4/android/message_retrieve.html#从服务器获取指定群成员发送的消息)。
- 支持加载本地会话消息时，[只加载指定群成员发送的消息](/v4/android/message_retrieve.html#从本地获取指定群成员发送的消息)。
- 支持 [获取群成员列表](/v4/android/group_manage.html#获取群成员列表) 时包括成员角色和入群时间。

#### 优化

- 日志文件中增加设备时区偏移，方便排查问题。
- 调用方法 [EMChatManager#asyncFetchHistoryMessages](/v4/android/message_retrieve.html#从服务器获取指定会话的消息) 拉取漫游消息，拉取到最后一页时，返回的 `EMCursorResult#cursor` 由 `undefined` 改为空字符串。
- 去除从 `FileProvider` 获取文件绝对路径的反射实现。
- 升级 SDK 使用的 BoringSSL 和 SQLCipher 库，避免安全风险。

#### 修复

- 修复删除本地会话时缓存中的消息未删除的问题。

## v4.13.0 2025-3-12

#### 优化

- [IM SDK] 发送后编辑消息接口 [EMChatManager#asyncModifyMessage](/v4/android/message_modify.html) 支持修改各类消息：
  - 文本/自定义消息：支持编辑消息内容（body）和扩展 `ext`。
  - 文件/视频/音频/图片/位置/合并转发消息：只支持编辑消息扩展 `ext`。
  - 透传消息：不支持修改。
- [IM SDK] 优化重连逻辑，默认切换重连的地址。
- [EaseIM App (Demo)] 增加反诈提示 UI。

#### 修复

[IM SDK] 调用 [EMChatManager#asyncFetchConversationsFromServer](/v4/android/conversation_list.html#从服务器分页获取会话列表) 方法从服务端拉取的会话最后一条消息不包含翻译及消息回复 Reaction 的问题。

## v4.12.0 2025-1-10

#### 新增特性

- [IM SDK] 用户加入聊天室可获取如下信息：
  1. 聊天室当前人数：通过  `EMChatRoom#getMemberCount` 方法获取。有用户加入或离开聊天室时，当前聊天室人数会更新。
  2. 聊天室全体禁言状态：通过 `EMChatRoom#isAllMemberMuted` 方法获取。该状态值在收到全体禁言状态变更时会更新。
  3. 聊天室创建时间戳：新增 `EMChatRoom#getCreateTimestamp` 方法获取。
  4. 当前用户是否在聊天室白名单中：新增 `EMChatRoom#isInWhitelist` 方法获取。
  5. 当前用户被禁言截止时间戳：`EMChatRoom#getMuteExpireTimestamp`。

#### 优化

- [IM SDK] 移除 Android SDK 4.0.0 版本之前废弃的 API。
- [IM SDK] 优化部分数据库操作。
- [IM SDK] JNI 层添加对一些异常的消除机制及判空保护。
  
#### 修复

- [IM SDK] 修复退出登录时因为一些在 SDK 回调里嵌套调用 SDK 相关 API 导致的异常。

## v4.11.0 2024-12-3

#### 新增特性

- [IM SDK] 新增[拉取服务器漫游消息](/v4/android/message_retrieve.html#从服务器获取指定会话的消息)时会读取服务端的消息已读和送达状态。该功能只适用于单聊消息，默认关闭，如果需要，请联系环信商务开通。
- [IM SDK] 聊天室成员禁言回调：
  - 新增聊天室禁言回调 `EMChatRoomChangeListener#onMuteListAdded(java.lang.String, java.util.Map<java.lang.String,java.lang.Long>)`，在回调中使用 `Map<String,Long> muteInfo` 参数表示被禁言的用户 ID 和禁言到期时间戳。
  - 废弃原来的回调 `EMChatRoomChangeListener#onMuteListAdded(java.lang.String, java.util.List<java.lang.String>, long)`。
- [IM SDK] 新增 Native Crash 上报能力：当 SDK native 层代码发生 Crash 时，会在下次启动后上报 Crash 信息。

#### 修复

- [IM SDK] 修复极端情况下因网络异常导致的 Crash。

#### 注意

当同时集成环信 SDK 4.11.0 和声网 RTM SDK 2.2.0 或 RTC SDK 4.3.0 及以上版本时，由于同时包含 `libaosl.so` 库，编译时可能会出现错误，详见 [Android 快速开始中的集成问题说明](/v4/android/quickstart.html#sdk-依赖的-crash-上报库冲突)。

## v4.10.3 2024-11-25

#### 修复

修复调用 [EMPushManager#getSilentModeForConversations](/v4/android/push/push_notification_mode_dnd.html#获取多个会话的推送通知设置)方法获取会话的免打扰状态失败的问题。

## v4.10.2 2024-11-04

#### 修复

修复置顶的单聊消息被撤回后，该消息未能及时地从置顶消息缓存（`EMConversation#pinnedMessages`）中移除的问题。

## v4.10.1 2024-10-11

#### 优化

1. 使用 ndk-27 重新编译 `cipherdb.so` 库。
2. 底层优化对服务受限时的错误码处理逻辑。

## v4.10.0 2024-09-30

#### 新增特性

- [IM SDK] 新增 `EMChatManager#asyncGetMessageCount` 方法，用于获取数据库中的消息总数。 
- [IM SDK] 新增[两个错误码](/v4/android/error.html)：
  - `EMError#GROUP_USER_IN_BLOCKLIST`（613）：该用户在群组黑名单中。群组黑名单中的用户进行某些操作时，例如，加入群组，会提示该错误。
  - `EMError#CHATROOM_USER_IN_BLOCKLIST`（707）：该用户在聊天室黑名单中。聊天室黑名单中的用户进行某些操作时，例如，加入聊天室，会提示该错误。
  
#### 优化
 
- [IM SDK] [发送前回调](/document/server-side/callback_presending.html)时修改的[消息扩展字段](/v4/android/message_extension.html)，会同步到发送方。
- [IM SDK] 调用[删除服务端会话 API](/v4/android/conversation_delete.html#单向删除服务端会话及本地会话)，成功后会删除本地会话。之前版本调用该接口可设置删除会话的本地消息，不能删除本地会话。
- [IM SDK] 适配 Android 15 的 16K page size。
- [IM SDK] 群组和聊天室操作的默认错误码提示由 `GROUP_MEMBERS_FULL`（604）和 `CHATROOM_MEMBERS_FULL`（704）调整为 `GROUP_PERMISSION_DENIED`（603）和 `CHATROOM_PERMISSION_DENIED`（703）。例如，群组普通成员设置群组管理员时，由于缺乏权限，会提示 603 错误。
- [IM SDK] 底层长连接使用 poll 代替 select，解决文件描述符（fd）最大数量 1024 的限制问题。

#### 修复

- [IM SDK] 修复发送图片消息时指定缩略图尺寸未生效的问题。
- [IM SDK] 修复未拉取好友时收到好友事件，导致好友列表不能更新的问题。

#### [单群聊 UIKit](/uikit/chatuikit/v5/android/chatuikit_overview.html)

- 修复发送方发送的部分表情与接收方收到的不匹配的问题。

#### [EaseCallKIt](/callkit/v5/android/easecallkit.html)

- 修复部分手机在拨号时，切换到悬浮窗口后再返回时，通话状态显示错误的问题。
- 修复切换悬浮窗时，悬浮窗闪烁一次的问题.

#### EaseIM App (Demo)

- 增加隐私协议时间声明。

说明：你可以参考 [GitHub](https://github.com/easemob/easemob-demo-android) 或 [Gitee](https://gitee.com/easemob-code/easemob-demo-android) 上的源码。

## v4.9.0 2024-08-30

#### 新增特性

- [IM SDK] 新增[从服务器拉取离线消息的开始和结束的事件回调](/v4/android/connection.html): `EMConnectionListener#onOfflineMessageSyncStart` 和 `EMConnectionListener#onOfflineMessageSyncFinish`。
- [IM SDK] 新增 `EMGroupManager#asyncCheckIfInMuteList` 接口，可以查看当前用户是否在群组禁言名单中。
- [IM SDK] 原消息置顶接口 `EMChatManager#asyncPinMessage` 和 `EMChatManager#asyncUnPinMessage` [增加对单聊会话中置顶消息的支持](/v4/android/message_pin.html)。接口无变化。
- [IM SDK] 新增 `EMRecallMessageInfo#getConversationId` 接口，在撤回消息的 `EMMessageListener#onMessageRecalledWithExt` 事件中[返回被撤回的消息所属的会话 ID](/v4/android/message_recall.html#设置消息撤回监听)。

#### 优化

- [IM SDK] `EMMessage#getBody` 增加同步锁。
- [IM SDK] 聊天室消息聚合的处理。
- [IM SDK] `EMClient#check()` 接口废弃，标记为 Deprecated。
- [IM SDK] 移除 `EMConversationType#DiscussionGroup` 和 `EMConversationType#HelpDesk` 类型。

#### 修复

[IM SDK] 部分场景下，多设备离线消息未读数不同步的问题。

#### [单群聊 UIKit](/uikit/chatuikit/v5/android/chatfeature_message.html#消息置顶)

- **新增**：消息置顶功能支持单聊会话。
- **修复**：
  - 一些内存泄漏问题。
  - 接收方缩略图展示错乱问题。

## v4.8.2 2024-07-26

#### 修复

修复部分场景下 `EMCustomConversationFilter#filter` 回调出的 `conversation` 对象由于内部成员变量缺失引起的崩溃问题。

#### CallKit

[添加声网私有化环境接口，对外暴露 RTCEngine](/callkit/v5/android/easecallkit.html#私有化部署)。

## v4.8.1 2024-07-18

#### 优化

[IM SDK] 更新第三方推送 SDK 版本：
- OPPO 推送更新至 `oppo_push_3.5.2.aar`。
  OPPO 推送支持 REALME 类型设备。
- vivo 推送更新至 `vivo_push_v4.0.4.0_504.aar`。
- 小米推送更新至 `MiPush_SDK_Client_6_0_1-C_3rd.aar`。
- 魅族推送更新至 `com.meizu.flyme.internet:push-internal:4.3.0`。

## v4.8.0 2024-07-01

#### 新增特性

- [IM SDK] 支持 AUT 协议，优化弱网环境下的服务连接成功率。
- [IM SDK] 支持[加入聊天室时携带扩展信息、是否退出之前加入的全部聊天室](/v4/android/room_manage.html#加入聊天室)：
  - 新增 `EMChatRoomManager#joinChatRoom(java.lang.String, boolean, java.lang.String, EMValueCallBack<EMChatRoom>)` 方法，支持设置加入聊天室时携带的扩展信息，并指定是否退出所有其他聊天室。
  - 新增 `EMChatRoomChangeListener#onMemberJoined(java.lang.String, java.lang.String, java.lang.String)` 回调，当用户加入聊天室携带了扩展信息时，聊天室内其他人可以在用户加入聊天室的回调中，获取到扩展信息。
- [IM SDK] 支持[会话推送通知方式的本地存储](/v4/android/push/push_notification_mode_dnd.html#从服务器获取所有会话的推送通知方式设置)。
  - 新增 `EMPushManager#syncSilentModeConversationsFromServer` 方法，支持从服务器获取所有会话的推送通知方式的设置。
  - 新增 `EMConversation#pushRemindType` 属性，用于本地存储会话的推送通知方式。
  - 若用户在一台设备上变更会话的推送通知方式，其他设备会收到 `EMMultiDeviceListener#onConversationEvent` 事件。
- [IM SDK] 新增 `EMConversation#getAllMsgCount(long, long)` 方法，用于[获取 SDK 本地数据库中会话某个时间段内的全部消息数](/v4/android/message_retrieve.html#获取会话在一定时间内的消息数)。

#### 优化

- [IM SDK] 设置和获取用户属性的接口，包括 [设置当前用户的所有属性](/v4/android/userprofile.html#设置当前用户的所有属性)、[设置当前用户的单个属性](/v4/android/userprofile.html#设置当前用户的单个属性)、[获取用户的用户属性](/v4/android/userprofile.html#从服务端获取用户的所有属性)和[获取用户的指定用户属性](/v4/android/userprofile.html#从服务端获取用户的指定属性)，超过调用频率限制时，会上报错误码 4 `EXCEED_SERVICE_LIMIT`。

#### 修复

- [IM SDK] 修复拉黑好友时缓存未及时更新的问题。
- [IM SDK] 修复多线程场景下重复调用 `EMCustomMessageBody#setParams` 引起的崩溃问题。
- [EaseIMKIt] 会话列表部分场景下不显示问题。

## v4.7.1 2024-07-01

#### 优化

更改混淆规则。

## v4.7.0 Dev 2024-06-05（开发版）

#### 新增特性

- [IM SDK] 新增[设备登录时允许携带自定义消息，并将其传递给被踢的设备](/v4/android/multi_device.html#设置登录设备的扩展信息)：
  - `EMOptions#setLoginCustomExt`：设置设备的扩展信息；
  - `EMOptions#getLoginCustomExt`：获取设备的扩展信息。
  - `EMConnectionListener#onLogout(int, EMLoginExtensionInfo)`：多设备登录场景下，若当前设备被新登录设备踢下线，被踢设备收到的事件中会携带新设备的扩展信息。
- [IM SDK] 新增根据多个消息类型搜索本地消息：
  - `EMChatManager#searchMsgFromDB(java.util.Set<EMMessage.Type>, long, int, java.lang.String, EMConversation.EMSearchDirection)`：[根据单个或多个消息类型，搜索本地数据库中所有会话的消息](/v4/android/message_search_local.html#根据消息类型搜索所有会话中的消息)。
  - `EMConversation#searchMsgFromDB(java.util.Set<EMMessage.Type>, long, int, java.lang.String, EMConversation.EMSearchDirection)`：[根据单个或多个消息类型，搜索本地数据库中单个会话的消息](/v4/android/message_search_local.html#根据消息类型搜索当前会话中的消息)。
- [IM SDK] 支持[从服务端单向删除聊天室漫游消息](/v4/android/message_delete.html#单向删除服务端的历史消息)。

#### 优化

- [IM SDK] 从服务端拉取群组时，不再先清除本地群组，而是将拉取的群组与本地对比，将本地现有群组进行更新，将新增部分在本地插入。若要清除本地群组信息，可以调用 `EMGroupManager#cleanAllGroupsFromLocal` 方法。
- [IM SDK] 登出方法 `EMConnectionListener#onLogout(int, java.lang.String)` 已过期，请用 `onLogout(int errorCode, EMLoginExtensionInfo info)` 方法代替。

#### 修复

- [IM SDK] 修复部分场景下，用户升级数据库后，在同一个进程下登录新的用户，构建数据库表失败的问题。


## v4.6.1 Dev 2024-05-20

#### 新增特性

- [IM SDK] 新增错误码 407 `FILE_IS_EXPIRED`。若用户下载已过期的消息附件或群共享文件时，SDK 会触发该错误。

#### 修复

- [IM SDK] 修复服务端获取好友列表（包含好友备注）时，在好友列表无变化时，第二次请求获取不到数据的问题。
- [IM SDK] 修复特殊情况下附件发送失败，消息仍然成功发送的问题。
- [IM SDK] 修复拉取漫游消息时 nextkey 错误的问题。

## v4.6.0 Dev 2024-04-30

#### 新增特性

- [IM SDK] 新增 `asyncFilterConversationsFromDB` 方法，支持[自定义筛选获取本地会话列表](/v4/android/conversation_list.html#获取本地所有或筛选的会话)。使用该 API 时，需要将 `EMOptions#setAutoLoadAllConversations` 方法设置为 `false`。
  - 新增 `EMCustomConversationFilter` 接口，由开发者自己实现会话过滤器。
- [IM SDK] 新增 `cleanConversationsMemoryCache` 方法，[清除本地内存中的所有会话](/v4/android/conversation_list.html#清除内存中的会话)释放内存。
- [IM SDK] 新增 `EMOptions#setAutoLoadAllConversations` 方法，[设置是否在自动登录成功后将数据库中的所有会话自动加载到缓存](/v4/android/conversation_list.html#一次性获取本地所有会话)。
- [IM SDK] 新增 `recallMessage(message,ext)` 方法，[支持消息撤回时携带自定义信息](/v4/android/message_recall.html#实现方法)，`ext` 参数为字符串类型。
- [IM SDK] 新增[消息撤回事件](/v4/android/message_recall.html#设置消息撤回监听) `onMessageRecalledWithExt`，支持离线期间撤回的消息通知给接收方。

#### 优化

- [IM SDK] 添加绑定推送 token 成功的回调，详见 [FCM 推送集成](/v4/android/push/push_fcm.html)步骤四中的在环信即时通讯 IM SDK 中启用 FCM 的描述。
- [IM SDK] `onMessageRecalled` 已过时，请用 `onMessageRecalledWithExt` 代替。

#### 修复

- [IM SDK] 修复发送消息时 `to` 为空导致的崩溃。
- [IM SDK] 修复 Web 端在聊天室中发送会话已读回执（channel ack）时，移动端 SDK 会新增会话且会话类型错误的问题。

#### 重大变更

从 V4.6.0 版本开始会启用 Kotlin 语言编写的新的 EaseIM App 项目与 EaseIMKIt 项目，老版本的项目将逐渐不再维护，请参考：
- [EaseIMKIt 文档](/uikit/chatuikit/v5/android/chatuikit_overview.html)
- EaseIM App 项目：[GitHub](https://github.com/easemob/easemob-demo-android) 或 [Gitee](https://gitee.com/easemob-code/easemob-demo-android)。

## v4.5.0 Dev 2024-04-03

#### 新增特性

- [IM SDK] 新增[置顶消息功能](/v4/android/message_pin.html)。
  - 新增 `EMChatManager#asyncPinMessage` 方法，用于置顶消息。
  - 新增 `EMChatManager#asyncUnPinMessage` 方法，用于取消置顶消息。
  - 新增 `EMChatManager#asyncGetPinnedMessagesFromServer` 方法，从服务器获取指定会话的置顶消息。
  - 新增 `EMConversation#pinnedMessages` 方法，返回会话下的所有置顶消息。
  - 新增 `EMMessagePinInfo` 类，包含消息置顶的操作者以及置顶时间。
  - 新增 `EMChatMessage#pinnedInfo` 方法，展示消息的置顶详情。
  - 新增 `EMMessageListener#onMessagePinChanged` 事件。当用户在群组或聊天室会话进行置顶操作时，群组或聊天室中的其他成员会收到该回调。
- [IM SDK] 消息编辑回调 `EMMessageListener#onMessageContentChanged` 中支持返回[通过 RESTful API 编辑的自定义消息](/document/server-side/message_modify.html)。
- [IM SDK] 支持[获取聊天室漫游消息](/v4/android/message_retrieve.html#从服务器获取指定会话的消息)。
- [IM SDK] 支持[动态加载 .so 库文件](/v4/android/integration.html#方法三-动态加载-so-库文件)。

#### 优化

- [IM SDK] 支持使用消息 body 完成[单条转发](/v4/android/message_forward.html#转发单条消息)，附件消息无需重新上传附件。
- [IM SDK] 在部分场景下，降低接收到大量群成员事件通知时获取群组详情的次数。
- [IM SDK] [在聊天室成员进出时更新聊天室成员人数](/v4/android/room_manage.html#实时更新聊天室成员人数)，使人数更新更及时准确。
- [IM SDK] 优化 token 登录时的错误提示信息，使错误提示更精细。
- [IM SDK] 提升将所有会话置为已读的效率，缩短了调用将所有会话的未读消息数清零的 API `EMChatManager#markAllConversationsAsRead` 的时间。
- [IM SDK] 优化 SDK 内部随机取服务器地址的逻辑，提升请求成功率。


## v4.4.1 Dev 2024-03-06

#### 修复

- [IM SDK] 修复部分场景下调用 `EMChatManager#updateMessage` 方法更新消息时导致的崩溃问题。
- [IM SDK] 修复多线程场景下多次调用 `EMClient#init` 方法进行 SDK 初始化时导致的重复实例化问题。

## v4.4.0 Dev 2024-01-30

#### 新增特性

- [IM SDK] 新增 [EMChatManager#asyncDeleteAllMsgsAndConversations](/v4/android/message_delete.html#清空聊天记录)方法，用于清空当前用户的聊天记录，包括消息和会话，同时可以选择是否清除服务端的聊天记录。
- [IM SDK] 新增 [EMChatManager#searchMsgFromDB(java.lang.String, long, int, java.lang.String, EMConversation.EMSearchDirection, EMConversation.EMMessageSearchScope)](/v4/android/message_search_local.html#根据搜索范围搜索所有会话中的消息) 和 [EMConversation#searchMsgFromDB(java.lang.String, long, int, java.lang.String, EMConversation.EMSearchDirection, EMConversation.EMMessageSearchScope)](/v4/android/message_search_local.html#根据搜索范围搜索当前会话中的消息)，可以在根据关键字搜索消息时，选择搜索范围，如只搜索消息内容、只搜索消息扩展信息以及同时搜索消息内容以及扩展信息。
- [IM SDK] 新增 [EMOptions#setUseReplacedMessageContents](/v4/android/message_send.html#发送消息前的内容审核) 开关。开启后，发送消息时如果被内容审核进行了内容替换，发送方可以获取替换后的内容。
- [IM SDK] 新增 [EMOptions#setIncludeSendMessageInMessageListener](/v4/android/message_receive.html#接收文本消息) 开关。开启后，在 `EMMessageListener#onMessageReceived` 回调里增加发送成功的消息。
- [IM SDK] 新增 [EMOptions#setRegardImportedMsgAsRead](/v4/android/message_retrieve.html#从服务器获取指定会话的消息) 开关。开启后，[利用服务端接口](/document/server-side/message_import_single.html)导入的消息，客户端上通过[漫游拉取](/v4/android/message_retrieve.html#从服务器获取指定会话的消息)到后，这些消息为已读状态，会话中未读取的消息数量，即 `EMConversation#getUnreadMsgCount` 的返回值不发生变化。若该开关为关闭状态，`EMConversation#getUnreadMsgCount` 的返回值会增加。

#### 优化

- [IM SDK] 群组全员禁言状态（`isAllMemberMuted` 的返回值）存储到本地数据库，下次登录时可以直接从本地获取到。
- [IM SDK] 转发合并消息时导致的附件重复上传问题。

#### 修复

- [IM SDK] 部分场景下群成员人数计算重复问题。
- [IM SDK] 搜索消息的关键字中带有单引号 `‘` 引起的 SQL 语句报错问题。
- [IM SDK] 修复数据上报模块偶现的崩溃问题。

## v4.3.0 Dev 2023-12-22

#### 新增特性

[IM SDK] 支持 [会话标记功能](/v4/android/conversation_mark.html)。
- `EMChatManager#asyncAddConversationMark`：[标记会话](/v4/android/conversation_mark.html#标记会话)。
- `EMChatManager#asyncRemoveConversationMark`：[取消标记会话](/v4/android/conversation_mark.html#取消标记会话)。
- `EMChatManager#asyncGetConversationsFromServerWithCursor`：[根据会话标记从服务器分页查询会话列表](/v4/android/conversation_mark.html#根据会话标记从服务器分页查询会话列表)。
- `EMConversation#marks`：[获取本地单个会话的所有标记](/v4/android/conversation_mark.html#获取本地单个会话的所有标记)。
- `onConversationEvent#CONVERSATION_MARK_UPDATE`：[多设备场景下的会话标记事件](/v4/android/multi_device.html#获取其他设备上的操作)。当前用户在一台登录设备上更新了会话标记，包括添加和移除会话标记，其他登录设备会收到该事件。

#### 优化

- [IM SDK] 移除 FPA 功能，重新编译 boringssl、cipherdb、libevent 库，减小 SDK 体积。
- [IM SDK] 单个日志文件大小由 2 MB 提升到 5 MB。
- [IM SDK] 优化附件类型消息发送时中的附件上传，支持分片上传。

## v4.2.1 Dev 2023-11-17

#### 新增特性

- [IM SDK] 新增[设置好友备注功能](/v4/android/user_relationship.html#设置好友备注)。
- [IM SDK] 新增 `asyncFetchAllContactsFromServer` 方法[从服务器一次性或分页获取好友列表](/v4/android/user_relationship.html#从服务器获取好友列表)，每个好友对象包含好友的用户 ID 和好友备注。
- [IM SDK] 新增 `fetchContactFromLocal` 方法[从本地获取单个好友的用户 ID 和好友备注](/v4/android/user_relationship.html#从本地获取好友列表)。
- [IM SDK] 新增 `asyncFetchAllContactsFromLocal` 方法[从本地分页获取好友列表](/v4/android/user_relationship.html#从本地获取好友列表)，每个好友对象包含好友的用户 ID 和好友备注。
- [IM SDK] 新增 `EMMessage#isBroadcast` 属性用于判断通过该消息是否为聊天室全局广播消息。可通过[调用 REST API 发送聊天室全局广播消息](/document/server-side/broadcast_to_chatrooms.html)。
- [IM SDK] 新增 `EMGroupManager#asyncGetJoinedGroupsCountFromServer` 方法用于[从服务器获取当前用户已加入的群组数量](/v4/android/group_manage.html#查询当前用户已加入的群组数量)。
- [IM SDK] 新增[错误码 706](/v4/android/error.html) `CHATROOM_OWNER_NOT_ALLOW_LEAVE`，表示聊天室所有者不允许离开聊天室。若初始化时，`EMOptions#allowChatroomOwnerLeave` 参数设置为 `false`，聊天室所有者调用 `leaveChatRoom` 方法离开聊天室时会提示该错误。
- [IM SDK] 新增 `EMOptions#setLoadEmptyConversations` 方法用于在初始化时配置获取会话列表时是否允许返回空会话。
- [IM SDK] [申请入群被拒绝的回调](/v4/android/group_manage.html#监听群组事件) `EMGroupChangeListener#onRequestToJoinDeclined` 中新增 `decliner` 和 `applicant` 参数表示申请者和拒绝者的用户 ID。
- [IM Demo] 好友详情页面可添加和修改好友备注。

#### 优化

- [IM SDK] 统一 Agora Token 和 EaseMob Token 登录方式： `EMClient#loginWithAgoraToken` 接口废弃，统一使用 `EMClient#loginWithToken` 接口。此外，新增 EaseMob Token 即将过期及已过期的回调，即 EaseMob Token 已过期或有效期过半时也返回 `EMConnectionListener#onTokenExpired` 和 `EMConnectionListener#onTokenWillExpire` 回调。
- [IM SDK] 优化发消息时重试的逻辑。
- [IM SDK] 移除网络请求时对 `NetworkOnMainThreadException` 异常的捕获。
- [IM SDK] 数据库升级逻辑优化。

#### 修复

- [IM SDK] 修复网络恢复时重连 2 次的问题。
- [IM SDK] 修复未登录时调用 `leaveChatroom` 方法返回的错误提示不准确。
- [IM CallKit] 一对一视频通话时对方未接听，发起方进入悬浮窗状态，悬浮窗未刷新。 
- [IM CallKit] 挂断音视频后，最小化 app，最近任务中窗口中仍然显示音视频页面。 
- [IM CallKit] 悬浮窗需要点击两次才响应。
- [IM CallKit] 多人音视频前，发起方静音，对方接听后看不到发起方的 UI 界面。

## v4.1.3 Dev 2023-9-25

#### 修复

- [IM SDK] 特殊场景下，SDK 退出后再登录会丢失聊天室监听事件问题。

## v4.1.2 Dev 2023-9-5

#### 优化

- [IM SDK] 适配 Android 14 Beta。
  - 适配以 Android 14 为目标平台时动态注册广播接收者必须设置 `RECEIVER_EXPORTED` 或者 `RECEIVER_NOT_EXPORTED` 的规定。

## v4.1.1 Dev 2023-8-3

#### 修复

[IM SDK] 修复编辑消息后，离线用户上线后拉取历史消息，消息体中缺乏 `from` 属性的问题。

## v4.1.0 Dev 2023-7-27（开发版）

#### 新增特性

- [IM SDK] 新增 [发送](/v4/android/message_send.html#发送合并消息) 和 [接收合并转发消息](/v4/android/message_receive.html#接收合并消息) 功能：
    - 新增合并消息类型 `EMMessage#Type#COMBINE`；
    - 新增消息体类 `EMCombineMessageBody`；
    - 新增 `EMMessage#createCombinedSendMessage` 方法用于创建合并消息；
    - 新增 `EMChatManager#downloadAndParseCombineMessage` 方法用于下载并解析合并消息。
- [IM SDK] 新增[消息编辑功能](/v4/android/message_modify.html)：
    - 新增 `EMChatManager#asyncModifyMessage` 方法，用于编辑消息；
    - 新增 `EMMessageListener#onMessageContentChanged` 回调。消息编辑后，接收方会收到该回调。
- [IM SDK] 新增[自定义设备的平台和名称功能](/v4/android/multi_device.html#设置登录设备的名称)：
    - 新增 `EMOptions#setCustomOSPlatform` 方法，设置自定义平台代号；
    - 新增 `EMOptions#getCustomOSPlatform` 方法，获取当前设备的自定义设备平台；
    - 新增 `EMOptions#setCustomDeviceName` 方法，设置当前设备自定义设备名称；
    - 新增 `EMOptions#getCustomDeviceName` 方法，获取当前设备自定义设备名称。
- [IM SDK] 新增 `EMConnectionListener#onLogout(int, String)` 回调，其中包含将当前设备踢下线的设备名称。<br/>
           作废 `EMConnectionListener#onLogout(int)` 回调。<br/>
- [IM SDK] 新增 `EMChatRoomManager#leaveChatRoom(String, EMCallBack)`，退出聊天室的成员会收到退出成功或失败的回调；
- [IM SDK] 新增以下方法支持用户 token：
    - `EMClient#getLoggedInDevicesFromServerWithToken`：获取指定账号下登录的在线设备列表；
    - `EMClient#kickDeviceWithToken`：将指定账号登录的指定设备踢下线；
    - `EMClient#kickAllDevicesWithToken`：将指定账号登录的所有设备都踢下线。
- [IM UIKit] 新增消息引用功能。
- [IM UIKit] 新增编辑消息功能。
- [IM APP] 新增消息中 URL 的预览功能。

#### 优化

- [IM SDK] 优化 `EMClient#addConnectionListener` 回调逻辑：设置监听时，只有在登录状态下，才会回调 `EMConnectionListener#onDisconnected` 方法；
- [IM SDK] 优化登录 IM 服务器时对不同优先级接入地址选择的逻辑。

#### 修复

- [IM SDK] 修复调用接口 `EMChatManager#deleteMessagesBeforeTimestamp` 和 `EMConversation#removeMessages(long,long)` 偶现崩溃的问题；
- [IM UIKit] 修复语音消息自动下载失败后点击语音图标无法再次下载的问题。

## v4.0.3 Dev 2023-6-19

#### 新增特性

- [IM SDK] 新增 `EMChatManager#asyncFetchConversationsFromServer` 方法实现[从服务器拉取会话](/v4/android/conversation_list.html#从服务器分页获取会话列表)，原接口标记为已废弃。
- [IM SDK] 新增置顶服务器会话的功能：
    - 新增 `EMChatManager#asyncPinConversation` 方法，实现[置顶或取消置顶服务器会话](/v4/android/conversation_pin.html#置顶-取消置顶会话)：
    - 新增 `EMChatManager#asyncFetchPinnedConversationsFromServer` 方法，实现[获取置顶的服务器会话](/v4/android/conversation_pin.html#获取服务端的置顶会话列表)。
- [IM SDK] 新增 `EMChatManager#getAllConversationsBySort` 方法实现[从本地获取排序后的会话列表](/v4/android/conversation_list.html#获取本地所有或筛选的会话)；
- [IM SDK] 新增在群组或聊天室中[发送定向消息](/v4/android/message_target.html)的功能；
- [IM SDK] 新增[荣耀推送](/v4/android/push/push_honor.html)。

#### 优化

- [IM SDK] 优化登录时若消息过多，从本地数据库加载会话太慢的问题；
- [IM SDK] 优化绑定及解绑推送设备的逻辑。

#### 修复

- [IM UIKit] 修复部分空指针问题。
- [IM UIKit] 修复部分场景下不展示自定义头像的问题。

## v4.0.2 Dev 2023-4-26

#### 新增特性

- [IM SDK] 新增 Reaction 回调操作类型。
- [IM SDK] 新增 `EMChatManager#asyncFetchHistoryMessages` 方法，实现[根据消息拉取参数配置类（`EMFetchMessageOption`）从服务器分页获取指定会话的历史消息](/v4/android/message_retrieve.html#从服务器获取指定会话的消息)。`EMFetchMessageOption` 类中包括起始时间戳、消息类型和消息发送方等参数。
- [IM SDK] 新增 `EMConversation#removeMessages` 重载方法，实现从本地数据库中删除指定时间段内的消息。
- [IM SDK] 新增[错误码 510 `MESSAGE_SIZE_LIMIT`](/v4/android/error.html)，发送消息时若消息体大小超过上限时提示错误。
- [IM SDK] 新增[错误码 8 `APP_ACTIVE_NUMBER_REACH_LIMITATION`](/v4/android/error.html)，应用程序的日活跃用户数量（DAU）或月活跃用户数量（MAU）达到上限时提示错误。

#### 优化

- [IM SDK] [聊天室详情更新回调 onSpecificationChanged](/v4/android/room_manage.html#监听聊天室事件) 返回更新的信息。
- [IM SDK] 优化 `searchMsgFromDB` 方法实现按关键字全局搜索消息支持搜索自定义消息。
- [IM SDK] 优化上传绑定推送证书的逻辑。
- [IM SDK] 优化自动登录时数据库加载的时机。
- [IM SDK] 优化日志回调逻辑。
- [IM Demo] 优化反诈骗 UI 样式。

#### 修复

- [IM SDK] 修复[获取群组详情](/v4/android/group_manage.html#获取群组详情)时，群组 ID 为空时发生崩溃的问题。
- [IM SDK] 修复某些场景下平台层缓存数据不更新的问题。
- [IM SDK] 修复部分场景下用户调用下载消息附件接口时，附件未下载到私有目录的问题。
- [IM SDK] 修复某些场景下消息已读状态不更新的问题。

## v4.0.1 Dev 2023-3-16

#### 新增特性

- [IM SDK] 新增 [群成员自定义属性功能](/v4/android/group_members.html#管理群成员的自定义属性)并增加[自定义属性更新事件](/v4/android/group_manage.html#监听群组事件)实现群成员设置和获取在群组中的昵称和头像等属性。
- [IM SDK] 新增 `EMMessage#deliverOnlineOnly` 和 `EMMessage#isDeliverOnlineOnly` 方法实现发消息只投递给在线用户。若开启了该功能，用户离线时消息不投递。
- [IM Demo] 新增群成员昵称修改与展示功能。

#### 优化

[IM SDK] 优化聊天室进入和退出实现，提升性能。

#### 修复

- [IM SDK] 修复发送视频消息设置首帧为空时崩溃的问题；
- [IM UIKit] 修复发送视频消息失败找不到视频文件的问题;
- [IM UIKit] 修复视频消息发送失败，点击消息进入下载视频消息页面的问题;
- [IM CallKit] 修复 RTC 升级到 4.1.0 后，视频呼叫时，被叫方切换到语音接听会出现加入频道失败的问题。

## v4.0.0 Dev 2023-2-6

#### 新增特性

[IM SDK] [新增 `EMChatManager#asyncFetchConversationsFromServer(int, int, EMValueCallBack)` 方法实现从服务端分页获取会话列表](/v4/android/conversation_list.html#从服务器分页获取会话列表)。

#### 优化

- [IM Demo] [优化登录方式，修改为手机号+验证码](/v4/android/demo.html)。
- [IM CallKit] 升级 RTC 版本至 4.1.0 版本。

#### 修复

- [IM SDK] 修复群共享文件上传和下载回调执行两次的问题。对于文件上传，废弃 `EMGroupManager#asyncUploadGroupSharedFile(String, String, EMCallBack)` 方法，使用 `EMGroupManager#asyncUploadGroupSharedFile(String, String, EMValueCallBack)` 方法替代。
- [IM SDK] 修复某些场景下调用单向删除服务端历史消息的方法 `EMConversation#removeMessagesFromServer` 导致崩溃的问题。
- [IM Demo] 修复部分内存泄漏问题。
- [IM CallKit] 修复部分音视频通话中的问题。

## v3.9.9 Dev 2022-11-29

#### 新增特性

[IM SDK] 新增[消息流量统计功能](/v4/android/message_traffic_statis.html#获取本地消息的流量统计信息)。

#### 修复

[IM SDK] 修复极端情况下 SDK 崩溃的问题。

## v3.9.8 Dev 2022-11-8

#### 新增特性

- [IM SDK] 新增[聊天室消息优先级](message_send.html#聊天室消息优先级与消息丢弃逻辑)。
- [IM SDK] 群组信息更新后的 `EMGroupChangeListener#onSpecificationChanged` 回调中添加更新后的群组信息。

#### 优化

- [IM Demo] 修改 `manifest` 中 `activity` 属性配置，在用户进行音视频通话时在最近任务管理器中显示当前应用。

- [IM SDK] 以下接口或事件名称进行了重命名：

| 原名称     | 新名称   | 描述 |
| :-------------- | :----- | :------- | 
| EMConversationListener#onCoversationUpdate  | EMConversationListener#onConversationUpdate   | 会话更新回调。| 
| EMChatManager#aysncRecallMessage | EMChatManager#asyncRecallMessage | 撤回消息。 | 
| EMContactManager#aysncAddContact | EMContactManager#asyncAddContact   | 添加好友。  | 
| EMContactManager#aysncDeleteContact   | EMContactManager#asyncDeleteContact   | 删除好友。   | 
| EMContactManager#aysncGetAllContactsFromServer  | EMContactManager#asyncGetAllContactsFromServer  | 从服务端获取好友列表。  | 
| EMContactManager#aysncAddUserToBlackList | EMContactManager#asyncAddUserToBlackList | 将好友加入黑名单。  | 
| EMContactManager#aysncRemoveUserFromBlackList | EMContactManager#asyncRemoveUserFromBlackList | 将好友移出用户列表。| 
| EMContactManager#aysncGetBlackListFromServer  | EMContactManager#asyncGetBlackListFromServer | 从服务端获取黑名单列表。   | 
| EMContactManager#aysncGetSelfIdsOnOtherPlatform  | EMContactManager#asyncGetSelfIdsOnOtherPlatform   | 获取当前用户账号的其他登录设备的 ID。  | 
| EMGroupManager#aysncMuteGroupMembers | EMGroupManager#asyncMuteGroupMembers  | 将群组成员添加到禁言列表。   | 

#### 修复

- [IM SDK] 修改 OPPO 推送导致 SDK 偶现 ANR 异常的问题。
- [IM CallKit] 修复发起语音通话时，若在对方接听前返回桌面，对方无法点击接听或挂断的问题。
- [IM UIKit] 修复部分机型拍照后的图片旋转问题。
- [IM SDK] 适配 Android 12，修复依赖环信即时通讯 IM SDK 的 APK 在 Android 12 版本的部分手机上第一次安装后打开时出现异常弹框的问题。
- [IM SDK] 修复某些场景下调用 `updateMessage` 方法导致的内存与数据库消息不一致问题。

## v3.9.7 Dev 2022-9-30

#### 新增特性

[IM SDK] 新增 `setAreaCode` 方法限制连接边缘节点的范围。

#### 优化

[IM SDK] 优化通信协议，减少数据量。

#### 修复

- [IM SDK] 修复数据统计不正确的问题。
- [IM SDK] 修复极少数场景下打印日志导致崩溃的问题。
- [IM SDK] 修复开启全链路加入（FPA）功能时导致崩溃的问题。
- [IM SDK] 修复聊天室自定义属性部分设置失败时，返回的错误码为字符串类型（修改为 Int 类型）的问题。

## v3.9.6.1 Dev 2022-9-21

#### 新增特性

新增 `getJoinedGroupsFromServer` 方法用于从服务器分页获取当前用户加入的群组。

#### 优化

- [IM SDK] 优化聊天室自定义属性更新的回调方法 `onAttributesUpdate`，返回修改成功的聊天室自定义属性的集合。
- [IM SDK] 优化聊天室自定义属性移除的回调方法 `onAttributesRemoved`，返回成功移除的聊天室自定义属性的 key 数组。
- [IMKit] 语音播放切换至媒体音量。

## v3.9.6 Dev 2022-9-16

#### 新增特性

- [IM SDK] 新增[聊天室自定义属性功能](room_attributes.html)。
- [IM SDK] 新增 `EMLogListener` 类，实现用户日志回调。

#### 优化

- [IM SDK] 优化获取漫游消息的性能。
- [Demo] Demo 注册采用手机验证方式。
- [IMKit/CallKit] 优化 `isMainProcess` 方法，调用时无需获取 `GET_TASKS` 权限。

#### 修复

- [IM SDK] 修复少数场景下，同步或拉取消息时消息量较大时收取失败的问题。
- [Demo] 修复部分 Demo bug。

## v3.9.5 2022-8-2

#### 新增特性:

- [IM SDK] 新增群组详情中群组禁用状态：[EMGroup#isDisabled()](https://sdkdocs.easemob.com/apidoc/android/chat3.0/classcom_1_1hyphenate_1_1chat_1_1_e_m_group.html#acd072d7fc16e6ff89110173979ed318b) 属性，该属性需要开发者在服务端设置；
- [IM SDK] 优化遇到连接问题时更新接入点的策略，增强可用性；
- [IM SDK] [发送前回调](/document/server-side/callback_presending.html)：发送失败时返回给 app 用户的错误描述中增加你自定义的错误信息（即 [响应体参数](/document/server-side/callback_presending.html#响应字段说明) code 信息）。
- [IM SDK] 在 [EMError](https://sdkdocs.easemob.com/apidoc/android/chat3.0/classcom_1_1hyphenate_1_1_e_m_error.html) 中新增错误码 1101：[EMError#PRESENCE_CANNOT_SUBSCRIBE_YOURSELF](https://sdkdocs.easemob.com/apidoc/android/chat3.0/classcom_1_1hyphenate_1_1_e_m_error.html#abc9130b164d5cccb3559585ec38e8e99)，用来提示用户不能订阅自己的在线状态。

#### 优化：

- [IM SDK] 优化登录过程，缩短登录时间；
- [IM SDK] 消息加密算法由 CBC 升级为 GCM；
- [IM SDK] SDK 的 Https 请求支持 TLS 1.3。

修复：

- [IM SDK] 修复 [EMConversation#getAllMessage](https://sdkdocs.easemob.com/apidoc/android/chat3.0/classcom_1_1hyphenate_1_1chat_1_1_e_m_conversation.html#a5482db46052c03f30de813e31ab607c1) 方法没有去重的问题；
- [IM SDK] 修复密码登录时偶现崩溃的问题。

## v3.9.4 2022-6-16

#### 新增特性:

- [IM SDK] 在 [EMMessage](https://sdkdocs.easemob.com/apidoc/android/chat3.0/classcom_1_1hyphenate_1_1chat_1_1_e_m_message.html#acda7d83054f842b5208496370a9decaa) 中添加 `isOnlineState` 字段，用来标记接收到的消息是否为离线消息。
- [IM SDK] 在 [EMError](https://sdkdocs.easemob.com/apidoc/android/chat3.0/classcom_1_1hyphenate_1_1_e_m_error.html#aa61ecbf9d24db24d0d852f6f631560f4) 类中添加错误码 509 `MESSAGE_CURRENT_LIMITING`，表示群聊消息已被限流。
- [IM SDK] 在 [EMPushManager](https://sdkdocs.easemob.com/apidoc/android/chat3.0/classcom_1_1hyphenate_1_1chat_1_1_e_m_push_manager.html#a3c49e8245c25954b2cc1a13e93b57e0f) 中新增 `bindDeviceToken` 方法，用于绑定设备 Token。

#### 优化：

- [IM SDK] 优化消息话题相关接口及属性；对比 3.9.3 版本，用 `EMChatThread` 替换 `EMChatThreadInfo`，`EMChatThreadEvent` 中用 `EMChatThread` 对象替换 Chat Thread 相关属性；
- [IM SDK] 群邀请回调 [EMGroupChangeListener#onInvitationReceived](https://sdkdocs.easemob.com/apidoc/android/chat3.0/interfacecom_1_1hyphenate_1_1_e_m_group_change_listener.html#ab3591c00dc3f5b4138fa57073cc29589) 中新增 群名称（groupName） 参数值；
- [IM SDK] 移除平台层 CBC 及 ECB 加密算法；
- [IM SDK] 升级网络链路库；
- [IM SDK] 支持发送设置附件地址为远程地址的消息。

#### 修复：

- [IM SDK] 修复获取 Reaction 对象时可能为空的问题；
- [IM SDK] 修复低版本手机加载数据库失败的问题。

## v3.9.3 2022-5-26

#### 新增特性:

- [IM SDK] 新增 [消息消息话题（Message Thread）](thread_message.html)功能；

#### 优化：

- [IM SDK] 优化网络链路，提升网络访问性能；
- [IM SDK] 优化[拉取漫游消息接口](message_retrieve.html)，增加指定拉取消息方向的参数。

## v3.9.2.1 2022-5-17

#### 新增特性:

- [IM SDK] 新增 [消息 Reaction](reaction.html) 功能，可以对消息进行不同的响应；
- [IM SDK] 新增 [举报 API](/v4/android/moderation.html) 用于内容审核。

#### 优化：

- [IM SDK] 优化获取服务器接入点 (dnsconfig) 的功能；
- [IM SDK] 优化数据上报功能；
- [IM SDK] 修改 libsqlcipher 的文件名，避免使用官方 AAR 时冲突；
- [IM SDK] EMMessage 类的 ext 属性增加 double、float 类型属性设置；
- [IM SDK] 依赖的 openssl 替换为 boringssl；
- [IM SDK] SDK 最低支持版本调整到 21(Android5.0)；
- [EaseCallKIt] 升级 Agora RTC SDK 版本到 3.6.2。

#### 修复：

- [IM SDK] 修复 Google Play 上架时报的加密算法问题；
- [IM SDK] 修复 Translation API 失效的问题。

## v3.9.1.1 2022-4-27

#### 修复

- [IM SDK] 修复偶发的拉取历史消息不能正常显示的问题。

## v3.9.1 2022-4-19

:::tip
仅 V3.9.1 及以下版本支持私有化部署。
:::

#### 新增特性

- [IM SDK] 增加 [用户在线状态 (Presence) 订阅功能](presence.html)；

#### 优化

- [IM SDK] 缩短发送消息超时时间。
- [IM SDK] DNS 服务器地址列表支持优先级设置，HTTP 和 TCP 请求重试时按 DNS 服务器地址的优先级发送请求，提升请求成功率。
- [IM SDK] IM SDK 所依赖的 OPPO 推送（版本 2.1.0 更新到 版本 3.0.0）和 vivo 推送（版本 2.3.1 更新到 版本 3.0.0.4_484）的 SDK 版本升级。

#### 修复

- [IM SDK] 修复 PendingIntent 问题，移除 IM 在 Google Play 上架时的警告。

## v3.9.0 2022-2-22

#### 新增特性

- [IM SDK] [EaseIMKIt] 增加 [单向删除服务端会话 API](https://sdkdocs.easemob.com/apidoc/android/chat3.0/classcom_1_1hyphenate_1_1chat_1_1_e_m_chat_manager.html#a345e81b9caf2658c8796855fe63fe752)；
- [IM SDK] Push 平台增加推送支持扩展字段获取、后续动作、角标设置、透传消息等功能，见 [Android 推送集成](/value-added/push/push_integration_process_android.html)；
- [IM SDK] 增加非好友不能发送消息错误码 [221 USER_NOT_ON_ROSTER]；
- [IM SDK] [EaseIMKIt] 增加通过 REST 接口撤回消息功能。

#### 优化

- [IM SDK] 减少弱网时发送消息的等待时间。

#### 修复

- [IM SDK] 修复消息发送重试被连接成功事件中断；
- [IM SDK] 修复内存泄漏问题；
- [IM SDK] 修复因时间统计为负数导致崩溃问题。

## v3.8.9.1 2021-12-30

#### 修复

- [IM SDK] 增加极端情况下打开数据库失败时重建数据库的策略。

## v3.8.9 2021-12-27

#### 新增

- [IM SDK] 增加翻译功能 API；
- [IM SDK] 位置消息增加建筑物名称字段；
- [IM SDK] 增加按照时间删除消息的 API；
- [IM SDK] 增加获取会话中消息总数的 API；

#### 修复

- [IM SDK] 修复部分 crash 的问题；
- [IM SDK] 修复数据库加密的 bug。

## v3.8.8 2021-12-06

#### 新增

- [IM SDK] 增加获取登录状态的 API。

#### 更新

- [IM SDK] 更新部分函数命名与注释；
- [IM SDK] 优化推送 token 的更新逻辑，降低对服务器的请求次数；
- [IM SDK] 优化登录速度；
- [IM SDK] 优化群组消息在 token 过期时的处理逻辑；
- [IM SDK] EMOptions 中默认使用 HTTPS only。

#### 修复

- [IM SDK] 修复拉取历史漫游消息不全的 bug；
- [IM SDK] 对荣耀手机推送的支持；
- [IM SDK] 部分场景下的 crash 问题；
- [EaseIMKIt] 修复部分场景下消息未读状态显示 bug；
- [EaseIMKIt] 低版本设备部分场景下的 crash 问题。
- [EaseIM App] 退出登录时用户信息未完全清除的 bug。

**`请注意：`** **此版本有偶发不能正常打开数据库的问题，请使用 3.8.9.1 版本。**

## v3.8.7 2021-10-22

#### 新增

- 使用 token 登录时，在 token 过期时回调给上层 app；

#### 修改

- 修复部分场景下传输加密的问题。

## v3.8.6.1 2021-10-12

#### 新功能

- [IM SDK] 增强本地存储数据的安全性；
- [IM SDK] 增强传输数据的安全性；
- [IM SDK] 增加用户被全局禁言时发消息会提示单独的错误码；

#### 更新

- [EaseIMKIt] 聊天页面语音消息按钮事件移到 APP 层；
- [IM SDK] 检查发送 ReadAck 时 to 是否为空；

#### 修复

- [IM SDK] 修复 WAKE_LOCK 权限导致应用 crash 问题；
- [IM SDK] 删除自定义证书异常打印；
- [EaseIMKIt] 修复一般会话列表接收到位置信息后未显示用户昵称问题。

**`请注意：`**

1. **从 3.8.6.1 开始我们采用 Dev 和 Stable 版本并行的方式，用户可以根据需求选择使用的版本。**
   稳定版（Stable）：基于开发版本，提供稳定的功能，持续修复 Bug，可用于发布应用。
   开发版（Dev）：最新版本，体现最新的功能和特性，不定期发布版本，可用于体验。
2. **`V3.8.6.1 Dev 仅支持 HTTPS。`如您的项目（Appkey）配置的是 HTTP，请勿升级该版本，否则会导致 HTTP 用户无法正常登录；如不升级该版本则不受任何影响。**

## v3.8.5 2021-09-10

#### 新功能

- [IM SDK] 对用户日志加强了安全保护。

#### 更新

- [IM SDK] 设备 ID 使用随机生成的方式。
- [IM SDK] 移除对 FCM 11.4.0 版本的依赖，将 FCM 的逻辑移到应用层。
- [IM SDK] 如果设置了 EMOptions#setAutoTransferMessageAttachments(false)，SDK 发送消息时不再检查附件是否存在。
- [EaseIMKit] 在 EaseChatFragment 中暴露消息发送成功的回调 onChatSuccess。
- [EaseIM] 将 FCM 逻辑移到应用层，并升级 FCM Messaging 到 22.0.0 版本，[FCM 集成详见](/v4/android/push/push_fcm.html#步骤四-fcm-推送集成)。

#### 修复

- [IM SDK] 修复 SDK 某些场景下数据库损坏导致崩溃的问题。
- [EaseIMKit] 修复通讯录首字母识别不准确的问题。
- [EaseIMKit] 移除百度地图 so 文件。
- [EaseCallKit] 修复设置 Agora appId 无效的问题。
- [EaseCallKit] 修复部分场景下 user ID 为空导致崩溃的问题。
- [EaseCallKit] 修复在 Android 11 手机上，在音视频界面切到后台，音视频中断的问题。

## v3.8.4 2021-08-03

#### 新功能

- [IM SDK] 新增单聊 1v1 免打扰功能；

#### 更新

- [EaseIM App] 增加单聊 1v1 免打扰开关；
- [IM SDK] EMCmdMessageBody#getParams 方法增加已废弃注解；
- [IM SDK] 更新 API 注释；
- [IM SDK] 去除收集不必要的设备信息；
- [IM SDK] 增加垃圾消息被拦截的错误码；

#### 修复

- [IM SDK] 修复 APP 运行在前台或者后台判断错误问题；
- [EaseIM App] 修复置顶会话在新消息到达时未置顶的问题；
- [EaseIM App] 修复未添加好友在好友列表显示问题；
- [EaseIMKIt] 修复文本支持超链接时长按事件失效问题。

## v3.8.3 2021-07-09

#### 更新

- [IM SDK] 在 EMClient 中增加了对一些方法的保护；
- [IM SDK] 移除 SDK 中获取定位的相关逻辑；
- [IM SDK] 移除 SDK 中 AndroidManifest 的权限声明；

#### 修复

- [EaseIMKIt] 修复某些场景下导致发送失败图标和已读标志重叠的问题；
- [EaseIMKIt] 修复某些场景下长按聊天条目崩溃的问题；
- [EaseIMKIt] 修复好友列表不设置头部布局展示空布局的问题；
- [EaseIMKIt] 修复接收的图片或者视频封面没有设置宽高导致崩溃的问题；
- [EaseIM] 修复管理员将群成员加入到黑名单后无法再添加好友的问题；
- [EaseIM] 修复不能在群组和聊天室发送名片的问题；
- [EaseIM] 修复了会话列表中不展示群名称的问题；

## v3.8.2 2021-06-05

#### 新功能：

- [IM SDK] 新增增加异常事件上报功能, 需要开启，默认不会上报；
- [IM SDK] 新增增加针对发送前回调拦截的消息的错误码；
- [IM SDK] 新增支持多种不同应用(相同 Appkey)使用不同的消息过滤规则；

#### 修复：

- [IM SDK] 新增会话列表添加 localpath，确保拉取会话列表语音/视频/图片可以下载;
- [IM SDK] 新增修复个别场景下长时间在前台可能会离线的 bug；
- [IM SDK] 新增修复附件中含有 % 时上传失败的问题；
- [IM SDK] 新增使用登录 API 时，对于用户已登录增加描述信息（区分当前登录用户）；
- [CallKit] 增加与小程序互通功能和显示用户头像昵称；

## v3.8.1 2021-04-13

#### 新功能：

- [IM SDK] 新增设置、获取用户属性的接口，集成参见：[用户属性](userprofile.html)；
- [EaseIM App] 新增用户资料（头像、昵称等）的存储、显示;
- [EaseIM App] 新增用户名片消息的发送与展示（使用自定义消息实现）;

#### 修复：

- [EaseIMKIt] 修复发送多条带附件的消息时会发送重复的问题;
- [EaseIMKIt] 修复注册聊天类型时排序问题造成的展示问题;
- [EaseIMKIt] 提供发送消息前设置消息属性的接口(OnAddMsgAttrsBeforeSendEvent);
- [EaseIMKIt] 修复设置聊天页面条目的头像会被默认头像遮挡的问题；
- [EaseIMKIt] 优化上传文件的逻辑，修复部分场景无法上传文件的问题(EaseFileUtils);
- [IM SDK] 修复上传文件消息时没有设置文件长度的问题;
- [IM SDK] 修复 SDK 3.5.3 后数据库从 2.0 迁移到 3.0 后加载会话列表消息不全的问题;

#### 更新(2021-05-08)：

- [EaseCallkit] 修改加入声网频道的方式，改为使用数字 uid 加入，增加与小程序的互通，`与之前版本不互通`，参见[EaseCallKit 使用指南](/callkit/v5/android/easecallkit.html);

```
**重大变动：**
```

远程仓库统一由 JCenter 迁移到 `MavenCentral`，依赖库的域名由 “com.hyphenate” 修改为 `“io.hyphenate”`，详见 [Android SDK 介绍及导入](/v4/android/integration.html)。

## v3.8.0 2021-02-27

新功能：

- [EaseCallkit] 发布 EaseCallKit，通话部分模块化为 EaseCallKit；
- [IM SDK] 增加群组成员批量操作的 API；
- [IM SDK] 增加 getContactsFromLocal() 方法；

#### 更新：

- [IM SDK] 3.8.0 及以后版本 SDK 更新名为 com.hyphenate:hyphenate-chat:x.x.x, 只发布 IM 功能，移除环信音视频功能；
- [EaseIM App] 环信 app 依赖声网音视频功能;

#### 修复：

- [IM SDK] 修复极端情况用户名为空时请求 token 的的问题；
- [IM SDK] 在 EMGroup 和 EMChatRoom 中增加 PermissionType 属性用以判断角色；
- [IM SDK] 修复发送文件消息时没有设置文件长度的问题；
- [EaseIMKit] 修复会话列表页面删除所有数据后，不展示空布局的问题；

#### 注意

- **为提供更好的服务，从 3.8.0 开始 SDK 中不再提供音视频功能，而是在 EaseCallKit 中基于声网的 SDK 给出了音视频功能的参考实现。该方案呼叫功能不能与之前版本之间互通，请根据情况选择使用新方案或者继续使用之前的版本**
- EaseCallKit 除了可以远程库外，也公布了源码，详情请见：[EaseCallKit 使用指南](/callkit/v5/android/easecallkit.html);

## v3.7.6 2021-09-17

#### 修复：

- [IM SDK] 移除 SDK 中获取定位的相关逻辑；
- [IM SDK] 移除 SDK 中 Android Manifest 的权限声明；
- [IM SDK] 去除收集不必要的设备信息；
- [IM SDK] 修复音视频偶现空指针的 bug。

## v3.7.5 2021-06-05

修复：

- [IM SDK] 修复个别场景下长时间在前台可能会离线的 bug；

`**注意：**`此版本只能从 `MavenCentral` 拉取，依赖库的域名由 “com.hyphenate” 修改为`“io.hyphenate”`，详见 [Android SDK 介绍及导入](/v4/android/integration.html)。

## v3.7.4 2021-02-04

新功能：

- [IM SDK] 增加针对会话的 read ack 接口；
- [IM SDK] 增加拉取会话列表的接口；
- [IM SDK] 增加搜索自定义消息（消息类型为 CUSTOM）的接口；

更新：

- [EaseIMKit] EaseChatLayout 提供拦截按压录音按钮的方法（OnChatRecordTouchListener）；
- [EaseIMKit] 增加发送消息前设置消息属性（比如设置 ext）的接口（OnAddMsgAttrsBeforeSendEvent）；
- [EaseIMKit] 增加发送会话已读回执的逻辑，减少发送消息回执（read ack）的次数；
- [EaseIM App] 增加从服务器获取会话列表的逻辑（需申请开通）；

修复：

- [IM SDK] 修复部分 HTTP 重复请求的问题；
- [IM SDK] 移除获取设备 IMEI 信息相关逻辑；
- [EaseIMKit] 修复动图不发送已读回执（read ack）的问题;
- [EaseIMKit] 修复群组会话页面不显示昵称（或者环信 ID）的问题；
- [EaseIMKit] 修复开启漫游后，获取的历史消息不上屏的问题；
- [EaseIMKit] 修复聊天页面拦截消息长按事件后，复制功能被拦截的问题；
- [EaseIMKit] 修复聊天页面“正在输入”状态无法消失的问题；
- [EaseIM App] 修复首次安装应用登录后偶现不展示群名称的问题；
- [EaseIM App] 修复群主在群组聊天中 @成员 crash 的问题；
- [EaseIM App] 修复删除会话后，主页会话 tab 未读数未更新的问题；
- [EaseIM App] 修复设置群组消息免打扰接收不到群消息的问题；
- [EaseIM App] 修复通过 ID 搜索公开群 crash 的问题；

## v3.7.3 2020-12-31

#### 新功能：

- [EaseIMKit] EaseUI 的升级版 EaseIMKit 正式发布远程依赖库了，版本号与 IM SDK 一致，详情请见：[EaseIMKit 使用指南](/uikit/chatuikit/v4/android/ui_historic.html)；

#### 更新：

- [IM SDK] 提升 Android 音视频通话时音频的比特率（bitrate），提高声音质量；

#### 修复：

- [IM SDK] 修复特殊情况下传输加密引发的 crash 问题；
- [IM SDK] 修复部分 Android 安全问题，移除不必要的 app monitor 保活；
- [IM SDK] 修复调用 updateMessage API 时无法更新消息 body 的问题；
- [IM SDK] 修复 Android Q 版本以上手机发送图片消息时无法正确获取文件名的问题；
- [IM SDK] 修复删除本地消息后，调用 ackMessageRead（发送已读回执）API 失败的问题；

**注意：**

1. EaseIMKit 除了可以远程库外，也公布了源码，详情请见：[EaseIMKit 使用指南](/uikit/chatuikit/v4/android/ui_historic.html)；
2. 新版 App（EaseIM App）采用了新的 Appkey，不可用之前的账号进行登录，需要重新进行注册。

## v3.7.2 2020-10-30

- 处理相同 ID 在其他设备上发出的 read ack，实现已读状态在多个设备上的同步；
- 修复对于使用网线设备的网络连接判断不准确的 bug；
- 改进加入聊天室，群组的速度，减少请求服务器次数；
- 注册用户名超过 64 位时返回错误码： USER_NAME_TOO_LONG;
- 修复群组公告长度判断的问题；
- 修复清晰度优先 1v1 作为被叫时不生效的 bug;
- 修复外部输入数据时本地预览不能正常显示的 bug;
- 修复极端情况下消息回调报错的问题;
- 修复偶现的 ExecutorService 空指针问题;
- 修改添加群成员，邀请文案描述只能是 “welcome” 的问题；
- 修复 setHostnameVerifier 的安全隐患；
- 修复 Android API 21 以下（不包括 21）delete 请求出现异常的问题；
- 对 Emclient 中的 getCurrentUser 方法增加同步锁，修复偶现的 crash 问题。

## v3.7.1 2020-08-27

#### 新功能：

- RTC 增加设置质量优先的 API；
- RTC 增加设置获取集群代理的 URL 的 API；
- 增加显示推送详情的 API；

#### 更新：

- 升级 OPPO 推送 SDK 升级到 2.1.0 版本;
- 修改更新推送昵称的 API；

#### 修复：

- 修复发送原图，接收方获取不到图片宽高的问题。

## v3.7.0 2020-07-29

#### 新功能：

- 实现 RTC 质量监控，上报 RTC 质量数据；
- 增加纯音频推流功能,可设置音频参数；
- 增加多人推流到 CDN 接口的 API；
- 增加推流到 CDN 自定义录制接口的 API；
- 增加退出聊天室时是否保留会话的 API；
- 增加设置心跳间隔的 API；
- Demo 中把 1v1 呼叫时的推送选项默认打开；
- 增加 1V1 语音 视频通话浮窗小窗口；
- 增加网络等异常无视频 音频数据，无数据回调接口；
- 增加发送接收音视频首帧数据的回调；

#### 修复：

- 修复构造图片消息时 localpath 为空时的 bug；
- 修复发送图片消息可能会删除原图的 bug。

## v3.6.9.1 2020-06-29

#### 修复：

- 修复设置 REST Server 端口设置失效的问题。

## v3.6.9 2020-06-23

新功能：

- 增加白板开启关闭交互的 API；
- 增加创建白板时的参数开启关闭交互；
- 增加共享桌面流的限制；
- 增加发布桌面流失败的回调；

修复：

- 修复本地预览模糊；
- 修复本地横屏时候，对端显示不正常的问题；
- 修复视频通话断开连接时 无法切换本地摄像头的问题；
- 修复华为 p20 pro 手机退出会议后，Demo 直接返回到桌面的问题；

## v3.6.8 2020-06-09

新功能：

- 支持附件下载重定向；
- 支持图片检测违规抛出单独的异常；

更新：

- 适配 AndroidQ(支持上传附件通过 Uri，具体用法请参考[发送消息](/v4/android/message_send.html))；
- 移除 apache jar 包；

修复：

- 修复群组发起音视频会议无法邀请管理员的问题；

**注意：配合 SDK 适配 AndroidQ，EaseUi 库进行了相应的适配。如果 SDK 升级到此版本之后，需要对依赖的 EaseUi 库进行更新。**

## v3.6.7 2020-05-15

新功能：

- 支持集群代理功能；
- SDK 实现上下麦 api；
- SDK 实现静音管理功能；
- SDK 支持推流 CDN 功能；
- SDK 支持推流 CDN 更新布局功能；
- 外部输入视频支持 NV12 格式；
- demo 中音视频会议只使用普通模式；

更新：

- 修复视频最小码率不起作用的问题；
- 修复了 Android 和 iOS 1V1 视频，安卓切换大小屏时候，对端显示镜像的问题；
- 升级 OPPO 推送 SDK 到 2.0.2 版本。manifest 等配置参见：消息推送 → 第三方推送集成 →OPPO 推送集成；
- 兼容 AndroidQ 版本。

## v3.6.6 2020-04-09

新功能：

- 音视频会议增加踢人 api；
- 音视频会议增加管理员转移 api 和回调；
- 加入房间时支持设置最大主播人数，nickname 和扩展。
- 提高默认分辨率为 480p；
- 支持 x86_64 位 so 文件

更新：

- 修复 1v1 横屏时显示本地图像倒立的问题；
- 修复 3.6.5 版本中安卓视频会议和小程序互通问题。
- 修复连续两次调用 unpublish()接口时 crash 的问题；

## v3.6.5 2020-03-13

新功能：

- 支持群组聊天室白名单管理，全员禁言功能；
- 支持用户自定义消息类型；
- 增加创建白板和加入白板的 api；
- 增加视频会议 joinRoom 的 api；
- 添加对于对于加入音视频会议密码错误，或者主播已经满的错误提示；
- 启用 DTX 功能，用户在静音时节约流量；

更新：

- 修复 live 模式下只发布音频流时其他人无法收到声音的 bug；
- 修复视频 fill 模式拉伸显示导致画面不正常的问题；

**注意：该版本视频会议会有小程序端无法看到图像的 bug，建议有互通需要的尽快升级最新版本。**

## v3.6.4 2020-02-12

新功能：

- 支持设置视频流水印；
- 创建会议 api，增加参数支持小程序，默认为不支持；

更新：

- 修复加入音视频会议时与小程序互通的 bug；
- 解决通话时手机选择 90 度，本地 view 显示图像为倒立的问题；
- 修复下麦时 crash 的问题；

## v3.6.3 2020-01-03

新功能：

- 支持外部输入音频 api；
- 支持设置私有部署的 RTC 服务器 api；

更新：

- 降低长连接超时时间；
- 修复多端同步消息和已读回执时极端场景下已读回执不回调的问题

## v3.6.2 2019-11-13

新功能：

- 添加群组回执功能接口（增值服务，需要联系商务开通）
- 添加远端音视频无数据时的提醒回调

更新：

- 支持 H264 软编解码，提高音视频通话的兼容性；
- 私有部署且未启用 dns 时，不尝试取服务器列表；
- 添加音视频功能的一些关键 log，方便排查问题；

修复：

- 修复特定场景下密钥信息未正确保存的问题；
- 修复网络变化时重连的 bug；
- 修复某些场景下码率限制未生效的 bug；

## v3.6.1 2019-07-20

新功能：

- 添加主播自己下麦的接口
- 添加本地消息全局搜索的接口
- 添加 mute 远端流的接口

更新：

- 改进 SDK 中加载动态库的方式
- 去除不需要的 libsqlcipher.so 减少 SDK 大小
- 升级 Easeui 中 glide 库到 4.x 版本

修复：

- 修复通话状态回调不准确的问题
- 修复 App 从后台回到前台时，部分设备上重建连接慢的问题
- 修复音视频通话过程中某些场景下 setRotation()不起作用的问题
- 修复上传的文件大小超过限制提示慢问题

## v3.6.0.1 2019-06-21

修复：

- 修复通过 gradle 加载完整版 SDK 时，部分情况下发起多人会议失败的问题；

## v3.6.0 2019-05-28

新功能：

- 增加会议属性功能，可以方便使用音视频会议实现特定的一些场景，具体可以参见语聊 demo；
- 增加语音会议伴音功能，具体可以参见语聊 demo；
- 在附件过大时返回相应的错误码，在附件过期或不存在时，返回相应的错误码；
- 发起通话和创建会议时添加参数，是否开启服务端的录制和录制时是否合并流，通过录制 id 可以在服务器端查询；
- 支持自定义图片消息缩略图的大小；

更新：

- 升级音视频引擎，优化噪声消除，改进性能，减少建立通话的时间等；
- 从 3.6.0 版本中暂时移除了端上的录制功能，移动端可通过 SDK 参数配置每个通话是否在服务器上录制，Web 端如果也需要录制则需联系商务打开全端录制功能，该功能开启后优先级将高于 SDK 参数配置；
- 优化批量消息保存方法，在批量保存后再给服务器确认消息，修复极端场景下消息未正确保存的问题；
- 发起通话和创建会议时如果音视频服务未开通或者欠费，会返回相应的错误码；
- 修改一对一视频中自定义本地视频数据接口;

修复：

- 修复保存消息时消息数没有正确增加的问题；

## v3.5.6 2019-05-16

- 修复接收消息存储过程中发生异常，导致消息不能正常存储的 bug。
- 使用 gradle 添加依赖时，请使用：api 'com.hyphenate:hyphenate-sdk:3.5.6.1'

## v3.5.5 2019-04-24

- 新增 EMStreamParam#setUsingExternalSource(boolean)接口,用于支持音视频会议模式下的 EMConferenceManager#inputExternalVideoData()接口的使用;
- 修复 chrome 72+ 与 Android 设备 1v1 呼叫不通的问题;
- 修复 SDK 中三方推送使用可能崩溃的问题;
- 修复 Demo 层的一些 bug；

## v3.5.4 2019-03-26

新功能：

- 支持 Oppo、Vivo、魅族推送，详情请见[第三方推送集成](/v4/android/push/push_overview.html)文档；

优化：

- 优化三方推送的集成使用接口，详情请见[第三方推送集成](/v4/android/push/push_overview.html)文档；
- 优化一些错误码返回值，错误原因更加具体；

修复：

- 修复个别情况下音视频通话接通失败的问题；
- Demo 层的一些 bug；

**注意：**

- 针对 oppo 推送，我们把 Demo 包名替换为了：com.hyphenate.chatuidemo.push。如果在环信 Demo 上测试 Oppo 推送，请自行修改 Demo 包名。

- `V3.5.4，在华为手机注册推送的时候会出现异常，该 Bug 在V3.5.5及之后的版本中已修复，这里建议未集成的用户或者已是V3.5.4的用户升级到更高的 SDK 版本。`

## v3.5.3 2019-01-18

修复：

- 某些情况下使用含大写字母的 id 发消息失败的问题；
- debug log 不能关闭的问题；
- 退出登录时仍然可以取到当前用户 id 的问题；
- 某些场景下第二次加入音视频会议失败的问题；
- 共享网络下不能拨打音视频通话的问题；
- 自己给自己发送消息不能加载会话的问题；
- Demo 从设置中设置视频通话分辨率无效的问题;

优化：

- sqlite 升级至 3.26.0
- 完善音视频通话逻辑，提高音视频呼叫接通率
- 适配 android 9.0

```
目前，环信IM SDK和Demo已经全部适配至9.0，编译环境配置如下：
 - Android Studio version: 3.2.1
 - project-level/build.gradle version config:
   buildscript {
    ext.kotlin_version = '1.2.71'
    repositories {
        jcenter()
        maven {
            url 'https://maven.google.com/'
            name 'Google'
        }
    }
    dependencies {
        classpath 'com.android.tools.build:gradle:3.2.1'
    }
   }
 - module-level/build.gradle version config:
   android {
    compileSdkVersion 28
    buildToolsVersion '28.0.3'
    defaultConfig {
        minSdkVersion 16
        targetSdkVersion 28
    }
   }
 - gradle version (path: project-dir/gradle/wrapper/gradle-wrapper.properties):
   distributionUrl=https\://services.gradle.org/distributions/gradle-4.6-all.zip
 - Android Support-Library 相关:
   'com.android.support:design:28.0.0-alpha1'

 Tips：版本的更新会从Google相关网站下载相应版本的编译工具，可能需要科学上网哦
```

## v3.5.2 2018-11-02

新功能：

- 移除 IM SDK3.2.0 及以前 deprecated 的方法。

```
api 变动如下, '-'代表deprecated api，'+'代表可替换的api

-  public int EMChatRoom#getAffiliationsCount();
+  public int EMChatRoom#getMemberCount();

-  public int EMGroup#getAffiliationsCount();
+  public int EMGroup#getMemberCount();

-  public void EMContact#setNick(String nick);
+  public void EMContact#setNickname(String nick);

-  public String EMContact#getNick();
+  public String EMContact#getNickname();
```

- 添加 EMCallSurfaceView#setCoverImage(Bitmap bitmap)接口，在通过 EMConferenceManager#updateLocalSurfaceView(EMCallSurfaceView)或者 EMConferenceManager#updateRemoteSurfaceView(String, EMCallSurfaceView)设置该 EMCallSurfaceView 时，该 view 会在 stream 到来前显示该 Bitmap。

修复：

- 音视频通话后可能导致内存泄露的 bug；
- 自动登录时无网络，导致获取自己在其他设备登录的 id 包含自己的 bug；
- 个别情况下，连接失败时更新服务器列表的 bug;
- 32 位设备上 EMMessage#setLocalTime(long serverTime)设置后获取为负数的 bug；

## v3.5.1 2018-09-13

新功能：

- 多人实时音视频添加动态修改最大视频码率接口 EMConferenceManager#updateVideoMaxKbps(int maxKbps)
- 1v1 实时音视频单独录制音频的功能 EMVideoCallHelper#startAudioRecord(String dirPath) 和 EMVideoCallHelper#stopAudioRecord()

修复：

- Fix：Demo 中实时音视频中接听普通电话的问题

优化：

- 屏幕共享性能

## v3.5.0 2018-08-13

新功能：

- 为满足不同场景需求，3.5.0 版本开始将实时音视频会议划分了不同的类型，不同类型对应了不同场景，使你能够轻松地将实时音视频功能集成到你的应用或者网站中。类型如下：

```
   1. Communication：普通通信会议，最多支持参会者6人，会议里的每个参会者都可以自由说话和发布视频，该会议类型在服务器不做语音的再编码，音质最好，适用于远程医疗，在线客服等场景；
   2. Large Communication：大型通信会议，最多参会者30人，会议里的每个参会者都可以自由说话，最多支持6个人发布视频，该会议模式在服务器做混音处理，支持更多的人说话，适用于大型会议等场景；
   3. Live：互动视频会议，会议里支持最多6个主播和600个观众，观众可以通过连麦与主播互动，该会议类型适用于在线教育，互动直播等场景。
```

## v3.4.3 2018-07-17

1. 解决 Android 7.0 以上设备聊天中选择扩展功能中的'拍照'崩溃的问题
2. 增加'只投递在线用户'消息属性，以节约消息量，目前只支持 CMD 类型消息。通过`EMCmdMessageBody#deliverOnlineOnly(true)`接口设置该属性

## v3.4.2 2018-06-19

新功能：

1. 多人会议增加 joinConferenceWithTicket(); 接口
2. 通过消息邀请参加会议；
3. Android 8 适配

修复：

1. 修复移动端与 chrome 端视频通话时不显示视频画面的 bug；
2. 解决极端情况下 Android 通话挂断崩溃的问题

优化：

1. 音视频会议实现新的 UI；
2. 优化设备同时有 FCM 和华为推送时的逻辑，使用`EMOption#setUseFCM()`接口

**EMOption#setUseFCM() 接口可以设置是否启用谷歌推送，无需再通过后台配置。默认为 true，即如果用户手机上有 google play service 且配置了 FCM number 则优先使用 FCM 推送，如果仅有国内用户，建议关闭该选项，详细可参考 demo 实现**

**请注意：为提供高质量且一致的音视频体验，从 3.4.1 版本开始，1v1 通话不再与 3.1.5 及以前版本兼容，请及时升级。**

## v3.4.1 2018-05-11

SDK:

1. 修复安卓中会话消息未读数显示不准确的问题；
2. 修复华为推送自动登录情况下有时不可用的问题；
3. 修复 app 第一次安装运行,初始化过程有可能报 nullpointer 的问题；
4. 尝试解决 sendDeviceToServer()方法 crash 的问题；
5. 实现音视频弱网检测提示功能；
6. 实现加群时填写验证消息功能；
7. 提供聊天室断线时被踢出聊天室的提醒；
8. 优化 1v1 通话；

EaseUI:

1. 更新消息发送逻辑,用于解决发送消息出现重复,顺序颠倒等问题.

**请注意：为提供高质量且一致的音视频体验，从 3.4.1 版本开始，1v1 通话不再与 3.1.5 及以前版本兼容，请及时升级。**

## v3.4.0.1 2018-04-13

新功能：

1. 将华为推送的集成从 sdk 中转移到应用层，SDK 提供上传华为推送 token 的接口供用户调用，方便华为推送升级时用户自行升级 [3.4.0.1 华为推送修改文档](/v4/android/push/push_huawei.html#步骤三-集成华为推送-sdk)

## v3.4.0 2018-04-04

新功能：

1. 增加是否使用 FCM 推送的接口 通过`EMOptions`的`setUserFCM()`方法设置
2. 添加语音会议功能 多人音视频会议（历史文档已下线）

修复：

1. 修复华为推送覆盖安装时无法收到推送的 bug
2. 修复下载附件时不更新 token 的 bug

## v3.3.9 2018-02-11

1. Demo 层实现群组消息已读功能（发送方在 EMMessage.ext 中自定义字段用以表示是否需要已读回执，接收方用 CMD 消息实现已读回执）
2. 精简 Demo 实现，demo 中移除红包功能;
3. 优化重连逻辑,解决用户迁移和服务器受攻击后部分用户连接服务超时的问题;
4. 修复获取会话中消息数量接口(EMConversation#getAllMsgCount())不准确的 bug;
5. 修复弱网环境下,连续发送多个带附件消息的同时从数据库中加载更多历史消息导致消息重复展示的 bug;
6. 适配部分'1+'手机 SharedPreferences#Editor#apply()方法无效的问题;

## v3.3.8 2018-01-24

1. 添加服务诊断接口
2. 添加设置音频码率接口
3. 优化重连逻辑，减少重连次数
4. 添加社区版 SDK 注册用户，创建群组\聊天室达到数量限制的提示

## v3.3.7 2017-11-30

修复：

1. 修复使用华为推送时注册华为推送 token 空指针问题
2. 修复更新聊天室公告时，其他聊天室成员收到回调崩溃问题
3. 修复保存和插入消息时间戳和本地已存在消息的时间戳不同时，导致内存出现重复消息的问题
4. 消息时间戳相同时导致消息不能正确加载
5. 离线消息在某些情况下会导致 cmd 与普通消息顺序不一致

## v3.3.6 2017-11-03

新功能：

1. 新增 API 请查看3.3.6 API 变化（历史文档已下线）
2. 使用外接音频输入源进行音视频通话时，设置音频源
3. 提供是否自己处理附件的上传和下载设置项
4. 提供是否自动下载附件类消息附件设置项（缩略图，语音文件）
5. 多人音视频会议功能，详细参考集成文档 多人音视频会议（历史文档已下线）

优化：

1. 更改 easeui 中 EaseChatRow 实现方式，保证发送消息的回调顺利执行
2. 使用 SDK 下载接口，如果本地已经有同名文件，新的文件名会在原有文件名后边追加数字；

修复：

1. 修复使用华为推送时注册华为推送 token 空指针问题
2. 修复更新聊天室公告时，其他聊天室成员收到回调崩溃问题
3. 修复保存和插入消息时间戳和本地已存在消息的时间戳不同时，导致内存出现重复消息的问题

## v3.3.5_r1 2017-10-25

修复：

1. 不再尝试加载 sqlcipher。因为部分手机已经在系统中集成 sqlcipher,并且会查找 java 端相应代码，会导致 3.3.5 加载失败。

## v3.3.5 2017-10-23

新功能：

1. 增加了传输安全性；
2. 支持 FCM 推送；

优化：

1. 私有部署设置 dns 的接口；
2. 优化私有部署重连逻辑；
3. 限制用户名长度为 255；
4. 需要服务器开通的功能接口返回 SERVICE_NOT_ENABLED(505);

修复：

1. 修复 4G 与 wifi 切换时偶然出现发送消息失败的 bug；
2. 修复 VIVO 手机 JobService crash 问题；

## v3.3.4 R1 2017-08-09

修复在用户名有下划线时发送消息失败的 bug；

## v3.3.4 2017-08-04

新功能

1. 新增加 API 请查看链接3.3.4api 修改（历史文档已下线）
2. 增加接口支持获取历史消息(消息漫游)（`此功能需要联系商务开通`）;
3. 新增 PC 与移动端互发消息和文件的功能；
4. 增加消息撤回的接口和回调（`此功能需要联系商务开通`）;
5. 支持华为新版推送功能(HMS)；

## v3.3.3 2017-07-21

新功能

1. 新增加 API 请查看链接3.3.3api 修改（历史文档已下线）
2. 支持在多个设备登录同一个账号，多个设备间可以同步消息，好友及群组的操作(多设备登录属于增值服务，需要联系商务开通)；
3. 添加群共享文件的大小属性；
4. 增加获取同一账号登录的设备列表的接口，并可以选择踢掉某个设备上的登录；

问题修复

1. 修复分页获取聊天室成员接口无法传入 cursor 的问题；
2. 修复邀请群成员时没有附带信息的 bug；
3. 修复群组操作时必须获取所有已加入群组的问题；
4. 修复附件消息在 web IM 中右键另存时不能正确显示名字的问题；
5. 修复 android 共享文件名为中文时显示乱码的问题；
6. 修复下载附件路径不存在或者打开错误时仍然下载成功的 bug；
7. 修复切换账号时某些场景下崩溃的 bug；
8. 修复获取群成员时最后一页 cursor 未更新的问题；

## v3.3.2 2017-05-18

1. 增加群、聊天室公告相关 API
2. 群组支持上传及下载共享文件
3. 群组支持设置扩展属性
4. EMLocalSurfaceView 和 EMOppositeSurfaceView 合为同一个控件 EMCallSurfaceView
5. Demo 及 EaseUI 改成纯 Android Studio 结构，不再支持 Eclicpse 导入
6. easeui 没有包含 SDK 的 jar 和 so, 使用需要自己拷贝 libs 下的库文件，或者执行 copyLibs.sh 完成拷贝。

## v3.3.1 2017-04-07

新功能：

1. 新增：使用 token 登录接口
2. 新增：群组群成员进出群组回调

优化：

1. Demo 中红包集成方式更改为 aar，默认支持支付宝渠道支付

修复

1. 之前 EMChatManager.getMessage 对应的消息会保存在缓存中，修改后不缓存 getMessage 产生的消息。之前的代码会导致 loadMoreMessage 部分消息不显示。
2. 3.3.0 版本 Demo 中群组@键，弹出列表没有包含群组管理员
3. 3.3.0 版本 EMGroup.getMuteList 会崩溃
4. 3.3.0 版本 EMChatRoom hash code 错误
5. 修复音视频被叫时多个应用都会收到通知的错误

## v3.3.0 2017-03-07

新功能：

1. 群组和聊天室改造：增加管理员权限，新增禁言，增减管理员的功能，支持使用分批的方式获取成员，禁言，管理员列表，支持完善的聊天室功能。新增加 API 请查看链接3.3.0api 修改（历史文档已下线）
2. 优化 dns 劫持时的处理
3. 增加 EMConversation.latestMessageFromOthers,表示收到对方的最后一条消息
4. 增加 EMClient.compressLogs，压缩 log，Demo 中增加通过邮件发送 log 的示例
5. libs.without.audio 继续支持 armeabi，解决 armeabi-v5te 的支持问题

bug 修订:

1. 修复 2.x 升级 3.x 消息未读数为 0 的 bug
2. Demo 在视频通话时，主叫方铃声没有播放的问题
3. Demo 在视频通话时，主叫方在建立连接成功后，文字提示不正确
4. Demo 在聊天窗口界面，清空消息后，收到新的消息，返回会话列表，未读消息数显示不正确
5. 修复在 Oppo 和 Vivo 手机上出现的 JobService 报错。
6. EMGroupManager.createGroup 成员列表数超过 512 产生的 overflow 错误
7. 修复部分手机在网络切换时发消息慢的 bug

## v3.2.3 2016-12-29

新功能/优化：

1. sdk 提供 aar 及 gradle 方式集成，具体方法查看[gradle 方式导入 aar](/v4/android/integration.html#方法一-使用-mavencentral-自动集成)
2. 增加离线推送设置的相关接口，具体方法可查看 EMPushManager API 文档
3. 为了使 sdk 更简洁易用，修改一些 api，并将一些 api 标记为“已过时”，具体修改查看3.2.3api 修改（历史文档已下线），另外，已过时的 api 后续 3-5 个版本会进行删除
4. 优化 loadAllConversationsFromDB()方法，从联表查询改为从两个表分别查询，解决在个别乐视手机上执行很慢的问题
5. 优化登录模块，减少登录失败的概率
6. 鉴于市面上的手机基本都是 armeabi-v7a 及以上的架构，从这版本开始不再提供普通的 armeabi 架构的 so，减少打包时 app 的体积

红包相关：

新增：

1. 小额随机红包
2. 增加广告红包（需要使用请单独联系商务）
3. 商户后台增加广告红包配置、统计功能
4. 商户后台增加修改密码功能

优化：

1. 绑卡后的用户验证四要素改为验证二要素
2. 发红包等页面增加点击空白区域收回键盘的功能
3. 群成员列表索引增加常用姓氏以及汉字的支持

修复 bug：

1. 红包详情页领取人列表展示不全
2. 华为 P8 手机密码框无法获取焦点
3. 部分银行卡号输入正确，提示银行卡号不正确
4. 红包祝福语有换行符显示不正确
5. 修复 Emoji 表情显示乱码
6. 修复商户自主配置红包最低限额错误
7. 修复零钱明细显示顺序错误问题

## v3.2.2 2016-12-2

新功能/优化：

1. 新增设置音视频参数及呼叫时对方离线是否发推送的接口
2. 新增修改群描述的接口；
3. 删除好友时的逻辑修改： 删除好友增加接口，根据参数是否删除消息； 被动被删除时不再删除会话消息， 用户需要删除会话及消息时可以在 onContactDeleted()中调用 EMClient.getInstance().chatManager().deleteConversation(username, true)。

Bug Fix：

1. 修复 3.2.1 版本中某些情况下心跳比较频繁的问题，节约流量电量，建议升级到最新版本；
2. 修复呼叫时对方不在线，不能正确显示通话结束原因的问题；
3. 修复某些特殊情况下获取群成员列表时 crash 的问题；
4. 修复某些特殊情况下退出时 crash 的问题；

Demo：

1. demo 中增加音视频参数设置页；

## v3.2.1 2016-11-12

新功能/优化：

1. 聊天室列表支持分页获取
2. 发起电话的接口增加 ext 参数，方便用户自定义内容
3. EMOption 中增加 setUseHttps()的接口
4. 优化会话加载的速度

Bug fix:

1. 修复使用视音频后可能导致手机外放没有声音的 bug
2. 修复发送消息后马上删除附件可能导致手机 crash 的 bug
3. 修复音视频呼叫在某些魅蓝手机上会卡死的 bug
4. 修复 demo 中呼叫时没有铃声的 bug
5. 修复了视频通话时使用后置摄像头时图像显示不正确的 bug

## v3.2.0 2016-10-15

音视频包含大量升级改进，细节请参考集成文档

- 增强的自适应视频质量算法，根据网络环境动态调整清晰度；
- 优化了语音算法，通话更清晰；
- 支持高清视频，画质更细腻；
- 支持客户端视频和语音数据回调，；
- 支持横屏和竖屏自由转换；
- 支持画面 fit 和 fill 模式；

红包功能改进：

- 增加个人间转账功能
- 增加拆红包音效

其他改进：

- cmd 消息增加“em\_” 和 “easemob::” 开头的 action 为内部保留字段；
- Fix 个别情况下会话未读消息数显示不准确的 bug；
- Fix 个别情况下获取好友不正确的 bug；
- Fix 登录户马上加入聊天室某些情况下会失败的 bug；
- 发送语音或者视频时，如果文件内容过小会给出提示；
- 优化读取数据库的性能；

## v3.1.5 2016-8-26

1. 修改一些 api 名称，主要针对一些拼写错误的 api,具体变动请查看3.1.5api 修改（历史文档已下线）
2. 优化读取好友的速度；
3. 修复在 logout 方法的回调里立刻调用 login 方法不能登录的 bug；
4. 修复 https 安全漏洞，提高安全性；
5. 修复实时通话时暂停音频不生效的 bug；
6. 修复使用网线连接时`NetUtils.hasDataConnection()`判断为 false 的 bug；
7. 修复发送消息时导致 memory leak 的 bug；

## v3.1.4 2016-7-8

新功能/优化：

1. 支持华为推送
2. 聊天室获取详情后可以通过相应 api 获取到成员列表及成员数
3. easeui 及 demo 增加@消息

红包相关:

1. 支持群内的专属红包，只有指定用户才能抢红包；
2. 支持支付宝；
3. 支持系统发的群红包，用户只能看到自己的领取情况；
4. 支持绑定多张银行卡，支持解绑银行卡；
5. 零钱页支持充值；
6. 改版零钱页；
7. 支持上传身份证照片做第三通道验证；
8. 红包 UI 细节打磨，包括双 title 和各个页面细节，安卓和 iOS 文案统一；
9. 错误信息梳理，关键错误基于对话框引导；
10. 服务端性能数倍的提升；
11. 红包数据平台完善统计项；
12. 其他优化：优化代码结构，剥离第三方库减少和开发者库的冲突；透传消息仅给发红包用户而非群内全部用户；优化 token 获取和更新机制；修复若干 bug。

## v3.1.3 R2 2016-6-15

1. 修复 R1 版本中第三方 app 或者 sdk 不能捕捉到 app crash 的问题
2. 修复 R1 版本中在 Android4.2.2 以下系统中使用实时通话 crash 的问题

## v3.1.3 2016-6-3

新功能/优化：

1. 消息支持按照本地时间或服务器时间排序
2. 实时音视频支持动态码率
3. Demo 支持红包功能(单聊及群聊红包)
4. Demo 适配了 Android 6.0 运行时权限，现在把 targetSdkVersion 设到 23 程序也能正常运行

Bug fix:

1. 修复自动同意好友请求有延迟的问题
2. 修复在 targetSdkVersion 设为 23 时，视频通话可能 crash 的问题

## v3.1.2 R2 2016-4-29

修复 R1 版本 4G 情况下调用`NetUtils.hasDataConnection()`方法返回 false 的 bug。

## v3.1.2 2016-4-25

新功能：

1. 视频通话增加切换摄像头 API：EMClient.getInstance().callManager().switchCamera()。
2. 新增消息搜索 API：conversation.searchMsgFromDB()。
3. 支持设置和获取 long 类型的扩展字段。
4. 加快 APP 从后台切到前台时的重连速度。
5. 优化 GCM 推送。

Bug fix:

1. 修复某些手机发送系统表情时对方接到为乱码或空白的 bug。
2. 修复上一个版本发送图片消息时，如果是小图会删除原图的 bug。

## v3.1.1 2016-4-1

新功能：

1. 音视频增加弱网/断网检测功能。
2. 音视频增加音频、视频流暂停、恢复功能。
3. 音视频增加录制功能。
4. 发送图片默认压缩图片，节约流量。

## v3.1.0 2016-3-7

新功能：

1. 增加了音视频功能，用户可以建立一对一的音频通话，视频通话。
2. 增加 Android studio support。
3. 增加 x86 版本动态库，可以在模拟器上调试。

Bug fix:

1. 修复了扩展字段解析的问题。
2. 修复了用户 id 中有下划线时，会话中 id 显示不完整的问题。
3. 修复了某些情况下创建 cmd 类型消息失败的问题。

## v3.0.1 2016-2-26

1. 修复从 2.x 版本升级到 3.0 版本覆盖安装后某些会话不能显示出现的问题。
2. 修复某些情况下上传推送相关的信息不成功的问题。

## v3.0.0 2016-2-19

1. 全新的通信协议：全新的基于消息同步的私有协议，在不稳定网络环境下更稳定更省流量，确保消息投递的可靠、顺序以及实时性，并具有更高的安全性。同时提供了更好的扩展性，将支持更多的对接和设备同步场景。
2. 全新的 SDK：全面重构，将核心通信模块做了更好的封装；简化了接口，结构更清晰，集成更容易；提升了登录速度和弱网络环境下的可靠性编辑。
