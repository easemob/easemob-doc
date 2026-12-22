# 消息置顶

## 功能说明

消息置顶是指将会话中的重要消息标记为置顶，方便会话成员集中查看和快速定位。

**单聊、群聊和聊天室均支持该功能。** 置顶状态保存在服务端，并在同一会话的相关用户之间同步。

同一会话可以同时置顶多条消息。应用可以从服务端获取指定会话的置顶消息列表，并通过消息置顶事件及时更新页面。对于单条消息，还可以读取置顶操作者和置顶时间等详细信息。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化并连接到服务器，详见 [初始化](initialization.html) 和 [登录](login.html)。
- 了解 Agora Chat API 的使用限制，详见[使用限制](limitation.html)。

## 置顶消息

你可以调用 `ChatManager#pinMessage`，传入非空的消息 ID，在会话中置顶指定消息。置顶成功后，会话中的其他用户会收到 `ChatEventHandler#onMessagePinChanged` 回调。多设备登录场景下，当前账号的其他在线设备同步到该状态变化后，也会收到该回调。

同一条消息允许被多个用户重复置顶，但仅保留最近一次置顶操作的信息。因此，通过 `MessagePinInfo` 获取的操作者用户 ID 和置顶时间均对应最近一次置顶操作。

需要注意的是，只有仍保存在服务端的消息才能置顶。如果消息仅存在于本地，但已因超过保存期限从服务端删除，置顶会失败。
**单个会话默认最多置顶 20 条消息；如需提高上限，可 Contact [support@agora.io](mailto:support@agora.io) 调整，最高支持 100 条。**

```dart
final String messageId = message.msgId;

try {
  await ChatClient.getInstance.chatManager.pinMessage(
    messageId: messageId,
  );
  // 消息置顶成功。
} on ChatError catch (e) {
  // 消息置顶失败。
}
```

## 取消置顶消息

你可以调用 `ChatManager#unpinMessage`，传入非空的消息 ID，取消置顶消息。取消置顶成功后，会话中的其他用户会收到 `ChatEventHandler#onMessagePinChanged` 回调。多设备登录场景下，当前账号的其他在线设备同步到该状态变化后，也会收到该回调。

单聊、群聊或聊天室中的所有用户均可取消置顶消息，不论该消息最初由哪个用户置顶。取消成功后，`ChatMessage#pinInfo` 返回 `null`，从服务端获取的该会话置顶消息列表中也不再包含该消息。

```dart
final String messageId = message.msgId;

try {
  await ChatClient.getInstance.chatManager.unpinMessage(
    messageId: messageId,
  );
  // 取消置顶成功。
} on ChatError catch (e) {
  // 取消置顶失败。
}
```

## 获取单个会话中的置顶消息

你可以调用 `ChatManager#fetchPinnedMessages` 从服务端获取指定会话中的全部置顶消息。SDK 按消息置顶时间倒序返回结果。

:::tip
1. 消息置顶后，如果该消息在服务端过期，或当前用户从服务端单向删除了该消息，则当前用户无法再通过消息漫游获取该消息，但当前用户和其他用户均可以在置顶消息列表中拉取到该消息。
2. 消息置顶后，如果用户撤回该消息，该消息会从服务端移除，所有用户均无法再从置顶消息列表中获取该消息。
:::

```dart
try {
  final List<ChatMessage> pinnedMessages =
      await ChatClient.getInstance.chatManager.fetchPinnedMessages(
    // conversationId 不能为空：单聊传入对端用户 ID，群聊传入群组 ID，
    // 聊天室传入聊天室 ID。
    conversationId: conversationId,
  );
  // pinnedMessages 为该会话的置顶消息列表。
} on ChatError catch (e) {
  // 获取置顶消息失败。
}
```

## 获取单条消息的置顶详情

请使用发送成功回调返回的消息或从本地加载的消息，调用 `ChatMessage#pinInfo` 获取单条消息的置顶详情。

- 若消息已置顶，返回的 `MessagePinInfo` 包含最近一次置顶操作的操作者用户 ID 和置顶时间。
- 返回 `null` 表示当前无法取得置顶详情。消息未置顶、缺少服务端消息 ID 或本地查不到消息时都可能返回 `null`。如需确认服务端状态，请调用 [fetchPinnedMessages](#获取单个会话中的置顶消息)。

```dart
try {
  final MessagePinInfo? pinInfo = await message.pinInfo();
  if (pinInfo != null) {
    // 最近一次置顶操作的时间。
    final int pinTime = pinInfo.pinTime;

    // 最近一次置顶操作的操作者用户 ID。
    final String operatorId = pinInfo.operatorId;
  } else {
    // 当前没有可用的置顶详情，不能仅据此判断服务端状态。
  }
} on ChatError catch (e) {
  // 获取置顶详情失败。
}
```

## 监听消息置顶事件

你可以注册 `ChatEventHandler`，通过 `onMessagePinChanged` 监听消息置顶状态变化。`pinOperation` 为 `MessagePinOperation.Pin` 时表示消息被置顶，为 `MessagePinOperation.Unpin` 时表示消息被取消置顶。

```dart
const String pinHandlerId = 'message_pin_handler';

ChatClient.getInstance.chatManager.addEventHandler(
  pinHandlerId,
  ChatEventHandler(
    onMessagePinChanged: (
      messageId,
      conversationId,
      pinOperation,
      pinInfo,
    ) {
      switch (pinOperation) {
        case MessagePinOperation.Pin:
          // 消息已置顶，可以根据 pinInfo 刷新置顶信息。
          break;
        case MessagePinOperation.Unpin:
          // 消息已取消置顶。
          break;
      }
    },
  ),
);

// 页面销毁或不再需要监听时调用。
void removeMessagePinHandler() {
  ChatClient.getInstance.chatManager.removeEventHandler(pinHandlerId);
}
```

置顶失败时应检查消息是否仍在服务端、会话置顶数量及参数是否正确。事件通知不会自动更新应用自行维护的消息数组。

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`pinMessage`](#置顶消息) | `ChatManager` | 置顶指定消息。 |
| [`unpinMessage`](#取消置顶消息) | `ChatManager` | 取消置顶指定消息。 |
| [`fetchPinnedMessages`](#获取单个会话中的置顶消息) | `ChatManager` | 从服务端获取指定会话的置顶消息列表。 |
| [`pinInfo`](#获取单条消息的置顶详情) | `ChatMessage` | 获取单条消息的置顶详情；无法取得详情时返回 `null`。 |
| [`pinTime`](#获取单条消息的置顶详情) | `MessagePinInfo` | 获取最近一次置顶操作的时间。 |
| [`operatorId`](#获取单条消息的置顶详情) | `MessagePinInfo` | 获取最近一次置顶操作的操作者用户 ID。 |
