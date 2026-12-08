# 获取历史消息

<Toc />

本文介绍环信即时通讯 IM HarmonyOS SDK 如何从服务器和本地获取历史消息。

- 环信即时通讯 IM 提供消息漫游功能，即将用户的所有会话的历史消息保存在消息服务器，用户在任何一个终端设备上都能获取到历史信息，使用户在多个设备切换使用的情况下也能保持一致的会话场景。

- SDK 内部使用 SQLite 保存本地消息，你可以获取本地消息。

## 技术原理

环信即时通讯 IM HarmonyOS SDK 提供 `ChatManager` 和 `Conversation` 类支持获取服务器和本地的消息，包含如下主要方法：

- `ChatManager#fetchHistoryMessages`：根据 `FetchMessageOption` 类从服务端分页获取指定会话的历史消息；
- `Conversation#searchMessagesByKeywords`：从本地获取群组中指定成员（而非全部成员）发送的消息；
- `ChatManager#loadConversationMessagesWithKeyword`：通过关键词从本地数据库获取消息，返回会话 ID 及消息 ID 列表的映射关系；
- `ChatManager#loadMessages`：根据消息 ID 列表从本地数据库获取消息对象列表；
- `Conversation#loadMoreMessagesFromDB`：从本地数据库加载消息；
- `ChatManager#getMessage`：根据消息 ID 获取单个本地消息；
- `Conversation#getMsgCountInRange`：获取本地数据库中单个会话在某个时间段内的全部消息数。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化并连接到服务器，详见 [快速开始](quickstart.html)。
- 了解环信即时通讯 IM API 的使用限制，详见 [使用限制](/product/limitation.html)。

## 实现方法

### 从服务器获取指定会话的消息

你可以调用 `fetchHistoryMessages` 方法基于 `FetchMessageOption` 类从服务端分页拉取单聊和群组聊天的历史消息。为确保数据可靠，我们建议你每次获取 20 条消息，最大不超过 50。分页查询时，若满足查询条件的消息总数大于 `pageSize` 的数量，则返回 `pageSize` 数量的消息，若小于 `pageSize` 的数量，返回实际条数。消息查询完毕时，返回的消息条数小于 `pageSize` 的数量。

通过设置 `FetchMessageOption` 类，你可以根据以下条件拉取历史消息：

- 消息发送方；
- 消息类型；
- 消息时间段；
- 消息搜索方向；
- 是否将拉取的消息保存到数据库；
- 对于群组聊天，你可以设置 `from` 参数拉取群组中单个成员发送的历史消息。

