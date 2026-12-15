# 会话列表

## 功能说明

- **本地会话列表：** 对于单聊、群组聊天和聊天室会话，用户收发消息时，SDK 会在本地创建或更新对应会话，并将其维护在本地会话列表缓存中。应用可从本地内存或数据库读取会话列表，用于展示会话名称、头像、最后一条消息、未读数、置顶状态和会话标记等信息。自 Flutter SDK 5.1.0 起，本地会话列表默认不包含聊天室会话；如需包含，应在初始化前开启相应选项。
- **服务端与本地数据：** 环信服务器保存当前用户的会话状态，SDK 本地维护会话数据，供客户端快速读取和展示。完成初始化并成功登录后，若已启用会话数据同步，SDK 会自动将服务端会话数据同步到本地。会话同步、收发消息、删除会话、清空未读数、设置或取消置顶、添加或移除会话标记等操作均可能更新本地会话数据，客户端需重新读取本地列表并刷新界面。
- **同步与变更通知：** 自 Flutter SDK 5.1.0 起，两端默认在登录后同步会话数据。应用可在初始化前通过 `ChatOptions.dataSyncType` 显式指定同步范围，并在同步完成后读取本地会话列表。当本地会话列表发生变化时，SDK 会通过会话列表更新事件通知应用；同一账号在其他设备上执行会话操作时，当前设备也可通过多设备事件感知变更。

## 功能开通

