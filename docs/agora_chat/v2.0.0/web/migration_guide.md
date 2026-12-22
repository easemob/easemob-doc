# Agora Chat Web SDK 1.x 到 2.0.0 迁移指南

本文档介绍如何将使用 `agora-chat` 的应用从 Web SDK 1.x 迁移至 2.0.0。各模块的旧接口、新接口和参数对照见后文，改完后用文末检查清单核对。

## 核心变化概览

| 维度 | 旧 SDK | 新 SDK |
| :--- | :--- | :--- |
| 初始化入口 | `new SDK.connection({ appId })` | `ChatClient.init({ appId })` |
| API 挂载方式 | API 主要挂载在 `conn` 实例上。 | 按功能拆分到各 Manager，例如 `client.chatManager`、`client.groupManager`。 |
| Manager 使用方式 | 无需显式注册 Manager。 | 初始化时通过 `managers` 注册，或初始化后通过 `.use()` 注册。 |
| 消息创建 | `WebIM.message.create({ type, ... })` | `client.chatManager.createXxxMessage(...)` |
| 消息发送 | `conn.send(msg)` | `client.chatManager.sendMessage(msg, options?)` |
| 会话标识 | `to` + `chatType` | `conversationId` + `conversationType` |
| 返回值 | 多数 REST API 返回 `Promise<AsyncResult<T>>`。 | 多数 API 直接返回 `Promise<T>` 或同步业务对象。 |
| 事件系统 | 按消息类型分发事件，群组和聊天室事件通过聚合事件区分操作。 | 消息统一通过 `onMessage` 分发，群组、聊天室等事件拆分为独立事件名。 |
| 类型校验 | 弱类型或运行时松散校验。 | 提供更完整的 TypeScript 类型和参数校验。 |

## Manager 映射关系

| 旧 SDK 能力 | 新 SDK Manager | 说明 |
| :--- | :--- | :--- |
| 消息创建、消息发送、会话、历史消息、回执、撤回、表情回复（Reaction）、消息翻译等 | `client.chatManager` | 负责消息和会话相关能力。 |
| 好友列表、好友申请、黑名单等 | `client.contactManager` | 负责用户关系管理。 |
| 用户属性、用户属性订阅等 | `client.userInfoManager` | 负责用户属性相关能力。 |
| 群组创建、群信息、群成员、群公告、群共享文件等 | `client.groupManager` | 负责群组相关能力。 |
| 聊天室列表、详情、成员、公告、自定义属性等 | `client.chatRoomManager` | 负责聊天室相关能力。 |
| 在线状态（Presence）发布、订阅、查询等 | `client.presenceManager` | 负责 Presence 相关能力。 |
| 消息话题（Thread）创建、加入、退出、成员和消息等 | `client.chatThreadManager` | 负责 Thread 相关能力。 |
| 离线推送、免打扰、推送语言等 | `client.pushManager` | 负责推送相关能力。 |

## 安装与初始化迁移

### 旧版 SDK 用法

```typescript
import SDK from 'agora-chat';

const conn = new SDK.connection({
  appId: 'yourAppId',
  delivery: true,
  isFixedDeviceId: true,
});

conn.addEventHandler('handler', { onConnected: () => {} });
```

### 新版 SDK 用法

```typescript
import {
  ChatClient,
  ChatManager,
  ContactManager,
  GroupManager,
} from 'agora-chat';

const client = ChatClient.init({
  appId: 'yourAppId',
  useFixedDeviceId: true,
  enableDeliveryReceipt: true,
  managers: [ChatManager, ContactManager, GroupManager],
});

client.addEventHandler('handler', { onConnected: () => {} });
```

也可以通过 `.use()` 按需注册 Manager：

```typescript
const client = ChatClient.init({ appId: 'yourAppId' })
  .use(ChatManager)
  .use(ContactManager)
  .use(GroupManager);
```

### 初始化参数对照

| 旧参数 | 新参数 | 说明 |
| :--- | :--- | :--- |
| `appId` | `appId` | 保持一致。 |
| `isFixedDeviceId` | `useFixedDeviceId` | 参数重命名。默认 `true`，同一浏览器内复用固定设备标识。 |
| `delivery` | `enableDeliveryReceipt` | 参数重命名，用于开启送达回执。 |
| `isHttpDNS` | - | 新 SDK 默认处理，无需显式配置。 |
| `useOwnUploadFun` | `useCustomAttachmentUpload` | 参数重命名。 |
| `useReplacedMessageContents` | `useReplacedMessageContents` | 保持一致。 |
| `customDeviceName` | `customDeviceName` | 仅在同时设置 `customOSPlatform` 时生效。 |
| `customOSPlatform` | `customOSPlatform` | 保持一致。 |
| `apiUrl` / `url` | `serviceConfig` | 服务地址配置合并为对象。 |
| `autoReconnectNumMax` | - | 新 SDK 内置重连策略，无需配置。 |
| `isDebug` | `setLogLevel` | 使用公开函数设置日志级别，详见[日志](log.html)。 |

### 注意事项

- 如果业务代码需要使用 `client.chatManager`、`client.groupManager` 等模块，必须先注册对应 Manager。
- 如需送达回执，接收方初始化时需设置 `enableDeliveryReceipt: true`。

## 登录与登出迁移

