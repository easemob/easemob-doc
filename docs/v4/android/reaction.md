# 消息表情回复 Reaction

<Toc />

环信即时通讯 IM 提供消息表情回复（下文统称 “Reaction”）功能。用户可以在单聊和群聊中对消息添加、删除表情。表情可以直观地表达情绪，利用 Reaction 可以提升用户的使用体验。同时在群组中，利用 Reaction 可以发起投票，根据不同表情的追加数量来确认投票。

:::tip
1. **开通方式**：要使用 Reaction 功能，需在 [环信控制台](https://console.easemob.com/user/login) 开通。具体操作步骤详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。
2. **适用范围**：目前 Reaction 仅适用于单聊和群组。聊天室暂不支持 Reaction 功能。
3. **使用限制**：关于 Reaction 的详细使用限制，详见 [产品使用限制](limitation.html) 文档。
:::

## 技术原理

环信即时通讯 IM SDK 通过 [EMChatManager](https://sdkdocs.easemob.com/apidoc/android/chat3.0/classcom_1_1hyphenate_1_1chat_1_1_e_m_chat_manager.html) 支持你通过调用 API 在项目中实现如下功能：

- `asyncAddReaction` 在消息上添加 Reaction；
- `asyncRemoveReaction` 删除消息的 Reaction；
- `asyncGetReactionList` 获取消息的 Reaction 列表；
- `asyncGetReactionDetail` 获取 Reaction 详情；
- `asyncGetReactionDetailBatch` 批量查询 Reaction 的添加用户。
- `EMMessage.getMessageReaction()` 从 `EMMessage` 对象获取 Reaction 列表。

Reaction 场景示例如下：

![img](/images/android/reactions.png)

分别展示如何添加 Reaction，群聊中 Reaction 的效果，以及查看 Reaction 列表。

## 前提条件

开始前，请确保满足以下条件：

1. 完成 3.9.2.1 或以上版本 SDK 初始化，详见 [快速开始](quickstart.html)。
2. 了解环信即时通讯 IM API 的 [使用限制](/product/limitation.html)。
3. 已在 [环信控制台](https://console.easemob.com/user/login) 开通 Reaction 功能。

## 实现方法

### 在消息上添加 Reaction

调用 `asyncAddReaction` 在消息上添加一条 Reaction。对于单聊会话，对端用户会收到 `onReactionChanged` 事件，而群聊会话中，除操作者之外的其他群组成员均会收到该事件。该事件中的信息包括会话 ID、消息 ID，该消息的 Reaction 列表、Reaction 操作列表（列明添加者的用户 ID、添加的 Reaction 的 ID 以及明确该操作为添加操作）。

对于同一条 Reaction，一个用户只能添加一次，重复添加会报错误 1301。

示例代码如下：

```java
// 添加 Reaction。
 EMClient.getInstance().chatManager().asyncAddReaction(message.getMsgId(), reaction, new EMCallBack() {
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
EMMessageListener listener = new EMMessageListener() {
    ...
    @Override
    public void onReactionChanged(List<EMMessageReactionChange> messageReactionChangeList) {
        // 处理 reaction 更新逻辑
    }
    ...
};
// 注册消息监听
EMClient.getInstance().chatManager().addMessageListener(listener);
```

### 删除消息的 Reaction

调用 `asyncRemoveReaction` 删除消息的 Reaction。对于单聊会话，对端用户会收到 `onReactionChanged` 事件，而群聊会话中，除操作者之外的其他群组成员均会收到该事件。该事件中的信息包括会话 ID、消息 ID，该消息的 Reaction 列表和 Reaction 操作列表（列明删除者的用户 ID、删除的 Reaction 的 ID 以及明确该操作为删除操作）。

示例代码如下：

```java
// 删除 Reaction。
EMClient.getInstance().chatManager().asyncRemoveReaction(message.getMsgId(), reaction, new EMCallBack() {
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
EMMessageListener listener = new EMMessageListener() {
    ...
    @Override
    public void onReactionChanged(List<EMMessageReactionChange> messageReactionChangeList) {
        // 处理 reaction 更新逻辑
    }
    ...
};
// 注册消息监听
EMClient.getInstance().chatManager().addMessageListener(listener);
```

### 获取消息的 Reaction 列表

调用 `asyncGetReactionList` 可以从服务器获取多条指定消息的 Reaction 概览列表，列表内容包含 Reaction 内容，添加或移除 Reaction 的用户数量，以及添加或移除 Reaction 的前三个用户的用户 ID。示例代码如下：

```java
EMClient.getInstance().chatManager().asyncGetReactionList(msgIdList, EMMessage.ChatType.Chat, groupId, new EMValueCallBack<Map<String, List<EMMessageReaction>>>() {
    @Override
    public void onSuccess(Map<String, List<EMMessageReaction>> stringListMap) {

    }

    @Override
    public void onError(int i, String s) {

    }
});
```

### 获取 Reaction 详情

调用 `asyncGetReactionDetail` 可以从服务器获取指定 Reaction 的详情，包括 Reaction 内容，添加或移除 Reaction 的用户数量以及添加或移除 Reaction 的全部用户列表。示例代码如下：

```java
EMClient.getInstance().chatManager().asyncGetReactionDetail(mMsgId, emojiconId,
                pageCursor, 30, new EMValueCallBack<EMCursorResult<EMMessageReaction>>() {
    @Override
    public void onSuccess(EMCursorResult<EMMessageReaction> messageReactionCursorResult) {

    }

    @Override
    public void onError(int i, String s) {

    }
});
```

### 批量查询 Reaction 的添加用户

使用环信即时通讯 IM Android SDK 4.27.0 或以上版本时，你可以调用 `asyncGetReactionDetailBatch`，一次获取指定单聊或群聊消息下每种表情对应的用户 ID 列表。例如，打开消息的表情面板时，你可以展示每种表情的添加人数和添加者的头像，并高亮当前用户已添加的表情。

每次只能查询一条消息，不支持查询聊天室和消息话题中的消息。

调用时，按下表设置参数：

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `messageId` | `String` | 是 | 单条消息的服务端 ID，不能为空。 |
| `limit` | `int` | 是 | 每种表情最多返回的用户数，取值为 [1,50] 内的整数。无默认值。 |
| `callback` | `EMValueCallBack<List<EMMessageReaction>>` | 是 | 传入非空回调。当前实现传入 `null` 时不会执行查询。 |

以下示例将 `limit` 设为 `2`，每种表情最多返回 2 个用户的 ID，最早添加该表情的用户排在首位。

```java
int limit = 2;
EMClient.getInstance().chatManager().asyncGetReactionDetailBatch(
    message.getMsgId(), limit, new EMValueCallBack<List<EMMessageReaction>>() {
        @Override
        public void onSuccess(List<EMMessageReaction> reactions) {
            if (reactions.isEmpty()) {
                // 该消息没有表情回复。
                return;
            }
            for (EMMessageReaction item : reactions) {
                String reaction = item.getReaction();
                int userCount = item.getUserCount();
                List<String> userIds = item.getUserList();
                boolean addedBySelf = item.isAddedBySelf();
                // 如需更新界面，请切换到主线程。
            }
        }

        @Override
        public void onError(int code, String reason) {
            // 根据错误码和错误描述排查查询失败的原因。
        }
    });
```

查询成功后，返回 `EMMessageReaction` 对象列表，每个对象对应一种表情。若消息没有表情回复，则返回空列表。

你可以通过 `EMMessageReaction` 对象的以下方法获取查询结果。

| 方法 | 描述 |
| :--- | :--- |
| `getReaction()` | 获取表情标识，例如 `clap`。由于各表情的返回顺序不固定，请根据表情标识匹配查询结果。 |
| `getUserCount()` | 获取添加该表情的用户总数，不受 `limit` 限制。 |
| `getUserList()` | 获取添加该表情的用户 ID 列表，按添加时间正序排列，最多返回 `limit` 个用户的 ID。 |
| `isAddedBySelf()` | 判断当前登录用户是否已添加该表情。`true` 表示已添加，`false` 表示未添加。如果当前用户添加表情的时间较晚，其用户 ID 可能不在返回的列表中，但此时该值仍为 `true`。 |

:::tip
- 例如，用户 A、B、C、D、E 依次添加了同一种表情。若 `limit` 设为 `2`，则 `getUserCount()` 返回 `5`，`getUserList()` 仅返回最早添加该表情的用户 A 和 B 的 ID。
- 批量查询不支持分页。需要查询某种表情的完整用户 ID 列表时，请调用 `asyncGetReactionDetail` 分页获取，详见 [获取 Reaction 详情](#获取-reaction-详情)。
:::


#### 常见错误与排查

若查询失败，可根据 `onError` 返回的错误码和错误描述排查。其他错误码详见 [错误码](error.html)。

| 错误码 | 可能原因 | 处理建议 |
| :--- | :--- | :--- |
| 110（`EMError.INVALID_PARAM`） | 消息 ID 为空或 `limit` 超出范围。 | 确认消息已发送成功或已从服务器同步，并将 `limit` 设为 1-50 的整数。 |
| 505（`EMError.SERVICE_NOT_ENABLED`） | 应用未开通 Reaction 功能。 | 在环信控制台检查应用的消息表情回复功能是否已开通。具体操作步骤详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。 |
| 1300（`EMError.REACTION_REACH_LIMIT`） | 该消息的 Reaction 数量已达上限。 | 核对错误描述和应用的 Reaction 数量限制。调整 `limit` 只会改变返回的用户数。每条消息默认最多支持添加 20 个 Reaction。如需提升此上限，请联系环信商务。 |
