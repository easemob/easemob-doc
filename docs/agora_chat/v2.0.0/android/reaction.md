# 消息表情回复 Reaction

## 功能说明

Agora Chat 提供消息表情回复功能。用户可以在单聊和群聊中对消息添加或删除表情。表情可以直观表达情绪；在群聊场景下，也可以结合不同表情的数量实现轻量投票、反馈收集等互动能力。

Reaction 场景示例如下，分别展示如何添加 Reaction，群聊中 Reaction 的效果，以及查看 Reaction 列表。

![img](../image/android/reactions.png)

## 使用限制

- Reaction 仅适用于单聊和群聊，聊天室暂不支持。
- 同一用户对同一条消息上的同一个 Reaction 只能添加一次。
- Reaction 的计数规则和存储时间、用户添加限制、每条消息可添加的 Reaction 数量，以及表情 ID 规范，详见 [使用限制文档](limitation.html)。

## 前提条件

开始前，请确保满足以下条件：

1. 完成 SDK 初始化，详见 [快速开始](quickstart.html)。
2. 了解 Agora Chat API 的 [使用限制](limitation.html)。
3. 已在 [Agora Console](https://console.agora.io/) 开通 Reaction 功能。

:::tip
The presence feature is supported by all types of [Pricing Plans](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and is enabled by default once you have enabled Chat in [Agora Console](https://console.agora.io/). 
:::

## 在消息上添加 Reaction

调用 `asyncAddReaction` 可为消息添加 Reaction。对于单聊，会话对端用户会收到 `onReactionChanged` 回调；对于群聊，除操作者外的其他群成员会收到该回调。回调信息包括会话 ID、消息 ID、当前消息的 Reaction 列表以及 Reaction 操作列表。操作列表会记录操作者用户 ID、发生变化的 Reaction 和操作类型，业务侧可据此实时更新消息上的 Reaction 展示。

同一用户对同一条消息上的同一个 Reaction 只能添加一次。重复添加时，SDK 会返回错误码 `1301`，业务侧可统一按“该 Reaction 已添加过”进行处理。

示例代码如下：

```java
// 添加 Reaction。
 ChatClient.getInstance().chatManager().asyncAddReaction(message.getMsgId(), reaction, new CallBack() {
    @Override
    public void onSuccess() {

    }

    @Override
    public void onError(int error, String errorMsg) {

    }

    @Override
    public void onProgress(int i, String s) {

    }
});

// 监听 Reaction 更新。
MessageListener listener = new MessageListener() {
    ...
    @Override
    public void onReactionChanged(List<MessageReactionChange> messageReactionChangeList) {
        // 处理 reaction 更新逻辑
    }
    ...
};
// 注册消息监听
ChatClient.getInstance().chatManager().addMessageListener(listener);
```

## 删除消息的 Reaction

调用 `asyncRemoveReaction` 删除当前用户为消息添加的 Reaction。删除成功后，单聊中的对端用户以及群聊中除操作者外的其他成员会收到 `onReactionChanged` 回调。回调信息包括会话 ID、消息 ID、当前消息的 Reaction 列表和 Reaction 操作列表；操作列表会记录操作者用户 ID、被删除的 Reaction 以及操作类型。业务侧可据此实时更新消息上的 Reaction 展示。

执行删除操作的一方可通过 `asyncRemoveReaction` 的 `CallBack` 获取操作结果，并在成功回调中更新当前界面。

示例代码如下：

```java
// 删除 Reaction。
ChatClient.getInstance().chatManager().asyncRemoveReaction(message.getMsgId(), reaction, new CallBack() {
    @Override
    public void onSuccess() {

    }

    @Override
    public void onError(int error, String errorMsg) {

    }

    @Override
    public void onProgress(int i, String s) {

    }
});

// 监听 Reaction 更新。
MessageListener listener = new MessageListener() {
    ...
    @Override
    public void onReactionChanged(List<MessageReactionChange> messageReactionChangeList) {
        // 处理 reaction 更新逻辑
    }
    ...
};
// 注册消息监听
ChatClient.getInstance().chatManager().addMessageListener(listener);
```

## 获取消息的 Reaction 列表

调用 `asyncGetReactionList` 可从服务器获取一条或多条指定消息的 Reaction 概览。

每条 Reaction 概览包含 Reaction 内容、添加该 Reaction 的用户数量，以及最早添加 Reaction 的三个用户的用户 ID。该用户列表仅用于概览展示，并不代表全部用户。若需要获取完整用户列表，可调用 `asyncGetReactionDetail` 分页查询。对于已获取并缓存的消息，也可以通过 `ChatMessage#getMessageReaction()` 读取消息中的 Reaction 列表。

示例代码如下：

```java
// `chatType` 仅支持单聊（`ChatMessage.ChatType.Chat`）和群聊（`ChatMessage.ChatType.GroupChat`）.
// 在群聊场景下，还需传入对应的 `groupId`。
ChatClient.getInstance().chatManager().asyncGetReactionList(msgIdList, ChatMessage.ChatType.Chat, groupId, new ValueCallBack<Map<String, List<MessageReaction>>>() {
    @Override
    public void onSuccess(Map<String, List<MessageReaction>> stringListMap) {

    }

    @Override
    public void onError(int i, String s) {

    }
});
```

## 获取 Reaction 详情

调用 `ChatManager#asyncGetReactionDetail` 可从服务器分页获取指定消息中指定 Reaction 的详细信息。返回的 `MessageReaction` 可通过以下方法读取相关信息：

- `getReaction()`：获取 Reaction 内容。
- `getUserCount()`：获取当前添加该 Reaction 的用户总数。
- `isAddedBySelf()`：获取当前用户是否已添加该 Reaction，`true` 表示已添加，`false` 表示未添加。
- `getUserList()`：获取本次分页查询返回的用户 ID 列表。

接口通过 `ValueCallBack<CursorResult<MessageReaction>>` 回调返回查询结果，其中包含当前页数据和分页游标。可通过 `getData()` 获取 Reaction 列表，读取其中的第一个 `MessageReaction`，并通过 `getCursor()` 获取分页游标。如需获取添加该 Reaction 的全部用户 ID，可使用返回的游标继续查询，直至游标为空。

```java
ChatClient.getInstance().chatManager().asyncGetReactionDetail(mMsgId, emojiconId,
                pageCursor, 30, new ValueCallBack<CursorResult<MessageReaction>>() {
    @Override
    public void onSuccess(CursorResult<MessageReaction> messageReactionCursorResult) {

    }

    @Override
    public void onError(int i, String s) {

    }
});
```

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`asyncAddReaction`](#在消息上添加-reaction) | `ChatManager` | 异步添加消息 Reaction。 |
| [`asyncRemoveReaction`](#删除消息的-reaction) | `ChatManager` | 异步删除消息 Reaction。 |
| [`asyncGetReactionList`](#获取消息的-reaction-列表) | `ChatManager` | 异步获取多条消息的 Reaction 概览。 |
| [`asyncGetReactionDetail`](#获取-reaction-详情) | `ChatManager` | 异步分页获取指定 Reaction 的详情。 |
| [`getConversionID`](#在消息上添加-reaction) | `MessageReactionChange` | 获取会话 ID。 |
| [`getMessageId`](#在消息上添加-reaction) | `MessageReactionChange` | 获取消息 ID。 |
| [`getMessageReactionList`](#在消息上添加-reaction) | `MessageReactionChange` | 获取消息 Reaction 列表。 |
| [`getOperations`](#在消息上添加-reaction) | `MessageReactionChange` | 获取 Reaction 操作列表。 |