### 旧版 SDK 用法

```typescript
await conn.open({
  user: 'userId',
  accessToken: 'token',
});

conn.close();
```

### 新版 SDK 用法

```typescript
await client.login({
  userId: 'userId',
  token: 'token',
});

await client.logout();
```

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.open({ user, accessToken })` | `client.login({ userId, token })` | 方法和参数均调整。 |
| `conn.close()` | `client.logout()` | 方法重命名，且返回 `Promise<void>`。 |
| `conn.renewToken(token)` | `client.renewToken(token)` | 方法名不变，返回 `{ token, expireAt }`。 |
| `conn.isOpened()` | `client.getConnectionState()` | 用连接状态接口替代。 |

### 注意事项

- Token 即将过期时，SDK 会触发 `onTokenWillExpire` 事件，业务侧应获取新 Token 并调用 `client.renewToken(newToken)`。
- `useFixedDeviceId` 会影响同一浏览器多标签页是否被视为同一设备，迁移多端互踢逻辑时需要同步检查。

## 事件监听迁移

### 变更说明

事件注册和移除方式仍为 `addEventHandler` / `removeEventHandler`。但新版 SDK 对部分事件进行了拆分和重命名，消息事件也从按类型分发调整为统一通过 `onMessage` 分发。

### 注册方式

```typescript
// 旧 SDK
conn.addEventHandler('handlerId', {
  onConnected: () => {},
});

conn.removeEventHandler('handlerId');

// 新 SDK
client.addEventHandler('handlerId', {
  onConnected: () => {},
});

client.removeEventHandler('handlerId');
```

部分 Manager 也提供自己的事件监听入口，例如：

```typescript
client.chatManager.addEventHandler('chat-handler', {
  onMessage: (message) => {},
});

client.groupManager.addEventHandler('group-handler', {
  onMembersJoined: (event) => {},
});
```

### 消息事件对照

| 旧 SDK 事件 | 新 SDK 事件 | 说明 |
| :--- | :--- | :--- |
| `onTextMessage(msg)` | `onMessage(message)` | 通过 `message.type === 'text'` 判断文本消息。 |
| `onImageMessage(msg)` | `onMessage(message)` | 通过 `message.type === 'image'` 判断图片消息。 |
| `onAudioMessage(msg)` | `onMessage(message)` | 语音消息类型由 `'audio'` 改为 `'voice'`，通过 `message.type === 'voice'` 判断。 |
| `onVideoMessage(msg)` | `onMessage(message)` | 通过 `message.type === 'video'` 判断视频消息。 |
| `onFileMessage(msg)` | `onMessage(message)` | 通过 `message.type === 'file'` 判断文件消息。 |
| `onLocationMessage(msg)` | `onMessage(message)` | 通过 `message.type === 'location'` 判断位置消息。 |
| `onCmdMessage(msg)` | `onMessage(message)` | 通过 `message.type === 'cmd'` 判断命令消息。 |
| `onCustomMessage(msg)` | `onMessage(message)` | 通过 `message.type === 'custom'` 判断自定义消息。 |
| `onCombineMessage(msg)` | `onMessage(message)` | 通过 `message.type === 'combine'` 判断合并消息。 |
| `onMessage(msgs[])` | `onMessage(message)` | 旧 SDK 可能返回消息数组，新 SDK 按单条消息分发。 |

### 消息事件迁移示例

```typescript
// 旧 SDK
conn.addEventHandler('message-handler', {
  onTextMessage: (msg) => handleText(msg),
  onImageMessage: (msg) => handleImage(msg),
});

// 新 SDK
client.chatManager.addEventHandler('message-handler', {
  onMessage: (message) => {
    switch (message.type) {
      case 'text':
        handleText(message);
        break;
      case 'image':
        handleImage(message);
        break;
    }
  },
});
```

### 连接事件对照

| 旧 SDK 事件 | 新 SDK 事件 | 说明 |
| :--- | :--- | :--- |
| `onConnected` | `onConnected` | 保持一致。 |
| `onDisconnected` | `onDisconnected` | 保持一致。 |
| `onReconnecting` | `onConnecting` | 事件名调整。 |
| `onTokenWillExpire` | `onTokenWillExpire` | 保持一致。 |
| `onTokenExpired` | `onTokenExpired` | 保持一致。 |
| `onOnline` | - | 已移除。 |
| `onOffline` | - | 已移除。 |
| `onError` | - | 已移除，建议通过 Promise reject 和类型化错误处理。 |

### 消息操作事件对照

| 旧 SDK 事件 | 新 SDK 事件 | 说明 |
| :--- | :--- | :--- |
| `onRecallMessage` | `onMessageRecalled` | 事件名调整。 |
| `onModifiedMessage` | `onMessageUpdated` | 事件名调整。 |
| `onChannelMessage` | `onMultiDeviceConversation` | 原事件已移除，且不再发给会话对端。只有当前用户的其他设备会收到：清空一个会话未读数时 `operation` 为 `CONVERSATION_UNREAD_MESSAGE_COUNT_CLEARED`，清空全部会话未读数时为 `ALL_CONVERSATIONS_UNREAD_MESSAGE_COUNT_CLEARED`。 |
| `onDeliveredMessage` | `onMessageDelivered` | 对应消息送达事件。 |
| `onReceivedMessage` | - | 已移除。 |
| `onMessagePinEvent` | `onPinnedMessageChanged` | 事件名调整。 |
| `onReactionChange` | `onReactionChanged` | 事件名调整。 |
| `onStatisticMessage` | - | 已移除。 |

### 群组事件迁移

旧版 SDK 使用 `onGroupEvent` 加 `operation` 字段区分群组事件。新版 SDK 将群组事件拆分为独立事件名。

```typescript
// 旧 SDK
conn.addEventHandler('group-handler', {
  onGroupEvent: (event) => {
    switch (event.operation) {
      case 'inviteToJoin':
        break;
      case 'memberPresence':
        break;
      case 'removeMember':
        break;
    }
  },
});

