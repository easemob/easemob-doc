---
headerDepth: 2
---

# 语聊房概览

语聊房用于多人在线语音互动。房主与管理员管理房间，麦上嘉宾发言，观众收听并通过文字、表情和礼物参与互动。本方案以“1 个房主麦 + 8 个嘉宾麦 + 观众席”的交友语聊房为例，介绍环信 IM 聊天室、麦位状态和 RTC 音频频道的协作方式。

你可以使用 ChatroomUIKit 构建房间互动界面，也可以通过 IM SDK 自定义界面与信令。两种方式都需要由业务服务端维护房间和麦位，并由客户端接入 RTC；ChatroomUIKit 不负责语音通话或麦位仲裁。匹配推荐、礼物记账、收费和风控规则由业务系统实现。

## 开始构建

### 快速开始

在两个客户端登录不同账号，完成进房、收听、文字互动和房主上麦。阅读 [跑通第一个语聊房](/solution/chatroom/get-started/quick-start.html)。

### 接入准备

准备 IM 应用、RTC 服务、测试账号、凭证及业务服务端。阅读 [接入准备](/solution/chatroom/build/setup-and-access.html)。

### 离线召回与异常处理

处理开播提醒、邀请过期、断线重连和麦位状态不一致。阅读 [离线召回与异常处理](/solution/chatroom/build/offline-and-recovery.html)。

### 房间记录与在麦时长

区分申请通过、真正发流和退出的时间，保存一致的房间记录。阅读 [房间记录与在麦时长](/solution/chatroom/build/room-records.html)。

## 核心概念

| 概念 | 用途 | 生命周期 |
| --- | --- | --- |
| IM 聊天室 | 传输房内消息、成员事件和自定义属性 | 与业务房间关联；普通成员离线后的退出规则见异常处理 |
| 业务房间 | 保存房主、封面、标签、房间状态与 RTC 频道映射 | 从建房到散场归档 |
| 麦位记录 | 表示谁占用哪个麦位、是否禁麦及本次请求版本 | 从占麦成功到主动释放或异常回收 |
| RTC 频道 | 传输房间内所有发言者的实时音频 | 用户进房时加入，退房时离开 |

业务房间号、`chatroomId`、RTC `channelName` 和 `uid` 应由服务端关联并下发。IM 用户 ID 与 RTC 数字 UID 的映射需要稳定保存，不应每次连接时随机生成。

<details id="术语约定">
<summary>术语约定</summary>

| 术语 | 含义 |
| --- | --- |
| 聊天室（Chatroom） | IM 的多人群聊容器，成员关系不持久，离线超 2 分钟自动退出 |
| 自定义属性（KV） | 聊天室上的键值对，变更实时广播，是本方案麦位状态的唯一权威来源 |
| `autoDelete` | 属性设置者退出聊天室时是否自动删除该属性 |
| 麦位（Seat） | 房间内可发言的音轨位，用 `seat_n` 表达 |
| 抱麦 | 房主将指定用户直接移入麦位，无需该用户接受邀请 |
| 僵尸麦 | KV 显示在麦，RTC 频道内无此人 |
| 鬼麦 | 用户已下麦/失联，RTC 仍有其音频流 |
| 广播者（Broadcaster） | RTC 中发布音频的角色，对应主播 |
| 观众（Audience） | RTC 中只订阅不发布的角色 |
| 对账 | 比对 KV 麦位与 RTC 在线状态，修正不一致 |
| IM（Instant Messaging） | 即时通讯；本文用于登录、聊天室消息和属性同步 |
| RTC（Real-Time Communication） | 实时通信；本文使用实时音频能力 |
| CMD（Command） | 透传消息；本文用于传递麦位动作信令 |
| CAS（Compare-And-Set） | 比较并设置；本文指服务端先校验版本或归属，再执行对应状态更新 |
| `ver` | 麦位数据中的单调递增版本号 |
| `reqId` | 关联一次占麦请求及其释放操作的请求标识 |
| App Server | 业务服务端，负责鉴权、房间管理、麦位仲裁和业务记账 |
| ASR（Automatic Speech Recognition） | 自动语音识别；实时字幕需另行接入实时 ASR 服务 |

