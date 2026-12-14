# 1V1 视频社交概览

本文介绍如何使用 IM 与 RTC 构建 1V1 视频社交应用，覆盖匹配、私聊、呼叫、音视频通话及通话记录。开发者可按技术栈选择 CallKit 或自建信令；内容审核、消息翻译和语音转文字按需接入。文档提供接入步骤、示例代码、参数说明和上线检查项。

## 开始构建

1. [实现首次视频通话](/solution/1v1_video/quick_start.html)

2. [接入准备](/solution/1v1_video/setup_and_access.html)

3. [离线来电与异常处理](/solution/1v1_video/offline_and_recovery.html)

4. [通话记录与时长](/solution/1v1_video/call_records.html)

## 核心概念

### 场景定义

**1V1 视频社交**由一对一私聊和实时音视频通话组成。用户可以先通过消息建立联系，再发起视频或语音通话，并在结束后继续使用同一会话交流。

方案包含两条业务链路：**私聊（异步）**承载日常消息，支持离线送达；**通话（同步）**承载实时音视频。两条链路共用单聊会话和用户 ID，便于衔接呼叫前后的互动记录。

技术架构由三部分组成：**IM 负责消息与信令**（私聊消息、已读回执、消息漫游、呼叫邀请、系统通知、离线推送），**RTC 负责媒体**（音视频采集、编码、传输、渲染），**业务服务器负责撮合与风控**（匹配、在线校验、举报与封禁处置）。

### 场景说明

一次完整的 1V1 视频社交会话包含五个阶段：**建立关系**（推荐/匹配/打招呼）、**私聊破冰**（文字/语音/图片，可离线）、**发起呼叫**（信令 + 来电提醒）、**通话中互动**（音视频、文字、礼物、审核）、**结束后处理**（通话记录、评价、拉黑、留证）。

两条链路的失败原因不同：私聊看**送达与首响**（消息没到、被拉黑、审核拦截、对方不回），通话看**接通与首帧**（对方离线/忙线、权限没给、弱网黑屏）。**各类失败均需提供明确的状态和提示**，以减少重复发送消息或重复呼叫。

### 用户旅程

1. **登录与身份映射**： 业务账号登录成功后，App Server 签发IM User Token 下发客户端，SDK 完成 IM 登录并建立长连接。

2. **匹配与可聊校验**： 按标签/地域/在线状态产出候选；发起前校验是否拉黑、是否处于举报冷却或封禁、是否允许陌生人私聊。

3. **私聊破冰**： 在同一单聊会话里发第一条文本/语音/图片；离线由推送唤醒，送达后回已读；消息全量过内容审核。

4. **发起通话（Ringing）**： 在私聊页点“视频”或“语音”，CallKit 或自建信令发出邀请（callId、媒体类型、扩展字段）；被叫弹来电页并响铃。

5. **接通（Connected）**： 被叫接听后加入RTC 频道，双方开始音视频；同时开启时长打点，UI 展示计时与结束按钮。

6. **通话中互动**： 通话中继续发文字、送礼、举报；弱网可降级为纯语音，摄像头关闭时通话不结束。

7. **挂断与记录**： 按结束原因（挂断/拒接/超时/中断）写通话记录，并在会话里插入一条“通话时长”系统消息，触发评价、互关或冷却期。

8. **离线触达与召回**： 被叫离线时由 APNs / 厂商通道唤醒到振铃页；消息未读走离线推送，运营召回走即时推送，点击后按 callId / conversationId 路由。

### 术语表

| 术语 | 解释 |
| --- | --- |
| App Key | 应用唯一标识，格式 orgname#appname |
| App Token | 服务端调用 REST API 的管理令牌，不可下发客户端 |
| User Token | 代表某个用户身份的登录令牌，配合用户 ID 使用 |
| CallKit | 封装了邀请信令、来电页与通话状态机的音视频组件（Android / iOS / Web），本文 A 路线 |
| Channel | RTC 的频道，一次通话对应一个频道 |
| UID | RTC 内的用户数字标识，与 IM userId 建立映射 |
| IM | 即时通讯通道：登录、单聊消息、自定义消息信令、离线推送，本文两种通话路线都以它为信令底座 |
| RTC | 实时音视频通道：频道、音视频轨、弱网对抗；A 路线由 CallKit 内部调用，B 路线由业务代码调用 |

## 技术架构

方案包含客户端、IM、RTC 和业务服务端四层。一次呼叫依次经过这些组件，各层异常应返回对应的失败原因。

