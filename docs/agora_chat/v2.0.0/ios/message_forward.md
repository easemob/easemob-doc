# 转发消息

## 功能说明

转发消息是指将当前会话中发送成功或接收到的消息转发至其他会话。例如，用户 A 向用户 B 发送一条消息后，用户 B 可以将该消息转发给用户 C、群组或聊天室。

Agora Chat iOS SDK 支持以下转发方式：

 - **转发单条消息**：基于原消息对象创建一条新消息，复用原消息的消息体和扩展字段，再将其发送至目标单聊、群聊、聊天室或消息话题。该方式支持文本、图片、音频、视频、文件、位置、透传、自定义及合并消息等消息类型；转发复合消息时需保留完整的有序消息体列表。
 - **转发多条消息**：将多条消息合并为一条合并消息，再发送至目标会话。接收方可以展开合并消息，查看其中包含的消息内容。详见 [发送合并消息](message_send.html#发送合并消息)。

转发操作会生成并发送一条新消息，新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。对于附件消息，SDK 可以复用原消息中的服务端附件地址，无需重新上传附件；若原附件已因超过存储期限从服务器删除，接收方将无法下载该附件。

## 前提条件

开始前，请确保满足以下条件：

 - 完成 SDK 初始化，详见[快速开始](quickstart.html)。
 - 了解 Agora Chat 的使用限制，详见[使用限制](limitation.html)。

## 转发单条消息

普通单消息体消息与复合消息的流程如下。

#### 转发普通单消息体消息

1. 调用 `getMessageWithMessageId:` 根据消息 ID 获取原消息。若返回 `nil` 或消息体不存在，应先获取完整消息，再继续转发。
2. 调用 `AgoraChatMessage` 的 `initWithConversationID:body:ext:`，传入目标会话 ID、原消息的 `body` 及按业务需要保留的 `ext`，创建新消息。
3. 设置新消息的 `chatType`，指定单聊、群聊或聊天室。
4. 调用 `sendMessage:progress:completion:` 发送新消息。通过 `progress` 处理附件上传进度，通过 `completion` 中的 `error` 判断发送结果：`error` 为 `nil` 表示成功，否则按错误码和描述处理失败。

:::tip
合并消息也可以作为单条消息直接转发。
:::

#### 转发复合消息

支持转发复合消息。转发时需创建独立的新消息，并按消息体结构选择初始化方法。

1. 调用 `getMessageWithMessageId:` 获取原消息，确认 `contentType` 为 `AgoraChatMessageBodyTypeMultiBody`，并读取完整、有序的 `bodies` 列表。
2. 调用 `initWithConversationID:bodies:ext:`，传入目标会话 ID、完整的 `bodies` 和按需保留的业务扩展字段，创建新消息。仅传入 `body` 会丢失后续消息体。
3. 设置新消息的 `chatType`，再调用 `sendMessage:progress:completion:` 发送，通过完成回调获取最终结果。上传进度完成不等同于整条消息发送成功。

单条消息可以转发至单聊、群聊、聊天室或消息话题，支持文本、图片、音频、视频、文件、位置、自定义、合并及复合消息。转发到消息话题时，目标会话 ID 使用话题 ID，`chatType` 设置为 `AgoraChatTypeGroupChat`，并设置 `isChatThreadMessage = YES`。复合消息的类型组合和数量限制见 [发送复合消息](message_send.html#发送复合消息)。

两种流程均应创建新消息，不要直接复用原消息对象或复制其消息 ID、发送状态和接收方。扩展字段只保留适用于目标会话的业务数据。

转发图片、语音、视频或文件等附件消息时，可复用仍然有效的服务端附件地址，无需重新上传对应附件。如果原附件因超过存储期限已从服务器删除，转发后的消息仍可能包含原附件地址，但接收方将无法下载该附件。

```objectivec
// messageId 为要转发的本地消息 ID。
NSString *messageId = @"messageId";
AgoraChatMessage *sourceMessage = [[AgoraChatClient sharedClient].chatManager getMessageWithMessageId:messageId];
if (!sourceMessage || sourceMessage.bodies.count == 0) {
    return;
}

// 单聊传入对端用户 ID，群聊传入群组 ID，聊天室传入聊天室 ID。
NSString *conversationId = @"conversationId";

// 根据原消息的结构创建独立的新消息，按需保留业务扩展字段。
AgoraChatMessage *forwardMessage;
if (sourceMessage.contentType == AgoraChatMessageBodyTypeMultiBody) {
    forwardMessage = [[AgoraChatMessage alloc]
        initWithConversationID:conversationId
        bodies:sourceMessage.bodies
        ext:sourceMessage.ext];
} else {
    forwardMessage = [[AgoraChatMessage alloc]
        initWithConversationID:conversationId
        body:sourceMessage.body
        ext:sourceMessage.ext];
}
if (!forwardMessage) {
    return;
}

// 默认单聊。转发至群聊或聊天室时，分别设置为 AgoraChatTypeGroupChat 或 AgoraChatTypeChatRoom。
forwardMessage.chatType = AgoraChatTypeGroupChat;

// 转发到消息话题时，将会话 ID 设置为话题 ID，并标记为话题消息。
// forwardMessage.isChatThreadMessage = YES;

// 发送转发后的新消息。
[[AgoraChatClient sharedClient].chatManager sendMessage:forwardMessage
                                        progress:nil
                                      completion:^(AgoraChatMessage *message, AgoraChatError *error) {
    if (!error) {
        // 转发成功。
    } else {
        // 转发失败，根据 error.code 和 error.errorDescription 处理。
    }
}];
```

## 转发多条消息

对于转发多条消息，Agora Chat 支持将多个消息合并在一起进行转发，详见[发送合并消息](message_send.html#发送合并消息)。

## 注意事项

- 转发消息本质上是一条新消息。转发后生成的新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。
- iOS SDK 接收到转发消息时，返回的仍是标准的 `AgoraChatMessage` 对象，不会自动标记该消息是否由转发产生。若业务上需要区分普通消息和转发消息，建议在转发时通过 `ext` 属性添加自定义标记字段，并在接收时自行解析。
- 对于单条转发，接收方收到的是重新创建并发送的新消息。虽然消息体内容通常与原消息保持一致，但消息元数据已经发生变化，因此不应将其视为原消息本身。
- 对于附件消息，转发时通常复用原消息中的服务端附件地址，无需重新上传附件。若原附件已超过存储期限并被服务端删除，接收方仍可能收到该条转发消息，但无法下载对应附件。
- 对于合并消息，接收方首先收到一条消息体类型为 `AgoraChatMessageBodyTypeCombine` 的 `AgoraChatMessage`。若要查看其中包含的原始消息，需要调用 `downloadAndParseCombineMessage:completion:` 方法下载并解析合并消息。
- 若消息被转发至消息话题，可结合 `AgoraChatMessage` 的 `isChatThreadMessage`、`conversationId` 和 `chatType` 属性，判断该消息是否属于消息话题及其对应的会话信息。

## 接口列表

| API 名称 | 所属模块/类型 | 说明 |
| :--- | :--- | :--- |
| [`getMessageWithMessageId`](#转发单条消息) | `IAgoraChatManager` | 根据消息 ID 获取本地消息。 |
| [`initWithConversationID:body:ext:`](#转发单条消息) | `AgoraChatMessage` | 使用原消息体创建普通单消息体发送消息。 |
| [`initWithConversationID:bodies:ext:`](#转发单条消息) | `AgoraChatMessage` | 使用完整有序消息体列表创建转发消息。 |
| [`bodies`](#转发单条消息) | `AgoraChatMessage` | 获取原消息的全部有序消息体。 |
| [`ext`](#转发单条消息) | `AgoraChatMessage` | 获取原消息的扩展字段。 |
| [`chatType`](#转发单条消息) | `AgoraChatMessage` | 设置新消息的会话类型。 |
| [`sendMessage`](#转发单条消息) | `IAgoraChatManager` | 发送转发消息。 |