</details>

![语聊房用户旅程：建房、进房、收听、上麦、互动、下麦与散场](/images/solution/chatroom_solution/user_journey.png)

## 技术架构

方案包含客户端、聊天室、RTC 和业务服务端四个组件。“进房 → 上麦 → 发言”流程涉及这些组件，各组件发生异常时，客户端应根据具体失败原因提供界面反馈。

- **客户端层（Web/iOS/Android/HarmonyOS）**：IM SDK 负责登录、聊天室消息与属性 KV 监听；RTC SDK 负责采集、混音、播放，默认以观众角色入会；业务 UI 承载麦位图、弹幕区、礼物面板、申请列表与管理菜单。
- **聊天室**：房间消息通道与麦位状态总线。自定义属性 KV 承载麦位，变更实时广播；透传消息（CMD）承载申请/邀请等动作信令；禁言、踢人、黑名单维护秩序。
- **RTC**：音频媒体通道，全房间共用一个频道，提供音频轨、角色切换（观众/主播）、混音与弱网对抗。
- **App Server**：账号与 Token 服务、房间服务、麦位仲裁（并发占麦裁决、与 RTC 在线状态对账）、礼物记账、审核处置。

聊天室属性与动作消息分别承担以下职责：

- **状态同步使用 KV**：麦位分布、房间模式和公告版本等当前状态以聊天室自定义属性为准。客户端进房时全量获取属性，随后通过属性变更回调增量刷新；断线重连后重新获取属性，以恢复状态一致性。
- **动作请求使用消息**：申请上麦、邀请和抱麦等一次性动作通过透传消息（CMD）发送给房主或服务端，由服务端将处理结果写入 KV 并广播。动作消息丢失会影响对应操作，KV 状态不一致则会影响全房间的麦位显示与管理。

![语聊房技术架构：客户端、业务服务端、IM 聊天室与 RTC 音频频道](/images/solution/chatroom_solution/architecture.png)

:::tip
**数据分工：** 聊天室自定义属性 KV 存储并同步房间状态；透传消息（CMD）传递需要指定接收方处理的动作请求；RTC 频道传输实时音频。全房间的状态显示以 KV 为准。
:::

## 选择接入方式

两种方式共用“聊天室 + KV 麦位 + RTC”架构，区别主要在聊天界面由组件提供还是自行开发。语音发布、麦位协议与业务服务端的职责保持一致。

### ChatroomUIKit

使用组件提供的弹幕、礼物和成员交互界面，再叠加自己的麦位区与 RTC 音频能力。适合复用现有界面的 Android、iOS、Web 项目。阅读 [使用 ChatroomUIKit 构建互动界面](/solution/chatroom/build/integrate-chatroomuikit.html)。

### 自定义 IM 信令

使用 IM SDK 收发消息、监听 KV 并实现麦位动作，界面和完整业务流程由应用实现。本方案提供 Android、iOS、Web、HarmonyOS 示例。阅读 [自定义 IM 信令接入](/solution/chatroom/build/implement-im-signaling.html)。

### 接入方式对比

| 对比项 | ChatroomUIKit | 自定义 IM 信令 |
| --- | --- | --- |
| 房间互动界面 | 使用组件并按需定制 | 自行实现 |
| 麦位区与主播工作台 | 自行实现，并接入相同麦位协议 | 自行实现 |
| IM 登录与消息 | 通过组件接入，注意复用同一 SDK 实例 | 直接集成 IM SDK |
| RTC 生命周期 | 应用自行加入、发布、订阅和释放 | 应用自行加入、发布、订阅和释放 |
| 房间与麦位状态 | 由业务服务端仲裁，通过 KV 同步 | 由业务服务端仲裁，通过 KV 同步 |
| 离线提醒 | 业务服务端调用即时推送 | 业务服务端调用即时推送 |
| HarmonyOS | 本方案采用 IM SDK 自定义接入 | 提供对应示例 |

