# 初始化

初始化是使用 SDK 的必要步骤，必须在调用其他 SDK 接口前完成。

`ChatClient` 是单例。**对同一进程多次调用 `init` 时，只有第一次初始化及其配置生效**，因此应集中完成 `ChatOptions` 配置后再初始化。

:::tip
请在应用主进程中初始化 SDK，并传入 Application Context，避免在多进程场景下重复初始化。
:::

## 前提条件

已注册有效的 Agora Chat 开发者账号并创建项目，获取项目的 App ID。详见 [Agora Console](https://console.agora.io/)。

## 初始化 SDK

创建 `ChatOptions`，调用 `setAppId` 设置 App ID，完成其他初始化配置后，将 `Context` 和 `ChatOptions` 传入 `ChatClient.init`。

```java
ChatOptions options = new ChatOptions();
options.setAppId("your-app-id");
// 根据业务需要继续设置其他 ChatOptions 配置。
ChatClient.getInstance().init(getApplicationContext(), options);
```

下表列出常用的 `ChatOptions` 方法。除明确支持初始化后修改的配置外，请在初始化 SDK 前完成设置。

| 方法名称 | 描述 |
| :--- | :--- |
| `setAppId(String appId)` | 设置在 [Agora Console](https://console.agora.io/) 创建应用时获得的 App ID。 |
| `setPushConfig(PushConfig pushConfig)` | 设置离线推送配置。应在 `init` 前传入已构建的 `PushConfig`；未设置时，SDK 会创建默认推送配置。 |
| `setUsePushInBackground(boolean usePushInBackground)` | 设置应用进入后台后是否断开长连接并使用厂商推送。该开关必须在初始化前调用。默认 `false`，SDK 不会因应用进入后台而主动断连；设置为 `true` 且切入后台时推送通道有效，SDK 会安排约 10 秒后断连。通过 `isUsePushInBackground()` 查询。完整条件和时机见 [配置后台消息接收策略](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/offline-push/overview/android#配置后台消息接收策略)。 |
| `setDisconnectNotifyThreshold(int seconds)` | 配置可恢复断线的通知宽限时间，单位为秒，默认 `10`，小于或等于 `0` 时不延迟。初始化前后均可设置，通过 `getDisconnectNotifyThreshold()` 查询。详见 [配置断开通知宽限时间](connection.html#配置断线通知宽限期)。 |
| `setAutoAcceptGroupInvitation(boolean value)` | 设置是否自动接受群组邀请。<br/> -（默认）`true`：自动接受群组邀请。<br/> - `false`：不自动接受群组邀请。 |
| `setAcceptInvitationAlways(boolean value)` | 设置是否自动接受好友邀请。<br/> -（默认）`true`：自动接受好友邀请。<br/> - `false`：不自动接受好友邀请。 |
| `setDeleteMessagesAsExitChatRoom(boolean delete)` | 设置主动或被动退出聊天室时是否删除该聊天室的本地消息。<br/> -（默认）`true`：删除。<br/>- `false`：保留。 |
| `setDeleteMessagesAsExitGroup(boolean delete)` | 设置主动或被动退出群组时是否删除该群组的本地消息。<br/> -（默认）`true`：删除。<br/> - `false`：保留。 |
| `allowChatroomOwnerLeave(boolean allowed)` | 设置是否允许聊天室所有者离开聊天室。<br/> -（默认）`true`：允许；离开后所有者仍保留聊天室权限，但不再接收聊天室消息。<br/> - `false`：不允许。 |
| `setDataSyncType(EnumSet<DataSyncType> types)` | 设置登录后自动同步的数据类型。可选 `CONVERSATIONS`、`CONTACTS`、`JOINED_GROUPS`；传入 `NONE`、`null` 或空集合表示不同步。默认值为 `CONVERSATIONS`。 |
| `setEnableChatroomConversation(boolean enable)`              | 设置获取本地会话列表时是否包含聊天室会话。该配置不控制聊天室会话的创建或存储，也不影响聊天室消息的正常收发。<br/> - `true`：本地会话列表中包含聊天室会话。<br/> -（默认）`false`：本地会话列表中不包含聊天室会话。<br/> 你可以通过 `isEnableChatroomConversation()` 查询当前配置下获取本地会话列表时是否包含聊天室会话。 |
| `setLoadEmptyConversations(boolean isLoadEmptyConversations)` | 设置从本地数据库加载会话时是否包含空会话。<br/> - `true`：包含空会话。<br/> - （默认）`false`：不包含空会话。 |
| `setAutoLoadAllConversations(boolean autoLoadAllConversations)` | 设置登录成功后是否自动将本地数据库中的全部会话加载到内存。<br/> - （默认）`true`：自动加载全部会话。<br/> - `false`：不自动加载全部会话，可通过分页或筛选接口按需加载。 |
| `setNtpServers(List<String> servers)` | 设置自定义 NTP 服务器列表，须在 SDK 初始化前调用。地址格式及示例详见 [设置 NTP 服务器](#设置-ntp-服务器)。 |

关于私有化 SDK 的 IP 地址或域名配置，详见 [配置文档](private_ip_domain.html)。

## 初始化后设置监听

初始化完成后，可以注册连接状态监听和消息监听，以感知 SDK 与 Chat 服务器的连接变化及新消息。连接监听回调运行在工作线程，不要直接更新 UI，也不要执行耗时操作；弱网断开后 SDK 会自动重连，无需手动重连。

网络异常等可恢复断开的通知受 [断线通知宽限期](connection.html#配置断线通知宽限期) 控制。未收到 `onDisconnected` 不代表长连接仍然可用；查询当前连接状态请使用 `ChatClient#getConnectionState()`。

```java
private final ConnectionListener connectionListener = new ConnectionListener() {
    @Override
    public void onConnected() {
        // SDK 已成功连接到 Chat 服务器。
    }

    @Override
    public void onDisconnected(int errorCode) {
        // 收到断开通知；可恢复断开的通知可能延迟，请通过 getConnectionState() 查询当前状态。
    }
};

private final MessageListener messageListener = new MessageListener() {
    @Override
    public void onMessageReceived(List<ChatMessage> messages) {
        // 收到新消息后，遍历消息列表并更新业务数据。
    }
};

// 注册监听。
ChatClient.getInstance().addConnectionListener(connectionListener);
ChatClient.getInstance().chatManager().addMessageListener(messageListener);

// 页面或组件销毁、不再需要监听时移除，避免重复回调和内存泄漏。
ChatClient.getInstance().removeConnectionListener(connectionListener);
// 移除监听
ChatClient.getInstance().chatManager().removeMessageListener(messageListener);
```

:::tip
1. 如需监听登录后自动同步数据的开始和完成状态，详见[监听同步状态](#监听同步状态)。
2. SDK 支持在登录完成前读取当前用户的本地缓存数据。应用可通过 `ConnectionListener#onDatabaseOpened` 监听数据库打开状态。具体用法详见 [登录完成前使用本地数据库](login.html#登录完成前使用本地数据库)。
:::

## 设置登录后自动同步数据

### 同步的数据

SDK 支持在初始化前通过 `ChatOptions#setDataSyncType` 配置登录后自动同步的数据类型。用户登录成功后，SDK 按配置同步服务端数据并更新本地缓存或数据库。该配置默认包含 `DataSyncType.CONVERSATIONS`，即默认自动同步会话列表。

当前支持同步会话列表、好友列表以及当前用户已加入的群组列表。各数据类型的配置项、本地读取方式如下：

| 配置项 | 登录后自动同步内容 | 本地读取方式 | 说明 |
| :--- | :--- | :--- | :--- |
| `DataSyncType.CONVERSATIONS` | 会话列表 | `ChatClient.getInstance().chatManager().getAllConversations()` | 从内存读取；若设置为登录成功后自动将本地数据库中的全部会话加载到内存（`setAutoLoadAllConversations` 设置为 `true`） 内存中没有会话时，SDK 会从本地数据库加载。 |
| `DataSyncType.CONTACTS` | 好友列表 | `ChatClient.getInstance().contactManager().getContactsFromLocal()` | 从本地数据库读取好友 ID 列表；调用可能抛出 `ChatException`。 |
| `DataSyncType.JOINED_GROUPS` | 当前用户已加入的群组列表 | `ChatClient.getInstance().groupManager().getAllGroups()` | 从 SDK 本地缓存读取群组列表。 |

如需检查当前配置的自动同步数据类型，可调用 `ChatOptions#getDataSyncType()`。该接口仅用于读取配置，不会触发数据同步。


### 配置方式

必须在调用 `ChatClient.init` 前设置 `setDataSyncType`。SDK 初始化完成后再修改该配置，不应用于本次已创建的 SDK 实例。

配置规则如下：

- 未调用 `setDataSyncType` 时，默认自动同步会话数据，即 `DataSyncType.CONVERSATIONS`。
- 需要同步一种或多种数据时，使用 `EnumSet.of(...)` 显式传入对应枚举值。
- 传入 `EnumSet.of(DataSyncType.NONE)`、`null` 或空集合表示不自动同步。

以下示例表示登录成功后自动同步会话列表、好友列表和当前用户已加入的群组列表：

```java
ChatOptions options = new ChatOptions();
options.setAppId("your-app-id");
options.setDataSyncType(EnumSet.of(
        ChatOptions.DataSyncType.CONVERSATIONS,
        ChatOptions.DataSyncType.CONTACTS,
        ChatOptions.DataSyncType.JOINED_GROUPS
));

ChatClient.getInstance().init(getApplicationContext(), options);
```

如果只需要同步会话列表，可仅配置 `CONVERSATIONS`：

```java
options.setDataSyncType(EnumSet.of(
        ChatOptions.DataSyncType.CONVERSATIONS
));
```

如果需要关闭登录后的自动同步，可配置 `NONE`：

```java
options.setDataSyncType(EnumSet.of(
        ChatOptions.DataSyncType.NONE
));
```

### 监听同步状态

SDK 通过 `onDataSyncStart` 和 `onDataSyncFinish` 通知某一类数据同步的开始和结束。

- `onDataSyncStart(DataSyncType type)`：某类数据开始同步时触发。`type` 可能为 `CONVERSATIONS`、`CONTACTS` 或 `JOINED_GROUPS`。
- `onDataSyncFinish(DataSyncType type, int errorCode)`：某类数据同步结束时触发。`errorCode == Error.EM_NO_ERROR` 表示同步成功，否则可根据错误码处理失败情况。

示例代码如下：

```java
ConnectionListener syncListener = new ConnectionListener() {
    @Override
    public void onConnected() {
    }

    @Override
    public void onDisconnected(int errorCode) {
    }

    @Override
    public void onDataSyncStart(ChatOptions.DataSyncType type) {
        Log.d("ChatSDK", "数据同步开始：" + type);
    }

    @Override
    public void onDataSyncFinish(ChatOptions.DataSyncType type, int errorCode) {
        if (errorCode == Error.EM_NO_ERROR) {
            Log.d("ChatSDK", "数据同步成功：" + type);
        } else {
            Log.e("ChatSDK", "数据同步失败：" + type + ", errorCode=" + errorCode);
        }
    }
};

ChatClient.getInstance().addConnectionListener(syncListener);
```

### 登录后读取同步结果

收到对应类型的 `onDataSyncFinish` 且 `errorCode` 为 `Error.EM_NO_ERROR` 后，可通过相应 Manager 从 SDK 本地缓存或数据库读取同步结果。

```java
Map<String, Conversation> conversations =
        ChatClient.getInstance().chatManager().getAllConversations();

try {
    List<String> contacts =
            ChatClient.getInstance().contactManager().getContactsFromLocal();
} catch (ChatException e) {
    Log.e("ChatSDK", "读取本地好友失败", e);
}

List<Group> joinedGroups =
        ChatClient.getInstance().groupManager().getAllGroups();
```

## 开启用户信息自动管理

Android SDK 支持通过 `ChatOptions#setEnableUserInfo(boolean enableUserInfo)` 配置用户信息自动管理功能。该参数默认为 `false`；设置为 `true` 后，SDK 会在用户登录成功时自动同步当前登录用户的用户属性。其他用户的用户属性会在接收相关消息、主动从服务端获取用户属性等场景下更新。该配置须在初始化 SDK 前设置。

用户信息自动管理与联系人自动同步相互独立。通过 `ChatOptions#setDataSyncType` 配置登录后自动同步的数据类型，其中 `ChatOptions.DataSyncType.CONTACTS` 表示同步联系人数据。开启用户信息自动管理不会在登录时自动获取所有好友的昵称和头像。用户属性更新事件、本地读取与主动获取方式，详见 [用户信息自动管理](userinfo_provider.html)。

如果两项功能都需要，可在同一次初始化中配置。以下示例同时保留默认的会话数据同步：

```java
import java.util.EnumSet;

ChatOptions options = new ChatOptions();
options.setAppId("your-app-id");
options.setDataSyncType(EnumSet.of(
        ChatOptions.DataSyncType.CONVERSATIONS,
        ChatOptions.DataSyncType.CONTACTS
));
options.setEnableUserInfo(true);

ChatClient.getInstance().init(context.getApplicationContext(), options);
```

## 设置 NTP 服务器

启用 NTP 对时后，SDK 使用 NTP 校准后的时间判断用户 Token 是否过期，减少设备本地时间偏差造成的误判。该优化不改变业务服务器签发 Token 及应用处理续期、过期通知的流程。

如需指定自定义 NTP 服务器，可在 SDK 初始化前调用 `ChatOptions#setNtpServers(List<String>)` 设置服务器列表。请将以下配置合并到应用统一的 SDK 初始化流程中，不要重复初始化。

```java
import java.util.Arrays;

ChatOptions options = new ChatOptions();
options.setAppId("your-app-id");
// 替换为实际可访问、支持 NTPv4 的服务器地址。
options.setNtpServers(Arrays.asList(
        "ntp.example.com",
        "ntp-backup.example.com:123"
));
ChatClient.getInstance().init(getApplicationContext(), options);
```

服务器地址格式为 `host` 或 `host:port`，默认端口为 123，服务器需符合 NTPv4（RFC 5905）。该配置需在 SDK 初始化前设置。

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`setNtpServers`](#设置-ntp-服务器) | `ChatOptions` | 在初始化前配置自定义 NTP 服务器列表。 |
| [`init`](#初始化-sdk) | `ChatClient` | 初始化 Android SDK 单例。 |
| [`setUsePushInBackground`](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/offline-push/overview/android#配置后台消息接收策略) | `ChatOptions` | 设置后台推送开关，须在初始化前调用。 |
| [`isUsePushInBackground`](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/offline-push/overview/android#配置后台消息接收策略) | `ChatOptions` | 查询后台推送开关值。 |
| [`setDisconnectNotifyThreshold`](connection.html#配置断线通知宽限期) | `ChatOptions` | 配置可恢复断开的通知宽限时间，初始化前后均可设置。 |
| [`getDisconnectNotifyThreshold`](connection.html#配置断线通知宽限期) | `ChatOptions` | 查询断开通知宽限时间。 |
| [`setDataSyncType`](#配置方式) | `ChatOptions` | 设置登录后自动同步的数据类型。 |
| [`getAllConversations`](#登录后读取同步结果) | `ChatManager` | 读取本地会话列表。 |
| [`getContactsFromLocal`](#登录后读取同步结果) | `ContactManager` | 从本地数据库读取好友列表。 |
| [`getAllGroups`](#登录后读取同步结果) | `GroupManager` | 读取本地群组列表。 |
| [`getDataSyncType`](#同步的数据) | `ChatOptions` | 获取当前配置的登录后自动同步数据类型。 |
