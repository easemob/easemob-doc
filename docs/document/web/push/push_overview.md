# 离线推送概述

## 功能说明

即时通讯 IM 支持通过第三方推送服务，在用户离线时向移动端设备发送消息通知。Web SDK 的 `PushManager` 提供设备 Token 上传、推送通知方式、免打扰模式、推送语言及推送模板等能力。

浏览器与 uni-app 原生 App 的接入方式不同：浏览器中的 IM SDK 不会自动集成移动端推送插件或获取设备 Token；uni-app App 可通过 `easemob-push` UTS 插件接入 Android、iOS 和 HarmonyOS 的原生推送。

离线推送用于提醒用户有新消息，聊天消息仍由 SDK 在重新上线后同步。收到通知不等于 SDK 已收到对应的完整消息，推送中的离线消息数也不等同于会话实际未读数。

## 前提条件

### SDK 与运行环境

- 已 [开启和配置即时通讯服务](/product/console/app_create.html)，完成 [Web SDK 接入](/document/web/integration.html)，并了解 [使用限制](/product/limitation.html)。
- 已注册 `PushManager`，可通过 `client.pushManager` 访问推送接口；Token 上传和推送设置接口需要在登录成功后调用。
- 已根据运行环境选择可用的推送服务。uni-app App 需使用包含推送插件及厂商配置的原生构建包。

### 推送证书与系统权限