跨端互通要求使用相同的房间映射、麦位协议及兼容版本；不能把 1v1 CallKit 的呼叫协议直接用于多人麦位管理。

<details id="业务形态、能力清单与房间容器选型">
<summary>业务形态、能力清单与房间容器选型</summary>

<a id="业务形态与常见变体"></a>

**业务形态与常见变体**

![语聊房业务形态与常见变体](/images/solution/chatroom_solution/business_form_variant.png)

:::tip
本文以 **交友语聊房（1 个房主麦 + 8 个嘉宾麦 + 观众席）** 为主要场景。情感电台、游戏开黑房和相亲房可根据业务需求选用 [开发与集成](/solution/chatroom/build/setup-and-access.html#_6-开始集成) 中的模块；K 歌房的合唱评分与直播推流不在本文范围内。
:::

<a id="场景拆解-三条主线"></a>

**场景拆解：三条主线**

三条业务链路的技术栈、时延要求和容错策略不同，应分别设计，以减少相互影响。

| 维度 | 聊天线（聊天室消息） | 语聊线（RTC 音频频道） | 麦位线（KV + 信令） |
| --- | --- | --- | --- |
| 触发方式 | 进房、发言、送礼、公告 | 上麦成功、被抱上麦 | 点击“上麦”、房主邀请/抱麦 |
| 依赖组件 | IM 长连接 + 聊天室 | RTC 频道（全房间单频道） | 聊天室自定义属性 KV + 透传消息（CMD） |
| 典型时延 | 支持秒级送达，允许补拉 | 200–400ms，用户可直接感知音频抖动 | 秒级同步，但必须全房间一致 |
| 断线处理 | 重连后补拉历史消息 | 断线重连恢复收听/发言 | 离线超 2 分钟自动退出聊天室，麦位随之释放 |
| 内容形态 | 文本、表情、图片、自定义礼物卡 | 音频轨 + 背景音乐混音 | 麦位序号、状态、占用者、麦序 |
| 核心指标 | 送达率、互动率、礼物转化率 | 上行丢包率、卡顿率、在麦时长 | 上麦成功率、麦位状态一致率 |
| 常见失败 | 消息被审核拦截、被禁言、消息洪峰 | 无声、回声、断流 | 状态不同步、重复占麦、僵尸麦 |

<a id="细分场景矩阵"></a>

**细分场景矩阵**

语聊房由下表中的子场景组成。确定各子场景是否属于业务范围后，可据此整理功能清单并估算工作量。

| 细分场景 | 所属主线 | 用户诉求 | 关键能力 | 对应小节 |
| --- | --- | --- | --- | --- |
| 建房与房间浏览 | 服务端 | 创建房间并在大厅浏览房间 | REST 建房、房间列表、频道映射 | [房间管理与服务端](/solution/chatroom/build/setup-and-access.html#_5-了解服务端职责) |
| 进房与状态同步 | 结合 | 进房后立即显示麦位图与公告 | 加入聊天室、拉取属性 KV、加入 RTC 频道 | [客户端 IM 集成](/solution/chatroom/build/implement-im-signaling.html#初始化并登录-im)、[房间生命周期与成员事件](/solution/chatroom/build/implement-im-signaling.html#成员与属性事件)、[频道模型与角色](/solution/chatroom/build/integrate-chatroomuikit.html#rtc-角色与上下麦) |
| 弹幕与表情互动 | 聊天线 | 展示文字发言并支持实时互动 | 聊天室文本/表情消息 | [消息类型与礼物卡片](/solution/chatroom/build/implement-room-chat.html#消息类型与礼物卡片) |
| 礼物打赏 | 聊天线 | 展示礼物动效并更新榜单 | 自定义消息、服务端记账 | [消息类型与礼物卡片](/solution/chatroom/build/implement-room-chat.html#消息类型与礼物卡片) |
| 申请上麦 | 麦位线 | 提交申请，经房主批准后发言 | 透传消息（CMD）信令 + 服务端写 KV | [信令表](/solution/chatroom/build/implement-im-signaling.html#信令表) |
| 邀请与抱麦 | 麦位线 | 房主邀请用户参与语音互动 | 邀请信令、强制占麦 | [信令表](/solution/chatroom/build/implement-im-signaling.html#信令表) |
| 麦位管控 | 麦位线 | 支持禁麦、锁麦和踢麦管理 | KV 状态机、角色校验、REST 兜底 | [信令表](/solution/chatroom/build/implement-im-signaling.html#信令表)、[并发冲突与仲裁规则](/solution/chatroom/build/seat-protocol.html#结束与竞争处理) |
| 背景音乐与音效 | 语聊线 | 播放背景音乐和鼓掌音效 | RTC 混音、音效播放 | [背景音乐、音效与音频路由](/solution/chatroom/build/integrate-chatroomuikit.html#背景音乐、音效与音频路由) |
| 房间秩序 | 聊天线 | 限制广告刷屏和违规发言 | 禁言、踢出、黑名单、内容审核 | [房间秩序：禁言、踢出、黑名单](/solution/chatroom/build/implement-room-chat.html#房间秩序-禁言、踢出、黑名单)、[内容审核](/solution/chatroom/build/implement-room-chat.html#内容审核) |
| 跨语言房间 | 聊天线 | 海外用户弹幕互通 | 消息翻译 | [消息翻译](/solution/chatroom/build/implement-room-chat.html#消息翻译) |
| 离线召回 | 服务端 | 关注的主播开播能收到提醒 | 即时推送、通知路由 | [推送与离线召回](/solution/chatroom/build/offline-and-recovery.html#推送与离线召回) |

:::tip
**实施建议：** 优先完成“进房 → 收听 → 弹幕互动”的基本流程（[房间生命周期与成员事件](/solution/chatroom/build/implement-im-signaling.html#成员与属性事件)、[频道模型与角色](/solution/chatroom/build/integrate-chatroomuikit.html#rtc-角色与上下麦)、[消息类型与礼物卡片](/solution/chatroom/build/implement-room-chat.html#消息类型与礼物卡片)），再集成 [麦位线：KV 状态与信令](/solution/chatroom/build/implement-im-signaling.html)，最后集成礼物、背景音乐和推送能力。各子场景可独立验收，并应分阶段联调。
:::

<a id="能力清单"></a>

**能力清单**

| 能力 | 承载组件 | 必要性 | 说明 |
| --- | --- | --- | --- |
| 聊天室创建/加入/退出 | IM（REST + SDK） | 必须 | 房间容器；服务端通过 REST 创建房间，客户端通过 SDK 加入房间 |
| 聊天室消息收发 | IM | 必须 | 文本/表情/图片/自定义礼物，弹幕载体 |
| 聊天室自定义属性（KV） | IM | 必须 | 麦位状态同步，本方案核心机制 |
| RTC 音频频道 | RTC SDK | 必须 | 全房间单频道，观众只订阅 |
| 上麦/下麦（角色切换） | RTC SDK | 必须 | audience ⇄ broadcaster |
| 透传消息（CMD）信令 | IM | 必须 | 申请上麦、邀请、抱麦等一次性动作 |
| 聊天室成员管理 | IM（REST） | 必须 | 禁言、踢出、黑名单、管理员 |
| 背景音乐与音效 | RTC SDK | 建议优先集成 | 背景音乐和互动音效 |
| 内容审核 | 增值服务 | 建议优先集成 | 文本/图片/音频消息审核 |
| 离线推送 | IM 离线推送 | 不适用 | 聊天室不支持离线推送与离线消息；开播提醒、被 @ 用户的提醒改用即时推送 |
| 即时推送 | 增值服务 | 建议优先集成 | 开播提醒、活动召回、全服公告 |
| 消息翻译 | 增值服务 | 可选 | 跨语言弹幕互译 |
| 语音转文字 | 增值服务 | 可选 | 语音消息转文本 |

<a id="方案选型-为什么是聊天室-kv-麦位-rtc"></a>

**方案选型：为什么是聊天室 + KV 麦位 + RTC**

语聊房有三种常见架构。三种架构均通过 RTC 的 `audience`/`broadcaster` 角色实现 **观众收听、主播发言**。架构差异在于 **房间容器、麦位状态和互动消息** 分别由哪些组件承载。

| 维度 | 纯 RTC 频道 | IM 群组 + RTC | 聊天室 + KV 麦位 + RTC（本方案） |
| --- | --- | --- | --- |
| 房间容器 | 无，房间列表与在线人数要另建 | 群组，进群即成员，成员管理成本高 | 聊天室，进出轻量，观众不占群组配额 |
| 观众与麦上身份 | RTC 角色齐全，但“谁在几号麦”无记录 | RTC 角色齐全，群成员身份与麦位无对应 | RTC 角色 + 聊天室成员身份，麦位归属由 KV 记录 |
| 麦位状态 | 无存储，需自建并处理断线残留 | 无存储，需另建表并自行全量广播 | 聊天室自定义属性 KV：服务端写入即全房间广播，`autoDelete` 在设置者离房时释放 |
| 单房间规模 | 受 RTC 频道规格约束，大厅在线人数另行统计 | 受群成员上限约束，万人房需要拆分为多个群组 | 聊天室单房间万人级在线（上限以 [使用限制](/product/limitation.html) 为准） |
| 互动消息 | 无，需另接 IM | 群消息，没有“仅向在线用户投递”的弹幕语义 | 聊天室消息：弹幕、公告、禁言、优先级原生支持 |
| 主要成本 | 房态、麦位、弹幕全部自建 | 观众与麦位语义缺失，仍要补 IM 能力 | 需要实现业务麦位状态机（[麦位线：KV 状态与信令](/solution/chatroom/build/implement-im-signaling.html) 提供完整方案） |

选型时应依次评估以下三项要求：

1. **麦位状态是否需要全房间状态一致，以及是否需要异常清理机制**：三种方案中，仅 KV 方案直接提供所需的状态存储与广播能力。服务端写入属性后，变更向全房间广播；属性以占麦者账号设置，`autoDelete` 用于清理用户断线后残留的麦位。纯 RTC 方案需要自建存储与广播，群组方案需要额外维护麦位数据表。
2. **弹幕、礼物和公告是否需要高频发送**：聊天室消息原生提供高、普通、低三种优先级及消息丢弃策略。纯 RTC 方案没有消息通道；群消息不具备仅向在线用户投递的弹幕语义。
3. **房间是否需要支持万人级在线和观众频繁进出**：聊天室成员进出管理较轻量，不占用群组成员配额；群组采用成员制管理，万人房需要拆分并维护多个群组。

:::tip
**选型结论：** 本方案采用“聊天室 + KV 麦位 + RTC”架构。官方 [语聊房麦位管理](/v4/android/message_send.html#语聊房麦位管理) 文档也建议使用聊天室自定义属性存储麦位。对于无麦位、无弹幕的纯语音连麦业务，纯 RTC 方案的实现成本更低；涉及麦位管理或弹幕互动时，纯 RTC 和“IM 群组 + RTC”方案均需要补充状态一致性及消息能力。
:::

</details>

## 下一步

1. 阅读 [接入准备](/solution/chatroom/build/setup-and-access.html)，完成服务开通、凭证和房间服务。
2. 按 [快速开始](/solution/chatroom/get-started/quick-start.html) 完成双端验证，再选择 [ChatroomUIKit](/solution/chatroom/build/integrate-chatroomuikit.html) 或 [自定义 IM 信令](/solution/chatroom/build/implement-im-signaling.html) 完善应用。
3. 阅读 [参考麦位协议](/solution/chatroom/build/seat-protocol.html)、[离线召回与异常处理](/solution/chatroom/build/offline-and-recovery.html) 和 [房间记录与在麦时长](/solution/chatroom/build/room-records.html)，补齐服务端一致性与上线能力。
