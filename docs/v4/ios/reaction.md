# 消息表情回复 Reaction iOS

<Toc />

环信即时通讯 IM 提供消息表情回复（下文统称 “Reaction”）功能。用户可以在单聊和群聊中对消息添加、删除表情。表情可以直观地表达情绪，利用 Reaction 可以提升用户的使用体验。同时在群组中，利用 Reaction 可以发起投票，根据不同表情的追加数量来确认投票。

:::tip
1. **开通方式**：要使用 Reaction 功能，需在 [环信控制台](https://console.easemob.com/user/login) 开通。具体操作步骤详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。
2. **适用范围**：目前 Reaction 仅适用于单聊和群组。聊天室暂不支持 Reaction 功能。
3. **使用限制**：关于 Reaction 的详细使用限制，详见 [产品使用限制](limitation.html) 文档。
:::

## 技术原理

SDK 支持你通过调用 API 在项目中实现如下功能：

- `addReaction` 在消息上添加 Reaction；
- `removeReaction` 删除消息的 Reaction；
- `getReactionList` 获取消息的 Reaction 列表；
- `getReactionDetail` 获取 Reaction 详情；
- `getReactionDetailBatch` 批量查询 Reaction 的添加用户；
- `EMChatMessage.reactionList` 从 `EMChatMessage` 对象获取 Reaction 列表。

Reaction 场景示例如下：

![img](/images/ios/reactions.png)

分别展示如何添加 Reaction，群聊中 Reaction 的效果，以及查看 Reaction 列表。

## 前提条件

开始前，请确保满足以下条件：

1. 完成 `HyphenateChat 3.9.2.1 或以上版本` SDK 初始化，详见 [快速开始](quickstart.html)。
2. 了解环信即时通讯 IM API 的 [使用限制](/product/limitation.html)。
3. 已在 [环信控制台](https://console.easemob.com/user/login) 开通 Reaction 功能。

## 实现方法

### 在消息上添加 Reaction

调用 `addReaction` 在消息上添加 Reaction。对于单聊会话，对端用户会收到 `messageReactionDidChange` 事件，而群聊会话中，除操作者之外的其他群组成员均会收到该事件。该事件中的信息包括会话 ID、消息 ID，该消息的 Reaction 列表、Reaction 操作列表（列明添加者的用户 ID、添加的 Reaction 的 ID 以及明确该操作为添加操作）。
 
 对于同一条 Reaction，一个用户只能添加一次，重复添加会报错误 1301。

示例代码如下：

```objectivec
// 添加 Reaction。异步方法
[EMClient.sharedClient.chatManager addReaction:@"reaction" toMessage:@"messageId" completion:^(EMError * _Nullable error) {
	refreshBlock(error, changeSelectedStateHandle);
}];

// 监听 Reaction 更新。
- (void)messageReactionDidChange:(NSArray<EMMessageReactionChange *> *)changes
{

}
```

### 删除消息的 Reaction

调用 `removeReaction` 删除消息的 Reaction。对于单聊会话，对端用户会收到 `messageReactionDidChange` 事件，而群聊会话中，除操作者之外的其他群组成员均会收到该事件。该事件中的信息包括会话 ID、消息 ID，该消息的 Reaction 列表和 Reaction 操作列表（列明删除者的用户 ID、删除的 Reaction 的 ID 以及明确该操作为删除操作）。

示例代码如下：

```objectivec
// 删除 Reaction。异步方法
[EMClient.sharedClient.chatManager removeReaction:@"reaction" fromMessage:@"messageId" completion:^(EMError * _Nullable error) {
	refreshBlock(error, changeSelectedStateHandle);
}];

// 监听 Reaction 更新。
- (void)messageReactionDidChange:(NSArray<EMMessageReactionChange *> *)changes
{

}
```

### 获取消息的 Reaction 列表

调用 `getReactionList` 方法可以从服务器获取多条指定消息的 Reaction 概览列表。每条 Reaction 概览包含表情标识、添加该表情的用户总数以及最早添加该表情的三个用户的用户 ID。示例代码如下：

```objectivec
// 异步方法
[EMClient.sharedClient.chatManager getReactionList:@[@"messageId1", @"messageId2"] groupId:@"groupId" chatType:EMChatTypeGroupChat completion:^(NSDictionary<NSString *, NSArray<EMMessageReaction *> *> *result, EMError *error) {

}];
```

### 获取 Reaction 详情

调用 `getReactionDetail` 方法可以从服务器分页获取指定 Reaction 的详情，包括表情标识、添加该表情的用户总数以及添加该表情的用户 ID 列表。你可以通过分页查询获取完整的用户 ID 列表。示例代码如下：

```objectivec
// 异步方法
[EMClient.sharedClient.chatManager getReactionDetail:@"messageId" reaction:@"reaction" cursor:nil pageSize:30 completion:^(EMMessageReaction *result, NSString * _Nullable cursor, EMError *error) {

}];
```

### 批量查询 Reaction 的添加用户

使用环信即时通讯 IM iOS SDK 4.27.0 或以上版本时，你可以调用 `getReactionDetailBatch:limit:completion:`，一次获取指定单聊或群聊消息下每种表情对应的用户 ID 列表。例如，打开消息的表情面板时，你可以展示每种表情的添加人数和添加者的头像，并高亮当前用户已添加的表情。

每次只能查询一条消息，不支持查询聊天室和消息话题中的消息。

通过 `EMClient.sharedClient.chatManager` 调用该方法时，按下表设置参数。

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `messageId` | `NSString *` | 是 | 单条消息的服务端 ID，不能为空。 |
| `limit` | `NSInteger` | 是 | 每种表情最多返回的用户数，取值为 [1,50] 内的整数。无默认值。 |
| `completion` | Block | 是 | 在主线程执行的回调，接收 `NSArray<EMMessageReaction *> *` 和 `EMError *`。查询失败时，结果数组为 `nil`。 |

以下示例将 `limit` 设为 `2`，每种表情最多返回 2 个用户的 ID，最早添加该表情的用户排在首位。调用前请确认 `chatManager` 不为 `nil`，否则无法收到回调。

```objectivec
NSInteger limit = 2;
[EMClient.sharedClient.chatManager getReactionDetailBatch:messageId
                                                  limit:limit
                                             completion:^(NSArray<EMMessageReaction *> *reactions, EMError *error) {
    if (error) {
        // 根据 error.code 和 error.errorDescription 排查查询失败的原因。
        return;
    }
    if (reactions.count == 0) {
        // 该消息没有表情回复。
        return;
    }
    for (EMMessageReaction *item in reactions) {
        NSString *reaction = item.reaction;
        NSUInteger userCount = item.count;
        NSArray<NSString *> *userIds = item.userList;
        BOOL addedBySelf = item.isAddedBySelf;
        // 在主线程更新该表情的显示内容。
    }
}];
```

查询成功后，SDK 在主线程通过 `completion` 返回 `EMMessageReaction` 对象数组，每个对象对应一种表情。若消息没有表情回复，则返回空数组。

`EMMessageReaction` 对象的属性如下。

| 属性 | 描述 |
| :--- | :--- |
| `reaction` | 表情标识，例如 `clap`。由于各表情的返回顺序不固定，请根据 `reaction` 匹配查询结果。 |
| `count` | 添加该表情的用户总数，不受 `limit` 限制。 |
| `userList` | 添加该表情的用户 ID 列表，按添加时间正序排列，最多返回 `limit` 个用户的 ID。 |
| `isAddedBySelf` | 当前登录用户是否已添加该表情。`true` 表示已添加，`false` 表示未添加。如果当前用户添加表情的时间较晚，其用户 ID 可能不在返回的列表中，但此时该值仍为 `true`。 |

:::tip
- 例如，用户 A、B、C、D、E 依次添加了同一种表情。若 `limit` 设为 `2`，则 `count` 为 `5`，`userList` 仅包含最早添加该表情的用户 A 和 B 的 ID。
- 批量查询不支持分页。需要查询某种表情的完整用户 ID 列表时，请调用 `getReactionDetail:reaction:cursor:pageSize:completion:` 分页获取，详见 [获取 Reaction 详情](#获取-reaction-详情)。
:::

#### 常见错误与排查

若查询失败，可根据 `EMError` 的 `code` 和 `errorDescription` 排查。其他错误码详见 [错误码](error.html)。

| 错误码 | 可能原因 | 处理建议 |
| :--- | :--- | :--- |
| 110（`EMErrorInvalidParam`） | 消息 ID 为空或 `limit` 超出范围。 | 确认消息已发送成功或已从服务器同步，并将 `limit` 设为 1～50 的整数。 |
| 505（`EMErrorServiceNotEnable`） | 应用未开通 Reaction 功能。 | 在环信控制台检查应用的消息表情回复功能是否已开通。具体操作步骤详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。 |
| 1300（`EMErrorReactionReachLimit`） | 该消息的 Reaction 数量已达上限。 | 核对错误描述和应用的 Reaction 数量限制。调整 `limit` 只会改变返回的用户数。每条消息默认最多支持添加 20 个 Reaction。如需提升此上限，请联系环信商务。 |