```typescript
ChatClient.getInstance().chatManager()?.fetchHistoryMessages(conversationId, conversationType, pageSize, cursor, fetchMessageOption).then((result) => {
  //自 HarmonyOS SDK 1.7.0 版本开始，拉取到最后一页时，返回的 `CursorResult#getNextCursor` 由字符串 `undefined` 改为空字符串。
  let cursor = result.getNextCursor();
  let list = result.getResult();
  if (cursor && list.length === pageSize) {
    // logic of getting more historical messages
  }
})
```

:::tip
1. **默认可获取单聊和群组聊天的历史消息。若要获取聊天室的历史消息，需联系环信商务。**
2. 自 1.5.0 版本起，获取单聊历史消息时，可读取消息级已读回执状态和送达回执状态。此能力仅适用于单聊，默认关闭；**如需使用，请联系环信商务开通**。开通后，对端发送该消息的消息级已读回执，才能获取已读状态；对端回送该消息的送达回执，才能获取送达状态。若未获取到相应回执状态，返回数据可能缺少对应字段，SDK 的已读状态接口 `isReceiverRead()` 和送达状态接口 `isDelivered()` 也可能返回 `false`。此时不能据此判定消息未读或未送达，应按“未回执/状态未知”处理。
3. 历史消息在服务器上的存储时间与产品的套餐包相关，详见 [IM 套餐包功能详情](/product/product_package_feature.html)。
:::

### 从本地获取指定群成员发送的消息

自 1.7.0 版本开始，对于单个群组会话，你可以从本地获取指定成员（而非全部成员）发送的消息。

```typescript
let conversation = ChatClient.getInstance().chatManager()?.getConversation(this.conversationId);
if (conversation) {
  let froms = [this.groupMember1, this.groupMember2];
  conversation.searchMessagesByKeywords(this.keywords, this.timestamp, this.maxCount, froms, this.direction, this.searchScope)
    .then(messages => {
      // success logic
    }).catch((e: ChatError) => {
      // failure logic
  });
}
```

### 根据关键字获取本地会话中的消息

自 SDK 1.9.0 开始，你可以调用 `loadConversationMessagesWithKeyword` 方法通过关键词从本地数据库中获取会话的消息，SDK 返回会话 ID 及消息 ID 列表的映射关系，其中消息 ID 列表按 `direction` 设置的方向排列。

```typescript
// keyword：搜索关键词。设为空字符串表示忽略该参数。
// timestamp：搜索开始的 Unix 时间戳，单位为毫秒。如果该参数设置为负数，则从最新消息向前获取。默认参数为 -1。
// sender：消息发送方。设为空字符串表示忽略该参数。默认参数为空字符串。
// direction：消息搜索方向：（默认）`UP`：按消息时间戳的逆序获取；`DOWN`：按消息时间戳的顺序获取。
// scope：消息搜索范围。详见 MessageSearchScope。默认参数为 MessageSearchScope.ALL。
ChatClient.getInstance().chatManager()?.loadConversationMessagesWithKeyword(keyword, timestamp, sender, direction, scope)
  .then((resultMap) => {
    // resultMap: Map<string, Array<string>>
    // key 为 conversationId，value 为 msgId 列表
    resultMap.forEach((msgIds, conversationId) => {
      // use conversationId and msgIds
    });
  }).catch((e: ChatError) => {
    // failure logic
  });
```

### 根据消息 ID 列表获取本地消息

自 SDK 1.9.0 版本开始，你可以调用 `loadMessages` 方法根据消息 ID 列表从本地数据库获取消息对象列表。该方法一次最多获取 20 条消息，返回的消息按照时间倒序排列。

```typescript
// messageIds：消息 ID 列表。列表长度取值范围 [0,20]。
ChatClient.getInstance().chatManager()?.loadMessages(messageIds)
  .then((messages) => {
    // success logic
  }).catch((e: ChatError) => {
    // failure logic
  });
```

### 从本地加载消息

你可以调用 `loadMoreMessagesFromDB` 方法从本地数据库中分页加载消息。

```typescript
let conversation = ChatClient.getInstance().chatManager()?.getConversation(conversationId);
// startMsgId - 查询的起始消息 ID。该参数设置后，SDK 从指定的消息 ID 开始按消息检索方向加载。默认值为空字符串。
// pageSize - 每页要加载的消息数。取值范围为 [1,400]。默认值为 20。
let messages: ChatMessage[] | undefined = await conversation?.loadMoreMessagesFromDB(startMsgId, pageSize);
```

### 根据消息 ID 获取单个本地消息

你可以调用 `getMessage` 方法根据消息 ID 获取本地存储的指定消息。如果消息不存在会返回空值。

```typescript
// msgId：要获取消息的消息 ID。
let msg = ChatClient.getInstance().chatManager()?.getMessage(msgId);
if (msg) {
    // success logic
}
```

### 获取会话在一定时间内的消息数

你可以调用 `getMsgCountInRange` 方法从 SDK 本地数据库中获取会话在某个时间段内的全部消息数。

```typescript
//conversationId：会话 ID
let conversation = ChatClient.getInstance().chatManager()?.getConversation(conversationId);
if (!conversation) {
  return;
}
// startTimestamp：起始时间戳(包含)，单位为毫秒。
// endTimestamp：结束时间戳(包含)，单位为毫秒。
const msgCount = conversation.getMsgCountInRange(startTimestamp, endTimestamp);
```