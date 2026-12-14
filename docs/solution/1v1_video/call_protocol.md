# 参考呼叫协议

## RTC 凭证与频道规划

#### 接口与参数约定

- `App ID` 可放客户端配置；Token 鉴权密钥只放服务端，客户端仅获取服务端签发的 RTC Token；获取路径可在环信控制台的应用管理 / 实时音视频配置中查看。

- 一次通话一个频道：`channel = "vc_" + callId`；`uid` 用 userId 的稳定数字哈希，并与 IM userId 建映射落库。

- RTC Token 按“频道 + uid”签发，有效期建议 ≤ 2 小时；长通话在到期前由服务端续签。

官方文档入口：[管理鉴权方式](https://docs.shengwang.cn/introduction/user-guides/manage-authentication)｜[使用 Token 鉴权](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[RTC 概览](https://docs.shengwang.cn/zh-CN/realtime-media/rtc)。

## 服务端编排接口

#### 接口与参数约定

| 接口 | 作用 | 关键返回 |
| --- | --- | --- |
| `POST /call/create` | 在线 / 黑名单 / 忙碌 / 频次校验 → 生成 `callId`、`channel`、`uid`、RTC Token → 落库 | `callId`、`channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/accept` | 校验有效期与忙碌锁，发放入会凭证 | `channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/rtc-token/renew` | 校验本端身份与通话状态，续签当前频道和 UID 的 RTC Token | `rtcToken` |
| `POST /call/{callId}/heartbeat` | 客户端每 15s 上报存活 | `ttl` |
| `POST /call/{callId}/end` | 释放忙碌锁、写通话记录 | — |

:::tip
频道名、`uid`、RTC Token 一律由服务端生成并落库；客户端自行生成这些参数会导致对账、留证和封禁记录无法追溯。
:::

`/call/*` 属于业务接口，不占 IM 配额；需在业务网关单独限流。

## 邀请、通知与控制信令

:::: tabs#code

@tab Android


- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端无需重复存储；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成以下配置：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不进入通话页面。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页通过状态同步关闭。


消息收发、回执与漫游的官方文档入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

邀请使用带 `callId`、`channel`、`media` 的文本消息；若不希望邀请进入会话列表，可改用可离线存储的自定义消息。接听、拒绝和挂断使用 CMD，不参与回执或漫游。

自建信令中的呼叫校验由 `/call/create` 完成，包括在线状态、拉黑、忙碌、额度与频次。来电通知点击后调用 `/call/{callId}` 校验通话是否仍有效，过期时显示“来电已结束”。离线推送沿用 APNs / 厂商通道和 Device Token 上传流程。


@tab Web


- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端无需重复存储；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成以下配置：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不进入通话页面。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页通过状态同步关闭。

- **Web 端**：Web SDK 不支持离线推送，页面关闭后的消息与来电靠重登后的消息漫游补齐；需要运营型强提醒时，用 [即时推送（运营触达）](/solution/1v1_video/implement_private_chat.html#即时推送-运营触达) 补充。

消息收发、回执与漫游的官方文档入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

邀请使用带 `callId`、`channel`、`media` 的文本消息；若不希望邀请进入会话列表，可改用可离线存储的自定义消息。接听、拒绝和挂断使用 CMD，不参与回执或漫游。

自建信令中的呼叫校验由 `/call/create` 完成，包括在线状态、拉黑、忙碌、额度与频次。来电通知点击后调用 `/call/{callId}` 校验通话是否仍有效，过期时显示“来电已结束”。离线推送沿用 APNs / 厂商通道和 Device Token 上传流程。


::::

## 下一步

- [自定义 IM 信令接入](/solution/1v1_video/implement_im_signaling.html)
- [离线来电与异常处理](/solution/1v1_video/offline_and_recovery.html)
