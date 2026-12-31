# 设置消息控制项

## 功能说明

从环信即时通讯 IM React Native SDK 1.23.0 开始，你可以为每条普通单聊或群聊消息设置会话更新、未读计数和云端历史存储（消息漫游）三个控制项。三个控制项相互独立，默认均开启。

例如，发送“您的订单已发货”时，可以关闭全部三个控制项。用户仍能在聊天页面看到通知，会话列表中的消息预览、排序和未读数保持不变，服务端也不会将通知保存到漫游历史中。

三个属性均可按需设置。将属性设为 `true` 开启对应的控制项，设为 `false` 关闭。未设置某个属性时，该属性的默认读取值为 `true`。下表列出了 `ChatMessage` 的三个控制项及对应的属性。

| 控制项 | 属性 | 类型 | 设为 `false` 时的效果 |
| :--- | :--- | :--- | :--- |
| 会话更新 | `conversationUpdateEnabled` | `boolean` | 不更新会话的最后一条消息、最近更新时间和列表位置。 |
| 未读计数 | `unreadEnabled` | `boolean` | 接收方的会话未读数不增加，已有未读数和消息本身的已读状态不受影响。 |
| 云端历史存储 | `historyStorageEnabled` | `boolean` | 服务端不保存这条消息的漫游历史。在线投递、离线补收和客户端本地存储不受影响。 |

## 使用限制

React Native SDK 仅支持为单聊消息（`ChatMessageChatType.PeerChat`）和群聊消息（`ChatMessageChatType.GroupChat`）设置控制项。以下三类消息均不支持。

- 聊天室消息，`msg.chatType` 为 `ChatMessageChatType.ChatRoom`。
- 透传消息，`msg.body.type` 为 `ChatMessageType.CMD`。
- 消息话题中的消息，`msg.isChatThread` 为 `true`。

## 技术原理

1. 发送方调用 `ChatMessage.createTextMessage` 创建消息，设置控制项后，调用 `sendMessage` **发送消息**。SDK 只将显式赋值的控制项传给原生 SDK。
2. 服务端根据 `historyStorageEnabled` 决定是否将消息存入**云端历史记录**。若关闭云端历史存储，接收方仍可收到该消息，但无法从服务端拉取该消息。
3. 收发双方的 SDK 根据会话更新设置决定是否**更新本地会话**。
4. 接收方的 SDK 根据未读计数设置决定是否**增加会话未读数**。

若本地尚不存在对应的会话，且该消息既不更新会话，也不计入未读数，SDK 不会为该消息创建空会话。

## 前提条件

- 已集成环信即时通讯 IM React Native SDK 1.23.0 或以上版本，完成 SDK 初始化并登录，确保已连接到环信服务器。详见 [快速开始](quickstart.html)。
- 已获取接收方的用户 ID 或目标群组的群组 ID。发送群聊消息时，发送方须已加入目标群组且具有发言权限。
- 已了解环信即时通讯 IM 的 [使用限制](/product/limitation.html)。

## 发送带控制项的消息