// 新 SDK
client.groupManager.addEventHandler('group-handler', {
  onInvitationReceived: (event) => {},
  onMembersJoined: (event) => {},
  onUserRemoved: (event) => {},
});
```

| 旧 `operation` | 新事件名 |
| :--- | :--- |
| `inviteToJoin` | `onInvitationReceived` |
| `acceptInvite` | `onInvitationAccepted` |
| `rejectInvite` | `onInvitationDeclined` |
| `requestToJoin` | `onRequestToJoinReceived` |
| `acceptRequest` | `onRequestToJoinAccepted` |
| `joinPublicGroupDeclined` | `onRequestToJoinDeclined` |
| `directJoined` | `onAutoAcceptInvitationFromGroup` |
| `removeMember` | `onUserRemoved` |
| `destroy` | `onGroupDestroyed` |
| `memberPresence` / `membersPresence` | `onMembersJoined` |
| `memberAbsence` / `membersAbsence` | `onMembersExited` |
| `muteMember` | `onMuteListAdded` |
| `unmuteMember` | `onMuteListRemoved` |
| `muteAllMembers` / `unmuteAllMembers` | `onAllMemberMuteStateChanged` |
| `setAdmin` | `onAdminAdded` |
| `removeAdmin` | `onAdminRemoved` |
| `changeOwner` | `onOwnerChanged` |
| `updateAnnouncement` / `deleteAnnouncement` | `onAnnouncementChanged` |
| `uploadFile` | `onSharedFileAdded` |
| `deleteFile` | `onSharedFileDeleted` |
| `updateInfo` | `onGroupInfoChanged` |
| `addUserToAllowlist` | `onAllowListAdded` |
| `removeAllowlistMember` | `onAllowListRemoved` |
| `memberAttributesUpdate` | `onGroupMemberAttributeChanged` |

> 说明：旧 `operation` 中的 `memberPresence` / `membersPresence` 表示成员加入，对应 `onMembersJoined`；`memberAbsence` / `membersAbsence` 表示成员离开，对应 `onMembersExited`。

### 聊天室事件迁移

旧 SDK 使用 `onChatroomEvent` 加 `operation` 字段区分聊天室事件。新版 SDK 通过 `client.chatRoomManager.addEventHandler` 注册聊天室事件监听器，并使用独立事件名。

```typescript
// 旧 SDK
conn.addEventHandler('chatroom-handler', {
  onChatroomEvent: (event) => {
    switch (event.operation) {
      case 'memberPresence':
        break;
      case 'removeMember':
        break;
    }
  },
});

// 新 SDK
client.chatRoomManager.addEventHandler('chatroom-handler', {
  onMembersJoined: (event) => {},
  onRemovedFromChatRoom: (event) => {},
});
```

| 旧 `operation` | 新事件名 |
| :--- | :--- |
| `destroy` | `onChatRoomDestroyed` |
| `memberPresence` / `membersPresence` | `onMembersJoined` |
| `memberAbsence` / `membersAbsence` | `onMembersExited` |
| `removeMember` | `onRemovedFromChatRoom` |
| `muteMember` | `onMuteListAdded` |
| `unmuteMember` | `onMuteListRemoved` |
| `muteAllMembers` / `unmuteAllMembers` | `onAllMemberMuteStateChanged` |
| `addUserToAllowlist` | `onAllowListAdded` |
| `removeAllowlistMember` | `onAllowListRemoved` |
| `setAdmin` | `onAdminAdded` |
| `removeAdmin` | `onAdminRemoved` |
| `changeOwner` | `onOwnerChanged` |
| `updateAnnouncement` / `deleteAnnouncement` | `onAnnouncementChanged` |
| `updateInfo` | `onChatRoomInfoChanged` |
| `updateChatRoomAttributes` | `onAttributesUpdate` |
| `removeChatRoomAttributes` | `onAttributesRemoved` |

### 好友事件对照

| 旧 SDK 事件 | 新 SDK 事件 | 说明 |
| :--- | :--- | :--- |
| `onContactInvited` | `onContactInvited` | 保持一致。 |
| `onContactAgreed` | `onContactAgreed` | 保持一致。 |
| `onContactRefuse` | `onContactRefuse` | 保持一致。 |
| `onContactDeleted` | `onContactDeleted` | 保持一致。 |
| `onContactAdded` | `onContactAdded` | 保持一致。 |

### 多设备事件迁移

旧 SDK 使用统一的 `onMultiDeviceEvent`。新版 SDK 按业务类型拆分多设备事件。

| 旧 SDK               | 新 SDK                        | 说明                                                         |
| :--- | :--- | :--- |
| `onMultiDeviceEvent` | `onMultiDeviceContact`        | 监听多设备好友事件，例如，其他设备添加、删除好友，接受或拒绝好友申请等。 |
| `onMultiDeviceEvent` | `onMultiDeviceGroup`          | 监听多设备群组事件，例如，其他设备创建群组、加入或退出群组、修改群组信息、管理群成员等。 |
| `onMultiDeviceEvent` | `onMultiDeviceThread`         | 监听多设备消息话题事件，例如，其他设备创建、加入、退出、解散消息话题或修改消息话题的信息等。 |
| `onMultiDeviceEvent` | `onMultiDeviceConversation`   | 监听多设备会话事件，例如，其他设备设置或取消会话置顶、添加或移除会话标记等。 |
| `onMultiDeviceEvent` | `onMultiDeviceMessageRemoved` | 监听多设备消息删除事件，例如，其他设备删除服务端历史消息后，当前设备收到对应同步通知。 |

## 返回值与错误处理迁移

### 变更说明

旧 SDK 多数 REST API 返回 `Promise<AsyncResult<T>>`，业务数据通常需要从 `.data` 中读取。新版 SDK 多数接口直接返回业务对象或业务数组。

### 返回值写法对照

```typescript
// 旧 SDK
const result = await conn.getGroupInfo({ groupId: 'group1' });
const oldGroupInfo = result.data[0];

