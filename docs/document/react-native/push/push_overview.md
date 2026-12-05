# 离线推送概述

<Toc />

## 功能说明

即时通讯 IM 支持通过第三方推送服务，在用户离线时向设备发送消息通知。React Native 的 Android 应用可接入 Google FCM、华为、荣耀、小米、OPPO、vivo 和魅族推送，iOS 应用可接入 APNs。iOS PushKit 用于 VoIP 场景，需单独配置。

离线推送通知用于提醒用户有新消息。用户重新打开应用并登录成功后，SDK 会接收离线期间的消息。推送通知与 IM 消息同步是两个过程，收到推送通知不等于 SDK 已收到对应的完整消息，推送中的离线消息数也不等同于会话实际未读数。

如需体验离线推送功能，请在 [环信官网](https://www.easemob.com/download/demo) 下载即时通讯 IM 的 Demo。

## 前提条件

### SDK 与运行环境

- 已 [开启和配置即时通讯服务](/product/console/app_create.html)，获取有效的 App Key，并完成 [React Native SDK 接入](/document/react-native/integration.html)。
- 已了解即时通讯 IM 的 [使用限制](/product/limitation.html)。
- 设备满足所选推送通道的使用条件：

| 推送通道 | 设备与运行环境要求 |
| :--- | :--- |
| Google FCM | Android 设备支持并启用 Google Play 服务，且可以连接 Google 服务器。 |
| 华为、荣耀、小米、OPPO、vivo、魅族 | 使用支持对应厂商推送服务的 Android 设备。 |
| APNs | 使用 iOS 设备，并配置正确的推送能力、应用签名和推送环境。 |
| PushKit | 适用于 iOS VoIP 场景，需单独配置 PushKit 证书并注册获取 Token。 |

### 厂商推送与控制台配置

在厂商开发者平台注册应用并开通推送服务，然后在 [环信控制台](https://console.easemob.com/user/login) 配置对应的推送证书或厂商凭据，并确保与客户端使用的应用、推送项目及环境一致。

### 系统通知权限

按 Android、iOS 系统版本及推送服务要求，配置并申请通知权限，确认系统设置已允许应用展示通知。Android 13 及以上版本需处理通知运行时权限，Android 通知渠道也需允许展示通知。

设备已获取 Token 或完成 Token 绑定，不代表通知展示权限已开启。

### 厂商集成文档入口

| 配置内容 | 参考文档 |
| :--- | :--- |
| 环信控制台证书配置 | [上传推送证书](push_easemob_console.html) |
| Android 厂商工程配置 | [FCM](/document/android/push/push_fcm.html)、[华为](/document/android/push/push_huawei.html)、[荣耀](/document/android/push/push_honor.html)、[小米](/document/android/push/push_xiaomi.html)、[OPPO](/document/android/push/push_oppo.html)、[vivo](/document/android/push/push_vivo.html)、[魅族](/document/android/push/push_meizu.html) |
| iOS APNs 工程配置 | [集成 APNs 推送](/document/ios/push/push_apns.html) |

原生平台文档用于参考依赖、应用标识、签名、权限和回调等工程配置；React Native SDK 的初始化及 Token 绑定使用下文的接口。如果有海外使用场景，建议 Android 端接入 FCM；如需覆盖多个品牌设备，可按业务需要集成多个厂商通道。

### 配置推送接口

React Native SDK 5.x 的配置流程为：完成推送服务的工程配置，在 SDK 初始化阶段配置 iOS 证书名称，然后在登录成功且取得推送 Token 后绑定设备。Android 端的厂商推送凭据在绑定时传入，不通过 `ChatOptions` 配置。

1. 在 SDK 初始化前通过 `ChatOptions#withAppKey` 创建配置对象。以下示例配置 iOS 的 APNs 证书名称；Android 会忽略该字段。

```typescript
async function initializeImSdk(): Promise<void> {
  try {
    const options = ChatOptions.withAppKey({
      appKey: '<org_name>#<app_name>',
      // iOS：填写环信控制台配置的 APNs 证书名称，仅初始化时生效
      apnsCertName: 'your_apns_cert_name',
      // 如需 iOS VoIP 推送，还需在此配置独立的 PushKit 证书名称
      // pushKitCertName: 'your_pushkit_cert_name',
    });

    // 初始化 SDK；推送 Token 通过 ChatClient 绑定，无需创建管理器
    await ChatClient.getInstance().init(options);
  } catch (error: unknown) {
    console.error('初始化 SDK 失败：', error);
  }
}
```

2. 使用 `ChatClient#loginWithToken` 登录。`userToken` 是由业务服务器获取或按环信规则生成的 IM 用户登录 Token，不是推送 Device Token。

```typescript
async function loginIm(userId: string, userToken: string): Promise<void> {
  try {
    // 使用 IM 用户登录 Token 登录
    await ChatClient.getInstance().loginWithToken(userId, userToken);
  } catch (error: unknown) {
    console.error('登录失败：', error);
  }
}
```

3. 通过推送插件或原生推送 SDK 获取设备 Token，并在 IM 登录成功后调用 `ChatClient#bindDeviceToken`。下面的方法供不同平台的推送 Token 获取/更新回调使用，按当前运行平台选择调用。

```typescript
// Android：deviceToken 为选定厂商返回的 Token，notifierName 为厂商凭据
// 例如 FCM 传 Sender ID，华为传 App ID，VIVO 传 appId#appKey
async function bindAndroidPushToken(
  deviceToken: string,
  notifierName: string
): Promise<void> {
  try {
    // 向环信服务器绑定厂商推送凭据和设备 Token
    await ChatClient.getInstance().bindDeviceToken({
      deviceToken,
      notifierName,
    });
  } catch (error: unknown) {
    // 根据错误码排查问题，不输出完整设备 Token
    console.error('绑定 Android 推送 Token 失败：',
      error instanceof ChatError ? error.code : '未知错误');
  }
}

// iOS：deviceToken 为 APNs 返回的 Device Token
async function bindApnsToken(deviceToken: string): Promise<void> {
  try {
    // 绑定 APNs Token，不传 notifierName，证书名使用初始化时的配置
    await ChatClient.getInstance().bindDeviceToken({ deviceToken });
  } catch (error: unknown) {
    // 检查登录状态、初始化证书名称及 Token 是否正确
    console.error('绑定 APNs Token 失败：',
      error instanceof ChatError ? error.code : '未知错误');
  }
}
```

若 Token 在登录前已获取，应用可先保存该 Token，在登录成功后再调用绑定接口；Token 更新后同样需要绑定最新值。绑定接口返回成功表示推送信息绑定成功，不代表系统通知权限已开启，也不保证每条通知均能送达，应在真实设备上验证离线推送。

### iOS PushKit 推送

VoIP 推送使用独立的证书和 Token，配置流程如下：

1. 初始化 SDK 时，通过 `ChatOptions.pushKitCertName` 配置环信控制台中的 PushKit 证书名称。
2. 通过 `PKPushRegistry` 获取 PushKit Token，并转换为十六进制字符串。
3. 用户登录成功后，调用 `ChatClient#bindPushKitToken` 绑定该 Token。普通推送的 `bindDeviceToken` 不用于绑定 PushKit Token。

保持登录状态时，如需单独解绑 PushKit Token，调用 `ChatClient#unbindPushKitToken`。这两个 PushKit 接口仅在 iOS 生效，其他平台调用不做处理。登出时的解绑规则见 [退出登录与 Token 解绑](#退出登录与-token-解绑)。

### 混淆配置

如果你在 React Native 工程的 Android 应用模块中开启了 R8/ProGuard 代码混淆，请将以下规则添加到应用的混淆配置文件（例如 `android/app/proguard-rules.pro`）中，并确保发布构建使用该文件：

```proguard
-keep class com.hyphenate.** {*;}
-dontwarn com.hyphenate.**
```

此外，你还需要根据各厂商开发者平台文档及所用 React Native 推送插件的指引，添加相应第三方推送服务的混淆规则。

## 推送原理

### 推送证书与推送 Token

| 概念 | 作用 |
| :--- | :--- |
| 推送证书 | 环信服务器调用第三方推送服务所需的证书或凭据配置。客户端使用的证书名称及厂商凭据需与控制台配置对应。 |
| 推送 Token（Device Token） | 推送服务为应用实例生成的标识，用于确定通知目标。应用获取后，需将其与当前 IM 账号绑定。 |

React Native IM SDK 不负责接入厂商推送 SDK、申请通知权限或获取普通推送 Token。应用需集成推送插件或原生推送 SDK，获取 Token 后，在 IM 登录成功时调用 `ChatClient#bindDeviceToken` 完成绑定。推送 Token 与 `loginWithToken` 使用的 IM 用户登录 Token 不同，不能混用。

若 Token 在 IM 登录前已获取，可先由应用保存，登录成功后再绑定；Token 更新后需及时绑定最新值。绑定成功仅表示推送信息已提交成功，不代表通知权限已开启，也不保证每条通知都能送达。

### 推送通道选择

React Native 应用应根据已集成的推送服务和设备支持情况选择通道，并在厂商 Token 获取、更新回调中完成绑定。SDK 不会仅凭 React Native 的初始化配置自动检测并注册所有 Android 厂商推送服务。

### Android 平台离线推送

Android 端通过已集成的厂商推送服务接收通知，流程如下图所示：

![Android 离线推送原理](/images/android/push/push_android_understand.png)

消息推送的完整流程如下：

1. 用户 B（消息接收者）的应用检测设备支持的推送渠道，即应用已配置的第三方推送服务类型及其使用条件。
2. 用户 B 通过已配置的第三方推送 SDK 从第三方推送服务器请求获取推送 Token。
3. 第三方推送服务器向用户 B 返回推送 Token。
4. 用户 B 向环信服务器上传推送证书对应的厂商凭据和推送 Token。
5. 用户 A 向用户 B 发送消息。
6. 环信服务器检查用户 B 的在线状态。若用户 B 在线，服务器直接将消息投递给用户 B。
7. 若用户 B 离线，环信服务器根据已绑定的推送信息确定使用的推送服务类型，并结合推送设置和多设备策略判断是否推送。
8. 环信服务器将推送通知交给第三方推送服务器。
9. 第三方推送服务器将通知最终投递至用户 B 的设备。

:::tip
推送证书的控制台配置，详见 [上传推送证书](push_easemob_console.html)；客户端 Token 绑定要求，详见下文 [配置推送接口](#配置推送接口)。
:::

### iOS 平台离线推送

iOS 端通过 APNs 接收普通离线推送通知，流程如下图所示：

![iOS 离线推送原理](/images/ios/push/push_ios_1_understand.png)

推送流程如下：

1. 用户 B 向 APNs 推送服务注册，获取推送 Token。
2. APNs 返回推送 Token。
3. 用户 B 向环信服务器上传推送证书名称和推送 Token。
4. 用户 A 向用户 B 发送消息。
5. 环信服务器检查用户 B 是否在线。若在线，环信服务器直接将消息发送给用户 B。
6. 若用户 B 离线，环信服务器判断该用户是否使用了 APNs 推送。
7. 环信服务器将消息发送给 APNs 推送服务器。
8. APNs 推送服务器将消息发送给用户 B。

## 推送触发条件与消息接收策略

### 在线状态与应用前后台状态

应用进入后台或手机锁屏，不代表用户已经离线。客户端与服务器仍保持 IM 长连接时，消息通过长连接接收，不会仅因应用进入后台而触发该设备的离线推送。

是否发送离线推送，由环信服务器结合在线状态、多设备推送策略、推送通知方式及免打扰等配置判断；设备还需已完成有效的推送 Token 绑定。聊天室不支持离线消息推送。

### Android 后台连接与推送

React Native SDK 未提供 Android 原生的 `usePushInBackground` 配置项。应用进入后台后的连接是否可持续保持，仍受系统后台限制及应用保活策略影响，不能仅凭应用处于后台或 Token 已绑定，判断长连接已经断开。

连接仍在线时通过 IM 长连接接收消息；满足离线推送条件后，通知才通过第三方推送通道下发。请正常完成推送集成和 Token 绑定，不要通过登出账号来触发离线推送。

### 断线通知宽限期

自 SDK 5.2.0 起，发生可恢复的连接断开时，SDK 可能在断线通知宽限期内暂缓触发 `onDisconnected`。宽限期仅影响断开回调的时机，不会延迟实际断开或自动重连，也不是离线推送的额外等待时间。

SDK 5.2.0 及以上版本可调用 `ChatClient.getInstance().getConnectionState()` 查询当前连接状态；较早版本可通过 `ChatClient.getInstance().isConnected()` 判断当前是否已连接。不能仅凭是否收到断开回调判断连接是否仍然在线。完整规则见 [配置断线通知宽限期](/document/react-native/connection.html#配置断线通知宽限期)。

### 多设备离线推送策略

同一账号登录多个设备时，可在 [环信控制台](https://console.easemob.com/user/login) 的 **证书管理** 页面配置以下策略，该配置对所有推送通道生效：

- 所有设备均离线时，才发送推送消息。
- 任一设备离线时，即向满足推送条件的离线设备发送推送消息。

判断某台设备是否收到推送，还需结合账号的多设备推送策略，不能仅凭另一台设备在线就判定所有设备都不会收到推送。多端登录时，被踢下线的设备即使已接入离线推送，也不会再收到该账号的离线推送通知。

![多设备离线推送策略](/images/android/push/push_multidevice_policy.png)

### 退出登录与 Token 解绑

调用 `ChatClient.getInstance().logout()` 退出 IM 登录时，可选的位置参数 `unbindDeviceToken` 默认为 `true`：

| 参数值 | 行为 |
| :--- | :--- |
| `true`（默认） | 请求在退出登录时解绑设备推送 Token。解绑成功后，不再通过该绑定接收此账号的离线推送通知。 |
| `false` | 退出 IM 登录并保留推送 Token 绑定。证书和 Token 有效且满足服务端推送条件时，设备仍可能收到此账号的离线推送通知。 |

例如，`ChatClient.getInstance().logout(false)` 表示不解绑 Token。退出登录与被踢下线是不同场景，不能直接套用相同的推送行为。接口说明见 [退出登录](/document/react-native/login.html#退出登录)。

iOS 端未配置 `ChatOptions.apnsCertName` 时，当前实现会跳过登出时的 Token 解绑。若仅使用 PushKit 且需要解绑，应先调用 `ChatClient#unbindPushKitToken`，确认成功后再登出。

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