在厂商平台注册应用、开通推送服务，然后在 [环信控制台](https://console.easemob.com/user/login) 配置对应的推送证书或通道凭据。客户端使用的证书名称、应用标识及推送环境应与控制台配置一致。

原生 App 还需按系统要求申请通知权限，并确认通知渠道允许展示通知。获取 Token 或完成上传，不代表已获得通知展示权限。证书配置可参考 [Android 推送](/document/android/push/push_overview.html#厂商集成文档入口)、[APNs 推送](/document/ios/push/push_apns.html) 和 [uni-app HarmonyOS 推送](uniapp_push_harmony.html)。

## 离线推送过程

1. 应用通过已接入的推送服务获取设备 Token，并将 Token、设备标识及对应的证书名称上传至环信服务器，与 IM 账号绑定。
2. 用户离线后，环信服务器结合推送设置和多设备策略，判断是否向该设备发送通知。
3. 满足条件时，环信服务器将通知交给对应的第三方推送服务，再由该服务投递到设备。
4. 用户重新打开应用并登录成功后，SDK 同步离线期间的聊天消息，应用据此刷新会话和聊天页面。

Android、iOS 的原理图和流程说明，见 [Android 推送原理](/document/android/push/push_overview.html#消息推送流程) 和 [iOS 推送原理](/document/ios/push/push_overview.html#消息推送流程)。

## 接入与 Token 管理

### 选择接入方式

| 运行环境 | Token 获取与绑定方式 | 集成文档 |
| :--- | :--- | :--- |
| uni-app Android、iOS App | 通过 `setNativePush()` 配置插件与证书映射，由 SDK 在登录后驱动插件获取 Token 并自动绑定。 | [uni-app 原生离线推送](uniapp_push.html) |
| uni-app HarmonyOS App | 通过插件获取 Push Kit Token，再调用 `uploadPushToken()` 手动上传。当前 `setNativePush()` 的自动通道映射不包含鸿蒙通道 `9`。 | [接入 HarmonyOS 推送](uniapp_push_harmony.html) |
| 业务自行接入推送服务的环境 | 应用取得受支持推送服务的设备 Token 后，调用 `uploadPushToken()`。SDK 不负责注册推送服务或申请通知权限。 | [手动上传 Token](#手动上传-token) |

### uni-app Android、iOS 自动绑定

自 SDK 5.1.2 起，可通过 `easemob-push` UTS 插件接入 APNs、FCM、华为、小米、魅族、vivo、OPPO 和荣耀等通道。

1. 完成厂商配置、插件集成和环信控制台证书配置。
2. 调用插件的 `initPushModule()` 读取宿主参数，再通过 `client.pushManager.setNativePush()` 配置插件的 `onRegister`、`unRegister` 和证书映射。
3. 登录前配置时，SDK 在登录完成后启动 Token 注册和绑定；登录后配置时立即启动。通过 `onPushTokenBound` 确认绑定成功，通过 `onPushTokenBindFailed` 处理失败。
4. Token 发生变化时，由插件回调触发 SDK 重新绑定。通知权限、通知点击及角标等操作仍由应用调用插件接口处理。

`setNativePush()` 同步返回，Token 获取和绑定在后台执行；配置函数返回或 IM 登录成功，均不代表推送绑定已成功。完整示例见 [配置原生推送](uniapp_push.html#步骤-3-配置原生推送)。

### uni-app HarmonyOS 手动绑定

`easemob-push` 插件自 0.2.0 起支持 HarmonyOS NEXT 的 Push Kit。应用完成鸿蒙宿主配置后，通过插件取得通道 `9` 的 Token，在 IM 登录成功后调用 `uploadPushToken()` 上传；不要为 `setNativePush()` 添加不存在的鸿蒙证书字段，也不要复用 `certificates.huawei`。

绑定结果以 `uploadPushToken()` 的 Promise 为准，不会触发自动绑定流程的 `onPushTokenBound`。具体代码及解绑方式见 [获取并绑定 Push Token](uniapp_push_harmony.html#获取并绑定-push-token)。

### 手动上传 Token

应用已取得有效的设备推送 Token 时，可以调用以下接口上传。`deviceId` 为稳定的设备标识，`notifierName` 为环信控制台中的推送证书名称或对应通道标识，`deviceToken` 为推送服务返回的设备 Token，三者均不能为空。

```typescript
await client.pushManager.uploadPushToken({
  deviceId: 'device-id',
  deviceToken: 'push-token-from-provider',
  notifierName: 'your-push-certificate-name',
});
```

调用前需完成 SDK 初始化和登录。成功返回仅表示上传请求完成；Token 更新后需重新上传，并由业务处理获取或上传失败。该接口不负责接入浏览器 Web Push、Service Worker 或原生推送服务。

### 停用推送与退出登录

| 接入方式 | 停用或退出时的处理 |
| :--- | :--- |
| `setNativePush()` 自动绑定 | 登录状态下调用 `removePushToken()` 停用并解绑，成功后需再次调用 `setNativePush()` 才会恢复。显式调用 `client.logout()` 时，SDK 会在清理登录状态前限时尝试解绑；解绑失败通过 `onPushTokenRemoveFailed` 通知，随后仍继续退出。 |
| `uploadPushToken()` 手动上传 | 由业务服务端使用原账号、绑定时的设备 ID 和证书名称解除绑定。该绑定不由自动推送控制器管理，`removePushToken()` 或退出登录不会代替业务侧解绑。 |

手动解绑使用服务端 [绑定和解绑推送信息](/document/server-side/push_information_bind_unbind.html) 接口。客户端 `uploadPushToken()` 要求非空 Token，不能通过向该接口传空字符串解绑。完整流程见 [解绑 Push Token](uniapp_push_harmony.html#解绑-push-token)。

## 推送触发条件与消息接收策略

### 在线状态与应用前后台状态

应用进入后台、手机锁屏或浏览器标签页不在前台，不代表用户已离线。客户端与服务器仍保持连接时，消息通过 IM 连接接收，不会仅因前后台状态变化而触发该设备的离线推送。

是否推送还取决于有效的设备绑定、多设备策略、推送通知方式及免打扰设置。聊天室不支持离线消息推送。测试时应先确认 Token 绑定成功，再保持账号登录并让接收方离线，避免在解绑后测试通知。

### 多设备离线推送策略

同一账号登录多个设备时，可在 [环信控制台](https://console.easemob.com/user/login) 的 **证书管理** 页面配置以下策略，该配置对所有推送通道生效：

- 所有设备均离线时，才发送推送消息。
- 任一设备离线时，即向满足推送条件的离线设备发送推送消息。

判断某台设备是否收到推送，还需结合账号的多设备推送策略，不能仅凭另一台设备在线就判定所有设备都不会收到推送。多端登录时，被踢下线的设备即使已接入离线推送，也不会再收到该账号的离线推送通知。

![多设备离线推送策略](/images/android/push/push_multidevice_policy.png)

## 推送高级功能

### 开通功能

[推送通知方式](push_notification_mode_dnd.html#推送通知方式)、[免打扰模式](push_notification_mode_dnd.html#免打扰模式) 和 [推送模板](push_template.html) 属于可选的高级功能。使用前需在 [环信控制台](https://console.easemob.com/user/login) 免费开通，操作步骤见 [开通功能](push_notification_mode_dnd.html#开通功能)。

**激活后，如需关闭推送高级功能，必须联系商务；关闭操作会删除高级功能相关的所有配置。**

### 推送通知方式

支持接收所有离线消息的通知、仅接收提及当前用户的消息通知，或不接收通知。可在应用级别和单聊、群聊会话级别设置，会话级别设置优先于应用级别设置。

详见 [推送通知方式](push_notification_mode_dnd.html#推送通知方式)。

### 免打扰模式

完成 SDK 初始化并成功登录后，可设置应用级别和单聊、群聊会话级别的免打扰规则，包括免打扰时间段和免打扰时长。业务需要在免打扰期间通知指定用户时，可使用强制推送。

详见 [免打扰模式](push_notification_mode_dnd.html#免打扰模式) 和 [强制推送](push_extension.html#强制推送)。

### 推送模板

支持默认模板 `default`、`detail` 及自定义模板，用于配置推送标题和内容。可在环信控制台配置模板，并在消息发送或接收侧按需使用。

详见 [推送模板](push_template.html)。

### 推送语言与扩展功能

支持设置离线推送的首选语言，配合消息翻译展示相应语言的消息内容。也可通过消息扩展字段添加自定义推送信息、设置强制推送或发送静默消息。

详见 [设置推送翻译](push_translation.html) 和 [推送扩展功能](push_extension.html)。