- **客户端层（Web / iOS / Android / 鸿蒙）**：IM SDK 负责登录、消息与在线状态；RTC SDK 负责音视频采集与渲染，Android / iOS / Web 三端可直接用 CallKit 接管来电与通话界面；业务 UI 层承载匹配列表、来电页、通话页、聊天、礼物、举报与评价；系统能力包括摄像头、麦克风、悬浮窗、通知与 VoIP。

- **IM 云**：唯一信令通道，承载呼叫邀请、接听 / 拒绝 / 取消 / 挂断、通话中文本、系统通知、离线消息漫游与多端同步；CallKit 的通话状态管理也通过 IM 信令实现。内容审核、即时推送、消息翻译、语音转文字作为 IM 侧的增值服务提供。

- **RTC**：媒体通道，提供频道、音视频轨道、弱网对抗、首帧优化与 RTC Token；网络传输由 RTC 服务承担，客户端需确定频道及发布的媒体轨道。

- **业务服务器**：账号与 Token 服务（业务登录校验后签发 User Token）、匹配与推荐（标签 / 地域 / 在线 / 冷却期）、通话记录落库、风控与处置（异常通话、举报、黑名单同步）。**服务端参与通话编排的程度取决于接入路线**：只做 Android / iOS / Web、全端采用 CallKit 时，呼叫邀请、频道与通话状态机都在客户端组件内，服务端只需签发 IM User Token（登录用）、记录通话并做风控；RTC App ID、Token 与 UID 由 CallKit 内部通过 IM SDK 获取，业务服务端不需要实现 RTC Token 接口。技术栈超出三端、全端采用自建信令时，服务端才需要生成 callId、频道名、维护忙碌锁并下发 RTC Token。

两条路线的服务端职责不同，实施计划应分别评估：

- **CallKit 路线（Android / iOS / Web 默认）**：A 调 `startSingleCall` → CallKit 经 IM 把邀请送达 B 并弹来电页 → CallKit 内部通过 IM SDK 获取 RTC App ID、Token 与 UID，完成频道加入和媒体协商 → 挂断后回调向客户端返回 `reason` 与 `callInfo`，客户端上报业务服务端保存记录。服务端**不参与逐通电话的调度**。

- **自建信令路线（技术栈超出三端 / 深度定制）**：A 调业务接口 → 服务端生成 `callId`、频道名与 RTC Token 并落库 → 信令经 IM 自定义消息送达 B → 双方用服务端下发的参数加入同一频道 → 挂断按 `call_end` 对齐并结束处理。

:::tip
**选型建议：** Android、iOS、Web 全端使用 CallKit 时，邀请、来电页、状态机和频道管理由组件处理，服务端负责 IM User Token 签发、通话记录与风控；RTC 凭证由 CallKit 内部获取，无需额外的 RTC Token 接口。技术栈包含 HarmonyOS 等其他端，或需要完全自定义呼叫流程时，使用 [开发与集成（自建信令）](/solution/1v1_video/implement_im_signaling.html) 的自建信令方案。
:::

## 选择接入方式

本方案提供 CallKit 和自建信令两条接入路径。两者的区别在于信令与通话界面的实现方式；均需接入 RTC 和业务逻辑。

| 维度 | 方案 A：CallKit | 方案 B：自建信令 + RTC SDK |
| --- | --- | --- |
| 适用端 | Android、iOS、Web（React 组件） | HarmonyOS（Web 也可用于完全自定义场景） |
| 信令实现 | CallKit 内部封装（基于 IM） | 业务侧定义消息协议 + IM 通道 |
| 通话 UI | 组件提供：来电页、通话页、悬浮窗和铃声（Web 提供可拖拽、缩放的通话窗） | 由业务侧实现 |
| 能力覆盖 | 一对一 + 群组（≤16 人）、离线推送、多端接听 | 按需实现；需开发信令协议与通话界面 |
| 定制空间 | 铃声、超时、头像昵称、encoderConfig 分辨率、资源图 | 由业务侧实现 |
| 适用条件 | 仅接入 Android / iOS / Web，且使用组件提供的呼叫流程 | 接入 HarmonyOS 等其他平台，或需要自行定义呼叫流程 |

:::tip
**选型建议：** 仅支持 Android / iOS / Web 时，各端统一使用 CallKit，减少信令与通话状态机的开发工作量；技术栈包含上述三端以外的平台时（鸿蒙、小程序、自研容器、需复用既有通话框架等），**全端按 [开发与集成（自建信令）](/solution/1v1_video/implement_im_signaling.html) 实现**，各端应使用同一条信令路线。通话标识按接入路线分别管理：CallKit 路线的 `callId` 由组件在结束回调里给出，自建信令路线的 `callId` 与频道名由业务服务端生成；中途切换路线时，历史记录里的旧标识单独保留，**应分别保存，不合并为同一标识**。
:::

