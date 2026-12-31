# 设置消息控制项

## 功能说明

从环信即时通讯 IM HarmonyOS SDK 1.17.0 开始，你可以为每条普通单聊或群聊消息设置会话更新、未读计数和云端历史存储（消息漫游）三个控制项。三个控制项相互独立，默认均开启。

例如，发送“您的订单已发货”时，可以关闭会话更新和未读计数，保留云端历史存储。用户仍能在聊天页面看到通知，也可以从服务端拉取这条历史消息。会话列表中的消息预览、排序和未读数保持不变。

三个设置方法均可按需调用。调用时，传入 `true` 开启对应的控制项，传入 `false` 关闭。未调用某个设置方法时，对应的读取方法默认返回 `true`。下表列出了 `ChatMessage` 的三个控制项及对应的设置和读取方法。

| 控制项 | 设置方法 | 读取方法 | 设为 `false` 时的效果 |
| :--- | :--- | :--- | :--- |
| 会话更新 | `setConversationUpdateEnabled(enabled: boolean)` | `isConversationUpdateEnabled()` | 不更新会话的最后一条消息、最近更新时间和列表位置。 |
| 未读计数 | `setUnreadEnabled(enabled: boolean)` | `isUnreadEnabled()` | 接收方的会话未读数不增加，已有未读数和消息本身的已读状态不受影响。 |
| 云端历史存储 | `setHistoryStorageEnabled(enabled: boolean)` | `isHistoryStorageEnabled()` | 服务端不保存这条消息的漫游历史。在线投递、离线补收和客户端本地存储不受影响。 |

## 使用限制

HarmonyOS SDK 仅支持为单聊消息（`ChatType.Chat`）和群聊消息（`ChatType.GroupChat`）设置控制项。以下三类消息均不支持。

- 聊天室消息，`message.getChatType()` 返回 `ChatType.ChatRoom`。
- 透传消息，`message.getType()` 返回 `ContentType.CMD`。
- 消息话题中的消息，`message.isChatThreadMessage()` 返回 `true`。

## 技术原理

1. 发送方调用 `ChatMessage.createTextSendMessage` 创建消息，设置控制项后，调用 `sendMessage` **发送消息**。若三个控制项均未设置，SDK 不会在发送的消息中携带控制项字段。
2. 服务端根据云端历史存储设置决定是否将消息存入**云端历史记录**。若关闭云端历史存储，接收方仍可收到该消息，但无法从服务端拉取该消息。
3. 收发双方的 SDK 根据会话更新设置决定是否**更新本地会话**。
4. 接收方的 SDK 根据未读计数设置决定是否**增加会话未读数**。

若本地尚不存在对应的会话，且该消息既不更新会话，也不计入未读数，SDK 不会为该消息创建空会话。

## 前提条件

- 已集成环信即时通讯 IM HarmonyOS SDK 1.17.0 或以上版本，完成 SDK 初始化并登录，确保已连接到环信服务器。详见 [快速开始](quickstart.html)。
- 已获取接收方的用户 ID 或目标群组的群组 ID。发送群聊消息时，发送方须已加入目标群组且具有发言权限。
- 已了解环信即时通讯 IM 的 [使用限制](/product/limitation.html)。

## 发送带控制项的消息

