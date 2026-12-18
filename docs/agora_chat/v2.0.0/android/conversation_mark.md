# 会话标记

## 功能说明

会话标记用于为会话添加业务分类，例如标星、待处理或重要客户等。SDK 支持为单聊和群聊会话添加或移除标记；不支持聊天室会话。

SDK 提供 `MARK_0` 至 `MARK_19` 共 20 个标记，单个会话最多可同时包含 20 个标记。各标记的业务含义由应用自行定义和维护。

```java
Map<Conversation.EMMarkType, String> markMapping = new HashMap<>();
markMapping.put(Conversation.EMMarkType.MARK_0, "important");
markMapping.put(Conversation.EMMarkType.MARK_1, "pending");
markMapping.put(Conversation.EMMarkType.MARK_2, "customer");
```

:::tip
会话标记只用于会话分类和筛选，不会影响会话未读数、消息收发、置顶状态或消息已读状态。
:::

## 前提条件

开始前，请确保满足以下条件：

- 已完成 SDK 初始化并成功登录，详见[快速开始](quickstart.html)。
- 已了解 Agora Chat API 的使用限制，详见[使用限制](limitation.html)。

## 添加会话标记

调用 `ChatManager#asyncAddConversationMark` 为一个或多个会话添加指定标记。该操作会同时更新服务端和本地的会话标记。单次最多可传入 20 个会话 ID。

SDK 会在登录后自动同步会话列表及其标记并写入本地。添加会话标记后，标记数据会同时更新至服务端和本地。同步完成后，可通过本地会话列表接口获取 `Conversation` 对象，再调用 `Conversation#marks` 获取该会话的全部标记。

若服务端会话列表达到数量限制（默认最多 100 个会话），服务端可能根据会话活跃度移除不活跃会话。对应会话的标记也可能不再随服务端会话列表同步到本地。

:::tip

会话标记仅用于业务分类和筛选，不会影响消息收发、会话未读数、消息已读状态或会话置顶状态。

 :::

```java
List<String> conversationIds = Arrays.asList(
        "user2",
        "group1");

// 异步方法。
ChatClient.getInstance()
        .chatManager()
        .asyncAddConversationMark(
                conversationIds,
                Conversation.EMMarkType.MARK_0,
                new CallBack() {
                    @Override
                    public void onSuccess() {
                        // 会话标记添加成功。
                    }

                    @Override
                    public void onError(
                            int errorCode,
                            String errorMessage) {
                        // 根据错误码和错误信息处理。
                    }
                });
```

参数说明如下：

| 参数 | 类型 | 说明 |
| :--- | :--- | :--- |
| `conversationIds` | `List<String>` | 会话 ID 列表，不能为空；单次最多传入 20 个会话 ID。单聊为对端用户 ID，群聊为群组 ID；不支持聊天室会话。 |
| `mark` | `Conversation.EMMarkType` | 添加的标记，取值为 `MARK_0` 至 `MARK_19`。 |
| `callback` | `CallBack` | 操作结果回调。调用成功触发 `onSuccess`，失败触发 `onError`。 |

## 移除会话标记

调用 `ChatManager#asyncRemoveConversationMark` 从一个或多个会话中移除指定标记。该操作会同时更新服务端和本地的会话标记。单次最多可传入 20 个会话 ID。

```java
List<String> conversationIds = Arrays.asList(
        "user2",
        "group1");

// 异步方法。
ChatClient.getInstance()
        .chatManager()
        .asyncRemoveConversationMark(
                conversationIds,
                Conversation.EMMarkType.MARK_0,
                new CallBack() {
                    @Override
                    public void onSuccess() {
                        // 会话标记移除成功。
                    }

                    @Override
                    public void onError(
                            int errorCode,
                            String errorMessage) {
                        // 根据错误码和错误信息处理。
                    }
                });
```

`asyncRemoveConversationMark` 的参数规则与 `asyncAddConversationMark` 相同。

## 按标记筛选会话列表

会话标记随会话数据在登录后自动同步并写入本地，应用应在同步完成后读取本地会话列表，并通过 `Conversation#marks` 筛选带有指定标记的会话。

`ChatOptions#setDataSyncType` 默认包含 `DataSyncType.CONVERSATIONS`，也可以初始化前进行配置：

```java
ChatOptions options = new ChatOptions();
options.setAppId("your-app-id");
options.setDataSyncType(EnumSet.of(
        ChatOptions.DataSyncType.CONVERSATIONS));

ChatClient.getInstance().init(getApplicationContext(), options);
```

当 `ConnectionListener#onDataSyncFinish` 回调中的 `type` 为 `CONVERSATIONS` 且 `errorCode` 为 `Error.EM_NO_ERROR` 时，可以读取本地会话列表并按标记筛选：

