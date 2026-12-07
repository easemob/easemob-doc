# 转发消息

## 功能说明

转发消息是指将当前会话中发送成功或接收到的消息转发至其他会话。例如，用户 A 向用户 B 发送一条消息后，用户 B 可以将该消息转发给用户 C、群组或聊天室。

环信即时通讯 IM HarmonyOS SDK 支持以下转发方式：

- **转发单条消息**：基于原消息的消息体和扩展字段创建一条新消息，再将其发送至目标单聊、群聊或聊天室。该方式支持文本、图片、语音、视频、文件、位置、透传、自定义及合并消息等消息类型；自 SDK 5.2.0 起支持转发复合消息，需保留完整有序消息体列表。
- **转发多条消息**：将多条消息合并为一条合并消息，再发送至目标会话。接收方可以展开合并消息，查看其中包含的消息内容。详见 [发送合并消息](message_send.html#发送合并消息)。

转发操作会生成并发送一条新消息。新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。对于附件消息，SDK 可以复用原消息中的服务端附件地址，无需重新上传附件；若原附件因超过存储期限已从服务器删除，接收方将无法下载该附件。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化并连接到服务器，详见 [快速开始](quickstart.html)。
- 了解环信即时通讯 IM 的使用限制，详见 [使用限制](/product/limitation.html)。

## 转发单条消息

自 SDK 5.2.0 起，支持转发复合消息。转发时需创建独立的新消息，并按消息体结构选择 `ChatMessage#createSendMessage` 的第二个参数。普通单消息体消息与复合消息的流程如下。

#### 转发普通单消息体消息

1. 调用 `ChatManager#getMessage` 根据消息 ID 获取原消息。若返回 `undefined` 或消息体不存在，应先获取完整消息，再继续转发。
2. 调用 `ChatMessage#createSendMessage`，依次传入目标 ID、原消息的 `getBody()` 和目标 `ChatType`，创建新消息。
3. 如需保留业务扩展字段，通过原消息 `ext()` 读取扩展，再调用新消息的 `setExt` 设置。只保留适用于目标会话的数据。
4. 通过 `setMessageStatusCallback` 设置 `ChatCallback`，再调用 `ChatManager#sendMessage`，通过 `onSuccess`、`onError` 获取最终结果。

#### 转发复合消息

1. 调用 `ChatManager#getMessage` 获取原消息，确认 `getType()` 为 `ContentType.MULTIBODY`，并通过 `getBodies()` 读取完整有序消息体数组。
2. 调用 `ChatMessage#createSendMessage(to, bodies, chatType)`，传入目标 ID、完整数组和会话类型，保留全部内容及排列顺序。仅复制 `getBody()` 会丢失后续消息体；创建结果为 `undefined` 时不要继续发送。
3. 按需复制适用于目标会话的扩展字段，并设置发送状态回调，方式与单消息体消息相同。
4. 调用 `ChatManager#sendMessage` 发送新消息，通过发送状态回调获取最终结果。

:::tip
合并消息也可以作为单条消息直接转发。
:::

单条消息可以转发至单聊、群聊或聊天室，支持文本、图片、语音、视频、文件、位置、透传、自定义、合并及复合消息。目标会话类型分别使用 `ChatType.Chat`、`GroupChat` 和 `ChatRoom`。

两种流程均应创建新消息，不要复用原消息对象或复制原消息的 ID、发送状态和接收方。`sendMessage` 返回 `void`，最终结果以发送状态回调为准，见 [发送过程回调](message_send.html#发送过程回调)。

转发附件消息时，可复用仍然有效的服务端附件地址，无需重新上传对应附件。如果原附件已因超过存储期限被服务器删除，转发消息仍可能包含原地址，但接收方将无法下载该附件。

```typescript
function forwardMessage(messageId: string, to: string, chatType: ChatType): void {
  const manager: ChatManager | undefined = ChatClient.getInstance().chatManager();
  const source: ChatMessage | undefined = manager?.getMessage(messageId);
  if (!manager || !source) {
    return;
  }
  let forwarded: ChatMessage | undefined;
  if (source.getType() === ContentType.MULTIBODY) {
    // 复合消息：保留全部消息体及其排列顺序。
    forwarded = ChatMessage.createSendMessage(to, source.getBodies(), chatType);
  } else {
    const body: ChatMessageBody | undefined = source.getBody();
    if (!body) {
      return;
    }
    forwarded = ChatMessage.createSendMessage(to, body, chatType);
  }
  if (!forwarded) {
    return;
  }
  // 示例复制全部扩展，实际使用时按目标会话的业务需要筛选。
  forwarded.setExt(source.ext());
  forwarded.setMessageStatusCallback({
    onSuccess: (): void => {
      // 转发成功。
    },
    onError: (code: number, error: string): void => {
      // 转发失败，根据错误码和错误描述处理。
    },
    onProgress: (progress: number): void => {
      // 消息级附件总上传进度，不代表整条消息已经发送成功。
    }
  });
  manager.sendMessage(forwarded);
}
```

## 转发多条消息

对于转发多条消息，环信即时通讯 IM 支持将多条消息合并为一条合并消息后进行转发，详见 [发送合并消息](message_send.html#发送合并消息)。

## 注意事项

- 转发消息本质上是一条新消息。转发后生成的新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。
- SDK 接收到单条转发消息时，返回的仍是标准 `ChatMessage` 对象，不会自动标记该消息是否由转发产生。若业务需要区分普通消息和转发消息，建议在转发时通过 `ext` 添加自定义标记，并在接收时自行解析。
- 单条转发会重新创建并发送一条消息。虽然新消息复用原消息的消息体和扩展字段，但其消息元数据已经变化，因此不应将其视为原消息本身。
- 转发附件消息时，SDK 可以复用原消息中的服务端附件地址，无需重新上传附件。若原附件因超过存储期限已被服务端删除，接收方仍可能收到转发消息，但无法下载对应附件。
- 接收合并消息时，消息类型为 `ContentType.COMBINE`。如需查看其中包含的消息内容，应调用 `ChatManager#downloadAndParseCombineMessage` 下载并解析。详见 [接收合并消息](message_receive.html#接收合并消息)。

## 接口列表

<div class="harmonyos-api-list-table">

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`getMessage`](#转发单条消息) | `ChatManager` | 根据消息 ID 获取本地消息；未找到时返回 `undefined`。 |
| [`getBody`](#转发单条消息) | `ChatMessage` | 获取原消息的首个消息体。 |
| [`getBodies`](#转发单条消息) | `ChatMessage` | 自 5.2.0 起读取全部有序消息体。 |
| [`getType`](#转发单条消息) | `ChatMessage` | 判断整条消息是否为复合消息。 |
| [`createSendMessage`](#转发单条消息) | `ChatMessage` | 根据目标会话、单个消息体或完整有序消息体数组、会话类型创建新消息。 |
| [`ext`](#转发单条消息) | `ChatMessage` | 获取原消息的扩展字段。 |
| [`setExt`](#转发单条消息) | `ChatMessage` | 设置新消息的扩展字段。 |
| [`sendMessage`](#转发单条消息) | `ChatManager` | 发送转发消息。 |
| [`downloadAndParseCombineMessage`](#注意事项) | `ChatManager` | 下载并解析合并消息附件。 |

</div>
