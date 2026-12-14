# 在线状态订阅

## 功能说明

用户在线状态（即 Presence）包含用户的在线、离线以及自定义状态。

本文介绍如何在 Agora Chat 应用中发布、订阅和查询用户的在线状态。

## 订阅流程

订阅用户在线状态的基本工作流程如下：

![img](../image/android/presence.png)

如上图所示，订阅用户在线状态的基本步骤如下：

1. 用户 A 订阅用户 B 的在线状态；
2. 用户 B 的在线状态发生变更；
3. 用户 A 收到 `onPresenceUpdated` 回调。

效果如下图：

![img](../image/android/status.png)

## 前提条件

使用在线状态功能前，请确保满足以下条件：

- 完成 SDK 初始化并登录，详见 [快速开始](quickstart.html)。
- 了解 Agora Chat API 的 [使用限制](limitation.html)。
- 已在 [Agora Console](https://console.agora.io/) 开通在线状态订阅功能。

:::tip
The presence feature is supported by all types of [Pricing Plans](https://docs.agora.io/en/realtime-media/im/reference/pricing-plan-details) and is enabled by default once you have enabled Chat in [Agora Console](https://console.agora.io/). 
:::

## 订阅指定用户的在线状态

默认情况下，你不关注任何其他用户的在线状态。你可以通过调用 `PresenceManager#subscribePresences` 方法订阅指定用户的在线状态，示例代码如下：

```java
ChatClient.getInstance().presenceManager().subscribePresences(contactsFromServer, 1 * 24 * 3600, new ValueCallBack<List<Presence>>() {
    @Override
    public void onSuccess(List<Presence> presences) {

    }

    @Override
    public void onError(int errorCode, String errorMsg) {

    }
});
```

成功订阅指定用户的在线状态后，SDK 通过 `onSuccess` 回调返回被订阅用户的在线状态。

被订阅用户的在线状态发生变化时，订阅者会收到 `PresenceListener#onPresenceUpdated` 回调。

:::tip
- 订阅时长最长为 30 天，过期需重新订阅。如果未过期的情况下重复订阅，新设置的有效期会覆盖之前的有效期。
- 每次调用接口最多只能订阅 100 个账号，若数量较大需多次调用。
- 每个用户 ID 订阅的用户数不超过 3000。如果超过 3000，后续订阅也会成功，但默认会将订阅剩余时长较短的替代。
- 每个用户最多可被 3000 个用户订阅。
:::

## 发布自定义在线状态

用户在线时，可调用 `PresenceManager#publishPresence` 方法发布自定义在线状态：

```java
ChatClient.getInstance().presenceManager().publishPresence("自定义状态", new CallBack() {
    @Override
    public void onSuccess() {

    }

    @Override
    public void onError(int code, String error) {

    }
});
```

在线状态发布后，发布者和订阅者均会收到 `PresenceListener#onPresenceUpdated` 回调。

## 添加在线状态监听器

添加用户在线状态的监听器，示例代码如下：

```java
PresenceListener presenceListener = new PresenceListener() {
    @Override
    public void onPresenceUpdated(List<Presence> presences) {
        // 更新订阅用户的在线状态。
    }
};
ChatClient.getInstance().presenceManager().addListener(presenceListener);
```

当订阅用户的在线状态发生变化时，监听器会收到 `onPresenceUpdated` 回调。

不再需要监听时，可调用 `PresenceManager#removeListener` 移除监听器：

```java
ChatClient.getInstance().presenceManager().removeListener(presenceListener);
```

## 取消订阅指定用户的在线状态

若取消指定用户的在线状态订阅，可调用 `PresenceManager#unsubscribePresences` 方法，示例代码如下：

```java
ChatClient.getInstance().presenceManager().unsubscribePresences(contactsFromServer, new CallBack() {
    @Override
    public void onSuccess() {

    }

    @Override
    public void onError(int errorCode, String errorMsg) {

    }
});
```

## 查询被订阅用户列表

为方便用户管理订阅关系，SDK 提供 `PresenceManager#fetchSubscribedMembers` 方法，可使用户分页查询自己订阅的用户列表，示例代码如下：

```java
// pageNum：当前页码，从 1 开始。
// pageSize：每页返回的用户数量。取值范围为 [1,100]，默认值为 1。
ChatClient.getInstance().presenceManager().fetchSubscribedMembers(pageNum, pageSize, new ValueCallBack<List<String>>() {
    @Override
    public void onSuccess(List<String> subscribedMembers) {

    }

    @Override
    public void onError(int errorCode, String errorMsg) {

    }
});
```

## 获取用户的当前在线状态

如果不关注用户的在线状态变更，你可以调用 `PresenceManager#fetchPresenceStatus` 获取用户当前的在线状态，而无需订阅状态。示例代码如下：

```java
// contactsList：要查询状态的用户 ID，每次最多可传 100 个用户 ID。
ChatClient.getInstance().presenceManager().fetchPresenceStatus(contactsList, new ValueCallBack<List<Presence>>() {
    @Override
    public void onSuccess(List<Presence> presences) {

    }

    @Override
    public void onError(int errorCode, String errorMsg) {

    }
});
```

## 接口列表

| API 名称 | 所属模块/类 | 说明 |
| :--- | :--- | :--- |
| [`subscribePresences`](#订阅指定用户的在线状态) | `PresenceManager` | 订阅指定用户的在线状态。 |
| [`publishPresence`](#发布自定义在线状态) | `PresenceManager` | 发布当前用户的自定义在线状态。 |
| [`unsubscribePresences`](#取消订阅指定用户的在线状态) | `PresenceManager` | 取消订阅指定用户的在线状态。 |
| [`fetchSubscribedMembers`](#查询被订阅用户列表) | `PresenceManager` | 分页查询当前用户已订阅的用户列表。 |
| [`fetchPresenceStatus`](#获取用户的当前在线状态) | `PresenceManager` | 查询指定用户当前的在线状态。 |
| [`getPublisher`](#获取用户的当前在线状态) | `Presence` | 获取在线状态发布者 ID。 |
| [`getStatusList`](#获取用户的当前在线状态) | `Presence` | 获取发布者各设备的在线状态。 |
| [`getExt`](#发布自定义在线状态) | `Presence` | 获取自定义在线状态扩展信息。 |
| [`getLatestTime`](#获取用户的当前在线状态) | `Presence` | 获取状态更新时间。 |
| [`getExpiryTime`](#订阅指定用户的在线状态) | `Presence` | 获取订阅到期时间。 |
