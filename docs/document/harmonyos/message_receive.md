# 接收消息

## 功能说明

环信即时通讯 IM HarmonyOS SDK 通过 `ChatMessageListener` 接收文本、图片、语音、视频、文件、位置、透传、自定义、合并和复合等类型的消息。应用在消息监听回调中识别消息类型，读取对应消息体并根据业务需要展示或处理消息。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化，详见 [初始化文档](initialization.html)。
- 了解环信即时通讯 IM 的使用限制，详见 [使用限制](/product/limitation.html)。

## 监听消息事件

应用通过 `ChatManager#addMessageListener` 注册 `ChatMessageListener`。收到普通消息时触发 `onMessageReceived`；收到透传消息时触发 `onCmdMessageReceived`。同一个 `ChatManager` 可以注册多个消息监听器，不再使用时应及时移除。

```typescript
let messageListener: ChatMessageListener = {
  onMessageReceived: (messages: Array<ChatMessage>): void => {
    // 处理文本、附件、位置、自定义、合并及复合消息。
  },
  onCmdMessageReceived: (messages: Array<ChatMessage>): void => {
    // 处理透传消息。
  }
};

let chatManager = ChatClient.getInstance().chatManager();
chatManager?.addMessageListener(messageListener);

// 不再使用时移除同一个监听器实例。
chatManager?.removeMessageListener(messageListener);
```

## 消息通用信息

收到消息后，可通过以下 `ChatMessage` 方法读取消息的通用信息：

