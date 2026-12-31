# 会话列表

<Toc />

对于单聊、群组聊天和聊天室，SDK 在用户收发消息时创建或更新对应的本地会话。你可以从服务端或本地获取会话列表。**自 SDK v4.25.0 起，默认情况下，本地会话列表不包含聊天室会话。**

发送普通单聊或群聊消息时，可以通过 [设置消息控制项](message_control.html) 关闭会话更新。该消息不会更新会话的最后一条消息、最近更新时间和列表位置。若同时关闭未读计数，且本地尚无对应会话，SDK 不会为该消息创建空会话。

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化，并连接到服务器，详见 [快速开始](quickstart.html)。
- 了解环信即时通讯 IM API 的使用限制，详见 [使用限制](/product/limitation.html)。

## 技术原理

环信即时通讯 IM 支持从服务器和本地获取会话列表，主要方法如下：

- `IEMChatManager#getConversationsFromServerWithCursor:pageSize:completion`：从服务器获取会话列表。
- `IEMChatManager#getConversationsFromDBWithCursor`：分页获取本地会话
- `IEMChatManager#filterConversationsFromDB`：获取本地所有会话或筛选要获取的会话。
- `IEMChatManager#getAllConversations:`：一次性获取本地所有会话。
- `IEMChatManager#cleanConversationsMemoryCache`：清除内存中的会话。

## 从服务器分页获取会话列表

你可以调用 `IEMChatManager#getConversationsFromServerWithCursor:pageSize:completion` 方法从服务端分页获取会话列表，包含单聊和群组聊天会话，不包含聊天室会话。SDK 按照会话活跃时间（会话的最新一条消息的时间戳）的倒序返回会话列表，每个会话对象中包含会话 ID、会话类型、是否为置顶状态、置顶时间（对于未置顶的会话，值为 `0`）以及最新一条消息。从服务端拉取会话列表后会更新本地会话列表。