```java
List<Conversation> conversations = ChatClient.getInstance()
        .chatManager()
        .getAllConversationsBySort();

List<Conversation> markedConversations = new ArrayList<>();
for (Conversation conversation : conversations) {
    Set<Conversation.EMMarkType> marks = conversation.marks();
    if (marks.contains(Conversation.EMMarkType.MARK_0)) {
        markedConversations.add(conversation);
    }
}
```

如需获取单个本地会话的全部标记，可以先调用 `getConversation` 获取会话对象，再调用 `marks`：

```java
Conversation conversation = ChatClient.getInstance()
        .chatManager()
        .getConversation(conversationId);

Set<Conversation.EMMarkType> marks = conversation == null
        ? Collections.emptySet()
        : conversation.marks();
```

:::tip
`getAllConversationsBySort` 和 `getConversation` 读取本地会话，不会主动向服务器请求数据。若需要最新的服务端标记状态，应先等待会话数据同步完成。
:::

## 监听会话列表更新

本地会话发生变化时，SDK 会触发 `ConversationListener#onConversationUpdate`。该回调不返回完整会话列表，应用应重新读取本地会话列表并刷新界面。

```java
ConversationListener conversationListener =
        new ConversationListener() {
            @Override
            public void onConversationUpdate() {
                List<Conversation> conversations = ChatClient.getInstance()
                        .chatManager()
                        .getAllConversationsBySort();
                // 重新筛选带有目标标记的会话并刷新界面。
            }
        };

ChatClient.getInstance()
        .chatManager()
        .addConversationListener(conversationListener);

// 不再需要监听时移除监听器。
ChatClient.getInstance()
        .chatManager()
        .removeConversationListener(conversationListener);
```

同一用户在其他设备上更新会话标记时，当前设备可通过 `MultiDeviceListener#onConversationEvent` 接收 `CONVERSATION_MARK_UPDATE` 事件。收到事件后，可重新读取本地会话列表并刷新界面。

```java
MultiDeviceListener multiDeviceListener =
        new MultiDeviceListener() {
            @Override
            public void onContactEvent(int event, String target, String ext) {
                // 本示例不处理好友多设备事件。
            }

            @Override
            public void onGroupEvent(
                    int event, String target, List<String> usernames) {
                // 本示例不处理群组多设备事件。
            }

            @Override
            public void onConversationEvent(
                    int event,
                    String conversationId,
                    Conversation.ConversationType type) {
                if (event == MultiDeviceListener.CONVERSATION_MARK_UPDATE) {
                    // 其他设备更新了会话标记，重新读取本地会话列表。
                }
            }
        };

ChatClient.getInstance().addMultiDeviceListener(multiDeviceListener);

// 不再需要监听时移除监听器。
ChatClient.getInstance().removeMultiDeviceListener(multiDeviceListener);
```

## 注意事项

- 会话标记支持单聊和群聊会话；不支持聊天室会话。
- 会话标记取值为 `MARK_0` 至 `MARK_19`，各标记的业务含义由应用维护。
- 单个会话最多可以同时包含 20 个标记。
- `asyncAddConversationMark` 和 `asyncRemoveConversationMark` 可同时操作多个会话，单次最多传入 20 个会话 ID。
- 会话 ID 列表不能为空，标记不能为空；调用失败时，应根据回调中的错误码和错误信息处理。
- 会话标记会同时更新服务端和本地会话数据，并同步到当前用户的其他设备。
- 会话标记不影响会话未读数、消息已读状态、消息收发或会话置顶状态。
- 应在会话数据同步完成后，通过本地接口读取并筛选会话。
- 若服务端会话列表达到数量限制，不活跃会话可能被移出服务端会话列表，对应标记也可能不再随会话列表返回。

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`asyncAddConversationMark`](#添加会话标记) | `ChatManager` | 为一个或多个会话添加指定标记。 |
| [`asyncRemoveConversationMark`](#移除会话标记) | `ChatManager` | 从一个或多个会话中移除指定标记。 |
| [`setAppId`](#按标记筛选会话列表) | `ChatOptions` | 设置应用的 App ID。 |
| [`setDataSyncType`](#按标记筛选会话列表) | `ChatOptions` | 设置登录成功后自动同步的数据类型。 |
| [`init`](#按标记筛选会话列表) | `ChatClient` | 使用指定配置初始化 SDK。 |
| [`getAllConversationsBySort`](#按标记筛选会话列表) | `ChatManager` | 获取置顶优先排序的本地会话列表。 |
| [`getConversation`](#按标记筛选会话列表) | `ChatManager` | 获取指定的本地会话对象。 |
| [`marks`](#按标记筛选会话列表) | `Conversation` | 获取会话的全部标记。 |