| 字段或属性 | 获取方式 | 说明 |
| :--- | :--- | :--- |
| 消息 ID | `ChatMessage#getMsgId` | 消息的唯一 ID。 |
| 发送方 | `ChatMessage#getFrom` | 消息发送者的用户 ID。 |
| 接收方 | `ChatMessage#getTo` | 消息目标 ID。 |
| 会话 ID | `ChatMessage#getConversationId` | 消息所属会话的 ID。 |
| 会话类型 | `ChatMessage#getChatType` | 单聊、群聊或聊天室。 |
| 消息类型 | `ChatMessage#getType` | 整条消息的类型；自 5.2.0 起，多个消息体返回 `ContentType.MULTIBODY`。 |
| 首个消息体 | `ChatMessage#getBody` | 获取首个消息体；不存在时返回 `undefined`。复合消息不能仅处理此字段。 |
| 消息体列表 | `ChatMessage#getBodies` | 自 5.2.0 起返回完整有序消息体数组，见 [接收复合消息](#接收复合消息)。 |
| 扩展字段 | `ChatMessage#ext` | 获取发送方通过 `setExt` 设置的业务扩展字段，返回 `Map<string, MessageExtType>`。 |
| 发送方信息 | `ChatMessage#getSenderInfo` | 开启用户信息自动管理后，可获取发送方昵称、头像、群名片和好友备注等信息；消息未携带时返回 `undefined`。 |

## 接收文本消息

收到 `onMessageReceived` 回调后，遍历消息列表。对于文本消息，将消息体转换为 `TextMessageBody`，调用 `getContent()` 获取文本内容；如需读取业务扩展字段，可调用 `ChatMessage#ext` 获取扩展字段映射。

```typescript
let messageListener: ChatMessageListener = {
  onMessageReceived: (messages: Array<ChatMessage>): void => {
    messages.forEach((message: ChatMessage): void => {
      // 过滤非文本消息。
      if (message.getType() !== ContentType.TXT) {
        return;
      }

      // 获取文本消息体。
      let textBody = message.getBody() as TextMessageBody;
      // 获取文本内容。
      let text = textBody.getContent();

      // 获取消息中的全部扩展字段。
      let ext = message.ext();
      // 按业务字段名读取扩展字段。
      let businessValue = ext.get('businessKey');

      // 根据 text 和 businessValue 更新界面或执行业务逻辑。
    });
  }
};

// 注册消息监听器。
ChatClient.getInstance()
  .chatManager()
  ?.addMessageListener(messageListener);
```

## 接收附件消息

除文本消息外，SDK 还支持接收附件类型消息，包括语音、图片、视频和文件消息。

附件消息的接收过程如下：

1. 接收附件消息。默认情况下，SDK 自动下载语音附件，并根据配置自动下载图片和视频的缩略图。原始图片附件、大图、视频和文件需要按业务需要调用对应下载接口。
2. 从消息体读取附件的服务器地址、本地路径及下载状态。

#### 附件下载接口与回调

| 接口 | 用途 | 下载进度 |
| :--- | :--- | :--- |
| `downloadAttachment(message, onProgress?)` | 下载图片附件、语音、视频或文件等原始附件。 | 可通过回调获取 0–100 消息级总进度。 |
| `downloadBigImage(message, onProgress?)` | 下载图片大图。自 5.2.0 起恢复大图下载进度回调。 | 可通过回调获取 0–100 消息级总进度。 |
| `downloadThumbnail(message, onProgress?)` | 下载图片或视频缩略图。 | 参数保留兼容，实际不提供缩略图下载进度回调。 |

三个接口均返回 `Promise<void>`，下载成功时 resolve，失败时 reject 并返回 `ChatError`。调用后应等待 Promise 完成，再读取消息体的最新本地路径和下载状态、刷新展示。复合消息传入整条消息，适用消息体和聚合进度规则见 [下载复合消息附件](#下载复合消息附件)。

### 接收语音消息

1. 默认情况下，接收方收到语音消息时，SDK 自动下载语音附件。
2. 接收方收到 `onMessageReceived` 回调后，通过 `VoiceMessageBody#getRemoteUrl` 或 `getLocalPath` 获取语音附件的服务器地址或本地路径。

```typescript
// 获取语音消息体。
let voiceBody = message.getBody() as VoiceMessageBody;

// 语音附件的服务器地址。
let voiceRemoteUrl = voiceBody.getRemoteUrl();
// 语音附件的本地路径。
let voiceLocalPath = voiceBody.getLocalPath();
// 语音时长，单位为秒。
let duration = voiceBody.getDuration();
```

### 接收图片消息

一条图片消息通常包含三类图片资源：

- 原图：发送方本地选择的原始图片文件，通常用于查看或保存原图。
- 大图：SDK 客户端基于原图进行等比压缩后上传的图片。压缩规则为：若图片短边大于 720 像素，则等比压缩至短边为 720 像素；若短边小于等于 720 像素，则保留原图尺寸，不做放大处理。此类图片通常用于聊天详情页展示。
- 缩略图：服务端基于原图进行等比压缩后的图片。压缩规则为：默认情况下，若图片短边大于 170 像素，则等比压缩至短边为 170 像素；若短边小于等于 170 像素，则保留原图尺寸，不做放大处理。缩略图的压缩方式和尺寸可在 [控制台进行配置](/product/console/basic_message.html#图片消息缩略图)。此类图片通常用于会话列表、聊天列表等轻量展示场景。

收到图片消息后，SDK 会根据配置自动下载缩略图。若业务需要显示更清晰的图片，可再按需下载大图或图片附件。

接收图片消息的流程如下：

1. SDK 根据初始化配置决定是否自动下载缩略图：

   - `ChatOptions#setAutoDownloadThumbnail` 默认为 `true`，SDK 自动下载图片缩略图。
   - 设置为 `false` 后，应用需调用 `ChatManager#downloadThumbnail` 手动下载缩略图。

2. 在 `onMessageReceived` 中识别图片消息，并根据业务需要下载资源：

   - 调用 `ChatManager#downloadAttachment` 下载图片附件。若发送方发送原图，该附件为原图；若发送方发送大图，该附件为发送方生成的大图。
   - 调用 `ChatManager#downloadBigImage` 下载大图。该方法仅适用于图片消息。

如果本地已存在对应资源，建议直接复用本地文件，避免重复下载。

```typescript
/**
 * 下载图片的大图或图片附件。
 * useBigImage 为 true 时下载大图，为 false 时下载图片附件。
 */
function downloadImage(message: ChatMessage, useBigImage: boolean): void {
  let chatManager = ChatClient.getInstance().chatManager();
  if (!chatManager) {
    return;
  }

  let downloadTask: Promise<void>;
  if (useBigImage) {
    // 下载大图。
    downloadTask = chatManager.downloadBigImage(
      message,
      (progress: number): void => {
        // 大图下载进度。
      }
    );
  } else {
    // 下载图片附件。
    downloadTask = chatManager.downloadAttachment(
      message,
      (progress: number): void => {
        // 图片附件下载进度。
      }
    );
  }

  downloadTask.then((): void => {
    // 图片资源下载成功。
  }).catch((error: ChatError): void => {
    // 图片资源下载失败。
  });
}
```

3. 通过 `ImageMessageBody` 获取图片附件、大图和缩略图的服务器地址、本地路径和状态：

```typescript
// 获取图片消息体。
let imageBody = message.getBody() as ImageMessageBody;

// true 表示图片附件为原图；false 表示为发送方压缩后的大图。
let isOriginal = imageBody.isOriginalImage();

// 获取图片附件的服务器地址和本地路径。
let imageRemoteUrl = imageBody.getRemoteUrl();
let imageLocalPath = imageBody.getLocalPath();

// 获取大图的服务器地址和本地路径。
let bigImageRemoteUrl = imageBody.getBigImageRemoteUrl();
let bigImageLocalPath = imageBody.getBigImageLocalPath();

// 获取缩略图的服务器地址和本地路径。
let thumbnailRemoteUrl = imageBody.getThumbnailRemoteUrl();
let thumbnailLocalPath = imageBody.getThumbnailLocalPath();

// 获取图片附件、大图和缩略图的下载状态。
let attachmentStatus = imageBody.getDownloadStatus();
let bigImageStatus = imageBody.getBigImageDownloadStatus();
let thumbnailStatus = imageBody.getThumbnailDownloadStatus();

// 获取图片宽高。
let width = imageBody.getWidth();
let height = imageBody.getHeight();
```

### 接收 GIF 图片消息

GIF 图片缩略图的下载方式与普通图片消息相同，详见 [接收图片消息](#接收图片消息)。

接收方在 `onMessageReceived` 中识别图片消息后，可调用 `ImageMessageBody#isGif` 判断是否为 GIF 图片。

```typescript
let messageListener: ChatMessageListener = {
  onMessageReceived: (messages: Array<ChatMessage>): void => {
    messages.forEach((message: ChatMessage): void => {
      // 过滤非图片消息。
      if (message.getType() !== ContentType.IMAGE) {
        return;
      }

      // 获取图片消息体。
      let body = message.getBody() as ImageMessageBody;
      // 判断是否为 GIF 图片。
      if (body.isGif()) {
        // 根据业务需要下载并展示 GIF 图片。
      }
    });
  }
};
```

### 接收视频消息

收到视频消息后，通常先在聊天界面展示视频缩略图；用户点击消息时，再下载或播放视频原文件。

接收视频消息的流程如下：

1. SDK 根据 `ChatOptions#setAutoDownloadThumbnail` 的配置决定是否自动下载视频缩略图。该选项默认为 `true`；关闭后，需调用 `ChatManager#downloadThumbnail` 手动下载。详见 [接收图片消息](#接收图片消息)。
2. SDK 通过 `onMessageReceived` 将视频消息传递给应用。可优先使用缩略图展示预览；用户播放视频时，再调用 `ChatManager#downloadAttachment` 下载视频原文件。
3. 下载前建议检查本地路径是否已有可用文件，避免重复下载。

```typescript
function downloadVideo(message: ChatMessage): void {
  let chatManager = ChatClient.getInstance().chatManager();
  if (!chatManager) {
    return;
  }

  // 下载视频原文件。
  chatManager.downloadAttachment(
    message,
    (progress: number): void => {
      // 视频附件下载进度。
    }
  ).then((): void => {
    // 视频附件下载成功，可播放或保存视频。
  }).catch((error: ChatError): void => {
    // 视频附件下载失败。
  });
}
```

4. 通过 `VideoMessageBody` 获取视频原文件和缩略图的服务器地址或本地路径：

```typescript
// 获取视频消息体。
let videoBody = message.getBody() as VideoMessageBody;

// 获取视频原文件的服务器地址和本地路径。
let videoRemoteUrl = videoBody.getRemoteUrl();
let videoLocalPath = videoBody.getLocalPath();

// 获取视频缩略图的服务器地址和本地路径。
let thumbnailRemoteUrl = videoBody.getThumbnailRemoteUrl();
let thumbnailLocalPath = videoBody.getThumbnailLocalPath();

// 获取视频时长、视频原文件下载状态和缩略图下载状态。
let duration = videoBody.getDuration();
let attachmentStatus = videoBody.getDownloadStatus();
let thumbnailStatus = videoBody.getThumbnailDownloadStatus();
```

### 接收文件消息

接收文件消息的流程如下：

1. 接收方收到 `onMessageReceived` 回调后，调用 `ChatManager#downloadAttachment` 下载文件。

```typescript
function downloadFile(message: ChatMessage): void {
  let chatManager = ChatClient.getInstance().chatManager();
  if (!chatManager) {
    return;
  }

  // 下载文件附件。
  chatManager.downloadAttachment(
    message,
    (progress: number): void => {
      // 文件下载进度。
    }
  ).then((): void => {
    // 文件下载成功。
  }).catch((error: ChatError): void => {
    // 文件下载失败。
  });
}
```

2. 通过 `FileMessageBody` 获取文件的服务器地址、本地路径和其他属性：

```typescript
// 获取文件消息体。
let fileBody = message.getBody() as FileMessageBody;

// 获取文件的服务器地址和本地路径。
let fileRemoteUrl = fileBody.getRemoteUrl();
let fileLocalPath = fileBody.getLocalPath();
// 获取文件名和文件大小。
let fileName = fileBody.getFileName();
let fileLength = fileBody.getFileLength();
// 获取文件下载状态。
let downloadStatus = fileBody.getDownloadStatus();
```

## 接收位置消息

接收位置消息与文本消息的监听方式相同，详见 [接收文本消息](#接收文本消息)。

应用将消息体转换为 `LocationMessageBody`，通过 `getLatitude()`、`getLongitude()`、`getAddress()` 和 `getBuildingName()` 获取位置数据，再使用第三方地图服务展示位置。

```typescript
// 获取位置消息体。
let locationBody = message.getBody() as LocationMessageBody;

// 获取纬度和经度。
let latitude = locationBody.getLatitude();
let longitude = locationBody.getLongitude();
// 获取地址和建筑物名称。
let address = locationBody.getAddress();
let buildingName = locationBody.getBuildingName();
```

## 接收透传消息

可将透传消息理解为一条指令，通过发送这条指令给对方，通知对方要执行的操作，收到消息可以自定义处理。

具体功能可以根据自身业务需求自定义。另外，`action` 不能以 `em_` 或 `easemob::` 开头，这两个前缀为内部保留字段。

:::tip
- 透传消息发送后不支持撤回。
- 透传消息不会存入本地数据库，也不会创建本地会话，因此通常不在 UI 中显示。
:::

透传消息通过 `ChatMessageListener#onCmdMessageReceived` 回调，而不是普通消息的 `onMessageReceived` 回调。将消息体转换为 `CmdMessageBody` 后，可通过 `action()` 获取命令动作。

```typescript
let messageListener: ChatMessageListener = {
  onMessageReceived: (messages: Array<ChatMessage>): void => {
    // 接收普通消息。
  },
  onCmdMessageReceived: (messages: Array<ChatMessage>): void => {
    // 接收透传消息。
    messages.forEach((message: ChatMessage): void => {
      // 获取透传消息体。
      let body = message.getBody() as CmdMessageBody;
      // 获取命令动作。
      let action = body.action();
      // 根据 action 执行业务逻辑。
    });
  }
};
```

## 接收自定义类型消息

你可以自己定义消息类型，方便业务处理，即首先设置一个消息类型名称，然后可添加多种自定义消息。

接收自定义消息与其他类型消息一致，应用在 `onMessageReceived` 中识别 `ContentType.CUSTOM` 消息，将消息体转换为 `CustomMessageBody`，再通过 `event()` 获取自定义事件，通过 `getParams()` 获取自定义参数。

```typescript
// 判断是否为自定义消息。
if (message.getType() === ContentType.CUSTOM) {
  // 获取自定义消息体。
  let customBody = message.getBody() as CustomMessageBody;
  // 获取自定义事件。
  let event = customBody.event();
  // 获取自定义参数。
  let params = customBody.getParams();

  // 根据 event 和 params 执行业务逻辑。
}
```

## 接收合并消息

接收合并消息与接收普通消息的流程相同，应用在 `onMessageReceived` 中识别 `ContentType.COMBINE` 消息。

- 对于不支持合并消息的 SDK 版本，该类消息会被解析为文本消息，消息内容为 `compatibleText`，其他字段会被忽略。
- 合并消息实际上是一种附件消息。收到合并消息后，可以调用 `ChatManager#downloadAndParseCombineMessage` 下载并解析合并消息附件，获取原始消息列表。
- 首次调用该方法时，SDK 会下载并解析合并消息附件，然后返回其中包含的原始消息列表。
- 后续调用该方法时：
  - 若本地附件已存在，SDK 会直接解析附件并返回原始消息列表。
  - 若本地附件不存在，SDK 会重新下载附件，解析后返回原始消息列表。

通过 `CombineMessageBody` 还可以读取合并消息的标题、摘要和兼容文本。

```typescript
// 判断是否为合并消息。
if (message.getType() === ContentType.COMBINE) {
  // 获取合并消息体。
  let body = message.getBody() as CombineMessageBody;
  // 获取合并消息的标题、摘要和兼容文本。
  let title = body.getTitle();
  let summary = body.getSummary();
  let compatibleText = body.getCompatibleText();

  // 下载并解析合并消息附件。
  ChatClient.getInstance()
    .chatManager()
    ?.downloadAndParseCombineMessage(message)
    .then((messages: Array<ChatMessage>): void => {
      // 处理并展示原始消息列表。
    })
    .catch((error: ChatError): void => {
      // 处理下载或解析错误。
    });
}
```

## 接收复合消息

自 SDK 5.2.0 起，复合消息通过 `ChatMessageListener#onMessageReceived` 接收，无需注册额外的接收监听器。

以下示例定义了一个复合消息处理函数，主要完成以下操作：

1. **判断消息类型**：通过 `message.getType()` 判断是否为 `ContentType.MULTIBODY`，其他消息直接跳过。
2. **按顺序遍历消息体**：遍历 `message.getBodies()`，依次处理其中的文本、图片等内容。
3. **读取对应字段**：根据当前 `body.type()` 选择消息体类型，文本调用 `getContent()`，图片调用 `getLocalPath()`。示例将结果打印到日志，实际附件下载和界面展示需由业务实现。

将该函数用于已注册监听器返回的每个 `ChatMessage`：

```typescript
function handleCompositeMessage(message: ChatMessage): void {
  if (message.getType() !== ContentType.MULTIBODY) {
    return;
  }
  for (const body of message.getBodies()) {
    switch (body.type()) {
      case ContentType.TXT:
        console.info('文本：' + (body as TextMessageBody).getContent());
        break;
      case ContentType.IMAGE:
        console.info('图片：' + (body as ImageMessageBody).getLocalPath());
        // 在此接入图片展示；附件尚未下载时，按下节下载后刷新。
        break;
      default:
        // 按当前消息体类型处理视频、语音、文件、位置或自定义内容。
        break;
    }
  }
}
```

在 `onMessageReceived` 回调中，遍历收到的消息列表，根据每条消息的 `getType()` 分别处理：复合消息交给上述 `handleCompositeMessage` 解析，单消息体消息沿用原有处理逻辑。

以下示例展示如何注册监听器并调用该函数。**如果项目已注册消息监听器，将消息类型判断和处理逻辑合并到现有回调即可，无需为复合消息另行注册监听器。**注册与移除方式详见 [监听消息事件](#监听消息事件)。

```typescript
const messageListener: ChatMessageListener = {
  onMessageReceived: (messages: ChatMessage[]): void => {
    for (const message of messages) {
      if (message.getType() === ContentType.MULTIBODY) {
        handleCompositeMessage(message);
      } else {
        // 沿用单消息体消息的处理逻辑。
      }
    }
  }
};
const manager: ChatManager | undefined = ChatClient.getInstance().chatManager();
manager?.addMessageListener(messageListener);

// 不再需要该监听器时，移除注册时的同一个对象：
// manager?.removeMessageListener(messageListener);
```

监听器应随所属页面或业务模块的生命周期管理。页面自行注册的监听器应在页面释放时移除；复用应用级监听器时，由应用统一管理，避免误移除。更新 UI 时遵循 HarmonyOS 线程要求，不要在接收回调中执行耗时的同步操作。

处理复合消息时，请区分以下信息：

- `message.getType()`：整条消息的类型，用于判断是否为复合消息。
- `message.getBodies()`：完整有序消息体数组，用于按顺序读取全部内容。
- `body.type()`：当前循环中消息体的具体类型，用于选择文本、图片等处理方式。

`message.getBody()` 仅返回首个消息体，`message.getBody()?.type()` 也仅表示首个消息体的类型。为完整展示复合消息，应遍历 `getBodies()` 并读取当前 `body` 的字段，按数组顺序组合文本与附件。其他消息体的字段见本文的 [视频](#接收视频消息)、[语音](#接收语音消息)、[文件](#接收文件消息)、[位置](#接收位置消息) 和 [自定义消息](#接收自定义类型消息) 章节。

#### 下载复合消息附件

调用下载接口时传入整条 `ChatMessage`，无需逐个消息体发起请求。接口用途与基本回调见 [附件下载接口与回调](#附件下载接口与回调)。SDK 按以下规则筛选复合消息中的消息体：

| 消息体类型 | 原文件下载 | 大图下载 | 缩略图下载 |
| :--- | :--- | :--- | :--- |
| 图片 | 原图/图片附件 | 大图 | 图片缩略图 |
| 视频 | 原始视频 | 跳过 | 视频缩略图 |
| 语音 | 语音原文件 | 语音原文件 | 语音原文件 |
| 文件 | 原文件 | 跳过 | 跳过 |
| 文本、位置、自定义 | 跳过 | 跳过 | 跳过 |

不适用的消息体自动跳过，不计为失败，也不参与进度计算。整条复合消息中没有适用消息体时，Promise 成功完成，但不下载任何内容；这不表示适用附件缺失或下载失败时也返回成功。

原文件和大图下载通过 `onProgress(progress)` 上报按各附件原始文件大小加权的消息级总进度，范围为 0–100，不逐个上报附件进度；缩略图下载不触发进度回调。每次请求只返回一次最终结果：所有适用附件成功后 Promise resolve；任一适用附件失败时终止剩余下载，并 reject 返回 `ChatError`。

以下示例下载复合消息中的原始附件：

```typescript
async function downloadCompositeAttachments(message: ChatMessage): Promise<void> {
  const manager: ChatManager | undefined = ChatClient.getInstance().chatManager();
  if (!manager) {
    return;
  }
  try {
    await manager.downloadAttachment(message, (progress: number): void => {
      // 整条消息的下载总进度，范围为 0–100。
    });
    // 下载完成后按消息体类型读取最新本地路径，并刷新对应附件。
    for (const body of message.getBodies()) {
      switch (body.type()) {
        case ContentType.IMAGE:
          console.info('图片：' + (body as ImageMessageBody).getLocalPath());
          break;
        case ContentType.VIDEO:
          console.info('视频：' + (body as VideoMessageBody).getLocalPath());
          break;
        case ContentType.VOICE:
          console.info('语音：' + (body as VoiceMessageBody).getLocalPath());
          break;
        case ContentType.FILE:
          console.info('文件：' + (body as FileMessageBody).getLocalPath());
          break;
        default:
          break;
      }
    }
  } catch (error) {
    const chatError: ChatError = error as ChatError;
    // 本次请求失败，按 chatError.errorCode 和 description 处理。
  }
}
```

:::tip
上述适用性筛选仅用于复合消息。单消息体保持历史行为：例如单视频消息调用 `downloadBigImage` 时下载原始视频；不支持的资源或下载类型会返回失败，不会按“无适用消息体”成功完成。仍建议按实际资源选择下载接口。
:::

#### 注意事项

- **发送端内容准备**：发送方先创建全部消息体，再按阅读顺序组装；接收方按 `getBodies()` 的顺序展示。列表修改应在发送前完成，本地附件应在发送完成前保持可读，见 [发送复合消息](message_send.html#发送复合消息)。
- **附件复用与重发**：复用已上传附件时保留其服务端信息，见 [转发单条消息](message_forward.html#转发单条消息)；重发同一条失败消息时沿用原对象，见 [重新发送失败消息](message_send.html#重新发送失败消息)。
- **消息体列表与界面更新**：`getBodies()` 返回一个有序数组，直接修改该数组不会替换消息中的列表；应在发送前使用 `setBodies` 或 `appendBody`。SDK 可能更新消息体中的附件路径和下载状态，下载后需重新读取并刷新界面。
- **会话摘要**：读取会话最后一条消息后，若其类型为 `MULTIBODY`，应结合完整消息体列表生成摘要，见 [展示最后一条消息摘要](conversation_list.html#展示最后一条消息摘要)。
- **转发处理**：转发时保留完整有序消息体列表，不要仅复制 `getBody()`，见 [转发单条消息](message_forward.html#转发单条消息)。
- **功能限制**：复合消息不支持编辑或翻译，创建与发送规则见 [发送复合消息](message_send.html#发送复合消息)。

## 更多

### 消息接收回调返回发送成功的消息

在 SDK 初始化前调用 `ChatOptions#setIncludeSendMessageInMessageListener(true)` 后，本端发送成功的消息也会通过 `onMessageReceived` 回调返回。该选项默认为 `false`，此时 `onMessageReceived` 仅返回接收到的消息。

### 判断消息是否为聊天室广播消息

对于聊天室消息，可以通过 `ChatMessage#isBroadcast` 判断该消息是否为 [通过 REST API 发送的聊天室全局广播消息](/document/server-side/broadcast_to_chatrooms.html)。

### 消息附件下载鉴权

环信即时通讯 IM 支持消息附件下载鉴权功能。该功能默认关闭，如需开通请联系环信商务。功能开通后，应用必须通过 SDK 的 `downloadAttachment`、`downloadThumbnail` 或 `downloadBigImage` 等接口下载相应附件，不能直接使用附件 URL 下载。

## 接口列表

<div class="harmonyos-api-list-table">

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`addMessageListener`](#监听消息事件) | `ChatManager` | 注册消息监听器。 |
| [`removeMessageListener`](#监听消息事件) | `ChatManager` | 移除消息监听器。 |
| [`downloadThumbnail`](#接收图片消息) | `ChatManager` | 下载图片或视频缩略图。 |
| [`downloadBigImage`](#接收图片消息) | `ChatManager` | 下载图片大图。 |
| [`downloadAttachment`](#接收附件消息) | `ChatManager` | 下载图片附件、语音、视频或文件附件。 |
| [`downloadAndParseCombineMessage`](#接收合并消息) | `ChatManager` | 下载并解析合并消息。 |
| [`getBodies`](#接收复合消息) | `ChatMessage` | 获取完整有序消息体列表。 |
| [`getType`](#接收复合消息) | `ChatMessage` | 判断整条消息是否为 `ContentType.MULTIBODY`。 |
| [`getThumbnailLocalPath`](#接收图片消息) | `ImageMessageBody` | 获取图片缩略图的本地路径。 |
| [`getBigImageLocalPath`](#接收图片消息) | `ImageMessageBody` | 获取图片大图的本地路径。 |

</div>