对于每个终端用户，服务器默认保存最新的 100 条会话。超过此数量限制时，新创建的会话将自动覆盖最早的旧会话。当某个会话中的所有消息记录过期后，该会话即被视为 [空会话](conversation_overview.html#空会话)。默认情况下，从服务端拉取会话列表时不包含空会话。如需要拉取空会话，需在 SDK 初始化时将`EMOptions#loadEmptyConversations` 设置为 `true`。注意，空会话将占用会话拉取名额。若希望拉取会话时不包含空会话，同时避免其占用会话名额，请联系商务开通相关配置。

:::tip
1. **若使用该功能，需 [在环信控制台开通](/product/console/basic_conversation_group_chatroom.html#服务端会话列表)，并将 SDK 升级至 4.0.3。只有开通该功能，你才能使用置顶会话和会话标记功能。** 
2. 建议你在首次下载、卸载后重装应用等本地数据库无数据情况下拉取服务端会话列表。其他情况下，调用 `filterConversationsFromDB`、`getAllConversations:` 或 `getAllConversations` 方法获取本地所有会话即可。
3. 通过 RESTful 接口发送的消息默认不创建或写入会话。若会话中的最新一条消息通过 RESTful 接口发送，获取会话列表时，该会话中的最新一条消息显示为通过非 RESTful 接口发送的最新消息。若要开通 RESTful 接口发送的消息写入会话列表的功能，需在[环信控制台开通](/product/console/basic_conversation_group_chatroom.html#rest-发消息写会话列表)。
:::

示例代码如下：

```objectivec
// pageSize: 每页返回的会话数。取值范围为 [1,50]。
// cursor：查询的开始位置。若传入 `nil` 或 `@""`，SDK 从最新活跃的会话开始获取。
NSString *cursor = @"";
[EMClient.sharedClient.chatManager getConversationsFromServerWithCursor:cursor pageSize:20 completion:^(EMCursorResult<EMConversation *> * _Nullable result, EMError * _Nullable error) {
}];
```

## 从本地获取会话列表

SDK 提供以下方式获取本地会话列表：

- [分页获取本地会话](#分页获取本地会话)
- [获取本地所有或筛选的会话](#获取本地所有或筛选的会话)
- [一次性获取本地所有会话](#一次性获取本地所有会话)

初始化时你可以设置 `EMOptions` 以下会话选项：

| 选项 | 描述 |
| :--------- | :----- |
| `enableChatroomConversation` | 设置获取本地会话列表时是否包含聊天室会话。该配置不控制聊天室会话的创建或存储，也不影响聊天室消息的正常收发。该功能自 SDK 4.25.0 起支持。<br/> - `YES`：本地会话列表中包含聊天室会话。<br/> -（默认）`NO`：本地会话列表中不包含聊天室会话。必须在初始化 SDK 前设置。 |
| `deleteMessagesOnLeaveChatroom` | 设置主动或被动退出聊天室时是否删除该聊天室的本地消息。该配置不决定获取本地会话列表时是否包含聊天室会话。<br/> -（默认）`YES`：删除本地消息。<br/> - `NO`：保留本地消息。 |
| `loadEmptyConversations` | 获取本地会话时是否包含空会话：<br/> - `YES`：返回空会话。<br/> （默认）- `NO`：不包含空会话。 |
 |`autoLoadConversations` | 控制登录成功后是否自动将全部会话加载到内存：<br/> - （默认）`YES`：自动加载全部会话。。<br/> - `NO`：不自动加载全部会话。| 

### 分页获取本地会话

自 SDK 4.25.0 起，你可以调用 `IEMChatManager#getConversationsFromDBWithCursor:pageSize:completion` 方法，从本地数据库分页获取会话列表。SDK 优先返回置顶会话。对于置顶状态相同的会话，SDK 按照最新一条消息的服务器时间戳降序排列；若时间戳也相同，则按照会话 ID 降序排列，比较会话 ID 时不区分大小写。

调用该方法前，需在 SDK 初始化时将 `EMOptions#autoLoadConversations` 设置为 `NO`，关闭本地会话的自动全量加载，默认自动全量加载。否则，SDK 会在登录后将数据库中的全部会话加载到内存，无法发挥分页加载在减少初始加载量和内存占用方面的作用。

示例代码如下：

```objectivec
// 首次查询时，cursor 传 nil 或 @""，表示从第一页开始获取。
NSString *cursor = @"";

// pageSize 表示每页期望返回的会话数量，取值范围为 [1,100]。
NSInteger pageSize = 20;

[EMClient.sharedClient.chatManager getConversationsFromDBWithCursor:cursor
                                                            pageSize:pageSize
                                                          completion:^(EMCursorResult<EMConversation *> * _Nullable result,
                                                                       EMError * _Nullable error) {
    if (error) {
        // cursor 无效时，error.code 为 EMErrorInvalidParam。
        return;
    }

    NSArray<EMConversation *> *conversations = result.list;
    NSString *nextCursor = result.cursor;

    if (nextCursor.length > 0) {
        // 保存 nextCursor，并在获取下一页时将其作为 cursor 参数传入。
    } else {
        // nextCursor 为空字符串，表示当前页为最后一页，无需继续请求。
    }
}];
```


### 获取本地所有或筛选的会话

你可以调用 `IEMChatManager#filterConversationsFromDB` 方法，获取本地所有会话（`filter` 参数为 `nil`）或实现筛选器闭包根据闭包中的会话对象返回对应的 Boolean 值。

:::tip
若使用该功能，需将 SDK 升级至 4.6.0。
:::

```swift
        EMClient.shared().chatManager?.filterConversationsFromDB(cleanMemoryCache: true, filter: { conversation in
               //case1: 判断 ext 中是否含有某个 key 然后返回 `true` or `false`
              //case2: 根据会话类型返回 Boolean 值
              //case3: 根据会话 ID 返回 Boolean 值
              //case4: 是否置顶会话
             //case5: 是否全部消息已读会话
             //case6: 会话中最后一条消息时间戳
        })
 ```

### 一次性获取本地所有会话

- 要一次性获取本地所有会话，你可以调用 `IEMChatManager#getAllConversations:` 方法。SDK 从内存中获取会话，若未从本地数据库中加载过，会先从数据库加载到内存中。获取会话后，SDK 按照会话活跃时间（最新一条消息的时间戳）的倒序返回会话，置顶会话在前，非置顶会话在后，会话列表为 `NSArray<__kindof EMConversation*>*` 结构。

:::tip
若使用该功能，需将 SDK 升级至 4.0.3。
:::

示例代码如下：

```objectivec
NSArray <EMConversation *>*conversations = [EMClient.sharedClient.chatManager getAllConversations:YES];
```

- 你也可以调用 `IEMChatManager#getAllConversations` 方法返回 `NSArray <EMConversation *>` 结构的会话。

**两个 API 与自动加载会话之间的关系**

SDK 初始化时，你可以设置 `EMOptions#autoLoadConversations` 属性，确定用户登录成功后是否将数据库中的会话自动加载到内存。
- `true`：数据库中的所有会话会自动加载到内存。调用 `IEMChatManager#getAllConversations:` 或 `IEMChatManager#getAllConversations` 时，若内存中没有任何缓存的会话，SDK 会首先将数据库中的会话加载到内存，然后返回获取的会话。
- `false`：会话不会自动从数据库加载，只会在内存中查找。调用 `IEMChatManager#getAllConversations:` 或 `IEMChatManager#getAllConversations` 时，若 SDK 内存中没有任何缓存的会话，获取到的会话数为 0，SDK 不会将数据库中的会话加载到内存。而且，这种情况下，调用 `EMConversation#unreadMessagesCount` 方法获取到的未读消息数也为 0。这种情况下，若需要通过这三个 API 获取所有会话及未读数，需要先调用 `IEMChatManager#filterConversationsFromDB(cleanMemoryCache:filter:)` 方法将数据库中的会话加载到内存，然后遍历数组根据会话的未读消息数进行叠加计算。

:::tip
若使用自动加载会话功能，需将 SDK 升级至 4.6.0。
:::

### 清除内存中的会话

你可以调用 `cleanConversationsMemoryCache` 方法，清除本地内存中的所有会话，从而释放内存。

```swift
EMClient.shared().chatManager?.cleanConversationsMemoryCache()
```

### 降低会话占用内存的实例

对于用户存在很多会话的场景，若在运行过程中降低会话对内存的占用，可采取以下步骤：

1. 关闭自动加载会话开关：SDK 初始化时，将 `EMOptions#autoLoadConversations` 设置为 `false`。
2. 获取会话前清空内存中的会话：调用 `filterConversationsFromDB` 获取过滤的会话时，将 `cleanMemoryCache` 参数传 `true`。
3. 监控到内存较高时（开发者自己实现）释放内存: 调用 `cleanConversationsMemoryCache` 方法清空内存中的会话，释放内存。

```swift
//step 1：SDK 初始化时，关闭自动加载会话开关。
option.autoLoadConversations = false

//step 2：需要使用会话时，使用 filterConversationsFromDB 过滤后获取到会话，EMClient.shared().chatManager?.filterConversationsFromDB(cleanMemoryCache: true, filter: { conversation in
               //case1: 判断 ext 中是否含有某个 key 然后返回 `true` or `false`
              //case2: 根据会话类型返回 Boolean 值
              //case3: 根据会话 ID 返回 Boolean 值
              //case4: 是否置顶会话
             //case5: 是否全部消息已读会话
             //case6: 会话中最后一条消息时间戳
        // })
//step 3：当监控到内存较高时（该逻辑开发者自己去实现），调用以下方法释放内存。
EMClient.shared().chatManager?.cleanConversationsMemoryCache()

```
