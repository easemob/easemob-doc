# 实现消息与会话呈现

## 消息与会话呈现

**只用三种消息类型**：文本、图片、语音。会话提示（排队位次、坐席接入、结束通知）全部用 **文本**，由机器人账号发出。

本方案不使用自定义消息承载状态，以避免各端分别实现渲染时遗漏提示。文本消息可由各版本 SDK 显示。卡片化展示不属于首版范围，需要单独安排开发。

| 内容 | 消息类型 | 发送方 | 客户端处理 |
| --- | --- | --- | --- |
| 访客提问 / 坐席回复 | 文本 `txt` | 访客 / 坐席 | 直接渲染 |
| 订单截图、证件 | 图片 `img` | 访客 | 点击查看大图 |
| 语音留言 | 语音 `audio` | 访客 | 播放；可选转文字（[语音转文字](/solution/customer_service/implement_messages.html#语音转文字)） |
| 排队/接入/结束提示 | 文本 `txt` | 机器人 | 按前缀识别为系统提示，居中弱化显示 |
| 会话结束（兜底） | 群事件 `destroy` | 环信 | 关闭窗口，提示“会话已结束” |

::: tabs#code

@tab Web

接收三类消息 + 监听群解散。

```javascript
conn.addEventHandler("cs", {
  onTextMessage: (m) => renderText(m),
  onImageMessage: (m) => renderImage(m.url, m.thumb),
  onAudioMessage: (m) => renderAudio(m.url, m.length),
  onGroupEvent: (e) => {
    if (e.operation === "destroy") closeWindow("会话已结束");
  },
});
```

@tab Flutter

登录、监听、发文本、发图片、发语音。

```dart
// 登录（token 由服务端下发）
await ChatClient.getInstance.loginWithToken(userId, token);

// 监听消息
ChatClient.getInstance.chatManager.addEventHandler(
  'cs',
  ChatEventHandler(onMessagesReceived: (List<ChatMessage> messages) {
    for (final m in messages) { render(m); }
  }),
);

// 群解散兜底：群主解散后，所有群成员收到该事件
ChatClient.getInstance.groupManager.addEventHandler(
  'cs-group',
  ChatGroupEventHandler(
    onGroupDestroyed: (groupId, groupName) => closeWindow("会话已结束"),
  ),
);

// 文本：群聊必须显式 chatType
final txt = ChatMessage.createTxtSendMessage(
  targetId: groupId, content: text, chatType: ChatType.GroupChat,
);

// 图片：filePath 必须是原生层可访问的路径
final img = ChatMessage.createImageSendMessage(
  targetId: groupId, filePath: path, sendOriginalImage: false,
  chatType: ChatType.GroupChat,
);

// 语音：duration 单位为秒；群聊同样必须显式 chatType
final voice = ChatMessage.createVoiceSendMessage(
  targetId: groupId, filePath: path, duration: seconds,
  chatType: ChatType.GroupChat,
);

await ChatClient.getInstance.chatManager.sendMessage(txt);
```

:::

上线前应验证**冷启动后直接进入群组**的流程。未完成登录会导致消息界面为空。

:::tip

请参见环信官方文档站的以下文档：

- [Web SDK 的接收消息文档](/v4/web/message_receive.html) 的 [“接收文本消息”](/v4/web/message_receive.html#接收文本消息) 和 [“接收附件消息”](/v4/web/message_receive.html#接收附件消息) 两节。
- [Web SDK 的创建和管理群组及监听群组事件文档](/v4/web/group_manage.html) 的 [“监听群组事件”](/v4/web/group_manage.html#监听群组事件) 一节。
- [FLutter 端的发送消息文档](/v4/flutter/message_send.html) 的 [“发送文本消息”](/v4/flutter/message_send.html#发送文本消息)、[“发送图片消息”](/v4/flutter/message_send.html#发送图片消息) 和 [“发送语音消息”](/v4/flutter/message_send.html#发送语音消息) 三节。
- [FLutter 端的发送消息文档](/document/flutter/message_send.html) 的 [“发送语音消息”](/document/flutter/message_send.html#发送语音消息) 一节（关键参数：`chatType` 默认单聊，群聊需显式传 `ChatType.GroupChat`）。
- [FLutter 端初始化文档](/v4/flutter/initialization.html) 的 [“初始化后设置监听”](/v4/flutter/initialization.html#初始化后设置监听) 一节。
- [FLutter 端登录文档](/v4/flutter/login.html) 的 [“主动登录”](/v4/flutter/login.html#主动登录) 一节。
- [FLutter 端创建和管理群组及监听群组事件文档](/v4/flutter/group_manage.html) 的 [“监听群组事件”](/v4/flutter/group_manage.html#监听群组事件) 一节（相关事件：`onGroupDestroyed`）。

:::

## 可选增值能力

本节介绍主要通过控制台配置接入的四项增值服务。开通方式与额度以控制台或商务确认为准；这些服务按需调用，不承载核心业务逻辑。应根据业务需求选择开通。

### 增值服务接入要求

| 能力 | 开通位置 | 接入工作量 | 触发位置 | 是否必需 |
| --- | --- | --- | --- | --- |
| 内容审核 | 控制台 → 增值服务 → 内容审核 | 0 行 | 消息发送时自动生效 | 金融、教育类建议开 |
| 消息翻译 | 控制台 → 增值服务 → 消息翻译 | 每端 1 处调用 | 收到消息后按需翻译 | 跨语言客服才开 |
| 语音转文字 | 联系环信商务开通 | Web 约 3 行 | 访客发语音后 | 有语音留言才开 |
| 即时推送 | 控制台 → 增值功能 → 消息推送 → 即时推送 | 调推送 REST 接口或控制台建任务 | 工单、排队等 IM 外通知 | 按需；不是 [推送与离线触达](/solution/customer_service/offline_and_recovery.html#推送与离线触达) 的 IM 离线推送 |

四个能力都不会改变你的会话状态机。**开通前先确认它对消息体的影响**（例如审核会替换消息内容），否则坐席看到的和访客发的会不一致。

### 内容审核

客服对话可能包含辱骂、广告、涉政、色情等违规内容。该方案的内容审核需要兼顾违规处置与**可查询记录的保留**。

**开通**：控制台 **应用管理 → 应用列表 → 管理 → 增值服务 → 内容审核**，在“内容审核”页签按需勾选文本审核、图片审核、音频审核、视频审核、消息举报后开通。

**配置**：开通后在 **增值服务 → 内容审核 → 文本审核**（图片、音视频类似）的“规则配置”页创建规则，选择会话类型并设置 **消息处理** 策略——**通过**、**拦截**、**替换为 `***`**，同时决定拦截后发送方是否收到报错（报错时上报 508）。建议首版用“替换”不用“拦截”：直接拦截访客消息可能使用户误认为客服未响应。注意：语义识别出的违规无法定位敏感词，此时“替换”会按拦截处理。

**验证**：发一条命中词表的文本，确认接收侧看到的是原文还是替换后内容；发送方是否收到 508 取决于“消息拦截后客户端是否报错”的设置。替换内容默认只下发接收方；发送方也要同步看到替换内容，需联系环信商务开通权限，并在初始化 SDK 时设置 `useReplacedMessageContents: true`。

**拦截消息的回调行为**：被拦截的消息不投递，发送后回调与 AI 均无法获取该消息，会话不留痕；合规留痕场景必须用“替换”。

**审核范围**：审核只读取消息内容字段——文本看 `msg`，图片、语音、视频看 `url`；业务信息放 `ext` 不参与审核。因此不应将订单号、手机号写入消息正文，以免增加误判风险或被替换。

:::tip

请参见环信官方文档站的以下文档：

- [开通内容审核服务](/value-added/moderation/moderation_enable.html) 的 [“开通流程”](/value-added/moderation/moderation_enable.html#开通流程) 一节。
- [配置审核规则文档](/value-added/moderation/moderation_rule_config.html) 的 [“添加文本审核规则”](/value-added/moderation/moderation_rule_config.html#添加文本审核规则) 一节中的“消息处理”参数（通过/拦截/替换，拦截后是否报错）。
- [消息审核机制文档](/value-added/moderation/moderation_mechanism.html) 的 [“消息审核机制”](/value-added/moderation/moderation_mechanism.html#消息审核机制) 一节（文本审 `msg`，附件审 `url`）。
- [Web SDK 的发送消息文档](/v4/web/message_send.html) 的 [“发送消息前的内容审核”](/v4/web/message_send.html#发送消息前的内容审核) 一节。

:::

### 消息翻译

消息翻译适用于跨境电商或海外 SaaS 客服，例如将访客的英语消息转换为坐席使用的中文。

**开通**：控制台 **增值服务 → 消息翻译**，联系环信商务开通。

**两种使用方式**，应按需选择一种，不混合使用：

| 方式 | 行为 | 适用 |
| --- | --- | --- |
| 按需翻译 | 收到消息后，接收方主动翻译，译文只在本端展示 | 坐席端“一键翻译”按钮 |
| 自动翻译 | 发送方设定目标语言，发送前翻好，原文与译文一起下发 | 双语客服，双方都能看到原文与译文 |

**限制**：只对普通文本消息生效，复合消息及其中的文本消息体不支持；单次请求最多 10,000 个字符；目标语言必须用服务支持的语言编码，可先调“获取翻译语言列表”确认。

**验证**：用一条中英混排文本，分别验证“按需”与“自动”两条路径的展示差异；再发一条图片消息，确认翻译入口不出现（图片不在翻译范围）。

各端的接口名与参数以《消息翻译 · Web 集成》《消息翻译 · Flutter 集成》页为准，本文不复制签名——翻译接口在 4.x 各端命名并不统一，直接复制可能混用平台接口。

:::tip
请参见 [环信官方文档站的消息翻译文档](/value-added/translation/message_translation_overview.html) 的 [“翻译能力”](/value-added/translation/message_translation_overview.html#翻译能力) 和 [“使用限制”](/value-added/translation/message_translation_overview.html#使用限制) 两节。
:::

### 语音转文字

访客可通过语音留言表达问题。将语音转换为文本后，坐席可在不播放音频的情况下阅读内容并判断处理优先级。

**开通**：联系环信商务开通；Web SDK 需 `4.21.0` 及以上（Flutter 端为 `4.22.0` 及以上）。

**Web 端**：已发送成功的语音消息，或浏览器里的本地音频文件，都能转。

```javascript
// 语音消息转文字：传入语音消息体（type 必须为 audio，url 中要能解析出 fileId）
const res = await conn.voiceMessageToText({ type: "audio", url: audioUrl });
console.log(res.data.text);

// 本地音频文件转文字：PCM 没有文件头，必须传 audioParams
const res2 = await conn.voiceFileToText(file, {
  format: "pcm", sampleRate: 16000, bitsPerSample: 16, channels: 1,
});
```

**限制**：本地文件不超过 10 MB、时长不超过 60 秒；同一 App Key 下“语音消息转文字”与“语音文件转文字”两个接口 **合计** 每秒 50 次；语音消息支持 AMR / MP3 / WAV / M4A / AAC，不支持直接转 PCM。

**验证**：发一条 30 秒语音，确认返回 `text` 非空；再发一条 70 秒语音，确认返回超时/超限错误而不是空字符串。识别结果不会回写到原消息体，客户端需使用返回文本渲染。

:::tip

请参见环信官方文档站的以下文档：

- [Web 端的语音转文字文档](/value-added/stt/voice_to_text_web.html) 的 [“使用限制”](/value-added/stt/voice_to_text_web.html#使用限制)、[“将语音消息转换为文本”](/value-added/stt/voice_to_text_web.html#将语音消息转换为文本) 和 [“将本地语音文件转换为文本”](/value-added/stt/voice_to_text_web.html#将本地语音文件转换为文本) 三节。
- [Flutter 端的语音转文字文档](/value-added/stt/voice_to_text_flutter.html) 的 [“功能说明”](/value-added/stt/voice_to_text_flutter.html#功能说明) 和 [“前提条件”](/value-added/stt/voice_to_text_flutter.html#前提条件) 两节（Flutter 端 4.22.0 起）。

:::

### 即时推送（增值服务）

用于 IM 之外的通知触达：排队超时、工单状态、服务到期等。与 [推送与离线触达](/solution/customer_service/offline_and_recovery.html#推送与离线触达) 的 IM 离线推送不同，它不进入会话，也不能替代 IM 消息通道；首版可暂不开通，在需要站外通知时再接入。

**开通**：控制台 **应用管理 → 增值功能 → 消息推送 → 即时推送 → 立即订阅**。具体额度与计费联系商务确认。

**配置**：厂商推送证书与 IM 离线推送共用，在控制台 **证书管理** 配置；发送走即时推送的 REST 接口，支持按用户、标签或广播推送，也可以直接在控制台创建推送任务。

:::tip

请参见环信官方文档站的以下文档：

- [开通服务文档](/value-added/push/push_activate.html) 的 [“开通服务”](/value-added/push/push_activate.html#开通服务) 一节。
- [即时推送服务介绍文档](/value-added/push/push_overview.html) 的 [“服务简介”](/value-added/push/push_overview.html#服务简介) 和 [“核心功能”](/value-added/push/push_overview.html#核心功能) 两节。
- [发送推送通知文档](/value-added/push/push_send_notification.html) 的 [“发送推送通知”](/value-added/push/push_send_notification.html#发送推送通知) 一节。

:::

## 下一步

- [推送与离线触达](/solution/customer_service/offline_and_recovery.html)
- [接口与问题排查](/solution/customer_service/api_reference.html)
