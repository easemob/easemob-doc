# 接收消息

## 功能说明

Agora Chat React Native SDK 通过 `ChatMessageEventListener` 接收文本、图片、语音、视频、文件、位置、透传、自定义和合并等类型的消息。应用在回调中识别消息类型，读取消息体并按需展示或处理。

普通消息接收回调还支持 [复合消息](#接收复合消息)。应通过 `contentType` 判断整条消息的类型，再遍历 `bodies` 读取完整内容；`body` 只返回首个消息体。

## 前提条件

开始前，请确保满足以下条件：

- 已完成 SDK 初始化并登录，详见 [初始化](initialization.html) 和 [登录](login.html)。
- 已了解 Agora Chat 的 [使用限制](limitation.html)。

## 监听消息事件

通过 `ChatManager#addMessageListener` 注册监听器。普通消息通过 `onMessagesReceived` 返回，透传消息通过 `onCmdMessagesReceived` 返回。一次回调可能包含一条或多条消息。

```typescript
const manager = ChatClient.getInstance().chatManager;
const listener: ChatMessageEventListener = {
  onMessagesReceived: (messages) => {
    console.log('收到普通消息数量：', messages.length);
  },
  onCmdMessagesReceived: (messages) => {
    console.log('收到透传消息数量：', messages.length);
  },
};
manager.addMessageListener(listener);

// 页面或组件销毁、不再需要监听时执行
// manager.removeMessageListener(listener);
```

## 消息通用信息

收到消息后，可以通过 `ChatMessage` 读取以下信息：

| 属性 | 类型 | 说明 |
| :--- | :--- | :--- |
| `msgId` | `string` | 消息 ID。 |
| `from` | `string` | 发送方用户 ID。 |
| `to` | `string` | 接收目标 ID。 |
| `conversationId` | `string` | 消息所属会话 ID。 |
| `chatType` | `ChatMessageChatType` | 单聊 `PeerChat`、群聊 `GroupChat` 或聊天室 `ChatRoom`。 |
| `contentType` | `ChatMessageType` | 整条消息的类型；复合消息为 `MULTIBODY`。 |
| `bodies` | `ChatMessageBody[]` | 完整有序消息体列表，适用于普通消息和复合消息。 |
| `body` | `ChatMessageBody` | 首个消息体；仅读取它会遗漏复合消息的后续内容。 |
| `attributes` | `Record<string, any>` | 业务扩展字段，详见 [消息扩展](message_extension.html)。 |

## 接收文本消息

在 `onMessagesReceived` 中遍历消息，对文本消息读取 `ChatTextMessageBody#content`，并从 `attributes` 获取业务扩展字段。扩展字段可能不存在，应按业务协议检查类型和默认值。

```typescript
const manager = ChatClient.getInstance().chatManager;
const textListener: ChatMessageEventListener = {
  onMessagesReceived: (messages) => {
    for (const message of messages) {
      if (message.contentType !== ChatMessageType.TXT) continue;
      const body = message.body as ChatTextMessageBody;
      const businessValue = message.attributes.businessKey;
      console.log('文本内容：', body.content);
      if (typeof businessValue === 'string') {
        console.log('业务字段：', businessValue);
      }
    }
  },
};
manager.addMessageListener(textListener);

// 页面或组件销毁时执行
// manager.removeMessageListener(textListener);
```

## 接收附件消息

除文本消息外，SDK 还支持接收附件类型消息，包括语音、图片、视频和文件消息。

附件消息的接收过程如下：

1. SDK 接收消息。语音附件通常由原生 SDK 自动下载；图片和视频的缩略图默认自动下载。自动下载失败时，可调用对应下载接口重试。
2. 按业务需要手动下载图片附件、大图、视频或文件。
3. 从消息体读取服务端地址和本地路径，并使用业务侧的图片、音视频或文件组件展示。

下载接口返回的 `Promise<void>` 用于报告调用错误；下载进度和最终结果通过 `ChatMessageStatusCallback` 返回。成功后，应从 `onSuccess` 返回的新消息对象读取最新路径，不要继续依赖原 JavaScript 对象。

### 附件下载接口与回调

以下接口均接受整条消息，复合消息的筛选规则见 [下载复合消息附件](#下载复合消息附件)：

| 接口 | 用途 | 进度 |
| :--- | :--- | :--- |
| `downloadAttachment(message, callback)` | 下载原始附件。 | 消息级 0–100 总进度。 |
| `downloadBigImage(message, callback)` | 下载适用的大图等附件。 | 消息级 0–100 总进度。 |
| `downloadThumbnail(message, callback)` | 下载适用的缩略图；语音原文件按原生规则处理。 | 不提供进度回调。 |

### 接收语音消息

1. 收到语音消息后，原生 SDK 自动下载语音附件。
2. 在 `onMessagesReceived` 中读取 `ChatVoiceMessageBody#remotePath` 和 `localPath`，分别获取服务端地址和本地路径。
3. 本地文件尚不可用或自动下载失败时，可通过 `downloadAttachment` 手动下载，再从成功回调读取路径。

```typescript
function readVoicePaths(message: ChatMessage): void {
  if (message.contentType !== ChatMessageType.VOICE) return;
  const body = message.body as ChatVoiceMessageBody;
  console.log('语音服务端地址：', body.remotePath);
  console.log('语音本地路径：', body.localPath);
  console.log('语音时长，单位为秒：', body.duration);
}
```

### 接收图片消息

一条图片消息通常包含三类图片资源：

- 原图：发送方本地选择的原始图片文件，通常用于查看或保存原图。
- 大图：原生 SDK 客户端基于原图进行等比压缩后上传的图片。压缩规则为：若图片短边大于 720 像素，则等比压缩至短边为 720 像素；若短边小于等于 720 像素，则保留原图尺寸，不做放大处理。此类图片通常用于聊天详情页展示。
- 缩略图：服务端基于原图进行等比压缩后的图片。压缩规则为：默认情况下，若图片短边大于 170 像素，则等比压缩至短边为 170 像素；若短边小于等于 170 像素，则保留原图尺寸，不做放大处理。缩略图的压缩方式和尺寸可在 [Agora Console](https://console.agora.io/) 配置。此类图片通常用于会话列表、聊天列表等轻量展示场景。

收到图片消息后，SDK 会根据配置自动下载缩略图。若业务需要显示更清晰的图片，可再按需下载大图或原图。

接收图片消息的流程如下：

1. 初始化时通过 `ChatOptions#isAutoDownload` 配置图片和视频缩略图自动下载，默认为 `true`。关闭后需手动调用 `downloadThumbnail`。

```typescript
async function initializeSdk(): Promise<void> {
  try {
    const options = ChatOptions.withAppId({
      appId: '<org_name>#<app_name>',
      isAutoDownload: false,
    });
    await ChatClient.getInstance().init(options);
  } catch (error: unknown) {
    console.error('初始化失败：', error);
  }
}
```

2. 在 `onMessagesReceived` 中识别图片消息，并根据业务需要下载原图或大图：

- `downloadThumbnail(message, callback)`：下载缩略图。
- `downloadAttachment(message, callback)`：下载 `remotePath` 对应的图片附件。`isOriginalImage === true` 时为原图；为 `false` 时下载发送方压缩后上传的大图。
- `downloadBigImage(message, callback)`：下载大图。图片附件本身已为大图时，通常无需重复下载。

示例代码如下所示：

```typescript
const messageListener: ChatMessageEventListener = {
  onMessagesReceived(messages: ChatMessage[]): void {
    for (const message of messages) {
      if (message.contentType !== ChatMessageType.IMAGE) {
        continue;
      }

      const callback: ChatMessageStatusCallback = {
        onSuccess(updatedMessage: ChatMessage): void {
          // 附件下载成功，以回调返回的消息对象为准
          console.log('附件下载成功：', updatedMessage.msgId);
        },
        onError(localMsgId: string, error: ChatError): void {
          // 附件下载失败
          console.error('附件下载失败：', localMsgId, error);
        },
        onProgress(localMsgId: string, progress: number): void {
          // 附件下载进度
          console.log('附件下载进度：', localMsgId, progress);
        },
      };

      // 下载图片附件：isOriginalImage 为 true 时为原图
      void ChatClient.getInstance().chatManager
        .downloadAttachment(message, callback)
        .catch((error: unknown) => {
          console.error('发起附件下载失败：', error);
        });

      // 如需下载大图，将上面的下载调用替换为以下代码
      // void ChatClient.getInstance().chatManager
      //   .downloadBigImage(message, callback)
      //   .catch((error: unknown) => {
      //     console.error('发起大图下载失败：', error);
      //   });
    }
  },
};

// 注册消息监听器
ChatClient.getInstance().chatManager.addMessageListener(messageListener);
```

默认开启自动下载缩略图时，不应仅因回调时路径暂时为空就立即重复下载；先等待自动下载完成，失败后再按需重试。

3. 通过 `ChatImageMessageBody` 读取图片附件、大图和缩略图的地址或路径：

```typescript
function readImagePaths(message: ChatMessage): void {
  if (message.contentType !== ChatMessageType.IMAGE) return;
  const body = message.body as ChatImageMessageBody;

  // 图片附件地址和路径；isOriginalImage 为 true 时附件为原图
  const imageRemotePath = body.remotePath;
  const imageLocalPath = body.localPath;

  // 大图地址和路径
  const bigImageRemotePath = body.bigImageRemotePath;
  const bigImageLocalPath = body.bigImageLocalPath;

  // 缩略图地址和路径
  const thumbnailRemotePath = body.thumbnailRemotePath;
  const thumbnailLocalPath = body.thumbnailLocalPath;

  console.log({
    imageRemotePath, imageLocalPath,
    bigImageRemotePath, bigImageLocalPath,
    thumbnailRemotePath, thumbnailLocalPath,
  });
}
```

除了上述图片资源的地址和路径，图片消息体还提供以下主要属性：

| 属性 | 类型 | 描述 |
| :--- | :--- | :--- |
| `fileStatus` | `ChatDownloadStatus` | 图片附件下载状态。 |
| `bigImageDownloadStatus` | `ChatDownloadStatus \| undefined` | 大图下载状态。 |
| `thumbnailStatus` | `ChatDownloadStatus` | 缩略图下载状态；当前 Android 图片桥接未完整回传此字段，不应单独据此判断下载结果。 |
| `isOriginalImage` | `boolean \| undefined` | 图片附件是否为未经压缩的原图。 |
| `width` / `height` | `number` | 图片宽高，单位为像素。 |

`ChatDownloadStatus` 包括 `PENDING`、`DOWNLOADING`、`SUCCESS` 和 `FAILED`。以下载成功回调及实际文件可用性确认完成。

### 接收 GIF 图片消息

GIF 消息仍为 `ChatMessageType.IMAGE`，缩略图和附件下载方法与普通图片相同，详见 [接收图片消息](#接收图片消息)。

:::tip
虽然 `ChatImageMessageBody` 声明了可选属性 `isGif`，React Native SDK 的 Android 和 iOS 图片消息序列化都未将原生 GIF 标记回传给 JavaScript；缺失时模型默认设为 `false`。因此不能仅凭 `body.isGif === false` 判断消息不是 GIF。
:::

业务需要可靠区分 GIF 时，可在发送时通过 `attributes` 约定资源格式，或在下载后检查文件格式。文件扩展名只能作为提示，不应当作可靠的格式校验。以下示例读取业务侧约定的字段，字段不是 SDK 自动生成：

```typescript
const messageListener: ChatMessageEventListener = {
  onMessagesReceived(messages: ChatMessage[]): void {
    for (const message of messages) {
      if (message.body.type === ChatMessageType.IMAGE) {
        // imageFormat 为业务约定字段，需由发送方设置
        if (message.attributes.imageFormat === 'gif') {
          // 根据业务情况处理 GIF 消息，例如下载并展示该消息
        }
      }
    }
  },
};

// 注册消息监听器
ChatClient.getInstance().chatManager.addMessageListener(messageListener);
```

### 接收视频消息

收到视频消息后，通常会先在聊天界面展示视频缩略图；当用户点击消息时，再下载或播放视频原文件。

接收视频消息的流程如下：

1. 接收方收到视频消息时，SDK 按 `isAutoDownload` 决定是否自动下载缩略图，默认开启；关闭后调用 `downloadThumbnail`。视频缩略图的下载策略与图片缩略图一致。详见 [设置图片缩略图自动下载](#接收图片消息)。
2. 接收方在 `onMessagesReceived` 中识别 `ChatMessageType.VIDEO`。接收方可根据业务需要选择使用缩略图，或进一步下载视频原文件。
   - 如果只需要在会话列表或聊天界面展示预览图，可优先使用缩略图。
   - 如果需要播放视频，调用 `downloadAttachment`。

3. 为避免重复下载，建议优先检查本地是否已存在对应的视频文件或缩略图；如果本地已有可用资源，可直接复用。

以下示例演示下载视频文件，并通过 `callback` 处理下载结果：

```typescript
// 下载视频文件
function downloadVideo(message: ChatMessage): void {
  const callback: ChatMessageStatusCallback = {
    onSuccess(updatedMessage: ChatMessage): void {
      // 视频下载成功，以回调返回的消息对象为准
    },
    onProgress(localMsgId: string, progress: number): void {
      // 视频下载进度
    },
    onError(localMsgId: string, error: ChatError): void {
      // 视频下载失败
    },
  };

  // 下载附件
  void ChatClient.getInstance().chatManager
    .downloadAttachment(message, callback)
    .catch((error: unknown) => {
      console.error('发起视频下载失败：', error);
    });
}
```

4. 从 `ChatVideoMessageBody` 读取视频原文件和缩略图地址。以下示例读取当前消息对象中的地址；下载成功后，请对回调返回的 `updatedMessage` 执行相同操作，读取最新本地路径：

```typescript
if (message.body.type === ChatMessageType.VIDEO) {
  const videoBody = message.body as ChatVideoMessageBody;

  // 获取视频文件的服务端地址
  const videoRemotePath = videoBody.remotePath;

  // 获取视频缩略图的服务端地址
  const thumbnailRemotePath = videoBody.thumbnailRemotePath;

  // 获取视频文件的本地路径
  const videoLocalPath = videoBody.localPath;

  // 获取视频缩略图的本地路径
  const thumbnailLocalPath = videoBody.thumbnailLocalPath;
}
```

其他主要属性如下：

| 属性 | 类型 | 描述 |
| :--- | :--- | :--- |
| `fileStatus` | `ChatDownloadStatus` | 视频文件下载状态。 |
| `thumbnailStatus` | `ChatDownloadStatus` | 缩略图下载状态。 |
| `duration` | `number` | 视频时长，单位为秒。 |
| `width` / `height` | `number` | 视频尺寸相关信息，单位为像素；具体映射由平台原生 SDK 提供。 |

### 接收文件消息

1. 接收方在 `onMessagesReceived` 中识别文件消息，按业务需要调用 `downloadAttachment` 下载。

```typescript
// 下载文件
function downloadFile(message: ChatMessage): void {
  const callback: ChatMessageStatusCallback = {
    onSuccess(updatedMessage: ChatMessage): void {
      // 文件下载成功，以回调返回的消息对象为准
    },
    onProgress(localMsgId: string, progress: number): void {
      // 文件下载进度
    },
    onError(localMsgId: string, error: ChatError): void {
      // 文件下载失败
    },
  };

  // 下载附件
  void ChatClient.getInstance().chatManager
    .downloadAttachment(message, callback)
    .catch((error: unknown) => {
      console.error('发起文件下载失败：', error);
    });
}
```

2. 通过 `ChatFileMessageBody` 获取文件附件的服务端地址或本地路径：

```typescript
if (message.body.type === ChatMessageType.FILE) {
  const fileBody = message.body as ChatFileMessageBody;

  // 获取文件附件的服务端地址
  const fileRemotePath = fileBody.remotePath;

  // 获取文件附件的本地路径
  const fileLocalPath = fileBody.localPath;
}
```

## 接收位置消息

接收位置消息与文本消息一致，详见 [接收文本消息](#接收文本消息)。

接收方收到位置消息时，识别 `ChatMessageType.LOCATION` 后，读取 `ChatLocationMessageBody` 的经纬度和地址，并通过业务侧地图组件展示。

React Native SDK 的 `latitude` 和 `longitude` 类型为 `string`。地图组件需要数字时，应自行转换并检查有效性：

```typescript
function readLocation(message: ChatMessage): void {
  if (message.contentType !== ChatMessageType.LOCATION) return;
  const body = message.body as ChatLocationMessageBody;
  const latitude = Number(body.latitude);
  const longitude = Number(body.longitude);
  if (!body.latitude || !body.longitude ||
      !Number.isFinite(latitude) || !Number.isFinite(longitude)) {
    console.warn('位置坐标无效');
    return;
  }
  console.log('位置：', latitude, longitude, body.address);
}
```

## 接收透传消息

透传消息可视为一条指令，通知对方执行某种业务操作。应用自行定义和处理 `ChatCmdMessageBody#action`。以 `em_` 和 `easemob::` 开头的 action 为内部保留字段，不要使用。

:::tip
透传消息不支持撤回，不保存到本地数据库，也不会创建本地会话，通常不在聊天 UI 展示。
:::

透传消息应在 `onCmdMessagesReceived` 中处理，不要依赖普通消息回调重复收到同一条指令。

```typescript
const manager = ChatClient.getInstance().chatManager;
const commandListener: ChatMessageEventListener = {
  onCmdMessagesReceived: (messages) => {
    for (const message of messages) {
      if (message.contentType !== ChatMessageType.CMD) continue;
      const body = message.body as ChatCmdMessageBody;
      console.log('收到业务指令：', body.action, message.attributes);
    }
  },
};
manager.addMessageListener(commandListener);

// 页面或组件销毁时执行
// manager.removeMessageListener(commandListener);
```

## 接收自定义类型消息

通过自定义消息的事件名和业务参数处理红包、订单等业务。接收方式与文本消息相同，在 `onMessagesReceived` 中识别 `ChatMessageType.CUSTOM`。

`ChatCustomMessageBody` 的 `event` 属性表示自定义事件，`params` 属性表示自定义参数。`params` 为可选的 `Record<string, string>` 类型，其中每个参数值均为字符串。如需传递对象或数组，应先序列化为字符串，接收后再解析。

```typescript
function readCustomMessage(message: ChatMessage): void {
  if (message.contentType !== ChatMessageType.CUSTOM) return;
  const body = message.body as ChatCustomMessageBody;
  console.log('自定义事件：', body.event);
  console.log('业务参数：', body.params ?? {});
}
```

## 接收合并消息

接收合并消息与接收普通消息的操作相同，应用在 `ChatMessageEventListener#onMessagesReceived` 回调中识别 `ChatMessageType.COMBINE` 消息。

- 对于不支持合并消息的 SDK 版本，该类消息会被解析为文本消息，消息内容为 `compatibleText` 携带的内容，其他字段会被忽略。
- 合并消息实际上是一种附件消息。收到合并消息后，可以调用 `ChatManager#fetchCombineMessageDetail` 下载并解析合并消息附件，获取原始消息列表。
- 首次调用该方法时，SDK 会下载并解析合并消息附件，并通过返回的 `Promise<ChatMessage[]>` 提供其中包含的原始消息列表。
- 后续调用该方法时：
  - 若合并消息附件已存在，SDK 会直接解析附件并返回原始消息列表。
  - 若合并消息附件不存在，SDK 会先下载附件，再解析并返回原始消息列表。

将消息体转换为 `ChatCombineMessageBody` 后，可以读取合并消息的标题 `title`、摘要 `summary` 和兼容文本 `compatibleText`。

```typescript
// 下载并解析合并消息附件
ChatClient.getInstance().chatManager
  .fetchCombineMessageDetail(combineMessage)
  .then((messages: ChatMessage[]) => {
    // 处理并展示消息列表
  })
  .catch((error: unknown) => {
    // 处理出错信息
    console.error('下载并解析合并消息失败：', error);
  });
```

原始消息中的附件如需另行下载，可使用 `downloadAttachmentInCombine` 或 `downloadThumbnailInCombine`，不要把仅存在于合并附件中的消息当作普通本地消息处理。

## 接收复合消息

复合消息通过 `onMessagesReceived` 接收，无需注册额外的接收监听器。

以下示例定义了一个复合消息处理函数，主要完成以下操作：

1. **判断消息类型**：通过 `message.contentType` 判断是否为复合消息，其他消息直接跳过。
2. **按顺序遍历消息体**：遍历 `message.bodies`，依次处理其中的文本、图片等内容。
3. **读取对应字段**：文本消息体读取 `content`，图片消息体读取 `localPath`。示例将读取结果打印到控制台，实际的附件下载和界面展示逻辑需由业务实现。

将该函数用于已注册监听器返回的每个 `ChatMessage`：

```typescript
function handleCompositeMessage(message: ChatMessage): void {
  if (message.contentType !== ChatMessageType.MULTIBODY) return;
  for (const body of message.bodies) {
    switch (body.type) {
      case ChatMessageType.TXT:
        console.log('文本：', (body as ChatTextMessageBody).content);
        break;
      case ChatMessageType.IMAGE:
        console.log('图片：', (body as ChatImageMessageBody).localPath);
        // 按此位置展示图片；文件尚未下载时，按下节下载后刷新。
        break;
      default:
        // 按当前 body 的实际类型处理其余内容。
        break;
    }
  }
}
```

在消息监听器的 `onMessagesReceived` 回调中，遍历收到的消息数组，根据每条消息的 `contentType` 分别处理：复合消息交给上文定义的 `handleCompositeMessage` 函数解析，单消息体消息沿用原有处理逻辑。

以下示例展示如何注册监听器并调用该函数。**如果项目已经注册了消息监听器，将示例中的消息类型判断和处理逻辑合并到现有回调即可，无需为复合消息另行注册监听器。**监听器的注册与移除方式详见 [监听消息事件](#监听消息事件)。

```typescript
const compositeListener: ChatMessageEventListener = {
  onMessagesReceived: (messages: ChatMessage[]): void => {
    for (const message of messages) {
      if (message.contentType === ChatMessageType.MULTIBODY) {
        handleCompositeMessage(message);
      } else {
        // 沿用单消息体消息的处理逻辑。
      }
    }
  },
};

ChatClient.getInstance().chatManager.addMessageListener(compositeListener);

// 不再需要该监听器时，使用注册时的同一个对象移除：
// ChatClient.getInstance().chatManager.removeMessageListener(compositeListener);
```

监听器应随所属页面或业务模块的生命周期管理。如果由当前页面注册，在页面卸载时移除；如果复用应用级监听器，则由应用统一管理，避免在页面卸载时误将其移除。

处理复合消息时，请区分以下字段：

- `message.contentType`：整条消息的类型，用于判断是否为复合消息。
- `message.bodies`：整条消息包含的消息体列表，用于按顺序读取全部内容。
- `body.type`：遍历过程中当前消息体的类型，用于选择文本、图片等对应的处理方式。

`message.body` 仅返回首个消息体，`message.body.type` 也仅表示首个消息体的类型。为完整展示复合消息，应遍历 `message.bodies`，读取当前循环中 `body` 的字段，并按列表顺序组合文本与附件。其他类型消息体的字段和处理方式，请参见本文对应章节。

#### 下载复合消息附件

将整条消息传给 `ChatManager.downloadAttachment`、`downloadBigImage` 或 `downloadThumbnail`，不需要逐个消息体发起下载。原生 SDK 根据请求筛选适用的消息体：

| 消息体类型 | 原文件下载 | 大图下载 | 缩略图下载 |
| :--- | :--- | :--- | :--- |
| 图片 | 图片原始附件 | 大图 | 图片缩略图 |
| 视频 | 原始视频 | 跳过 | 视频缩略图 |
| 语音 | 语音原文件 | 语音原文件 | 语音原文件 |
| 文件 | 原始文件 | 跳过 | 跳过 |
| 文本、位置、自定义等非附件类型 | 跳过 | 跳过 | 跳过 |

不适用的消息体自动跳过，不计为失败，也不参与进度计算。如果没有适用消息体，则请求成功但不下载任何内容；适用附件缺失或下载失败仍会返回错误。

原文件和大图下载按各附件原始文件大小加权，汇总为消息级 0–100 总进度，不单独回调每个附件的进度；缩略图下载不提供进度回调。每次请求仅返回一次最终结果，所有适用附件成功后才报告成功，任一附件失败即结束本次请求并停止剩余下载。

结果通过传给下载接口的 `ChatMessageStatusCallback` 返回。下载完成后，使用成功回调中的新消息对象遍历 `bodies`，读取各附件的最新本地路径和下载状态，再刷新原消息的展示。不要把接口的异步返回等同于下载完成，也不要同时为同一消息发起多个下载类型；应等待一次请求结束后再开始下一次。

以下示例下载原始附件：

```typescript
async function downloadCompositeAttachments(message: ChatMessage): Promise<void> {
  const callback: ChatMessageStatusCallback = {
    onProgress: (localMsgId, progress) => {
      console.log('整条消息下载进度：', localMsgId, progress);
    },
    onSuccess: (updatedMessage) => {
      for (const body of updatedMessage.bodies) {
        if ([ChatMessageType.IMAGE, ChatMessageType.VIDEO,
             ChatMessageType.VOICE, ChatMessageType.FILE].includes(body.type)) {
          const attachment = body as ChatImageMessageBody | ChatVideoMessageBody
            | ChatVoiceMessageBody | ChatFileMessageBody;
          console.log('附件本地路径和状态：', attachment.localPath, attachment.fileStatus);
          // 用这些最新字段刷新原消息的对应附件，保持 bodies 的原有顺序。
        }
      }
    },
    onError: (localMsgId, error) => {
      console.error('下载失败：', localMsgId, error.code, error.description);
    },
  };
  try {
    await ChatClient.getInstance().chatManager.downloadAttachment(message, callback);
    // Promise 完成不代替最终下载成功/失败回调。
  } catch (error: unknown) {
    console.error('提交下载失败：', error);
  }
}
```

上述筛选规则用于复合消息，单消息体保持原有行为。例如，单视频消息调用大图下载接口仍下载原始视频；不支持的资源或下载类型会失败，建议始终按实际附件类型选择接口。

发送端需先准备全部消息体，详见 [发送复合消息](message_send.html#发送复合消息)。转发时必须保留完整列表，详见 [转发单条消息](message_forward.html#转发单条消息)。

#### 注意事项

- 只有第一段文本或第一张图片显示时，检查是否仍只读取 `message.body`；改为按 `message.bodies` 的顺序展示，并使用 `contentType` 分流。
- 下载成功但没有生成附件时，先确认本次下载类型是否存在适用消息体；没有适用消息体的请求可以成功而不下载内容。
- 缩略图下载没有进度回调属于预期行为，应使用最终成功或失败回调结束加载状态。
- 附件下载失败时，检查连接、服务端附件是否过期、访问权限和本地存储路径；启用附件鉴权后应使用 SDK 下载接口，不要直接请求服务器 URL。

封装层返回 `111`（`OPERATION_UNSUPPORTED`）时，核对 SDK 版本、平台实现及方法名；Android 返回 `110`（`INVALID_PARAM`）时，检查消息对象和参数类型。发送、下载和调用失败应分别处理，错误来源与处理方式见 [常见错误码](error.html)。

## 更多

### 消息接收回调返回发送成功的消息

初始化时设置 `ChatOptions#messagesReceiveCallbackIncludeSend: true` 后，发送成功的消息也可通过 `onMessagesReceived` 返回，默认值为 `false`。应用应按消息 ID 去重，并区分消息方向。

### 判断消息是否为聊天室广播消息

对于聊天室消息，可通过 `ChatMessage#isBroadcast` 判断是否为 [REST API 发送的聊天室全局广播消息](https://docs.agora.io/en/api-reference/api-ref/im/message-management?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fsecure-access-and-authentication%2Fauthentication#send-a-broadcast-message-to-all-chat-rooms-under-an-app)。

### 消息附件下载鉴权

Agora Chat 支持消息附件下载鉴权功能。该功能默认关闭，如要开通需 Contact [support@agora.io](mailto:support@agora.io)。该功能开通后，用户必须调用 SDK 的 `ChatManager#downloadAttachment(message, callback)` 等下载接口下载消息附件。

下载失败时，应检查功能开通与鉴权要求、连接状态、附件是否已过期或被撤回，以及本地文件访问权限；先区分调用异常与下载结果回调，再按需重试。

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`contentType`](#接收复合消息) | `ChatMessage` | 判断整条消息类型，多个消息体为 `MULTIBODY`。 |
| [`bodies`](#接收复合消息) | `ChatMessage` | 读取完整有序消息体列表。 |
| [`addMessageListener`](#监听消息事件) / [`removeMessageListener`](#监听消息事件) | `ChatManager` | 注册和移除消息监听器。 |
| [`onMessagesReceived`](#接收文本消息) / [`onCmdMessagesReceived`](#接收透传消息) | `ChatMessageEventListener` | 接收普通消息和透传消息。 |
| [`downloadThumbnail`](#附件下载接口与回调) | `ChatManager` | 下载适用缩略图，不上报进度，复合消息按类型筛选。 |
| [`downloadBigImage`](#附件下载接口与回调) | `ChatManager` | 下载适用大图，复合消息上报消息级进度。 |
| [`downloadAttachment`](#接收附件消息) | `ChatManager` | 下载图片、语音、视频或文件附件。 |
| [`fetchCombineMessageDetail`](#接收合并消息) | `ChatManager` | 下载并解析合并消息。 |
| [`downloadAttachmentInCombine`](#接收合并消息) / [`downloadThumbnailInCombine`](#接收合并消息) | `ChatManager` | 下载合并消息中的附件或缩略图。 |
| [`isAutoDownload`](#接收图片消息) | `ChatOptions` | 配置缩略图自动下载。 |
| [`messagesReceiveCallbackIncludeSend`](#消息接收回调返回发送成功的消息) | `ChatOptions` | 是否在接收回调返回发送成功的消息。 |
