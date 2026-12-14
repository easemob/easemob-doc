# 实现私聊消息收发

## 接入步骤

### 1. 确认接入条件

[先完成账号与 User Token 准备。](/solution/1v1_video/setup_and_access.html)

### 2. 实现首次私聊消息收发

先验证**消息收发**，再进行通话联调。登录 IM 后发送文本消息，确认送达、已读与审核行为正常。三端 API 的形式不同，但语义一致：单聊 `to` 填对方 userId，消息送达后落库、参与漫游与未读计数。

:::: tabs#code

@tab Android


```kotlin
import com.hyphenate.chat.EMClient
import com.hyphenate.chat.EMMessage
import com.hyphenate.chat.EMMessageListener

// 发送：单聊 to 填对方 userId；createTextSendMessage(content, username) 默认即单聊
val msg = EMMessage.createTextSendMessage("嗨，刚刷到你的主页", "u_2b7c40de")
EMClient.getInstance().chatManager().sendMessage(msg)

// 接收：登录成功后注册消息监听。接口中只有 onMessageReceived 是抽象方法，
// 其余回调（onCmdMessageReceived / onMessageRead / onGroupMessageRead 等）均有默认实现，按需覆写
private val msgListener = object : EMMessageListener {
    override fun onMessageReceived(messages: List<EMMessage>) {
        // 按会话聚合、刷新未读
    }
}
EMClient.getInstance().chatManager().addMessageListener(msgListener)
```


@tab iOS


```swift
import HyphenateChat

// 发送：单聊会话 ID 即对方 userId（init 只有 conversationID、body、ext 三个参数）
let body = EMTextMessageBody(text: "嗨，刚刷到你的主页")
let msg = EMChatMessage(conversationID: "u_2b7c40de", body: body, ext: nil)
msg.chatType = .chat                        // 单聊；群聊 / 聊天室改为 .groupChat / .chatRoom
EMClient.shared().chatManager?.sendMessage(msg, progress: nil) { _, error in
    if let error = error { print("send failed: \(error.errorDescription ?? "")") }
}

// 接收：登录成功后添加代理，实现 EMChatManagerDelegate
EMClient.shared().chatManager?.add(self, delegateQueue: nil)
// func messagesDidReceive(_ messages: [EMChatMessage]) { /* 按会话聚合、刷新未读 */ }
```


@tab Web


```javascript
import WebIM from "easemob-websdk";

const conn = new WebIM.connection({
  appKey: "your_org#your_app",       // App Key 是公开标识，可放前端
});

await conn.open({ user: "u_8f3a91c2", accessToken: token });

// 单聊：to 填对方 userId，chatType 固定 singleChat，type 固定 txt
const msg = WebIM.message.create({
  type: "txt",
  msg: "嗨，刚刷到你的主页",
  to: "u_2b7c40de",
  chatType: "singleChat",
});
await conn.send(msg);
```


::::

:::tip
**验收条件：** 对端能收到并落库；未读红点随会话已读清除；命中敏感词的消息被拦截或替换。全部通过后再进行通话联调。
:::

