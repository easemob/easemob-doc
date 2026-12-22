# 会话列表

## 功能说明

- **本地会话列表：** 对于单聊、群组聊天和聊天室会话，用户收发消息时，SDK 会在本地创建或更新对应会话，并将其维护在本地会话列表缓存中。应用可从本地内存或数据库读取会话列表，用于展示会话名称、头像、最后一条消息、未读数、置顶状态和会话标记等信息。**默认情况下，本地会话列表不包含聊天室会话。**
- **服务端与本地数据：** Chat 服务器和 SDK 本地均可维护会话列表数据：服务端保存当前用户的会话状态，SDK 本地缓存用于客户端快速读取和展示会话列表。完成 SDK 初始化并成功登录后，SDK 会自动维护本地会话列表；会话同步、主动刷新、收发消息、删除会话、清空未读数、设置或取消置顶、添加或移除会话标记等操作均可能更新本地列表。
- **同步与变更通知：** 登录后默认自动同步服务端会话数据。因此，登录后应等待会话同步完成，再读取本地会话列表。当本地会话列表发生变化时，SDK 会通过会话列表更新事件通知应用；同一账号在其他设备上设置或取消会话置顶时，当前设备也可通过多设备事件感知该变更。

## 前提条件

开始前，请确保满足以下条件：

- 已完成 SDK 初始化并成功登录，详见[快速开始](quickstart.html)。
- 了解 Agora Chat API 的使用限制，详见 [使用限制](limitation.html)。

## 获取会话列表

应用应按照登录后自动同步、监听同步完成和读取本地会话列表的流程获取最新会话数据。

### 登录后自动同步会话列表

`ChatOptions#setDataSyncType` 默认包含 `DataSyncType.CONVERSATIONS`。用户登录成功后，SDK 会自动同步会话列表并写入本地。如需显式指定同步范围，可在调用 `ChatClient#init` 初始化 SDK 前配置该方法。