// 新 SDK
const groupInfo = await client.groupManager.getGroupInfo({ groupId: 'group1' });
```

### 常见返回值变化

| 旧 SDK 返回 | 新 SDK 返回 | 说明 |
| :--- | :--- | :--- |
| `AsyncResult<UserId[]>` | `ReadonlyArray<Contact>` | 好友列表返回好友对象。 |
| `AsyncResult<GroupDetailInfo[]>` | `GroupDetail` | 群组详情直接返回详情对象。 |
| `AsyncResult<{ groupId }>` | `CreateGroupResult` | 创建群组直接返回业务结果。 |
| `AsyncResult<SendMsgResult>` | `Message` | 发送消息后返回完整消息对象。 |
| `AsyncResult<ServerConversations>` | `ReadonlyArray<ConversationItem>` 或 `Promise<ReadonlyArray<ConversationItem>>` | `getConversationList` 同步返回本地数组，内部刷新方法异步返回快照数组。两者均无分页对象或下一页游标。 |

### 错误处理写法

旧 SDK 可通过 `onError` 或 Promise reject 处理错误。新版 SDK 移除了全局 `onError` 事件，建议通过 `try...catch` 捕获 Promise reject，并结合 SDK 错误类型处理。

```typescript
import { SDKError, ValidationError } from 'agora-chat';

try {
  await client.chatManager.sendMessage(message);
} catch (error) {
  if (error instanceof ValidationError) {
    // 参数校验错误。
  } else if (error instanceof SDKError) {
    // SDK 或服务端业务错误，可根据 error.code 处理。
  } else {
    // 其他未知错误。
  }
}
```

## 消息创建与发送迁移

### 变更说明

旧 SDK 通过 `WebIM.message.create` 结合 `type` 字段创建不同类型的消息。新版 SDK 将消息创建拆分为多个类型化方法，例如 `createTextMessage`、`createImageMessage`、`createCustomMessage` 等。发送消息统一调用 `client.chatManager.sendMessage`。

### 旧版 SDK 用法

```typescript
const msg = WebIM.message.create({
  type: 'txt',
  to: 'user2',
  chatType: 'singleChat',
  msg: 'Hello!',
  ext: { key: 'value' },
});

const result = await conn.send(msg);
```

### 新版 SDK 用法

```typescript
const msg = client.chatManager.createTextMessage({
  conversationId: 'user2',
  conversationType: 'singleChat',
  content: 'Hello!',
  ext: { key: 'value' },
});

