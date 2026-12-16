# 接收流式消息

## 功能说明

Agora Chat 支持在单聊和群组聊天中接收流式消息。流式消息是一种边生成、边发送、边接收的实时消息传输机制，适用于长文本逐段输出的场景，例如 AI 对话、实时协作写作和分段生成内容展示等。

流式消息由业务服务端生成并通过 [RESTful API](https://docs.agora.io/en/api-reference/api-ref/im/message-management#send-streaming-messages) 发送，Flutter SDK 负责接收、排序、合并和回调，不提供客户端主动发送流式消息的能力。

## 核心概念

在阅读下文前，你可以先了解以下核心概念：

- **流式消息**：将一条完整消息拆分为多个分片，并按顺序逐步发送和接收的消息传输方式。
- **消息分片**：流式消息中的单个数据片段。多个分片按顺序组合后构成一条完整消息。
- **当前分片内容**：当前回调中接收到的单个分片内容，可通过 `ChatStreamChunk.chunk` 获取。
- **累计合并内容**：从首个分片到当前分片为止已合并的完整内容，可通过 `ChatTextMessageBody.content` 获取。
- **流式消息传输状态**：流式消息在传输过程中的阶段标识，例如开始、传输中、完成或异常结束，可通过 `ChatStreamChunk.status` 获取。
- **完成原因码**：流式消息结束时的业务原因标识，可通过 `ChatStreamChunk.finishReason` 获取。
- **消息 ID**：流式消息的唯一标识，用于标识整条流式消息。在 Flutter SDK 中，可通过 `ChatMessage.msgId` 获取。

## 支持范围与限制

- 会话类型：仅支持单聊和群聊，不支持聊天室。
- 消息类型：仅支持文本类型的流式消息。
- 发送方式：仅支持通过 [服务端 RESTful API](https://docs.agora.io/en/api-reference/api-ref/im/message-management#send-streaming-messages) 发送。
- 客户端能力：Flutter SDK 仅支持接收，不支持发送。
- 消息标识：`msgId` 标识整条流式消息。
- 消息限制：消息总长度、分片发送间隔、总传输时长等限制以 [服务端 API 文档](https://docs.agora.io/en/api-reference/api-ref/im/message-management#send-streaming-messages) 为准。

## 前提条件

开始前，请确保满足以下条件：
- 已完成 SDK 初始化，详见 [初始化文档](initialization.html)。
- 已了解 Agora Chat 的 [使用限制](limitation.html)。

## 技术原理

流式消息由业务服务端生成，并通过 Agora Chat 服务端按分片方式下发至客户端 SDK。Flutter SDK 在分片到达时触发消息回调，并根据分片顺序自动合并消息内容。你可结合当前分片信息、累计合并内容和传输状态实时更新界面，直到整条消息完成或异常结束。

![img](../image/android/message_stream_flowchart.png)

## 接入流程与示例

### 接入流程

接收流式消息的基本流程如下：

1. 在 SDK 初始化完成后，注册消息监听器 `ChatEventHandler`。
2. 监听流式消息回调 `onStreamMessagesReceived`。当新分片到达时，SDK 会在排序后触发该回调。
3. 在回调中遍历收到的消息列表，通过 `msgId` 定位同一条流式消息。
4. 通过 `msg.streamChunk` 获取当前分片信息。
5. 通过 `ChatTextMessageBody.content` 获取从首个分片到当前分片的累计合并内容。
6. 根据 `status` 更新界面展示，并在消息完成或异常结束时结束该条流式消息的渲染。

### 示例代码

以下示例展示了如何注册消息监听器并接收流式消息分片。

```dart
void addChatListener() {
  ChatClient.getInstance.chatManager.addEventHandler(
    'UNIQUE_HANDLER_ID',
    ChatEventHandler(
      onMessagesReceived: (messages) {
        // 普通消息回调
      },
      onStreamMessagesReceived: (messages) {
        // 流式消息分片回调
        for (final msg in messages) {
          handleStreamChunk(msg);
        }
      },
    ),
  );
}
```

不再需要接收消息事件时，应使用与注册时相同的事件监听 ID 移除监听器：

```dart
void removeChatListener() {
  ChatClient.getInstance.chatManager.removeEventHandler(
    'UNIQUE_HANDLER_ID',
  );
}
```

在接收到流式消息分片后，你可以进一步获取当前分片内容、传输状态、累计合并内容、自定义类型、错误码和完成原因等信息，并根据 `msgId` 更新同一条消息的展示内容。

```dart
void handleStreamChunk(ChatMessage msg) {
  final String msgId = msg.msgId;
  final ChatStreamChunk? chunk = msg.streamChunk;

  if (chunk == null) {
    return;
  }

  // 当前分片内容
  final String incrementText = chunk.chunk;

  // 当前传输状态
  final ChatStreamStatus status = chunk.status;

  // 累计合并内容
  String fullText = '';
  if (msg.body is ChatTextMessageBody) {
    fullText = (msg.body as ChatTextMessageBody).content;
  }

  // 自定义类型，例如 text / markdown
  final String? customType = chunk.customType;

  // 错误码仅在 ERROR 状态下有效；完成原因由业务服务器设置
  final int errorCode = chunk.errorCode;
  final int finishReason = chunk.finishReason;
  // 建议业务侧按 msgId 更新同一条消息的展示内容
}
```

## 消息内容与处理

接收到流式消息后，你可以从当前分片信息、累计合并内容、扩展字段以及传输状态四个方面处理消息。

### 当前分片信息

通过 `msg.streamChunk` 获取 `ChatStreamChunk` 对象。该对象表示当前收到的分片信息。

| 属性或判断项     | 类型    | 说明   |
| :--- | :--- | :--- |
| `chunk`                                     | String           | 当前分片的文本内容。                                         |
| `status`                                    | ChatStreamStatus | 当前分片对应的流式消息传输状态。                             |
| `errorCode`                                 | int              | 错误码。默认值 `0` 表示正常。其他值详见 [错误码文档](error.html)。 |
| `finishReason`                              | int              | 完成原因码（由业务服务器设置）。默认值 `0` 表示无异常。      |
| `customType`                                | String?          | 自定义透传类型，例如，用于标识文本格式的 `"markdown"`。      |
| 流式消息是否已结束（业务计算，非 SDK 属性） | bool             | 根据 `status` 判断流式消息是否已结束。<br/> 当 `status` 为 `ChatStreamStatus.COMPLETE`、`ChatStreamStatus.START_AND_COMPLETE` 或 `ChatStreamStatus.ERROR` 中任意一种状态时，判定为已结束。其中，`ERROR` 表示异常结束，不代表成功完成。 |

```dart
void handleStreamChunk(ChatMessage msg) {
  final ChatStreamChunk? chunk = msg.streamChunk;
  if (chunk != null) {
    final String incrementText = chunk.chunk;
    final ChatStreamStatus status = chunk.status;
  }
}
```

:::tip
- `chunk` 为当前分片的内容。
- `ChatTextMessageBody.content` 为从首个分片到当前分片的累计合并内容。
- 建议界面展示优先使用累计合并内容。如需实现动画效果，可结合当前分片内容进行展示。
:::

### 累计合并内容

SDK 会自动按分片顺序在本地合并流式消息内容，并写入消息体。

`ChatTextMessageBody.content` 表示从首个分片到当前分片的累计合并内容。

```dart
void handleStreamChunk(ChatMessage msg) {
  final ChatStreamChunk? chunk = msg.streamChunk;

  if (msg.body is ChatTextMessageBody) {
    final String currentFullText = (msg.body as ChatTextMessageBody).content;
  }
}
```

:::tip
UI 使用建议如下：
- UI 最终展示建议使用累计合并内容。
- 若需要逐字或逐段动画，可同时结合当前分片内容和累计合并内容进行展示。
:::

### 扩展字段

流式消息的服务端 `ext` 对应消息对象的 `ChatMessage.attributes`。原生 SDK 会使用最新处理的分片或完整消息更新中的扩展字段，整体替换本地旧值，并写入数据库。

- 分片按顺序处理，以最新处理的分片为准，而非按网络到达顺序直接覆盖。
- 扩展字段采用整体替换，不会按字段合并；新更新没有携带的旧字段不会保留。
- 新扩展字段为空时，清空本地原有扩展字段。
- 处理后续分片和完整消息更新时，应用应按消息 ID 更新同一条消息，并重新读取该次返回的 `attributes`。

例如，本地 `attributes` 为 `{"requestId":"123","status":"generating"}`，后续处理的分片携带 `{"status":"complete"}`，更新后仅保留 `{"status":"complete"}`，不再保留 `requestId`。

请确认服务端在各次更新中携带完整的业务扩展信息，避免旧字段因整体替换而丢失。

### 传输状态与错误处理

你可以通过 `ChatStreamChunk.status` 获取当前分片对应的流式消息传输状态。

`ChatStreamStatus` 枚举说明如下：

| 状态 | 说明 | 建议处理 |
| :--- | :--- | :--- |
| `START` | 首个分片到达，流式消息开始传输。 | 创建或定位对应消息项，初始化消息展示，并将该消息标记为“生成中”状态。 |
| `START_AND_COMPLETE` | 流式消息在单个分片内完成传输，此时消息仅包含一个分片。 | 直接按完整消息展示内容，并结束流式渲染流程。 |
| `PROGRESS` | 流式消息传输中。 | 使用累计合并内容持续刷新消息展示，并保持消息处于“生成中”状态。 |
| `COMPLETE` | 最后一个分片到达，流式消息传输完成。 | 展示最终合并内容，结束“生成中”状态，并按普通消息完成态处理。 |
| `ERROR` | 流式消息传输异常结束。 | 保留当前已接收的内容，结束流式渲染，并结合 `errorCode` 和 `finishReason` 展示异常结束状态或错误提示。<br>- `errorCode == 0`：表示 SDK 侧无异常。<br>- `errorCode != 0`：表示本次流式消息以异常状态结束，建议记录日志并提示用户“内容生成中断”。<br>- `finishReason`：建议由服务端定义业务语义，例如，正常完成、主动停止、超时中止或模型异常等，并在客户端统一映射为对应的展示文案。 |

建议界面渲染优先使用累计合并内容，以确保用户始终看到当前最新的完整文本。对于异常结束的流式消息，建议保留已生成的内容，并结合业务需求展示“已中断”、“生成失败”或“已停止”等状态提示。

## 消息功能支持

流式消息支持的消息功能如下表所示：

| 功能 | 是否支持 | 基本说明 |
| :--- | :--- | :--- |
| [发送消息](message_stream_send_single.html) | 支持 | 通过服务端接口发送流式消息。 |
| [接收消息](message_stream_receive.html) | 支持 | 客户端接收通过服务端接口发送的流式消息。 |
| [消息漫游](message_retrieve.html#从服务器获取指定会话的消息) | 支持 | 从服务端获取历史消息。 |
| [消息扩展](message_extension.html) | 支持 | 为消息携带自定义扩展字段。 |
| [定向发送](message_target.html) | 不支持 | 仅向群组中的指定成员投递消息。 |
| [消息已读回执](message_receipt.html) | 不支持 | 接收方回传已读状态。 |
| 消息输入状态 | 不支持 | 通知对方“正在输入”状态。 |
| [消息表情回复（Reaction）](reaction.html) | 支持 | 对消息添加回复表情。 |
| [消息置顶](message_pin.html) | 支持 | 将消息置顶到会话中。 |
| [消息撤回](message_recall.html) | 支持 | 撤回已发送消息。 |
| [消息单向删除](message_delete.html#单向删除服务端的历史消息) | 支持 | 仅删除当前用户侧的消息记录。 |
| [消息编辑](message_modify.html) | 支持 | 编辑已发送消息内容。 |
| [消息搜索](message_search_local.html) | 支持 | 在本地或会话中搜索消息。 |
| [会话未读数](conversation_unread.html) | 支持 | 将消息计入会话未读数。 |
| 会话最后一条消息 | 支持 | 作为会话最后一条消息展示。 |
| [离线推送](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/offline-push/overview) | 支持 | 用户离线时进行消息推送提醒。 |
| [内容审核](https://docs.agora.io/en/realtime-media/im/build/moderate-and-manage-client-behavior/moderation-mechanism) | 不支持 | 对消息内容进行审核拦截。 |
| [消息翻译](message_translation.html) | 支持 | 对消息内容进行翻译。 |
| [发送前回调](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/setup-webhooks#pre-delivery-callbacks) | 不支持 | 消息发送前触发服务端回调，可用于在消息发送前由应用服务器执行预处理逻辑。 |
| [发送后回调](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/setup-webhooks#post-delivery-callbacks) | 不支持 | 消息发送后触发服务端回调，可用于 app 后台实现必要的数据同步。 |
| 消息发送成功后在发送方多客户端同步 | 不支持 | 消息发送成功后同步到发送方其他设备。 |

## 常见问题

#### 1. SDK 能否主动发送流式消息？

不支持。流式消息 [仅支持通过服务端 RESTful API 发送](message_stream_send_single.html)，Flutter SDK 只负责接收。

#### 2. `chunk` 和 `content` 有何区别？

- `chunk`：当前分片内容。
- `content`：从首个分片到当前分片的累计合并内容。

通常 UI 展示应以 `content` 为准。

#### 3. 如何判断消息结束？

可通过以下任一方式判断：

- `status` 为 `COMPLETE`
- `status` 为 `START_AND_COMPLETE`
- `status` 为 `ERROR`

#### 4. 后续分片中的扩展字段是否会更新到本地？

本地 `attributes` 以最新处理的分片或完整消息更新为准，整体替换旧值；新值为空时清空原值，不与旧字段合并。详见 [扩展字段](#扩展字段)。

#### 5. 是否需自行合并分片？

SDK 会自动合并内容，但业务侧仍建议按 `msgId` 更新同一条消息的 UI，避免将同一条流式消息误显示为多条消息。

## 接口列表

以下列表包含接收流式消息所使用的方法、回调和属性。

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`addEventHandler`](#示例代码) | `ChatManager` | 注册消息事件监听器。 |
| [`removeEventHandler`](#示例代码) | `ChatManager` | 使用注册时的同一标识移除消息事件监听器。 |
| [`onStreamMessagesReceived`](#示例代码) | `ChatEventHandler` | 接收流式消息分片回调，返回包含当前分片信息的消息列表。 |
| [`msgId`](#接入流程) | `ChatMessage` | 获取整条流式消息的唯一 ID，用于更新同一条消息的展示内容。 |
| [`streamChunk`](#当前分片信息) | `ChatMessage` | 获取当前分片信息，类型为 `ChatStreamChunk?`；读取前需判断是否为 `null`。 |
| [`chunk`](#当前分片信息) | `ChatStreamChunk` | 获取当前分片的文本内容。 |
| [`status`](#传输状态与错误处理) | `ChatStreamChunk` | 获取当前分片对应的流式消息传输状态，并据此判断消息是否已结束。 |
| [`customType`](#当前分片信息) | `ChatStreamChunk` | 获取分片的自定义透传类型。 |
| [`errorCode`](#传输状态与错误处理) | `ChatStreamChunk` | 获取流式消息异常结束时的错误码。 |
| [`finishReason`](#传输状态与错误处理) | `ChatStreamChunk` | 获取业务服务器设置的完成原因码。 |
| [`content`](#累计合并内容) | `ChatTextMessageBody` | 获取从首个分片到当前分片的累计合并文本内容。 |
| [`attributes`](#扩展字段) | `ChatMessage` | 获取消息扩展字段；按最新处理的分片或完整更新整体替换并持久化。 |

Flutter SDK 未提供 Android 的 `isCompleted()` 方法。判断流式消息是否已结束时，应检查 `status` 是否为 `ChatStreamStatus.COMPLETE`、`ChatStreamStatus.START_AND_COMPLETE` 或 `ChatStreamStatus.ERROR`，其中 `ERROR` 表示异常结束。
