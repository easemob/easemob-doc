# 管理用户属性

用户属性指实时消息互动用户的信息，如用户昵称、头像、邮箱、电话、性别、签名、生日等。例如，在招聘场景下，利用用户属性功能可以存储性别、邮箱、用户类型（面试者）、职位类型（web 研发）等。

:::tip
为保证用户信息安全，SDK 仅支持用户设置或更新自己的用户属性。
:::

## 前提条件

开始前，请确保满足以下条件：

- 完成 SDK 初始化，详见 [快速开始](quickstart.html)。
- 了解 Agora Chat 的使用限制，详见 [使用限制](limitation.html)。

## 使用限制

- 单个用户的全部属性最大不超过 2 KB。
- 单个 app 的全部用户属性数据最大不超过 10 GB。
- 调用设置或获取用户属性的相关接口超过频率限制时，会返回错误码 `4` `EXCEED_SERVICE_LIMIT`。

## 设置当前用户的属性

### 设置当前用户的所有属性

你可以调用 `updateOwnInfo` 一次设置或更新当前用户的多个或全部属性。

```java
UserInfo userInfo = new UserInfo();
userInfo.setUserId(ChatClient.getInstance().getCurrentUser());
userInfo.setNickname("chat-user");
userInfo.setAvatarUrl("https://example.com/avatar.png");
userInfo.setBirth("2000.10.10");
userInfo.setSignature("hello world");
userInfo.setPhoneNumber("13333333333");
userInfo.setEmail("123456@qq.com");
userInfo.setGender(1);
ChatClient.getInstance().userInfoManager().updateOwnInfo(userInfo, new ValueCallBack<String>() {
    @Override
    public void onSuccess(String value) {
    }

    @Override
    public void onError(int error, String errorMsg) {
    }
});
```