const sentMessage = await client.chatManager.sendMessage(msg);
```

### 消息创建方法对照

| 旧 SDK `type` | 新 SDK 方法 | 主要参数变化 |
| :--- | :--- | :--- |
| `'txt'` | `createTextMessage` | `msg` 改为 `content`。 |
| `'img'` | `createImageMessage` | 通过图片消息参数传入文件或资源信息。 |
| `'audio'` | `createVoiceMessage` | 消息类型由 `'audio'` 改为 `'voice'`，`length` 改为 `duration`。 |
| `'video'` | `createVideoMessage` | `length` 改为 `duration`。 |
| `'file'` | `createFileMessage` | 通过文件消息参数传入文件或资源信息。 |
| `'loc'` | `createLocationMessage` | `lat` / `lng` 改为 `latitude` / `longitude`，`addr` 改为 `address`。 |
| `'cmd'` | `createCmdMessage` | `action` 继续表示命令动作。 |
| `'custom'` | `createCustomMessage` | 使用自定义消息事件和自定义参数。 |
| `'combine'` | `createCombineMessage` | 用于创建合并转发消息。 |

### 会话标识对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `to` | `conversationId` | 单聊为用户 ID，群聊为群组 ID，聊天室为聊天室 ID。 |
| `chatType` | `conversationType` | 取值为 `'singleChat'`、`'groupChat'` 或 `'chatRoom'`。 |

### 注意事项

- 聊天室消息可设置 `priority`，消息量较大时低优先级消息可能被丢弃。
- 附件上传进度、成功和失败处理应迁移到新版 SDK 支持的发送流程或 Promise 错误处理逻辑中。

## 会话 API 迁移

### 变更说明

会话相关 API 迁移到 `client.chatManager`。建议使用登录后自动同步，在 `onSyncDataFinished` 中确认 `dataType` 为 `conversation` 且 `status` 为 `success` 后，再调用 `getConversationList` 读取本地非空会话。

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.getServerConversations(params)` | 登录后自动同步，监听 `onSyncDataFinished` | 同步成功后调用 `chatManager.getConversationList()`，无需传入分页游标。 |
| - | `chatManager.getConversationList(filter?)` | 同步返回本地会话数组 `ReadonlyArray<ConversationItem>`，支持按置顶、标记等条件筛选。 |
| `conn.deleteConversation({ channel, chatType, deleteRoam })` | `chatManager.deleteConversation({ conversationId, conversationType, deleteRoamingMessages })` | 参数重命名。 |
| `conn.pinConversation({ conversationId, conversationType, isPinned })` | `chatManager.setConversationPinned({ conversationId, conversationType, isPinned })` | 方法重命名。 |
| `conn.getServerPinnedConversations(params)` | `chatManager.getConversationList({ isPinned: true })` | 从本地会话列表缓存筛选置顶会话。如需使用本次登录同步的结果，请等待会话列表同步成功。 |
| `conn.markConversation({ conversations, mark, isMarked })` | `chatManager.addConversationMark(params)` / `chatManager.removeConversationMark(params)` | 拆分为添加标记和移除标记两个接口。 |
| `conn.getServerConversationsByFilter({ filter: { mark } })` | `chatManager.getConversationList({ mark })` | 从本地会话列表缓存按标记筛选会话。如需使用本次登录同步的结果，请等待会话列表同步成功。 |
| - | `chatManager.clearConversationUnreadMessageCount(params)` | 清空指定会话未读数。 |
| - | `chatManager.clearAllConversationUnreadMessageCount()` | 清空全部会话未读数。 |
| - | `chatManager.setCurrentConversation(params)` | 设置当前会话。 |
| - | `chatManager.resetCurrentConversation()` | 清除当前会话。 |

## 用户属性 API 迁移

### 变更说明

用户属性相关 API 从 `conn.xxx` 迁移到 `client.userInfoManager.xxx`。订阅非好友用户的属性变化前，需 Contact [support@agora.io](mailto:support@agora.io) 开通相应服务。

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.updateOwnUserInfo(params)` | `userInfoManager.updateOwnInfo(params)` | 方法重命名。 |
| `conn.updateOwnUserInfo('nickname', value)` | `userInfoManager.updateOwnInfoByAttribute('nickname', value)` | 按单个属性更新。 |
| `conn.fetchUserInfoById({ userId })` | `userInfoManager.getUserInfoByUserId({ userIds })` | 参数改为用户 ID 数组。 |
| - | `userInfoManager.getUserInfoByAttribute({ userIds, attributes })` | 按指定属性查询用户属性。 |
| - | `userInfoManager.subscribeUsersInfo({ userIds })` | 订阅用户属性变更。 |
| - | `userInfoManager.unsubscribeUsersInfo({ userIds })` | 取消订阅用户属性变更。 |
| - | `userInfoManager.getSubscribedUsers()` | 获取已订阅的用户列表。 |

## 用户关系 API 迁移

### 变更说明

用户关系相关 API 从 `conn.xxx` 迁移到 `client.contactManager.xxx`。新版 SDK 中部分参数改为对象形式，好友列表返回值也从用户 ID 数组调整为好友对象数组。

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.getContacts()` | `contactManager.getContacts()` | 返回 `Contact[]`，包含好友备注等信息。 |
| `conn.getAllContacts()` | `contactManager.getContacts()` | 新 SDK 使用同一接口获取好友列表。 |
| `conn.addContact(to, msg)` | `contactManager.addContact({ userId })` | 参数对象化。 |
| `conn.deleteContact(to)` | `contactManager.deleteContact({ userId })` | 参数对象化。 |
| `conn.acceptInvitation(to)` | `contactManager.acceptContactInvite({ userId })` | 方法重命名。 |
| `conn.declineInvitation(to)` | `contactManager.declineContactInvite({ userId })` | 方法重命名。 |
| `conn.setContactRemark({ userId, remark })` | `contactManager.setContactRemark({ userId, remark })` | 能力保留。 |
| `conn.getBlocklist()` | `contactManager.getBlocklist()` | 返回 `UserInfo[]`。 |
| `conn.addUsersToBlocklist({ name })` | `contactManager.addUsersToBlocklist({ userIds })` | `name` 改为 `userIds`，支持批量。 |
| `conn.removeUserFromBlocklist({ name })` | `contactManager.removeUserFromBlocklist({ userIds })` | `name` 改为 `userIds`，支持批量。 |

## 群组 API 迁移

### 变更说明

创建群组、申请入群等操作使用 `client.groupManager`。对于指定群组，先获取 `Group` 对象，再调用下表中的实例方法，无需重复传入 `groupId`。

