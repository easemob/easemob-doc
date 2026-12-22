# 转发消息

## 功能说明

转发消息是指将当前会话中发送成功或接收到的消息转发至其他会话。例如，用户 A 向用户 B 发送一条消息后，用户 B 可以将该消息转发给用户 C、群组或聊天室。

Agora Chat Flutter SDK 支持以下转发方式：

- **转发单条消息**：基于原消息对象创建一条新消息，复用原消息的消息体和扩展字段，再将其发送至目标单聊、群聊、聊天室或消息话题。该方式支持文本、图片、语音、视频、文件、位置、自定义及合并消息等消息类型。
- **转发多条消息**：将多条消息合并为一条合并消息，再发送至目标会话。接收方可以展开合并消息，查看其中包含的消息内容。详见 [发送合并消息](message_send.html#发送合并消息)。

转发操作会生成并发送一条新消息，新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。对于附件消息，SDK 可以复用原消息中的服务端附件地址，无需重新上传附件；若原附件已因超过存储期限而从服务器删除，接收方将无法下载该附件。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化，详见 [初始化](initialization.html) 和 [登录](login.html)。
- 了解 Agora Chat 的使用限制，详见[使用限制](limitation.html)。

## 转发单条消息

转发单条消息时，先获取原消息，再使用原消息体创建一条独立的新消息。以下流程适用于普通单消息体消息。

#### 转发普通单消息体消息

1. 调用 `ChatManager#loadMessage` 根据消息 ID 获取本地原消息。若返回 `null`，应先获取完整消息，再继续转发。
2. 调用 `ChatMessage#createSendMessage`，通过 `body` 传入原消息的 `body`，通过 `to` 指定目标 ID，并通过 `chatType` 指定单聊、群聊或聊天室，创建新的发送消息。
3. 如需保留业务扩展字段，将原消息 `attributes` 中需要的字段复制到新消息的 `attributes`。只保留适用于目标会话的数据。
4. 在发送前通过 `ChatManager#addMessageEvent` 注册 `ChatMessageEvent`，再调用 `ChatManager#sendMessage`。通过 `onSuccess`、`onError` 获取最终结果，通过 `onProgress` 处理附件上传进度。不要仅凭 `sendMessage` 返回的 Future 完成判断发送成功，详见 [发送过程回调](message_send.html#发送过程回调)。

:::tip
合并消息也可以作为单条消息直接转发。

透传消息不会写入本地数据库，无法通过上述 `loadMessage` 流程转发。如需向其他会话发送相同指令，请在 `onCmdMessagesReceived` 回调中读取指令，按业务协议创建并发送新的透传消息。
:::

#### 转发复合消息

支持转发复合消息，流程如下：

1. 调用 `ChatManager#loadMessage` 获取原消息。若返回 `null`，应先获取原消息，再继续转发。
2. 通过 `contentType` 确认原消息为 `MessageType.MULTIBODY`，并读取完整、有序的 `bodies`。
3. 调用 `ChatMessage#createMultiBodySendMessage`，传入目标 `targetId`、完整的 `bodies` 和目标会话类型 `chatType`，创建新的发送消息。不要仅复制 `body`，否则会丢失首个消息体之后的内容。
4. 如需保留业务扩展字段，将原消息 `attributes` 中适用于目标会话的字段复制到新消息。
5. 调用 `ChatManager#sendMessage` 发送新消息，并通过发送前注册的 `ChatMessageEvent` 获取最终发送结果。

单条消息可以转发至单聊、群聊、聊天室或消息话题，支持文本、图片、语音、视频、文件、位置、自定义、合并及复合消息。转发到消息话题时，目标 ID 使用话题 ID，`chatType` 设置为 `ChatType.GroupChat`，并将新消息的 `isChatThreadMessage` 设置为 `true`。

转发应创建独立的新消息，不要直接复用原消息对象，也不要复制原消息的 ID、发送状态或接收方。

转发包含附件的消息时，SDK 可以复用原消息中的服务端附件地址，无需重新上传对应附件。如果附件因超过存储期限已从服务器删除，转发后的消息仍可能包含原附件地址，但接收方将无法下载该附件。

以下示例根据原消息类型，分别创建普通单消息体消息或复合消息：

```dart
Future<void> forwardMessage(String messageId) async {
  final ChatManager manager = ChatClient.getInstance.chatManager;

  try {
    final ChatMessage? sourceMessage = await manager.loadMessage(messageId);
    if (sourceMessage == null || sourceMessage.bodies.isEmpty) {
      return;
    }

    // 单聊使用对端用户 ID，群聊使用群组 ID，聊天室使用聊天室 ID。
    const String targetId = 'conversationId';
    const ChatType chatType = ChatType.GroupChat;

    final ChatMessage newMessage;
    if (sourceMessage.contentType == MessageType.MULTIBODY) {
      // 复合消息：保留全部消息体及其排列顺序。
      newMessage = ChatMessage.createMultiBodySendMessage(
        targetId: targetId,
        bodies: sourceMessage.bodies,
        chatType: chatType,
      );
    } else {
      // 普通单消息体消息：使用原消息的唯一消息体。
      newMessage = ChatMessage.createSendMessage(
        body: sourceMessage.body,
        to: targetId,
        chatType: chatType,
      );
    }

    // 转发到消息话题时，targetId 使用话题 ID，
    // chatType 使用 ChatType.GroupChat，并设置以下属性。
    // newMessage.isChatThreadMessage = true;

    // 示例复制全部扩展字段，实际使用时按目标会话的业务需要筛选。
    final Map<String, dynamic>? attributes = sourceMessage.attributes;
    if (attributes != null) {
      newMessage.attributes = Map<String, dynamic>.from(attributes);
    }

    // 发送前应已注册或复用 ChatMessageEvent，监听最终发送结果。
    await manager.sendMessage(newMessage);
  } on ChatError catch (error) {
    // 获取原消息或提交发送失败。
    // 根据 error.code 和 error.description 处理。
  }
}
```

最终发送结果通过 `ChatMessageEvent` 的 `onSuccess`、`onError` 返回，不要仅凭 `sendMessage` 返回的 Future 完成判断发送成功。使用回调中的本地消息 ID 匹配本次转发消息，并随页面或业务模块的生命周期管理监听器，详见 [发送过程回调](message_send.html#发送过程回调)。

## 转发多条消息

对于转发多条消息，Agora Chat 支持将多条消息合并在一起进行转发，详见 [发送合并消息](message_send.html#发送合并消息)。

## 注意事项

- 转发消息本质上是一条新消息。转发后生成的新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。
- SDK 接收到单条转发消息时，返回的仍是标准 `ChatMessage` 对象，不会自动标记该消息是否由转发产生。若业务需要区分普通消息和转发消息，建议在转发时通过 `attributes` 添加自定义标记，并在接收时自行解析。
- 单条转发会重新创建并发送一条消息。虽然新消息通常复用原消息的消息体和扩展字段，但其消息元数据已发生变化，因此不应将其视为原消息本身。
- 转发附件消息时，SDK 可以复用原消息中的服务端附件地址，无需重新上传附件。若原附件因超过存储期限已被服务端删除，接收方仍可能收到转发消息，但无法下载对应附件。
- 接收合并消息时，消息体为 `CombineMessageBody`。如需查看其中包含的消息内容，需调用 `ChatManager#fetchCombineMessageDetail` 下载并解析。
- 若消息被转发至消息话题，可通过 `ChatMessage#isChatThreadMessage` 判断其是否为消息话题消息；如需进一步获取会话 ID 和会话类型，可读取 `ChatMessage#conversationId` 和 `ChatMessage#chatType`。

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`loadMessage`](#转发单条消息) | `ChatManager` | 根据消息 ID 获取本地消息。 |
| [`createSendMessage`](#转发单条消息) | `ChatMessage` | 创建单消息体发送消息。 |
| [`attributes`](#转发单条消息) | `ChatMessage` | 获取原消息的扩展字段。 |
| [`sendMessage`](#转发单条消息) | `ChatManager` | 发送转发消息。 |
