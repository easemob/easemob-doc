# 设置消息控制项

## 功能说明

从环信即时通讯 IM Flutter SDK 4.27.0 开始，你可以为每条普通单聊或群聊消息设置会话更新、未读计数和云端历史存储（消息漫游）三个控制项。三个控制项相互独立，默认均开启。

例如，发送“您的订单已发货”时，可以关闭会话更新和未读计数，保留云端历史存储。用户仍能在聊天页面看到通知，也可以从服务端拉取这条历史消息。会话列表中的消息预览、排序和未读数保持不变。

三个属性均可按需设置。将属性设为 `true` 开启对应的控制项，设为 `false` 关闭。未设置某个属性时，该属性的默认读取值为 `true`。下表列出了 `ChatMessage` 的三个控制项及对应的属性。

| 控制项 | 属性 | 类型 | 设为 `false` 时的效果 |
| :--- | :--- | :--- | :--- |
| 会话更新 | `conversationUpdateEnabled` | `bool` | 不更新会话的最后一条消息、最近更新时间和列表位置。 |
| 未读计数 | `unreadEnabled` | `bool` | 接收方的会话未读数不增加，已有未读数和消息本身的已读状态不受影响。 |
| 云端历史存储 | `historyStorageEnabled` | `bool` | 服务端不保存这条消息的漫游历史。在线投递、离线补收和客户端本地存储不受影响。 |

## 使用限制

Flutter SDK 仅支持为单聊消息（`ChatType.Chat`）和群聊消息（`ChatType.GroupChat`）设置控制项。以下三类消息均不支持。

- 聊天室消息，`msg.chatType` 为 `ChatType.ChatRoom`。
- 透传消息，`msg.body.type` 为 `MessageType.CMD`。
- 消息话题中的消息，`msg.isChatThreadMessage` 为 `true`。

## 技术原理

1. 发送方调用 `ChatMessage.createTxtSendMessage` 创建消息，设置控制项后，调用 `sendMessage` **发送消息**。若三个属性均未赋值，`toJson()` 不会将控制项字段传给原生 SDK。
2. 服务端根据 `historyStorageEnabled` 决定是否将消息存入**云端历史记录**。若关闭云端历史存储，接收方仍可收到该消息，但无法从服务端拉取该消息。
3. 收发双方的 SDK 根据会话更新设置决定是否**更新本地会话**。
4. 接收方的 SDK 根据未读计数设置决定是否**增加会话未读数**。

若本地尚不存在对应的会话，且该消息既不更新会话，也不计入未读数，SDK 不会为该消息创建空会话。

## 前提条件

- 已集成环信即时通讯 IM Flutter SDK 4.27.0 或以上版本，完成 SDK 初始化并登录，确保已连接到环信服务器。详见 [快速开始](quickstart.html)。
- 已获取接收方的用户 ID 或目标群组的群组 ID。发送群聊消息时，发送方须已加入目标群组且具有发言权限。
- 已了解环信即时通讯 IM 的 [使用限制](/product/limitation.html)。

## 发送带控制项的消息