```typescript
const group = client.groupManager.getGroup('group1');
```

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.createGroupVNext(params)` | `groupManager.createGroup(params)` | 方法重命名。 |
| `conn.getGroupInfo({ groupId })` | `groupManager.getGroupInfo({ groupId })` | 能力保留。 |
| `conn.getJoinedGroups(params)` | `groupManager.getJoinedGroupList()` | 获取已加入群组列表。 |
| `conn.modifyGroup(params)` | `group.updateInfo({ name, description, avatar, ext })` / `group.updateConfigs({ maxMembers })` | 分别修改群组基础资料和配置。 |
| `conn.destroyGroup({ groupId })` | `group.destroy()` | 能力保留。 |
| `conn.leaveGroup({ groupId })` | `group.leave()` | 能力保留。 |
| `conn.changeGroupOwner(params)` | `group.changeOwner({ newOwner })` | 能力保留。 |
| `conn.inviteUsersToGroup(params)` | `groupManager.inviteUsersToGroup({ groupId, userIds })` | `users` 改为 `userIds`。 |
| `conn.joinGroup({ groupId, message })` | `groupManager.joinGroup({ groupId, message })` | 能力保留，`message` 为可选入群申请附言。 |
| `conn.getGroupMembers({ groupId, cursor, limit })` | `group.getMembers({ cursor, pageSize })` | `limit` 改为 `pageSize`。 |
| `conn.removeGroupMembers(params)` | `group.removeMembers({ userIds })` | 成员 ID 参数统一为 `userIds`。 |
| `conn.setGroupAdmin({ groupId, username })` | `group.addAdmin({ userId })` | `username` 改为 `userId`。 |
| `conn.removeGroupAdmin({ groupId, username })` | `group.removeAdmin({ userId })` | `username` 改为 `userId`。 |
| `conn.getGroupMuteList(params)` | `group.getMuteList({ pageNum, pageSize })` | 能力保留。 |
| `conn.muteGroupMember({ username, muteDuration, groupId })` | `group.muteMembers({ userIds, muteDuration })` | 支持批量禁言。`muteDuration` 必填，单位为毫秒，1 小时传 `3_600_000`。 |
| `conn.unmuteGroupMember({ groupId, username })` | `group.unmuteMembers({ userIds })` | 支持批量解除禁言，无需传入时长。 |
| `conn.disableSendGroupMsg({ groupId })` | `group.muteAllMembers()` | 方法重命名。 |
| `conn.enableSendGroupMsg({ groupId })` | `group.unmuteAllMembers()` | 方法重命名。 |
| `conn.blockGroupMembers({ groupId, usernames })` | `group.blockMembers({ userIds })` | `usernames` 改为 `userIds`。 |
| `conn.getGroupBlocklist({ groupId })` | `group.getBlocklist()` | 能力保留。 |
| `conn.unblockGroupMembers(params)` | `group.unblockMembers({ userIds })` | 成员 ID 参数统一为 `userIds`。 |
| `conn.fetchGroupAnnouncement({ groupId })` | `group.getAnnouncement()` | 方法重命名。 |
| `conn.updateGroupAnnouncement(params)` | `group.updateAnnouncement({ announcement })` | 能力保留。 |
| `conn.uploadGroupSharedFile(params)` | `group.uploadSharedFile({ file })` | 能力保留。 |
| `conn.deleteGroupSharedFile(params)` | `group.deleteSharedFile({ fileId })` | 能力保留。 |
| `conn.downloadGroupSharedFile(params)` | `group.downloadSharedFile({ fileId, secret })` | `secret` 可选。 |

## 聊天室 API 迁移

### 变更说明

获取聊天室列表和加入聊天室等操作使用 `client.chatRoomManager`。对于指定聊天室，先获取 `ChatRoom` 对象，再调用下表中的实例方法，无需重复传入 `chatRoomId`。

```typescript
const chatRoom = client.chatRoomManager.getChatRoom('room1');
```

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.getChatRooms(params)` | `chatRoomManager.getChatRoomList(params)` | 方法重命名。 |
| `conn.getChatRoomDetails({ chatRoomId })` | `chatRoom.getInfo()` | 获取指定聊天室的详情。 |
| `conn.joinChatRoom({ roomId })` | `chatRoomManager.joinChatRoom({ chatRoomId })` | `roomId` 改为 `chatRoomId`。 |
| `conn.leaveChatRoom({ roomId })` | `chatRoom.leaveChatRoom()` | 退出当前聊天室。 |
| `conn.modifyChatRoom(params)` | `chatRoom.updateInfo({ name, description, maxMembers })` | 按需传入要修改的字段。 |
| `conn.getChatRoomMembers({ chatRoomId, cursor, limit })` | `chatRoom.getMembers({ cursor, pageSize })` | `limit` 改为 `pageSize`。 |
| `conn.removeChatRoomMember(params)` | `chatRoom.removeMembers({ userIds })` | 支持批量移除。 |
| `conn.setChatRoomAdmin({ chatRoomId, username })` | `chatRoom.addAdmin({ userId })` | `username` 改为 `userId`。 |
| `conn.removeChatRoomAdmin({ chatRoomId, username })` | `chatRoom.removeAdmin({ userId })` | `username` 改为 `userId`。 |
| `conn.getChatRoomMuteList(params)` | `chatRoom.getMuteList({ pageNum, pageSize })` | 分页获取禁言列表。 |
| `conn.muteChatRoomMember(params)` | `chatRoom.muteMembers({ userIds, duration })` | 支持批量禁言。`duration` 的单位为秒。 |
| `conn.unmuteChatRoomMember(params)` | `chatRoom.unmuteMembers({ userIds })` | 支持批量解除禁言。 |
| `conn.getChatRoomBlocklist(params)` | `chatRoom.getBlocklist({ pageNum, pageSize })` | 分页获取黑名单。 |
| `conn.blockChatRoomMembers(params)` | `chatRoom.blockMembers({ userIds })` | 支持批量加入黑名单。 |
| `conn.unblockChatRoomMembers(params)` | `chatRoom.unblockMembers({ userIds })` | 支持批量移出黑名单。 |
| `conn.fetchChatRoomAnnouncement(params)` | `chatRoom.getAnnouncement()` | 获取聊天室公告。 |
| `conn.updateChatRoomAnnouncement(params)` | `chatRoom.updateAnnouncement({ announcement })` | 更新聊天室公告。 |
| `conn.getChatRoomAttributes(params)` | `chatRoom.getAttributes({ keys })` | 获取指定属性。 |
| `conn.setChatRoomAttributes(params)` | `chatRoom.setAttributes({ attributes })` | 设置聊天室属性。 |
| `conn.removeChatRoomAttributes(params)` | `chatRoom.removeAttributes({ keys })` | 删除指定属性。 |