:::notice
对聊天室消息、透传消息或消息话题中的消息设置任一控制项，即使显式设为 `true`，发送时也会返回错误码 `500`。如果多种消息共用发送逻辑，请先按 [使用限制](#使用限制) 判断消息类型，再设置控制项。
:::

以下示例发送一条单聊订单通知，关闭会话更新和未读计数，开启云端历史存储。`user2` 为接收方的用户 ID。若要发送群聊消息，请将 `user2` 替换为群组 ID，并调用 `message.setChatType(ChatType.GroupChat)` 设置会话类型。

```ts
let message = ChatMessage.createTextSendMessage("user2", "您的订单已发货");
if (message) {
  message.setChatType(ChatType.Chat); // 支持 ChatType.Chat / ChatType.GroupChat

  // 按需设置控制项
  message.setConversationUpdateEnabled(false); // 不更新会话末条与排序
  message.setUnreadEnabled(false);             // 不计入会话未读数
  message.setHistoryStorageEnabled(true);      // 保存云端漫游历史

  message.setMessageStatusCallback({
    onSuccess: () => {
      console.info("发送成功");
    },
    onError: (code: number, error: string) => {
      console.error(`发送失败: code=${code}, error=${error}`);
    }
  });
  ChatClient.getInstance().chatManager()?.sendMessage(message);
}
```

发送方调用 `setMessageStatusCallback` 注册发送状态回调。发送成功时，SDK 触发 `onSuccess` 回调。发送失败时，SDK 触发 `onError` 回调，通过 `code` 和 `error` 分别返回错误码和错误描述。

若不希望保留这条通知的漫游历史，请将示例中的 `message.setHistoryStorageEnabled(true)` 改为 `message.setHistoryStorageEnabled(false)`。

## 接收消息并读取控制项

接收方在消息到达前调用 `ChatClient.getInstance().chatManager()?.addMessageListener` 注册消息监听器。SDK 收到普通消息时触发 `onMessageReceived` 回调。对于业务服务端通过 RESTful API 发送的普通消息，也可以在该回调中读取控制项。

以下示例在 `onMessageReceived` 回调中逐条读取消息的控制项。三个读取方法均无参数，返回值类型为 `boolean`。

```ts
let msgListener: ChatMessageListener = {
  onMessageReceived: (messages: Array<ChatMessage>) => {
    messages.forEach((msg: ChatMessage) => {
      const updateConv: boolean = msg.isConversationUpdateEnabled();
      const countUnread: boolean = msg.isUnreadEnabled();
      const saveHistory: boolean = msg.isHistoryStorageEnabled();
    });
  }
};
ChatClient.getInstance().chatManager()?.addMessageListener(msgListener);
```

示例中的 `updateConv`、`countUnread` 和 `saveHistory` 分别表示是否更新会话、是否计入会话未读数和是否保存云端历史。不再需要监听消息时，调用 `ChatClient.getInstance().chatManager()?.removeMessageListener(msgListener)` 移除注册时使用的监听器。

如果还需要 [接收流式消息](message_stream_receive.html)，请在 `ChatMessageListener` 中实现 `onStreamMessageReceived` 回调。收到流式消息分片时，调用相同的三个方法即可读取控制项。

## 验证设置是否生效

使用两个测试账号，选择已有消息预览的单聊会话。请在发送端查看日志，在接收端通过调试器查看回调和变量值。验证期间避免收发其他消息，也不要将会话标为已读。

1. 在接收端注册监听器，获取目标会话对象 `conversation`。记录 `conversation.getLatestMessage()?.getMsgId()` 返回的消息 ID 和 `conversation.getUnreadMsgCount()` 返回的未读数。
2. 在发送端运行 [发送示例](#发送带控制项的消息)，确认 `onSuccess` 回调输出“发送成功”。
3. 在接收端的 `onMessageReceived` 回调中找到这条订单通知。确认 `updateConv` 和 `countUnread` 均为 `false`，`saveHistory` 为 `true`，并通过 `msg.getMsgId()` 记录这条通知的消息 ID。
4. 在接收端再次查询会话，确认最后一条消息的 ID 和未读数与发送前一致。
5. 从服务端 [获取历史消息](message_retrieve.html)，确保查询范围覆盖通知的发送时间。核对消息 ID，确认结果中包含这条通知。

## 注意事项

- 调用 `conversation.getLatestMessage()` 获取会话的最后一条消息时，SDK 会跳过已关闭会话更新的消息。撤回或删除会话中的最后一条消息后，重新确定最后一条消息时也遵循此规则。
- 使用公共发送方法时，先检查会话类型和消息类型，再调用 `isChatThreadMessage()` 判断是否为消息话题中的消息。仅对支持的消息按需设置控制项。
- 示例仅在 `ChatMessage.createTextSendMessage` 返回消息对象后才发送消息。若没有收到发送结果回调，请先确认消息对象和 `chatManager()` 返回的实例均可用。
- 移除监听器时，请传入注册时使用的 `msgListener` 对象，避免重复注册后多次处理同一条消息。

## 常见错误与排查

如果消息发送失败，先查看 `onError` 回调中的 `code`。若发送成功但会话显示与预期不符，请对照接收端读取的控制项排查。

### 常见错误码

下表列出了设置消息控制项时可能遇到的错误。

| 错误码 | 常量 | 说明 | 常见原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| `500` | `ChatError.MESSAGE_INVALID` | 消息不合法。 | 为聊天室消息、透传消息或消息话题中的消息设置了控制项。 | 检查会话类型、消息类型和消息话题标记。重新创建消息，不设置任何控制项，直接发送。 |

### 常见问题

**为什么读取到的值都是 `true`，发送仍可能失败？**

未调用设置方法和显式传入 `true` 时，读取结果相同。SDK 会将显式传入 `true` 视为设置了控制项。若收到错误码 `500`，请检查公共发送逻辑是否对所有消息都调用了设置方法。

**为什么关闭未读计数后，消息仍显示为未读？**

关闭未读计数仅表示该消息不计入会话未读数，不影响消息本身的已读或未读状态。

- `isUnreadEnabled()` 表示消息是否计入会话未读数。
- `isUnread()` 表示消息本身是否处于未读状态。

你可以在接收消息前后分别调用 `conversation.getUnreadMsgCount()`，确认会话未读数是否增加。

**为什么关闭云端历史存储后，本地仍能查到消息？**

调用 `setHistoryStorageEnabled(false)` 只控制服务端的漫游存储。请确认查询的是服务端历史消息，并按消息 ID 核对结果。本地数据库仍可保存这条消息。

## 相关文档

- [发送消息](message_send.html)
- [接收消息](message_receive.html)
- [接收流式消息](message_stream_receive.html)
- [会话列表](conversation_list.html)
