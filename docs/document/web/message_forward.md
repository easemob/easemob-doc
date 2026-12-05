# 转发消息

## 功能说明

转发消息是指将当前会话中发送成功或接收到的消息转发至其他会话。例如，用户 A 向用户 B 发送一条消息后，用户 B 可以将该消息转发给用户 C、群组、聊天室或消息话题。

环信即时通讯 IM SDK 支持以下转发方式：

- **转发单条消息**：基于原消息对象创建一条新消息，复用原消息的消息体和扩展字段，再将其发送至目标单聊、群聊、聊天室或消息话题。该方式支持文本、图片、语音、视频、文件、位置、透传、自定义及合并消息等消息类型。
- **转发多条消息**：将多条消息合并为一条合并消息，再发送至目标会话。接收方可以展开合并消息，查看其中包含的消息内容。详见 [发送合并消息](message_send.html#发送合并消息)。

转发操作会生成并发送一条新消息，新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。对于附件消息，SDK 可以复用原消息中的服务端附件地址，无需重新上传附件；若原附件已因超过存储期限而从服务器删除，接收方将无法下载该附件。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化并登录，详见 [快速开始](quickstart.html)。
- 已注册 `ChatManager`，能够通过 `client.chatManager` 调用消息创建、历史消息查询和消息发送等接口。
- 了解环信即时通讯 IM 的使用限制，详见 [使用限制](/product/limitation.html)。

## 转发单条消息

自 SDK 5.2.0 起，支持转发复合消息。转发时先获取原消息，再根据其类型创建新消息。普通单消息体消息与复合消息的流程如下。

#### 转发普通单消息体消息

1. 获取原消息对象。可以使用 `onMessage` 事件返回的消息、当前消息列表项，或 `getHistoryMessages`、`searchMessages` 返回的消息；确认原消息存在且内容完整后再继续。
2. 根据 `message.type` 调用对应的 `create*Message()` 方法，传入原 `message.body` 中需要的内容字段，以及目标 `conversationId` 和 `conversationType`，创建同类型的新消息。例如，文本使用 `createTextMessage()`，图片使用 `createImageMessage()`；复用远程附件时通过 `originalUrl` 传入其有效地址。
3. 如需保留业务扩展字段，将原消息 `ext` 中适用于目标会话的数据传给新消息。`receiverList`、回执和推送等可选配置也应按目标会话的需要设置。
4. 调用 `sendMessage()` 发送新消息，并通过返回的 Promise 获取最终结果：成功完成表示整条消息发送成功，失败时通过 `try...catch` 或 `.catch()` 处理。附件上传进度或上传完成回调不代替整条消息的发送结果。

:::tip
合并消息也可以作为单条消息直接转发。
:::

#### 转发复合消息

1. 获取原消息，确认 `message.type === 'multi_body'`，并读取 `message.body` 中完整、有序的分段数组。
2. 调用 `createMultiBodyMessage()`，将完整分段数组传入 `bodies`，同时设置目标 `conversationId`、`conversationType` 和按需保留的 `ext`。保留每个分段的类型、内容及有效的服务端附件信息，不要只复制首个分段。
3. 调用 `sendMessage()` 发送新消息，通过返回的 Promise 处理最终结果。

上述复合消息转发流程适用于已成功发送或接收到、具有完整分段内容和有效远端附件信息的消息。若附件尚未上传，仅有本地文件，应按照 [发送复合消息](message_send.html#发送复合消息) 的说明重新创建文件分段并组装，保持本地文件关联。

单条消息可以转发至单聊、群聊、聊天室或消息话题。转发到消息话题时，将 `conversationId` 设置为话题 ID，`conversationType` 设置为 `groupChat`，并设置 `isChatThread: true`。

转发应通过创建方法生成独立的新消息，不要直接修改原消息的会话信息后重发，也不要沿用原消息的 `msgLocalId`、`msgServerId` 或发送状态。

转发图片、语音、视频或文件等附件消息时，可复用仍然有效的服务端附件地址，无需重新上传对应附件。如果原附件因超过存储期限已从服务器删除，转发后的消息仍可能包含原附件地址，但接收方将无法下载该附件。


```typescript
import type {
  ChatConversationType,
  CombineMessageBody,
  CustomMessageBody,
  CmdMessageBody,
  FileMessageBody,
  ImageMessageBody,
  LocationMessageBody,
  Message,
  TextMessageBody,
  VideoMessageBody,
  VoiceMessageBody,
} from 'easemob-websdk';

// 原始消息对象通常来自 onMessage、当前消息列表、getHistoryMessages 或 searchMessages。
const targetMessage: Message = sourceMessage;

// 单聊传入对端用户 ID，群聊传入群组 ID，聊天室传入聊天室 ID。
// 转发到消息话题时，传入消息话题 ID，并将 conversationType 设为 groupChat，
// 同时设置 isChatThread: true。
const conversationId = 'conversationId';
const conversationType: ChatConversationType = 'groupChat';
const isChatThread = false;

async function buildForwardMessage(message: Message): Promise<Message> {
  switch (message.type) {
    case 'text': {
      const body = message.body as TextMessageBody;
      return client.chatManager.createTextMessage({
        conversationId,
        conversationType,
        isChatThread,
        content: body.content,
        targetLanguages: body.targetLanguages,
        ext: message.ext,
        webhookEnv: message.webhookEnv,
        deliverOnlineOnly: message.deliverOnlineOnly,
        receiverList: message.receiverList,
        priority: message.priority,
        needReadReceipt: message.needReadReceipt,
      });
    }

    case 'image': {
      const body = message.body as ImageMessageBody;
      return client.chatManager.createImageMessage({
        conversationId,
        conversationType,
        isChatThread,
        originalUrl: body.originalImageUrl || body.bigImageUrl,
        thumbnailUrl: body.thumbnailUrl,
        filename: body.filename,
        filetype: body.filetype,
        width: body.width,
        height: body.height,
        isGif: body.isGif,
        isOriginalImage: body.isOriginalImage,
        fileLength: body.fileLength,
        ext: message.ext,
        webhookEnv: message.webhookEnv,
        deliverOnlineOnly: message.deliverOnlineOnly,
        receiverList: message.receiverList,
        priority: message.priority,
        needReadReceipt: message.needReadReceipt,
      });
    }

    case 'voice': {
      const body = message.body as VoiceMessageBody;
      return client.chatManager.createVoiceMessage({
        conversationId,
        conversationType,
        isChatThread,
        originalUrl: body.url,
        filename: body.filename,
        filetype: body.filetype,
        duration: body.duration,
        fileLength: body.fileLength,
        ext: message.ext,
        webhookEnv: message.webhookEnv,
        deliverOnlineOnly: message.deliverOnlineOnly,
        receiverList: message.receiverList,
        priority: message.priority,
        needReadReceipt: message.needReadReceipt,
      });
    }

    case 'video': {
      const body = message.body as VideoMessageBody;
      return client.chatManager.createVideoMessage({
        conversationId,
        conversationType,
        isChatThread,
        originalUrl: body.url,
        thumbnailUrl: body.thumbnailUrl,
        filename: body.filename,
        filetype: body.filetype,
        duration: body.duration,
        width: body.width,
        height: body.height,
        fileLength: body.fileLength,
        ext: message.ext,
        webhookEnv: message.webhookEnv,
        deliverOnlineOnly: message.deliverOnlineOnly,
        receiverList: message.receiverList,
        priority: message.priority,
        needReadReceipt: message.needReadReceipt,
      });
    }

    case 'file': {
      const body = message.body as FileMessageBody;
      return client.chatManager.createFileMessage({
        conversationId,
        conversationType,
        isChatThread,
        originalUrl: body.url,
        filename: body.filename,
        filetype: body.filetype,
        fileSize: body.fileSize,
        fileLength: body.fileLength,
        ext: message.ext,
        webhookEnv: message.webhookEnv,
        deliverOnlineOnly: message.deliverOnlineOnly,
        receiverList: message.receiverList,
        priority: message.priority,
        needReadReceipt: message.needReadReceipt,
      });
    }

    case 'location': {
      const body = message.body as LocationMessageBody;
      return client.chatManager.createLocationMessage({
        conversationId,
        conversationType,
        isChatThread,
        latitude: body.latitude,
        longitude: body.longitude,
        address: body.address,
        buildingName: body.buildingName,
        ext: message.ext,
        webhookEnv: message.webhookEnv,
        deliverOnlineOnly: message.deliverOnlineOnly,
        receiverList: message.receiverList,
        priority: message.priority,
        needReadReceipt: message.needReadReceipt,
      });
    }

    case 'cmd': {
      const body = message.body as CmdMessageBody;
      return client.chatManager.createCmdMessage({
        conversationId,
        conversationType,
        isChatThread,
        action: body.action,
        ext: message.ext,
        webhookEnv: message.webhookEnv,
        deliverOnlineOnly: message.deliverOnlineOnly,
        receiverList: message.receiverList,
        priority: message.priority,
        needReadReceipt: message.needReadReceipt,
      });
    }

    case 'custom': {
      const body = message.body as CustomMessageBody;
      return client.chatManager.createCustomMessage({
        conversationId,
        conversationType,
        isChatThread,
        event: body.event,
        params: body.params,
        ext: message.ext,
        webhookEnv: message.webhookEnv,
        deliverOnlineOnly: message.deliverOnlineOnly,
        receiverList: message.receiverList,
        priority: message.priority,
        needReadReceipt: message.needReadReceipt,
      });
    }

    case 'combine': {
      const body = message.body as CombineMessageBody;
      const messageList =
        body.messageList ||
        (await client.chatManager.downloadAndParseCombineMessage({
          message,
        }));

      return client.chatManager.createCombineMessage({
        conversationId,
        conversationType,
        isChatThread,
        title: body.title,
        summary: body.summary,
        messageList,
        ext: message.ext,
        webhookEnv: message.webhookEnv,
        deliverOnlineOnly: message.deliverOnlineOnly,
        receiverList: message.receiverList,
        priority: message.priority,
        needReadReceipt: message.needReadReceipt,
      });
    }

    case 'multi_body': {
      if (!Array.isArray(message.body)) {
        throw new Error('复合消息的 body 必须为完整分段数组');
      }
      // 原消息应为已成功发送或接收的消息，附件需具有有效的远端信息。
      // 接收模型中的 body 数组对应创建参数中的 bodies，保持全部分段及原有顺序。
      return client.chatManager.createMultiBodyMessage({
        conversationId,
        conversationType,
        isChatThread,
        bodies: message.body,
        ext: message.ext,
      });
    }

    default:
      throw new Error(`Unsupported message type: ${message.type}`);
  }
}

try {
  const newMessage = await buildForwardMessage(targetMessage);
  const sentMessage = await client.chatManager.sendMessage(newMessage);
  console.log('转发成功：', sentMessage);
} catch (error) {
  console.error('创建或发送转发消息失败：', error);
}
```

## 转发多条消息

对于转发多条消息，环信即时通讯 IM SDK 支持将多条消息合并在一起进行转发，详见 [发送合并消息](message_send.html#发送合并消息)。

## 注意事项

- 转发消息本质上是一条新消息。转发后生成的新消息拥有独立的消息 ID、发送方、接收方和发送时间，不会改变原消息及其所在会话的数据。
- SDK 接收到转发消息时，返回的仍是标准消息对象，不会自动标记该消息是否由转发产生。若业务上需要区分“普通消息”和“转发消息”，建议在转发时通过 `ext` 自定义标记字段，并在接收时自行解析。
- 对于单条转发，接收方接收的是重新创建并发送的新消息。虽然消息体内容通常与原消息保持一致，但消息元数据已经发生变化，因此不应将其视为原消息本身。
- 对于附件消息，转发时通常复用原消息中的服务端附件地址，无需重新上传附件。若原附件已因超过存储期限而被服务端删除，接收方仍可能收到该条转发消息，但将无法下载对应附件。
- 对于合并消息，接收方先收到的是一条 `combine` 类型消息。若需要查看其中包含的原始消息内容，还需进一步调用 `downloadAndParseCombineMessage` 进行下载和解析。
- 若消息被转发至消息话题，接收方可结合 `isChatThread`、`conversationId` 和 `conversationType` 判断该消息是否属于消息话题。

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`getHistoryMessages`](message_retrieve.html) | `ChatManager` | 从服务器获取历史消息。转发单条消息时，可从返回结果中获取原始消息对象。 |
| [`searchMessages`](message_retrieve.html) | `ChatManager` | 按关键词和过滤条件搜索历史消息。需要从搜索结果中选择原始消息时可使用该接口。 |
| [`createTextMessage`](message_send.html#发送文本消息) | `ChatManager` | 创建转发后的文本消息。 |
| [`createImageMessage`](message_send.html#发送图片消息) | `ChatManager` | 创建转发后的图片消息。 |
| [`createVoiceMessage`](message_send.html#发送语音消息) | `ChatManager` | 创建转发后的语音消息。 |
| [`createVideoMessage`](message_send.html#发送视频消息) | `ChatManager` | 创建转发后的视频消息。 |
| [`createFileMessage`](message_send.html#发送文件消息) | `ChatManager` | 创建转发后的文件消息。 |
| [`createLocationMessage`](message_send.html#发送位置消息) | `ChatManager` | 创建转发后的位置消息。 |
| [`createCmdMessage`](message_send.html#发送透传消息) | `ChatManager` | 创建转发后的命令消息。 |
| [`createCustomMessage`](message_send.html#发送自定义类型消息) | `ChatManager` | 创建转发后的自定义消息。 |
| [`createMultiBodyMessage`](#转发单条消息) | `ChatManager` | 使用完整有序分段数组创建复合转发消息。 |
| [`createCombineMessage`](message_send.html#发送合并消息) | `ChatManager` | 创建转发后的合并消息。 |
| [`downloadAndParseCombineMessage`](message_send.html#接收端解析合并消息) | `ChatManager` | 下载并解析合并消息中的原始子消息列表。 |
| [`sendMessage`](message_send.html#发送过程回调) | `ChatManager` | 发送转发消息。 |