对于每个终端用户，服务器默认保存最新的 100 条会话。超过此数量限制时，新创建的会话将自动覆盖最早的旧会话。当某个会话中的所有消息记录过期后，该会话即被视为 [空会话](conversation_overview.html#会话列表与空会话)。默认情况下，从服务端拉取会话列表时不包含空会话。如需要拉取空会话，需在 SDK 初始化时在 `ChatOptions` 中设置 `setLoadEmptyConversations` 为 `true`。注意，空会话将占用会话拉取名额。若希望拉取会话时不包含空会话，同时避免其占用会话名额，请 Contact [support@agora.io](mailto:support@agora.io)。

:::tip
通过 RESTful 接口发送的消息默认不创建或写入会话。若会话中的最新一条消息通过 RESTful 接口发送，获取会话列表时，该会话中的最新一条消息显示为通过非 RESTful 接口发送的最新消息。若要开通 RESTful 接口发送的消息写入会话列表的功能，需 Contact [support@agora.io](mailto:support@agora.io)。
:::

```java
ChatOptions options = new ChatOptions();
options.setAppId("your-app-id");
options.setDataSyncType(EnumSet.of(
        ChatOptions.DataSyncType.CONVERSATIONS
));

ChatClient.getInstance().init(getApplicationContext(), options);
```

若还需要同步好友列表或已加入的群组列表，可以在同一个 `EnumSet` 中增加 `CONTACTS` 或 `JOINED_GROUPS`。关于登录后自动同步数据，详见[SDK 初始化文档](initialization.html)。

### 监听会话列表同步状态

通过 `ConnectionListener` 监听会话列表同步状态。当 `type` 为 `DataSyncType.CONVERSATIONS` 时，表示当前同步的是会话列表。

```java
ConnectionListener connectionListener = new ConnectionListener() {
    @Override
    public void onConnected() {
        // SDK 已成功连接到 Chat 服务器。
    }

    @Override
    public void onDisconnected(int errorCode) {
        // SDK 与 Chat 服务器断开连接，可根据 errorCode 判断原因。
    }

    @Override
    public void onDataSyncStart(ChatOptions.DataSyncType type) {
        if (type == ChatOptions.DataSyncType.CONVERSATIONS) {
            // 会话列表开始同步。
        }
    }

    @Override
    public void onDataSyncFinish(
            ChatOptions.DataSyncType type,
            int errorCode) {
        if (type != ChatOptions.DataSyncType.CONVERSATIONS) {
            return;
        }

        if (errorCode == Error.EM_NO_ERROR) {
            // 会话列表同步成功，可以读取本地会话列表。
        } else {
            // 会话列表同步失败，根据 errorCode 处理错误。
        }
    }
};

ChatClient.getInstance().addConnectionListener(connectionListener);

// 不再需要监听时移除。
ChatClient.getInstance().removeConnectionListener(connectionListener);
```

### 会话相关选项

初始化时，你可以在 `ChatOptions` 中设置以下会话相关选项：

| 选项                                                         | 描述                                                         |
| ------------------------------------------------------------ | ------------------------------------------------------------ |
| `setEnableChatroomConversation(boolean enable)`              | 设置获取本地会话列表时是否包含聊天室会话。该配置不控制聊天室会话的创建或存储，也不影响聊天室消息的正常收发。<br/> - `true`：本地会话列表中包含聊天室会话。<br/> -（默认）`false`：本地会话列表中不包含聊天室会话。必须在初始化 SDK 前设置。<br/> 你可以通过 `isEnableChatroomConversation()` 查询当前配置下获取本地会话列表时是否包含聊天室会话。 |
| `setDeleteMessagesAsExitChatRoom(boolean delete)`            | 设置主动或被动退出聊天室时是否删除该聊天室的本地消息。<br/> - （默认）`true`：删除本地消息。 <br/> - `false`：保留本地消息。 |
| `setLoadEmptyConversations(boolean isLoadEmptyConversations)` | 设置从本地数据库加载会话时是否包含空会话。必须在初始化 SDK 前设置。<br/> - `true`：包含空会话。<br/> - （默认）`false`：不包含空会话。 |
| `setAutoLoadAllConversations(boolean autoLoadAllConversations)` | 设置登录成功后是否自动将本地数据库中的全部会话加载到内存。必须在初始化 SDK 前设置。<br/> - （默认）`true`：自动加载全部会话。<br/> - `false`：不自动加载全部会话，可通过分页或筛选接口按需加载。 |

### 分页获取本地会话

你可以调用 `ChatManager#asyncGetConversationsFromDB` 从本地数据库分页获取会话列表。

会话按以下优先级依次排序：

1. 置顶会话排在非置顶会话之前。
2. 置顶状态相同时，按最新一条消息的服务器时间戳倒序排列。
3. 置顶状态和时间戳均相同时，按会话 ID 倒序排列，比较时不区分大小写。

调用该方法前，需在 SDK 初始化时调用 `ChatOptions#setAutoLoadAllConversations(false)`，关闭本地会话的自动全量加载。该选项默认为 `true`，即默认自动全量加载。否则，SDK 会在登录成功后将数据库中的全部会话加载到内存，无法发挥分页加载在减少初始加载量和内存占用方面的作用。

```java
// SDK 初始化前关闭自动加载全部本地会话。
ChatOptions options = new ChatOptions();
options.setAppId("your-app-id");
options.setAutoLoadAllConversations(false);
ChatClient.getInstance().init(getApplicationContext(), options);

// 首次查询时，cursor 传 null 或空字符串，表示从第一页开始获取。
String cursor = "";
// pageSize 的取值范围为 [1,100]。
int pageSize = 20;

ChatClient.getInstance()
        .chatManager()
        .asyncGetConversationsFromDB(
                cursor,
                pageSize,
                new ValueCallBack<CursorResult<Conversation>>() {
                    @Override
                    public void onSuccess(CursorResult<Conversation> result) {
                        List<Conversation> conversations = result.getData();
                        String nextCursor = result.getCursor();

                        if (nextCursor != null && !nextCursor.isEmpty()) {
                            // 保存 nextCursor；获取下一页时将其作为 cursor 传入。
                        } else {
                            // nextCursor 为空字符串，表示当前页为最后一页。
                        }
                    }

                    @Override
                    public void onError(int errorCode, String errorMessage) {
                        if (errorCode == Error.INVALID_PARAM) {
                            // cursor 无效。
                        }
                    }
                });
```

### 获取本地所有或筛选的会话

你可以调用 `asyncFilterConversationsFromDB` 从本地数据库获取全部会话或按条件筛选会话：

- `filter` 传入 `null`：获取本地数据库中的全部会话。
- `filter` 传入 `CustomConversationFilter` 实例：根据自定义条件筛选会话。
- `cleanConversationsCache` 为 `true`：加载筛选结果前清理已有的会话内存缓存。
- `cleanConversationsCache` 为 `false`：保留已有的会话内存缓存。

实现 `CustomConversationFilter#filter` 时，可以根据传入的 `Conversation` 对象决定是否保留该会话：

- 返回 `true`：该会话会包含在回调结果中，并加载到内存。
- 返回 `false`：该会话会被过滤，不会包含在回调结果中，也不会加载到内存。

```java
ChatClient.getInstance()
        .chatManager()
        .asyncFilterConversationsFromDB(
                new CustomConversationFilter() {
                    @Override
                    public boolean filter(Conversation conversation) {
                        // 根据会话属性决定是否保留该会话。
                        return true;
                    }
                },
                false,
                new ValueCallBack<List<Conversation>>() {
                    @Override
                    public void onSuccess(
                            List<Conversation> conversations) {
                        // conversations 为最终筛选结果。
                    }

                    @Override
                    public void onError(
                            int errorCode,
                            String errorMessage) {
                    }
                });
```

关于设置本地会话列表是否包含聊天室会话或空会话，详见 [会话相关选项](#会话相关选项)。


### 一次性获取本地所有会话

调用 `getAllConversationsBySort` 可以获取经过排序的本地会话列表。该接口返回 `List<Conversation>`，排序规则如下：

- 置顶会话排在非置顶会话之前。
- 置顶状态相同时，按最新一条消息的时间戳倒序排列。

置顶状态和时间戳均相同的会话，不保证其排列顺序。

```java
List<Conversation> conversations = ChatClient.getInstance()
        .chatManager()
        .getAllConversationsBySort();
```

如果不需要 SDK 返回排序后的列表，可以调用 `getAllConversations`，获取以会话 ID 为键的 `Map<String, Conversation>`，不保证遍历顺序：

```java
Map<String, Conversation> conversationMap = ChatClient.getInstance()
        .chatManager()
        .getAllConversations();
```

**本地会话读取接口与自动加载会话的关系**

初始化 SDK 前，可以通过 `ChatOptions#setAutoLoadAllConversations` 设置登录成功后是否自动将本地数据库中的全部会话加载到内存：

- （默认）`true`：登录成功后自动加载全部会话。应用可以直接调用 `getAllConversationsBySort`、`getAllConversations` 或 `getUnreadMessageCount` 读取内存中的会话及未读数。

- `false`：登录成功后不自动加载全部会话，可以减少内存占用。此时，上述接口读取到的会话可能为空，未读消息总数可能为 `0`。如需按条件读取本地会话，可调用 [`asyncFilterConversationsFromDB`](#获取本地所有或筛选的会话)。

:::tip
`ChatOptions#setDataSyncType` 与 `ChatOptions#setAutoLoadAllConversations` 控制不同的数据处理阶段：

- `setDataSyncType` 包含 `DataSyncType.CONVERSATIONS`：登录成功后，将服务端会话数据同步到本地。
- `setAutoLoadAllConversations(true)`：登录成功后，将本地数据库中的全部会话加载到内存，默认值为 `true`。

如果开启会话列表自动同步但关闭自动加载，SDK 仍会同步服务端会话数据，但不会自动将本地全部会话加载到内存。应用可调用 [`asyncFilterConversationsFromDB`](#获取本地所有或筛选的会话) 按条件读取本地会话。
:::

## 获取会话名称和头像

调用 `Conversation#getConversationName()` 和 `Conversation#getConversationAvatar()` 可获取会话的显示名称和头像：

- 单聊会话：分别为对端用户的昵称和头像。
- 群聊会话：分别为群名称和群头像。
- 相关用户或群组数据尚未同步时，这两个方法可能返回空字符串。

```java
String conversationName = conversation.getConversationName();
String conversationAvatar = conversation.getConversationAvatar();
```

## 展示最后一条消息摘要

会话列表通常展示最后一条消息的简短摘要。SDK 提供消息数据，应用需根据消息类型生成展示文案，并按界面需要截断文本。下表中的文案仅为示例，不是 SDK 的固定返回值。

| 消息类型 | 建议的摘要内容 |
| :--- | :--- |
| 文本 | 展示文本内容。 |
| 图片（含 GIF） | 展示“[图片]”；如需区分 GIF，可由应用调整文案。 |
| 语音 | 展示“[语音]”，可附加语音时长。 |
| 视频 | 展示“[视频]”。 |
| 文件 | 展示“[文件]”，可附加文件名。 |
| 位置 | 展示“[位置]”，可附加地点名称或地址。 |
| 自定义 | 根据自定义事件和业务参数生成摘要，无法识别时使用兜底文案。 |
| 合并 | 使用消息体提供的标题或摘要，也可统一展示“[聊天记录]”。 |
| 复合 | 展示“[复合消息]”，或按消息体顺序组合文本与类型标签，例如“你好 [图片]”。 |

透传消息用于业务指令，不作为普通会话摘要展示。

调用 `Conversation#getLastMessage()` 获取最后一条消息，通过 `getContentType()` 或 `getType()` 判断整条消息的类型。没有最后一条消息或消息体为空时，可将摘要设为空字符串。以下示例使用固定标签展示非文本消息，并优先使用合并消息自带的摘要：

```java
ChatMessage lastMessage = conversation.getLastMessage();
String summary = "";
if (lastMessage != null && !lastMessage.getBodies().isEmpty()) {
    switch (lastMessage.getContentType()) {
        case TXT:
            summary = ((TextMessageBody) lastMessage.getBody()).getMessage();
            break;
        case IMAGE: summary = "[图片]"; break;
        case VOICE: summary = "[语音]"; break;
        case VIDEO: summary = "[视频]"; break;
        case FILE: summary = "[文件]"; break;
        case LOCATION: summary = "[位置]"; break;
        case CUSTOM: summary = "[自定义消息]"; break;
        case COMBINE:
            String combinedSummary =
                    ((CombineMessageBody) lastMessage.getBody()).getSummary();
            summary = combinedSummary == null || combinedSummary.isEmpty()
                    ? "[聊天记录]" : combinedSummary;
            break;
        case MULTIBODY: summary = "[复合消息]"; break;
        case CMD: break;
        default: summary = "[消息]"; break;
    }
}
// 使用 summary 更新当前会话的摘要。
```

:::tip
复合消息的 `getContentType()` 和 `getType()` 返回 `ChatMessage.Type.MULTIBODY`。如需组合各消息体的摘要，应先识别该类型，再通过 `getBodies()` 按顺序读取完整消息体列表。`getBody()` 仅返回首个消息体，不能据此判断整条消息的类型或获取全部内容。各消息体的读取方式请参见 [接收复合消息](message_receive.html#接收复合消息)。
:::

会话列表更新后，应重新读取最后一条消息并生成摘要，监听方式请参见 [监听会话列表更新](#监听会话列表更新)。

## 清除内存中的会话

你可以调用 `cleanConversationsMemoryCache` 清除内存中的全部会话以释放内存。清理后，`getAllConversations` 和 `getAllConversationsBySort` 返回的会话可能为空，`getUnreadMessageCount` 返回的未读消息总数可能为 `0`。

如需按条件重新读取会话，可调用 [`asyncFilterConversationsFromDB`](#获取本地所有或筛选的会话) 。

```java
ChatClient.getInstance()
        .chatManager()
        .cleanConversationsMemoryCache();
```

## 降低会话占用内存的示例

对于会话数量较多的场景，可以采用以下方式降低会话数据的内存占用：

1. 初始化 SDK 前，将 `ChatOptions#setAutoLoadAllConversations` 设置为 `false`，关闭登录成功后自动将全部本地会话加载到内存。
2. 按需调用 [`asyncFilterConversationsFromDB`](#获取本地所有或筛选的会话) 加载部分会话，并将 `cleanConversationsCache` 设置为 `true`，使 SDK 在加载筛选结果前清理已有的会话内存缓存。
3. 当业务侧检测到内存占用较高，且暂时不需要内存中的会话数据时，调用 `cleanConversationsMemoryCache` 清理会话内存缓存。

:::tip
调用 `cleanConversationsMemoryCache` 会清除内存中的会话数据，并可能影响本地会话列表及未读数的读取结果。关于清理后的影响和重新加载方式，详见 [清除内存中的会话](#清除内存中的会话)。
:::

```java
// 步骤 1：初始化 SDK 前关闭自动加载全部会话。
ChatOptions options = new ChatOptions();
options.setAppId("your-app-id");
options.setAutoLoadAllConversations(false);

ChatClient.getInstance().init(getApplicationContext(), options);

// 步骤 2：按业务条件从数据库加载部分会话。
ChatClient.getInstance()
        .chatManager()
        .asyncFilterConversationsFromDB(
                new CustomConversationFilter() {
                    @Override
                    public boolean filter(Conversation conversation) {
                        // 示例：只加载存在未读消息的会话。
                        return conversation.getUnreadMsgCount() > 0;
                    }
                },
                true,
                new ValueCallBack<List<Conversation>>() {
                    @Override
                    public void onSuccess(
                            List<Conversation> conversations) {
                        // conversations 为符合条件的会话列表。
                    }

                    @Override
                    public void onError(
                            int errorCode,
                            String errorMessage) {
                    }
                });
```

当业务侧检测到内存占用较高，且当前不再需要内存中的会话数据时，再单独清理：

```java
ChatClient.getInstance()
        .chatManager()
        .cleanConversationsMemoryCache();
```

## 会话列表数据更新场景

| 场景 | 是否影响服务端数据 | 是否影响本地会话列表 |
| :--- | :--- | :--- |
| 登录后从服务端同步会话数据并写入本地，不修改服务端会话状态 | 否 | 是 |
| 收发消息时，SDK 创建或更新本地会话的最后一条消息、排序和未读数 | 视服务端配置而定 | 是 |
| 设置或取消会话置顶，同时更新服务端和本地置顶状态<br/>方法：`asyncPinConversation` | 是 | 是 |
| 添加或移除服务端及本地会话标记<br/>方法：`asyncAddConversationMark` / `asyncRemoveConversationMark` | 是 | 是 |
| 删除本地会话，由 `deleteMessages` 参数决定是否同时删除本地消息<br/>方法：`deleteConversation` | 否 | 是 |
| 删除服务端和本地的指定会话，由 `isDeleteServerMessages` 参数决定是否删除服务端历史消息<br/>方法：`deleteConversationFromServer` | 是 | 是 |
| 清空指定会话的未读消息数并同步多设备状态<br/>方法：`asyncClearConversationUnreadMessageCount` | 是 | 是 |
| 清空全部会话的未读消息数并同步多设备状态<br/>方法：`asyncClearAllConversationUnreadMessageCount` | 是 | 是 |

## 监听会话列表更新

当本地会话发生变化时，SDK 会触发 `ConversationListener#onConversationUpdate`。该回调不直接返回完整会话列表，应用应重新调用 `getAllConversationsBySort` 获取最新的排序结果并刷新 UI。

```java
ConversationListener conversationListener = new ConversationListener() {
    @Override
    public void onConversationUpdate() {
        List<Conversation> conversations = ChatClient.getInstance()
                .chatManager()
                .getAllConversationsBySort();
        // 使用最新会话列表刷新 UI。
    }
};

ChatClient.getInstance()
        .chatManager()
        .addConversationListener(conversationListener);

// 不再需要监听时移除。
ChatClient.getInstance()
        .chatManager()
        .removeConversationListener(conversationListener);
```

## 接口最佳实践

| 场景 | 推荐做法 |
| :--- | :--- |
| 获取最新会话列表 | 使用默认的 `DataSyncType.CONVERSATIONS` 配置，或在初始化 SDK 前显式配置该类型；在会话同步成功后读取本地数据。 |
| 展示会话列表 | 优先调用 `getAllConversationsBySort`，直接使用 SDK 返回的置顶优先、按最后消息时间倒序的列表。 |
| 响应会话变化 | 注册 `ConversationListener`；收到 `onConversationUpdate` 后重新读取本地会话列表并刷新 UI。 |
| 管理监听器 | 页面或组件销毁时移除 `ConnectionListener` 和 `ConversationListener`，避免重复回调和内存泄漏。 |
| 释放并恢复会话内存 | 调用 `cleanConversationsMemoryCache` 后，如需按条件重新读取会话，可调用 [`asyncFilterConversationsFromDB`](#获取本地所有或筛选的会话) 。 |

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`setAppId`](#登录后自动同步会话列表) | `ChatOptions` | 设置应用的 App ID。 |
| [`setDataSyncType`](#登录后自动同步会话列表) | `ChatOptions` | 设置登录成功后自动同步的数据类型。 |
| [`setEnableChatroomConversation`](#会话相关选项) | `ChatOptions` | 设置获取本地会话列表时是否包含聊天室会话。 |
| [`isEnableChatroomConversation`](#会话相关选项) | `ChatOptions` | 查询当前配置下获取本地会话列表时是否包含聊天室会话。 |
| [`setLoadEmptyConversations`](#会话相关选项) | `ChatOptions` | 设置从本地数据库加载会话时是否包含空会话。 |
| [`setDeleteMessagesAsExitChatRoom`](#会话相关选项) | `ChatOptions` | 设置退出聊天室时是否删除该聊天室的本地消息。 |
| [`setAutoLoadAllConversations`](#会话相关选项) | `ChatOptions` | 设置登录成功后是否自动将全部本地会话加载到内存。 |
| [`init`](#登录后自动同步会话列表) | `ChatClient` | 使用指定配置初始化 Android SDK。 |
| [`asyncFilterConversationsFromDB`](#获取本地所有或筛选的会话) | `ChatManager` | 从本地数据库获取全部会话或按条件筛选会话。 |
| [`asyncGetConversationsFromDB`](#分页获取本地会话) | `ChatManager` | 从本地数据库分页获取会话。 |
| [`getAllConversationsBySort`](#一次性获取本地所有会话) | `ChatManager` | 获取置顶优先并按最后消息时间倒序排列的本地会话列表。 |
| [`getAllConversations`](#一次性获取本地所有会话) | `ChatManager` | 获取以会话 ID 为键的本地会话映射。 |
| [`getConversationName`](#获取会话名称和头像) / [`getConversationAvatar`](#获取会话名称和头像) | `Conversation` | 获取单聊或群聊会话的显示名称和头像。 |
| [`cleanConversationsMemoryCache`](#清除内存中的会话) | `ChatManager` | 清理内存中的全部会话。 |
| [`getUnreadMessageCount`](#一次性获取本地所有会话) | `ChatManager` | 获取本地全部会话的未读消息总数。 |
| [`asyncPinConversation`](#会话列表数据更新场景) | `ChatManager` | 设置或取消会话置顶。 |
| [`asyncAddConversationMark`](#会话列表数据更新场景) / [`asyncRemoveConversationMark`](#会话列表数据更新场景) | `ChatManager` | 添加或移除会话标记。 |
| [`deleteConversation`](#会话列表数据更新场景) | `ChatManager` | 删除本地会话，并按参数决定是否删除本地消息。 |
| [`deleteConversationFromServer`](#会话列表数据更新场景) | `ChatManager` | 删除服务端和本地的指定会话。 |
| [`asyncClearConversationUnreadMessageCount`](#会话列表数据更新场景) | `ChatManager` | 清空指定会话的未读消息数。 |
| [`asyncClearAllConversationUnreadMessageCount`](#会话列表数据更新场景) | `ChatManager` | 清空全部会话的未读消息数。 |
| [`filter`](#获取本地所有或筛选的会话) | `CustomConversationFilter` | 判断会话是否保留在筛选结果中并加载到内存。 |
