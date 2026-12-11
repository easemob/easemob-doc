# 离线推送概述

## 功能说明

即时通讯 IM 支持通过 HarmonyOS Push Kit，在用户离线时向设备发送消息通知。HarmonyOS IM SDK 已集成 Push Token 的获取和上传逻辑，应用需完成 Push Kit、推送证书、Client ID 和通知权限配置。

离线推送通知用于提醒用户有新消息。用户重新打开应用并登录成功后，SDK 会接收离线期间的消息。推送通知与 IM 消息同步是两个过程，收到通知不等于 SDK 已收到对应的完整消息，推送中的离线消息数也不等同于会话实际未读数。

如需体验离线推送功能，请在 [环信官网](https://www.easemob.com/download/demo) 下载即时通讯 IM 的 Demo。

## 前提条件

### SDK 与运行环境

- 已 [开启和配置即时通讯服务](/product/console/app_create.html)，获取有效的 App Key，并完成 [HarmonyOS SDK 接入](/document/harmonyos/integration.html)。
- 已了解即时通讯 IM 的 [使用限制](/product/limitation.html)。
- 已在 [AppGallery Connect](https://developer.huawei.com/consumer/cn/service/josp/agc/index.html) 创建对应应用并开通 Push Kit，使用支持该服务的 HarmonyOS 设备。

### 厂商推送与控制台配置

申请服务账号密钥，在 [环信控制台](https://console.easemob.com/user/login) 添加 HarmonyOS 推送证书，证书名称填写应用的 Client ID，并上传服务账号密钥 JSON 文件。

| 概念 | 作用 |
| :--- | :--- |
| 推送证书 | 环信服务器调用 HarmonyOS Push Kit 所需的配置，包括证书名称和服务账号密钥。 |
| 推送 Token（Device Token） | Push Kit 为应用实例生成的标识，由 IM SDK 获取并上传，与当前 IM 账号绑定。 |

客户端 `module.json5` 中的 `client_id`、`ChatOptions#setAppIDForPush` 设置的 Client ID，以及环信控制台中的证书名称，应保持一致。推送 Token 与 `loginWithToken` 使用的 IM 用户登录 Token 不同。

### 系统通知权限

按 HarmonyOS 和 Push Kit 要求处理通知授权，并确认系统设置中已允许应用接收通知。Token 获取或绑定成功，不代表通知展示权限已开启。

### 厂商集成文档入口

申请服务账号密钥、上传证书、配置 Client ID 及监听 Token 绑定结果的完整步骤，见 [集成 HarmonyOS 推送](push_harmony.html)。

### 配置推送接口

1. 在 SDK 初始化前创建 `ChatOptions`，通过 `setAppIDForPush` 设置 Client ID，并完成宿主工程的 `client_id` 配置。
2. 初始化 SDK 后、登录前，通过 `PushManager#addListener` 注册 `PushListener`。使用 `onBindTokenSuccess` 观察绑定成功，通过 `onError` 处理获取或绑定失败。
3. 调用 `ChatClient#loginWithToken` 登录。登录成功后，SDK 自动向 Push Kit 请求 Token，再向环信服务器上传 Token 和 Client ID。
4. 不再需要监听时，通过 `PushManager#removeListener` 移除注册时的同一个监听器对象。

IM 登录成功与 Push Token 绑定成功是两个结果。请以 `onBindTokenSuccess` 确认推送绑定，完整示例见 [监听 Push Token 上传结果](push_harmony.html#步骤五-监听-push-token-上传结果)。

## 推送原理

### Token 获取、上传与更新

SDK 在登录成功后向 Push Kit 请求 Token，取得非空 Token 后发起绑定。当前实现即使发现 Token 与本地保存的值相同，也会重新上传。上传失败会清除本地保存的 Token，并通过 `PushListener#onError` 返回错误。

应用通常无需自行获取或重复上传 Token，但应监听绑定结果，并结合错误检查 Push Kit 配置、Client ID、网络和登录状态。

### 推送流程

![image](/images/harmonyos/push/harmonyos_flowchart.png)

消息推送流程如下：

1. 用户 B 在 SDK 中配置应用的 Client ID。
2. 用户 B 使用 SDK 向环信服务器绑定推送 token。
3. 用户 A 向 用户 B 发送消息。
4. 环信服务器检查用户 B 是否在线。若在线，环信服务器直接将消息发送给用户 B。
5. 若用户 B 离线，环信服务器判断该用户的设备使用的推送服务类型。
6. 环信服务器使用服务账号密钥完成推送接口鉴权，并向 HarmonyOS Push Kit 服务端提交推送请求。
7. HarmonyOS Push Kit 将推送通知下发到用户 B 的设备。

## 推送触发条件与消息接收策略

### 在线状态与应用前后台状态

应用进入后台或手机锁屏，不代表用户已经离线。客户端与服务器仍保持 IM 长连接时，消息通过长连接接收，不会仅因应用进入后台而触发该设备的离线推送。

是否发送离线推送，由环信服务器结合在线状态、多设备推送策略、推送通知方式及免打扰等配置判断；设备还需已完成有效的推送 Token 绑定。聊天室不支持离线消息推送。

### 配置后台消息接收策略

自 SDK 5.2.0 起，可通过 `ChatOptions#setUsePushInBackground(usePushInBackground: boolean)` 配置进入后台后的消息接收策略，通过 `isUsePushInBackground()` 查询开关值。建议在主线程初始化 SDK，并在初始化前设置该配置，由 SDK 监听应用前后台变化。

| `usePushInBackground` | 行为 |
| :--- | :--- |
| `false`（默认） | 不因应用进入后台而按此策略主动断开长连接。后台连接能否持续保持，仍受系统后台限制影响。 |
| `true` | 切入后台时，若当前用户已登录、长连接已建立且已成功绑定推送 Token，SDK 安排约 10 秒后断连；到期仍处于后台且条件满足时执行。之后的消息满足服务端离线推送条件时，通过推送通道下发通知。 |

应用回到前台时，SDK 会取消尚未执行的后台断连任务。若已经因该策略断开，在已初始化、用户仍登录且网络可用时自动重连。若应用持续处于后台，后续连接成功时开关已开启且已绑定 Token，SDK 会直接断开连接，不再等待约 10 秒。

切入后台时不满足条件，不安排该次延迟断连任务。该开关不会自动完成 Push Kit 配置或 Token 绑定，也不保证通知一定送达。推送接入见 [集成 HarmonyOS 推送](push_harmony.html)。

```typescript
const options: ChatOptions = new ChatOptions({
  appKey: 'your-org#your-app'
});
options.setAppIDForPush('your-client-id');
// 完成 Push Kit 和控制台配置后，按业务需要开启后台推送策略。
options.setUsePushInBackground(true);
ChatClient.getInstance().init(context, options);
```

### 确认推送 Token 绑定结果

登录前通过 `PushManager#addListener` 注册 `PushListener`，以 `onBindTokenSuccess(token)` 确认绑定成功，以 `onError(error)` 处理 Token 获取或上传失败。登录成功不代表推送 Token 已绑定，见 [监听 Push Token 上传结果](push_harmony.html#步骤五-监听-push-token-上传结果)。

SDK 根据本地保存的非空推送 Token 判断后台断连条件。当前鸿蒙公开接口未提供 Android 的 `isPushTokenBound()` 查询方法，应用应通过本端监听器观察绑定结果。绑定成功不等于系统通知权限已开启，也不代表每条通知都能送达。

### 后台断连与断线通知宽限期

自 SDK 5.2.0 起，后台断连等待时间和断线通知宽限期是两项独立机制：

| 机制 | 作用与配置 |
| :--- | :--- |
| 后台断连等待时间 | 开启后台推送策略、已登录且已连接、已绑定 Token 时，切入后台约 10 秒后断连；回到前台取消尚未执行的任务。在后台连接成功且满足推送策略条件时直接断连。 |
| 断线通知宽限期 | 本次登录已连接成功后，发生可恢复断开时，SDK 可暂缓触发 `onDisconnected(errorCode)`。默认 10 秒，通过 `ChatOptions#setDisconnectNotifyThreshold` 配置。 |

宽限期只影响回调时机，不会推迟实际断开或自动重连。未收到断开回调不代表长连接仍可用，应通过 `ChatClient#getConnectionState()` 获取实际状态，见 [获取连接状态](../connection.html#获取连接状态)。

宽限期不是离线推送的额外等待时间，不能与后台断连等待时间简单相加来推算通知触发或送达时间。完整规则见 [配置断线通知宽限期](../connection.html#配置断线通知宽限期)。

### 多设备离线推送策略

同一账号登录多个设备时，可在 [环信控制台](https://console.easemob.com/user/login) 的 **证书管理** 页面配置以下策略，该配置对所有推送通道生效：

- 所有设备均离线时，才发送推送消息。
- 任一设备离线时，即向满足推送条件的离线设备发送推送消息。

判断某台设备是否收到推送，还需结合账号的多设备推送策略，不能仅凭另一台设备在线就判定所有设备都不会收到推送。多端登录时，被踢下线的设备即使已接入离线推送，也不会再收到该账号的离线推送通知。

![多设备离线推送策略](/images/android/push/push_multidevice_policy.png)

### 退出登录与 Token 解绑

调用 `ChatClient#logout` 时，`unbindToken` 默认为 `true`：

| 参数值 | 行为 |
| :--- | :--- |
| `true`（默认） | 根据已配置的 Client ID 解绑 Push Token，再退出 IM 登录；若解绑失败，`logout` 返回失败。 |
| `false` | 退出 IM 登录并保留 Token 绑定。证书和 Token 有效且满足推送条件时，设备仍可能收到该账号的离线推送通知。 |

需要保留绑定时，可调用 `ChatClient.getInstance().logout(false)`。退出登录与被踢下线是不同场景，接口说明见 [退出登录](/document/harmonyos/login.html#退出登录)。

## 推送高级功能

### 开通功能

[推送通知方式](push_notification_mode_dnd.html#推送通知方式)、[免打扰模式](push_notification_mode_dnd.html#免打扰模式) 和 [推送模板](push_template.html) 属于可选的高级功能。使用前需在 [环信控制台](https://console.easemob.com/user/login) 免费开通，操作步骤见 [开通功能](push_notification_mode_dnd.html#开通功能)。

**激活后，如需关闭推送高级功能，必须联系商务；关闭操作会删除高级功能相关的所有配置。**

### 推送通知方式

支持接收所有离线消息的通知、仅接收提及当前用户的消息通知，或不接收通知。可在应用级别和单聊、群聊会话级别设置，会话级别设置优先于应用级别设置。

详见 [推送通知方式](push_notification_mode_dnd.html#推送通知方式)。

### 免打扰模式

完成 SDK 初始化并成功登录后，可设置应用级别和单聊、群聊会话级别的免打扰规则，包括免打扰时间段和免打扰时长。业务需要在免打扰期间通知指定用户时，可使用强制推送。

详见 [免打扰模式](push_notification_mode_dnd.html#免打扰模式)。

### 推送模板

支持默认模板 `default`、`detail` 及自定义模板，用于配置推送标题和内容。可在环信控制台配置模板，并在消息发送或接收侧按需使用。

详见 [推送模板](push_template.html)。

### 推送语言与扩展功能

当前鸿蒙 SDK 未提供离线推送首选语言的设置接口。支持设置推送昵称和通知显示样式，也可通过消息扩展字段添加自定义推送信息、设置强制推送或发送静默消息。

详见 [设置推送通知的显示属性](push_display_attribute.html) 和 [推送扩展字段](/document/server-side/push_extension.html#推送扩展字段)。