<details>
<summary>业务范围与能力清单</summary>

### 业务形态与常见变体

- **陌生人匹配连麦**：标签/地域/在线状态匹配后一键呼叫，30 秒无人接听自动流转下一位。

- **深度陪伴**：长时间陪伴场景，强调通话留证、举报闭环与安全风控。

- **语聊房私聊转 1V1**：从聊天室/群聊发起私密通话，房间内其他用户不可见。

- **跨语言社交**：接入消息翻译，聊天文本双向翻译，降低跨语种用户沟通门槛。

- **先聊后见**：先通过文字交流，再发起通话，降低直接视频的拒绝率与陌生骚扰。

- **语音优先**：无需开启摄像头的语音通话；弱网、夜间或摄像头不可用时降级为纯语音。

:::tip
本文以 **“陌生人匹配 + 私聊破冰 + 通话留证 + 内容合规”** 为主线设计，其他变体可按 [开发与集成（CallKit 方式）](/solution/1v1_video/integrate_callkit.html) 和 [开发与集成（自建信令）](/solution/1v1_video/implement_im_signaling.html) 模块裁剪；不涉及的能力（如直播推流、多人语聊房）不在本文范围。
:::

### 异步私聊与实时通话

私聊与通话在时延、断线处理和衡量指标上不同，应分别设计。

| 维度 | 私聊（异步主线） | 通话（同步主线） |
| --- | --- | --- |
| 触发方式 | 匹配成功、打招呼、消息列表点开 | 私聊页“视频/语音”按钮、来电 |
| 依赖组件 | IM 长连接 + 离线推送 | IM 信令 + RTC 频道 |
| 典型时延 | 秒级送达即可，允许离线补发 | 200–400ms；抖动与卡顿会影响实时体验 |
| 断线处理 | 重连后补拉、消息漫游补齐 | 短断线提示并尝试重连，长断线结束并留证 |
| 内容形态 | 文字、语音、图片、短视频、自定义卡片 | 音视频轨 + 通话中文字 + 礼物动画 |
| 核心指标 | 送达率、首响时长、会话数、回复率 | 接通率、首帧耗时、卡顿率、通话时长 |
| 常见失败 | 消息未达、被拉黑、审核拦截、无人回复 | 对方离线/忙线、权限未授予、弱网黑屏 |

### 细分场景矩阵

1V1 视频社交由以下细分场景组成。可根据各场景确定功能范围并估算工作量。

