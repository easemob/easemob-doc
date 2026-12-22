# 初始化

初始化是使用 SDK 的必要步骤，必须在调用其他 SDK 接口前完成。

`AgoraChatClient` 是单例。**同一进程内多次调用初始化接口时，只有第一次初始化及其配置生效。** 因此，请先集中完成 `AgoraChatOptions` 配置，再初始化 SDK。

:::tip
请在应用主进程中初始化 SDK。初始化成功后，再注册监听并执行登录等操作。
:::

## 前提条件

已注册有效的 Agora Chat 开发者账号并创建项目，获取项目的 App ID。详见 [Agora Console](https://console.agora.io/)。

## 初始化 SDK

从 Agora Console 获取项目的 App ID，并在创建 `AgoraChatOptions` 前检查 App ID 是否为空。按业务需要设置选项后，调用 `AgoraChatClient.initializeSDK(with:)` 初始化 SDK。

```swift
let appId = "your-app-id" // 替换为项目的 App ID。
if appId.trimmingCharacters(in: .whitespacesAndNewlines).isEmpty {
    print("请填写项目的 App ID。")
} else {
    let options = AgoraChatOptions(appId: appId)
    options.enableConsoleLog = true
    // 本例由用户手动处理好友邀请。
    options.autoAcceptFriendInvitation = false

    if let error = AgoraChatClient.shared().initializeSDK(with: options) {
        print("SDK 初始化失败：\(error.errorDescription)")
    }
}
```

`initializeSDK(with:)` 同步返回 `AgoraChatError?`。返回 `nil` 表示初始化成功，返回非空的错误对象表示初始化失败。请核对 App ID 与控制台中的值是否一致。

下表列出初始化时常用的 `AgoraChatOptions` 属性。全部属性以 SDK 发布包中 `AgoraChatOptions.h` 的公开声明为准。

| 属性 | 描述 |
| :--- | :--- |
| `appId` | Agora 项目的唯一标识，通过 `AgoraChatOptions(appId:)` 传入。该属性只读。 |
| `enableConsoleLog` | 是否在控制台输出日志。<br/> - `true`：输出。<br/> -（默认）`false`：不输出。 |
| `apnsCertName` | APNs 推送证书名称。必须在初始化前设置，运行期间不可修改。 |
| `pushKitCertName` | PushKit 证书名称。必须在初始化前设置，运行期间不可修改。 |
| `autoAcceptGroupInvitation` | 是否自动接受群组邀请。<br/> -（默认）`true`：自动接受。<br/> - `false`：不自动接受。 |
| `autoAcceptFriendInvitation` | 是否自动接受好友邀请。<br/> -（默认）`true`：自动接受。<br/> - `false`：不自动接受。 |
| `deleteMessagesOnLeaveChatroom` | 主动或被动退出聊天室时是否删除该聊天室的本地消息。<br/> -（默认）`true`：删除。<br/> - `false`：保留。 |
| `deleteMessagesOnLeaveGroup` | 主动或被动退出群组时是否删除该群组的本地消息。<br/> -（默认）`true`：删除。<br/> - `false`：保留。 |
| `canChatroomOwnerLeave` | 是否允许聊天室所有者离开聊天室。<br/> -（默认）`true`：允许。<br/> - `false`：不允许。 |
| `disconnectNotifyThreshold` | 设置或查询断线通知宽限时间，单位为秒，默认值为 `10`，成功建立连接后，发生可恢复断线时，宽限期内重连成功则不触发断开回调；到期仍未恢复才触发。设置为小于或等于 `0` 时不启用宽限期。首次连接失败、Token 失效或被踢下线等情况仍按原有机制通知。宽限期不延迟实际连接状态变化，也不控制 APNs 的发送时间。详见 [配置断线通知宽限期](connection.html#配置断线通知宽限期)。 |
| `dataSyncType` | 配置登录后自动同步的数据类型。该属性是 `AgoraChatDataSyncType` 位选项，可组合配置会话、好友和已加入群组，默认值为 `.conversations`。 |
| `enableChatroomConversation` | 设置获取本地会话列表时是否包含聊天室会话。该配置不控制聊天室会话的创建或存储，也不影响聊天室消息的正常收发。<br/> - `true`：本地会话列表中包含聊天室会话。<br/> -（默认）`false`：本地会话列表中不包含聊天室会话。必须在初始化 SDK 前设置。<br/> 读取 `AgoraChatOptions#enableChatroomConversation` 属性可以查询当前配置。 |
| `loadEmptyConversations` | 设置从本地数据库加载会话时是否包含空会话。必须在初始化 SDK 前设置。<br/> - `true`：包含空会话。<br/> -（默认）`false`：不包含空会话。 |
| `autoLoadConversations` | 设置登录成功后是否自动将本地数据库中的全部会话加载到内存。必须在初始化 SDK 前设置。<br/> -（默认）`true`：自动加载全部会话。<br/> - `false`：不自动加载全部会话，可通过分页或筛选接口按需加载。 |
| `ntpServers` | 自定义 NTP 服务器列表，类型为 `NSArray<NSString *> *`。仅在初始化时生效，运行期间不可修改。地址格式及示例详见 [设置 NTP 服务器](#设置-ntp-服务器)。 |

关于私有化 SDK 的 IP 地址或域名配置，详见 [配置文档](private_ip_domain.html)。

## 初始化后设置监听

初始化完成后，可以注册连接状态监听和消息监听，感知 SDK 与 Chat server 的连接变化以及新消息。`delegateQueue` 传 `nil` 时，当前实现会将回调分发到主队列。

```swift
final class ChatListener: NSObject, AgoraChatClientDelegate, AgoraChatManagerDelegate {
    func start() {
        // 注册连接状态及数据同步监听。
        AgoraChatClient.shared().add(self, delegateQueue: nil)

        // 注册消息监听。
        AgoraChatClient.shared().chatManager?.add(self, delegateQueue: nil)
    }

    func stop() {
        // 不再需要监听时移除，避免重复回调。
        AgoraChatClient.shared().removeDelegate(self)
        AgoraChatClient.shared().chatManager?.remove(self)
    }

    func connectionStateDidChange(_ connectionState: AgoraChatConnectionState) {
        if connectionState == .connected {
            // SDK 已连接到 Chat server。
        } else if connectionState == .disconnected {
            // SDK 通知与 Chat server 已断开；可恢复断线的通知时机受宽限期影响。
        }
    }

    func messagesDidReceive(_ messages: [AgoraChatMessage]) {
        // 处理收到的消息。
    }
}
```

弱网导致连接断开后，SDK 会自动重连，无需手动重连。需要区分未连接、连接中和已连接状态时，请查询 `AgoraChatClient.connectionState`，详见 [查询连接状态](connection.html#获取连接状态)。断开回调的通知时机受 [断线通知宽限期](connection.html#配置断线通知宽限期) 影响。若为监听指定了非主队列，请切换到主线程后再更新 UI。

:::tip
1. 登录后自动同步数据的开始和结束状态由 `AgoraChatClientDelegate` 回调，详见[监听同步状态](#监听同步状态)。
2. 数据库打开状态由 `onDatabaseOpened(_:username:)` 回调。数据库打开成功后，才可安全读取当前用户的本地数据库数据。
:::

## 设置登录后自动同步数据

### 同步的数据

iOS SDK 支持在初始化前通过 `AgoraChatOptions.dataSyncType` 配置登录后自动同步的数据类型。用户登录成功后，SDK 按配置同步服务端数据，并更新本地缓存或数据库。该属性默认包含 `.conversations`，即默认自动同步会话列表。

`AgoraChatDataSyncType` 是位选项，可使用数组字面量组合多个值。当前支持同步会话列表、好友列表和当前用户已加入的群组列表。

| 配置项 | 登录后自动同步内容 | 本地读取方式 | 说明 |
| :--- | :--- | :--- | :--- |
| `.conversations` | 会话列表 | `AgoraChatClient.shared().chatManager?.getAllConversations()` | 从 SDK 本地缓存或数据库读取会话。 |
| `.contacts` | 好友列表 | `AgoraChatClient.shared().contactManager?.getContacts()` 或 `getAllContacts()` | `getContacts()` 返回好友用户 ID；`getAllContacts()` 返回包含好友信息的 `AgoraChatContact` 对象。 |
| `.joinedGroups` | 当前用户已加入的群组列表 | `AgoraChatClient.shared().groupManager?.getJoinedGroups()` | 从 SDK 本地缓存或数据库读取群组列表。 |
| `.none` | 不自动同步 | — | 不同步上述数据。不要与其他选项组合。 |

### 配置方式

必须在调用 `initializeSDK(with:)` 前设置 `dataSyncType`。SDK 初始化完成后再修改，不会改变当前 SDK 实例的初始化配置。

配置规则如下：

- 未设置 `dataSyncType` 时，默认自动同步会话数据，即 `.conversations`。
- 需要同步一种或多种数据时，可使用数组字面量显式组合对应选项。
- 设置为 `.none` 表示不自动同步会话、好友或已加入群组数据。

以下示例在登录成功后自动同步会话、好友和已加入群组：

```swift
let options = AgoraChatOptions(appId: "your-app-id")
options.dataSyncType = [.conversations, .contacts, .joinedGroups]

if let error = AgoraChatClient.shared().initializeSDK(with: options) {
    print("SDK 初始化失败：\(error.errorDescription)")
}
```

如果只需要同步会话列表，仅配置 `.conversations`：

```swift
options.dataSyncType = [.conversations]
```

如果不需要登录后自动同步，显式配置 `.none`：

```swift
options.dataSyncType = .none
```

:::tip
`dataSyncType` 只控制登录后从服务端自动同步的数据类型，不控制是否将本地数据库中的全部会话自动加载到内存。后者由 `AgoraChatOptions#autoLoadConversations` 控制。
:::

### 监听同步状态

SDK 通过 `AgoraChatClientDelegate` 通知每类数据同步的开始和结束：

- `syncDataStartWithType:`：某类数据开始同步时触发。
- `syncDataFinished:type:`：某类数据同步结束时触发。同步成功、失败、超时或断连结束时都会触发；`error == nil` 表示同步成功。

以下示例使用 Objective-C 声明对应的精确 selector 实现同步监听：

```objective-c
- (void)syncDataStartWithType:(AgoraChatDataSyncType)type
{
    NSLog(@"数据同步开始：%ld", (long)type);
}

- (void)syncDataFinished:(AgoraChatError * _Nullable)error
                     type:(AgoraChatDataSyncType)type
{
    if (error == nil) {
        NSLog(@"数据同步成功：%ld", (long)type);
    } else {
        NSLog(@"数据同步失败：type=%ld, error=%@", (long)type, error);
    }
}

- (void)onDatabaseOpened:(AgoraChatError * _Nullable)error
                 username:(NSString *)username
{
    if (error == nil) {
        NSLog(@"数据库已打开：%@", username);
    }
}
```

```swift
func syncDataStart(with type: AgoraChatDataSyncType) {
    print("数据同步开始：\(type)")
}

func syncDataFinished(_ error: AgoraChatError?, type: AgoraChatDataSyncType) {
    if let error {
        print("数据同步失败：type=\(type), error=\(error.errorDescription)")
    } else {
        print("数据同步成功：\(type)")
    }
}

func onDatabaseOpened(_ error: AgoraChatError?, username: String) {
    if let error {
        print("数据库打开失败：\(error.errorDescription)")
    } else {
        print("数据库已打开：\(username)")
    }
}
```

注册上述监听的对象必须遵循 `AgoraChatClientDelegate`，并通过 `addDelegate:delegateQueue:` 添加到 `AgoraChatClient`。

### 登录后读取同步结果

收到对应类型的 `syncDataFinished:type:` 回调且 `error == nil` 后，通过相应 Manager 从 SDK 本地缓存或数据库读取同步结果：

```swift
let conversations = AgoraChatClient.shared().chatManager?.getAllConversations() ?? []
let contacts = AgoraChatClient.shared().contactManager?.getAllContacts() ?? []
let joinedGroups = AgoraChatClient.shared().groupManager?.getJoinedGroups() ?? []
```

## 开启用户信息自动管理

用户信息自动管理与联系人自动同步相互独立。`AgoraChatOptions.enableUserInfo` 默认关闭；开启后会在登录成功时同步当前用户的属性，但不会在登录时自动获取所有好友的昵称和头像。其他用户属性通过消息触发、主动获取等方式更新，详见 [用户信息自动管理](userinfo_provider.html)。

## 设置 NTP 服务器

启用 NTP 对时后，SDK 使用 NTP 校准后的时间判断用户 Token 是否过期，减少设备本地时间偏差造成的误判。该优化不改变业务服务器签发 Token 及应用处理续期、过期通知的流程。

如需指定自定义 NTP 服务器，可通过 `AgoraChatOptions.ntpServers` 设置服务器列表，并在调用 `initializeSDKWithOptions:` 时传入。请将以下配置合并到应用统一的 SDK 初始化流程中，不要重复初始化。

```objectivec
AgoraChatOptions *options = [AgoraChatOptions optionsWithAppId:@"your-app-id"];
// 替换为实际可访问、支持 NTPv4 的服务器地址。
options.ntpServers = @[@"ntp.example.com", @"ntp-backup.example.com:123"];
AgoraChatError *error = [[AgoraChatClient sharedClient] initializeSDKWithOptions:options];
if (error) {
    NSLog(@"SDK 初始化失败：%@", error.errorDescription);
}
```

`ntpServers` 为字符串数组，元素格式为 `host` 或 `host:port`，默认端口为 123，服务器需符合 NTPv4（RFC 5905）。该配置仅在初始化时生效，不能在运行时修改。

## 接口列表

| API 名称 | 所属模块/类型 | 说明 |
| :--- | :--- | :--- |
| [`ntpServers`](#设置-ntp-服务器) | `AgoraChatOptions` | 在初始化时配置自定义 NTP 服务器列表。 |
| [`initializeSDKWithOptions`](#初始化-sdk) | `AgoraChatClient` | 初始化 iOS SDK 单例，Swift 调用为 `initializeSDK(with:)`。 |
| [`dataSyncType`](#配置方式) | `AgoraChatOptions` | 设置登录后自动同步的数据类型。 |
| [`getAllConversations`](#登录后读取同步结果) | `IAgoraChatManager` | 读取本地会话列表。 |
| [`getContacts`](#登录后读取同步结果) | `IAgoraChatContactManager` | 读取本地好友用户 ID 列表。 |
| [`getAllContacts`](#登录后读取同步结果) | `IAgoraChatContactManager` | 读取本地好友对象列表。 |
| [`getJoinedGroups`](#登录后读取同步结果) | `IAgoraChatGroupManager` | 读取本地已加入群组列表。 |
