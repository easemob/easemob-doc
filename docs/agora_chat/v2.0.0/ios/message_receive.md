# 接收消息

## 功能说明
Agora Chat iOS SDK 通过 `AgoraChatManagerDelegate` 接收文本、图片、语音、视频、文件、位置、透传、自定义和合并等类型的消息。应用在消息代理回调中识别消息类型，读取对应消息体并根据业务需要展示或处理消息，还支持通过完整消息体列表接收和展示 [复合消息](#接收复合消息)。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化，详见 [初始化文档](initialization.html)。
- 了解 Agora Chat 的使用限制，详见 [使用限制](limitation.html)。

## 监听消息事件

应用通过 `addDelegate` 注册实现 `AgoraChatManagerDelegate` 的消息代理。收到普通消息时触发 `messagesDidReceive`；收到透传消息时触发 `cmdMessagesDidReceive`。

```objectivec
// 实现 AgoraChatManagerDelegate 中的消息回调。
- (void)messagesDidReceive:(NSArray<AgoraChatMessage *> *)messages {
    // 处理文本、附件、位置、自定义及合并消息。
}

- (void)cmdMessagesDidReceive:(NSArray<AgoraChatMessage *> *)messages {
    // 处理透传消息。
}

// 注册消息代理。
[[AgoraChatClient sharedClient].chatManager addDelegate:self delegateQueue:nil];
// 不再使用时移除消息代理。
[[AgoraChatClient sharedClient].chatManager removeDelegate:self];
```

## 消息通用信息

收到消息后，可通过以下 `AgoraChatMessage` 属性读取消息通用信息：

| 字段或属性 | 说明 |
| :--- | :--- |
| `messageId` | 消息的唯一 ID。 |
| `from` | 消息发送者的用户 ID。 |
| `to` | 消息目标 ID。 |
| `chatType` | 单聊、群聊或聊天室。 |
| `contentType` | 整条消息的内容类型；复合消息返回 `AgoraChatMessageBodyTypeMultiBody`。 |
| `body` | 首个消息体。复合消息中仅使用此属性会遗漏后续消息体。 |
| `bodies` | 完整的有序消息体列表，适用于单消息体和复合消息。 |
| `ext` | 读取发送方携带的业务扩展字段。 |

## 接收文本消息

收到 `messagesDidReceive` 回调后，遍历消息列表，将消息体转换为 `AgoraChatTextMessageBody`，通过 `text` 获取文本内容；如需读取业务扩展字段，可读取 `ext`。

```objectivec
- (void)messagesDidReceive:(NSArray<AgoraChatMessage *> *)messages {
    for (AgoraChatMessage *message in messages) {
        if (message.contentType == AgoraChatMessageBodyTypeText) {
            // 将消息体转换为文本消息体。
            AgoraChatTextMessageBody *textBody = (AgoraChatTextMessageBody *)message.body;
            NSString *content = textBody.text;
            // 读取发送方携带的扩展字段。
            NSString *value = message.ext[@"attribute"];
        }
    }
}
```

## 接收附件消息

除文本消息外，SDK 还支持接收附件类型消息，包括语音、图片、视频和文件消息。

附件消息的接收过程如下：

1. 接收附件消息。SDK 自动下载语音消息，默认自动下载图片和视频的缩略图。若下载原图、大图、视频和文件，需调用对应下载接口。
2. 获取附件的服务器地址和本地路径。

#### 附件下载接口与回调

根据所需资源调用以下 `IAgoraChatManager` 下载接口，并通过 `progress` 和 `completion` 获取下载进度和结果。

| 接口 | 主要用途 | 进度回调 |
| :--- | :--- | :--- |
| `downloadMessageAttachment:progress:completion:` | 下载原始附件，如原图、语音、视频或文件。 | 通过 `progress` 返回 0–100 的下载进度。 |
| `downloadBigImageAttachment:progress:completion:` | 下载图片大图。 | 通过 `progress` 返回 0–100 的下载进度。 |
| `downloadMessageThumbnail:progress:completion:` | 下载图片或视频缩略图。 | 不触发 `progress`。 |

每次下载请求通过 `completion` 返回一次最终结果：`error` 为 `nil` 表示成功，否则表示失败。下载成功后，从完成回调返回的消息对象中读取对应资源的本地路径和下载状态，更新展示。`progress` 和 `completion` 在主线程回调。

上述接口也支持传入整条复合消息，无需逐个消息体调用。消息体筛选、消息级进度及整体下载结果的规则请参见 [下载复合消息附件](#下载复合消息附件)。

### 接收语音消息

1. 接收方收到语音消息时，自动下载语音文件。

2. 接收方收到 [`messagesDidReceive`](#接收文本消息) 回调，调用 `remotePath` 或 `localPath` 方法获取语音文件的服务器地址或本地路径，从而获取语音文件。

```objectivec
AgoraChatVoiceMessageBody *voiceBody = (AgoraChatVoiceMessageBody *)message.body;
// 获取语音文件在服务器的地址。
NSString *voiceRemotePath = voiceBody.remotePath;
// 本地语音文件的资源路径。
NSString *voiceLocalPath = voiceBody.localPath;
```

### 接收图片消息

一条图片消息通常包含三类图片资源：

- 原图：发送方本地选择的原始图片文件，通常用于查看或保存原图。
- 大图：SDK 客户端基于原图进行等比压缩后上传的图片。压缩规则为：若图片短边大于 720 像素，则等比压缩至短边为 720 像素；若短边小于等于 720 像素，则保留原图尺寸，不做放大处理。此类图片通常用于聊天详情页展示。
- 缩略图：服务端基于原图进行等比压缩后的图片。压缩规则为：默认情况下，若图片短边大于 170 像素，则等比压缩至短边为 170 像素；若短边小于等于 170 像素，则保留原图尺寸，不做放大处理。缩略图的压缩方式和尺寸可在 [Agora Console](https://console.agora.io/) 配置。此类图片通常用于会话列表、聊天列表等轻量展示场景。

收到图片消息后，SDK 会根据配置自动下载缩略图。若业务需要显示更清晰的图片，可再按需下载大图或原图。

接收图片消息的流程如下：

1. 接收图片消息时，SDK 会根据配置决定是否自动下载缩略图：
   - 默认自动下载，即 `AgoraChatOptions#autoDownloadThumbnail` 为 `YES`。
   - 如果关闭自动下载，即 `AgoraChatOptions#autoDownloadThumbnail` 为 `NO`，则需要调用 `downloadMessageThumbnail` 手动下载。
2. 收到图片消息后，接收方可以在 `messagesDidReceive` 回调中处理图片消息，并根据业务需要下载原图或大图。
   - 调用 `downloadMessageAttachment` 下载原图。
   - 调用 `downloadBigImageAttachment` 下载大图。

如果本地已存在对应资源路径，建议优先复用本地文件，避免重复下载。

示例代码如下：

```objectivec
- (void)messagesDidReceive:(NSArray<AgoraChatMessage *> *)messages {
    for (AgoraChatMessage *message in messages) {
        if (message.contentType != AgoraChatMessageBodyTypeImage) {
            continue;
        }

        // 下载原图。
        [[AgoraChatClient sharedClient].chatManager downloadMessageAttachment:message
                                                              progress:^(int progress) {
            // 原图下载进度，范围为 0 到 100。
        }
                                                            completion:^(AgoraChatMessage *message, AgoraChatError *error) {
            if (!error) {
                // 原图下载成功。
            } else {
                // 原图下载失败。
            }
        }];

        // 下载大图。
        [[AgoraChatClient sharedClient].chatManager downloadBigImageAttachment:message
                                                               progress:^(int progress) {
            // 大图下载进度，范围为 0 到 100。
        }
                                                             completion:^(AgoraChatMessage *message, AgoraChatError *error) {
            if (!error) {
                // 大图下载成功。
            } else {
                // 大图下载失败。
            }
        }];
    }
}
```

3. 你可以通过 `AgoraChatImageMessageBody` 获取原图、大图和缩略图的服务端地址或本地路径：

```objectivec
AgoraChatImageMessageBody *imageBody = (AgoraChatImageMessageBody *)message.body;

// 从服务器获取原图、大图和缩略图地址。
NSString *remotePath = imageBody.remotePath;
NSString *bigImageRemotePath = imageBody.bigImageRemotePath;
NSString *thumbnailRemotePath = imageBody.thumbnailRemotePath;

// 从本地获取原图、大图和缩略图路径。
NSString *localPath = imageBody.localPath;
NSString *bigImageLocalPath = imageBody.bigImageLocalPath;
NSString *thumbnailLocalPath = imageBody.thumbnailLocalPath;

// 判断 remotePath 对应原图还是发送方压缩后的大图资源。
BOOL isOriginalImage = imageBody.isOriginalImage;

// 获取大图的下载状态。
AgoraChatDownloadStatus bigImageDownloadStatus = imageBody.bigImageDownloadStatus;

// 获取图片宽高。
CGSize imageSize = imageBody.size;
```

### 接收 GIF 图片消息

GIF 图片缩略图的下载与普通图片消息相同，详见 [接收图片消息](#接收图片消息)。

与普通消息相同，接收 GIF 图片消息时，接收方会收到 `messagesDidReceive` 回调方法。接收方判断为图片消息后，读取消息体的 `isGif` 属性，若值是 `YES`， 则为 GIF 图片消息。

```objectivec
- (void)messagesDidReceive:(NSArray<AgoraChatMessage*> *)aMessages
{
  // 收到消息，遍历消息列表。
  for (AgoraChatMessage *message in aMessages) {
    // 消息解析和展示。
    if (message.contentType == AgoraChatMessageBodyTypeImage) {
        AgoraChatImageMessageBody *body = (AgoraChatImageMessageBody *)message.body;
        if (body.isGif) {
            // 是 GIF 图片消息
        }
      }
   }
}
```

### 接收视频消息

收到视频消息后，通常会先在聊天界面展示视频缩略图；当用户点击消息时，再下载或播放视频原文件。

接收视频消息的流程如下：

1. 接收方收到视频消息时，SDK 会根据配置决定是否自动下载视频缩略图。

   视频缩略图的下载策略与图片缩略图一致。默认情况下，SDK 自动下载缩略图；如果关闭自动下载，则需要在业务侧手动下载。详见 [设置图片缩略图自动下载](#接收图片消息)。

2. SDK 会通过 [messagesDidReceive 回调](#接收文本消息) 将视频消息传递给接收方。接收方可根据业务需要选择使用缩略图，或进一步下载视频原文件。

   - 如果只需要在会话列表或聊天界面展示预览图，可优先使用缩略图。
   - 如果用户需要播放视频，再调用 `downloadMessageAttachment` 下载视频原文件。

   为避免重复下载，建议优先检查本地是否已存在对应的视频文件或缩略图；如果本地已有可用资源，可直接复用。

```objectivec
// 下载视频文件。
[[AgoraChatClient sharedClient].chatManager downloadMessageAttachment:message
                                                      progress:^(int progress) {
    // 附件下载进度，范围为 0 到 100。
}
                                                    completion:^(AgoraChatMessage *message, AgoraChatError *error) {
    if (!error) {
        AgoraChatFileMessageBody *body = (AgoraChatFileMessageBody *)message.body;
        // 下载成功后获取附件本地路径。
        NSString *localPath = body.localPath;
    } else {
        // 附件下载失败。
    }
}];
```
3. 通过 `AgoraChatVideoMessageBody` 获取视频原文件和缩略图的服务端地址或本地路径。其中，缩略图适合用于预览展示，视频原文件适合用于播放或下载保存。

```objectivec
// 发送成功后，获取视频消息缩略图及附件。
AgoraChatVideoMessageBody *body = (AgoraChatVideoMessageBody *)message.body;
// 从服务器端获取视频文件的地址。
NSString *remotePath = body.remotePath;
// 从服务器端获取视频缩略图。
NSString *thumbnailPath = body.thumbnailRemotePath;
// 从本地获取视频文件。
NSString *localPath = body.localPath;
// 从本地获取视频缩略图。
NSString *thumbnailLocalPath = body.thumbnailLocalPath;
```

### 接收文件消息

接收文件消息的流程如下所示：
1. 接收方收到 [messagesDidReceive](#接收文本消息) 回调，调用 `downloadMessageAttachment` 方法下载文件。

```objectivec
[[AgoraChatClient sharedClient].chatManager downloadMessageAttachment:message progress:nil completion:^(AgoraChatMessage *message, AgoraChatError *error) {
            if (!error) {
                // 附件下载成功
            }
        }];
```

2. 调用以下方法从服务器或本地获取文件附件：

```objectivec
AgoraChatFileMessageBody *body = (AgoraChatFileMessageBody *)message.body;
// 从服务器端获取文件路径。
NSString *remotePath = body.remotePath;
// 从本地获取文件路径。
NSString *localPath = body.localPath;
```

## 接收位置消息

接收位置消息与文本消息一致，详见 [接收文本消息](#接收文本消息)。

接收方接收到位置消息时，需要将该位置的经纬度，借由第三方的地图服务，将位置在地图上显示出来。

将消息体转换为 `AgoraChatLocationMessageBody`，通过 `latitude`、`longitude` 和 `address` 获取位置坐标及地址信息。

```objectivec
AgoraChatLocationMessageBody *locationBody = (AgoraChatLocationMessageBody *)message.body;

// 获取位置坐标及地址信息。
double latitude = locationBody.latitude;
double longitude = locationBody.longitude;
NSString *address = locationBody.address;
```

## 接收透传消息

可将透传消息理解为一条指令，通过发送这条指令给对方，通知对方要执行的操作，收到消息可以自定义处理。

具体功能可以根据自身业务需求自定义。另外，以 `em_` 和 `easemob::` 开头的 `action` 为内部保留字段，注意不要使用。

:::tip
- 透传消息发送后，不支持撤回。
- 透传消息不会存入本地数据库，也不会创建本地会话，因此通常不在 UI 中显示。
:::

接收方通过 `cmdMessagesDidReceive` 回调接收透传消息，方便用户进行不同的处理。

```objectivec
// 收到透传消息。
- (void)cmdMessagesDidReceive:(NSArray *)aCmdMessages{
  for (AgoraChatMessage *message in aCmdMessages) {
        AgoraChatCmdMessageBody *body = (AgoraChatCmdMessageBody *)message.body;
        // 进行透传消息 body 解析。
    }
  }
```

将消息体转换为 `AgoraChatCmdMessageBody`，通过 `action` 获取命令动作。如需传递结构化参数，应在命令内容中定义业务协议，或改用自定义消息。

## 接收自定义类型消息

你可以自定义消息类型，方便业务处理，即创建自定义消息时设置事件名称，并可通过扩展字段携带业务数据。

接收自定义消息与其他普通消息一致，应用在 `messagesDidReceive` 回调中判断消息类型并读取消息体。详见 [接收文本消息](#接收文本消息)。

将消息体转换为 `AgoraChatCustomMessageBody`，通过 `event` 获取自定义事件，通过 `customExt` 获取自定义参数。

```objectivec
AgoraChatCustomMessageBody *customBody = (AgoraChatCustomMessageBody *)message.body;

// 获取自定义事件名称。
NSString *event = customBody.event;

// 获取自定义扩展字段。
NSDictionary<NSString *, NSString *> *customExt = customBody.customExt;
```

## 接收合并消息

接收合并消息与接收普通消息的操作相同，详见 [接收消息](#接收文本消息)。

- 对于不支持合并转发消息的 SDK 版本，该类消息会被解析为文本消息，消息内容为 `compatibleText` 携带的内容，其他字段会被忽略。
- 合并消息实际上是一种附件消息。收到合并消息后，你可以调用 `downloadAndParseCombineMessage` 方法下载合并消息附件并解析出原始消息列表。
- 首次调用该方法会下载和解析合并消息附件，然后返回原始消息列表：
  - 若附件已存在，该方法会直接解析附件并返回原始消息列表。
  - 若附件不存在，该方法首先下载附件，然后解析附件并返回原始消息列表。

将消息体转换为 `AgoraChatCombineMessageBody` 后，可以读取合并消息的标题、摘要和兼容文本。

```objectivec
- (void)messagesDidReceive:(NSArray<AgoraChatMessage *> *)aMessages
{

    for (AgoraChatMessage* msg in aMessages) {
        if (msg.contentType == AgoraChatMessageBodyTypeCombine) {
            // 合并消息类型，解析合并消息
            [AgoraChatClient.sharedClient.chatManager downloadAndParseCombineMessage:msg completion:^(NSArray<AgoraChatMessage *> * _Nullable messages, AgoraChatError * _Nullable error) {

            }];
        }
    }
}
```

## 接收复合消息

复合消息通过 `AgoraChatManagerDelegate` 的 `messagesDidReceive:` 回调接收，无需注册额外的消息代理。

以下示例定义了一个复合消息处理方法，主要完成以下操作：

1. **判断消息类型**：通过 `message.contentType` 判断是否为 `AgoraChatMessageBodyTypeMultiBody`，其他消息直接跳过。
2. **按顺序遍历消息体**：遍历 `message.bodies`，依次处理其中的文本、图片等内容。
3. **读取对应字段**：根据当前 `body.type` 判断消息体类型，文本消息体读取 `text`，图片消息体读取 `localPath`。示例将读取结果打印到日志，实际的附件下载和界面展示逻辑需由业务实现。

将该方法用于消息代理返回的每个 `AgoraChatMessage`。以下方法应定义在实现 `AgoraChatManagerDelegate` 的业务类中：

```objectivec
- (void)handleCompositeMessage:(AgoraChatMessage *)message {
    if (message.contentType != AgoraChatMessageBodyTypeMultiBody) {
        return;
    }
    for (AgoraChatMessageBody *body in message.bodies) {
        switch (body.type) {
            case AgoraChatMessageBodyTypeText: {
                AgoraChatTextMessageBody *textBody = (AgoraChatTextMessageBody *)body;
                NSLog(@"文本：%@", textBody.text);
                break;
            }
            case AgoraChatMessageBodyTypeImage: {
                AgoraChatImageMessageBody *imageBody = (AgoraChatImageMessageBody *)body;
                NSLog(@"图片：%@", imageBody.localPath);
                // 在此处接入图片展示逻辑；附件尚未下载时，按下节下载后刷新。
                break;
            }
            default:
                // 按当前消息体的实际类型处理视频、语音、文件、位置或自定义内容。
                break;
        }
    }
}
```

在 `messagesDidReceive:` 回调中，遍历收到的消息数组，根据每条消息的 `contentType` 分别处理：复合消息交给上述 `handleCompositeMessage:` 方法解析，单消息体消息沿用原有处理逻辑。

以下示例展示如何注册消息代理并调用该方法。**如果项目已经注册了消息代理，将示例中的消息类型判断和处理逻辑合并到现有回调即可，无需为复合消息另行注册代理。**代理的注册与移除方式详见 [监听消息事件](#监听消息事件)。

```objectivec
// 在消息代理的实现类中处理接收回调。
- (void)messagesDidReceive:(NSArray<AgoraChatMessage *> *)messages {
    for (AgoraChatMessage *message in messages) {
        if (message.contentType == AgoraChatMessageBodyTypeMultiBody) {
            [self handleCompositeMessage:message];
        } else {
            // 沿用单消息体消息的处理逻辑。
        }
    }
}

// 在业务初始化时注册，实现类需遵循 AgoraChatManagerDelegate 协议。
[[AgoraChatClient sharedClient].chatManager addDelegate:self delegateQueue:nil];

// 不再需要该消息代理时，使用注册时的同一个对象移除：
// [[AgoraChatClient sharedClient].chatManager removeDelegate:self];
```

消息代理应随所属页面或业务模块的生命周期管理。如果由当前页面注册，在页面销毁时移除；如果复用应用级代理，则由应用统一管理，避免误将其移除。`delegateQueue` 为 `nil` 时在主队列回调；使用自定义队列时，更新 UI 前需切换到主线程。

处理复合消息时，请区分以下字段：

- `message.contentType`：整条消息的内容类型，用于判断是否为复合消息。
- `message.bodies`：完整的有序消息体列表，用于按顺序读取全部内容。
- `body.type`：遍历过程中当前消息体的类型，用于选择文本、图片等对应的处理方式。

`message.body` 仅返回首个消息体，`message.body.type` 也仅表示首个消息体的类型。为完整展示复合消息，应遍历 `message.bodies`，读取当前循环中 `body` 的字段，并按列表顺序组合文本与附件。其他消息体的字段和处理方式，请参见本文的 [视频](#接收视频消息)、[语音](#接收语音消息)、[文件](#接收文件消息)、[位置](#接收位置消息) 和 [自定义消息](#接收自定义类型消息) 章节。

#### 下载复合消息附件

调用下载接口时传入整条 `AgoraChatMessage`，无需逐个消息体发起请求。接口用途与基本回调说明见 [附件下载接口与回调](#附件下载接口与回调)。

SDK 按以下规则筛选复合消息中的消息体：

| 消息体类型 | 原文件下载 | 大图下载 | 缩略图下载 |
| :--- | :--- | :--- | :--- |
| 图片 | 原图 | 大图 | 图片缩略图 |
| 视频 | 原始视频 | 跳过 | 视频缩略图 |
| 语音 | 语音原文件 | 语音原文件 | 语音原文件 |
| 文件 | 原文件 | 跳过 | 跳过 |
| 文本、位置、自定义 | 跳过 | 跳过 | 跳过 |

不适用的消息体自动跳过，不视为失败，也不参与进度计算。若整条复合消息中没有适用的消息体，则回调成功，但不下载任何内容；适用附件缺失或下载失败仍会返回错误。

原文件和大图下载通过 `progress` 上报按各附件原始文件大小加权的消息级总进度，范围为 0–100，不单独上报每个附件的进度；缩略图下载不触发进度回调。每次请求仅调用一次 `completion`：所有适用附件下载成功时，`error` 为 `nil`；任一适用附件下载失败时终止剩余下载并返回错误。

以下示例下载复合消息中的原始附件：

```objectivec
[[AgoraChatClient sharedClient].chatManager downloadMessageAttachment:message
    progress:^(int progress) {
        // 消息级总下载进度，范围为 0–100。
        // 使用 downloadMessageThumbnail 时不触发进度回调。
    }
    completion:^(AgoraChatMessage *downloadedMessage, AgoraChatError *error) {
        if (error) {
            // 本次请求失败，后续尚未下载的附件不再继续下载。
            return;
        }
        for (AgoraChatMessageBody *body in downloadedMessage.bodies) {
            if ([body isKindOfClass:[AgoraChatFileMessageBody class]]) {
                AgoraChatFileMessageBody *fileBody = (AgoraChatFileMessageBody *)body;
                NSString *localPath = fileBody.localPath;
                // 根据各附件的本地路径和下载状态更新展示。
            }
        }
    }];
```

下载完成后，遍历完成回调返回的消息对象的 `bodies`，读取相应附件消息体的 `localPath` 和下载状态，更新原消息中的附件展示。

:::tip
上述按消息体类型跳过的规则适用于复合消息。单消息体消息保持原有下载行为，例如对单条视频消息调用 `downloadBigImageAttachment:progress:completion:` 时仍下载原始视频；不支持的下载类型会返回错误。仍建议按实际资源类型选择接口。
:::

#### 注意事项

- **发送端内容准备**：发送方应先创建全部消息体，再按阅读顺序初始化消息；接收方按 `bodies` 的原始顺序展示。消息体列表的增删或替换应在发送前完成，需要上传的本地附件应在发送完成前保持可读。具体流程见 [发送复合消息](message_send.html#发送复合消息)。
- **附件复用与重发**：如需复用已上传附件，应按 [转发单条消息](message_forward.html#转发单条消息) 的说明保留其服务端信息，避免重复上传。重发同一条失败消息时使用原消息对象，见 [重新发送失败消息](message_send.html#重新发送失败消息)。
- **回调队列与界面更新**：注册消息代理时，`delegateQueue` 为 `nil` 则在主队列回调；传入自定义队列时，更新 UI 前应切换到主线程。附件下载的 `progress` 和 `completion` 在主线程回调，不要在其中执行耗时的同步操作。
- **消息体状态**：SDK 可能在附件下载过程中更新消息体的路径和下载状态，应用应根据下载后的消息体刷新附件展示，并保留原有排列顺序。
- **会话摘要**：通过 `AgoraChatConversation.latestMessage` 获取最后一条消息后，若其 `contentType` 为 `AgoraChatMessageBodyTypeMultiBody`，应结合完整的 `bodies` 生成摘要。会话读取方式见 [会话列表](conversation_list.html)。
- **转发处理**：转发复合消息时保留完整的有序消息体列表，不要只复制 `body`。创建转发消息的方法见 [转发单条消息](message_forward.html#转发单条消息)。
- **功能限制**：复合消息不支持编辑或翻译，创建和发送规则见 [发送复合消息](message_send.html#发送复合消息)。

## 更多

### 消息接收回调返回发送成功的消息

若初始化时打开了 `AgoraChatOptions#includeSendMessageInMessageListener` 开关，发送成功的消息也会通过 `messagesDidReceive` 返回。

### 判断消息是否为聊天室广播消息

对于聊天室消息，你可以通过消息的 `AgoraChatMessage#broadcast` 属性判断该消息是否为 [通过 REST API 发送的聊天室全局广播消息](https://docs.agora.io/en/api-reference/api-ref/im/message-management?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fsecure-access-and-authentication%2Fauthentication#send-a-broadcast-message-to-all-chat-rooms-under-an-app)。

### 消息附件下载鉴权

支持消息附件下载鉴权功能。该功能默认关闭，如要开通需 Contact [support@agora.io](mailto:support@agora.io)。该功能开通后，用户必须调用 SDK 的 API `downloadMessageAttachment` 下载消息附件。

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`addDelegate`](#接收文本消息) | `IAgoraChatManager` | 注册消息代理。 |
| [`removeDelegate`](#接收文本消息) | `IAgoraChatManager` | 移除消息代理。 |
| [`contentType`](#接收复合消息) | `AgoraChatMessage` | 获取整条消息的内容类型，识别复合消息。 |
| [`bodies`](#接收复合消息) | `AgoraChatMessage` | 获取完整有序消息体列表。 |
| [`downloadMessageThumbnail`](#附件下载接口与回调) | `IAgoraChatManager` | 下载适用的缩略图或语音原文件，不上报进度。 |
| [`downloadBigImageAttachment`](#附件下载接口与回调) | `IAgoraChatManager` | 下载大图等适用附件，上报消息级进度。 |
| [`downloadMessageAttachment`](#附件下载接口与回调) | `IAgoraChatManager` | 下载原始附件，上报消息级进度。 |
| [`downloadAndParseCombineMessage`](#接收合并消息) | `IAgoraChatManager` | 下载并解析合并消息。 |