| 细分场景 | 用户诉求 | 关键能力 | 本文位置 |
| --- | --- | --- | --- |
| 匹配后破冰打招呼 | 先通过消息建立联系，降低直接发起视频呼叫的拒接率 | 单聊消息、离线推送、内容审核 | 建立单聊与通知链路（CallKit：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)；自建信令：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)、[HarmonyOS](/solution/1v1_video/implement_private_chat.html#单聊会话)）；[内容审核（合规必开）](/solution/1v1_video/implement_private_chat.html#内容审核-合规必开) |
| 文字与语音长聊 | 连续对话中保持消息完整，支持撤回与已读状态 | 会话漫游、已读回执、语音转文字 | 建立单聊与通知链路（CallKit：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)；自建信令：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)、[HarmonyOS](/solution/1v1_video/implement_private_chat.html#单聊会话)）；[语音消息转文字](/solution/1v1_video/implement_private_chat.html#语音消息转文字) |
| 图片与短视频分享 | 发照片、作品、生活片段 | 图片/视频消息、缩略图、审核 | 建立单聊与通知链路（CallKit：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)；自建信令：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)、[HarmonyOS](/solution/1v1_video/implement_private_chat.html#单聊会话)）；[内容审核（合规必开）](/solution/1v1_video/implement_private_chat.html#内容审核-合规必开) |
| 1V1 语音通话 | 无需视频画面，并支持弱网下的语音交流 | CallKit 音频通话、单频道 RTC | 发起和接听通话（CallKit：[Android](/solution/1v1_video/integrate_callkit.html#_2-发起与接听)、[iOS](/solution/1v1_video/integrate_callkit.html#_2-发起与接听)、[Web](/solution/1v1_video/integrate_callkit.html#_2-发起与接听)） |
| 1V1 视频通话 | 通过视频实时交流，需要清晰、稳定的画面 | CallKit / 自建信令、首帧优化、弱网降级 | 发起和接听通话（CallKit：[Android](/solution/1v1_video/integrate_callkit.html#_2-发起与接听)、[iOS](/solution/1v1_video/integrate_callkit.html#_2-发起与接听)、[Web](/solution/1v1_video/integrate_callkit.html#_2-发起与接听)；自建信令：[Android](/solution/1v1_video/implement_im_signaling.html#_2-初始化-rtc-引擎并注册监听)、[iOS](/solution/1v1_video/implement_im_signaling.html#_2-初始化-rtc-引擎并注册监听)、[Web](/solution/1v1_video/implement_im_signaling.html#_2-初始化-rtc-引擎并注册监听)、[HarmonyOS](/solution/1v1_video/implement_im_signaling.html#_2-初始化-rtc-引擎并注册监听)） |
| 通话中互动 | 边聊边发消息、送礼、随时举报 | 通话中文本、自定义消息、通话内举报 | 建立单聊与通知链路（CallKit：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)；自建信令：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)、[HarmonyOS](/solution/1v1_video/implement_private_chat.html#单聊会话)） |
| 跨语言交友 | 支持不同语言的用户交流 | 消息翻译、源语言检测 | [消息翻译（跨语言）](/solution/1v1_video/implement_private_chat.html#消息翻译-跨语言) |
| 关系与安全 | 拉黑、举报、冷却、封禁要闭环 | 黑名单、举报入口、审核回调处置 | 建立单聊与通知链路（CallKit：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)；自建信令：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)、[HarmonyOS](/solution/1v1_video/implement_private_chat.html#单聊会话)）；[内容审核（合规必开）](/solution/1v1_video/implement_private_chat.html#内容审核-合规必开) |
| 离线召回 | App 没开也能收到消息与来电 | 离线推送、即时推送、通知点击路由 | 建立单聊与通知链路（CallKit：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)；自建信令：[Android](/solution/1v1_video/implement_private_chat.html#单聊会话)、[iOS](/solution/1v1_video/implement_private_chat.html#单聊会话)、[Web](/solution/1v1_video/implement_private_chat.html#单聊会话)、[HarmonyOS](/solution/1v1_video/implement_private_chat.html#单聊会话)）；[即时推送（运营触达）](/solution/1v1_video/implement_private_chat.html#即时推送-运营触达) |

:::tip
**接入顺序：** 先实现私聊与视频通话两条主路径（接入位置见 [开发与集成（CallKit 方式）](/solution/1v1_video/integrate_callkit.html) 和 [开发与集成（自建信令）](/solution/1v1_video/implement_im_signaling.html)），再接入语音通话与翻译，最后完善安全与召回能力。矩阵中的功能可以按行分别验收。
:::

### 能力清单

| 能力 | 承载组件 | 必要性 | 说明 |
| --- | --- | --- | --- |
| 单聊会话与消息收发 | IM | 必须 | 文本/图片/语音/视频/自定义消息，破冰与日常互动的主载体 |
| 一对一音视频通话 | CallKit / RTC SDK | 必须 | 视频为默认形态，音频通话复用同一套信令 |
| 一对一语音通话 | CallKit / RTC SDK | 建议 | callType=audio，适用于弱网、夜间及无需视频的场景 |
| 消息漫游与多端同步 | IM | 建议 | 换机/多端仍可看到历史；离线消息默认存 7 天 |
| 已读回执与撤回 | IM | 建议 | 会话已读 + 单条已读；撤回默认 2 分钟，控制台可调 |
| 关系链与黑名单 | IM + App Server | 必须 | 关注/互关、拉黑、举报冷却，决定消息发送权限与呼叫权限 |
| 呼叫信令 | IM | 必须 | 邀请、接听、拒绝、取消、挂断、忙线 |
| 通话中文本消息 | IM | 必须 | 单聊会话贯通呼叫前后，形成完整聊天记录 |
| 离线来电推送 | 离线推送（APNs / 厂商） | 必须 | 被叫 App 离线时唤醒到振铃页 |
| 内容审核 | 内容审核 | 建议 | 文本/图片/音频/视频消息审核，社交合规基线 |
| 消息翻译 | 消息翻译 | 可选 | 跨语种社交场景 |
| 语音转文字 | 语音转文字 | 可选 | 语音消息转换为文本，适用于收听受限的场景 |
| 即时推送 | 即时推送 | 可选 | 运营活动、召回、系统公告 |

</details>

## 下一步

- [接入准备](/solution/1v1_video/setup_and_access.html)
- [使用 CallKit 实现通话](/solution/1v1_video/integrate_callkit.html)
- [自定义 IM 信令接入](/solution/1v1_video/implement_im_signaling.html)