:::notice
对聊天室消息、透传消息或消息话题中的消息设置任一控制项，即使显式设为 `true`，发送时也会返回错误码 `500`。如果多种消息共用发送逻辑，请先按 [使用限制](#使用限制) 判断消息类型，再设置控制项。
:::

以下示例发送一条单聊订单通知，并关闭全部三个控制项。`user2` 为接收方的用户 ID。若要发送群聊消息，请将 `user2` 替换为群组 ID，并将 `ChatMessage.createTextMessage` 的第三个参数设为 `ChatMessageChatType.GroupChat`。

示例使用 `await`，请在异步函数中运行。

```ts
const msg = ChatMessage.createTextMessage(
  'user2',
  '您的订单已发货',
  ChatMessageChatType.PeerChat // 支持 PeerChat / GroupChat
);

// 仅在需要控制时显式赋值
msg.conversationUpdateEnabled = false; // 不更新会话末条与排序
msg.unreadEnabled = false;             // 不计入会话未读数
msg.historyStorageEnabled = false;     // 不写云端漫游历史

await ChatClient.getInstance().chatManager.sendMessage(msg, {
  onSuccess: () => {
    console.log('发送成功');
  },
  onError: (localMsgId: string, error: ChatError) => {
    // 非支持消息类型设置控制项时 error.code === 500
    console.error('发送失败:', error.code, error.description);
  },
} as ChatMessageStatusCallback);
```

发送方通过 `ChatMessageStatusCallback` 获取发送结果。发送成功时，SDK 触发 `onSuccess` 回调。发送失败时，SDK 触发 `onError` 回调，可通过 `error.code` 和 `error.description` 分别获取错误码和错误描述。

若要保留这条通知的漫游历史，省略示例中对 `msg.historyStorageEnabled` 的赋值即可。

## 接收消息并读取控制项

接收方在消息到达前调用 `ChatClient.getInstance().chatManager.addMessageListener` 注册消息监听器。SDK 收到普通消息时触发 `onMessagesReceived` 回调。对于业务服务端通过 RESTful API 发送的普通消息，也可以在该回调中读取控制项。

以下示例在 `onMessagesReceived` 回调中逐条读取消息的控制项。三个属性的类型均为 `boolean`。

```ts
ChatClient.getInstance().chatManager.addMessageListener({
  onMessagesReceived: (messages: ChatMessage[]) => {
    for (const msg of messages) {
      const updateConv = msg.conversationUpdateEnabled;
      const countUnread = msg.unreadEnabled;
      const saveHistory = msg.historyStorageEnabled;
    }
  },
});
```

示例中的 `updateConv`、`countUnread` 和 `saveHistory` 分别表示是否更新会话、是否计入会话未读数和是否保存云端历史。

如果还需要 [接收流式消息](message_stream_receive.html)，请在 `ChatMessageEventListener` 中实现 `onStreamMessagesReceived` 回调。在收到流式消息分片时，可通过相同的三个属性读取控制项。

## 验证设置是否生效

使用两个测试账号，选择已有消息预览的单聊会话。请在发送端查看日志，在接收端通过调试器查看回调和变量值。验证期间避免收发其他消息，也不要将会话标为已读。

1. 在接收端注册监听器，获取目标会话对象 `conversation`。分别调用 `await conversation.getLatestMessage()` 和 `await conversation.getUnreadCount()`，记录最后一条消息的 `msgId` 和会话未读数。
2. 在发送端运行 [发送示例](#发送带控制项的消息)，确认 `onSuccess` 回调输出“发送成功”。
3. 在接收端的 `onMessagesReceived` 回调中找到这条订单通知。确认 `updateConv`、`countUnread` 和 `saveHistory` 均为 `false`，并通过 `msg.msgId` 记录这条通知的消息 ID。
4. 在接收端再次查询会话，确认最后一条消息的 ID 和未读数与发送前一致。
5. 从服务端 [获取历史消息](message_retrieve.html)，确保查询范围覆盖通知的发送时间。核对消息 ID，确认结果中不包含这条通知。

## 注意事项

- 调用 `await conversation.getLatestMessage()` 获取会话的最后一条消息时，SDK 会跳过已关闭会话更新的消息。撤回或删除会话中的最后一条消息后，重新确定最后一条消息时也遵循此规则。
- 未赋值时，`ChatMessage` 从原型上的读取方法获取默认值 `true`。显式赋值后，该控制项成为消息实例自身的可枚举属性，SDK 会将它传给原生层。
- 封装发送方法时，只为需要设置的控制项赋值。不要在创建消息时统一将三个属性初始化为 `true`。
- 示例直接传入监听器对象。若需移除监听器，请先将该对象保存为 `listener`，用它注册监听器，并在不再需要时调用 `ChatClient.getInstance().chatManager.removeMessageListener(listener)`。

## 常见错误与排查

如果消息发送失败，先查看 `onError` 回调中的 `error.code`。若发送成功但会话显示与预期不符，请对照接收端读取的控制项排查。

### 常见错误码

下表列出了设置消息控制项时可能遇到的错误。

| 错误码 | 常量 | 说明 | 常见原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| `500` | `MESSAGE_INVALID` | 消息不合法。 | 为聊天室消息、透传消息或消息话题中的消息设置了控制项。 | 检查会话类型、消息类型和消息话题标记。重新创建消息，不设置任何控制项，直接发送。 |

### 常见问题

**为什么读取到的值都是 `true`，发送仍可能失败？**

读取结果为 `true` 时，该属性可能使用默认值，也可能已显式赋值。若收到错误码 `500`，请检查创建或复制消息时是否对不支持的消息类型写入了控制项。

**为什么关闭未读计数后，消息仍显示为未读？**

关闭未读计数仅表示该消息不计入会话未读数，不影响消息本身的已读或未读状态。

- `unreadEnabled` 表示消息是否计入会话未读数。
- `hasRead` 表示消息本身是否已读。值为 `false` 时，消息仍处于未读状态。

你可以在接收消息前后分别调用 `await conversation.getUnreadCount()`，确认会话未读数是否增加。

**为什么关闭云端历史存储后，本地仍能查到消息？**

将 `historyStorageEnabled` 设为 `false` 只控制服务端的漫游存储。请确认查询的是服务端历史消息，并按消息 ID 核对结果。本地数据库仍可保存这条消息。

## 相关文档

- [发送消息](message_send.html)
- [接收消息](message_receive.html)
- [接收流式消息](message_stream_receive.html)
- [会话列表](conversation_list.html)