客户端默认使用以下键名存储用户属性。[调用 RESTful 接口设置](https://docs.agora.io/en/api-reference/api-ref/im/user-attributes-management?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Fsetup-webhooks#setting-user-attributes) 或 [删除用户属性](https://docs.agora.io/en/api-reference/api-ref/im/user-attributes-management?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Fsetup-webhooks#deleting-user-attributes) 时，若希望客户端可正常读取，请保持键名一致。

下表列出用户属性在服务端存储时使用的键名。Android SDK 通过 `UserInfo` 的 getter/setter 方法读取和设置这些属性。例如，`getNickname()`/`setNickname()` 对应 `nickname`，`getAvatarUrl()`/`setAvatarUrl()` 对应 `avatarurl`。

| 字段        | 类型   | 描述                                                                                              |
| :---------- | :----- | :------------------------------------------------------------------------------------------------ |
| `nickname`  | String | 用户昵称。长度不超过 64 字符。                                                                    |
| `avatarurl` | String | 用户头像 URL。长度不超过 256 字符。                                                               |
| `phone`     | String | 用户联系方式。长度不超过 32 字符。                                                                |
| `mail`      | String | 用户邮箱。长度不超过 64 字符。                                                                    |
| `gender`    | int    | 用户性别：<br/> - `1`：男；<br/> - `2`：女；<br/> - （默认）`0`：未知；<br/> - 其他值无效。       |
| `sign`      | String | 用户签名。长度不超过 256 字符。                                                                   |
| `birth`     | String | 用户生日。长度不超过 64 字符。                                                                    |
| `ext`       | String | 扩展字段。                                                                                        |

:::tip
更新请求中未包含的属性保留原值。需要注意，调用 `UserInfoManager#updateOwnInfo()` 时，SDK 始终提交 `gender`；如果传入的 `UserInfo` 未设置性别，该值为 `0`，可能覆盖原有性别。若只需修改单个属性，可调用 `UserInfoManager#updateOwnInfoByAttribute()`。
:::

### 设置当前用户的单个属性

你可以调用 `updateOwnInfoByAttribute` 设置当前用户的单个属性。例如，修改头像：

```java
String url = "https://download-sdk.oss-cn-beijing.aliyuncs.com/downloads/IMDemo/avatar/Image1.png";
ChatClient.getInstance().userInfoManager().updateOwnInfoByAttribute(UserInfoType.AVATAR_URL, url, new ValueCallBack<String>() {
    @Override
    public void onSuccess(String value) {
    }

    @Override
    public void onError(int error, String errorMsg) {
    }
});
```

## 获取用户属性

### 从服务端获取用户的所有属性

你可以调用 `fetchUserInfoByUserId` 从服务端获取一个或多个用户的全部属性。

获取成功并不一定触发用户属性更新事件。SDK 会比较服务端返回的用户属性更新时间与本地缓存：

- 其他用户的属性解析成功，且服务端更新时间晚于本地缓存时，触发 `UserInfoManagerListener#onUserInfoUpdate`。
- 当前登录用户自己的属性满足上述更新条件时，触发 `UserInfoManagerListener#onSelfUserInfoUpdate`。
- 服务端更新时间不晚于本地缓存，或未返回有效的用户属性更新时间时，不会因本次查询触发更新事件。

上述主动查询及其更新事件不要求开启 `ChatOptions#setEnableUserInfo(true)`。业务侧可直接使用成功回调中的属性刷新界面，无需等待更新事件。监听方式详见 [监听用户属性变更](#监听用户属性变更)。

```java
// 每次传入的用户 ID 数量不超过 100 个。
String[] userId = new String[1];
// username 指用户 ID。
userId[0] = username;
ChatClient.getInstance().userInfoManager().fetchUserInfoByUserId(userId, new ValueCallBack<Map<String, UserInfo>>() {
            @Override
            public void onSuccess(Map<String, UserInfo> userInfoMap) {
            }

            @Override
            public void onError(int errorCode, String errorMessage) {
            }
        });
```

### 从服务端获取用户的指定属性

你可以调用 `fetchUserInfoByAttribute` 从服务端获取一个或多个用户的指定属性。用户属性更新事件的触发条件与 [获取全部属性](#从服务端获取用户的所有属性) 相同。

```java
String[] userId = new String[1];
userId[0] = ChatClient.getInstance().getCurrentUser();
UserInfo.UserInfoType[] userInfoTypes = new UserInfo.UserInfoType[2];
userInfoTypes[0] = UserInfo.UserInfoType.NICKNAME;
userInfoTypes[1] = UserInfo.UserInfoType.AVATAR_URL;
ChatClient.getInstance().userInfoManager().fetchUserInfoByAttribute(userId, userInfoTypes,
    new ValueCallBack<Map<String, UserInfo>>() {
            @Override
            public void onSuccess(Map<String, UserInfo> userInfoMap) {
            }

            @Override
            public void onError(int errorCode, String errorMessage) {
            }
        });
```

### 从本地内存读取用户属性

SDK 提供以下两种本地用户属性读取方式，均不会发起网络请求：

- 调用 `UserInfoManager#getUserInfoWithUserIds` 从本地内存批量读取多个用户的属性，并通过回调返回用户 ID 与 `UserInfo` 的映射。本地内存中不存在的用户不会包含在返回结果中。
- 调用 `UserInfoManager#getUserInfoWithUserId` 读取单个用户的属性。本地内存中不存在该用户时，该方法返回 `null`；调用失败时会抛出 `ChatException`。

```java
String[] userIds = {"userId1", "userId2"};

ChatClient.getInstance()
        .userInfoManager()
        .getUserInfoWithUserIds(
                userIds,
                new ValueCallBack<Map<String, UserInfo>>() {
                    @Override
                    public void onSuccess(
                            Map<String, UserInfo> userInfoMap) {
                        for (Map.Entry<String, UserInfo> entry
                                : userInfoMap.entrySet()) {
                            UserInfo userInfo = entry.getValue();
                            EMLog.d(
                                    "UserInfo",
                                    "用户属性 - userId:"
                                            + entry.getKey()
                                            + ", nickname:"
                                            + userInfo.getNickname()
                                            + ", avatarUrl:"
                                            + userInfo.getAvatarUrl());
                        }
                    }

                    @Override
                    public void onError(
                            int errorCode,
                            String errorMessage) {
                        EMLog.e(
                                "UserInfo",
                                "读取本地用户属性失败："
                                        + errorCode
                                        + ", "
                                        + errorMessage);
                    }
                });
```

开启[用户信息自动管理功能](userinfo_provider.html)后，接收方收到携带发送方用户信息的消息时，如果消息中的用户属性更新时间晚于本地缓存，SDK 会自动从服务端获取最新用户属性并更新本地缓存，该机制不受双方好友关系影响。

若需要 SDK 在登录成功后自动同步好友列表及好友信息，需在初始化 SDK 前通过 `ChatOptions#setDataSyncType` 配置 `ChatOptions#DataSyncType.CONTACTS`。同步完成后，可调用 `ChatClient.getInstance().contactManager().getContactsFromLocal()` 读取本地好友列表，并调用 `fetchContactFromLocal` 获取本地好友信息。关于登录成功后自动同步数据，详见 [初始化文档](initialization.html)。

## 订阅非好友用户的属性变更

SDK 支持订阅非好友用户的属性变更。订阅后，指定非好友用户的属性发生变化时，应用可以及时收到通知。

该功能适用于以下场景：

- 非好友会话中，需要及时更新对方昵称、头像等属性。
- 临时会话、客服沟通等场景中，需要感知非好友用户的属性变更。
- 群成员展示等场景中，需要维护指定非好友用户的最新用户属性。

:::tip
使用非好友用户属性变更订阅功能前，你需要 Contact [support@agora.io](mailto:support@agora.io) 开通该功能。

该订阅功能只适用于非好友用户。当前用户、非好友用户和好友的属性变更通知方式不同，详见 [监听用户属性变更](#监听用户属性变更)。
:::

### 订阅非好友用户属性变更事件

你可以调用 `subscribeUsersInfo` 订阅非好友用户属性变更事件。订阅成功后，当这些用户的属性发生变更时，SDK 会触发 [UserInfoManagerListener#onUserInfoUpdate](#监听用户属性变更) 事件。

```java
String[] userIds = new String[2];
userIds[0] = "user1";
userIds[1] = "user2";

ChatClient.getInstance().userInfoManager().subscribeUsersInfo(userIds, new CallBack() {
    @Override
    public void onSuccess() {
    }

    @Override
    public void onError(int code, String error) {
    }
});
```

### 取消订阅非好友用户属性变更事件

你可以调用 `unsubscribeUsersInfo` 取消订阅非好友用户的属性变更事件。

```java
ChatClient.getInstance().userInfoManager().unsubscribeUsersInfo(userIds, new CallBack() {
    @Override
    public void onSuccess() {
    }

    @Override
    public void onError(int code, String error) {
    }
});
```

### 获取已被订阅用户属性变更事件的用户列表

你可以调用 `fetchSubscribedUsers` 获取已被订阅用户属性变更事件的用户列表。该用户列表中包含被订阅的非好友用户的用户 ID 及其用户属性。

```java
ChatClient.getInstance().userInfoManager().fetchSubscribedUsers(new ValueCallBack<List<UserInfo>>() {
    @Override
    public void onSuccess(List<UserInfo> value) {
    }

    @Override
    public void onError(int error, String errorMsg) {
    }
});
```

### 内存说明

如果未订阅非好友用户的属性变更，应用通常需要在业务需要时主动调用获取接口拉取用户属性。为减少不必要的网络请求，建议优先复用本地内存中的用户信息，并按业务需要决定是否重新 [拉取服务端数据](userprofile.html#从服务端获取用户的所有属性)。

## 监听用户属性变更

Android SDK 通过 `UserInfoManagerListener` 提供以下用户属性事件：
- `onSelfUserInfoUpdate`：当前登录用户的属性同步或更新后触发。
- `onUserInfoUpdate`：其他用户的属性更新并写入本地数据后触发。

其他用户的属性更新可能由以下场景触发：

1. **主动获取用户属性**：调用 [`UserInfoManager#fetchUserInfoByUserId`](#从服务端获取用户的所有属性) 时，若其他用户的属性解析成功，且服务端更新时间晚于本地缓存，则触发 `onUserInfoUpdate`。该主动查询不要求开启用户信息自动管理。
2. **获取群成员信息时补拉用户属性**：调用 [`GroupManager#asyncFetchGroupMembersInfo`](group_members.html#分页获取群成员信息) 时，只有开启用户信息自动管理，且本地没有成员属性缓存或昵称、头像都为空，SDK 才补拉用户属性。补拉结果满足上述更新条件时，触发 `onUserInfoUpdate`；已有昵称或头像时直接使用缓存，不会检查服务端属性是否有更新。
3. **消息携带更新**：若启用了 [用户信息自动管理功能](userinfo_provider.html#开启用户信息自动管理)，当收到消息且消息中携带的发送方用户属性更新时间晚于本地缓存时，SDK 会重新拉取该用户属性并触发该事件。此机制对好友与非好友发送方均生效。
4. **订阅用户变更（仅限非好友）**：若已订阅非好友用户的属性变更事件，则当这些被订阅的非好友用户属性发生变更时，SDK 也会触发该事件。

**特殊说明**

- **当前用户**：当前用户的属性变更，通过 `UserInfoManagerListener#onSelfUserInfoUpdate` 事件单独回调，不适用上述 `onUserInfoUpdate` 逻辑。
- **好友用户**：若启用了 [登录后自动同步好友列表功能](user_relationship.html#登录后自动同步好友列表)，SDK 会在登录完成后自动拉取并更新本地好友数据。好友属性变更时，会触发 `ContactListener#onContactInfoUpdate(Contact contact)` 事件（此事件为好友关系特有，与 `onUserInfoUpdate` 区分）。
- 对于好友的用户属性变更事件，以及已订阅的非好友用户属性变更，你需要 Contact [support@agora.io](mailto:support@agora.io) 开通该功能后方可使用。

通过 `addUserInfoManagerListener` 注册监听器，不再需要监听时通过 `removeUserInfoManagerListener` 移除：

```java
UserInfoManagerListener userInfoListener = new UserInfoManagerListener() {
    @Override
    public void onSelfUserInfoUpdate(UserInfo userInfo) {
        // 当前用户的属性已更新。
    }

    @Override
    public void onUserInfoUpdate(List<UserInfo> userInfoList) {
        // 其他用户的属性已更新。
    }
};

ChatClient.getInstance().userInfoManager()
        .addUserInfoManagerListener(userInfoListener);

// 不再需要监听时移除。
ChatClient.getInstance().userInfoManager()
        .removeUserInfoManagerListener(userInfoListener);
```

## 常见问题

### 设置了用户昵称，为什么获取不到？

如果你已通过客户端或 RESTful API 设置用户昵称，但后续未能正确获取，通常需要检查以下两点：

- 调用 RESTful 接口设置用户昵称时，请求中必须使用 `nickname` 键名，否则客户端无法正确读取该属性。
- RESTful API [获取用户详情](https://docs.agora.io/en/api-reference/api-ref/im/user-system-registration?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Fsetup-webhooks#querying-a-user) 和 [删除用户账户](https://docs.agora.io/en/api-reference/api-ref/im/user-system-registration?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Fsetup-webhooks#deleting-a-user) 返回的 `nickname` 表示推送昵称，即离线推送通知中显示的昵称，与用户属性中的昵称不同。不过，建议两者保持一致；修改其中一个昵称时，也同步更新另一个昵称。

例如，Android 侧可调用 [updatePushNickname](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/offline-push/set-display-content/android#configure-the-display-attributes-of-push-notifications) 更新推送昵称；RESTful API 可参考 [离线推送通知的显示属性配置](https://docs.agora.io/en/api-reference/api-ref/im/offline-push/offline-push-configuration/android?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Fsetup-webhooks#set-the-display-name-in-push-notifications)。

### 为什么会返回错误码 4？

设置和获取用户属性的相关接口在超过调用频率限制时，会返回错误码 `4` `EXCEED_SERVICE_LIMIT`。

## 相关功能

### 用户头像管理

如果你的业务涉及用户头像管理，可参考以下流程：

1. 开通第三方文件存储服务。
2. 将头像文件上传到第三方存储，并获取文件 URL。
3. 将该 URL 写入用户属性中的头像字段 `avatarUrl`。
4. 调用 `fetchUserInfoByUserId` 或 `fetchUserInfoByAttribute` 获取头像 URL，并在本地 UI 中渲染。

### 名片消息

如果业务中需要发送名片消息，也可以结合自定义属性实现：

```java
// 设置自定义消息的 event 为 "userCard"，并在 `params` 中添加展示名片所需的用户 ID、昵称和头像等字段。
ChatMessage message = ChatMessage.createSendMessage(ChatMessage.Type.CUSTOM);
CustomMessageBody body = new CustomMessageBody("userCard");
Map<String, String> params = new HashMap<>();
params.put("userId", userId);
params.put("nickname", user.getNickname());
params.put("avatarUrl", user.getAvatarUrl());
body.setParams(params);
message.setBody(body);
message.setTo(toUser);
ChatClient.getInstance().chatManager().sendMessage(message);
```

如果需要展示更多名片信息，可以继续在自定义消息体的 `params` 中扩展字段。

名片消息的展示与点击行为可由应用 UI 根据自定义消息体的字段实现。

### 用户属性与用户信息

用户信息指用于业务展示的用户相关信息，包括用户属性、[好友备注](user_relationship.html#设置好友备注) 和 [群成员名片](group_namecard.html)。

## 接口列表

| API 名称                                                     | 所属模块/类         | 说明                                   |
| ------------------------------------------------------------ | ------------------- | -------------------------------------- |
| [`updateOwnInfo`](#设置当前用户的所有属性)                   | `UserInfoManager` | 设置或更新当前用户的多个属性。         |
| [`updateOwnInfoByAttribute`](#设置当前用户的单个属性)        | `UserInfoManager` | 设置或更新当前用户的单个属性。         |
| [`fetchUserInfoByUserId`](#从服务端获取用户的所有属性)       | `UserInfoManager` | 获取一个或多个用户的全部属性。         |
| [`fetchUserInfoByAttribute`](#从服务端获取用户的指定属性)    | `UserInfoManager` | 获取指定用户的指定属性。               |
| [`getUserInfoWithUserId`](#从本地内存读取用户属性)          | `UserInfoManager` | 从本地内存读取单个用户的属性。         |
| [`subscribeUsersInfo`](#订阅非好友用户属性变更事件)          | `UserInfoManager` | 订阅非好友用户的属性变更事件。         |
| [`unsubscribeUsersInfo`](#取消订阅非好友用户属性变更事件)    | `UserInfoManager` | 取消订阅非好友用户的属性变更事件。     |
| [`fetchSubscribedUsers`](#获取已被订阅用户属性变更事件的用户列表) | `UserInfoManager` | 获取已订阅用户属性变更事件的用户列表。 |