官方文档入口：快速开始 [Android](https://doc.easemob.com/v4/android/quickstart.html)｜[iOS](https://doc.easemob.com/v4/ios/quickstart.html)｜[Web](https://doc.easemob.com/v4/web/quickstart.html)；发送消息 [Android](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)；会话已读回执 [Android](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)。

### 3. 接入单聊会话与消息

#### 单聊会话

（文字主线）

视频社交通常先通过**单聊会话**完成问候、表情和语音交流，并约定通话时间，再发起视频通话。会话是两条主线的共用容器，会话能力为后续通话提供用户关系与历史消息。

:::: tabs#code

@tab Android（CallKit）


单聊会话以**对方 userId** 为键，不需要业务侧再建一张会话表；本地会话列表、未读数、置顶、免打扰都由 SDK 维护。单聊**默认允许陌生人之间发消息**，如果应用仅允许好友互聊，需要在控制台开启“好友关系检查”，否则陌生人可直接私信。

```bash
curl -X POST 'https://a1.easemob.com/your_org/your_app/messages/users' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "from": "u_8f3a91c2",
    "to": ["u_2b7c40de"],
    "type": "txt",
    "body": { "msg": "刚看到你的主页，聊聊？" },
    "sync_device": true
  }'
```


@tab Web（CallKit）


单聊会话以**对方 userId** 为键，不需要业务侧再建一张会话表；本地会话列表、未读数、置顶、免打扰都由 SDK 维护。单聊**默认允许陌生人之间发消息**，如果应用仅允许好友互聊，需要在控制台开启“好友关系检查”，否则陌生人可直接私信。

```bash
curl -X POST 'https://a1.easemob.com/your_org/your_app/messages/users' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '{
    "from": "u_8f3a91c2",
    "to": ["u_2b7c40de"],
    "type": "txt",
    "body": { "msg": "刚看到你的主页，聊聊？" },
    "sync_device": true
  }'
```

```javascript
// 发送：先用 WebIM.message 创建消息，再交给 connection.send
const msg = WebIM.message.create({
  type: "txt",
  msg: "刚看到你的主页，聊聊？",
  to: "u_2b7c40de",
  chatType: "singleChat",
});
await conn.send(msg);

// 接收：按消息类型注册回调（onTextMessage / onCustomMessage …），并按会话聚合未读
conn.addEventHandler("message", {
  onTextMessage: (message) => {
    renderMessage(message);
  },
});
```


::::

### 4. 处理消息类型、回执与用户关系

#### 消息类型与使用建议

| 类型 | 1V1 场景用途 | 注意事项 |
| --- | --- | --- |
| 文本 | 打招呼、日常聊天、约通话 | 全量过内容审核；跨语种叠加翻译 |
| 图片 | 头像、生活照、作品 | 先压缩再上传，列表用缩略图；审核覆盖图片与图内文字 |
| 语音 | 低门槛交流、长语音留言 | 展示时长；可叠加语音转文字提升可读性 |
| 视频 / 文件 | 短视频、资料 | 限制大小与时长，上传失败要可重试 |
| 位置 | 线下见面、附近场景 | 注意隐私，默认不主动分享 |
| 自定义消息 | 通话邀请、礼物、评价卡片、系统提示 | 用 customEvent 区分语义，便于灰度与埋点 |
| 透传消息 | “正在输入”“已读”等轻指令 | 不存储、不走离线，不能承载关键业务状态 |

#### 回执、漫游与撤回

:::: tabs#code

@tab 通用说明

- **会话已读 vs 单条已读**：进入会话时发一次会话已读回执（Android / iOS 调 `ackConversationRead`，Web 发一条 `type: "channel"` 的会话已读回执消息）即可清红点，成本最低；只有“已读文案”类产品才需要逐条已读回执。

- **消息漫游**：换机、重装、多端登录都要能拉到历史消息；离线消息默认存储 **7 天**，存储时长与套餐相关，上线前确认。

- **撤回与编辑**：撤回默认限制 **2 分钟**内，可在控制台调整（上限 7 天）；编辑消息与表情回复属于增强项，按产品需要开启。

- **本地优先**：消息先落本地再发，弱网时展示“发送中”，失败可重发，避免用户以为丢消息。

官方文档入口：[会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回消息（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。


@tab Web

- **会话已读 vs 单条已读**：进入会话时发一次会话已读回执（Android/iOS 调 `ackConversationRead`，Web 发一条 `type: "channel"` 的会话已读回执消息）即可清红点，成本最低；只有“已读文案”类产品才需要逐条已读回执。

- **消息漫游**：换机、重装、多端登录都要能拉到历史消息；离线消息默认存储 **7 天**，存储时长与套餐相关，上线前确认。

- **撤回与编辑**：撤回默认限制 **2 分钟**内，可在控制台调整（上限 7 天）；编辑消息与表情回复属于增强项，按产品需要开启。

- **本地优先**：消息先落本地再发，弱网时展示“发送中”，失败可重发，避免用户以为丢消息。

官方文档入口：[会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回消息（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。


::::

#### 关系链与安全

- **关注 / 互关**：作为推荐权重与“是否允许呼叫”的软门槛，互关后才开放视频呼叫可减少陌生呼叫带来的骚扰。

- **黑名单双写**：IM 黑名单负责“消息不落地”，业务黑名单负责“不能出现在推荐、不能呼叫”，两处必须同步，否则会出现“拉黑了还能被呼”。

- **举报入口**：会话页与通话页都要常驻举报；举报成功后进入冷却期，期间禁止主动发起聊天与通话。

- **审核处置**：内容审核命中后按等级处置——拦截消息、限时禁言、封禁账号，处置结果回写到业务侧并同步黑名单。

## 可选增值能力

内容审核、消息翻译、语音转文字与即时推送：控制台开通 + 一处调用，不需要改服务端架构、不需要自建模型服务。单独成章，是为了不把它们混进开发排期。

### 增值服务开通与接入要求

| 能力 | 开通位置 | 要写的代码 | 触发位置 | 是否必做 |
| --- | --- | --- | --- | --- |
| 内容审核 | 控制台 → 增值服务 | 0 行（可选：接回调做处置） | IM 服务端自动送审 | 必做（合规） |
| 消息翻译 | 控制台 → 增值服务 | 按需：1 个调用或 1 个按钮 | 文本消息发送/展示时 | 可选（跨语言才开） |
| 语音转文字 | 控制台 → 增值服务 | 1 行 SDK 调用 | 点击语音消息“转文字” | 可选（体验项） |
| 即时推送 | 控制台 → 增值服务 | 1 次 REST 调用 | 召回、活动、系统公告 | 可选（运营需要） |

:::tip
**实施建议：** 审核服务应在提审前 1 天开通，并完成回调验证；翻译与转文字放到体验优化阶段，先用试用额度验证效果，再决定是否长期开通。审核、翻译与转文字都不占客户端主流程的开发工时。即时推送是由服务端调用，联调工作量为 0.5 人日。
:::

### 内容审核（合规必开）

社交产品的合规基线。内容审核**开通即用、无需额外集成**，按单聊/群聊/聊天室维度分别配置规则，支持文本、图片、音频、视频四类消息。官方文档：[内容审核总览](https://doc.easemob.com/value-added/moderation/moderation_overview.html)。

#### 开通与配置

1. 控制台 **增值服务 > 内容审核** 开通，首次开通含 **7 天免费试用**。

2. 配置审核维度：单聊（1V1 主要场景）、群聊、聊天室，分别设定规则。

3. 配置处置策略：拦截 不下发 / 替换 命中即替换提示文案 / 放行并记录 仅入库供人工复核。

4. 配置自定义词库与图片黑名单，覆盖行业特有敏感词与导流话术。

5. 填写审核结果回调地址，接收命中结果做二次处置（如累计违规封禁）。

#### 检测能力

| 模态 | 可识别 | 1V1 场景建议 |
| --- | --- | --- |
| 文本 | 涉政、违禁、暴恐、色情、辱骂、广告导流 + 自定义词库 | 全量审核，命中即拦截并计入违规分 |
| 图片 | 涉政、违禁、暴恐、色情、广告、图片内违规文字 | 头像/相册单独送审，避免“资料页违规” |
| 音频 | 涉政、违禁、暴恐、色情、辱骂、广告、娇喘 | 语音留言必审；通话内音频建议叠加实时审核能力 |
| 视频 | 涉政、违禁、暴恐、色情、辱骂、广告、LOGO 水印 | 短视频/录制回放审核 |

:::tip
**注意能力边界：** 内容审核针对 **消息**（文本/图片/音频/视频文件）。1V1 通话中的 **实时画面** 不在消息审核范围内，如需通话内容留证与审核，需另行接入 RTC 侧的音视频处理/录制能力并做送审，二者是两套链路。
:::

#### 审核结果回调处理

回调应做到**幂等**（同一 `msgId` 多次投递只处理一次）与**可追溯**（保留原始结果与处置动作）。典型处置：

- 累计 N 次违规 → 限制呼叫/私信 24 小时；

- 严重违规 → 封禁账号并清理资料页；

- 仅广告导流 → 替换文案 + 降低推荐权重，不立即封禁账号。

官方文档入口：[开通内容审核](https://doc.easemob.com/value-added/moderation/moderation_enable.html)｜[配置审核规则](https://doc.easemob.com/value-added/moderation/moderation_rule_config.html)｜[消息审核机制](https://doc.easemob.com/value-added/moderation/moderation_mechanism.html)｜[审核回调通知](https://doc.easemob.com/value-added/moderation/moderation_record_callback.html)｜[审核回调事件（服务端）](https://doc.easemob.com/document/server-side/callback_moderation.html)。

### 消息翻译（跨语言）

消息翻译适用于跨语种社交：接收方按需翻译，或发送方设置目标语言后自动翻译。官方文档：[消息翻译总览](https://doc.easemob.com/value-added/translation/message_translation_overview.html)。

| 方式 | 行为 | 适用 |
| --- | --- | --- |
| 按需翻译 | 接收方点击“翻译”，结果只在本端展示，不回传对端 | 用户主动触发，调用量可控 |
| 自动翻译 | 发送前翻译，原文与译文一起下发 | 跨语种好友聊天，适合该场景 |
| 服务端接口 | 翻译消息内容、获取翻译语言列表、检测源语言 | 批量处理、离线补翻、内容审核前置 |

- 仅支持**普通文本消息**，复合消息与其中的文本体不支持；

- 单次请求上限 **10,000 字符**；

- 目标语言需使用服务支持的语言编码，可通过语言列表接口获取。

官方文档入口：[翻译消息内容](https://doc.easemob.com/document/server-side/message_translation_text.html)｜[获取翻译语言列表](https://doc.easemob.com/document/server-side/message_translation_language_list.html)｜[检测文本源语言](https://doc.easemob.com/document/server-side/message_translation_detect.html)｜[Android 集成](https://doc.easemob.com/document/android/message_translation.html)｜[iOS 集成](https://doc.easemob.com/document/ios/message_translation.html)｜[Web 集成](https://doc.easemob.com/document/web/message_translation.html)｜[HarmonyOS 集成](https://doc.easemob.com/document/harmonyos/message_translation.html)。

### 语音消息转文字

语音转文字功能可将语音消息转换为文本，便于在不方便播放音频的场景中查看消息内容。推荐使用标准 **MP3** 格式语音消息以获得更稳定的识别效果。官方文档：[语音转文字](https://doc.easemob.com/value-added/stt/)｜[Android 集成](https://doc.easemob.com/value-added/stt/voice_to_text_android.html)｜[iOS 集成](https://doc.easemob.com/value-added/stt/voice_to_text_ios.html)｜[Web 集成](https://doc.easemob.com/value-added/stt/voice_to_text_web.html)｜[HarmonyOS 集成](https://doc.easemob.com/value-added/stt/voice_to_text_harmonyos.html)｜[计费说明](https://doc.easemob.com/value-added/stt/speech_to_text_billing.html)。

:::tip
**版本门槛：** Android / iOS / Web 需 IM SDK **4.21.0 及以上**（HarmonyOS chatsdk **1.13.0 及以上**）。Android 上 IM SDK 与 CallKit 版本需配套，例如使用 4.21.0 的 `voiceMessageToText`，需要将 `hyphenate-chat` 与 `chat-call-kit` 同时升级到 4.21.0。
:::

:::: tabs#code

@tab Android

```kotlin
EMClient.getInstance().chatManager().voiceMessageToText(message, object : EMValueCallBack<String> {
    override fun onSuccess(value: String) {
        // value 为识别结果；也可从 EMVoiceMessageBody#text 读取已持久化文本
    }
    override fun onError(code: Int, msg: String) { }
})
```

@tab iOS

```swift
EMClient.shared().chatManager?.voiceMessageToText(message) { text, error in
    if let error = error {
        print("failed: \(error.errorDescription ?? "")")
        return
    }
    let persisted = (message.body as? EMVoiceMessageBody)?.text
    print(text ?? "", persisted ?? "")
}
```

@tab Web

```javascript
const body = { type: 'audio', url: audioUrl };   // URL 需可解析出 fileId
try {
  const res = await conn.voiceMessageToText(body);
  console.log(res.data?.text);
} catch (e) {
  console.error(e.type, e.message);
}
```

::::

语音转文字属增值服务，需先在控制台开通；开通方式与可用额度请联系环信商务确认。

### 即时推送（运营触达）

即时推送是环信提供的运营型推送服务，支持单用户、批量、标签、全量四种形态。它与 IM 自身的离线推送是两种能力，分别配置：**离线推送负责“消息 / 来电必达”，已在建立单聊与通知链路（CallKit：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)；自建信令：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)、[HarmonyOS](/solution/1v1_video/implement_private_chat.html#单聊会话)）说明；即时推送负责“运营触达”**，不能互相替代。官方文档：[即时推送服务介绍](https://doc.easemob.com/value-added/push/push_overview.html)｜[开通服务](https://doc.easemob.com/value-added/push/push_activate.html)｜[发送推送通知](https://doc.easemob.com/value-added/push/push_send_notification.html)。

| 能力 | 典型用途 | 接口形态 |
| --- | --- | --- |
| 向单个用户推送 | 召回提醒、审核结果通知 | 同步 / 异步 REST 接口 |
| 批量推送多用户 | 活动开奖、任务奖励到账 | 异步批量接口 |
| 按标签推送 | 按兴趣标签/城市定向触达 | 标签任务接口 |
| 全量推送 | 版本更新、规则变更公告 | 全量任务接口 |

:::tip
即时推送不承担来电唤醒：被叫离线时的来电提醒仍由建立单聊与通知链路（CallKit：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)；自建信令：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)、[HarmonyOS](/solution/1v1_video/implement_private_chat.html#单聊会话)）的离线推送完成。两条通话路线都可以用它发送未接来电提醒、审核结果与召回，但不能将其作为离线推送使用。
:::

#### 推送通知配置要点

```json
{
  "strategy": 3,                          // 3=在线走环信通道，离线走厂商通道
  "pushMessage": {
    "title": "有人想和你视频",              // ≤ 32 字符（一个汉字算 2 个字符）
    "content": "小 A 正在呼叫你",            // ≤ 100 字符
    "ext": { "callId": "c_20261124_001", "scene": "match" }   // 自定义扩展，≤ 10 组键值
  }
}
```

:::tip
全量推送与标签推送会创建推送任务：同一统计周期（5 分钟）内并发运行数上限 **3 个**，超出报错；需要更高并发联系商务。
:::

`ext` 用来决定点击后的路由：做来电补提醒时带 `callId`，客户端点击后校验该通话是否仍然有效，避免“点开已过期来电”；活动、召回类用 `scene` / `campaignId` 等字段跳转对应页面。需要跳转指定页面时，用 `config.clickAction` 配置点击动作。

官方文档入口：[推送任务](https://doc.easemob.com/value-added/push/push_task.html)｜[标签管理](https://doc.easemob.com/value-added/push/push_tag_mgmt.html)｜[推送数据统计](https://doc.easemob.com/value-added/push/push_statistics.html)｜[推送常见错误码](https://doc.easemob.com/document/server-side/push_error.html)｜[离线推送回调事件](https://doc.easemob.com/document/server-side/callback_offline_push.html)。

## 下一步

- [使用 CallKit 实现通话](/solution/1v1_video/integrate_callkit.html)
- [离线来电与异常处理](/solution/1v1_video/offline_and_recovery.html)