如需将服务端会话列表同步到本地，需要在 [环信控制台](/product/console/basic_conversation_group_chatroom.html#服务端会话列表) 开通服务端会话列表功能。

## 前提条件

开始前，请确保满足以下条件：

- 已完成 SDK 初始化并成功登录，详见[快速开始](quickstart.html)。
- 了解环信即时通讯 IM API 的使用限制，详见 [使用限制](/product/limitation.html)。

## 获取会话列表

应用应按照登录后自动同步、监听同步完成和读取本地会话列表的流程获取最新会话数据。

### 登录后自动同步会话列表

Flutter SDK 5.1.0 在 Android 和 iOS 上均默认同步会话列表。你也可以在调用 `ChatClient#init` 前，通过 `ChatOptions.dataSyncType` 显式配置 `ChatDataSyncType.conversations` 或其他同步类型。

对于每个终端用户，服务器默认保存最新的 100 条会话。超过此数量限制时，新创建的会话将自动覆盖最早的旧会话。当某个会话中的所有消息记录过期后，该会话即被视为 [空会话](conversation_overview.html#空会话)。默认情况下，从服务端拉取会话列表时不包含空会话。如需要拉取空会话，需在 SDK 初始化时设置 `ChatOptions#enableEmptyConversation` 为 `true`。注意，空会话将占用会话拉取名额。若希望拉取会话时不包含空会话，同时避免其占用会话名额，请联系商务开通相关配置。

:::tip
通过 RESTful 接口发送的消息默认不创建或写入会话。若会话中的最新一条消息通过 RESTful 接口发送，获取会话列表时，该会话中的最新一条消息显示为通过非 RESTful 接口发送的最新消息。若要开通 RESTful 接口发送的消息写入会话列表的功能，需 Contact [support@agora.io](mailto:support@agora.io)。
:::


```dart
final ChatOptions options = ChatOptions.withAppKey(
  appKey,
  dataSyncType: ChatDataSyncType.conversations,
);

await ChatClient.getInstance.init(options);
```

若还需要同步好友列表或已加入的群组列表，可以使用按位或运算符增加 `ChatDataSyncType.contacts` 或 `ChatDataSyncType.joinedGroups`。关于登录后自动同步数据，详见 [SDK 初始化文档](initialization.html)。

:::tip
未设置 `dataSyncType` 或传入 `null` 时，Flutter SDK 5.1.0 两端均使用原生 SDK 默认的会话同步配置；如需关闭同步，请显式传入 `ChatDataSyncType.none`。从 5.0.0 升级到 5.1.0 及以上版本时，需注意 Android 的默认值已由不同步变为同步会话；iOS 默认值不变。
:::

### 监听会话列表同步状态

通过 `ConnectionEventHandler` 监听会话列表同步状态。当 `type` 包含 `ChatDataSyncType.conversations` 时，表示本次同步包含会话列表。

```dart
const String connectionHandlerId = 'conversation_sync_handler';

ChatClient.getInstance.addConnectionEventHandler(
  connectionHandlerId,
  ConnectionEventHandler(
    onConnected: () {
      // SDK 已成功连接到 IM 服务器。
    },
    onDisconnected: (errorCode, info) {
      // SDK 与 IM 服务器断开连接，可根据 errorCode 判断原因。
    },
    onDataSyncStart: (type) {
      if ((type & ChatDataSyncType.conversations) != 0) {
        // 会话列表开始同步。
      }
    },
    onDataSyncFinish: (type, error) async {
      if ((type & ChatDataSyncType.conversations) == 0) {
        return;
      }

      if (error == null) {
        // 会话列表同步成功，可以读取本地会话列表。
        final List<ChatConversation> conversations =
            await ChatClient.getInstance.chatManager.loadAllConversations();
      } else {
        // 会话列表同步失败，根据 error 处理错误。
      }
    },
  ),
);

// 不再需要监听时移除。
ChatClient.getInstance.removeConnectionEventHandler(connectionHandlerId);
```

### 会话相关选项

初始化时，你可以在 `ChatOptions` 中设置以下会话相关选项：

| 选项 | 描述 |
| :--- | :--- |
| `enableChatroomConversation` | 自 5.1.0 起支持。设置本地会话列表是否包含聊天室会话。<br/> - `true`：包含。<br/> -（默认）`false`：不包含。仅在初始化前设置生效。 |
| `autoLoadConversations` | 自 5.1.0 起支持。设置登录后是否自动将本地数据库中的全部会话加载到内存。<br/> -（默认）`true`：自动全量加载。<br/> - `false`：按需加载，调用 `getConversationsFromDB` 前必须设置。仅在初始化前设置生效。 |
| `deleteMessagesAsExitChatRoom` | 设置主动或被动退出聊天室时是否删除该聊天室的本地消息。<br/> -（默认）`true`：删除本地消息。<br/> - `false`：保留本地消息。 |
| `enableEmptyConversation` | 设置从本地数据库加载会话时是否包含空会话。必须在初始化 SDK 前设置。<br/> - `true`：包含空会话。<br/> -（默认）`false`：不包含空会话。 |

### 分页获取本地会话

自 Flutter SDK 5.1.0 起，可从本地数据库按需分页读取会话。调用 `ChatManager.getConversationsFromDB` 前，必须在初始化时将 `ChatOptions.autoLoadConversations` 设置为 `false`，关闭本地会话自动全量加载。

会话按以下优先级依次排序：

1. 置顶会话排在非置顶会话之前。
2. 置顶状态相同时，按最新一条消息的服务器时间戳倒序排列。
3. 置顶状态和时间戳均相同时，按会话 ID 倒序排列，比较时不区分大小写。

先在应用统一的 SDK 初始化流程中配置：

```dart
final ChatOptions options = ChatOptions.withAppKey(
  appKey,
  autoLoadConversations: false,
  // 如需在列表中展示聊天室会话，可设为 true。
  enableChatroomConversation: false,
);
await ChatClient.getInstance.init(options);
```

本地数据库打开成功后，可以读取本地缓存；如需本次登录后从服务端同步的最新会话，应等待会话数据同步成功。以下示例每次读取一页，将返回的游标保存后用于下一页：

```dart
String? nextConversationCursor;
bool hasMoreConversations = true;

Future<List<ChatConversation>> loadNextConversationPage({
  bool refresh = false,
}) async {
  if (refresh) {
    nextConversationCursor = null;
    hasMoreConversations = true;
  }
  if (!hasMoreConversations) {
    return <ChatConversation>[];
  }

  // 调用方应避免并发请求同一页，并处理 ChatError。
  final ChatCursorResult<ChatConversation> result =
      await ChatClient.getInstance.chatManager.getConversationsFromDB(
    cursor: nextConversationCursor,
    pageSize: 20,
  );
  nextConversationCursor = result.cursor;
  hasMoreConversations = result.cursor?.isNotEmpty ?? false;
  return result.data;
}
```

| 参数或返回字段 | 说明 |
| :--- | :--- |
| `cursor` | 类型为 `String?`。不传、传 `null` 或空字符串时获取第一页；后续传入上一页返回的游标。 |
| `pageSize` | 类型为 `int`，取值范围为 1–100，Flutter 默认值为 20。 |
| `ChatCursorResult.data` | 当前页的 `List<ChatConversation>`。 |
| `ChatCursorResult.cursor` | 下一页游标；返回空字符串表示已到最后一页。 |

调用失败时抛出 `ChatError`；无效游标对应错误码 `110`。列表发生变化后，如需重新加载，应清空已有列表并从第一页开始。分页模式下，收到 `onConversationsUpdate` 后应重新分页读取，避免调用全量读取接口抵消按需加载的效果。

### 一次性获取本地所有会话

调用 `ChatManager#loadAllConversations` 可以获取本地会话列表。SDK 会优先从内存中获取；如果内存中没有会话，则从本地数据库加载。自 5.1.0 起，`isSort` 默认为 `true`，排序规则如下：

- 置顶会话排在非置顶会话之前。
- 置顶状态相同时，按最新一条消息的时间戳倒序排列。

置顶状态和时间戳均相同的会话，不保证其排列顺序。

```dart
final List<ChatConversation> conversations =
    await ChatClient.getInstance.chatManager.loadAllConversations();
```

如需关闭排序，可传入 `isSort: false`，不保证返回顺序：

```dart
final List<ChatConversation> conversations =
    await ChatClient.getInstance.chatManager.loadAllConversations(isSort: false);
```

关于设置本地会话列表是否包含聊天室会话或空会话，以及自动加载方式，详见 [会话相关选项](#会话相关选项)。

**本地会话读取接口与自动同步会话的关系**

`ChatOptions.dataSyncType` 控制登录后是否将服务端会话数据同步到本地；`loadAllConversations` 负责读取本地内存或数据库中的会话。两者控制不同的数据处理阶段。

:::tip
如果 `dataSyncType` 包含 `ChatDataSyncType.conversations`，应等待 `onDataSyncFinish` 成功后，再将 `loadAllConversations` 的结果视为本次登录后的最新服务端会话数据。
:::

## 获取会话名称和头像

读取 `ChatConversation.name` 和 `ChatConversation.avatar` 可获取会话的显示名称和头像：

- 单聊会话：分别为对端用户的昵称和头像。
- 群聊会话：分别为群名称和群头像。
- 相关用户或群组数据尚未同步时，这两个属性可能为 `null` 或空字符串。

```dart
final String? conversationName = conversation.name;
final String? conversationAvatar = conversation.avatar;
```

## 展示最后一条消息摘要

会话列表通常展示最后一条消息的简短摘要。SDK 提供消息数据，应用根据消息类型生成文案，并按界面需要截断。下表是展示建议，不是 SDK 的固定返回值。

| 消息类型 | 建议的摘要内容 |
| :--- | :--- |
| 文本 | 文本内容。 |
| 图片（含 GIF） | “[图片]”；需要区分 GIF 时由应用调整文案。 |
| 语音 | “[语音]”，可附加时长。 |
| 视频 | “[视频]”。 |
| 文件 | “[文件]”，可附加文件名。 |
| 位置 | “[位置]”，可附加地点或地址。 |
| 自定义 | 根据事件和业务参数生成文案，无法识别时使用兜底文案。 |
| 合并 | 优先使用消息体的摘要或标题，也可展示“[聊天记录]”。 |
| 复合 | “[复合消息]”，或按 `bodies` 顺序组合文本和类型标签，例如“你好 [图片]”。 |

透传消息是业务指令，不作为普通会话摘要展示。自 SDK 5.2.0 起，用 `contentType` 判断整条消息的类型，不能仅用 `body.type` 将复合消息误判为首个消息体的类型。

以下示例读取最后一条消息，处理空会话，并优先使用合并消息自带的摘要：

```dart
Future<String> conversationSummary(ChatConversation conversation) async {
  try {
    final ChatMessage? message = await conversation.latestMessage();
    if (message == null || message.bodies.isEmpty) return '';
    switch (message.contentType) {
      case MessageType.TXT:
        return (message.body as ChatTextMessageBody).content;
      case MessageType.IMAGE: return '[图片]';
      case MessageType.VOICE: return '[语音]';
      case MessageType.VIDEO: return '[视频]';
      case MessageType.FILE: return '[文件]';
      case MessageType.LOCATION: return '[位置]';
      case MessageType.CUSTOM: return '[自定义消息]';
      case MessageType.COMBINE:
        final String? summary = (message.body as CombineMessageBody).summary;
        return summary == null || summary.isEmpty ? '[聊天记录]' : summary;
      case MessageType.MULTIBODY: return '[复合消息]';
      case MessageType.CMD: return '';
      default: return '[消息]';
    }
  } on ChatError catch (error) {
    debugPrint('读取会话摘要失败：${error.code}，${error.description}');
    return '';
  }
}
```

如需展示复合消息各段摘要，先识别 `MessageType.MULTIBODY`，再按完整 `bodies` 的顺序读取各段。`body` 只返回首个消息体，具体字段见 [接收复合消息](message_receive.html#接收复合消息)。

会话列表更新后，应重新读取最后一条消息并生成摘要，监听方式见 [监听会话列表更新](#监听会话列表更新)。

## 会话列表数据更新场景

| 场景 | 是否影响服务端数据 | 是否影响本地会话列表 |
| :--- | :--- | :--- |
| 登录后从服务端同步会话数据并写入本地，不修改服务端会话状态 | 否 | 是 |
| 收发消息时，SDK 创建或更新本地会话的最后一条消息、排序和未读数 | 视服务端配置而定 | 是 |
| 设置或取消会话置顶，同时更新服务端和本地置顶状态<br/>方法：`pinConversation` | 是 | 是 |
| 添加或移除服务端及本地会话标记<br/>方法：`addRemoteAndLocalConversationsMark` / `deleteRemoteAndLocalConversationsMark` | 是 | 是 |
| 删除本地会话，由 `deleteMessages` 参数决定是否同时删除本地消息<br/>方法：`deleteConversation` | 否 | 是 |
| 删除服务端和本地的指定会话，由 `isDeleteMessage` 参数决定是否删除服务端历史消息<br/>方法：`deleteRemoteConversation` | 是 | 是 |
| 清空指定会话的未读消息数并同步多设备状态<br/>方法：`clearConversationUnreadMessageCount` | 是 | 是 |
| 清空全部会话的未读消息数并同步多设备状态<br/>方法：`clearAllConversationUnreadMessageCount` | 是 | 是 |

## 监听会话列表更新

当本地会话发生变化时，SDK 会触发 `ChatEventHandler#onConversationsUpdate`。该回调不直接返回完整会话列表，使用全量加载模式时，应用应重新调用 `loadAllConversations` 获取最新结果并刷新 UI；使用分页模式时，应重置游标并重新分页读取。以下示例适用于全量加载模式。

```dart
const String chatHandlerId = 'conversation_update_handler';

ChatClient.getInstance.chatManager.addEventHandler(
  chatHandlerId,
  ChatEventHandler(
    onConversationsUpdate: () async {
      final List<ChatConversation> conversations =
          await ChatClient.getInstance.chatManager.loadAllConversations();
      // 使用最新会话列表刷新 UI。
    },
  ),
);

// 不再需要监听时移除。
ChatClient.getInstance.chatManager.removeEventHandler(chatHandlerId);
```

## 接口最佳实践

| 场景 | 推荐做法 |
| :--- | :--- |
| 获取最新会话列表 | 使用 5.1.0 默认会话同步配置，或在初始化前显式配置 `ChatDataSyncType.conversations`；在会话同步成功后读取本地会话。 |
| 展示会话列表 | 全量读取时，使用默认排序的 `loadAllConversations()`；自定义排序时传入 `isSort: false`；按需分页时初始化设置 `autoLoadConversations: false`，再调用 `getConversationsFromDB`。 |
| 响应会话变化 | 注册 `ChatEventHandler`；收到 `onConversationsUpdate` 后，按当前使用的全量或分页模式重新读取并刷新 UI。 |
| 管理监听器 | 页面或组件销毁时移除 `ConnectionEventHandler` 和 `ChatEventHandler`，避免重复回调和内存泄漏。 |
| 读取本地缓存与最新同步数据 | `onDatabaseOpened` 表示本地数据库可读取；`onDataSyncFinish` 成功表示所配置的服务端数据已同步完成。 |

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`withAppKey`](#登录后自动同步会话列表) | `ChatOptions` | 使用 App Key 创建 SDK 配置。 |
| [`dataSyncType`](#登录后自动同步会话列表) | `ChatOptions` | 设置登录成功后自动同步的数据类型。 |
| [`deleteMessagesAsExitChatRoom`](#会话相关选项) | `ChatOptions` | 设置退出聊天室时是否删除该聊天室的本地消息。 |
| [`enableEmptyConversation`](#会话相关选项) | `ChatOptions` | 设置从本地数据库加载会话时是否包含空会话。 |
| [`init`](#登录后自动同步会话列表) | `ChatClient` | 使用指定配置初始化 Flutter SDK。 |
| [`loadAllConversations`](#一次性获取本地所有会话) | `ChatManager` | 读取本地会话列表，`isSort` 默认为 `true`。 |
| [`getConversationsFromDB`](#分页获取本地会话) | `ChatManager` | 从本地数据库分页读取会话及下一页游标。 |
| [`autoLoadConversations`](#会话相关选项) | `ChatOptions` | 设置是否自动全量加载本地会话；分页模式需在初始化前设置为 `false`。 |
| [`enableChatroomConversation`](#会话相关选项) | `ChatOptions` | 设置本地会话列表是否包含聊天室会话，默认 `false`。 |
| [`name`](#获取会话名称和头像) / [`avatar`](#获取会话名称和头像) | `ChatConversation` | 获取单聊或群聊会话的显示名称和头像。 |
| [`getUnreadMessageCount`](#会话列表数据更新场景) | `ChatManager` | 获取本地单聊和群聊会话的未读消息总数。 |
| [`pinConversation`](#会话列表数据更新场景) | `ChatManager` | 设置或取消会话置顶。 |
| [`addRemoteAndLocalConversationsMark`](#会话列表数据更新场景) / [`deleteRemoteAndLocalConversationsMark`](#会话列表数据更新场景) | `ChatManager` | 添加或移除会话标记。 |
| [`deleteConversation`](#会话列表数据更新场景) | `ChatManager` | 删除本地会话，并按参数决定是否删除本地消息。 |
| [`deleteRemoteConversation`](#会话列表数据更新场景) | `ChatManager` | 删除服务端和本地的指定会话。 |
| [`clearConversationUnreadMessageCount`](#会话列表数据更新场景) | `ChatManager` | 清空指定会话的未读消息数。 |
| [`clearAllConversationUnreadMessageCount`](#会话列表数据更新场景) | `ChatManager` | 清空全部会话的未读消息数。 |