### 注意事项

- 聊天室禁言时长 `duration` 的单位为秒，群组禁言时长 `muteDuration` 的单位为毫秒。
- 聊天室消息发送仍通过 `client.chatManager.sendMessage` 完成，消息的 `conversationType` 需设置为 `'chatRoom'`。

## 用户在线状态 API 迁移

### 变更说明

用户在线状态（Presence）相关 API 从 `conn.xxx` 迁移到 `client.presenceManager.xxx`。

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.publishPresence(params)` | `presenceManager.publishPresence(params)` | 发布当前用户在线状态。 |
| `conn.subscribePresence(params)` | `presenceManager.subscribePresence(params)` | 订阅用户在线状态。 |
| `conn.unsubscribePresence(params)` | `presenceManager.unsubscribePresence(params)` | 取消订阅用户在线状态。 |
| `conn.getSubscribedPresencelist(params)` | `presenceManager.getSubscribedPresenceList(params)` | 获取已订阅的在线状态列表。 |
| `conn.getPresenceStatus(params)` | `presenceManager.getPresenceStatus(params)` | 查询用户在线状态。 |

## 表情回复 API 迁移

### 变更说明

表情回复（Reaction）相关 API 迁移到 `client.chatManager`。

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.addReaction(params)` | `chatManager.addReaction(params)` | 添加 Reaction。 |
| `conn.deleteReaction(params)` | `chatManager.removeReaction(params)` | 删除 Reaction。 |
| `conn.getReactionList(params)` | `chatManager.getReactionList(params)` | 获取消息 Reaction 列表。 |
| `conn.getReactionDetail(params)` | `chatManager.getReactionDetail(params)` | 获取 Reaction 详情。 |

## 离线推送 API 迁移

### 变更说明

