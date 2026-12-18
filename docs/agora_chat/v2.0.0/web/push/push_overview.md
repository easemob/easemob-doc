# 离线推送概述

## 功能说明

Agora Chat 支持通过第三方推送服务，在用户离线时向移动端设备发送消息通知。Web SDK 本身不向浏览器提供离线推送服务，但可以通过 `PushManager` 管理移动端的设备 Token、推送通知方式、免打扰模式和推送语言，并在发送消息时指定推送模板。

离线推送用于提醒用户有新消息，聊天消息仍由 SDK 在重新上线后同步。收到通知不等于 SDK 已收到对应的完整消息，推送中的离线消息数也不等同于会话实际未读数。

## 前提条件

### SDK 与运行环境

- 已 [开启和配置 Agora Chat 服务](https://docs.agora.io/en/realtime-media/im/get-started/enable)，完成 [Web SDK 接入](../integration.html)，并了解 [使用限制](limitation.html)。
- 已完成 [SDK 初始化](../initialization.html#初始化-sdk)，并注册 `PushManager`，可通过 `client.pushManager` 访问推送接口；Token 上传和推送设置接口需要在登录成功后调用。

### 推送证书与系统权限

在厂商平台注册应用、开通推送服务，然后在 [Agora Console](https://console.agora.io/) 配置对应的推送证书或通道凭据。客户端使用的证书名称、应用标识及推送环境应与配置一致。

To upload the FCM push certificate to Agora Console:

1. In [Agora Console](https://console.agora.io/), select your project from the **Project** list at the top of the page.
2. In the sidebar, click **RTC Services**, then click **Open Chat Console** on the **Chat** card.
3. In the Chat Console sidebar, click **Push Certificate**, then click **Create**.
4. Set **Provider** to **Google**, configure the following fields, then click **Save**.

FCM 证书使用 **V1** 类型。**Private Key** 为 Firebase 项目的服务账号 JSON 私钥文件，**Certificate Name** 为 FCM Sender ID，应与客户端使用的证书名称一致。

原生 App 还需按系统要求申请通知权限，并确认通知渠道允许展示通知。获取 Token 或完成上传，不代表已获得通知展示权限。

## 离线推送过程

1. 应用通过已接入的推送服务获取设备 Token，并将 Token、设备标识及对应的证书名称上传至 Chat server，与 Agora Chat 账号绑定。
2. 用户离线后，Chat server 结合推送设置和多设备策略，判断是否向该设备发送通知。
3. 满足条件时，Chat server 将通知交给对应的第三方推送服务，再由该服务投递到设备。
4. 用户重新打开应用并登录成功后，SDK 同步离线期间的聊天消息，应用据此刷新会话和聊天页面。

离线推送的流程说明，参见 [Offline push overview](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/offline-push/overview)。

## Token 管理

### 手动上传 Token

应用已取得有效的设备推送 Token 时，可以调用 `uploadPushToken()` 上传。SDK 不负责注册第三方推送服务或申请通知权限。`deviceId` 为 SDK 当前登录终端的设备标识，可通过 `client.getClientResource()` 获取；`notifierName` 为 [Agora Console](https://console.agora.io/) 中的推送证书名称或对应通道标识，`deviceToken` 为推送服务返回的设备 Token，三者均不能为空。

```typescript
const deviceId = client.getClientResource();
if (!deviceId) {
  throw new Error('Log in before uploading the push token.');
}

await client.pushManager.uploadPushToken({
  deviceId,
  deviceToken: 'push-token-from-provider',
  notifierName: 'your-push-certificate-name',
});
```

调用前需完成 SDK 初始化和登录。成功返回仅表示上传请求完成；Token 更新后需重新上传，并由业务处理获取或上传失败。该接口不负责接入浏览器 Web Push、Service Worker 或原生推送服务。

### 停用推送与退出登录

通过 `uploadPushToken()` 手动上传的 Token，由业务服务端使用原账号、绑定时的设备 ID 和证书名称解除绑定。退出 Web SDK 登录不会自动解除这类绑定。

手动解绑使用服务端 [绑定和解绑推送信息](../../rest/push_information_bind_unbind.html) 接口。

客户端 `uploadPushToken()` 要求非空 Token，不能通过向该接口传空字符串解绑。

## 推送触发条件与消息接收策略

### 在线状态与应用前后台状态

应用进入后台、手机锁屏或浏览器标签页不在前台，不代表用户已离线。客户端与服务器仍保持连接时，消息通过 Agora Chat 连接接收，不会仅因前后台状态变化而触发该设备的离线推送。

是否推送还取决于有效的设备绑定、多设备策略、推送通知方式及免打扰设置。聊天室不支持离线消息推送。测试时应先确认 Token 绑定成功，再保持账号登录并让接收方离线，避免在解绑后测试通知。

### 多设备离线推送策略

同一账号登录多个设备时，多设备推送策略对所有推送通道生效。

To set when Chat sends push notifications to a user who is logged in on multiple devices, select an option under **Multi-device push strategy** on the **Push Certificate** page: **All devices are offline** or **Any device is offline**.

判断某台设备是否收到推送，还需结合账号的多设备推送策略，不能仅凭另一台设备在线就判定所有设备都不会收到推送。多端登录时，被踢下线的设备即使已接入离线推送，也不会再收到该账号的离线推送通知。

## 推送高级功能

完成推送证书配置、SDK 初始化和登录后，可以按需设置推送高级功能： [推送通知方式](push_notification_mode_dnd.html#推送通知方式)、[免打扰模式](push_notification_mode_dnd.html#免打扰模式) 和 [推送模板](push_template.html)。

这些推送高级功能默认开启，如需关闭推送高级功能，请 Contact [support@agora.io](mailto:support@agora.io)。关闭操作会删除高级功能相关的所有配置。

### 推送通知方式

支持接收所有离线消息的通知、仅接收提及当前用户的消息通知，或不接收通知。可在应用级别和单聊、群聊会话级别设置，会话级别设置优先于应用级别设置。

详见 [推送通知方式](push_notification_mode_dnd.html#推送通知方式)。

### 免打扰模式

完成 SDK 初始化并成功登录后，可在应用级别设置每日重复的免打扰时间段或一次性免打扰时长，在单聊、群聊会话级别设置一次性免打扰时长。业务需要在免打扰期间通知指定用户时，可使用强制推送。

详见 [免打扰模式](push_notification_mode_dnd.html#免打扰模式) 和 [强制推送](push_extension.html#强制推送)。

### 推送模板

支持默认模板 `default`、`detail` 及自定义模板，用于配置推送标题和内容。可在 [Agora Console](https://console.agora.io/) 的 **Push Template** 页面配置模板，并在消息发送时通过扩展字段指定模板。

详见 [推送模板](push_template.html)。

### 推送语言与扩展功能

支持设置离线推送的首选语言，配合消息翻译展示相应语言的消息内容。也可通过消息扩展字段添加自定义推送信息、设置强制推送或发送静默消息。

详见 [设置推送翻译](push_translation.html) 和 [推送扩展功能](push_extension.html)。
