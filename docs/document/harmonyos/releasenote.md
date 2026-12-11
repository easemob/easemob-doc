# HarmonyOS IM SDK 更新日志

## v5.2.0 Dev 2026-12-10（开发版）

#### 新增特性

- **[支持复合消息](message_send.html#发送复合消息)**：单条消息可携带多个消息体，最多支持 20 个，便于组合发送和展示多种内容。`ChatMessage#createSendMessage(to, bodyOrBodies, chatType)` 的第二个参数扩展为支持单个消息体或消息体数组；新增 `getBodies()`、`setBodies(...)` 和 `appendBody(...)`，用于读取、设置和追加消息体；新增 `ContentType.MULTIBODY`，用于识别复合消息。
- **[支持查询完整连接状态](connection.html#获取连接状态)**：可区分已断开、连接中和已连接三种状态，便于应用展示连接进度、判断当前连接状态。新增 `ChatClient#getConnectionState()`，返回 `ConnectionState` 中的 `DISCONNECTED`、`CONNECTING` 或 `CONNECTED`。 `ChatClient#isConnected()` 标记为废弃，现有调用的行为保持不变，建议改用 `getConnectionState()`。
- **[支持配置断开通知宽限时间](connection.html#配置断线通知宽限期)**：发生网络异常等可恢复断开时，SDK 可暂缓通知应用，减少短暂网络波动引起的断线提示。新增 `ChatOptions#setDisconnectNotifyThreshold(seconds: number)` 和 `getDisconnectNotifyThreshold()`，用于设置和查询宽限时间，默认为 10 秒。
- **[支持配置后台消息接收策略](push/push_overview.html#配置后台消息接收策略)**：应用可选择在进入后台后断开 IM 长连接，通过离线推送接收消息通知。新增 `ChatOptions#setUsePushInBackground(usePushInBackground: boolean)` 和 `isUsePushInBackground()`，用于设置和查询后台推送开关。开启且已绑定推送 Token 时，SDK 会在应用切入后台约 10 秒后主动断开长连接，回到前台后自动重连。

#### 优化

- **[调整流式消息扩展字段的更新逻辑](message_stream_receive.html#扩展字段)**：收到后续分片时，使用最新处理分片中的扩展字段覆盖本地原有扩展字段，并同步写入本地数据库，避免消息内容已更新而扩展字段仍保留旧值。
- **[优化复合消息的附件下载进度和结果通知](message_receive.html#下载复合消息附件)**：按消息体逐个判断是否适用于当前下载请求，并自动跳过不适用的消息体；下载进度按文件大小加权，汇总为消息级 0–100 总进度。每次下载请求仅返回一次最终结果，缩略图下载不提供进度回调。

#### 修复

- 修复自动重连在遍历完服务器地址列表后无法继续恢复连接的问题，提升网络异常场景下的连接恢复能力。
- 修复退出聊天室后重新加入时，旧退出请求可能导致当前聊天室加入状态异常的问题。
- 修复多设备禁言事件中缺少设备标识字段，可能影响事件向其他设备同步的问题。
- 修复群成员名片长度超限时返回的错误码映射不准确的问题。
- 修复发送和重发消息时对消息体及附件校验不完整的问题。消息体为空、数量超过 20 个或附件无效时，SDK 会拒绝发送，并返回 `ChatError.MESSAGE_INVALID`（500）或 `ChatError.FILE_INVALID`（401）。
- 恢复 `ChatManager#downloadBigImage(...)` 的大图下载进度回调；缩略图下载仍不提供进度回调。


## v5.1.0 Dev 2026-11-25（开发版）

#### 重大变更

**本地会话列表默认不包含聊天室会话**

获取本地会话列表时，默认不再包含聊天室会话。如需展示，可在 SDK 初始化前调用 `ChatOptions#setEnableChatroomConversation(true)`，通过 `ChatOptions#isEnableChatroomConversation()` 查询当前配置。该配置不影响聊天室消息的正常收发，SDK 仍会在内部创建和维护对应的聊天室会话。

详见 [会话相关选项](conversation_list.html#会话相关选项)。

#### 新增特性

- **[支持分页获取本地会话列表](conversation_list.html#分页获取本地会话)**：可按页读取本地数据库中的会话，减少会话较多时的单次加载量。新增 `ChatManager#getConversationsFromDB`，返回本页会话及下一页游标；游标为空字符串时，表示已到最后一页。
- **[支持配置本地会话加载方式](conversation_list.html#会话相关选项)**：可控制登录成功后是否自动将全部本地会话加载到内存。新增 `ChatOptions#setAutoLoadAllConversations` 和 `isAutoLoadAllConversations`，用于设置或查询该配置，默认为 `true`；使用分页加载时建议设为 `false`。`ChatOptionsParam` 同时新增 `enableChatroomConversation` 和 `autoLoadAllConversations` 字段，支持通过初始化配置字面量设置聊天室会话展示和自动全量加载，默认值分别为 `false` 和 `true`。
- **[新增多设备群组信息更新通知](multi_device.html#监听多设备事件)**：当前用户在其他设备上更新群组信息时，本端可收到通知，便于应用刷新群组展示。新增 `MultiDevicesEvent.GROUP_UPDATE`（事件码 `34`），通过 `MultiDevicesListener#onGroupEvent` 接收。

#### 优化

- **[统一本地会话列表排序](conversation_list.html#一次性获取本地所有会话)**：依次按照置顶状态倒序、最新一条消息的服务器时间倒序、会话 ID 倒序排列，比较会话 ID 时不区分大小写。`ChatOptions#setSortMessageByServerTime(false)` 不再改变本地会话列表排序。
- **[优化 Token 过期判断](login.html#token-续期)**：使用 NTP 校准后的时间判断登录 Token 是否过期或即将过期，降低设备时钟偏差导致的误判；Token 临近过期时，等待 NTP 对时完成后再通知应用。
- **提升本地数据库并发读写性能**：数据库始终启用 WAL 模式，并使用容量为 3 的读连接池处理无过滤条件的会话加载。数据库升级到版本 51 时，补充会话最新消息的服务器时间，供会话排序和分页使用；已有对应字段时不再重复回填。
- **调整网络超时时间**：TCP/WebSocket 单次连接超时由 5 秒调整为 20 秒，普通 HTTP 请求超时由 10 秒调整为 20 秒，整体登录超时由 30 秒调整为 70 秒；发送消息时的重连等待和 DNS 列表获取超时统一为 20 秒。
- **[简化数据同步地址配置](private_ip_domain.html#静态配置-ip-地址-域名)**：数据同步 WebSocket 地址根据当前 REST 地址派生，不再单独轮转数据同步 WebSocket 地址。
- **加强附件上传安全校验**：通过 DoH 进行分片上传时启用证书校验。

#### 修复

- 修复空消息体的消息写入本地数据库的问题，读取时丢弃消息体为空的历史记录。
- 修复连接等待、信号量和定时器在取消或被新的连接尝试替换后复用，可能导致连接卡死的问题。
- 修复当前用户退出群组或群组被销毁时，在错误线程清理本地数据的问题；分发群组或联系人事件前先处理积压的聊天消息，避免已删除的会话被旧消息重新创建。
- 修复加密数据库在 WAL 模式下打开失败、重置连接链路时崩溃、未登录时删除全部消息崩溃，以及更新用户资料时崩溃的问题。
- 修复附件远端路径无效时，发送消息没有返回结果的问题。
- 修复重复设置私有 REST 服务地址不生效的问题。
- 修复在线状态时间戳未初始化和分页大小未校验的问题。
- 修复收到多设备免打扰变更后，本地会话免打扰状态未及时更新的问题。
- 修复数据库升级到版本 51 时，已有 `latestmsgtime` 字段但缺少会话分页索引时，未补建索引的问题。
- 修复修改消息扩展字段时，32 位范围内的整数被保存为 64 位整数，导致按 32 位整数读取失败的问题。
- 修复登录认证失败后，`ChatClient#isDatabaseOpened()` 状态误报的问题。
- 修复 Token 校时对象不可用或调用异常时未回退到本机时间的问题，以及无效 Token 过期时间和负有效期可能覆盖本地已保存状态的问题。
- 修复 `Chatroom#mutes()` 返回成员索引而非成员 ID 的问题。
- 修复读取 `UserInfo.gender` 时，丢失 `0`、`1`、`2` 之外整数值的问题。
- 修复 Token 过期时，`onTokenExpired` 在登出流程结束前回调，导致重新登录发生竞态并返回 `USER_ALREADY_LOGIN`（200）的问题。

## v5.0.0 Dev 2026-10-22（开发版）

HarmonyOS IM SDK 5.0.0 是一次重要的架构升级。本文重点说明功能和行为变化，具体的接口删除、重命名及替代方式请参见 [HarmonyOS IM SDK 1.x 到 5.0.0 迁移指南](migration_guide.html)。

#### 重要变更

**登录与鉴权**

- 登录统一使用 Token 鉴权，保留 `ChatClient.loginWithToken(userId, token)`。详见 [登录](login.html) 文档。
- 移除密码登录 `ChatClient.login` 和客户端注册 `ChatClient.createAccount`，账号注册应由业务服务器实现。
- 移除自动登录：删除 `ChatClient.isAutoLogin`、`ChatOptions.setAutoLogin` 和 `ChatOptions.isAutoLogin`，SDK 初始化后不再读取持久化凭据并自动登录。
- 主动登录时，即使推送 Token 未变化也会重新上传，上传失败会清除本地 Token。详见 [监听 Push Token 上传结果文档](/document/harmonyos/push/push_harmony.html#步骤五-监听-push-token-上传结果)。

**数据同步与本地数据访问**

SDK 新增统一的数据同步机制。原先通过主动调用服务端拉取接口并在回调中刷新数据的方式，统一调整为 **配置数据同步范围，登录后自动同步，读取本地数据，并在 `onDataSyncFinish` 回调中刷新 UI**。

应用可配置登录后需要自动同步的数据类型，并通过统一的同步状态回调监听同步进度。数据库打开和服务端数据同步分别对应不同阶段：

- **配置同步范围**：通过 `ChatOptions.setDataSyncType(types: DataSyncType | DataSyncType[])` 配置登录后自动同步的数据类型，包括会话、好友、已加入群组和不同步数据等（`DataSyncType` 包含 `NONE`、`CONVERSATIONS`、`CONTACTS` 和 `JOINED_GROUPS`）。需要同步多种数据时应传入对应枚举值数组，建议在调用 `ChatClient.init` 前显式设置。
- **读取本地数据**：`ConnectionListener.onDatabaseOpened(username)` 回调表示当前账号的本地数据库已打开，收到该回调后即可读取本地数据，不必等待登录后同步完成，有助于加快冷启动时的首屏展示。也可通过 `ChatClient.isDatabaseOpened()` 查询数据库状态；注意 `init` 后即使未登录成功，本地数据库也可能已打开。
- **监听服务端数据同步**：通过 `ConnectionListener.onDataSyncStart(type)` 和 `onDataSyncFinish(type, errorCode)` 监听指定类型的数据同步开始和结束。
- **读取本次同步后的最新数据**：如需展示本次登录后从服务端同步的最新数据，应等待对应类型的 `onDataSyncFinish` 回调成功后，再读取本地数据并刷新界面。

详见 [设置登录后自动同步数据](initialization.html#设置登录后自动同步数据) 和 [登录完成前使用本地数据库](login.html#登录完成前使用本地数据库)。

列表数据来源同步调整，服务端列表拉取接口已移除，改由数据同步写入本地数据库。API 的变更详见 [迁移指南](migration_guide.html#服务端拉取-api-迁移)。

列表数据的读取方式详见 [本地会话列表](conversation_list.html#一次性获取本地所有会话)、[本地好友列表](user_relationship.html#从本地读取好友列表) 和 [当前用户加入的群组列表](group_manage.html#获取当前用户加入的群组列表)。

**消息已读回执**

消息已读回执支持批量处理，单聊和群聊共用一套回执体系：

- 支持批量发送消息已读回执。
- 是否需要已读回执，由每条消息单独设置。
- 单聊和群聊通过统一的消息已读回执事件通知发送方，方便应用更新消息已读状态。
- 群聊支持批量查询多条消息的已读回执汇总，以及分页获取单条消息的成员已读详情。

详见 [单聊和群聊消息已读回执](message_receipt.html#单聊和群聊消息已读回执)。

**会话未读数管理**

会话未读数清零与消息已读回执分别处理：

- 支持清零指定会话或全部会话的本地未读消息数。
- 清零状态会同步至当前账号的其他设备，但不会向消息发送方发送消息已读回执。
- 当其他设备清零会话未读数时，本端会收到多设备会话事件，应用可据此重新读取本地会话并刷新界面。

详见 [会话未读数](conversation_unread.html) 和 [监听多设备上的未读数变化](conversation_unread.html#监听多设备上的未读数变化)。

**会话功能**

SDK 补充会话展示信息和批量管理能力：

- 支持获取会话显示名称和头像，方便列表展示；相关数据尚未同步时，名称和头像可能为空。
- 支持批量删除本地会话，并可按需同时删除会话中的本地消息。

详见 [会话对象](conversation_overview.html#会话对象) 和 [批量删除本地会话](conversation_delete.html#批量删除本地会话)。

**群组配置模型重构**

群组配置从单一样式枚举改为多个独立字段，支持组合设置，建群后也可以按需更新指定配置：

- 创建群组时，通过 `GroupOptions` 分别配置公开或私有、入群审批、成员邀请权限、最大成员数、邀请确认和扩展信息。
- 建群后，通过 `GroupConfigs` 保存待更新的配置值，包括 `isPublic`、`joinApprovalRequired`、`allowInvites`、`maxUsers`、`inviteNeedConfirm` 和 `extField`；通过 `GroupConfigsType` 指定需要更新的配置项，未指定的配置保持不变。
- 支持直接从群组对象中读取成员信息。
- 群成员加入和退出统一通过支持批量成员信息的事件通知应用。

详见 [创建群组](group_manage.html#创建群组)、[修改群组配置](group_attributes.html#修改群组配置) 和 [监听群组事件](group_manage.html#监听群组事件)。

**聊天室事件通知**

- 成员禁言事件统一提供被禁言成员及各自的禁言到期时间，方便应用维护成员禁言状态。
- 成员被移出聊天室的事件提供被移出成员信息，方便应用识别相关成员并更新界面。

详见 [监听聊天室事件](room_manage.html#监听聊天室事件)。

**其他新增功能**

- 支持监听 SDK 日志，方便应用采集和上报日志。
- 支持将 SDK 日志压缩为单个文件，并获取压缩文件的本地路径，无需登录。详见 [日志能力迁移说明](migration_guide.html#日志能力补齐)。
- 自定义 NTP 服务器配置支持单个地址或多个地址。 

#### 修复

修复部分新增 Promise 接口在参数无效或内部对象未初始化时返回 `undefined` 的问题，统一通过 rejected Promise 返回错误。

## v1.15.0 Dev 2026-9-24（开发版）

#### 重要变更

**1. 本地会话列表默认不包含聊天室会话**

默认情况下，获取本地会话列表时不包含聊天室会话。如需在本地会话列表中包含聊天室会话，需在 SDK 初始化前调用 `ChatOptions#setEnableChatroomConversation(true)`。你可以通过 `ChatOptions#isEnableChatroomConversation()` 查询当前配置下获取本地会话列表时是否包含聊天室会话。
详见 [获取本地会话列表](/v4/harmonyos/conversation_list.html#从本地获取会话列表) 文档。

**2. 移除数据同步 WebSocket 配置属性**

数据同步 WebSocket 地址改为根据 REST 服务器配置自动获取，不再单独配置。移除`ChatOptions` 的 `setSyncDataWebSocketServer`、`getSyncDataWebSocketServer`、`setSyncDataWebSocketPort` 和 `getSyncDataWebSocketPort`。

#### 新增特性

- 支持 [分页获取本地会话列表](/v4/harmonyos/conversation_list.html#分页获取本地会话) 功能，并可控制登录成功后是否自动将全部会话加载到内存。
- 支持 [服务端消息搜索](/value-added/search/message_search_harmonyos.html)，可按单个/多个关键字或消息类型搜索。该功能需联系环信商务开通后方可使用，详见 [开通说明](/product/console/purchase_value_added.html#消息搜索)。
- 支持 [文本消息翻译](/value-added/translation/message_translation_harmonyos.html)。
- 支持 [为消息配置回调路由标识，使消息可按指定路由触发发送前回调和发送后回调](/v4/harmonyos/message_send.html#发消息时设置回调路由)。目前，该功能仅面向国内 1 区和国内 2 区开放。
- 支持 SDK 初始化前配置自定义 NTP 服务器：`ChatOptions` 新增 `setNtpServers`  和 `getNtpServers` 两个 API。
- 新增以下连接和翻译相关的错误码。详情请参见 [错误码](/v4/harmonyos/error.html)
  - `CONNECTION_TIMEOUT` (350)：连接服务器超时。
  - `CONNECTION_DNS_ERROR` (351)：连接服务器时发生 DNS 错误。
  - `CONNECTION_IO_ERROR` (352)：连接服务器时发生 IO 错误。
  - `CONNECTION_STREAM_CLOSED` (353)：连接服务器时流被关闭。
  - `CONNECTION_PROVISION_TIMEOUT` (354)：连接服务器时认证超时。
  - `TRANSLATE_PARAM_INVALID` (1110)：翻译参数错误。
  - `TRANSLATE_SERVICE_NOT_ENABLE` (1111)：翻译服务未启用。使用翻译服务前，应在 [环信控制台](https://console.easemob.com/user/login) 开启该服务。
  - `TRANSLATE_USAGE_LIMIT` (1112)：翻译用量达到上限。
  - `TRANSLATE_MESSAGE_FAIL` (1113)：消息翻译失败。

#### 优化

- `changeAppkey` 和 `changeAppId` 的参数为空时，返回 `INVALID_PARAM` 错误码。
- 优化推送 token 上传策略：主动登录时，即使推送 token 未发生变化也会重新上传；自动登录时，若当前设备不是新设备且推送 token 未发生变化，则跳过上传。若上传失败，SDK 会清除本地缓存的推送 token。
- 使用经 NTP 校准后的时间判断 token 是否过期，提升设备系统时间不准确时的判断准确性。
- 优化底层连接、登录、DNS 及 REST 请求的超时策略，延长弱网环境下的请求等待时间。

#### 修复

- 修复更新或拉取群名片时，服务端未返回 `name_card` 字段或返回空群名片会被判定为操作失败的问题。
- 修复修改消息时可能复用协议层 `meta ID`，导致请求标识重复的问题。
- 修复附件秒传的 MD5 预检未遵循服务端开关的问题，并为 HTTP 请求补充 `Content-Type` 和 `X-Request-Id` 请求头。
- 修复并发访问 DNS 链路优先级时可能出现异常的问题。
- 修复在线状态时间字段未设置默认值的问题。
- 修复关闭聊天室会话展示后，SDK 不再维护内部聊天室会话的问题。关闭展示后，SDK 仍会在内部维护聊天室会话，但不会在会话列表及本地分页查询结果中展示。

## v1.14.1 Dev 2026-9-4（开发版）

- 修复退出登录或切换账号后，未完成的群组或聊天室 REST 请求仍根据返回结果更新本地状态的问题。
- 修复鸿蒙平台将非 Token 过期导致的 HTTP 401 错误误判为 Token 过期，并触发相应回调的问题。

## v1.14.0 Dev 2026-8-26（开发版）

#### 新增特性

- 支持图片消息分层资源管理及相关处理逻辑优化：
  - 新增 [“大图”资源类型](/v4/harmonyos/message_send.html#发送图片消息)，用于区分原图与压缩后的图片资源。
  - 优化 [非原图发送场景下的图片处理逻辑](/v4/harmonyos/message_send.html#发送图片消息)。
  - 优化 [图片消息的缩略图及附件路径处理逻辑](/v4/harmonyos/message_receive.html#接收图片消息)。
- 支持 [非好友用户的属性变更订阅功能](/v4/harmonyos/userprofile.html#订阅非好友用户的属性变更)。
- 支持登录后自动同步好友列表：
  - 新增 [好友列表自动同步配置功能](/v4/harmonyos/user_relationship.html#登录后自动同步好友列表)。
  - 新增 [好友列表及好友信息同步状态回调](/v4/harmonyos/user_relationship.html#监听好友关系和好友信息变更)。
  - 增强好友对象能力：[从服务端主动获取好友列表](/v4/harmonyos/user_relationship.html#从服务端主动获取好友列表) 和 [从本地读取好友列表](/v4/harmonyos/user_relationship.html#从本地读取好友列表) 时，支持获取好友的用户属性和好友添加时间。之前仅能获取好友用户 ID 和好友备注。
- 支持消息附件下载进度回调及 Promise 结果：`ChatManager` 的 `downloadAttachment`、`downloadThumbnail` 和新增的 `downloadBigImage` 方法均返回 `Promise<void>`，并支持可选的 `onProgress` 进度回调；新增附件下载类型枚举 `AttachmentDownloadType`，包含原始附件（`ORIGINAL`）、大图（`BIG`）和缩略图（`THUMBNAIL`）。
- 支持配置数据同步第二通道的 WebSocket 服务器地址和端口。
- 增强 `ChatOptions` 配置能力：
  - 支持配置是否启用 DNS 配置：新增 `setEnableDnsConfig` 和 `getEnableDnsConfig` 方法。
  - 支持配置是否将导入的消息视为已读：新增 `setRegardImportedMsgAsRead` 和 `regardImportedMsgAsRead` 方法。
   
#### 优化

获取 DNS 失败时的错误码由 `305` 调整为 `304`。

#### 修复

- 修复 `checkDns` 递归调用可能导致死锁的问题。
- 修复离线消息同步过程中并发访问同步队列可能导致崩溃的问题。
- 修复离线消息同步完成回调在持有同步队列锁时触发，可能导致锁等待和卡顿的问题。

#### 注意

升级至 1.14.0 版本后，如果使用私有云服务，需要主动调用 `ChatOptions#setEnableDnsConfig(false)`，关闭 SDK 的 DNS 地址配置。

此前该配置由 SDK 内部自动处理；从 1.14.0 版本开始改为由用户显式设置，以与其他平台保持一致。

## v1.13.0 Dev 2026-6-24（开发版）

#### 新增特性

- 新增 [语音转文字功能](/value-added/stt/voice_to_text_harmonyos.html)。
- 新增 [群成员名片管理功能](/v4/harmonyos/group_namecard.html)。
- 新增 [用户信息自动管理功能](/v4/harmonyos/userinfo_provider.html)。
  用户信息指用于业务展示的用户相关信息，包括 [用户属性](/v4/harmonyos/userprofile.html)、[好友备注](/v4/harmonyos/user_relationship.html#设置好友备注) 和 [群成员名片](/v4/harmonyos/group_namecard.html)。
  可通过 `ChatOptions#setEnableUserInfo` 和 `ChatOptions#isEnableUserInfo` 开启该功能以及查询该功能是否开启。
  该特性开启后，SDK 支持自动同步、缓存和更新用户信息。主要功能如下：
   - 用户登录成功后自动同步当前登录用户信息。
   - 发送消息时自动附带发送方信息及群成员名片更新时间。
   - 接收消息后根据更新时间自动更新本地内存。

  为了实现用户信息自动管理功能，新增如下接口：
  - `ChatMessage#getSenderInfo()`：获取消息发送方信息，包括用户昵称、头像、群名片和好友备注等信息。
  - `UserInfoListener`：监听用户信息更新事件。

- [获取群成员列表](/v4/harmonyos/group_manage.html#获取群成员列表) 时返回的群成员信息新增群成员的名片、用户昵称和头像 URL。

#### 修复

- 修复应用从后台切回前台且连接已断开时，未正确触发网络变化通知导致重连检查异常的问题。
- 修复离线消息同步过程中，并发访问同步队列可能引发的崩溃问题。
- 修复离线消息同步完成回调在持有同步队列锁时触发，可能导致锁等待和卡顿的问题。
- 修复带翻译语言的消息发送失败的问题。
- 优化文件附件分片上传及 HTTP 错误处理逻辑，提升附件上传稳定性。
- 修复群共享文件下载失败后临时文件未清理的问题。
- 修复特定场景下群组或聊天室成员数量统计异常的问题。
- 修复批量获取群成员信息时未触发用户信息更新回调的问题。
- 修复添加不存在的用户为好友时返回错误码不准确的问题。
- 修复获取用户属性失败时错误码不准确的问题。
- 修复获取好友失败后重试请求地址不一致的问题。

## v1.12.1 Dev 2026-05-06（开发版）

#### 优化

将网络变化监听的注册时机调整至登录流程之后，避免在未登录阶段提前注册。

#### 修复

移除 TCP 连接成功日志中的客户端本机 IP 地址，以降低隐私泄露风险。

## v1.12.0 Dev 2026-3-18（开发版）

#### 新增特性

- 支持 [接收服务端发送的流式消息](/v4/harmonyos/message_stream_receive.html)。

目前，流式消息仅支持通过 [服务端 RESTful API](/document/server-side/message_stream_send_single.html) 下发，SDK 负责接收，但不提供发送能力。

- WebSocket 连接支持 IPv6 地址。

#### 修复

1. 修复了调用判断当前用户是否在群组或聊天室白名单/禁言列表时可能发生的崩溃问题。
2. 修复连接状态上报不准确的问题。
3. 修复 WebSocket 传输和 TCP 连接相关的锁保护问题，提升了 SDK 稳定性。
4. 修复发送附件消息时，`remote_url` 与 `secret` 信息丢失的问题。

## v1.11.1 Dev 2026-2-28（开发版）

- 多回调支持：`ChatMessage` 支持设置多个 `ChatCallback`，便于在消息生命周期中灵活处理多个回调逻辑。
- 登录优化：SDK 在登录时自动将 `userId` 中的大写字母转换为小写，避免因大小写不一致导致的用户匹配问题。

## v1.11.0 Dev 2026-2-4（开发版）

#### 新增特性

  底层支持安全 DNS 解析 DoH，提高连通性。

#### 优化

- 私有化部署底层链路支持 TCP 和 WebSocket 之间切换。
- `ChatMessage#setJsonAttribute` 的类型只支持 `object` 类型，推荐使用 [ChatMessage.setExt](/v4/harmonyos/message_extension.html)。详见 [消息扩展升级指南](/v4/harmonyos/message_extension_optimize.html)。
 
## v1.10.0 Dev 2026-1-26（开发版）

#### 新增特性

1. 长连接支持 WebSocket 协议。
2. `ChatOptions` 新增 API 支持 WebSocket 私有部署:
   - `ChatOptions#setWebSocketServer`：设置 WebSocket 服务器地址。
   - `ChatOptions#getWebSocketServer`：获取设置的 WebSocket 服务器地址。
   - `ChatOptions#setWebSocketPort`：设置 WebSocket 服务器端口号。
   - `ChatOptions#getWebSocketPort`：获取设置的 WebSocket 服务器端口号。

#### 优化

优化调用 `logout` 方法的退出逻辑。 

#### 修复

修复页面间传递 `ChatMessage` 对象时偶现为空的问题。

## v1.9.2 Dev 2026-7-30（开发版）

#### 优化

- 优化异步日志写入：限制日志任务队列积压，并减少日志路径上的字符串拷贝，降低高日志量场景下的内存与性能压力。
- 应用进入后台时抑制传输层冗余日志，降低后台日志写入压力。
- 登录时自动将 `userId` 中的大写字母转换为小写，避免因大小写不一致导致的用户匹配问题。

#### 修复

- 修复日志敏感字段脱敏在字段值未变化时可能停止继续脱敏的问题。
- 修复强制登出与自动登录凭证保存及清理并发时可能出现竞态，导致自动登录状态判断异常的问题。

## v1.9.1 Dev 2026-7-7（开发版）

#### 修复

- 修复前台恢复时，心跳发送、连接断开及重连逻辑可能阻塞主线程的问题；
- 修复应用切至前台后，在 SDK 已登录、网络可用但连接异常断开时，未及时通知 SDK 网络状态变化导致重连延迟的问题；
- 修复离线消息同步队列因并发访问导致的潜在崩溃问题；
- 修复会话排序流程中可能触发的崩溃异常；
- 修复查询群组或聊天室成员是否在禁言列表或白名单中时，异常场景下逻辑处理不完善的问题。

## v1.9.0 2026-1-9

#### 新增特性

- 新增 Native Crash 上报能力：当 SDK native 层代码发生 Crash 时，会在下次启动后上报 Crash 信息。
- 支持 [根据关键字从本地数据库中获取本地会话中的消息](/v4/harmonyos/message_retrieve.html#根据关键字获取本地会话中的消息)，SDK 返回会话 ID 及消息 ID 列表。
- 支持 [根据消息 ID 列表获取本地消息](/v4/harmonyos/message_retrieve.html#根据消息-id-列表获取本地消息)。

#### 优化

优化 [获取加入群组接口](/v4/harmonyos/group_manage.html#获取群组列表) 的响应速度。

#### 修复

1. 修复当修改文本和自定义消息之外的消息时，`ChatMessageListener#onMessageContentChanged` 回调中不返回修改的信息的问题。
2. 修复 [拉取漫游消息](/v4/harmonyos/message_retrieve.html#从服务器获取指定会话的消息) 时，当设置为不保存消息（`FetchMessageOption#setIsSave` 设置为 `false`）仍会生成新的本地会话的问题。
3. 修复群组或聊天室解散后，成员收到回调后，仍然会从服务器获取群组或聊天室详情的问题。

## v1.8.1 2025-11-6

#### 优化

解决 HTTP 请求受文件描述符（FD）限制问题。

#### 修复

修复异常情况下从数据库加载群组头像数据崩溃的问题。

## v1.8.0 2025-6-6

#### 新增特性

- [撤回消息](/v4/harmonyos/message_recall.html) 时，支持群主/聊天室所有者和管理员撤回其他用户发送的消息。
- 群组成员进出事件支持一次通知多个成员进出群组。调整前，SDK 会为每个加入/退出的成员单独回调一条事件。
  - 新增群成员进出事件 [onMembersJoined](/v4/harmonyos/group_manage.html#监听群组事件) 和 [onMembersExited](/v4/harmonyos/group_manage.html#监听群组事件)。已废弃原事件 `onMemberJoined` 和 `onMemberExited`，请使用新事件代替。
- 支持 [获取群成员信息列表](/v4/harmonyos/group_manage.html#获取群成员列表) 时除了用户 ID 还包括成员角色和加群时间。
  
#### 优化

- 修改 Token 即将过期事件 [onTokenWillExpire](/v4/harmonyos/connection.html#监听连接状态) 的触发时机。SDK 在 Token 有效期达到 80% 左右时（之前版本为 50% ）回调即将过期通知。
- 支持用户通过字面量的方式设置初始化时的条件。详见 [初始化文档](/v4/harmonyos/initialization.html)。
- 对 `ChatManager` 和 `Conversation` 中 [本地搜索消息接口](/v4/harmonyos/message_search_local.html) 增加默认参数，方便用户调用。

## v1.7.0 2025-5-15

#### 新增特性

- 支持 [发送](/v4/harmonyos/message_send.html#发送-gif-图片消息) 和 [接收 GIF 图片消息](/v4/harmonyos/message_receive.html#接收-gif-图片消息)。
- 支持 [群组头像功能](/v4/harmonyos/group_attributes.html#管理群组头像)。
- 支持 [消息附件下载鉴权功能](/v4/harmonyos/message_receive.html#接收附件消息)。该功能需要联系商务开通，开通后必须调用 SDK 的 API 才能下载消息附件。
- 支持拉取漫游消息时，[只拉取指定的群成员发送的消息](/v4/harmonyos/message_retrieve.html#从服务器获取指定会话的消息)。
- 支持加载本地会话消息时，[只加载指定群成员发送的消息](/v4/harmonyos/message_retrieve.html#从本地获取指定群成员发送的消息)。
- 支持 [根据搜索范围搜索所有会话中的消息](/v4/harmonyos/message_search_local.html#根据搜索范围搜索所有会话中的消息) 和 [单个会话中的消息](/v4/harmonyos/message_search_local.html#根据搜索范围搜索当前会话中的消息)：可以根据关键字搜索消息时，选择搜索范围，如只搜索消息内容、只搜索消息扩展信息以及同时搜索消息内容以及扩展信息。

#### 优化

- 升级 SDK 使用的 BoringSSL 和 SQLCipher 库，避免安全风险。
- 日志文件中增加设备时区偏移，方便排查问题。
- 调用方法 [ChatManager#fetchHistoryMessages](/v4/harmonyos/message_retrieve.html#从服务器获取指定会话的消息) 拉取漫游消息，拉取到最后一页时，返回的 `CursorResult#getNextCursor` 由字符串 `undefined` 改为空字符串。

#### 修复

- 修复删除本地会话时缓存中的消息未删除的问题。
- 修复消息扩展属性 `ext` 判断字符串为 JSON 类型时转换有误的问题。详见 [消息扩展升级指南](/v4/harmonyos/message_extension_optimize.html)。

## v1.6.0 2025-4-9

#### 优化

- 发送后修改消息接口 [ChatManager#modifyMessage](/v4/harmonyos/message_modify.html) 支持修改各类消息：
  - 文本/自定义消息：支持修改消息内容（body）和扩展 `ext`。
  - 文件/视频/音频/图片/位置/合并转发消息：只支持修改消息扩展 `ext`。
  - 命令消息：不支持修改。
- [ChatMessage.setExt](/v4/harmonyos/message_extension.html)支持 object 类型的扩展字段。详见 [消息扩展升级指南](/v4/harmonyos/message_extension_optimize.html)。
- SDK 优化切换到前台后的重连逻辑。
- 优化重连逻辑，默认切换重连的地址。

## v1.5.3 2025-3-17

#### 新增特性

- 新增 [ContactManager#getContact](/v4/harmonyos/user_relationship.html#从本地读取好友列表) 方法，用于获取本地单个好友的信息。

#### 优化

- `PushListener#onError` 回调，增加回调 SDK 内部调用系统库 PushKit 获取 push token 失败的信息。
- 底层长连接使用 poll 代替 select，解决文件描述符（fd）最大数量 1024 的限制问题。

## v1.5.2 Dev 2025-3-10（开发版）

#### 新增特性

- 新增 `ChatManager#deleteAllConversationsAndMessages` 方法，用于[清空当前用户的聊天记录](/v4/harmonyos/message_delete.html#清空聊天记录)，包括消息和会话，同时可以选择是否清除服务端的聊天记录。
- 新增 `ChatClient#isConnected` 方法，用于检查 SDK 是否连接到环信服务器。自动登录的场景下，登录状态变为已登录时，可能 SDK 未成功连接至服务端，这种情况下与服务器交互的操作会失败，比如发消息。此时，可调用 `isConnected` 接口判断 SDK 与服务器的连接状态。

#### 修复

- 修复设置 `Conversation#searchMessagesByType` 传入 `ContentType#TXT` 时报错的问题。
- 修复 `不是 TextMessageBody` 时获取消息修改信息崩溃的问题。
- 修复 `UserInfoManager#updateUserInfo` 传入 `UserInfoType#GENDER` 时，返回类型有误的问题。
- 修复自动登录时偶现崩溃的问题。

## v1.5.1 Dev 2025-1-24（开发版）

#### 修复

- 修复设置 `ChatOptions#setCustomOSPlatform` 不生效的问题。
- 修复未拉取好友时收到好友事件，导致好友列表不能更新的问题。

## v1.5.0 Dev 2025-1-10（开发版）

#### 新增特性

- 用户加入聊天室可获取如下信息：
  1. 聊天室当前人数：新增  `Chatroom#memberCount` 方法获取。有用户加入或离开聊天室时，当前聊天室人数会更新。
  2. 聊天室全体禁言状态：通过 `Chatroom#isAllMemberMuted` 方法获取。该状态值在收到全体禁言状态变更时会更新。
  3. 聊天室创建时间戳：新增 `Chatroom#createTimestamp` 方法获取。
  4. 当前用户是否在聊天室白名单中：新增 `Chatroom#isInWhitelist` 方法获取。
  5. 当前用户被禁言截止时间戳：新增 `Chatroom#muteExpireTimestamp` 方法获取。

- 新增[自定义设备的平台和名称功能](/v4/harmonyos/multi_device.html#设置登录设备的名称)：
  - `ChatOptions#setCustomOSPlatform` 和 `ChatOptions#getCustomOSPlatform`，用于设置和获取当前设备自定义平台代号；
  - `ChatOptions#setCustomDeviceName` 和 `ChatOptions#getCustomDeviceName`，用于设置和获取当前设备自定义设备名称。
- 新增 `ChatManager#getDBMsgsCount` 方法，用于获取数据库中的消息总数。
- 新增[两个错误码](/v4/harmonyos/error.html)：
  - `ChatError#GROUP_USER_IN_BLOCKLIST`（613）：该用户在群组黑名单中。群组黑名单中的用户进行某些操作时，例如，加入群组，会提示该错误。
  - `ChatError#CHATROOM_USER_IN_BLOCKLIST`（707）：该用户在聊天室黑名单中。聊天室黑名单中的用户进行某些操作时，例如，加入聊天室，会提示该错误。
- 聊天室成员禁言回调：
  - 新增聊天室禁言回调 [ChatroomListener#onMuteMapAdded](/v4/harmonyos/room_manage.html#监听聊天室事件)，参数 Map 的 key 表示被禁言的用户 ID ，value 表示禁言到期时间戳；
  - 废弃原来的回调 `ChatroomListener#onMutelistAdded`。
- 新增[拉取服务器漫游消息](/v4/harmonyos/message_retrieve.html#从服务器获取指定会话的消息)时会读取服务端的消息已读和送达状态。该功能只适用于单聊消息，默认关闭，如果需要，请联系环信商务开通。

#### 优化

- 废弃 `ChatOptions` 传入字符串的构造函数，新增传入 [AppParam](/v4/harmonyos/initialization.html#初始化) 的构造方法。
- [发送前回调](/document/server-side/callback_presending.html)时修改的 [消息扩展字段](/v4/harmonyos/message_extension.html)，会同步到发送方。
- 调用[删除服务端会话 API](/v4/harmonyos/conversation_delete.html#单向删除服务端会话及其历史消息)，成功后会删除本地会话。之前版本调用该接口可设置删除会话的本地消息，不能删除本地会话。
- 群组和聊天室操作的默认错误码提示由 `GROUP_MEMBERS_FULL`（604）和 `CHATROOM_MEMBERS_FULL`（704）调整为 `GROUP_PERMISSION_DENIED`（603）和 `CHATROOM_PERMISSION_DENIED`（703）。例如，群组普通成员设置群组管理员时，由于缺乏权限，会提示 603 错误。
- 优化部分数据库操作。

#### 修复

- 修复置顶的单聊消息被撤回后，该消息未能及时地从置顶消息缓存（`Conversation#getPinnedMessages`）中移除的问题。
- 修复调用 [PushManager#getSilentModeForConversations](/v4/harmonyos/push/push_notification_mode_dnd.html#获取多个会话的推送通知设置) 方法获取会话的免打扰状态失败的问题。
- 修复极端情况下因网络异常导致的 Crash。
- 修复多次设置 `ChatMessage#setMessageStatusCallback` 时导致崩溃的问题。

## v1.4.2 Dev 2024-11-04（开发版）

#### 优化

- 优化 [ChatManager#fetchHistoryMessages](/v4/harmonyos/message_retrieve.html#从服务器获取指定会话的消息) 中自动下载缩略图的逻辑。

#### 修复

- 修复消息扩展属性中不支持其他平台整型、浮点型等数据类型的问题。

## v1.4.1 Dev 2024-10-28（开发版）

#### 新增特性

- 基于 1.4.0 版本，在 DevEco Studio NEXT Release(5.0.3.900) 下重新编译。

#### 优化

- 优化分片上传逻辑。

#### 修复

- 修复 SDK 内部监听网络变化时偶现崩溃的问题。

## v1.4.0 Dev 2024-09-30（开发版）

#### 新增特性

- 新增[置顶消息功能](/v4/harmonyos/message_pin.html#置顶消息)。
- 新增根据多个消息类型[搜索本地消息](/v4/harmonyos/message_search_local.html)功能。
  - `ChatManager#searchMessagesFromDB`：[根据单个或多个消息类型，搜索本地数据库中所有会话的消息](/v4/harmonyos/message_search_local.html#根据消息类型搜索会话消息)。
  - `Conversation#searchMessagesByType`：[根据单个或多个消息类型，搜索本地数据库中单个会话的消息](/v4/harmonyos/message_search_local.html#根据消息类型搜索会话消息)。
- 新增 `ChatOptions#setEnableTLSConnection` 选项，支持私有部署时设置是否开启 TLS 连接。
- 支持[会话推送通知方式的本地存储](/v4/harmonyos/push/push_notification_mode_dnd.html#从服务器获取所有会话的推送通知方式设置):
  - 新增 `PushManager#syncConversationsSilentModeFromServer` 方法，支持从服务器同步所有会话的推送通知方式设置。
  - 新增 `Conversation#pushRemindType` 属性，用于获取本地存储会话的推送通知方式。
  - 若用户在一台设备上变更会话的推送通知方式，其他设备会收到 `MultiDevicesListener#onConversationEvent` 事件。
- 新增 `Conversation#getMsgCountInRange` 方法，用于[获取 SDK 本地数据库中会话某个时间段内的全部消息数](/v4/harmonyos/message_retrieve.html#获取会话在一定时间内的消息数)。
- 新增[设备登录时允许携带自定义信息，并将其传递给被踢的设备](/v4/harmonyos/multi_device.html#设置登录设备的扩展信息)：
  - `ChatOptions#setLoginCustomExt`：设置设备的扩展信息；
  - `ChatOptions#getLoginCustomExt`：获取设备的扩展信息。
  - `ConnectionListener#onLogout(errorCode: number, info: LoginExtInfo)`：多设备登录场景下，若当前设备被新登录设备踢下线，被踢设备收到的事件中会携带新设备的扩展信息。
- 新增[从服务器拉取离线消息的开始和结束的事件回调](/v4/harmonyos/connection.html#监听连接状态): `ConnectionListener#onOfflineMessageSyncStart` 和 `ConnectionListener#onOfflineMessageSyncFinish`。
- 新增 `GroupManager#checkIfInGroupMutelist` 接口，可以[查看当前用户是否在群组禁言列表中](/v4/harmonyos/group_members.html#检查自己是否在禁言列表中)。
- 新增 [错误码 213 ChatError#USER_BIND_ANOTHER_DEVICE](/v4/harmonyos/error.html)，用于当用户达到登录设备上线时，当前设备无法登录的场景。
- 在撤回消息的 `ChatMessageListener#onMessageRecalled` 事件中[返回被撤回的消息所属的会话 ID](/v4/harmonyos/message_recall.html#设置消息撤回监听)。
- 支持[加入聊天室时携带扩展信息，并指定是否退出之前加入的全部聊天室](/v4/harmonyos/room_manage.html#加入聊天室)：
  - 新增 `ChatroomManager#joinChatroom(roomId: string, leaveOtherRooms?: boolean, ext?: string)` 方法，支持设置加入聊天室时携带的扩展信息，并指定是否退出所有其他聊天室。
  - 新增 `ChatroomListener#onMemberJoined(roomId: string, userId: string, ext?: string)` 回调，当用户加入聊天室携带了扩展信息时，聊天室内其他人可以在用户加入聊天室的回调中，获取到扩展信息。
- 支持 AUT 协议，优化弱网环境下的服务连接成功率。
- 支持文件分片上传。
- 支持[从服务端单向删除聊天室漫游消息](/v4/harmonyos/message_delete.html#单向删除服务端的历史消息)。

#### 优化

- 支持 x86_64 架构。
- 从服务端拉取群组时，不再先清除本地群组，而是将拉取的群组与本地对比，将本地现有群组进行更新，将新增部分在本地插入。若要清除本地群组信息，可以调用 `GroupManager#clearAllLocalGroups` 方法。
- 构建附件消息时，SDK 内部会读取文件长度，并设置给 `fileLength` 参数。
- 设置和获取用户属性的接口，包括[设置当前用户的属性、获取单个或多个用户的用户属性和获取指定用户的指定用户属性](/v4/harmonyos/userprofile.html)，超过调用频率限制时，会上报错误码 `4` (`ChatError#EXCEED_SERVICE_LIMIT`)。

## v1.3.0 Dev 2024-09-10（开发版）

#### 新增特性

- 新增[群成员自定义属性](/v4/harmonyos/group_members.html#管理群成员的自定义属性)功能：
  - `setMemberAttributes`：设置群成员自定义属性。
  - `fetchMemberAttributes`：获取单个群成员的所有自定义属性。
  - `fetchMembersAttributes`：根据属性 key 获取多个群成员的自定义属性。
  - `GroupListener#onGroupMemberAttributeChanged`：群组成员自定义属性变化的回调。
- 新增[设置推送通知的显示内容](/v4/harmonyos/push/push_display_attribute.html) 、[推送通知方式和免打扰模式功能](/v4/harmonyos/push/push_notification_mode_dnd.html)。
- 新增[在线状态订阅](/v4/harmonyos/presence.html)功能。
- 新增[聊天室自定义属性](/v4/harmonyos/room_attributes.html#管理聊天室自定义属性-key-value)功能。
  - `fetchChatroomAttributes`：获取聊天室自定义属性。
  - `setChatroomAttributes`：设置聊天室自定义属性。
  - `removeChatroomAttributes`：删除聊天室自定义属性。
  - `ChatroomListener#onAttributesUpdate`：聊天室自定义属性有更新。
  - `ChatroomListener#onAttributesRemoved`：聊天室自定义属性被移除。

#### 优化

- 适配在 HarmonyOS NEXT 应用中使用 HarmonyOS APK 的 SDK 加密数据库。

#### 修复

- 修复 CMD 消息不能设置 action 的问题；
- 修复消息不能设置 JSON 格式数据的问题；
  - 新增 `setJsonAttribute` 方法。
- 修复部分回调存在跨线程调用 JS 对象的问题；
- 修复枚举 `LEAVE_REASON` 没有导出的问题；
- 修复发送图片时获取图片宽高失败的问题。

**注意**：SDK V1.3.0 采用官方推荐的字节码构建方式，使用之后版本需要 DevEco Studio 升级到 5.0.3.502 及以上，并需要工程支持该构建模式。详见[快速开始](/v4/harmonyos/quickstart.html)。

## v1.2.0 Dev 2024-07-11（开发版）

#### 新增特性

- 新增 `getAllConversationsBySort` 方法实现[从本地获取排序后的会话列表](/v4/harmonyos/conversation_list.html#一次性获取本地所有会话)。
- 新增[表情回复 Reaction](/v4/harmonyos/reaction.html) 功能：
  - `addReaction`：在消息上添加 Reaction。
  - `removeReaction`：删除消息的 Reaction。
  - `fetchReactions`：获取消息的 Reaction 列表。
  - `fetchReactionDetail`：获取 Reaction 详情。
  - `ChatMessage.getReactions()`：从 `ChatMessage` 对象获取 Reaction 列表。
- 新增[会话标记](/v4/harmonyos/conversation_mark.html)功能：
  - `ChatManager#addConversationMark`：标记会话。
  - `ChatManager#removeConversationMark`：取消标记会话。
  - `ChatManager#fetchConversationsFromServerWithFilter`：根据会话标记从服务器分页查询会话列表。
  - `Conversation#marks`：获取本地单个会话的所有标记。
  - `onConversationEvent#MultiDevicesEvent.CONVERSATION_MARK_UPDATE`：[多设备场景下的会话标记事件](/v4/harmonyos/multi_device.html#获取其他设备上的操作)。当前用户在一台登录设备上更新了会话标记，包括添加和移除会话标记，其他登录设备会收到该事件。
- 新增[会话置顶](/v4/harmonyos/conversation_pin.html)功能。
  - `ChatManager#pinConversation`：设置置顶或取消置顶会话。
  - `fetchPinnedConversationsFromServer`：从服务端分页获取置顶会话列表。
- 新增[用户属性](/v4/harmonyos/userprofile.html)功能。
  - `UserInfoManager#updateUserInfo`：设置和修改当前用户自己的属性信息。
  - `UserInfoManager#fetchUserInfoById`：获取指定用户的属性信息。

## v1.1.0 Dev 2024-07-01（开发版）

#### 新增特性

- 新增[修改消息](/v4/harmonyos/message_modify.html)功能。
- 新增 [发送](/v4/harmonyos/message_send.html#发送自定义类型消息) 和 [接收自定义消息](/v4/harmonyos/message_receive.html#接收自定义类型消息)功能。
- 新增 [发送](/v4/harmonyos/message_send.html#发送合并消息) 和 [接收合并转发消息](/v4/harmonyos/message_receive.html#接收合并消息) 功能。
- 支持 [HarmonyOS 推送](/v4/harmonyos/push/push_overview.html)能力。

#### 优化

- `ChatClient#init` 方法中新增 `Context` 参数。
- 修改 SDK 文件路径到应用级的应用文件路径下。

## v1.0.0 Dev 2024-06-7（开发版）

#### 新增特性

环信即时通讯 HarmonyOS SDK 支持单聊、群组聊天和聊天室聊天场景，实现了以下特性：

- 支持消息特性：
  - [发送消息](/v4/harmonyos/message_send.html)；
  - [接收消息](/v4/harmonyos/message_receive.html)；
  - [获取历史消息](/v4/harmonyos/message_retrieve.html)；
  - [撤回消息](/v4/harmonyos/message_recall.html)；
  - [消息回执](/v4/harmonyos/message_receipt.html)；
  - [转发消息](/v4/harmonyos/message_forward.html)；
  - [导入和插入消息](/v4/harmonyos/message_import_insert.html)；
  - [更新消息](/v4/harmonyos/message_update.html)；
  - [删除消息](/v4/harmonyos/message_delete.html)；
  - [只投在线用户](/v4/harmonyos/message_deliver_only_online.html)。
- 支持会话特性：
  - [会话列表](/v4/harmonyos/conversation_list.html)；
  - [会话未读数](/v4/harmonyos/conversation_unread.html)；
  - [删除会话](/v4/harmonyos/conversation_delete.html)。
- 支持[用户关系管理](/v4/harmonyos/user_relationship.html)特性：
  - [添加、删除好友](/v4/harmonyos/user_relationship.html#添加好友)；
  - [设置好友备注](/v4/harmonyos/user_relationship.html#设置好友备注)；
  - [获取好友列表](/v4/harmonyos/user_relationship.html#从服务端主动获取好友列表)；
  - [好友黑名单管理](/v4/harmonyos/user_relationship.html#添加用户到黑名单)。
- 支持群组管理特性：
  - [创建和管理群组](/v4/harmonyos/group_manage.html)：创建/解散群组、获取群组详情、获取群成员列表、获取群组列表、查询当前用户已加入的群组数量、屏蔽和解除屏蔽群消息以及监听群组事件。
  - [管理群成员](/v4/harmonyos/group_members.html)：更换群主、添加、移除和获取群管理员、群组白名单和黑名单、群组禁言等。
  - [管理群组属性](/v4/harmonyos/group_attributes.html)：修改群组名称和群组描述、获取群公告、更新群扩展字段。
- 支持聊天室管理特性：
  - [创建和管理聊天室](/v4/harmonyos/room_manage.html)：创建、加入和退出聊天室和监听聊天室事件。
  - [管理聊天室成员](/v4/harmonyos/room_members.html)：更换聊天室所有者、添加、移除和获取聊天室管理员、聊天室白名单和黑名单、聊天室禁言等。
  - [管理聊天室属性](/v4/harmonyos/room_attributes.html)：修改聊天室名称和描述、获取和更新聊天室公告。
- 支持[多设备登录](/v4/harmonyos/multi_device.html)特性。