:::notice
对聊天室消息、透传消息或消息话题中的消息设置任一控制项，即使显式设为 `true`，发送时也会返回错误码 `500`。如果多种消息共用发送逻辑，请先按 [使用限制](#使用限制) 判断消息类型，再设置控制项。
:::

以下示例发送一条单聊订单通知，关闭会话更新和未读计数，开启云端历史存储。`user2` 为接收方的用户 ID。若要发送群聊消息，请将 `user2` 替换为群组 ID，并将 `chatType` 设为 `ChatType.GroupChat`。

请在异步方法中运行以下代码，并导入 `package:flutter/foundation.dart` 以使用 `debugPrint`。

```dart
final msg = ChatMessage.createTxtSendMessage(
  targetId: 'user2',
  content: '您的订单已发货',
  chatType: ChatType.Chat, // 支持 ChatType.Chat / ChatType.GroupChat
)
  ..conversationUpdateEnabled = false // 不更新会话末条与排序
  ..unreadEnabled = false             // 不计入未读数
  ..historyStorageEnabled = true;     // 存储到云端漫游历史

ChatClient.getInstance.chatManager.addMessageEvent(
  'msg_control_demo',
  ChatMessageEvent(
    onSuccess: (localId, message) {
      debugPrint('发送成功: ${message.msgId}');
    },
    onError: (localId, message, error) {
      // 非支持消息类型设置控制项时 error.code == 500
      debugPrint('发送失败: code=${error.code}, desc=${error.description}');
    },
  ),
);

await ChatClient.getInstance.chatManager.sendMessage(msg);
```

发送方使用 `addMessageEvent` 注册 `ChatMessageEvent`，通过 `onSuccess` 和 `onError` 回调获取发送结果。两个回调的第一个参数 `localId` 是发送前的本地消息 ID。发送成功后，`message.msgId` 为服务端分配的消息 ID。与接收端消息或云端漫游记录核对时，请使用 `message.msgId`。发送失败时，可通过 `error.code` 和 `error.description` 分别获取错误码和错误描述。

若不希望保留这条通知的漫游历史，请将示例中的 `historyStorageEnabled` 设为 `false`。

## 接收消息并读取控制项

接收方在消息到达前调用 `ChatClient.getInstance.chatManager.addEventHandler` 注册消息监听器。SDK 收到普通消息时触发 `onMessagesReceived` 回调。对于业务服务端通过 RESTful API 发送的普通消息，也可以在该回调中读取控制项。

以下示例在 `onMessagesReceived` 回调中逐条读取消息的控制项。三个属性的类型均为 `bool`。

```dart
ChatClient.getInstance.chatManager.addEventHandler(
  'msg_receive_demo',
  ChatEventHandler(
    onMessagesReceived: (messages) {
      for (final msg in messages) {
        final updateConv = msg.conversationUpdateEnabled;
        final countUnread = msg.unreadEnabled;
        final saveHistory = msg.historyStorageEnabled;
      }
    },
  ),
);
```

示例中的 `updateConv`、`countUnread` 和 `saveHistory` 分别表示是否更新会话、是否计入会话未读数和是否保存云端历史。不再需要监听消息时，调用 `ChatClient.getInstance.chatManager.removeEventHandler('msg_receive_demo')` 移除接收消息的监听器。

如果还需要 [接收流式消息](message_stream_receive.html)，请在 `ChatEventHandler` 中实现 `onStreamMessagesReceived` 回调。在收到流式消息分片时，可通过相同的三个属性读取控制项。

## 验证设置是否生效

使用两个测试账号，选择已有消息预览的单聊会话。请在发送端查看日志，在接收端通过调试器查看回调和变量值。验证期间避免收发其他消息，也不要将会话标为已读。

1. 在接收端注册监听器，获取目标会话对象 `conversation`。分别调用 `await conversation.latestMessage()` 和 `await conversation.unreadCount()`，记录最后一条消息的 `msgId` 和会话未读数。
2. 在发送端运行 [发送示例](#发送带控制项的消息)，记录 `onSuccess` 回调输出的服务端消息 ID（`message.msgId`）。
3. 在接收端的 `onMessagesReceived` 回调中找到这条订单通知。确认 `updateConv` 和 `countUnread` 均为 `false`，`saveHistory` 为 `true`，并确认 `msg.msgId` 与步骤 2 中记录的服务端消息 ID 一致。
4. 在接收端再次查询会话，确认最后一条消息的 ID 和未读数与发送前一致。
5. 从服务端 [获取历史消息](message_retrieve.html)，确保查询范围覆盖通知的发送时间。使用步骤 2 中记录的服务端消息 ID，确认结果中包含这条通知。

## 注意事项

- 调用 `await conversation.latestMessage()` 获取会话的最后一条消息时，SDK 会跳过已关闭会话更新的消息。撤回或删除会话中的最后一条消息后，重新确定最后一条消息时也遵循此规则。
- 未设置控制项时，读取属性会得到 `true`。如果将读取结果再赋给新消息，`toJson()` 就会传递该字段。封装发送方法时，请仅为需要设置的属性赋值。
- 发送结果和接收消息使用不同的监听器。示例分别用 `msg_control_demo` 和 `msg_receive_demo` 标识这两个监听器。
- 不再需要发送结果回调时，调用 `ChatClient.getInstance.chatManager.removeMessageEvent('msg_control_demo')` 移除对应的监听器。

## 常见错误与排查

如果消息发送失败，先查看 `onError` 回调中的 `error.code`。若发送成功但会话显示与预期不符，请对照接收端读取的控制项排查。

### 常见错误码

下表列出了设置消息控制项时可能遇到的错误。

| 错误码 | 常量 | 说明 | 常见原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| `500` | `MESSAGE_INVALID` | 消息不合法。 | 为聊天室消息、透传消息或消息话题中的消息设置了控制项。 | 检查会话类型、消息类型和消息话题标记。重新创建消息，不设置任何控制项，直接发送。 |

### 常见问题

**为什么读取到的值都是 `true`，发送仍可能失败？**

未赋值时，读取属性默认返回 `true`。显式赋值为 `true` 后，`toJson()` 会将该控制项传给原生 SDK。若收到错误码 `500`，请检查公共发送逻辑是否为所有消息都设置了默认值。

**为什么关闭未读计数后，消息仍显示为未读？**

关闭未读计数仅表示该消息不计入会话未读数，不影响消息本身的已读或未读状态。

- `unreadEnabled` 表示消息是否计入会话未读数。
- `hasRead` 表示消息本身是否已读。值为 `false` 时，消息仍处于未读状态。

你可以在接收消息前后分别调用 `await conversation.unreadCount()`，确认会话未读数是否增加。

**为什么关闭云端历史存储后，本地仍能查到消息？**

将 `historyStorageEnabled` 设为 `false` 只控制服务端的漫游存储。请确认查询的是服务端历史消息，并按消息 ID 核对结果。本地数据库仍可保存这条消息。

## 相关文档

- [发送消息](message_send.html)
- [接收消息](message_receive.html)
- [接收流式消息](message_stream_receive.html)
- [会话列表](conversation_list.html)
