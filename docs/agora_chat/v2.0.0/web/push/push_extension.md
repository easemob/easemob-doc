# 设置推送扩展功能

你可以在发送消息时通过消息扩展字段实现推送扩展功能，包括设置强制推送和发送静默消息。

示例中的 `client` 已按 [初始化 SDK](../initialization.html#初始化-sdk) 完成初始化和登录，并注册 `ChatManager`、`PushManager`。服务端扩展字段的完整说明，参见 [Offline push notification extension](https://docs.agora.io/en/api-reference/api-ref/im/offline-push/offline-push-extension)。

## 强制推送

发送方可以通过强制推送忽略接收方的免打扰设置。强制推送仍需满足有效的推送证书、Token 绑定和服务端推送条件；设备能否展示通知还受系统权限、通知渠道和推送服务投递情况影响。

```typescript
// 下面以文本消息为例，其他类型的消息设置方法相同。
const message = client.chatManager.createTextMessage({
  conversationId: 'targetUserId',
  conversationType: 'singleChat',
  content: 'message content',
  ext: {
    // 设置是否强制推送。
    // `YES` 表示强制推送；不传或传 `NO` 表示按普通推送规则处理。
    em_force_notification: 'YES',
  },
});

await client.chatManager.sendMessage(message);
```

## 发送静默消息

发送静默消息指发送方在发送消息时设置不推送该消息。用户离线时，Agora Chat 不会通过推送服务向该用户的设备推送消息通知，因此用户不会收到该消息的推送通知。当用户再次上线时，仍会收到离线期间的消息。

发送静默消息和免打扰模式下均为不推送消息，区别在于发送静默消息为发送方在发送消息时设置，而免打扰模式为接收方设置在指定时间段内不接收推送通知。

```typescript
// 下面以文本消息为例，其他类型的消息设置方法相同。
const message = client.chatManager.createTextMessage({
  conversationId: 'targetUserId',
  conversationType: 'singleChat',
  content: 'message content',
  ext: {
    // 设置是否发送静默消息。该字段为服务端约定字段：
    // `true`：发送静默消息；`false` 或不传：按普通消息推送逻辑处理。
    em_ignore_notification: true,
  },
});

await client.chatManager.sendMessage(message);
```
