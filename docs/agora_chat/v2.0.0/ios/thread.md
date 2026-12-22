# 管理消息话题

## 功能说明

消息话题是群组成员的子集，是支持多人沟通的 Agora Chat 系统。

本文介绍如何使用 Agora Chat iOS SDK 在实时互动 app 中创建和管理消息话题，并实现消息话题相关功能。

## 前提条件

开始前，请确保满足以下条件：

- 完成 iOS SDK 初始化，详见 [快速开始](quickstart.html)。
- 了解 Agora Chat API 的 [使用限制](limitation.html)。
- 了解消息话题和消息话题成员数量限制，详见 [使用限制](limitation.html)。

本节介绍如何使用 Agora Chat SDK 提供的 API 实现上述功能。

:::tip
The thread feature is supported by all types of [Pricing Plans](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and is enabled by default once you have enabled Chat in [Agora Console](https://console.agora.io/).
:::

## 创建消息话题

所有群成员均可以调用 `createChatThread` 方法，基于一条群组消息新建消息话题。

单设备登录时，消息话题所属群组的所有成员均会收到 `onChatThreadCreate` 回调；多设备登录时，其他设备会同时收到 `multiDevicesChatThreadEventDidReceive` 回调，回调事件为 `AgoraChatMultiDevicesEventChatThreadCreate`。

示例代码如下：

```objectivec
// threadName：消息话题名称，长度不超过 64 个字符
// messageId：消息 ID，基于该消息创建消息话题
// parentId：群组 ID
// 异步方法
[[AgoraChatClient sharedClient].threadManager createChatThread:self.threadName messageId:self.message.message.messageId parentId:self.message.message.to completion:^(AgoraChatThread *thread, AgoraChatError *aError) {
    if (!aError) {

    } else {

    }
}];
```

## 解散消息话题

仅消息话题所在群组的群主和群管理员可以调用 `destroyChatThread` 方法解散消息话题。

单设备登录时，消息话题所属群组的所有成员均会收到 `onChatThreadDestroy` 回调；多设备登录时，其他设备会同时收到 `multiDevicesChatThreadEventDidReceive` 回调，回调事件为 `AgoraChatMultiDevicesEventChatThreadDestroy`。

:::tip
解散消息话题后，将删除本地数据库及内存中的群相关信息及群会话，谨慎操作。
:::

示例代码如下：

```objectivec
// 异步方法
    [AgoraChatClient.sharedClient.threadManager destroyChatThread:self.conversationId completion:^(AgoraChatError *aError) {
        if (!aError) {

        } else {

        }
    }];
```

## 加入消息话题

消息话题所在群组的所有成员均可以调用 `joinChatThread` 加入该群组中的消息话题。

加入消息话题的具体步骤如下：

1. 收到 `onChatThreadCreate` 回调或 `onChatThreadUpdate` 回调，或调用 `getChatThreadsFromServerWithParentId:cursor:pageSize:completion:` 方法从服务器获取指定群组的消息话题列表，从中获取到想要加入的消息话题 ID。
2. 调用 `joinChatThread` 传入消息话题 ID 加入对应消息话题。

多设备登录时，其他设备会同时收到 `multiDevicesChatThreadEventDidReceive` 回调，回调事件为 `AgoraChatMultiDevicesEventChatThreadJoin`。

以下示例中，`message` 是已关联消息话题的群消息（`AgoraChatMessage`）。你可以从 `message.chatThread` 获取话题 ID。该属性可能为 `nil`，请先检查话题 ID 是否有效。

```objectivec
NSString *threadId = message.chatThread.threadId;
if (threadId.length == 0) {
    return;
}

[AgoraChatClient.sharedClient.threadManager joinChatThread:threadId completion:^(AgoraChatThread *thread, AgoraChatError *aError) {
    if (!aError || aError.code == AgoraChatErrorUserAlreadyExist) {
        // 已加入消息话题。
    } else {
        NSLog(@"加入消息话题失败：%@", aError.errorDescription);
    }
}];
```

## 退出消息话题

### 主动退出

消息话题成员均可以调用 `leaveChatThread` 方法主动退出消息话题。退出消息话题后，该成员将不会再收到消息话题中的消息。

多设备登录时，其他设备会同时收到 `multiDevicesChatThreadEventDidReceive` 回调，回调事件为 `AgoraChatMultiDevicesEventChatThreadLeave`。

示例代码如下：

```objectivec
// 异步方法
[AgoraChatClient.sharedClient.threadManager leaveChatThread:self.conversationId completion:^(AgoraChatError *aError) {
    if (!aError) {

    } else {

    }
}];
```

### 被移出消息话题

仅群主和群管理员可以调用 `removeMemberFromChatThread` 方法将指定成员 (群管理员或普通成员) 踢出消息话题，被踢出消息话题的成员将不再接收到消息话题中的消息。

被踢出消息话题的成员会收到 `onUserKickOutOfChatThread` 回调。多设备登录时，执行踢人操作的成员的其他设备会同时收到 `multiDevicesChatThreadEventDidReceive` 回调，回调事件为 `AgoraChatMultiDevicesEventChatThreadKick`。

示例代码如下：

```objectivec
// chatThreadId：消息话题 ID
// member：消息话题成员的用户 ID
// 异步方法
[AgoraChatClient.sharedClient.threadManager removeMemberFromChatThread:member threadId:self.threadId completion:^(AgoraChatError *aError) {
    if (!aError) {

    } else {

    }
}];
```

## 修改消息话题名称

仅群主和群管理员以及消息话题的创建者可以调用 `updateChatThreadName` 方法修改消息话题名称。

单设备登录时，消息话题所属群组的所有成员会收到 `onChatThreadUpdate` 回调；多设备登录时，其他设备会同时收到 `multiDevicesChatThreadEventDidReceive` 回调，回调事件为 `AgoraChatMultiDevicesEventChatThreadUpdate`。

示例代码如下：

```objectivec
// threadId：消息话题 ID
// ThreadName：修改后的消息话题名称（不超过 64 个字符）
// 异步方法
[AgoraChatClient.sharedClient.threadManager updateChatThreadName:self.threadNameField.text threadId:self.threadId completion:^(AgoraChatError *aError) {
    if (!aError) {

    } else {

    }
}];
```

## 获取消息话题详情

消息话题所在群的所有成员均可以调用 `getChatThreadFromSever:completion:` 从服务器获取消息话题详情。

示例代码如下：

```objectivec
// threadId：消息话题 ID
// 异步方法
[AgoraChatClient.sharedClient.threadManager getChatThreadFromSever:self.currentConversation.conversationId completion:^(AgoraChatThread *thread, AgoraChatError *aError) {
    if (!aError) {

    } else {

    }
}];
```

## 获取消息话题成员列表

消息话题所属群组的所有成员均可以调用 `getChatThreadMemberListFromServerWithId` 方法从服务器分页获取消息话题成员列表。

```objectivec
// threadId：消息话题 ID
// pageSize：单次请求返回的成员数，取值范围为 [1,50]
// cursor：开始获取数据的游标位置，首次调用方法时传 `nil` 或空字符串
// 异步方法
[[AgoraChatClient sharedClient].threadManager getChatThreadMemberListFromServerWithId:self.threadId cursor:aCursor pageSize:pageSize completion:^(AgoraChatCursorResult *aResult, AgoraChatError *aError) {
    if (!aError) { self.cursor = aResult; }
}];
```

## 获取消息话题列表

1. 用户可以调用 `getJoinedChatThreadsFromServer` 方法从服务器分页获取自己加入和创建的消息话题列表：

```objectivec
// limit：单次请求返回的消息话题数，取值范围为 [1,50]
// cursor：开始获取数据的游标位置，首次调用方法时传 `nil` 或空字符串
// 异步方法
[AgoraChatClient.sharedClient.threadManager getJoinedChatThreadsFromServerWithCursor:@"" pageSize:20 completion:^(AgoraChatCursorResult * _Nonnull result, AgoraChatError * _Nonnull aError) {

}];
```

2. 用户可以调用 `getJoinedChatThreadsFromServer` 方法从服务器分页获取指定群组中自己加入和创建的消息话题列表：

```objectivec
// parentId：群组 ID
// pageSize：单次请求返回的消息话题数，取值范围为 [1,50]
// cursor：开始获取数据的游标位置，首次调用方法时传 `nil` 或空字符串
// 异步方法
[AgoraChatClient.sharedClient.threadManager getJoinedChatThreadsFromServerWithParentId:self.group.groupId cursor:self.cursor ? self.cursor.cursor:@"" pageSize:20 completion:^(AgoraChatCursorResult * _Nonnull result, AgoraChatError * _Nonnull aError) {
    if (!aError) {

    }
}];
```

3. 用户还可以调用 `getChatThreadsFromServer` 方法从服务器分页获取指定群组的消息话题列表：

```objectivec
// parentId: 群组 ID
// pageSize: 单次请求返回的消息话题数，取值范围为 [1,50]
// cursor: 开始获取数据的游标位置，首次调用方法时传 `nil` 或空字符串
// 异步方法
[[AgoraChatClient sharedClient].threadManager getChatThreadsFromServerWithParentId:self.group.groupId cursor:self.cursor ? self.cursor.cursor:@"" pageSize:20 completion:^(AgoraChatCursorResult *result, AgoraChatError *aError) {
    if (!aError) {

    }
}];
```

## 批量获取消息话题中的最新消息

用户可以调用 `getLastMessageFromSeverWithChatThreads` 方法从服务器批量获取消息话题中的最新一条消息。

示例代码如下：

```objectivec
// threadIds：要查询的消息话题 ID 列表，每次最多可传入 20 个消息话题 ID
// 异步方法
[[AgoraChatClient sharedClient].threadManager getLastMessageFromSeverWithChatThreads:ids completion:^(NSDictionary<NSString *,AgoraChatMessage *> * _Nonnull messageMap, AgoraChatError * _Nonnull aError) {
    if (!aError) {

    }
}];
```

## 监听消息话题事件

`IAgoraChatThreadManager` 类中提供消息话题事件的监听接口。开发者可以通过设置此监听，获取消息话题中的事件，并做出相应处理。如果不再使用该监听，需要移除，防止出现内存泄漏。

示例代码如下：

```objectivec
AgoraChatThreadManagerDelegate

// 消息话题创建。消息话题所属群组的所有成员收到该事件。
- (void)onChatThreadCreate:(AgoraChatThreadEvent *)event;

// 消息话题名称修改、消息话题中新增或撤回消息。消息话题所属群组的所有成员会收到该事件。
- (void)onChatThreadUpdate:(AgoraChatThreadEvent *)event;

// 消息话题解散。消息话题所属群组的所有成员会收到该事件。
- (void)onChatThreadDestroy:(AgoraChatThreadEvent *)event;

// 消息话题成员被移除。被踢出消息话题的成员收到该事件。
- (void)onUserKickOutOfChatThread:(AgoraChatThreadEvent *)event;

// 注册监听
[[AgoraChatClient sharedClient].threadManager addDelegate:self delegateQueue:nil];
// 移除监听
[[AgoraChatClient sharedClient].threadManager removeDelegate:self];
```

## 接口列表

| API 名称 | 所属模块/类型 | 说明 |
| :--- | :--- | :--- |
| [`createChatThread`](#创建消息话题) | `IAgoraChatThreadManager` | 基于群组中的一条消息创建消息话题。 |
| [`destroyChatThread`](#解散消息话题) | `IAgoraChatThreadManager` | 解散指定消息话题。 |
| [`joinChatThread`](#加入消息话题) | `IAgoraChatThreadManager` | 加入指定消息话题。 |
| [`leaveChatThread`](#主动退出) | `IAgoraChatThreadManager` | 主动退出指定消息话题。 |
| [`removeMemberFromChatThread`](#被移出消息话题) | `IAgoraChatThreadManager` | 将指定成员移出消息话题。 |
| [`updateChatThreadName`](#修改消息话题名称) | `IAgoraChatThreadManager` | 修改消息话题名称。 |
| [`getChatThreadFromSever`](#获取消息话题详情) | `IAgoraChatThreadManager` | 从服务器获取消息话题详情。 |
| [`getChatThreadMemberListFromServerWithId`](#获取消息话题成员列表) | `IAgoraChatThreadManager` | 分页获取消息话题成员列表。 |
| [`getJoinedChatThreadsFromServerWithCursor`](#获取消息话题列表) | `IAgoraChatThreadManager` | 分页获取当前用户已加入或创建的消息话题。 |
| [`getChatThreadsFromServerWithParentId`](#获取消息话题列表) | `IAgoraChatThreadManager` | 分页获取指定群组的消息话题。 |
| [`getLastMessageFromSeverWithChatThreads`](#批量获取消息话题中的最新消息) | `IAgoraChatThreadManager` | 批量获取消息话题的最新一条消息。 |
