# 多设备登录

## 功能说明

By default, Agora Chat supports logging in to the same account from up to 4 mobile devices, 4 web devices, and 4 desktop devices at the same time. You can increase the limit for each device type to up to 10 in [Agora Console](https://console.agora.io/). On the **RTC Services** page, click **Open Chat Console** on the **Chat** card, click **Multi-Device**, select the limits for **Mobile devices**, **Web devices**, and **Desktop devices**, then click **Save**.

iOS SDK 在登录时会将设备相关信息同步到服务器。服务器根据多端多设备策略维护当前账号的在线设备状态。当同一账号在其他设备上执行好友、群组、消息话题、会话或单向删除服务端历史消息等操作时，当前设备可通过 `addMultiDevicesDelegate` 注册的 `AgoraChatMultiDevicesDelegate` 接收相应事件。

多端多设备登录场景下，iOS SDK 支持以下功能：

 - 接收当前账号其他设备触发的多设备事件。
 - 同步好友、群组、消息话题、会话以及单向删除服务端历史消息等操作。
 - 获取当前用户的其他已登录设备的登录 ID 列表。
 - 获取指定账号的在线登录设备列表。
 - 设置登录设备的名称和扩展信息。
 - 将指定账号从单个或所有设备踢下线。

![img](/images/common/multidevice_device_count.png)

## 互踢策略

单端和多端登录场景下的互踢策略如下表所示：

| 单端/多端登录 | 互踢策略 |
| :---: | :--- |
| **单端登录** | 新登录的设备会将当前在线设备踢下线。 |
| **多端登录** | 若一端的登录设备数量达到上限，最新登录的设备会将该端最早登录的设备踢下线。<br><br>Agora Chat 仅支持同端互踢，不支持各端之间互踢。 |

## 前提条件

开始前，请确保满足以下条件：

 - 完成 iOS SDK 初始化并登录，详见 [快速开始](quickstart.html)。

## 获取当前用户的其他登录设备的登录 ID 列表

调用 `getSelfIdsOnOtherPlatformWithCompletion` 异步获取当前账号在其他平台（Windows 或 Web）上的登录 ID 列表，然后选择目标登录 ID 作为消息接收方向指定设备发送消息。该登录 ID 可以作为单聊消息的接收方使用，使用方式与好友用户 ID 类似。

该接口适用于多设备登录场景，用于查询当前账号在其他设备上的登录状态。返回结果中会自动排除当前设备，通常可用于展示已登录设备列表、识别异常登录、进行多端登录提醒，或配合服务端接口对指定设备执行下线等管理操作。

```objectivec
[[AgoraChatClient sharedClient].contactManager getSelfIdsOnOtherPlatformWithCompletion:^(NSArray<NSString *> *loginIds, AgoraChatError *error) {
    if (!error) {
        NSString *loginId = loginIds.firstObject;
        // loginId 可作为单聊消息的接收方。
    } else {
        // 获取失败。
    }
}];
```

每项登录 ID 均采用 `userId/resource` 格式：

- `userId`：当前用户的用户 ID。
- `resource`：已登录设备对应的资源标识，用于区分该用户的具体登录设备。

## 获取指定账号的在线登录设备列表

调用 `getLoggedInDevicesFromServerWithUserId`，传入用户 ID 和有效 Token，从服务器异步获取指定账号的在线登录设备列表。

```objectivec
[[AgoraChatClient sharedClient] getLoggedInDevicesFromServerWithUserId:userId
                                                          token:token
                                                     completion:^(NSArray<AgoraChatDeviceConfig *> *devices, AgoraChatError *error) {
    if (!error) {
        for (AgoraChatDeviceConfig *device in devices) {
            NSString *resource = device.resource;
            NSString *deviceUUID = device.deviceUUID;
            NSString *deviceName = device.deviceName;
            // 使用 resource、deviceUUID 和 deviceName 展示或管理设备。
        }
    } else {
        // 获取失败。
    }
}];
```

该接口返回的 `AgoraChatDeviceConfig` 字段如下：

| 字段 | 类型 | 说明 |
| :--- | :--- | :--- |
| `resource` | `NSString *` | 登录设备的资源标识，用于指定目标设备。 |
| `deviceUUID` | `NSString *` | 登录设备的 UUID。 |
| `deviceName` | `NSString *` | 登录设备名称；未设置自定义名称时，通常为设备型号。 |

## 设置登录设备的名称

Agora Chat 支持自定义设置设备名称，这样在多设备场景下，若有设备被踢下线，被踢设备可明确是被哪个设备挤下线。

初始化 SDK 时，你可以调用 `AgoraChatOptions#customDeviceName` 设置当前设备的自定义名称。设置设备名称后，若登录设备时因达到了登录设备数量限制而导致在已登录的设备上强制退出时，被踢设备收到的 `userAccountDidLoginFromOtherDeviceWithInfo` 回调里会包含导致该设备被踢下线的自定义设备名称。

```objectivec
AgoraChatOptions *options = [AgoraChatOptions optionsWithAppId:@"your-app-id"];
options.customDeviceName = @"Alice 的 iPad";

// 使用 options 初始化 SDK 后，再通过异步 Token 登录接口登录。
```

## 设置登录设备的扩展信息

Agora Chat 支持为登录设备设置自定义扩展信息。在多设备登录场景下，该功能可用于传递当前登录设备的附加标识信息，便于业务侧进行设备识别和管理，例如，若有设备被踢下线，被踢设备能获得该设备的自定义扩展信息。

初始化 SDK 时，可通过 `AgoraChatOptions#loginExtensionInfo` 属性设置设备扩展信息。设置后，多设备场景下，登录该设备后，若因达到了登录设备数量限制而导致当前登录设备被踢下线（`206` 错误，`AgoraChatErrorUserLoginOnAnotherDevice`），被踢设备收到的 `userAccountDidLoginFromOtherDeviceWithInfo` 回调的 `AgoraChatLoginExtensionInfo` 参数中包含新登录设备的设备名称 `deviceName` 和扩展信息 `extensionInfo`。

:::tip
登录成功后才会将该设置发送到服务器。
:::

```objectivec
AgoraChatOptions *options = [AgoraChatOptions optionsWithAppId:@"your-app-id"];
options.loginExtensionInfo = @"{\"source\":\"iPad\"}";

// 使用 options 初始化 SDK 后，再通过异步 Token 登录接口登录。

- (void)userAccountDidLoginFromOtherDeviceWithInfo:(AgoraChatLoginExtensionInfo *)info {
    NSString *deviceName = info.deviceName;
    NSString *extensionInfo = info.extensionInfo;
    // 根据新登录设备信息提示当前用户。
}
```

## 强制指定账号从单个设备下线

调用 `kickDeviceWithUserId` 可将指定账号从单个设备踢下线。你需要首先调用 `getLoggedInDevicesFromServerWithUserId` 获取目标设备的 `resource`，再传入该资源标识。

:::tip
不登录也可以使用该接口。
:::

```objectivec
[[AgoraChatClient sharedClient] getLoggedInDevicesFromServerWithUserId:userId
                                                          token:token
                                                     completion:^(NSArray<AgoraChatDeviceConfig *> *devices, AgoraChatError *error) {
    if (error || devices.count == 0) {
        return;
    }

    NSString *resource = devices.firstObject.resource;
    [[AgoraChatClient sharedClient] kickDeviceWithUserId:userId
                                             token:token
                                          resource:resource
                                        completion:^(AgoraChatError *kickError) {
        if (!kickError) {
            // 踢出指定设备成功。
        } else {
            // 踢出失败。
        }
    }];
}];
```

## 强制指定账号从所有设备下线

调用 `kickAllDevicesWithUserId` 可将指定账号从所有设备踢下线。

:::tip
不登录也可以使用该接口。
:::

```objectivec
[[AgoraChatClient sharedClient] kickAllDevicesWithUserId:userId
                                             token:token
                                        completion:^(AgoraChatError *error) {
    if (!error) {
        // 踢出所有设备成功。
    } else {
        // 踢出失败。
    }
}];
```

## 监听多设备事件

例如，账号 A 同时在设备 A 和 B 上登录，账号 A 在设备 A 上进行操作，设备 B 会收到这些操作对应的通知。

实现 `AgoraChatMultiDevicesDelegate` 并调用 `addMultiDevicesDelegate` 注册监听。无需监听时调用 `removeMultiDevicesDelegate` 移除。

:::tip
多端多设备场景下，不提供聊天室操作相关的多设备事件；聊天室仅支持消息收发同步。
:::

```objectivec
@interface MultiDeviceObserver () <AgoraChatMultiDevicesDelegate>
@end

@implementation MultiDeviceObserver

- (void)startObserveMultiDeviceEvents {
    [[AgoraChatClient sharedClient] addMultiDevicesDelegate:self delegateQueue:nil];
}

- (void)stopObserveMultiDeviceEvents {
    [[AgoraChatClient sharedClient] removeMultiDevicesDelegate:self];
}

- (void)multiDevicesContactEventDidReceive:(AgoraChatMultiDevicesEvent)event
                                  username:(NSString *)username
                                       ext:(NSString *)ext {
    // 处理 AgoraChatMultiDevicesEventContactRemove、ContactAccept、ContactDecline、ContactBan 或 ContactAllow。
}

- (void)multiDevicesGroupEventDidReceive:(AgoraChatMultiDevicesEvent)event
                                 groupId:(NSString *)groupId
                                     ext:(id)ext {
    // 处理群组创建、解散、加群、退群、邀请、禁言等事件。
    // 同一账号在其他设备更新群组信息时，此回调收到 AgoraChatMultiDevicesEventGroupUpdate（事件码 34）。
    // groupId 为群组 ID，可调用 getGroupSpecificationFromServerWithId:completion: 获取最新详情并刷新界面。
    // 群组详情变更通知通过 AgoraChatGroupManagerDelegate 的 groupSpecificationDidUpdate: 接收。
}

- (void)multiDevicesChatThreadEventDidReceive:(AgoraChatMultiDevicesEvent)event
                                      threadId:(NSString *)threadId
                                           ext:(id)ext {
    // 处理 AgoraChatMultiDevicesEventChatThreadCreate、Destroy、Join、Leave、Update 或 Kick。
}

- (void)multiDevicesConversationEvent:(AgoraChatMultiDevicesEvent)event
                        conversationId:(NSString *)conversationId
                      conversationType:(AgoraChatConversationType)conversationType {
    // 处理会话置顶、取消置顶、删除、标记、免打扰及未读数清零等事件。
    // 收到会话事件后，按业务需要刷新本地会话数据。
}

- (void)multiDevicesMessageBeRemoved:(NSString *)conversationId deviceId:(NSString *)deviceId {
    // 当前用户在其他设备上单向删除了服务端某个会话的历史消息。
}

@end
```

多设备清除未读数事件使用以下枚举值：

 - `AgoraChatMultiDevicesEventConversationUnreadMessageCountCleared`（65）：其他设备清除了指定会话的未读数。
 - `AgoraChatMultiDevicesEventAllConversationUnreadMessageCountCleared`（66）：其他设备清除了全部会话的未读数。

## 典型示例

当 PC 端和移动端登录同一个账号时，移动端可以异步获取 PC 端的登录 ID，并向该登录 ID 发送单聊消息：

```objectivec
[[AgoraChatClient sharedClient].contactManager getSelfIdsOnOtherPlatformWithCompletion:^(NSArray<NSString *> *loginIds, AgoraChatError *error) {
    if (error || loginIds.count == 0) {
        return;
    }

    NSString *to = loginIds.firstObject;
    AgoraChatTextMessageBody *body = [[AgoraChatTextMessageBody alloc] initWithText:@"Hello World"];
    AgoraChatMessage *message = [[AgoraChatMessage alloc] initWithConversationID:to body:body ext:nil];
    message.chatType = AgoraChatTypeChat;

    [[AgoraChatClient sharedClient].chatManager sendMessage:message progress:nil completion:^(AgoraChatMessage *message, AgoraChatError *sendError) {
        // 根据 sendError 处理发送结果。
    }];
}];
```

## 接口列表

| API 名称 | 所属模块/类型 | 说明 |
| :--- | :--- | :--- |
| [`getSelfIdsOnOtherPlatformWithCompletion`](#获取当前用户的其他登录设备的登录-id-列表) | `IAgoraChatContactManager` | 异步获取当前用户在其他平台的登录 ID 列表。 |
| [`getLoggedInDevicesFromServerWithUserId`](#获取指定账号的在线登录设备列表) | `AgoraChatClient` | 使用用户 ID 和 Token 异步获取指定账号的在线设备列表。 |
| [`customDeviceName`](#设置登录设备的名称) | `AgoraChatOptions` | 设置当前登录设备的名称。 |
| [`loginExtensionInfo`](#设置登录设备的扩展信息) | `AgoraChatOptions` | 设置当前登录设备的扩展信息。 |
| [`kickDeviceWithUserId`](#强制指定账号从单个设备下线) | `AgoraChatClient` | 异步将指定账号从指定设备踢下线。 |
| [`kickAllDevicesWithUserId`](#强制指定账号从所有设备下线) | `AgoraChatClient` | 异步将指定账号从所有设备踢下线。 |
| [`resource`](#获取指定账号的在线登录设备列表) / [`deviceUUID`](#获取指定账号的在线登录设备列表) / [`deviceName`](#获取指定账号的在线登录设备列表) | `AgoraChatDeviceConfig` | 获取登录设备的资源标识、UUID 和名称。 |
| [`deviceName`](#设置登录设备的扩展信息) / [`extensionInfo`](#设置登录设备的扩展信息) | `AgoraChatLoginExtensionInfo` | 获取导致当前设备下线的新设备名称和扩展信息。 |
