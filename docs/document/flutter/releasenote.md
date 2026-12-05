# Flutter IM SDK 更新日志

## 5.2.0 Dev 2026-12-10

Flutter IM SDK 5.2.0 将 iOS 和 Android 原生 SDK 分别升级至 5.2.0 和 5.2.1，新增复合消息、完整连接状态查询和断线通知宽限期配置，并优化附件传输与封装层错误处理。

#### 新增特性

- **[支持复合消息](message_send.html#发送复合消息)**：单条消息可按顺序携带多个消息体，最多支持 20 个，便于组合发送和展示多种内容。新增 `ChatMessage.createMultiBodySendMessage`，用于创建复合消息；通过 `bodies` 读取完整的有序消息体列表，通过 `setBodies` 替换整个列表，通过 `appendBody` 在发送前追加消息体。消息包含多个消息体时，`contentType` 返回 `MessageType.MULTIBODY`。
- **[支持查询完整连接状态](connection.html#获取连接状态)**：可区分已断开、连接中和已连接三种状态，便于应用展示连接进度、判断当前连接状态。新增 `ChatClient.getConnectionState()`，返回 `ChatConnectionState.disconnected`、`connecting` 或 `connected`。
- **[支持配置断线通知宽限期](connection.html#配置断线通知宽限期)**：成功建立连接后，发生网络异常等可恢复断开时，SDK 可暂缓通知应用，减少短暂网络波动引起的断线提示。新增 `ChatOptions.disconnectNotifyThreshold`，用于在初始化时设置宽限时间，单位为秒，默认为 10 秒。

#### 优化

- **[调整流式消息扩展字段的更新逻辑](message_stream_receive.html#扩展字段)**：此前，本地保留消息首次入库时的扩展字段，后续分片或完整消息更新不会同步更新这些字段。现改为使用最新处理的分片或完整消息更新中的 `attributes` 整体覆盖本地旧值，并保存到数据库；若新扩展字段为空，则清空本地原有扩展字段。
- **[优化复合消息的附件传输进度和下载结果回调](message_receive.html#附件下载接口与回调)**：附件上传、原文件下载及大图下载的进度按文件大小加权，汇总为消息级 0–100 总进度；缩略图下载不提供进度回调。每次下载请求仅返回一次最终结果，应用可继续通过 `ChatMessageEvent` 监听进度、成功和失败事件。
- 调用当前平台未实现的方法时，统一返回错误码为 `111`（不支持的操作）的 `ChatError`，不再抛出 `MissingPluginException`；错误描述中包含方法名，应用可通过 `ChatError.code` 判断失败原因。

#### 修复

- 修复 `ChatConversation.deleteLocalAndServerMessagesByTime` 未向原生 SDK 传递会话 ID 和会话类型的问题，避免 Android 端报找不到方法的错误，以及 iOS 端无法定位目标会话。
- 修复 `CombineMessageBody.fromJson` 丢失 `messageList` 和 `compatibleText` 字段的问题，避免合并转发消息传回 SDK（例如，重新发送）时内容丢失。
- 修复 `ChatImageMessageBody.toJson` 遗漏 `bigImageRemotePath` 和 `bigImageDownloadStatus` 的问题，避免图片消息经 JSON 序列化与反序列化后丢失大图信息。
- Android：修复请求参数无法解析时，消息表情回复（Reaction）、消息话题（Thread）和消息置顶等相关调用可能一直无结果的问题。现返回错误码为 `110`（参数无效）的 `ChatError`，并在错误描述中包含方法名，不再报找不到方法的错误。

## 5.1.0 Dev 2026-11-24

Flutter IM SDK 5.1.0 将 iOS 和 Android 原生 SDK 升级至 5.1.0，新增本地会话分页、会话排序控制和群共享文件下载回调，并统一两端的部分默认行为。

#### 重要变更

**本地会话列表默认不包含聊天室会话**

获取本地会话列表时，默认不再包含聊天室会话。如需包含，请在 SDK 初始化前设置 `ChatOptions.enableChatroomConversation: true`。该配置仅在初始化时生效。

详见 [会话相关选项](/document/flutter/conversation_list.html#会话相关选项)。

**登录后默认自动同步会话列表**

Android 登录后的默认数据同步范围由不同步改为同步会话列表，与 iOS 保持一致。未设置 `ChatOptions.dataSyncType` 或传入 `null` 时，两端均使用原生 SDK 5.1.0 默认的会话同步配置。如需关闭自动同步，应在初始化前显式设置 `ChatDataSyncType.none`；如需同时同步好友或已加入群组，应按位或组合相应类型。

详见 [设置登录后自动同步数据](/document/flutter/initialization.html#设置登录后自动同步数据)。

#### 新增功能

- **[支持分页获取本地会话](/document/flutter/conversation_list.html#分页获取本地会话)**：可按需加载数据库中的会话，减少首次加载的数据量。新增 `ChatManager.getConversationsFromDB`，返回会话列表及下一页游标；调用前必须在 SDK 初始化时设置 `ChatOptions.autoLoadConversations: false`。该选项默认为 `true`，仅在初始化时生效。
- **[支持控制本地会话列表排序](/document/flutter/conversation_list.html#一次性获取本地所有会话)**：可直接获取置顶优先、按最近一条消息时间倒序排列的列表，也可获取不保证顺序的列表。`ChatManager.loadAllConversations` 新增 `isSort` 参数，默认为 `true`；传入 `false` 时不排序。
- **[支持查询群组邀请确认配置](/document/flutter/group_manage.html#邀请用户入群)**：Android 现在返回群组实际的邀请确认配置，与 iOS 一致。可通过 `ChatGroup.configs?.inviteNeedConfirm` 判断邀请用户入群是否需要对方确认，不再固定返回 `false`。
- **[两端均支持群组信息更新的多设备事件](/document/flutter/multi_device.html#监听多设备事件)**：同一账号在其他设备更新群组信息时，Android 和 iOS 均可通过 `ChatMultiDeviceEventHandler.onGroupEvent` 接收 `ChatMultiDevicesEvent.GROUP_UPDATE`（原生事件码 `34`），便于刷新群组信息。
- **[支持监听群共享文件下载进度和结果](/document/flutter/group_attributes.html#下载共享文件)**：新增 `ChatGroupManager.downloadCallback`，通过 `ChatDownloadCallback` 接收下载进度、成功和失败事件。调用 `downloadGroupSharedFile` 前需设置回调；该方法返回的 Future 在下载开始时完成，最终结果通过回调通知。

#### 优化

- **Token 过期判断更准确**：开启 NTP 对时后，两端均使用校准后的时间判断用户 Token 是否过期，减少设备本地时间偏差造成的误判。详见 [Token 续期](/document/flutter/login.html#token-续期)。
- **提升本地数据库并发性能**：两端通过 WAL 模式改善数据库并发读写性能。
- **优化 Android 网络超时设置**：整体登录超时从 30 秒延长至 70 秒，TCP/WebSocket 连接超时从 5 秒延长至 20 秒，非附件类 HTTP 请求超时从 10 秒延长至 20 秒；发送消息时的重连等待和 DNS 列表获取超时均为 20 秒。

#### 修复

- iOS：随 iOS 原生 SDK 升级至 5.1.0，修复删除好友时保留会话选项的行为相反的问题。修复位于原生 SDK 层，Flutter 桥接层的参数转换逻辑未变更。`ChatContactManager.deleteContact` 的 `keepConversation` 为 `true` 时保留会话，为 `false` 时删除会话，与 Android 和 API 定义一致。详见 [删除好友](/document/flutter/user_relationship.html#删除好友)。
- 修复发送附件消息时不触发回调的问题：iOS 在关闭附件自动传输且 `remotePath` 为空时、Android 在附件远程路径无效时均能返回相应发送结果。详见 [上传消息附件至自有服务器](/document/flutter/message_send.html#上传消息附件至自有服务器)。
- 修复消息事件和群组事件的顺序异常问题。
- 修复私有化部署场景下重复配置服务器地址不生效的问题。
- iOS：修复订阅用户信息后，调用 `fetchSubscribedUsers` 返回空数组的问题。
- iOS：修复多设备同步后会话免打扰信息不正确的问题。
- Android：修复从服务器获取历史消息后，会话最后一条消息未更新的问题。
- Android：内容为空的消息不再存储，也不再通过消息接收回调通知应用。
- Android：修复因秒到毫秒的换算错误，导致附件上传 HTTP 超时时间过短的问题。

## 5.0.0 Dev 2026-10-14

FLutter IM SDK 5.0.0 是一次重要的架构升级，已将 iOS/Android 原生 SDK 依赖升级至 5.0.0。

本文重点说明功能和行为变化，具体的接口删除、重命名及替代方式请参见 [IM Flutter SDK 4.x 到 5.0.0 迁移指南](migration_guide.html)。

#### 重要变更

**数据同步与本地数据访问**

SDK 新增统一的数据同步机制。应用可配置登录后自动同步的数据类型，包括会话、好友和已加入群组，并通过统一的同步事件监听同步状态。列表数据的获取方式由主动调用历史服务端拉取接口，调整为读取同步后的本地数据。

数据库打开和服务端数据同步分别对应不同阶段，应用可按以下步骤处理：

1. **配置同步范围**：通过 `ChatOptions.dataSyncType` 配置登录后自动同步的数据类型，包括会话、好友、已加入群组和不同步数据等。多个 `ChatDataSyncType` 值可按位或组合。未配置时沿用原生 SDK 的默认设置，建议显式配置。
2. **读取本地数据**：通过 `ConnectionEventHandler.onDatabaseOpened` 确认当前账号的本地数据库已成功打开后，即可读取本地数据，不必等待服务端同步完成，有助于加快冷启动时的首屏展示。
3. **监听服务端数据同步**：通过 `ConnectionEventHandler.onDataSyncStart` 和 `onDataSyncFinish` 监听指定类型的数据同步开始和结束。
4. **读取本次同步后的最新数据**：如需展示本次登录后从服务端同步的最新数据，应等待对应类型的 `onDataSyncFinish` 回调成功（`error == null`）后，再读取本地会话、好友或已加入群组数据并刷新界面。

详见 [数据同步文档](initialization.html#设置登录后自动同步数据)。

**群组配置模型重构**

群组配置从单一样式枚举改为多个独立字段，建群后也可以按需更新指定配置。

- `ChatGroupConfigs` 用于保存群组配置值，包含 `isPublic`、`joinApprovalRequired`、`allowInvites`、`maxCount`、`inviteNeedConfirm` 和 `ext` 等字段。
- `ChatGroupConfigsType` 用于标记需要更新的配置项，支持按位或组合多个配置项。
- 建群和群组配置更新统一使用新的配置模型。

详见 [群组管理文档](group_manage.html#创建群组)。

**消息已读回执与未读数管理**

消息已读回执改为批量处理，单聊和群聊共用一套回执体系；清除会话未读数与发送消息已读回执分别处理。

1. 消息已读回执

- 支持批量发送已读回执，单聊和群聊统一处理。
- 是否需要发送已读回执，由每条消息的 `ChatMessage.isNeedReadReceipt` 单独控制。
- 单聊和群聊的已读回执统一通过 `ChatEventHandler.onMessageReadReceipts` 接收。
- 群聊支持批量查询消息已读回执汇总，以及分页获取指定消息的成员已读回执详情。

详见 [消息已读回执文档](message_receipt.html)。

2. 会话未读数管理

- 调整本地会话未读消息总数的统计规则，仅统计推送通知方式为 `ChatPushRemindType.ALL` 的普通单聊和群聊会话；不统计聊天室、消息话题（Thread）会话，以及通知方式为 `MENTION_ONLY` 或 `NONE` 的会话。
- 清除指定会话或全部会话的本地未读数后，清理结果会同步至当前账号的其他设备，但不会向消息发送方发送消息已读回执。
- 当其他设备清除会话未读数时，本端会收到多设备会话事件，应用应据此重新读取本地会话并刷新界面。

详见 [会话未读数文档](conversation_unread.html)。

**会话展示与批量管理**

SDK 补充会话展示信息和批量删除会话能力：

- 会话对象新增只读的显示名称和头像属性，方便列表展示。
- 支持批量删除本地会话，并可选择是否同时删除会话中的本地消息；不存在的会话 ID 会被忽略。
- iOS 补充群组信息更新的多设备事件，方便应用及时刷新群组展示信息。

详见 [会话对象文档](conversation_overview.html#会话对象)。

#### 优化

**登录、鉴权与连接事件**

- 登录和设备管理统一使用 Token 鉴权，不再支持密码登录及密码鉴权设备管理。
- SDK 不再支持自动登录，应用应管理登录凭证并主动发起 Token 登录。
- 好友自动同步配置并入统一的数据同步配置。
- 连接中断和账号强制退出等场景统一通过 `onDisconnected` 通知，应用应根据原因码区分连接中断和登录状态失效；Token 过期仍通过 `onTokenDidExpire` 单独通知。登录状态与连接状态不同，不能仅根据是否连接到服务器判断用户是否已登录。

详见 [登录](login.html)、[好友数据同步](user_relationship.html) 和 [连接](connection.html) 文档。

**低频与历史 API 清理**

- 客户端账号注册、消息举报、聊天室创建和销毁等能力改由业务服务器处理。
- 清理公开群列表、历史列表拉取和已废弃接口；会话、好友和已加入群组列表改为通过统一同步机制更新后读取本地数据。
- 消息撤回、群组成员和聊天室成员变更等事件统一采用推荐的回调形式；历史消息获取、消息搜索等能力使用推荐的查询接口。

**推送配置**

- 推送配置调整为初始化证书配置与运行时设备 Token 绑定相分离，不再通过厂商推送初始化开关配置推送。厂商推送 SDK 接入、通知权限申请和推送 Token 获取由应用完成。
- Android 绑定设备 Token 时，需传入对应厂商的推送凭据。
- iOS 在初始化时配置 APNs 和 PushKit 证书名称，运行期间不可修改。普通 APNs 推送和 PushKit（VoIP）推送使用独立的证书与 Token，分别绑定；PushKit Token 支持单独绑定和解绑。

详见 [上传推送证书及绑定推送信息文档](/document/flutter/push/push_easemob_console.html)。

**回执查询与数据处理**

- 批量发送已读回执或查询群消息回执汇总时，跳过无法解析为本地消息的条目，不再由桥接层预先拒绝整批请求；最终结果由原生 SDK 决定。
- 群消息已读回执分页结果支持返回总数 `totalCount`。当前由 iOS 提供，Android 端应兼容该字段为空的情况。
- 消息话题对象支持结构化序列化，便于应用处理和传递话题数据。

详见 [消息已读回执文档](message_receipt.html#单聊和群聊消息已读回执)。

#### 修复

- 修复 iOS 入群申请被拒绝事件中，部分字段为空时可能导致崩溃的问题。
- 修复部分群白名单、全员禁言多设备事件缺失，以及消息话题更新和踢出事件映射错误的问题；收到未知多设备事件值时不再抛出异常。
- 修复鉴权失败被错误转发为普通连接断开事件的问题。
- 修复 iOS 未上报活跃用户数达到上限事件的问题。
- 修复 Android 修改消息时，未传入扩展字段却清空原有消息扩展的问题，两端统一为未传入时保留原有扩展。

## v4.25.0 2026-9-24

#### 重大变更

**本地会话列表默认不包含聊天室会话**

默认情况下，获取本地会话列表时不包含聊天室会话。如需在本地会话列表中包含聊天室会话，需在 SDK 初始化前将 `ChatOptions#enableChatroomConversation` 设置为 `true`。你可以读取 `ChatOptions#enableChatroomConversation` 查询当前配置。

详见 [从本地获取会话列表](/v4/flutter/conversation_list.html#从本地获取会话列表) 文档。

#### 新增特性

- 依赖的原生 SDK 升级：
  - iOS SDK 升级至 4.25.0；
  - Android SDK 升级至 4.25.1。
- 支持 [分页获取本地会话列表](/v4/flutter/conversation_list.html#分页获取本地会话)。
- 支持 [服务端消息搜索](/value-added/search/message_search_flutter.html)，可根据关键词组合、会话 ID、消息类型、时间范围及消息内容或扩展属性进行筛选。该功能需联系环信商务开通后方可使用，详见 [开通说明](/product/console/purchase_value_added.html#消息搜索)。
  消息搜索默认不支持扩展字段 `ext`，如需支持该字段搜索，请联系环信商务。
- 支持 [初始化时配置 iOS 的 APNs 与 PushKit 推送证书名称](/v4/flutter/push/push_easemob_console.html#配置-ios-推送证书名称)：`ChatOptions` 新增 `apnsCertName`、`pushKitCertName` 配置项。
- iOS 支持 [绑定](/v4/flutter/push/push_easemob_console.html#绑定-pushkit-token)和[解绑](/v4/flutter/push/push_easemob_console.html#解绑-pushkit-token)苹果 PushKit token：新增 `ChatPushManager#bindPushKitToken` 与 `ChatPushManager#unbindPushKitToken`，仅 iOS 生效，其他平台调用不做任何处理。
- 支持 [为消息配置回调路由标识，使消息可按指定路由触发发送前回调和发送后回调](/v4/flutter/message_send.html#发消息时设置回调路由)。目前，该功能仅面向国内 1 区和国内 2 区开放。
- 支持 SDK 初始化前配置自定义 NTP 服务器：`ChatOptions` 新增 `ntpServers` 配置项。

## v4.22.0 2026-8-28

#### 重大变更

- **公开 API 命名统一**：所有公开 API 的类、枚举等统一由 `EM` 更名为 `Chat` 前缀。
  - 主要变更示例：`EMClient` → `ChatClient`，`EMOptions` → `ChatOptions`，`EMMessage` → `ChatMessage`。
  - 兼容处理：在 `em_compat.dart` 中通过 `@Deprecated` 标记的 `typedef` 保留了旧名称，现有代码无需修改即可继续编译运行。建议开发者逐步迁移至新命名，旧名称将在未来大版本中移除。
  - 不兼容变更：少量因语法限制无法通过 `typedef` 兼容的名称直接更名，包括 `EMLog` → `ChatLog`、`EMTools` → `ChatTools`、`EMGroupPermissionTypeExtension` → `ChatGroupPermissionTypeExtension`。
  - 导入路径调整：深层路径导入（如 `package:im_flutter_sdk/src/models/em_options.dart`）将不再兼容，请统一从包入口 `package:im_flutter_sdk/im_flutter_sdk.dart` 导入。
- **iOS 最低版本提升**：iOS 平台最低支持版本提升至 13.0。

#### 新增特性

- 依赖的原生 SDK 升级：
  - iOS SDK 升级至 4.22.2。
  - Android SDK 升级至 4.22.1。
- iOS 支持 Swift Package Manager（SPM）集成，与 CocoaPods 方式并存；SPM 方式下原生 SDK 通过 Swift 包 `HyphenateChat_iOS`（4.22.2）依赖。
- 支持 [语音转文字功能](/value-added/stt/voice_to_text_flutter.html)。
- 支持图片消息分层资源管理及相关处理逻辑优化：
  - 新增 [“大图”资源类型](/v4/flutter/message_send.html#发送图片消息)，用于区分原图与压缩后的图片资源。
  - 优化 [非原图发送场景下的图片处理逻辑](/v4/flutter/message_send.html#发送图片消息)。
  - 优化 [图片消息的缩略图及附件路径处理逻辑](/v4/flutter/message_receive.html#接收图片消息)。
- 支持 [群成员名片管理功能](/v4/flutter/group_namecard.html)。
- 支持登录后自动同步好友列表：
  - 新增 [好友列表自动同步配置功能](/v4/flutter/user_relationship.html#登录后自动同步好友列表)。
  - 新增 [好友列表及好友信息同步状态回调](/v4/flutter/user_relationship.html#监听好友关系和好友信息变更)。
  - 增强好友对象能力：从 [服务器](/v4/flutter/user_relationship.html#主动从服务器获取好友列表) 和 [本地获取好友列表](/v4/flutter/user_relationship.html#从本地读取好友列表) 支持获取好友的用户属性和好友添加时间。之前仅能获取好友用户 ID 和好友备注。
- 支持 [非好友用户的属性变更订阅功能](/v4/flutter/userprofile.html#订阅非好友用户的属性变更)，使用前需要联系环信商务开通。
- 支持 [用户信息自动管理功能](/v4/flutter/userinfo_provider.html)。
用户信息指用于业务展示的用户相关信息，包括 [用户属性](/v4/flutter/userprofile.html)、[好友备注](/v4/flutter/user_relationship.html#设置好友备注) 和 [群成员名片](/v4/flutter/group_namecard.html)。

## v4.19.3 2026-8-18

修复 iOS 13.0 上 `getUnreadMessageCount` 误将聊天室未读消息计入总数的问题。

## v4.19.2 2026-6-9

- Android 依赖 SDK 升级至 4.19.3.1。
- 修复 Flutter Android 上因未设置视频首帧缩略图而无法发送的问题。

## v4.19.1 2026-4-14

- Android 依赖 SDK 升级至 4.19.2。
- 修复 Flutter Android 平台上大文件无法进行分片上传的问题。

## v4.19.0 2026-3-27

#### 新增特性

- 升级依赖的原生 SDK:
  - iOS SDK 升级至 4.19.1。
  - Android SDK 升级至 4.19.1。
- 支持 [接收服务端发送的流式消息](/v4/flutter/message_stream_receive.html)。
  
目前，流式消息仅支持通过 [服务端 RESTful API](/document/server-side/message_stream_send_single.html) 下发，SDK 负责接收，但不提供发送能力。

#### 修复

修复下面两个方法未暴露在 `ChatManager` 中的问题：

- `loadConversationMessagesWithKeyword`：[根据关键字获取会话中的消息](/v4/flutter/message_retrieve.html#根据关键字获取会话中的消息)。
- `getAllMessageCount`：[获取本地数据库中的消息总数](https://doc.easemob.com/apidoc/flutter/im_flutter_sdk/ChatManager/getAllMessageCount.html) 。

## v4.18.1 2026-3-5

修复入群事件 [onMemberJoinedFromGroup](https://doc.easemob.com/apidoc/flutter/im_flutter_sdk/ChatGroupEventHandler/onMemberJoinedFromGroup.html) 和退群事件 [onMemberExitedFromGroup](https://doc.easemob.com/apidoc/flutter/im_flutter_sdk/ChatGroupEventHandler/onMemberExitedFromGroup.html) 触发了错误的回调的问题。

## v4.18.0 2026-3-4

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.18.1
  - `Android` 升级至 4.18.1
- 底层支持安全 DNS 解析 DoH，提高连通性。

## v4.17.0 2025-12-17

#### 新增特性

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.17.1
  - `Android` 升级至 4.17.1
- 长连接支持 WebSocket 协议。

#### 优化

私有化部署底层链路支持 TCP 和 WebSocket 之间的切换。

## v4.16.0 2025-12-10

#### 新增特性

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.16.2
  - `Android` 升级至 4.16.1
- 支持 [根据消息 ID 列表获取本地消息](/v4/flutter/message_retrieve.html#根据消息-id-获取本地消息)。
- 支持私有部署时设置 IPv6 格式的 REST 地址。

#### 优化

更新 AOSL 库版本为 1.3.0。

#### 修复

- 修复 Thread 消息话题会加入到会话列表的问题。
- 修复当 [修改文本和自定义消息之外的消息](/v4/flutter/message_modify.html) 时，`EEMChatEventHandler#onMessageContentChanged` 回调中不返回修改的信息的问题。
- 修复 [拉取漫游消息](/v4/flutter/message_retrieve.html#从服务器获取指定会话的消息) 时，设置为不保存消息 `FetchMessageOptions#needSave` 设置为 `false`，也会生成新的本地会话的问题。
- 修复群组或聊天室解散后，成员收到 [事件](/v4/flutter/group_manage.html#解散群组) 后，仍然会从服务器获取群组或聊天室详情的问题。
- 修复更新 [群组属性](/v4/flutter/group_attributes.html) 时影响群组头像问题。

## v4.15.2 2025-11-7

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.15.1
  - `Android` 升级至 4.15.1

#### 新增特性

- 新增 `getCurrentDeviceId` 方法获取你当前设备的设备 ID。
- 支持 [根据关键字获取单个会话中的消息](/v4/flutter/message_retrieve.html#根据关键字获取会话中的消息)。

#### 修复

- 修复被登出时，返回 220 的错误码无法触发回调的问题。
- 修复 `fetchReactionDetail` 获取不存在的 Reaction 时崩溃的问题。
- 修复 Android 上频繁调用 `ChatConversation` 中的 API 时, 导致的 ANR 问题。

## v4.15.1 2025-8-19

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.15.0
  - `Android` 升级至 4.15.0

- 修复 `updatePushNickname` 在未登录和参数异常时导致的崩溃问题。
- 修复 `fetchChatroomInfoFromServer` 在取消 `fetchMembers` 参数后导致的崩溃问题。
- 修复 `modifyMessage` 在传入消息体为空时导致的崩溃问题。

## v4.15.0 2025-6-16

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.15.0
  - `Android` 升级至 4.15.0

#### 新增特性

- Android 依赖 SDK 升级到 4.15.0。
- iOS 依赖 SDK 升级到 4.15.0。
- 支持 [发送](/v4/flutter/message_send.html#发送-gif-图片消息) 和[接收 GIF 图片消息](/v4/flutter/message_receive.html#接收-gif-图片消息)。
- 支持 [群组头像功能](/v4/flutter/group_attributes.html#管理群组头像)。
- 支持 [消息附件鉴权功能](/v4/flutter/message_receive.html#接收附件消息)。该功能需要联系商务开通，开通后必须调用 SDK 的 API 才能下载消息附件。
- 支持拉取漫游消息时，只 [拉取指定的群成员发送的消息](/v4/flutter/message_retrieve.html#从服务器获取指定群成员发送的消息)。
- 支持加载本地会话消息时，只 [加载指定群成员发送的消息](/v4/flutter/message_retrieve.html#从本地获取指定群成员发送的消息)。
- 支持 [获取群成员信息](/v4/flutter/group_manage.html#获取群成员列表) 时包括成员角色和入群时间。
- 群组成员进出事件支持一次通知多个成员进出群组。调整前，SDK 会为每个加入/退出的成员单独回调一条事件。
  - 新增 `onMembersJoinedFromGroup` 和 `onMembersExitedFromGroup` 回调，`onMembersJoinedFromGroup` 和 `onMemberExitedFromGroup` 标记过期。
  - 新增 `ChatGroupManager#updateGroupName` 和 `ChatGroupManager#updateGroupDesc` 方法，标记 `ChatGroupManager#changeGroupName` 和 `ChatGroupManager#changeGroupDescription` 方法过期。

#### 优化

- [IM Demo] 跑通即时通讯 IM Demo 时，无需部署 App Server。Demo 跑通详情，请参见 [Demo 跑通文档](/v4/flutter/demo.html)。

#### 修复

- 修复 Android 获取自己的群成员属性时解释失败的问题。
- 修复 `ChatRoomEventHandler#onRemovedFromChatRoom` 不执行。

## v4.13.0 2025-3-28

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.13.0
  - `Android` 升级至 4.13.0

#### 新增特性

- [支持修改各类发送成功后的消息](/v4/flutter/message_modify.html) ：
  - 文本/自定义消息：支持编辑消息内容（body）和扩展 `attributes`。
  - 文件/视频/音频/图片/位置/合并转发消息：只支持编辑消息扩展 `attributes`。
  - 透传消息：不支持修改。
- 支持[控制 iOS 后台的行为和使用方式](/v4/flutter/initialization.html#初始化)。
- 支持[鸿蒙平台](/v4/flutter/integration.html#鸿蒙平台支持)。

#### 优化

- 优化重连逻辑，默认切换重连的地址。
- 使用联合插件的形式重写 SDK。
- 升级 iOS 依赖库为 4.13.0 版本。
- 升级 Android 依赖库为 4.13.0 版本。

#### 问题修复

- 修复 `ChatManager#fetchConversation` 方法拉取到的会话最新一条消息不包含表情回复（Reaction）和翻译信息的问题。

## v4.12.0 2025-1-17

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.12.0
  - `Android` 升级至 4.12.0

#### 新增特性

用户加入聊天室后会收到如下信息，即调用 `joinChatroom` 方法后的成功回调中会包含如下信息：
1. 聊天室当前人数 `ChatRoom#memberCount`。
2. 聊天室全体禁言状态 `ChatRoom#isAllMemberMuted`。
3. 聊天室创建时间戳 `ChatRoom#createTimestamp`，新增属性。
4. 当前用户是否在聊天室白名单中 `ChatRoom#isInWhitelist`。该属性为新增属性，成员收到白名单变更回调时更新。
5. 当前用户被禁言截止时间戳 `ChatRoom#muteExpireTimestamp`。该属性为新增属性，成员收到禁言变更回调时更新。

## v4.10.0 2024-12-05

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.10.2
  - `Android` 升级至 4.10.3

- 修复 [fetchSilentModeForConversations](/v4/flutter/push/push_notification_mode_dnd.html#获取多个会话的推送通知设置) 方法获取会话的免打扰状态失败的问题。
- 修复 iOS `applicationDidEnterBackground` 和 `applicationWillEnterForeground` 不执行的问题。

## v4.8.2+1

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.8.1
  - `Android` 升级至 4.8.2

- 修复 Android 端可能出现的消息格式转换失败。

## v4.8.2 2024-11-18

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.8.1
  - `Android` 升级至 4.8.2

- 修复 ios `ChatManager.searchMsgsByOptions` 和 `ChatConversation.searchMsgsByOptions` 方法类型不准的问题。

## v4.8.1 2024-10-15

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.8.1
  - `Android` 升级至 4.8.2

#### 新增特性

- 支持[加入聊天室时携带扩展信息、是否退出之前加入的全部聊天室](/v4/flutter/room_manage.html#加入聊天室)：
  - 新增 `ChatRoomManager.joinChatRoom(String roomId, {bool leaveOtherRooms = true,String? ext,})` 方法，支持设置加入聊天室时携带的扩展信息，并指定是否退出所有其他聊天室。
  - 新增 `ChatRoomEventHandler.onMemberJoinedFromChatRoom(String roomId, String participant, String? ext)` 回调，当用户加入聊天室携带了扩展信息时，聊天室内其他人可以在用户加入聊天室的回调中，获取到扩展信息。
- 新增 `ChatPushManager.syncConversationsSilentMode()` 方法，支持[从服务器获取所有会话的推送通知方式的设置](/v4/flutter/push/push_notification_mode_dnd.html#推送通知方式)。
- 新增 [ChatPushManager.bindDeviceToken(String notifierName, String deviceToken) 方法](/v4/flutter/push/push_easemob_console.html#绑定普通推送-token)。
- 新增 `ChatConversation.remindType()` 方法，用于本地存储会话的推送通知方式。
- 新增 `ChatConversation.getLocalMessageCount()` 方法，用于[获取 SDK 本地数据库中会话在某个时间段内的全部消息数](/v4/flutter/message_retrieve.html#获取一定时间内本地会话的消息)。
- 新增[设备登录时允许携带自定义消息，并将其传递给被踢的设备](/v4/flutter/multi_device.html#设置登录设备的扩展信息)：
  - 新增 `LoginExtensionInfo` 类接收用户设备扩展信息。
  - 新增 `ChatOptions.loginExtension` 设置登录时携带的扩展信息。
- [IM SDK] 新增根据多个消息类型搜索本地消息：
  - `ChatManager#searchMsgsByOptions`：[根据单个或多个消息类型，搜索本地数据库中所有会话的消息](/v4/flutter/message_search_local.html#根据消息类型搜索所有会话中的消息)。
  - `ChatConversation#searchMsgsByOptions`：[根据单个或多个消息类型，搜索本地数据库中单个会话的消息](/v4/flutter/message_search_local.html#根据消息类型搜索当前会话中的消息)。

#### 优化

- 支持 AUT 协议， 优化弱网环境下的服务连接成功率;
- `updateHMSPushToken`、`updateFCMPushToken`、`updateAPNsDeviceToken` 方法过期，`ChatOptions` 中的 `enableOppoPush`、`enableMiPush`、`enableMeiZuPush`、`enableFCM`、`enableVivoPush`、`enableHWPush`、`enableAPNs`、`enableHonorPush` 过期， 使用 `ChatPushManager.bindDeviceToken` 代替；
- 修改 `ConnectionEventHandler.onUserDidLoginFromOtherDevice(String deviceName)` 方法为 `ConnectionEventHandler.onUserDidLoginFromOtherDevice(LoginExtensionInfo info)`

#### 修复

- 修复 `fetchConversationsByOptions` 偶尔引起的崩溃；
- 修复拉黑好友时缓存未及时更新的问题；
- 修复退出登录再登录后推送可能不工作的问题。

## v4.6.1 2024-6-11

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.7.0
  - `Android` 升级至 4.7.0

#### 新增特性

- 撤回消息方法 `recallMessage` 中增加了 `ext` 参数（字符串类型），[支持消息撤回时携带自定义信息](/v4/flutter/message_recall.html#撤回消息)。
- 新增消息撤回事件 `ChatEventHandler#onMessagesRecalledInfo`, [支持离线期间撤回的消息通知给接收方](/v4/flutter/message_recall.html#设置消息撤回监听)。

#### 修复

- 修复服务端获取好友列表（包含好友备注）时，在好友列表无变化时，第二次请求获取不到数据的问题。
- 修复特殊情况下附件发送失败，消息仍然成功发送的问题。
- 修复拉取漫游消息时 nextkey 错误的问题。
- 修复安卓部分场景下，用户升级数据库后，在同一个进程下登录新的用户，构建数据库表失败的问题。

## v4.5.0 2024-5-7

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.5.0
  - `Android` 升级至 4.5.0

#### 新增特性

- 新增 `ChatManager#deleteAllMessageAndConversation` 方法，用于[清空当前用户的聊天记录](/v4/flutter/message_delete.html#清空聊天记录)，包括消息和会话，同时可以选择是否清除服务端的聊天记录。
- 新增[根据搜索范围搜索消息](/v4/flutter/message_search_local.html#根据搜索范围搜索所有会话中的消息)：根据关键字搜索消息时，可以选择 `MessageSearchScope` 中的搜索范围。
  - `MessageSearchScope`：包含三个消息搜索范围，即搜索消息内容、只搜索消息扩展信息以及同时搜索消息内容以及扩展信息。
  - `ChatManager#loadMessagesWithKeyword`：根据搜索范围搜索所有会话中的消息。
  - `ChatConversation#loadMessagesWithKeyword`：根据搜索范围搜索当前会话中的消息。
- 支持[会话标记](/v4/flutter/conversation_mark.html)功能。
  - `ConversationFetchOptions` 从服务器获取会话的选项，可以用来回去置顶会话或者是标记后的会话。
  - `ChatManager#addRemoteAndLocalConversationsMark`：标记会话。
  - `ChatManager#deleteRemoteAndLocalConversationsMark`：取消标记会话。
  - `ChatManager#fetchConversationsByOptions`：根据 `ConversationFetchOptions` 选项从服务器分页查询会话列表。
  - `ChatConversation#marks`：获取本地单个会话的所有标记。
  - `ChatMultiDevicesEvent#CONVERSATION_UPDATE_MARK`：多设备场景下的会话标记事件。当前用户在一台登录设备上更新了会话标记，包括添加和移除会话标记，其他登录设备会收到该事件。
- 支持[聊天室漫游消息](/v4/flutter/message_retrieve.html#从服务器获取指定会话的消息)。
- 新增 `ChatOptions#useReplacedMessageContents` 开关。开启后，发送消息时如果被内容审核进行了内容替换，发送方可以收到替换后的内容。
- 新增[置顶消息](/v4/flutter/message_pin.html)功能。
  - 新增 `ChatManager#pinMessage` 方法，用于置顶消息。
  - 新增 `ChatManager#unpinMessage` 方法，用于取消置顶消息。
  - 新增 `ChatManager#fetchPinnedMessages` 方法，从服务器获取指定会话的置顶消息。
  - 新增 `ChatConversation#loadPinnedMessages` 方法，返回会话下的所有置顶消息。
  - 新增 `MessagePinInfo` 类，包含消息置顶的操作者以及置顶时间。
  - 新增 `ChatMessage#pinInfo` 方法，展示消息的置顶详情。
  - 新增 `ChatEventHandler#onMessagePinChanged` 事件。当用户在群组或聊天室会话进行置顶操作时，群组或聊天室中的其他成员会收到该回调。
- 新增 `ChatOptions#messagesReceiveCallbackIncludeSend` 开关。开启后，在 `ChatEventHandler#onMessagesReceived` 回调里增加发送成功的消息。
- 消息编辑回调 `ChatEventHandler#onMessageContentChanged` 中支持返回[通过 RESTful API 编辑的自定义消息](/document/server-side/message_modify.html)。

#### 优化

- `ChatManager#fetchConversation` 和 `ChatManager#fetchPinnedConversations` 方法废弃，使用 `ChatManager#fetchConversationsByOptions` 方法替代。
- 支持使用消息 body 完成[单条转发](/v4/flutter/message_forward.html)，无需重新上传附件。
- 在部分场景下，降低接收到大量群成员事件通知时获取群组详情的次数。
- 在[聊天室成员进出时更新聊天室成员人数](/v4/flutter/room_manage.html#实时更新聊天室成员人数)，使人数更新更及时准确。   
- 优化 token 登录时的错误提示信息，使错误提示更精细。   
- 优化将所有会话置为已读的时间。    
- 优化 SDK 内部随机取服务器地址的逻辑，提升请求成功率。   
- 优化进出聊天室超时时间。   
- 优化部分场景下连接失败后重连的逻辑。  
- 优化附件类型消息发送时中的附件上传，支持分片上传。    
- 优化发消息时重试的逻辑。
- Android/iOS SDK 移除网络请求时对 `NetworkOnMainThreadException` 异常的捕获。
- 数据库升级逻辑优化。  
- 单个日志文件大小由 2 MB 提升到 5 MB。
- iOS 平台增加了隐私协议 `PrivacyInfo.xcprivacy`。
- Android 平台适配 Android 14 Beta：适配以 Android 14 为目标平台时动态注册广播接收者必须设置 `RECEIVER_EXPORTED` 或者 `RECEIVER_NOT_EXPORTED` 的规定。

#### 修复

- 特殊场景下，SDK 退出后再登录会丢失聊天室监听事件问题。
- 部分场景下群成员人数计算重复问题。
- 修复数据上报模块偶现的崩溃问题。
- 修复部分场景下调用 `ChatManager#updateMessage` 方法更新消息时导致的崩溃问题。

## v4.2.0 2024-1-4

- 依赖的原生 `SDK` 升级:
  - `iOS` 升级至 4.2.0
  - `Android` 升级至 4.2.1

#### 新增特性

- 新增[设置好友备注功能](/v4/flutter/user_relationship.html#设置好友备注)。
- 新增 `ChatContactManager#fetchContacts` 和 `ChatContactManager#fetchAllContacts` 方法分别[从服务器一次性和分页获取好友列表](/v4/flutter/user_relationship.html#主动从服务器获取好友列表)，每个好友对象包含好友的用户 ID 和好友备注。从服务器一次性获取好友列表（只包含好友的用户 ID）的原接口 `getAllContactsFromServer` 已废弃，由 `fetchAllContactIds` 替换。
- 新增 `ChatContactManager#getContact` 方法[从本地获取单个好友的用户 ID 和好友备注](/v4/flutter/user_relationship.html#从本地读取好友列表)。
- 新增 `ChatContactManager#getAllContacts` 方法[从本地一次性获取好友列表](/v4/flutter/user_relationship.html#从本地读取好友列表)，每个好友对象包含好友的用户 ID 和好友备注。一次性获取本地好友列表（只包含好友的用户 ID）的原接口 `getAllContactsFromDB` 已废弃，由 `getAllContactIds` 替换。
- 新增 `ChatMessage#isBroadcast` 属性用于判断该消息是否为聊天室全局广播消息。可通过[调用 REST API 发送聊天室全局广播消息](/document/server-side/broadcast_to_chatrooms.html)。
- 新增 `ChatGroupManager#fetchJoinedGroupCount` 方法用于[从服务器获取当前用户已加入的群组数量](/v4/flutter/group_manage.html#查询当前用户已加入的群组数量)。
- 新增[错误码 706](/v4/flutter/error.html)，表示聊天室所有者不允许离开聊天室。若初始化时，`ChatOptions#isChatRoomOwnerLeaveAllowed` 参数设置为 false，聊天室所有者调用 `ChatRoomManager#leaveChatroom` 方法离开聊天室时会提示该错误。
- 新增 `ChatOptions#enableEmptyConversation` 属性用于在初始化时配置获取会话列表时是否允许返回空会话。
- 申请入群被拒绝的回调 `ChatGroupEventHandler#onRequestToJoinDeclinedFromGroup` 中新增 decliner 和 applicant 参数表示申请者和拒绝者的用户 ID。

#### 优化

- 统一 Agora Token 和 EaseMob Token 登录方式，原 `ChatClient#login` 方法废弃，使用 `ChatClient#loginWithToken` 和 `ChatClient#loginWithPassword` 方法代替。此外，新增 EaseMob Token 即将过期及已过期的回调，即 EaseMob Token 已过期或有效期过半时也返回 `ConnectionEventHandler#onTokenDidExpire` 和 `ConnectionEventHandler#onTokenWillExpire` 回调。

#### 修复

- 修复网络恢复时重连 2 次的问题。
- 修复未登录时调用 leaveChatroom 方法返回的错误提示不准确。

## v4.1.3 2023-11-1

#### 新增

- 支持安卓 14;
- 新增 `ChatOptions#enableHonorPush` 方法用于开启荣耀推送。

#### 修复

- 修复调用 `ChatManager#getThreadConversation` 报错；
- 修复 `ChatMessage#chatThread` 方法报错;
- 修复 `ChatRoomEventHandler#onSpecificationChanged` 回调不执行；
- 修复 `ChatThreadManager#fetchChatThreadMembers` 崩溃；
- 修复特殊场景下，安卓平台退出后再登录会丢失聊天室监听事件问题；
- 修复编辑消息后，离线用户上线后拉取历史消息，消息体中缺乏 `from` 属性的问题。

## v4.1.0 2023-8-16

#### 新增特性

- 新增[自定义设备的平台和名称功能](/v4/flutter/multi_device.html#设置登录设备的名称)；
  - 新增 `ChatOptions#osType` 属性和 `ChatOptions#deviceName` 属性，用户设置设备类型和设备名称。
- 新增 [发送](/v4/flutter/message_send.html#发送合并消息) 和 [接收合并转发消息功能](/v4/flutter/message_receive.html#接收合并消息)：
  - 新增 `Combine` 消息类型，用于合并转发消息；
  - 新增 `ChatManager#fetchCombineMessageDetail` 方法，获取合并消息中的原始消息列表;
- 新增[消息编辑功能](/v4/flutter/message_modify.html)：
  - 新增 `ChatManager#modifyMessage` 方法用户编辑已发送的消息，目前只支持文本消息;
  - 新增 `ChatEventHandler#onMessageContentChanged` 回调，用户监听消息编辑实现；
- 新增[会话置顶功能](/v4/flutter/conversation_pin.html#置顶-取消置顶会话)：
  - 新增 `ChatManager#pinConversation` 方法，实现在服务器会话列表中置顶/取消置顶会话；
  - 新增 `ChatManager#fetchPinnedConversations` 方法，从服务器获取已置顶会话；
- [以下方法新增支持用户 token](/v4/flutter/multi_device.html#获取指定账号的在线登录设备列表)：  
  - 新增 `ChatClient#fetchLoggedInDevices` 方法，可使用 token 获取已登录的设备列表；
  - 新增 `ChatClient#kickDevice` 方法，可以使用 token 踢掉指定设备；
  - 新增 `ChatClient#kickAllDevices` 方法，可以使用 token 踢掉所有已登录设备；
- 新增 `ChatManager#fetchConversation` 方法，[获取服务器会话列表](/v4/flutter/conversation_list.html#从服务器分页获取会话列表)，原方法 `ChatManager#getConversationsFromServer` 作废；
- 新增 `ChatMessage#receiverList` 属性，用于在群组/聊天室中[发送定向消息](/v4/flutter/message_target.html)；

#### 优化

- 离开聊天室回调 `ChatRoomEventHandler#onRemovedFromChatRoom` 中增加离开原因;
- 被其他设备踢下线 `ConnectionEventHandler#onUserDidLoginFromOtherDevice` 回调中增加操作人的设备名称 `deviceName`;

#### 修复

- 修复 ios 中无法收到 `ConnectionEventHandler#onConnected` 和 `ConnectionEventHandler#onDisconnected` 的问题；
- 修复某些场景下，发送方发送 Android 消息时添加的 string 类型扩展属性在接收方侧变为 int 类型的问题。

## v4.0.2

#### 新增特性

- [新增管理群成员属性功能](/v4/flutter/group_members.html#管理群成员的自定义属性)：
    - 新增 `GroupManager#setMemberAttributes` 方法，用于设置群成员属性；
    - 新增 `GroupManager#fetchMemberAttributes` 和 `GroupManager#fetchMembersAttributes` 方法用于用户获取群成员属性；
    - 新增 `GroupEventHandler#onAttributesChangedOfGroupMember` 群成员属性变更回调;
- 新增 `ChatManager#fetchHistoryMessagesByOption` 方法，用于[根据消息拉取参数配置类（`FetchMessageOptions`）从服务器分页获取指定会话的历史消息](/v4/flutter/message_retrieve.html#从服务器获取指定会话的消息)。`FetchMessageOptions` 类中包括起始时间戳、消息类型和消息发送方等参数；
- 新增 `Conversation#deleteMessagesWithTs` 方法，用于从本地数据库中删除指定时间段内的消息；
- 新增 `Message#deliverOnlineOnly` 属性用于设置只向在线用户投递消息；

#### 修复

- 修复安卓热重载（hot reload）后回调多次的问题；
- 修复 iOS 获取聊天室属性 key 传 null 导致的崩溃问题；

#### 优化

- 为`ChatManager#fetchHistoryMessages` 方法增加获取方向；

## v4.0.0+7

#### 修复

- 修复初始化无返回的问题。

## v4.0.0+6

#### 修复

- 修复下载附件结束后状态不准确的问题。

## v4.0.0+5

#### 修复

- 修复下载附件回调不执行。

## v4.0.0+4

#### 修复

- 安卓构建视频消息崩溃的问题。

## v4.0.0+3

#### 修复

- 安卓 `onRemovedFromChatRoom` 不回调。

## v4.0.0+2

#### 修复

- 修复`List<String>?` 转换失败；
- 修复图片消息和视频消息转换失败；

## v4.0.0

#### 新增特性

- 依赖的原生平台 `iOS` 和 `Android` 的 SDK 升级为 v4.0.0 版本。
- 新增 `ChatManager#fetchConversationListFromServer` 方法实现从服务器分页获取会话列表。
- 新增 `ChatMessage#chatroomMessagePriority` 属性实现聊天室消息优先级功能，确保高优先级消息优先处理。

#### 优化

修改发送消息结果的回调由 `ChatMessage#setMessageStatusCallBack` 修改为 `ChatManager#addMessageEvent`。

#### 修复

修复 `ChatManager#deleteMessagesBeforeTimestamp` 执行失败的问题。

## v3.9.9+1

#### 修复

1. 修复 ios 群已读回执不执行；

#### 新增特性

1. 增加会话根据时间删除服务器漫游消息 api `ChatConversation#removeServerMessageBeforeTimeStamp(timestamp)`。

## v3.9.9

#### 修复：

1.修复极端情况下 SDK 崩溃的问题。

## v3.9.7+4

#### 修复

1. 安卓不执行 onGroupDestroyed 回调；
2. 构造位置消息时无法设置 buildingName；

## v3.9.7+3

#### 修复

1. 安卓不会执行 onAutoAcceptInvitationFromGroup 回调；

## v3.9.7+2

#### 修复

1. 修复 StartCallback() 不会回调的问题；
2. 修复 iOS 根据时间获取消息失败的问题；

## v3.9.7+1

#### 修复

1. 修复 安卓 fcm send id 偶现为空的问题；
2. 修复 安卓 `SilentModeResult` expireTs 为空的问题；

## v3.9.7

#### 新增特性

1. 新增聊天室自定义属性功能。
2. 新增 `areaCode` 方法限制连接边缘节点的范围。
3. `ChatGroup` 中增加 `isDisabled` 属性显示群组禁用状态，需要开发者在服务端设置。该属性在调用 `ChatGroupManager` 中的 `fetchGroupInfoFromServer` 方法获取群组详情时返回。

#### 优化

1. 移除 SDK 一部分冗余日志。

#### 修复

1. 修复极少数场景下，从服务器获取较大数量的消息时失败的问题。
2. 修复数据统计不正确的问题。
3. 修复极少数场景下打印日志导致的崩溃。

## v3.9.5

- 将 AddManagerListener 方法标为过期；
- 增加 customEventHandler；
- 添加 EventHandler；
- 增加 PushTemplate 方法；
- 增加 Group isDisabled 属性；
- 增加 PushConfigs displayName 属性；
- 修改 Api references;
- 升级原生依赖为 3.9.5

## v3.9.4+3

- 修复 安卓端 `loadAllConversations` crash.

## v3.9.4+2

- 修复 `ChatClient.getInstance.startCallback()` 执行时安卓偶现崩溃；

## v3.9.4+1

- 增加 ChatSilentMode;

## v3.9.4

- 移除过期 Api；

## v3.9.3

- 新增 thread 实现；
- 修复部分 bug；
- 依赖原生 sdk 版本为 3.9.3

## v3.9.2

- 增加 Reaction 实现；
- 增加举报功能；
- 增加获取群组已读 api；
- 添加下载群文件进度回调；
- 修复下载视频偶现失败；
- 修复获取群免打扰详情失败；
- 修复 startCallback 是 ios 偶现 crash;

## v3.9.1

- 增加 用户在线状态 (Presence) 订阅功能；
- 增加 翻译 功能更新，增加自动翻译接口。用户可以按需翻译，和发消息自动翻译。

## v3.9.0+2

- 修改用户退出/离线回调;
  - ConnectionEventHandler#onConnected: 长连接恢复;
  - ConnectionEventHandler#onDisconnected: 长连接断开;
  - ConnectionEventHandler#onUserDidLoginFromOtherDevice: 当前账号在其他设备登录;
  - ConnectionEventHandler#onUserDidRemoveFromServer: 当前账号被服务器删除;
  - ConnectionEventHandler#onUserDidForbidByServer: 当前账号登录被服务器拒绝;
  - ConnectionEventHandler#onUserDidChangePassword: 当前账号密码变更;
  - ConnectionEventHandler#onUserDidLoginTooManyDevice: 当前账号登录太多设备;
  - ConnectionEventHandler#onUserKickedByOtherDevice: 当前账号被登录的其他设备设置下线;
  - ConnectionEventHandler#onUserAuthenticationFailed: 当前账号鉴权失败;
- 依赖原生 sdk 版本为 3.9.2.1；
- 修复 ios group ack 问题；

## v3.9.0+1

- 修复 message.attribute 不准;

- 增加 ChatClient.getInstance.startCallback() 方法

  ```dart
  ChatClient.getInstance.startCallback();
  ```

  只有调用该方法后，`ChatContactEventHandler`、 `ChatGroupEventHandler` 、 `ChatRoomEventHandler` 回调才会开始执行;

- 修复删除聊天室白名单成员失败;

## v3.9.0

- 增加单人推送免打扰接口；

- 增加 api referance;

- 增加 renewToken api;

- 修改消息 callback 方式；

- iOS 移除自动绑定 deviceToken，如需使用，需要在 iOS 端单独增加；

- android 移除多余权限；

- 修改已知 bug；

## v3.8.9

- 增加单聊消息免打扰；
- 去除不必要的信息收集；
- 修复安卓某些场景下数据库损坏导致崩溃；
- 移除对 FCM11.4.0 的依赖；
- 修复安卓 WAKE_LOCK 权限导致的崩溃；
- 增加用户被全局禁言时发消息错误码；
- 增强数据传输安全性；
- 增强本地数据存储安全性；
- 新增使用 Token 登录时，Token 过期的回调；
- 修复拉取历史漫游消息不全的 bug；
- 默认使用 https；
- 优化登录速度；

## v3.8.3+9

- 将设置推送相关操作从 ChatPushConfigs 中移到 ChatPushManager 中；
- 修复已知 bug；

## v3.8.3+8

- 修复 ios 使用 token 登录失败；
- 修改 Login 方法和 Logout 方法返回值；

## v3.8.3+6

- 修改 ChatPushConfig 为 ChatPushConfigs;
- 删除 ChatOptions 中的 ChatPushConfig.设置推送证书时直接调用 ChatOptions 即可;
- ChatGroup 中移除 ShareFiles，如果需要获取共享文件，请调用 Api:
  `ChatClient.getInstance.groupManager.getGroupFileListFromServer(groupId)`
- 将 isConnected 和 isLoginBefore、Token 改为从原生获取；
- 修复安卓设置群组免打扰失效的问题；
- 修复获取公开群 crash 的问题；
- 修改 throw error 的逻辑；
- 修改构造文本消息时的方法，需要传入参数名；
- 修改部分原生方法逻辑；
- 调整项目目录结构；
- 将`onConversationRead`回调方法参数改为必选；

## v3.8.3+5

- 更新安卓依赖原生 sdk 版本；
- 修复获取本地群组 crash；

## v3.8.3+4

- 修复消息 attribute 类型变为 bool 类型；
- 修复群组免打扰属性不准；
- 修复 ios importMessages 方法 bug；
- 修复群、聊天室禁言时不执行回调的 bug；
- 修复下载方法不执行 callback；
- 构造文件消息提供设置文件大小属性；
- 修改`ChatGroupEventHandler` 为 `ChatGroupEventHandler`

## v3.8.3+3

- 修复安卓下 resendMessage 方法发送失败时不回调 onError；
- 修复 fetchChatRoomMembers 返回类型错误；

## v3.8.3+2

- 增加群组已读回执；
- 不在提供 ChatContact 类，直接返回 String 类型 username;

## v3.8.3

- 增加用户属性；
- 修复已知 bug；

## v1.0.0

- 用户管理；
- 群组管理；
- 聊天室管理；
- 会话管理；
- 通讯录管理；
- 推送管理；