推送相关 API 从 `conn.xxx` 迁移到 `client.pushManager.xxx`。新版 SDK 中推送通知方式、免打扰、会话级推送规则和推送语言均由 `PushManager` 管理。

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.uploadPushToken(params)` | `pushManager.uploadPushToken(params)` | 上传推送 Token。 |
| `conn.setSilentModeForAll(params)` | `pushManager.setGlobalSilentMode(params)` | 设置全局推送接收规则或免打扰规则。 |
| `conn.getSilentModeForAll()` | `pushManager.getGlobalSilentMode()` | 获取全局推送配置。 |
| `conn.setSilentModeForConversation(params)` | `pushManager.setConversationSilentMode(params)` | 设置会话级推送接收规则或免打扰规则。 |
| `conn.getSilentModeForConversation(params)` | `pushManager.getConversationSilentMode(params)` | 获取单个会话的推送配置。 |
| `conn.getSilentModeForConversations(params)` | `pushManager.getConversationSilentModes(params)` | 批量获取多个会话的推送配置。 |
| `conn.clearRemindTypeForConversation(params)` | `pushManager.clearConversationRemindType(params)` | 清除会话级推送提醒类型。 |
| `conn.setPushPerformLanguage(params)` | `pushManager.setPushLanguage(params)` | 设置离线推送通知展示语言。 |
| `conn.getPushPerformLanguage()` | `pushManager.getPushLanguage()` | 获取离线推送通知展示语言。 |
| - | `pushManager.getConversationListByRemindType(params)` | 按提醒类型从本地会话缓存筛选会话列表。 |

## 消息话题 API 迁移

### 变更说明

消息话题（Thread）相关 API 从 `conn.xxx` 迁移到 `client.chatThreadManager.xxx`。

### API 对照

| 旧 SDK | 新 SDK | 说明 |
| :--- | :--- | :--- |
| `conn.createChatThread(params)` | `chatThreadManager.createChatThread(params)` | 创建消息话题。 |
| `conn.joinChatThread(params)` | `chatThreadManager.joinChatThread(params)` | 加入消息话题。 |
| `conn.leaveChatThread(params)` | `chatThreadManager.leaveChatThread(params)` | 退出消息话题。 |
| `conn.destroyChatThread(params)` | `chatThreadManager.destroyChatThread(params)` | 解散消息话题。 |
| `conn.changeChatThreadName(params)` | `chatThreadManager.updateChatThreadName(params)` | 修改消息话题名称。 |
| `conn.getChatThreadDetail(params)` | `chatThreadManager.getChatThreadInfo(params)` | 获取消息话题详情。 |
| `conn.getChatThreadLastMessage(params)` | `chatThreadManager.getChatThreadLastMessageList(params)` | 获取消息话题中最后一条消息列表。 |
| - | `chatThreadManager.getChatThreadList(params)` | 获取群组下的消息话题列表。 |
| - | `chatThreadManager.getJoinedChatThreadList(params)` | 获取当前用户加入的消息话题列表。 |
| - | `chatThreadManager.getChatThreadMemberList(params)` | 获取消息话题的成员列表。 |
| - | `chatThreadManager.removeChatThreadMember(params)` | 移除消息话题的成员。 |

## 已移除的 API

以下旧 SDK API 在新 SDK 中已移除、废弃或不再提供客户端侧等价能力。迁移时应按替代方式调整。

| 旧 API | 状态 | 替代方式或迁移建议 |
| :--- | :--- | :--- |
| `conn.registerUser()` | 已移除 | 注册用户应通过服务端 REST API 完成。 |
| `conn.listen()` | 已废弃 | 使用 `addEventHandler` 注册事件监听器。 |
| `conn.setLoginInfoCustomExt()` | 已移除 | 使用初始化配置中的登录扩展信息能力。 |
| `conn.usePlugin()` | 已移除 | 使用 `ChatClient.init({ managers })` 或 `.use()` 注册 Manager。 |
| `conn.fetchHistoryMessages()` | 旧接口移除 | 使用 `chatManager.getHistoryMessages()`。 |
| `conn.createChatRoom()` | 客户端侧不再提供 | 创建聊天室建议通过服务端 REST API 完成。 |
| `conn.getGroupMsgReadUser()` | 已替换 | 使用 `chatManager.getGroupMessageReadUsers()`。 |
| `WebIM.message.create({ type: 'read' })` | 已替换 | 使用 `chatManager.sendMessageReadReceipts({ conversationId, conversationType, messageIds })` 发送消息已读回执。 |
| `WebIM.message.create({ type: 'delivery' })` | 不再按消息类型创建 | 使用新版送达回执能力和 `enableDeliveryReceipt` 配置。 |
| `WebIM.message.create({ type: 'channel' })` | 已替换 | 使用 `chatManager.clearConversationUnreadMessageCount({ conversationId, conversationType })` 清空会话未读数。 |
| 旧 SDK deprecated 别名，例如 `getBlacklist`、`getRoster` 等 | 已移除 | 使用新版 SDK 对应的标准方法。 |

## 迁移检查清单

迁移完成后，建议按以下清单检查：

| 检查项 | 说明 |
| :--- | :--- |
| 初始化入口 | 是否已从 `new SDK.connection` 调整为 `ChatClient.init`。 |
| Manager 注册 | 是否已注册业务所需的 `ChatManager`、`GroupManager`、`PushManager` 等 Manager。 |
| 登录参数 | 是否已将 `{ user, accessToken }` 调整为 `{ userId, token }`。 |
| 登出逻辑 | 是否已将 `conn.close()` 调整为 `await client.logout()`。 |
| Token 续期 | 是否在 `onTokenWillExpire` 中调用 `client.renewToken(newToken)`。 |
| 消息创建 | 是否已将 `WebIM.message.create` 替换为 `createXxxMessage`。 |
| 会话标识 | 是否已将 `to` / `chatType` 调整为 `conversationId` / `conversationType`。 |
| 消息发送 | 是否已将 `conn.send` 调整为 `client.chatManager.sendMessage`。 |
| 事件监听 | 是否已调整消息事件、群组事件、聊天室事件和多设备事件的监听方式。 |
| 返回值访问 | 是否已移除不再需要的 `.data` 访问。 |
| 错误处理 | 是否已从全局 `onError` 调整为 Promise reject 和错误类型处理。 |
| 会话列表 | 是否通过 `onSyncDataFinished` 判断自动同步结果，再用 `getConversationList` 读取本地快照。 |
| 已移除 API | 是否已替换所有无等价客户端能力的旧 API。 |

## 常见问题

### 为什么调用 `client.chatManager` 报错或不存在？

通常是因为初始化时没有注册 `ChatManager`。请在 `ChatClient.init` 的 `managers` 中传入 `ChatManager`，或初始化后调用 `.use(ChatManager)`。

### 新 SDK 中为什么不能再从接口返回值里读取 `.data`？

新版 SDK 多数 API 直接返回业务数据，不再通过 `AsyncResult<T>` 包装。迁移时需要将 `result.data` 改为直接使用接口返回值。

### 群组和聊天室事件为什么收不到？

请确认对应 Manager 已注册，并通过正确的事件入口注册监听器。例如群组事件通过 `client.groupManager.addEventHandler` 监听，聊天室事件通过 `client.chatRoomManager.addEventHandler` 监听。