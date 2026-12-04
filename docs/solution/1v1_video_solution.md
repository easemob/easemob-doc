# 1V1 视频社交解决方案

本文介绍如何使用 IM 与 RTC 构建 1V1 视频社交应用，覆盖匹配、私聊、呼叫、音视频通话及通话记录。开发者可按技术栈选择 CallKit 或自建信令；内容审核、消息翻译和语音转文字按需接入。文档提供接入步骤、示例代码、参数说明和上线检查项。

## 场景名称

本节说明 1V1 视频社交的业务流程、细分场景和能力范围。

### 场景定义

**1V1 视频社交**由一对一私聊和实时音视频通话组成。用户可以先通过消息建立联系，再发起视频或语音通话，并在结束后继续使用同一会话交流。

方案包含两条业务链路：**私聊（异步）**承载日常消息，支持离线送达；**通话（同步）**承载实时音视频。两条链路共用单聊会话和用户 ID，便于衔接呼叫前后的互动记录。

技术架构由三部分组成：**IM 负责消息与信令**（私聊消息、已读回执、消息漫游、呼叫邀请、系统通知、离线推送），**RTC 负责媒体**（音视频采集、编码、传输、渲染），**业务服务器负责撮合与风控**（匹配、在线校验、举报与封禁处置）。

### 业务形态与常见变体

- **陌生人匹配连麦**：标签/地域/在线状态匹配后一键呼叫，30 秒无人接听自动流转下一位。

- **深度陪伴**：长时间陪伴场景，强调通话留证、举报闭环与安全风控。

- **语聊房私聊转 1V1**：从聊天室/群聊发起私密通话，房间内其他用户不可见。

- **跨语言社交**：接入消息翻译，聊天文本双向翻译，降低跨语种用户沟通门槛。

- **先聊后见**：先通过文字交流，再发起通话，降低直接视频的拒绝率与陌生骚扰。

- **语音优先**：无需开启摄像头的语音通话；弱网、夜间或摄像头不可用时降级为纯语音。

:::tip
本文以 **“陌生人匹配 + 私聊破冰 + 通话留证 + 内容合规”** 为主线设计，其他变体可按 [开发与集成（CallKit 方式）](#开发与集成-callkit-方式) 和 [开发与集成（自建信令）](#开发与集成-自建信令) 模块裁剪；不涉及的能力（如直播推流、多人语聊房）不在本文范围。
:::

### 场景拆解：异步私聊与实时通话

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

同一个“1V1 视频社交”，实际由下面这些细分场景组合而成。可按行确定功能范围并估算工作量。

| 细分场景 | 用户诉求 | 关键能力 | 本文位置 |
| --- | --- | --- | --- |
| 匹配后破冰打招呼 | 先通过消息建立联系，降低直接发起视频呼叫的拒接率 | 单聊消息、离线推送、内容审核 | 建立单聊与通知链路（CallKit：[Android](#_3-建立单聊与通知链路)、[iOS](#_3-建立单聊与通知链路-1)、[Web](#_3-建立单聊与通知链路-2)；自建信令：[Android](#_3-建立单聊与通知链路-3)、[iOS](#_3-建立单聊与通知链路-4)、[Web](#_3-建立单聊与通知链路-5)、[HarmonyOS](#_3-建立单聊与通知链路-6)）；[内容审核（合规必开）](#内容审核-合规必开) |
| 文字与语音长聊 | 连续对话不丢消息，能撤回、能看已读 | 会话漫游、已读回执、语音转文字 | 建立单聊与通知链路（CallKit：[Android](#_3-建立单聊与通知链路)、[iOS](#_3-建立单聊与通知链路-1)、[Web](#_3-建立单聊与通知链路-2)；自建信令：[Android](#_3-建立单聊与通知链路-3)、[iOS](#_3-建立单聊与通知链路-4)、[Web](#_3-建立单聊与通知链路-5)、[HarmonyOS](#_3-建立单聊与通知链路-6)）；[语音转文字（弱听 / 不方便听语音）](#语音转文字-弱听-不方便听语音) |
| 图片与短视频分享 | 发照片、作品、生活片段 | 图片/视频消息、缩略图、审核 | 建立单聊与通知链路（CallKit：[Android](#_3-建立单聊与通知链路)、[iOS](#_3-建立单聊与通知链路-1)、[Web](#_3-建立单聊与通知链路-2)；自建信令：[Android](#_3-建立单聊与通知链路-3)、[iOS](#_3-建立单聊与通知链路-4)、[Web](#_3-建立单聊与通知链路-5)、[HarmonyOS](#_3-建立单聊与通知链路-6)）；[内容审核（合规必开）](#内容审核-合规必开) |
| 1V1 语音通话 | 不想露脸，弱网也要聊得下去 | CallKit 音频通话、单频道 RTC | 发起和接听通话（CallKit：[Android](#_4-发起和接听通话)、[iOS](#_4-发起和接听通话-1)、[Web](#_4-发起和接听通话-2)） |
| 1V1 视频通话 | 通过视频实时交流，需要清晰、稳定的画面 | CallKit / 自建信令、首帧优化、弱网降级 | 发起和接听通话（CallKit：[Android](#_4-发起和接听通话)、[iOS](#_4-发起和接听通话-1)、[Web](#_4-发起和接听通话-2)；自建信令：[Android](#_4-发起和接听通话-3)、[iOS](#_4-发起和接听通话-4)、[Web](#_4-发起和接听通话-5)、[HarmonyOS](#_4-发起和接听通话-6)） |
| 通话中互动 | 边聊边发消息、送礼、随时举报 | 通话中文本、自定义消息、通话内举报 | 建立单聊与通知链路（CallKit：[Android](#_3-建立单聊与通知链路)、[iOS](#_3-建立单聊与通知链路-1)、[Web](#_3-建立单聊与通知链路-2)；自建信令：[Android](#_3-建立单聊与通知链路-3)、[iOS](#_3-建立单聊与通知链路-4)、[Web](#_3-建立单聊与通知链路-5)、[HarmonyOS](#_3-建立单聊与通知链路-6)） |
| 跨语言交友 | 支持不同语言的用户交流 | 消息翻译、源语言检测 | [消息翻译（跨语言）](#消息翻译-跨语言) |
| 关系与安全 | 拉黑、举报、冷却、封禁要闭环 | 黑名单、举报入口、审核回调处置 | 建立单聊与通知链路（CallKit：[Android](#_3-建立单聊与通知链路)、[iOS](#_3-建立单聊与通知链路-1)、[Web](#_3-建立单聊与通知链路-2)；自建信令：[Android](#_3-建立单聊与通知链路-3)、[iOS](#_3-建立单聊与通知链路-4)、[Web](#_3-建立单聊与通知链路-5)、[HarmonyOS](#_3-建立单聊与通知链路-6)）；[内容审核（合规必开）](#内容审核-合规必开) |
| 离线召回 | App 没开也能收到消息与来电 | 离线推送、即时推送、通知点击路由 | 建立单聊与通知链路（CallKit：[Android](#_3-建立单聊与通知链路)、[iOS](#_3-建立单聊与通知链路-1)、[Web](#_3-建立单聊与通知链路-2)；自建信令：[Android](#_3-建立单聊与通知链路-3)、[iOS](#_3-建立单聊与通知链路-4)、[Web](#_3-建立单聊与通知链路-5)、[HarmonyOS](#_3-建立单聊与通知链路-6)）；[即时推送（运营触达）](#即时推送-运营触达) |

:::tip
**接入顺序：** 先实现私聊与视频通话两条主路径（接入位置见 [开发与集成（CallKit 方式）](#开发与集成-callkit-方式) 和 [开发与集成（自建信令）](#开发与集成-自建信令)），再接入语音通话与翻译，最后完善安全与召回能力。矩阵中的功能可以按行分别验收。
:::

## 概览

私聊与通话两条主线的链路、架构、能力清单与接入方案取舍。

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

### 技术架构

方案包含客户端、IM、RTC 和业务服务端四层。一次呼叫依次经过这些组件，各层异常应返回对应的失败原因。

- **客户端层（Web / iOS / Android / 鸿蒙）**：IM SDK 负责登录、消息与在线状态；RTC SDK 负责音视频采集与渲染，Android / iOS / Web 三端可直接用 CallKit 接管来电与通话界面；业务 UI 层承载匹配列表、来电页、通话页、聊天、礼物、举报与评价；系统能力包括摄像头、麦克风、悬浮窗、通知与 VoIP。

- **IM 云**：唯一信令通道，承载呼叫邀请、接听 / 拒绝 / 取消 / 挂断、通话中文本、系统通知、离线消息漫游与多端同步；CallKit 的通话状态机也跑在这一层。内容审核、即时推送、消息翻译、语音转文字作为增值服务挂在 IM 侧。

- **RTC**：媒体通道，提供频道、音视频轨道、弱网对抗、首帧优化与 RTC Token；网络传输由 RTC 服务承担，客户端需确定频道及发布的媒体轨道。

- **业务服务器**：账号与 Token 服务（业务登录校验后签发 User Token）、匹配与推荐（标签 / 地域 / 在线 / 冷却期）、通话记录落库、风控与处置（异常通话、举报、黑名单同步）。**服务端参与通话编排的程度取决于接入路线**：只做 Android / iOS / Web、全端采用 CallKit 时，呼叫邀请、频道与通话状态机都在客户端组件内，服务端只需签发 IM User Token（登录用）、记录通话并做风控；RTC App ID、Token 与 UID 由 CallKit 内部通过 IM SDK 获取，业务服务端不需要实现 RTC Token 接口。技术栈超出三端、全端采用自建信令时，服务端才需要生成 callId、频道名、维护忙碌锁并下发 RTC Token。

两条路线的服务端职责不同，实施计划应分别评估：

- **CallKit 路线（Android / iOS / Web 默认）**：A 调 `startSingleCall` → CallKit 经 IM 把邀请送达 B 并弹来电页 → CallKit 内部通过 IM SDK 获取 RTC App ID、Token 与 UID，完成频道加入和媒体协商 → 挂断后回调把 `reason` 与 `callInfo` 给客户端，客户端上报服务端落记录。服务端**不参与逐通电话的调度**。

- **自建信令路线（技术栈超出三端 / 深度定制）**：A 调业务接口 → 服务端生成 `callId`、频道名与 RTC Token 并落库 → 信令经 IM 自定义消息送达 B → 双方用服务端下发的参数加入同一频道 → 挂断按 `call_end` 对齐并结束处理。

:::tip
**选型建议：** Android、iOS、Web 全端使用 CallKit 时，邀请、来电页、状态机和频道管理由组件处理，服务端负责 IM User Token 签发、通话记录与风控；RTC 凭证由 CallKit 内部获取，无需额外的 RTC Token 接口。技术栈包含 HarmonyOS 等其他端，或需要完全自定义呼叫流程时，使用 [开发与集成（自建信令）](#开发与集成-自建信令) 的自建信令方案。
:::

### 能力清单

| 能力 | 承载组件 | 必要性 | 说明 |
| --- | --- | --- | --- |
| 单聊会话与消息收发 | IM | 必须 | 文本/图片/语音/视频/自定义消息，破冰与日常互动的主载体 |
| 一对一音视频通话 | CallKit / RTC SDK | 必须 | 视频为默认形态，音频通话复用同一套信令 |
| 一对一语音通话 | CallKit / RTC SDK | 建议 | callType=audio，适用于弱网、夜间及无需视频的场景 |
| 消息漫游与多端同步 | IM | 建议 | 换机/多端仍可看到历史；离线消息默认存 7 天 |
| 已读回执与撤回 | IM | 建议 | 会话已读 + 单条已读；撤回默认 2 分钟，控制台可调 |
| 关系链与黑名单 | IM + App Server | 必须 | 关注/互关、拉黑、举报冷却，决定“能不能发、是否允许呼叫” |
| 呼叫信令 | IM | 必须 | 邀请、接听、拒绝、取消、挂断、忙线 |
| 通话中文本消息 | IM | 必须 | 单聊会话贯通呼叫前后，形成完整聊天记录 |
| 离线来电推送 | 离线推送（APNs / 厂商） | 必须 | 被叫 App 离线时唤醒到振铃页 |
| 内容审核 | 内容审核 | 建议 | 文本/图片/音频/视频消息审核，社交合规基线 |
| 消息翻译 | 消息翻译 | 可选 | 跨语种社交场景 |
| 语音转文字 | 语音转文字 | 可选 | 语音消息转字幕、弱听环境可用 |
| 即时推送 | 即时推送 | 可选 | 运营活动、召回、系统公告 |

### 方案选型：CallKit 还是自建信令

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
**建议的策略：** 只做 Android / iOS / Web 三端，全端用 CallKit，减少信令与通话状态机的开发工作量；技术栈只要超出这三端（鸿蒙、小程序、自研容器、需复用既有通话框架等），**全端按 [开发与集成（自建信令）](#开发与集成-自建信令) 实现**，各端应使用同一条信令路线。通话标识按接入路线分别管理：CallKit 路线的 `callId` 由组件在结束回调里给出，自建信令路线的 `callId` 与频道名由业务服务端生成；中途切换路线时，历史记录里的旧标识单独保留，**应分别保存，不合并为同一标识**。
:::

## 快速开始

本节通过两台设备验证 IM 登录、呼叫信令和音视频接通的最小流程。

### 准备工作

- 登录 [环信控制台](https://console.easemob.com) 创建应用，获取 **App Key**（格式 `orgname#appname`）、**Client ID**、**Client Secret**。**CallKit 需要的全部信息都在这一个控制台里**，不需要再开通其他平台账号。

- 在控制台为应用**开通 IM 套餐**，并开通 **实时音视频 RTC** 增值服务（CallKit 依赖）。开通音视频服务后需等待约 **15 分钟**才能发起通话，联调时不要误判为代码问题。

- 在 **用户管理** 创建至少 2 个测试用户，记录用户 ID 与 Token；生产环境改用服务端签发。

- **仅自建信令路线（IM 信令 + 自建 RTC）时才需要 RTC App ID**：`App ID` 与 Token 鉴权密钥同样在**环信控制台**获取——登录后进入应用管理 / 实时音视频配置即可查看，也可由商务协助核对。快捷入口：[环信控制台](https://console.easemob.com)｜[管理和配置应用](https://doc.easemob.com/product/console/app_manage.html)｜[开通增值服务](https://doc.easemob.com/product/console/purchase_value_added.html)。A 路线用 CallKit 不需要单独申请，开通 RTC 增值服务即可。

- 若需要离线来电：配置 APNs 证书 / 各厂商推送密钥，并上传 VoIP 证书（iOS）。

:::tip
**凭证边界：** `Client Secret` 与 `App Token` 只能保存在服务端，绝不能下发到客户端；客户端只拿 **用户 ID + User Token**。
:::

### 获取凭证与最小服务端

先用一个能返回 User Token 的接口把客户端跑起来。服务端两步：拿 App Token → 换 User Token。

```bash
# POST https://{host}/{org_name}/{app_name}/token
curl -X POST 'https://a1.easemob.com/your_org/your_app/token' \
  -H 'Content-Type: application/json' \
  -d '{
    "grant_type": "client_credentials",
    "client_id": "YOUR_CLIENT_ID",
    "client_secret": "YOUR_CLIENT_SECRET"
  }'
```

```bash
# POST https://{host}/{org_name}/{app_name}/token
curl -X POST 'https://a1.easemob.com/your_org/your_app/token' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '{
    "grant_type": "inherit",
    "username": "user_a",
    "autoCreateUser": false,
    "ttl": 3600
  }'

# 返回：{ "access_token": "YWMt...", "expires_in": 3600, "user": { "username": "user_a", ... } }
```

以下服务端参考实现使用 JDK `HttpClient` 完成 App Token 缓存、401 后刷新及授权注册，并通过 Spring Boot 接口向客户端提供 IM 凭证。示例使用手工拼接 JSON 和正则提取字段，**用于说明调用流程**；生产环境需按本节末尾的清单调整。

```java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.time.Instant;
import java.util.UUID;
import java.util.concurrent.locks.ReentrantLock;
import java.util.regex.Matcher;
import java.util.regex.Pattern;

/**
 * IM Token 服务：单文件可运行，只依赖 JDK 11+ 的 java.net.http，无第三方库。
 * <pre>
 * EasemobTokenService svc = new EasemobTokenService(
 *         "https://a1.easemob.com", "your_org", "your_app",
 *         "YOUR_CLIENT_ID", "YOUR_CLIENT_SECRET");
 * String appToken  = svc.appToken();                 // 只在服务端使用，禁止下发
 * String userToken = svc.userToken("u_8f3a91c2", 3600);
 * </pre>
 */
public class EasemobTokenService {

    // 零依赖演示：用正则取字段。生产请用 Jackson/Gson 反序列化，见下方边界说明
    private static final Pattern ACCESS_TOKEN = Pattern.compile("\"access_token\"\\s*:\\s*\"([^\"]+)\"");
    private static final Pattern EXPIRES_IN = Pattern.compile("\"expires_in\"\\s*:\\s*(\\d+)");
    private static final Duration EARLY_REFRESH = Duration.ofMinutes(10);

    private final String host;
    private final String org;
    private final String app;
    private final String clientId;
    private final String clientSecret;
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5))
            .build();
    private final ReentrantLock refreshLock = new ReentrantLock();

    private volatile String appToken;
    private volatile Instant appTokenExpireAt = Instant.EPOCH;

    public EasemobTokenService(String host, String org, String app,
                               String clientId, String clientSecret) {
        this.host = host;
        this.org = org;
        this.app = app;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
    }

    /** App Token：进程内缓存，提前 10 分钟刷新；并发时只放一个线程去换，其余复用结果。 */
    public String appToken() throws Exception {
        if (isFresh(appToken)) {
            return appToken;
        }
        refreshLock.lock();
        try {
            if (isFresh(appToken)) {
                return appToken;
            }
            String body = "{\"grant_type\":\"client_credentials\","
                    + "\"client_id\":\"" + clientId + "\","
                    + "\"client_secret\":\"" + clientSecret + "\"}";
            String json = post("/token", body, null);
            long expiresIn = Long.parseLong(field(json, EXPIRES_IN, "expires_in"));
            appToken = field(json, ACCESS_TOKEN, "access_token");
            appTokenExpireAt = Instant.now().plusSeconds(expiresIn);
            return appToken;
        } finally {
            refreshLock.unlock();
        }
    }

    /** User Token：业务登录态校验通过后再签发，ttl 由业务决定（建议不超过 24 小时）。 */
    public String userToken(String userId, int ttlSeconds) throws Exception {
        String body = "{\"grant_type\":\"inherit\","
                + "\"username\":\"" + userId + "\","
                + "\"autoCreateUser\":false,"
                + "\"ttl\":" + ttlSeconds + "}";
        String json = post("/token", body, appToken());
        return field(json, ACCESS_TOKEN, "access_token");
    }

    /** 授权注册：只有携带 App Token 才能创建用户，避免客户端被刷注册。接口要求请求体为数组。 */
    public String createUser(String userId) throws Exception {
        String body = "[{\"username\":\"" + userId + "\","
                + "\"password\":\"" + UUID.randomUUID() + "\"}]";
        return post("/users", body, appToken());
    }

    private boolean isFresh(String token) {
        return token != null && Instant.now().isBefore(appTokenExpireAt.minus(EARLY_REFRESH));
    }

    /** 401 视为 App Token 失效：清缓存换新后重试一次（仅当本次请求带的是 App Token）。 */
    private String post(String path, String body, String bearer) throws Exception {
        String token = bearer;
        for (int attempt = 0; attempt < 2; attempt++) {
            HttpRequest.Builder builder = HttpRequest.newBuilder()
                    .uri(URI.create(host + "/" + org + "/" + app + path))
                    .timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .POST(HttpRequest.BodyPublishers.ofString(body, StandardCharsets.UTF_8));
            if (token != null) {
                builder.header("Authorization", "Bearer " + token);
            }
            HttpResponse<String> resp = http.send(builder.build(),
                    HttpResponse.BodyHandlers.ofString(StandardCharsets.UTF_8));
            if (resp.statusCode() == 401 && attempt == 0 && token != null) {
                appToken = null;
                appTokenExpireAt = Instant.EPOCH;
                token = appToken();
                continue;
            }
            if (resp.statusCode() / 100 != 2) {
                throw new IllegalStateException("Easemob " + path + " "
                        + resp.statusCode() + " " + resp.body());
            }
            return resp.body();
        }
        throw new IllegalStateException("Easemob " + path + " retry failed");
    }

    private static String field(String json, Pattern pattern, String name) {
        Matcher matcher = pattern.matcher(json);
        if (!matcher.find()) {
            throw new IllegalStateException("missing " + name + " in response: " + json);
        }
        return matcher.group(1);
    }
}
```

```java
import org.springframework.web.bind.annotation.*;

@RestController
public class ImTokenController {

    // App Key 是公开标识，可以下发客户端；Client Secret 只能留在服务端
    private static final String APP_KEY = "your_org#your_app";

    private final EasemobTokenService tokens = new EasemobTokenService(
            "https://a1.easemob.com", "your_org", "your_app",
            "YOUR_CLIENT_ID", "YOUR_CLIENT_SECRET");

    /**
     * 前端业务登录成功后调用：校验业务登录态，换成IM User Token。
     * 返回体直接给客户端用于 IM 登录 / CallKit 的 Provider initConfig。
     */
    @PostMapping("/api/im/token")
    public ImCredential issue(@RequestHeader("Authorization") String bizToken) throws Exception {
        String userId = BizSession.verify(bizToken);   // 换成你自己的登录态校验
        String token = tokens.userToken(userId, 3600);
        return new ImCredential(APP_KEY, userId, token);
    }

    public record ImCredential(String appKey, String userId, String token) {
    }
}
```

```jsx
// 业务登录成功后先取 IM 凭证，再把三个字段直接喂给 CallKit 的 Provider
const cred = await fetch("/api/im/token", {
  method: "POST",
  headers: { Authorization: `Bearer ${bizToken}` },
}).then((r) => r.json());        // { appKey, userId, token }

<Provider initConfig={{ appKey: cred.appKey, userId: cred.userId, token: cred.token }}>
  <CallKit ... />
</Provider>

// 拿到的是同一对凭证：Android 用 EMClient.getInstance().loginWithToken(userId, token, callback)，HarmonyOS 用 ChatClient.getInstance().loginWithToken(userId, token)，iOS 用 EMClient.shared().login(withUsername:token:)
```

示例已通过 JDK 11 编译，并用本地 mock 服务验证了 App Token 缓存、User Token 解析与 401 重建逻辑；真实环境需替换 host 与凭证后做一次联调。

:::tip
获取 App Token 与 User Token 共用同一接口，调用频率上限为 **300 次/秒/App Key**。生产环境务必缓存，不要每次登录都重新申请。
:::

### 跑通第一条视频通话（Android/iOS/Web）

按以下五步完成最小接入。IM SDK 初始化 → CallKit 初始化 → 监听 → 登录 → 呼叫。三端任选两端组合即可互打（例如 Android 主叫、iOS 被叫，或 Web 主叫、Android 被叫）。

#### Android

```kotlin
dependencies {
    // IM SDK + CallKit，版本建议保持同一批（最新版本见 Maven 仓库）
    implementation("io.hyphenate:hyphenate-chat:4.16.0")
    implementation("io.hyphenate:chat-call-kit:4.16.0")
}
```

```kotlin
// 1) 初始化 IM SDK（CallKit 以 IM 作为信令通道）
val options = ChatOptions().apply {
    appKey = "your_org#your_app"
    autoLogin = false
}
ChatClient.getInstance().init(this, options)

// 2) 初始化 CallKit（全局一次）
val config = CallKitConfig().apply {
    incomingRingFile = "assets://incoming_ring.mp3"   // 可选：自定义铃声
    callTimeout = 30                                  // 呼叫超时（秒）
}
CallKitClient.init(this, config)
```

```kotlin
// 通话事件监听
private val listener = object : CallKitListener {
    override fun onReceivedCall(userId: String, callType: CallType, ext: JSONObject?) {
        // 收到来电：CallKit 已自动弹来电页、播放铃声
    }
    override fun onEndCallWithReason(reason: CallEndReason, callInfo: CallInfo?) {
        // 上报业务服务端：结束原因 + 通话时长，用于通话记录与风控
    }
    override fun onCallError(errorType: CallKitClient.CallErrorType, errorCode: Int, description: String?) {
        // 呼叫失败：给用户可解释的提示
    }
}
CallKitClient.callKitListener = listener

// 登录 IM（token 由你的服务端下发）
ChatClient.getInstance().loginWithToken(userId, token, object : ChatCallback {
    override fun onSuccess() { /* 进入主界面 */ }
    override fun onError(code: Int, error: String?) { /* 提示重新登录 */ }
})

// 发起呼叫
val ext = JSONObject().apply { put("callId", "c_20261124_001") }
CallKitClient.startSingleCall(CallType.SINGLE_VIDEO_CALL, "peer_user_id", ext)
```

:::tip
**类名说明：** 上例的 `ChatClient` / `ChatOptions` / `ChatCallback` 是 CallKit 提供的类型别名（`import com.hyphenate.callkit.utils.*`），分别等价于 IM SDK 的 `EMClient` / `EMOptions` / `EMCallBack`。只集成 IM、未引入 CallKit 的模块请直接使用后者；引进 CallKit 后两种写法都可以，但同一文件内不要混用。
:::

#### iOS

```swift
// 添加依赖：Xcode > File > Add Package Dependencies…
//   https://github.com/easemob/easemob-callkit-iOS
//   依赖规则选 Exact Version（与 IM SDK 同批，如 4.26.1），产品选 EaseCallUIKit 加入 App Target
// Info.plist 需声明 NSCameraUsageDescription / NSMicrophoneUsageDescription

import HyphenateChat
import EaseCallUIKit

// 1) 初始化 IM SDK 与 CallKit（App 启动时各一次，顺序不可颠倒：先 IM，后 CallKit）
let options = EMOptions(appkey: "org#app")
options.apnsCertName = "Your_APNS_Dev"      // 离线来电需要；仅联调在线通话可先不配
EMClient.shared().initializeSDK(with: options)

let config = CallKitConfig()                 // EaseCallUIKit.CallKitConfig
CallKitManager.shared.setup(config)
```

```swift
// 2) 通话事件监听
extension HomeViewController: CallServiceListener {
    func didUpdateCallEndReason(reason: CallEndReason, info: CallInfo) {
        // 上报业务服务端：结束原因 + 通话时长，用于通话记录与风控
        api.reportCallEnd(callId: info.inviteMessageId, reason: reason, duration: Int(info.duration))
    }
    func remoteUserDidJoined(userId: String, channelName: String, type: CallType) {
        // 对端已加入频道：开始计时
        session.start(channelName: channelName)
    }
    func didOccurError(error: CallError) {
        // 呼叫失败：给用户可解释的提示
    }
}
CallKitManager.shared.addListener(self)

// 3) 登录 IM（token 由你的服务端下发）
EMClient.shared().login(withUsername: userId, token: token) { _, error in
    if let error = error { print("login failed: \(error.errorDescription ?? "")") }
}

// 4) 发起呼叫（需要透传扩展信息时用 call(with:type:extensionInfo:)）
CallKitManager.shared.call(with: "peer_user_id", type: .singleVideo)
```

:::tip
以上签名按 EaseCallUIKit 4.26.1 源码核对：`remoteUserDidJoined / Left` 为 `(userId:channelName:type:)` 三参数；`CallInfo.inviteMessageId` 是非可选 `String`，`CallInfo.duration` 为 `UInt`（秒）。官方“集成”页示例里的 `uid: UInt` 参数在 4.26.1 / 5.0.0 源码中都不存在，以头文件为准。
:::

#### Web

```bash
npm install easemob-chat-uikit
# 或 yarn add easemob-chat-uikit；生产环境必须 HTTPS，本地联调可用 localhost
```

```jsx
import { Provider, CallKit, rootStore } from "easemob-chat-uikit";
import "easemob-chat-uikit/style.css";

const callKitRef = useRef(null);

// Provider 内部完成 IM 登录（等价于 conn.open({ user, accessToken })）
<Provider initConfig={{ appKey: "org#app", userId, token }}>
  <CallKit
    ref={callKitRef}
    chatClient={rootStore.client}            // Provider 外首帧为空，正式接入建议在子组件里 useClient() 取 IM 实例
    enableRingtone
    onReceivedCall={(callType, userId, ext) => { /* 已自动弹来电窗并响铃 */ }}
    onEndCallWithReason={(reason, callInfo) =>
      api.reportCallEnd({ reason, callId: callInfo.callId, duration: callInfo.duration })}
    onCallError={(err) => toast(err.message)}
  />
</Provider>

// 发起呼叫：callType 取 "video" / "audio"
callKitRef.current?.startSingleCall({
  to: "peer_user_id",
  callType: "video",
  msg: "邀请你进行视频通话",
});
```

用另一台设备、另一浏览器标签页或模拟器以 `peer_user_id` 登录，即可看到来电页。挂断后各端在结束回调里拿到 `reason` 与通话信息（Android 取 `CallInfo.callTime`，iOS / Web 取 `duration`），上报业务服务端落通话记录。

官方入口：[Android 快速开始](https://doc.easemob.com/callkit/v5/android/quickstart.html)｜[Android 跑通示例项目](https://doc.easemob.com/callkit/v5/android/sample_runthrough.html)｜[iOS 快速开始](https://doc.easemob.com/callkit/v5/ios/quickstart.html)｜[iOS 运行示例项目](https://doc.easemob.com/callkit/v5/ios/sample_runthrough.html)｜[Web 快速开始](https://doc.easemob.com/callkit/v4/web/quickstart.html)｜[Web 跑通示例项目](https://doc.easemob.com/callkit/web/v4/sample_runthrough.html)。

### 跑通第一条私聊消息（Android/iOS/Web）

通信的起点不是通话，而是**一条能送达的消息**。登录 IM 后先发一条文本，确认到达、已读与审核都正常，再去做呼叫。三端 API 形状不同、语义一致：单聊 `to` 填对方 userId，消息送达后落库、参与漫游与未读计数。

#### Android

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

#### iOS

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

#### Web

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

:::tip
**验收三条：** 对端能收到并落库；未读红点随会话已读清除；命中敏感词的消息被拦截或替换。三条都过，再进入通话联调。
:::

官方入口：快速开始 [Android](https://doc.easemob.com/v4/android/quickstart.html)｜[iOS](https://doc.easemob.com/v4/ios/quickstart.html)｜[Web](https://doc.easemob.com/v4/web/quickstart.html)；发送消息 [Android](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)；会话已读回执 [Android](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)。

### 环境与版本要求

| 端 | 要求 | 备注 |
| --- | --- | --- |
| Android | API Level 24+；JDK 17；Gradle 8.13；Kotlin 2.0.21 | CallKit 需悬浮窗、锁屏、录音、摄像头权限 |
| iOS | Xcode 16+；最低 iOS 15.0；SPM（推荐）或 CocoaPods 1.14.3+ | VoIP / 画中画需额外证书与后台权限 |
| Web | React 18+；Node 18+；IM SDK 4.16.0+ 或 UIKit 2.0.0+；现代浏览器（Chrome / Firefox / Safari / Edge） | CallKit 为 easemob-chat-uikit 组件；生产环境必须 HTTPS，本地可用 localhost |
| HarmonyOS | DevEco Studio NEXT 5.0.3.900+；API 12+；HarmonyOS 5.x 真机或模拟器 | SDK 为字节码 HAR，需 useNormalizedOHMUrl=true |
| 服务端 | 可访问公网 HTTPS；JDK 11+（Token 服务）／17+（Spring Boot 3 示例） | 需能访问 IM REST 与 RTC 服务 |

### 常见问题排查

| 现象 | 最常见原因 | 处理 |
| --- | --- | --- |
| 登录失败 Unable to authenticate | User Token 与 App Key 不属于同一应用，或用户 ID 不匹配 | 核对 token 所属 App 与登录用户；确认未被封禁 |
| 发起通话立即失败 | 对方不在线 / 自己未登录成功 / 未开通 RTC | 先查在线状态，再确认 RTC 服务已开通 |
| 能振铃，接通黑屏 | 摄像头权限未授予，或频道/Uid 不一致 | 动态申请权限；核对两端 channelName 与 uid |
| 被叫收不到来电（App 已退出） | 未配置离线推送或证书错误 | 按“建立单聊与通知链路”（CallKit：[Android](#_3-建立单聊与通知链路)、[iOS](#_3-建立单聊与通知链路-1)、[Web](#_3-建立单聊与通知链路-2)；自建信令：[Android](#_3-建立单聊与通知链路-3)、[iOS](#_3-建立单聊与通知链路-4)、[Web](#_3-建立单聊与通知链路-5)、[HarmonyOS](#_3-建立单聊与通知链路-6)）中的离线推送说明配置 APNs / 厂商通道并上传设备 Token |
| Web 端无法采集音视频 | 非 HTTPS 或未 localhost | 改用 HTTPS 域名；浏览器需用户手势触发采集 |

## 开发与集成（CallKit 方式）

选择 Android、iOS 或 Web，按当前端的 1–6 步完成接入。每个端均包含账号与凭证、IM、单聊、通话、异常处理和上线验证。

### Android

#### 1. 准备账号、IM User Token 与服务端接口

在[环信控制台创建应用](https://doc.easemob.com/product/console/app_create.html)后，获取 App Key、Client ID 与 Client Secret。

:::tip
**官方文档：** [User Token 鉴权（含动态 Token）](https://doc.easemob.com/document/server-side/easemob_user_token.html)｜[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[授权注册用户](https://doc.easemob.com/document/server-side/account_register_authorized_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)。
:::

##### 用户体系设计

IM 用户 ID 与应用内账号需一一映射，建议规则：

- **ID 不可猜测**：不要直接用手机号、生日、连续数字（如 `1111`、`12345`），建议随机串或加盐哈希，避免被恶意枚举。

- **与业务账号解耦**：业务侧用自增 ID / UUID，映射到 IM userId 后落库，便于后续换绑与迁移。

- **注册模式用“授权注册”**：仅服务端携带 App Token 才能创建用户，防止被刷注册。

```bash
# POST /{org_name}/{app_name}/users（请求体为数组，可一次传多个用户）
curl -X POST 'https://a1.easemob.com/your_org/your_app/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '[{
    "username": "u_8f3a91c2",
    "password": "随机强密码"
  }]'
```

:::tip
用户注册、账户管理、离线推送相关接口 **合计** 调用上限为 **100 次/秒/App Key**；批量注册建议在业务低峰异步执行。
:::

##### 登录链路

客户端只与业务服务端交互：业务登录 → 服务端校验 → 返回 `userId + token` → 客户端 IM 登录。Token 到期前由 SDK 通知或业务定时刷新，客户端用更新接口替换（部分平台为 `renewToken`）。

##### 动态 User Token（可选，降低 REST 依赖）

若希望完全不依赖 REST 签发，可在服务端本地生成动态 Token：
```text
source = clientId + appkey + userId + curTime + ttl + clientSecret
signature = lowercase_hex( SHA256( UTF8(source) ) )
payload = { signature, appkey, userId, curTime, ttl }
userToken = Base64URL( "dt-" + JSON(payload) )
```
:::tip
拼接顺序必须严格一致、不插入分隔符；`curTime` 与 `ttl` 用十进制整数。签名逻辑只能放在服务端。
:::

所有接口以 `Authorization: Bearer {App Token}` 鉴权，路径前缀统一为 `https://{host}/{org_name}/{app_name}`。

| 用途 | 方法 / 路径 | 关键参数 |
| --- | --- | --- |
| 获取 App Token | POST /token | grant_type=client_credentials、client_id、client_secret |
| 获取用户 Token | POST /token | grant_type=inherit、username、autoCreateUser、ttl |
| 注册用户 | POST /users | 请求体为**数组**，元素含 username、password |
| 查询在线状态 | GET /users/{username}/status | 返回 `data.<用户ID>`，值为 online / offline |
| 发送单聊消息 | POST /messages/users | from、to（数组）、type、body.msg、sync_device |
| 封禁 / 解禁用户 | POST /users/{username}/deactivate、/users/{username}/activate | 风控处置 |
| 拉黑关系 | POST /users/{owner_username}/blocks/users | usernames（数组），与业务黑名单双向同步 |
| 消息翻译 | 翻译消息内容 / 语言列表 / 检测源语言 | 见“消息翻译”集成文档 |

调用频率：获取 App/User Token 上限 **300 次/秒/App Key**；用户账户、离线推送相关接口合计 **100 次/秒/App Key**。建议统一在一个 `EasemobClient` 里做令牌缓存、重试（401 时重建 App Token）与限流。

官方入口：[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html)｜[查询在线状态](https://doc.easemob.com/document/server-side/account_presence_obtain_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)｜[调用频率限制](https://doc.easemob.com/document/server-side/limitationapi.html)。

#### 2. 初始化 IM 并登录

初始化 IM SDK，使用业务服务端下发的 `userId + token` 登录，并注册消息监听。Android 可使用 `EMClient` / `EMOptions`；接入 CallKit 时也可使用其对应类型别名。

```kotlin
import com.hyphenate.chat.EMClient
import com.hyphenate.chat.EMCallBack
import com.hyphenate.chat.EMOptions

val options = EMOptions().apply {
    appKey = "org#app"
    autoLogin = false
}
EMClient.getInstance().init(applicationContext, options)

EMClient.getInstance().loginWithToken(userId, token, object : EMCallBack {
    override fun onSuccess() { /* 可开始收发消息 */ }
    override fun onError(code: Int, error: String?) { }
})
```

官方入口：[登录与鉴权](https://doc.easemob.com/v4/android/login.html)。

#### 3. 建立单聊与通知链路

（文字主线）

视频社交的第一触点通常发生在**单聊会话**里：打招呼、发表情、发语音、约时间，再到点“视频”。会话是两条主线的共用容器，会话能力为后续通话提供用户关系与历史消息。

##### 会话模型与消息收发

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



##### 消息类型与使用建议

| 类型 | 1V1 场景用途 | 注意事项 |
| --- | --- | --- |
| 文本 | 打招呼、日常聊天、约通话 | 全量过内容审核；跨语种叠加翻译 |
| 图片 | 头像、生活照、作品 | 先压缩再上传，列表用缩略图；审核覆盖图片与图内文字 |
| 语音 | 低门槛交流、长语音留言 | 展示时长；可叠加语音转文字提升可读性 |
| 视频 / 文件 | 短视频、资料 | 限制大小与时长，上传失败要可重试 |
| 位置 | 线下见面、附近场景 | 注意隐私，默认不主动分享 |
| 自定义消息 | 通话邀请、礼物、评价卡片、系统提示 | 用 customEvent 区分语义，便于灰度与埋点 |
| 透传消息 | “正在输入”“已读”等轻指令 | 不存储、不走离线，不能承载关键业务状态 |

##### 回执、漫游与撤回

- **会话已读 vs 单条已读**：进入会话时发一次会话已读回执（Android / iOS 调 `ackConversationRead`，Web 发一条 `type: "channel"` 的会话已读回执消息）即可清红点，成本最低；只有“已读文案”类产品才需要逐条已读回执。

- **消息漫游**：换机、重装、多端登录都要能拉到历史消息；离线消息默认存储 **7 天**，存储时长与套餐相关，上线前确认。

- **撤回与编辑**：撤回默认限制 **2 分钟**内，可在控制台调整（上限 7 天）；编辑消息与表情回复属于增强项，按产品需要开启。

- **本地优先**：消息先落本地再发，弱网时展示“发送中”，失败可重发，避免用户以为丢消息。

官方入口：[会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回消息（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

##### 关系链与安全

- **关注 / 互关**：作为推荐权重与“是否允许呼叫”的软门槛，互关后才开放视频呼叫可减少陌生呼叫带来的骚扰。

- **黑名单双写**：IM 黑名单负责“消息不落地”，业务黑名单负责“不能出现在推荐、不能呼叫”，两处必须同步，否则会出现“拉黑了还能被呼”。

- **举报入口**：会话页与通话页都要常驻举报；举报成功后进入冷却期，期间禁止主动发起聊天与通话。

- **审核处置**：内容审核命中后按等级处置——拦截消息、限时禁言、封禁账号，处置结果回写到业务侧并同步黑名单。

##### 会话列表、离线推送与通知路由

- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端不必重复存；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成三件事：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不要进通话页。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页靠状态同步收起。


消息收发、回执与漫游的官方入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

#### 4. 发起和接听通话

初始化组件 → 注册通话回调 → 发起或接听通话 → 上报结束原因。RTC App ID、Token 与 UID 由 CallKit 内部通过 IM SDK 获取，频道加入与媒体协商由组件完成，业务代码不重复入会。

Android 使用 `CallKitClient.init(context, config)` 初始化，设置 `CallKitClient.callKitListener`，调用 `startSingleCall` 发起通话。需要昵称和头像时实现 `CallInfoProvider`。

```kotlin
// settings.gradle.kts：确保 mavenCentral() 已加入 repositories
// app/build.gradle.kts：
implementation("io.hyphenate:chat-call-kit:4.16.0")

// 初始化顺序不可颠倒：先 IM，后 CallKit
val options = ChatOptions().apply {
    appKey = "org#app"
    autoLogin = false
}
ChatClient.getInstance().init(this, options)

val config = CallKitConfig().apply {
    incomingRingFile = "assets://incoming_ring.mp3"
    outgoingRingFile = "assets://outgoing_ring.mp3"
    dingRingFile     = "assets://ding.mp3"
    callTimeout      = 30
}
CallKitClient.init(this, config)
```

```kotlin
private val listener = object : CallKitListener {
    override fun onReceivedCall(userId: String, callType: CallType, ext: JSONObject?) {
        // 收到来电；ext 是对端 startSingleCall 时透传的业务字段（业务单号、场景来源）
        report("ringing", ext?.optString("callId"))
    }

    override fun onRemoteUserJoined(userId: String, callType: CallType, channelName: String) {
        // 对端已加入频道：此处开始计时
        session.start(channelName)
    }

    override fun onRemoteUserLeft(userId: String, callType: CallType, channelName: String) {
        session.stop(channelName)
    }

    override fun onEndCallWithReason(reason: CallEndReason, callInfo: CallInfo?) {
        // 统一收口：上报原因 + 时长，服务端据此落通话记录与风控
        // 注意：Android 的 CallInfo 没有 duration 字段；callTime 是已接通秒数（由内部计时器每秒刷新，未接通为 0）
        api.reportCallEnd(callInfo?.callId, reason.name, callInfo?.callTime)
    }

    override fun onCallError(errorType: CallKitClient.CallErrorType, errorCode: Int, description: String?) {
        toast(description ?: "通话异常")
    }

    override fun onRtcEngineCreated(engine: RtcEngine) {
        // 定制视频分辨率/美颜等，见“体验与质量优化”一节
    }
}
CallKitClient.callKitListener = listener
```

```kotlin
if (!ChatClient.getInstance().isLoggedInBefore) {
    toast("请先登录"); return
}
val ext = JSONObject().apply {
    put("callId", "c_20261124_001")
    put("scene", "match")
}
CallKitClient.startSingleCall(CallType.SINGLE_VIDEO_CALL, "peer_user_id", ext)
```

```kotlin
class MyCallInfoProvider : CallInfoProvider {
    override fun asyncFetchUsers(
        userIds: List<String>,
        onValueSuccess: OnValueSuccess<List<CallKitUserInfo>>
    ) {
        // 从业务接口批量取昵称/头像（建议本地缓存）
        val list = userIds.map { userId ->
            CallKitUserInfo().apply {
                this.userId = userId
                this.nickName = cache.nickname(userId)
                this.avatar = cache.avatar(userId)
            }
        }
        onValueSuccess.onSuccess(list)   // 异步取数时在数据返回后回调 onSuccess
    }

    override fun asyncFetchGroupInfo(
        groupId: String,
        onValueSuccess: OnValueSuccess<CallKitGroupInfo>
    ) {
        // 1V1 场景返回占位群信息即可；群聊场景换成真实群名/群头像
        onValueSuccess.onSuccess(
            CallKitGroupInfo().apply { this.groupID = groupId }
        )
    }
}
CallKitClient.callInfoProvider = MyCallInfoProvider()
```

语音通话调用 `CallKitClient.startSingleCall(CallType.SINGLE_VOICE_CALL, peerId, ext)`。语音模式不采集摄像头，只发布音频；结束后按回调上报原因与时长。视频呼叫连续失败 2 次或上行带宽持续不足时，提示用户改用语音，由用户确认后再发起。

官方入口：[CallKit 产品概述](https://doc.easemob.com/callkit/v5/android/product_overview.html)。

#### 5. 处理接通、异常与通话记录

与业务规则

流程：IDLE→ CALLING→ RINGING→ CONNECTED→ ENDED

| 状态 | 进入条件 | 退出与超时 | UI 要点 |
| --- | --- | --- | --- |
| CALLING | 主叫发出邀请 | 收到接听 → CONNECTED；收到拒绝/取消 → ENDED；30s 无响应 → 超时 | 显示“正在呼叫”，可取消 |
| RINGING | 被叫收到邀请 | 接听 → CONNECTED；拒接 → ENDED；超时同主叫 | 来电页 + 铃声 + 通知栏，接听/挂断双按钮 |
| CONNECTED | 双方加入同一频道 | 任一方挂断 / 断线超时 → ENDED | 计时、静音、翻转摄像头、切换扬声器、礼物、举报 |
| ENDED | 收到 call_end 或本地结束 | — | 展示时长；弹出评价与举报入口 |

#### 呼叫前的五道校验（建议放在服务端）

1. **在线状态**：查询对方是否在线（离线则直接走推送或提示“对方当前不在线”）。

2. **忙碌锁**：Redis 以用户为 key 做互斥，通话中拒绝新呼叫，返回“对方忙线中”。

3. **关系与黑名单**：拉黑、举报冷却期内不可呼叫。

4. **额度**：按业务规则校验当日呼叫次数或累计时长上限，超限在呼叫前拦住，避免接通后强制挂断。

5. **频次**：同一对用户 N 分钟内呼叫次数上限，防骚扰。

#### 通话记录与结束处理

通话记录以**服务端记录为准**，客户端只做展示。推荐口径：

- 记录起点：`CONNECTED`（双方入会）时刻，而非振铃；

- 记录终点：收到 `call_end` 与心跳超时的较晚者；

- 落库字段：`callId`、主被叫、开始/结束时间、通话时长、`CallEndReason`、异常标记、留证链接；

- 异常结束（强制杀进程、断网）以心跳缺失判定，超时 15–30s 结束处理，避免挂断状态未同步。

:::tip
CallKit 的 `CallEndReason`（忙线、无响应、其他设备接听、通话中断等）可直接作为记录依据，务必与客户端上报的时长一起落库，供风控与客诉核查。注意字段名因端而异：Android 取 `CallInfo.callTime`（秒），iOS 取 `CallInfo.duration`，Web 取 `callInfo.duration`。
:::

状态与回调的官方说明：[Android 信令逻辑](https://doc.easemob.com/callkit/v5/android/signaling.html)｜[iOS 信令交互逻辑](https://doc.easemob.com/callkit/v5/ios/signaling.html)｜[Web 信令逻辑](https://doc.easemob.com/callkit/v4/web/signaling.html)。

#### 6. 优化体验并完成上线验证

- **分辨率与帧率**：CallKit 默认 1280×720。移动端 1V1 建议 720p / 15–20fps 起步，弱网由 RTC 自动降级，不建议客户端强行锁定高码率。

- **首帧与接通速度**：CallKit 接听后自动入会，组件内先推音频轨、视频轨到位后再显示画面，避免“接通后长时间黑屏”；如需调整编码参数，用 `onRtcEngineCreated` 微调。

- **弱网与断线**：监听 `connection-state-change`，断线 5s 内展示“网络不稳定”，超过 30s 自动结束并记异常。

- **功耗与发热**：后台/画中画时降低采集帧率；长时间通话关闭不必要的美颜滤镜，减少 GPU 占用。

```kotlin
override fun onRtcEngineCreated(engine: RtcEngine) {
    val cfg = VideoEncoderConfiguration()
    cfg.dimensions = VideoEncoderConfiguration.VD_1280x720
    engine.setVideoEncoderConfiguration(cfg)
}
```

- **凭证安全**：Client Secret、App Token 只在服务端；客户端包内无硬编码密钥。

- **权限合规**：摄像头/麦克风/通知权限首次使用前说明用途，提供拒绝后的降级路径（如仅语音）。

- **未成年人保护**：实名/年龄校验、付费上限、夜间呼叫限制，按当地法规落地。

- **举报与留证**：通话页常驻举报入口；1V1 通话可开启录制留证（需双方告知与本地合规确认）。

- **灰度与降级**：RTC 不可用时降级为纯语音或文字，避免整场景不可用。

- **埋点**：呼叫发起/振铃/接通/挂断/失败原因全链路埋点，用于定位转化漏斗。

- **压测**：按峰值并发预留 RTC 套餐与 IM 配额，提前做 100 对并发通话验证。

上线相关官方入口：[CallKit 开通服务](https://doc.easemob.com/callkit/v5/android/product_activation.html)｜[购买指南](https://doc.easemob.com/callkit/v5/android/product_purchase.html)｜[权限与业务逻辑](https://doc.easemob.com/callkit/v5/android/permission.html)｜[常见问题](https://doc.easemob.com/callkit/v5/android/common_issue.html)｜[GDPR 安全合规](https://doc.easemob.com/product/GDPR.html)。

### iOS

#### 1. 准备账号、IM User Token 与服务端接口

在[环信控制台创建应用](https://doc.easemob.com/product/console/app_create.html)后，获取 App Key、Client ID 与 Client Secret。

:::tip
**官方文档：** [User Token 鉴权（含动态 Token）](https://doc.easemob.com/document/server-side/easemob_user_token.html)｜[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[授权注册用户](https://doc.easemob.com/document/server-side/account_register_authorized_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)。
:::

##### 用户体系设计

IM 用户 ID 与应用内账号需一一映射，建议规则：

- **ID 不可猜测**：不要直接用手机号、生日、连续数字（如 `1111`、`12345`），建议随机串或加盐哈希，避免被恶意枚举。

- **与业务账号解耦**：业务侧用自增 ID / UUID，映射到 IM userId 后落库，便于后续换绑与迁移。

- **注册模式用“授权注册”**：仅服务端携带 App Token 才能创建用户，防止被刷注册。

```bash
# POST /{org_name}/{app_name}/users（请求体为数组，可一次传多个用户）
curl -X POST 'https://a1.easemob.com/your_org/your_app/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '[{
    "username": "u_8f3a91c2",
    "password": "随机强密码"
  }]'
```

:::tip
用户注册、账户管理、离线推送相关接口 **合计** 调用上限为 **100 次/秒/App Key**；批量注册建议在业务低峰异步执行。
:::

##### 登录链路

客户端只与业务服务端交互：业务登录 → 服务端校验 → 返回 `userId + token` → 客户端 IM 登录。Token 到期前由 SDK 通知或业务定时刷新，客户端用更新接口替换（部分平台为 `renewToken`）。

##### 动态 User Token（可选，降低 REST 依赖）

若希望完全不依赖 REST 签发，可在服务端本地生成动态 Token：
```text
source = clientId + appkey + userId + curTime + ttl + clientSecret
signature = lowercase_hex( SHA256( UTF8(source) ) )
payload = { signature, appkey, userId, curTime, ttl }
userToken = Base64URL( "dt-" + JSON(payload) )
```
:::tip
拼接顺序必须严格一致、不插入分隔符；`curTime` 与 `ttl` 用十进制整数。签名逻辑只能放在服务端。
:::

所有接口以 `Authorization: Bearer {App Token}` 鉴权，路径前缀统一为 `https://{host}/{org_name}/{app_name}`。

| 用途 | 方法 / 路径 | 关键参数 |
| --- | --- | --- |
| 获取 App Token | POST /token | grant_type=client_credentials、client_id、client_secret |
| 获取用户 Token | POST /token | grant_type=inherit、username、autoCreateUser、ttl |
| 注册用户 | POST /users | 请求体为**数组**，元素含 username、password |
| 查询在线状态 | GET /users/{username}/status | 返回 `data.<用户ID>`，值为 online / offline |
| 发送单聊消息 | POST /messages/users | from、to（数组）、type、body.msg、sync_device |
| 封禁 / 解禁用户 | POST /users/{username}/deactivate、/users/{username}/activate | 风控处置 |
| 拉黑关系 | POST /users/{owner_username}/blocks/users | usernames（数组），与业务黑名单双向同步 |
| 消息翻译 | 翻译消息内容 / 语言列表 / 检测源语言 | 见“消息翻译”集成文档 |

调用频率：获取 App/User Token 上限 **300 次/秒/App Key**；用户账户、离线推送相关接口合计 **100 次/秒/App Key**。建议统一在一个 `EasemobClient` 里做令牌缓存、重试（401 时重建 App Token）与限流。

官方入口：[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html)｜[查询在线状态](https://doc.easemob.com/document/server-side/account_presence_obtain_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)｜[调用频率限制](https://doc.easemob.com/document/server-side/limitationapi.html)。

#### 2. 初始化 IM 并登录

初始化 IM SDK，使用业务服务端下发的 `userId + token` 登录，并注册消息监听。配置 APNs 证书名称，供离线消息与来电提醒使用。

```swift
import HyphenateChat

let options = EMOptions(appkey: "org#app")
options.apnsCertName = "Your_APNS_Product"
EMClient.shared().initializeSDK(with: options)

EMClient.shared().login(withUsername: userId, token: token) { _, error in
    if let error = error {
        print("login failed: \(error.errorDescription ?? "")")
    }
}
```

官方入口：[登录与鉴权](https://doc.easemob.com/v4/ios/login.html)。

#### 3. 建立单聊与通知链路

（文字主线）

视频社交的第一触点通常发生在**单聊会话**里：打招呼、发表情、发语音、约时间，再到点“视频”。会话是两条主线的共用容器，会话能力为后续通话提供用户关系与历史消息。

##### 会话模型与消息收发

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

##### 消息类型与使用建议

| 类型 | 1V1 场景用途 | 注意事项 |
| --- | --- | --- |
| 文本 | 打招呼、日常聊天、约通话 | 全量过内容审核；跨语种叠加翻译 |
| 图片 | 头像、生活照、作品 | 先压缩再上传，列表用缩略图；审核覆盖图片与图内文字 |
| 语音 | 低门槛交流、长语音留言 | 展示时长；可叠加语音转文字提升可读性 |
| 视频 / 文件 | 短视频、资料 | 限制大小与时长，上传失败要可重试 |
| 位置 | 线下见面、附近场景 | 注意隐私，默认不主动分享 |
| 自定义消息 | 通话邀请、礼物、评价卡片、系统提示 | 用 customEvent 区分语义，便于灰度与埋点 |
| 透传消息 | “正在输入”“已读”等轻指令 | 不存储、不走离线，不能承载关键业务状态 |

##### 回执、漫游与撤回

- **会话已读 vs 单条已读**：进入会话时发一次会话已读回执（Android / iOS 调 `ackConversationRead`，Web 发一条 `type: "channel"` 的会话已读回执消息）即可清红点，成本最低；只有“已读文案”类产品才需要逐条已读回执。

- **消息漫游**：换机、重装、多端登录都要能拉到历史消息；离线消息默认存储 **7 天**，存储时长与套餐相关，上线前确认。

- **撤回与编辑**：撤回默认限制 **2 分钟**内，可在控制台调整（上限 7 天）；编辑消息与表情回复属于增强项，按产品需要开启。

- **本地优先**：消息先落本地再发，弱网时展示“发送中”，失败可重发，避免用户以为丢消息。

官方入口：[会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回消息（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

##### 关系链与安全

- **关注 / 互关**：作为推荐权重与“是否允许呼叫”的软门槛，互关后才开放视频呼叫可减少陌生呼叫带来的骚扰。

- **黑名单双写**：IM 黑名单负责“消息不落地”，业务黑名单负责“不能出现在推荐、不能呼叫”，两处必须同步，否则会出现“拉黑了还能被呼”。

- **举报入口**：会话页与通话页都要常驻举报；举报成功后进入冷却期，期间禁止主动发起聊天与通话。

- **审核处置**：内容审核命中后按等级处置——拦截消息、限时禁言、封禁账号，处置结果回写到业务侧并同步黑名单。

##### 会话列表、离线推送与通知路由

- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端不必重复存；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成三件事：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不要进通话页。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页靠状态同步收起。

消息收发、回执与漫游的官方入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

#### 4. 发起和接听通话

初始化组件 → 注册通话回调 → 发起或接听通话 → 上报结束原因。RTC App ID、Token 与 UID 由 CallKit 内部通过 IM SDK 获取，频道加入与媒体协商由组件完成，业务代码不重复入会。

iOS 使用 `CallKitManager.shared.setup(config)` 初始化，添加 `CallServiceListener`，调用 `call(with:type:)` 发起通话。需要昵称和头像时配置 `profileProvider`。

```swift
// File > Add Package Dependencies… 输入：
// https://github.com/easemob/easemob-callkit-iOS
// 依赖规则选择 Exact Version，如 4.26.1
// 产品选择 EaseCallUIKit 加入 App Target

private func setupCallKit() {
    let options = EMOptions(appkey: appKey)
    // 生产/开发证书分开配置
    options.apnsCertName = "Your_APNS_Product"
    options.pushKitCertName = "YourVoipPro"
    EMClient.shared().initializeSDK(with: options)

    let config = EaseCallUIKit.CallKitConfig()
    config.enableVOIP = true                 // 自动启用 LiveCommunicationKit
    config.enablePIPOn1V1VideoScene = true   // 一对一视频画中画
    CallKitManager.shared.setup(config)
}
```

```swift
extension MainViewController: CallServiceListener {

  func didUpdateCallEndReason(reason: CallEndReason, info: CallInfo) {
    // reason 见“通话结束原因（CallEndReason）”表
    // inviteMessageId 为非可选 String；duration 为 UInt（秒）
    api.reportCallEnd(callId: info.inviteMessageId, reason: reason, duration: Int(info.duration))
  }

  func remoteUserDidJoined(userId: String, channelName: String, type: CallType) {
    session.start(channelName: channelName)
  }

  func remoteUserDidLeft(userId: String, channelName: String, type: CallType) {
    session.stop(channelName: channelName)
  }

  func didOccurError(error: CallError) {
    // 错误类型：CallErrorModule → business / rtc / im / unknown
    showToast("通话异常：\(error.errorMessage)")
  }

  func onRtcEngineCreated(engine: AgoraRtcEngineKit) {
    // 私有化部署或分辨率定制
  }
}
CallKitManager.shared.addListener(self)
```

:::tip
以上签名按 EaseCallUIKit 4.26.1 源码核对：`CallServiceListener` 的方法均带 `@objc optional`，但签名必须与头文件一致才会被调用——`remoteUserDidJoined / Left` 是 `(userId:channelName:type:)` 三参数，官方“集成”页示例中多出的 `uid: UInt` 在 4.26.1 / 5.0.0 源码中不存在，照抄会导致回调静默不触发。`CallInfo` 的 `inviteMessageId` 是非可选 `String`、`duration` 是 `UInt`。
:::

```swift
CallKitManager.shared.call(with: peerId, type: .singleVideo)
```

语音通话调用 `CallKitManager.shared.call(with: peerId, type: .singleAudio)`。语音模式不采集摄像头，只发布音频；结束后按回调上报原因与时长。视频呼叫连续失败 2 次或上行带宽持续不足时，提示用户改用语音，由用户确认后再发起。

#### 5. 处理接通、异常与通话记录

与业务规则

流程：IDLE→ CALLING→ RINGING→ CONNECTED→ ENDED

| 状态 | 进入条件 | 退出与超时 | UI 要点 |
| --- | --- | --- | --- |
| CALLING | 主叫发出邀请 | 收到接听 → CONNECTED；收到拒绝/取消 → ENDED；30s 无响应 → 超时 | 显示“正在呼叫”，可取消 |
| RINGING | 被叫收到邀请 | 接听 → CONNECTED；拒接 → ENDED；超时同主叫 | 来电页 + 铃声 + 通知栏，接听/挂断双按钮 |
| CONNECTED | 双方加入同一频道 | 任一方挂断 / 断线超时 → ENDED | 计时、静音、翻转摄像头、切换扬声器、礼物、举报 |
| ENDED | 收到 call_end 或本地结束 | — | 展示时长；弹出评价与举报入口 |

#### 呼叫前的五道校验（建议放在服务端）

1. **在线状态**：查询对方是否在线（离线则直接走推送或提示“对方当前不在线”）。

2. **忙碌锁**：Redis 以用户为 key 做互斥，通话中拒绝新呼叫，返回“对方忙线中”。

3. **关系与黑名单**：拉黑、举报冷却期内不可呼叫。

4. **额度**：按业务规则校验当日呼叫次数或累计时长上限，超限在呼叫前拦住，避免接通后强制挂断。

5. **频次**：同一对用户 N 分钟内呼叫次数上限，防骚扰。

#### 通话记录与结束处理

通话记录以**服务端记录为准**，客户端只做展示。推荐口径：

- 记录起点：`CONNECTED`（双方入会）时刻，而非振铃；

- 记录终点：收到 `call_end` 与心跳超时的较晚者；

- 落库字段：`callId`、主被叫、开始/结束时间、通话时长、`CallEndReason`、异常标记、留证链接；

- 异常结束（强制杀进程、断网）以心跳缺失判定，超时 15–30s 结束处理，避免挂断状态未同步。

:::tip
CallKit 的 `CallEndReason`（忙线、无响应、其他设备接听、通话中断等）可直接作为记录依据，务必与客户端上报的时长一起落库，供风控与客诉核查。注意字段名因端而异：Android 取 `CallInfo.callTime`（秒），iOS 取 `CallInfo.duration`，Web 取 `callInfo.duration`。
:::

状态与回调的官方说明：[Android 信令逻辑](https://doc.easemob.com/callkit/v5/android/signaling.html)｜[iOS 信令交互逻辑](https://doc.easemob.com/callkit/v5/ios/signaling.html)｜[Web 信令逻辑](https://doc.easemob.com/callkit/v4/web/signaling.html)。

#### 6. 优化体验并完成上线验证

- **分辨率与帧率**：CallKit 默认 1280×720。移动端 1V1 建议 720p / 15–20fps 起步，弱网由 RTC 自动降级，不建议客户端强行锁定高码率。

- **首帧与接通速度**：CallKit 接听后自动入会，组件内先推音频轨、视频轨到位后再显示画面，避免“接通后长时间黑屏”；如需调整编码参数，用 `onRtcEngineCreated` 微调。

- **弱网与断线**：监听 `connection-state-change`，断线 5s 内展示“网络不稳定”，超过 30s 自动结束并记异常。

- **功耗与发热**：后台/画中画时降低采集帧率；长时间通话关闭不必要的美颜滤镜，减少 GPU 占用。

- **凭证安全**：Client Secret、App Token 只在服务端；客户端包内无硬编码密钥。

- **权限合规**：摄像头/麦克风/通知权限首次使用前说明用途，提供拒绝后的降级路径（如仅语音）。

- **未成年人保护**：实名/年龄校验、付费上限、夜间呼叫限制，按当地法规落地。

- **举报与留证**：通话页常驻举报入口；1V1 通话可开启录制留证（需双方告知与本地合规确认）。

- **灰度与降级**：RTC 不可用时降级为纯语音或文字，避免整场景不可用。

- **埋点**：呼叫发起/振铃/接通/挂断/失败原因全链路埋点，用于定位转化漏斗。

- **压测**：按峰值并发预留 RTC 套餐与 IM 配额，提前做 100 对并发通话验证。

上线相关官方入口：[CallKit 开通服务](https://doc.easemob.com/callkit/v5/android/product_activation.html)｜[购买指南](https://doc.easemob.com/callkit/v5/android/product_purchase.html)｜[权限与业务逻辑](https://doc.easemob.com/callkit/v5/android/permission.html)｜[常见问题](https://doc.easemob.com/callkit/v5/android/common_issue.html)｜[GDPR 安全合规](https://doc.easemob.com/product/GDPR.html)。

### Web

#### 1. 准备账号、IM User Token 与服务端接口

在[环信控制台创建应用](https://doc.easemob.com/product/console/app_create.html)后，获取 App Key、Client ID 与 Client Secret。

:::tip
**官方文档：** [User Token 鉴权（含动态 Token）](https://doc.easemob.com/document/server-side/easemob_user_token.html)｜[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[授权注册用户](https://doc.easemob.com/document/server-side/account_register_authorized_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)。
:::

##### 用户体系设计

IM 用户 ID 与应用内账号需一一映射，建议规则：

- **ID 不可猜测**：不要直接用手机号、生日、连续数字（如 `1111`、`12345`），建议随机串或加盐哈希，避免被恶意枚举。

- **与业务账号解耦**：业务侧用自增 ID / UUID，映射到 IM userId 后落库，便于后续换绑与迁移。

- **注册模式用“授权注册”**：仅服务端携带 App Token 才能创建用户，防止被刷注册。

```bash
# POST /{org_name}/{app_name}/users（请求体为数组，可一次传多个用户）
curl -X POST 'https://a1.easemob.com/your_org/your_app/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '[{
    "username": "u_8f3a91c2",
    "password": "随机强密码"
  }]'
```

:::tip
用户注册、账户管理、离线推送相关接口 **合计** 调用上限为 **100 次/秒/App Key**；批量注册建议在业务低峰异步执行。
:::

##### 登录链路

客户端只与业务服务端交互：业务登录 → 服务端校验 → 返回 `userId + token` → 客户端 IM 登录。Token 到期前由 SDK 通知或业务定时刷新，客户端用更新接口替换（部分平台为 `renewToken`）。

##### 动态 User Token（可选，降低 REST 依赖）

若希望完全不依赖 REST 签发，可在服务端本地生成动态 Token：
```text
source = clientId + appkey + userId + curTime + ttl + clientSecret
signature = lowercase_hex( SHA256( UTF8(source) ) )
payload = { signature, appkey, userId, curTime, ttl }
userToken = Base64URL( "dt-" + JSON(payload) )
```
:::tip
拼接顺序必须严格一致、不插入分隔符；`curTime` 与 `ttl` 用十进制整数。签名逻辑只能放在服务端。
:::

所有接口以 `Authorization: Bearer {App Token}` 鉴权，路径前缀统一为 `https://{host}/{org_name}/{app_name}`。

| 用途 | 方法 / 路径 | 关键参数 |
| --- | --- | --- |
| 获取 App Token | POST /token | grant_type=client_credentials、client_id、client_secret |
| 获取用户 Token | POST /token | grant_type=inherit、username、autoCreateUser、ttl |
| 注册用户 | POST /users | 请求体为**数组**，元素含 username、password |
| 查询在线状态 | GET /users/{username}/status | 返回 `data.<用户ID>`，值为 online / offline |
| 发送单聊消息 | POST /messages/users | from、to（数组）、type、body.msg、sync_device |
| 封禁 / 解禁用户 | POST /users/{username}/deactivate、/users/{username}/activate | 风控处置 |
| 拉黑关系 | POST /users/{owner_username}/blocks/users | usernames（数组），与业务黑名单双向同步 |
| 消息翻译 | 翻译消息内容 / 语言列表 / 检测源语言 | 见“消息翻译”集成文档 |

调用频率：获取 App/User Token 上限 **300 次/秒/App Key**；用户账户、离线推送相关接口合计 **100 次/秒/App Key**。建议统一在一个 `EasemobClient` 里做令牌缓存、重试（401 时重建 App Token）与限流。

官方入口：[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html)｜[查询在线状态](https://doc.easemob.com/document/server-side/account_presence_obtain_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)｜[调用频率限制](https://doc.easemob.com/document/server-side/limitationapi.html)。

#### 2. 初始化 IM 并登录

初始化 IM 连接，注册消息监听，再使用业务服务端下发的 `userId + token` 登录。Web 页面关闭后，通过消息漫游补齐离线消息。

```javascript
import WebIM from 'easemob-websdk';

const conn = new WebIM.connection({ appKey: 'org#app' });

conn.addEventHandler('message', {
  onTextMessage: (message) => {
    // message.type: 'txt' | 'img' | 'audio' | 'video' | 'custom' ...
    handleIncoming(message);
  },
});

await conn.open({ user: userId, accessToken: token });
```

官方入口：[登录与鉴权](https://doc.easemob.com/v4/web/login.html)。

#### 3. 建立单聊与通知链路

（文字主线）

视频社交的第一触点通常发生在**单聊会话**里：打招呼、发表情、发语音、约时间，再到点“视频”。会话是两条主线的共用容器，会话能力为后续通话提供用户关系与历史消息。

##### 会话模型与消息收发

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

##### 消息类型与使用建议

| 类型 | 1V1 场景用途 | 注意事项 |
| --- | --- | --- |
| 文本 | 打招呼、日常聊天、约通话 | 全量过内容审核；跨语种叠加翻译 |
| 图片 | 头像、生活照、作品 | 先压缩再上传，列表用缩略图；审核覆盖图片与图内文字 |
| 语音 | 低门槛交流、长语音留言 | 展示时长；可叠加语音转文字提升可读性 |
| 视频 / 文件 | 短视频、资料 | 限制大小与时长，上传失败要可重试 |
| 位置 | 线下见面、附近场景 | 注意隐私，默认不主动分享 |
| 自定义消息 | 通话邀请、礼物、评价卡片、系统提示 | 用 customEvent 区分语义，便于灰度与埋点 |
| 透传消息 | “正在输入”“已读”等轻指令 | 不存储、不走离线，不能承载关键业务状态 |

##### 回执、漫游与撤回

- **会话已读 vs 单条已读**：进入会话时发一次会话已读回执（Android / iOS 调 `ackConversationRead`，Web 发一条 `type: "channel"` 的会话已读回执消息）即可清红点，成本最低；只有“已读文案”类产品才需要逐条已读回执。

- **消息漫游**：换机、重装、多端登录都要能拉到历史消息；离线消息默认存储 **7 天**，存储时长与套餐相关，上线前确认。

- **撤回与编辑**：撤回默认限制 **2 分钟**内，可在控制台调整（上限 7 天）；编辑消息与表情回复属于增强项，按产品需要开启。

- **本地优先**：消息先落本地再发，弱网时展示“发送中”，失败可重发，避免用户以为丢消息。

官方入口：[会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回消息（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

##### 关系链与安全

- **关注 / 互关**：作为推荐权重与“是否允许呼叫”的软门槛，互关后才开放视频呼叫可减少陌生呼叫带来的骚扰。

- **黑名单双写**：IM 黑名单负责“消息不落地”，业务黑名单负责“不能出现在推荐、不能呼叫”，两处必须同步，否则会出现“拉黑了还能被呼”。

- **举报入口**：会话页与通话页都要常驻举报；举报成功后进入冷却期，期间禁止主动发起聊天与通话。

- **审核处置**：内容审核命中后按等级处置——拦截消息、限时禁言、封禁账号，处置结果回写到业务侧并同步黑名单。

##### 会话列表、离线推送与通知路由

- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端不必重复存；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成三件事：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不要进通话页。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页靠状态同步收起。

- **Web 端**：Web SDK 不支持离线推送，页面关闭后的消息与来电靠重登后的消息漫游补齐；需要运营型强提醒时，用 [即时推送（运营触达）](#即时推送-运营触达) 补充。

消息收发、回执与漫游的官方入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

#### 4. 发起和接听通话

初始化组件 → 注册通话回调 → 发起或接听通话 → 上报结束原因。RTC App ID、Token 与 UID 由 CallKit 内部通过 IM SDK 获取，频道加入与媒体协商由组件完成，业务代码不重复入会。

Web 在 React `Provider` 中配置 IM 凭证，挂载 `CallKit` 组件并接入回调。发起通话时调用组件的 `startSingleCall`，结束时使用结束回调中的 `callInfo.callId` 关联记录。

```bash
npm install easemob-chat-uikit
# 或 yarn add easemob-chat-uikit
```

```jsx
import { Provider, CallKit, rootStore } from "easemob-chat-uikit";
import "easemob-chat-uikit/style.css";

const callKitRef = useRef(null);

<Provider initConfig={{ appKey, userId, token }}>
  <CallKit
    ref={callKitRef}
    chatClient={rootStore.client}            // Provider 外首帧为空，正式接入建议在子组件里 useClient() 取 IM 实例
    userInfoProvider={userInfoProvider}      // 昵称/头像，建议带本地缓存
    enableRingtone
    draggable
    resizable
    encoderConfig="480p_1"                   // 默认 720p，可按弱网降档
    onReceivedCall={(callType, userId, ext) => { /* 已自动弹来电窗并响铃 */ }}
    onCallStart={() => session.start()}           // 计时起点，不需要业务 callId
    onEndCallWithReason={(reason, callInfo) =>
      api.reportCallEnd({ reason, callId: callInfo.callId, duration: callInfo.duration })}
    onCallError={(err) => toast(err.message)}
  />
</Provider>
```

```jsx
// 一对一：callType 取 "video" / "audio"
callKitRef.current?.startSingleCall({
  to: "peer_user_id",
  callType: "video",
  msg: "邀请你进行视频通话",
});

// 群组：上限 16 人（含发起者）
callKitRef.current?.startGroupCall({ groupId, callType: "video", msg: "邀请加入通话" });

// 组件卸载时结束通话并释放媒体资源
useEffect(() => () => callKitRef.current?.exitCall(), []);
```

语音通话调用 `callKitRef.current?.startSingleCall({ to: peerId, callType: "audio", msg })`。语音模式不采集摄像头，只发布音频；结束后按回调上报原因与时长。视频呼叫连续失败 2 次或上行带宽持续不足时，提示用户改用语音，由用户确认后再发起。

官方入口：[Web CallKit API 参考](https://doc.easemob.com/callkit/v4/web/api_overview.html)。

#### 5. 处理接通、异常与通话记录

与业务规则

流程：IDLE→ CALLING→ RINGING→ CONNECTED→ ENDED

| 状态 | 进入条件 | 退出与超时 | UI 要点 |
| --- | --- | --- | --- |
| CALLING | 主叫发出邀请 | 收到接听 → CONNECTED；收到拒绝/取消 → ENDED；30s 无响应 → 超时 | 显示“正在呼叫”，可取消 |
| RINGING | 被叫收到邀请 | 接听 → CONNECTED；拒接 → ENDED；超时同主叫 | 来电页 + 铃声 + 通知栏，接听/挂断双按钮 |
| CONNECTED | 双方加入同一频道 | 任一方挂断 / 断线超时 → ENDED | 计时、静音、翻转摄像头、切换扬声器、礼物、举报 |
| ENDED | 收到 call_end 或本地结束 | — | 展示时长；弹出评价与举报入口 |

#### 呼叫前的五道校验（建议放在服务端）

1. **在线状态**：查询对方是否在线（离线则直接走推送或提示“对方当前不在线”）。

2. **忙碌锁**：Redis 以用户为 key 做互斥，通话中拒绝新呼叫，返回“对方忙线中”。

3. **关系与黑名单**：拉黑、举报冷却期内不可呼叫。

4. **额度**：按业务规则校验当日呼叫次数或累计时长上限，超限在呼叫前拦住，避免接通后强制挂断。

5. **频次**：同一对用户 N 分钟内呼叫次数上限，防骚扰。

#### 通话记录与结束处理

通话记录以**服务端记录为准**，客户端只做展示。推荐口径：

- 记录起点：`CONNECTED`（双方入会）时刻，而非振铃；

- 记录终点：收到 `call_end` 与心跳超时的较晚者；

- 落库字段：`callId`、主被叫、开始/结束时间、通话时长、`CallEndReason`、异常标记、留证链接；

- 异常结束（强制杀进程、断网）以心跳缺失判定，超时 15–30s 结束处理，避免挂断状态未同步。

:::tip
CallKit 的 `CallEndReason`（忙线、无响应、其他设备接听、通话中断等）可直接作为记录依据，务必与客户端上报的时长一起落库，供风控与客诉核查。注意字段名因端而异：Android 取 `CallInfo.callTime`（秒），iOS 取 `CallInfo.duration`，Web 取 `callInfo.duration`。
:::

状态与回调的官方说明：[Android 信令逻辑](https://doc.easemob.com/callkit/v5/android/signaling.html)｜[iOS 信令交互逻辑](https://doc.easemob.com/callkit/v5/ios/signaling.html)｜[Web 信令逻辑](https://doc.easemob.com/callkit/v4/web/signaling.html)。

#### 6. 优化体验并完成上线验证

- **分辨率与帧率**：CallKit 默认 1280×720。移动端 1V1 建议 720p / 15–20fps 起步，弱网由 RTC 自动降级，不建议客户端强行锁定高码率。

- **首帧与接通速度**：CallKit 接听后自动入会，组件内先推音频轨、视频轨到位后再显示画面，避免“接通后长时间黑屏”；如需调整编码参数，用 `onRtcEngineCreated` 微调。

- **弱网与断线**：监听 `connection-state-change`，断线 5s 内展示“网络不稳定”，超过 30s 自动结束并记异常。

- **功耗与发热**：后台/画中画时降低采集帧率；长时间通话关闭不必要的美颜滤镜，减少 GPU 占用。

- **凭证安全**：Client Secret、App Token 只在服务端；客户端包内无硬编码密钥。

- **权限合规**：摄像头/麦克风/通知权限首次使用前说明用途，提供拒绝后的降级路径（如仅语音）。

- **未成年人保护**：实名/年龄校验、付费上限、夜间呼叫限制，按当地法规落地。

- **举报与留证**：通话页常驻举报入口；1V1 通话可开启录制留证（需双方告知与本地合规确认）。

- **灰度与降级**：RTC 不可用时降级为纯语音或文字，避免整场景不可用。

- **埋点**：呼叫发起/振铃/接通/挂断/失败原因全链路埋点，用于定位转化漏斗。

- **压测**：按峰值并发预留 RTC 套餐与 IM 配额，提前做 100 对并发通话验证。

上线相关官方入口：[CallKit 开通服务](https://doc.easemob.com/callkit/v5/android/product_activation.html)｜[购买指南](https://doc.easemob.com/callkit/v5/android/product_purchase.html)｜[权限与业务逻辑](https://doc.easemob.com/callkit/v5/android/permission.html)｜[常见问题](https://doc.easemob.com/callkit/v5/android/common_issue.html)｜[GDPR 安全合规](https://doc.easemob.com/product/GDPR.html)。

## 开发与集成（自建信令）

选择 Android、iOS、Web 或 HarmonyOS，按当前端的 1–6 步完成接入。各端独立给出服务端凭证、IM 消息、信令协议、RTC 调用、结束处理和验证步骤。

下图展示自建信令路线的完整通话流程。图中的 /call/* 为业务服务端自定义接口，各端具体实现见后续章节。

![img](/images/solution/1v1_video/1v1_video_signaling_time_sequence_chart.png)

### Android

#### 1. 准备账号、Token 与服务端接口

在[环信控制台创建应用](https://doc.easemob.com/product/console/app_create.html)后，获取 App Key、Client ID 与 Client Secret。

:::tip
**官方文档：** [User Token 鉴权（含动态 Token）](https://doc.easemob.com/document/server-side/easemob_user_token.html)｜[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[授权注册用户](https://doc.easemob.com/document/server-side/account_register_authorized_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)。
:::

##### 用户体系设计

IM 用户 ID 与应用内账号需一一映射，建议规则：

- **ID 不可猜测**：不要直接用手机号、生日、连续数字（如 `1111`、`12345`），建议随机串或加盐哈希，避免被恶意枚举。

- **与业务账号解耦**：业务侧用自增 ID / UUID，映射到 IM userId 后落库，便于后续换绑与迁移。

- **注册模式用“授权注册”**：仅服务端携带 App Token 才能创建用户，防止被刷注册。

```bash
# POST /{org_name}/{app_name}/users（请求体为数组，可一次传多个用户）
curl -X POST 'https://a1.easemob.com/your_org/your_app/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '[{
    "username": "u_8f3a91c2",
    "password": "随机强密码"
  }]'
```

:::tip
用户注册、账户管理、离线推送相关接口 **合计** 调用上限为 **100 次/秒/App Key**；批量注册建议在业务低峰异步执行。
:::

##### 登录链路

客户端只与业务服务端交互：业务登录 → 服务端校验 → 返回 `userId + token` → 客户端 IM 登录。Token 到期前由 SDK 通知或业务定时刷新，客户端用更新接口替换（部分平台为 `renewToken`）。

##### 动态 User Token（可选，降低 REST 依赖）

若希望完全不依赖 REST 签发，可在服务端本地生成动态 Token：
```text
source = clientId + appkey + userId + curTime + ttl + clientSecret
signature = lowercase_hex( SHA256( UTF8(source) ) )
payload = { signature, appkey, userId, curTime, ttl }
userToken = Base64URL( "dt-" + JSON(payload) )
```
:::tip
拼接顺序必须严格一致、不插入分隔符；`curTime` 与 `ttl` 用十进制整数。签名逻辑只能放在服务端。
:::

所有接口以 `Authorization: Bearer {App Token}` 鉴权，路径前缀统一为 `https://{host}/{org_name}/{app_name}`。

| 用途 | 方法 / 路径 | 关键参数 |
| --- | --- | --- |
| 获取 App Token | POST /token | grant_type=client_credentials、client_id、client_secret |
| 获取用户 Token | POST /token | grant_type=inherit、username、autoCreateUser、ttl |
| 注册用户 | POST /users | 请求体为**数组**，元素含 username、password |
| 查询在线状态 | GET /users/{username}/status | 返回 `data.<用户ID>`，值为 online / offline |
| 发送单聊消息 | POST /messages/users | from、to（数组）、type、body.msg、sync_device |
| 封禁 / 解禁用户 | POST /users/{username}/deactivate、/users/{username}/activate | 风控处置 |
| 拉黑关系 | POST /users/{owner_username}/blocks/users | usernames（数组），与业务黑名单双向同步 |
| 消息翻译 | 翻译消息内容 / 语言列表 / 检测源语言 | 见“消息翻译”集成文档 |

调用频率：获取 App/User Token 上限 **300 次/秒/App Key**；用户账户、离线推送相关接口合计 **100 次/秒/App Key**。建议统一在一个 `EasemobClient` 里做令牌缓存、重试（401 时重建 App Token）与限流。

官方入口：[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html)｜[查询在线状态](https://doc.easemob.com/document/server-side/account_presence_obtain_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)｜[调用频率限制](https://doc.easemob.com/document/server-side/limitationapi.html)。

##### RTC 凭证与频道规划


- `App ID` 可放客户端配置；Token 鉴权密钥只放服务端，客户端仅获取服务端签发的 RTC Token；获取路径可在环信控制台的应用管理 / 实时音视频配置中查看。

- 一次通话一个频道：`channel = "vc_" + callId`；`uid` 用 userId 的稳定数字哈希，并与 IM userId 建映射落库。

- RTC Token 按“频道 + uid”签发，有效期建议 ≤ 2 小时；长通话在到期前由服务端续签。

官方入口：[管理鉴权方式](https://docs.shengwang.cn/introduction/user-guides/manage-authentication)｜[使用 Token 鉴权](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[RTC 概览](https://docs.shengwang.cn/zh-CN/realtime-media/rtc)。

##### 服务端编排接口

| 接口 | 作用 | 关键返回 |
| --- | --- | --- |
| `POST /call/create` | 在线 / 黑名单 / 忙碌 / 频次校验 → 生成 `callId`、`channel`、`uid`、RTC Token → 落库 | `callId`、`channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/accept` | 校验有效期与忙碌锁，发放入会凭证 | `channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/rtc-token/renew` | 校验本端身份与通话状态，续签当前频道和 UID 的 RTC Token | `rtcToken` |
| `POST /call/{callId}/heartbeat` | 客户端每 15s 上报存活 | `ttl` |
| `POST /call/{callId}/end` | 释放忙碌锁、写通话记录 | — |

:::tip
频道名、`uid`、RTC Token 一律由服务端生成并落库；客户端自造会导致对账、留证、封禁都无法追溯。
:::

`/call/*` 属于业务接口，不占 IM 配额；需在业务网关单独限流。

#### 2. 初始化 IM 并登录

初始化 IM SDK，使用业务服务端下发的 `userId + token` 登录，并注册消息监听。Android 可使用 `EMClient` / `EMOptions`。

```kotlin
import com.hyphenate.chat.EMClient
import com.hyphenate.chat.EMCallBack
import com.hyphenate.chat.EMOptions

val options = EMOptions().apply {
    appKey = "org#app"
    autoLogin = false
}
EMClient.getInstance().init(applicationContext, options)

EMClient.getInstance().loginWithToken(userId, token, object : EMCallBack {
    override fun onSuccess() { /* 可开始收发消息 */ }
    override fun onError(code: Int, error: String?) { }
})
```

自建信令使用 CMD 消息传递接听、拒绝、取消与挂断状态。收到 CMD 后，以 `callId + action` 去重，再交给通话状态机；CMD 不保存、不参与消息漫游。

官方入口：[登录与鉴权](https://doc.easemob.com/v4/android/login.html)。

#### 3. 建立单聊与通知链路

（文字主线）

视频社交的第一触点通常发生在**单聊会话**里：打招呼、发表情、发语音、约时间，再到点“视频”。会话是两条主线的共用容器，会话能力为后续通话提供用户关系与历史消息。

##### 会话模型与消息收发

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



##### 消息类型与使用建议

| 类型 | 1V1 场景用途 | 注意事项 |
| --- | --- | --- |
| 文本 | 打招呼、日常聊天、约通话 | 全量过内容审核；跨语种叠加翻译 |
| 图片 | 头像、生活照、作品 | 先压缩再上传，列表用缩略图；审核覆盖图片与图内文字 |
| 语音 | 低门槛交流、长语音留言 | 展示时长；可叠加语音转文字提升可读性 |
| 视频 / 文件 | 短视频、资料 | 限制大小与时长，上传失败要可重试 |
| 位置 | 线下见面、附近场景 | 注意隐私，默认不主动分享 |
| 自定义消息 | 通话邀请、礼物、评价卡片、系统提示 | 用 customEvent 区分语义，便于灰度与埋点 |
| 透传消息 | “正在输入”“已读”等轻指令 | 不存储、不走离线，不能承载关键业务状态 |

##### 回执、漫游与撤回

- **会话已读 vs 单条已读**：进入会话时发一次会话已读回执（Android / iOS 调 `ackConversationRead`，Web 发一条 `type: "channel"` 的会话已读回执消息）即可清红点，成本最低；只有“已读文案”类产品才需要逐条已读回执。

- **消息漫游**：换机、重装、多端登录都要能拉到历史消息；离线消息默认存储 **7 天**，存储时长与套餐相关，上线前确认。

- **撤回与编辑**：撤回默认限制 **2 分钟**内，可在控制台调整（上限 7 天）；编辑消息与表情回复属于增强项，按产品需要开启。

- **本地优先**：消息先落本地再发，弱网时展示“发送中”，失败可重发，避免用户以为丢消息。

官方入口：[会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回消息（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

##### 关系链与安全

- **关注 / 互关**：作为推荐权重与“是否允许呼叫”的软门槛，互关后才开放视频呼叫可减少陌生呼叫带来的骚扰。

- **黑名单双写**：IM 黑名单负责“消息不落地”，业务黑名单负责“不能出现在推荐、不能呼叫”，两处必须同步，否则会出现“拉黑了还能被呼”。

- **举报入口**：会话页与通话页都要常驻举报；举报成功后进入冷却期，期间禁止主动发起聊天与通话。

- **审核处置**：内容审核命中后按等级处置——拦截消息、限时禁言、封禁账号，处置结果回写到业务侧并同步黑名单。

##### 会话列表、离线推送与通知路由

- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端不必重复存；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成三件事：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不要进通话页。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页靠状态同步收起。


消息收发、回执与漫游的官方入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

邀请使用带 `callId`、`channel`、`media` 的文本消息；若不希望邀请进入会话列表，可改用可离线存储的自定义消息。接听、拒绝和挂断使用 CMD，不参与回执或漫游。

自建信令中的呼叫校验由 `/call/create` 完成，包括在线状态、拉黑、忙碌、额度与频次。来电通知点击后调用 `/call/{callId}` 校验通话是否仍有效，过期时显示“来电已结束”。离线推送沿用 APNs / 厂商通道和 Device Token 上传流程。

#### 4. 发起和接听通话

适用范围：RTC Android 4.7.1 与 IM Android 4.x 的调用方式（核对日期：2026-11-30）。本步骤使用本端已登录的 IM 连接和服务端分配的通话参数。`call`、`callee` 分别是主叫调用 `/call/create`、被叫调用 `/call/{callId}/accept` 的返回值；下文 `params` 指当前端持有的那一份参数，`currentCall` 指本地通话状态，`receivedAction` 来自收到的 CMD。`api.*`、界面、计时和心跳函数属于业务代码；代码块只展示 SDK 的最小调用位置。工程集成时以实际锁定版本的类型定义为准。

##### 4.1 初始化 RTC 引擎并注册监听

IM 登录成功后创建一次 RTC 引擎，注册事件，再申请权限和配置本地预览；每通入会前启动预览，结束时停止预览。后续通话复用引擎，不在每次来电时重新创建。Web 的 `user-published` 监听须早于首次 `join`。

```kotlin
val cfg = RtcEngineConfig().apply {
    mContext = applicationContext
    mAppId = appId
    mEventHandler = rtcHandler // 实现 IRtcEngineEventHandler
}
val rtc = RtcEngine.create(cfg) // IM 登录后创建一次
rtc.enableVideo()
rtc.setupLocalVideo(VideoCanvas(localView, VideoCanvas.RENDER_MODE_FIT, 0))
```

##### 4.2 主叫申请通话并发送邀请

主叫先调用业务服务端 `/call/create`，取得 `callId`、`channel`、本端 `uid` 和 RTC Token；再用 IM 文本消息发送邀请。消息扩展只携带 `callId`、`channel`、`media`，不携带 RTC Token。服务端需先完成在线状态、黑名单、忙碌和频次校验。

```kotlin
val call = api.createCall(peerId, "video") // 返回 callId/channel/uid/rtcToken/appId
val invite = EMMessage.createTextSendMessage("邀请你进行视频通话", peerId).apply {
    setAttribute("callId", call.callId)
    setAttribute("channel", call.channel)
    setAttribute("media", "video")
}
EMClient.getInstance().chatManager().sendMessage(invite)
```

##### 4.3 被叫收到邀请并接听或拒绝

被叫在 IM 登录成功后调用监听注册函数，并在等待来电前完成注册；随后从文本邀请读取 `callId` 并展示来电页。点击接听时先调用 `/call/{callId}/accept` 领取本端入会参数，再发送 `call_accept` CMD；拒绝时发送 `call_reject`，不加入 RTC 频道。振铃 30 秒无响应，主叫发送 `call_cancel` 并结束本次呼叫。

CMD 回调实现见 [确认信令并停止重发](#_4-5-确认信令并停止重发)；本段监听与该回调需由同一对象实现。

```kotlin
// 将本段和“确认信令并停止重发”的 CMD 回调实现放在同一个 EMMessageListener 中。
val callMessageListener = object : EMMessageListener {
    override fun onMessageReceived(messages: MutableList<EMMessage>) {
        messages.forEach { msg ->
            val callId = msg.getStringAttribute("callId", null) ?: return@forEach
            showIncomingCall(msg.from, callId)
        }
    }
    override fun onCmdMessageReceived(messages: MutableList<EMMessage>) {
        handleCmdMessages(messages)
    }
}
fun registerCallMessages() {
    EMClient.getInstance().chatManager().addMessageListener(callMessageListener)
}
// 点击接听；拒接时将 action 改为 call_reject。
val callee = api.acceptCall(callId)
val cmd = EMMessage.createSendMessage(EMMessage.Type.CMD).apply {
    to = peerId
    addBody(EMCmdMessageBody("call_accept"))
    setAttribute("callId", callId)
}
EMClient.getInstance().chatManager().sendMessage(cmd)
```

##### 4.4 双方使用各自的 Token 加入同一频道

主叫收到 `call_accept` 后使用 `/call/create` 保存的参数，被叫使用 `/call/{callId}/accept` 的返回值。双端的 `appId`、`channel` 相同，`uid` 和 RTC Token 各自独立；每个 `callId` 只允许执行一次入会。原生端在 `ChannelMediaOptions` 中设置发布与自动订阅，入会时即开始发布。接听后 10 秒未成功入会时按失败结束。

```kotlin
val options = ChannelMediaOptions().apply {
    publishMicrophoneTrack = true
    publishCameraTrack = true // 语音通话设为 false
    autoSubscribeAudio = true
    autoSubscribeVideo = true
}
// 主叫用 createCall 的返回值；被叫用 acceptCall 的返回值。
rtc.startPreview() // 每通开始前启动；结束时 stopPreview()
rtc.joinChannel(params.rtcToken, params.channel, params.uid, options)
```

##### 4.5 确认信令并停止重发

收到 `call_accept`、`call_reject` 或 `call_end` 后，按动作返回 `call_ack`（`stage` 分别为 `accept`、`reject`、`end`）。发送方 3 秒内未收到 ACK 可重发，最多重试 2 次；以 `callId + action` 去重，避免重复入会或重复结束。此处的 ACK、重试和去重由业务状态机实现。

```kotlin
fun handleCmdMessages(messages: MutableList<EMMessage>) {
    messages.forEach { msg ->
        val action = (msg.body as? EMCmdMessageBody)?.action() ?: return@forEach
        val callId = msg.getStringAttribute("callId", null) ?: return@forEach
        if (action == "call_accept") joinRtc(callerParams) // 主叫入会
        if (action == "call_end") endLocalCall(callId)
        if (action in setOf("call_accept", "call_reject", "call_end")) {
            val ack = EMMessage.createSendMessage(EMMessage.Type.CMD).apply {
                to = msg.from
                addBody(EMCmdMessageBody("call_ack"))
                setAttribute("callId", callId)
                setAttribute("stage", action.removePrefix("call_"))
            }
            EMClient.getInstance().chatManager().sendMessage(ack)
        }
    }
}
```

#### 5. 处理接通、异常与通话记录

##### 5.1 远端媒体到达后确认接通

本端入会成功后等待远端加入或发布媒体。确认双方进入同一频道后设置远端画面、播放音频并启动计时；客户端每 15 秒调用 `/call/{callId}/heartbeat`。不要把本端点击接听或仅本端入会成功当成接通时间。

```kotlin
override fun onJoinChannelSuccess(channel: String, uid: Int, elapsed: Int) {
    markLocalJoined(channel, uid)
}
override fun onUserJoined(uid: Int, elapsed: Int) {
    rtc.setupRemoteVideo(VideoCanvas(remoteView, VideoCanvas.RENDER_MODE_FIT, uid))
    markConnected(callId) // 双方入会后开始计时、每 15 秒上报心跳
}
```

##### 5.2 处理连接异常与超时

监听连接状态和远端离开回调。短暂断线先展示重连状态；断线超过 30 秒，或接听后 10 秒仍未入会，发送结束信令并记录异常。`onUserOffline` / `user-left` 是事件回调，不代替本端 `leaveChannel` / `leave`。

```kotlin
override fun onConnectionStateChanged(state: Int, reason: Int) {
    updateConnectionUI(state, reason)
}
override fun onUserOffline(uid: Int, reason: Int) {
    showReconnecting(uid) // 等待重连，不将此回调当作本地挂断方法
}
```

##### 5.3 在 Token 到期前续期

RTC Token 即将过期时，调用业务服务端 `/call/{callId}/rtc-token/renew`，领取当前频道和 UID 对应的新 Token，再调用 RTC 的 `renewToken`。Token 鉴权密钥始终保留在服务端。

```kotlin
// 在 onTokenPrivilegeWillExpire / onRequestToken 回调中执行。
val nextToken = api.renewRtcToken(callId).rtcToken
rtc.renewToken(nextToken)
```

##### 5.4 挂断、取消或拒接时离会并释放资源

本地主动挂断时发送 `call_end` CMD；主叫在振铃期取消时发送 `call_cancel`，被叫拒绝时发送 `call_reject`。已入会的一方主动离会并停止采集；未入会的路径只关闭来电界面和计时器。远端收到结束 CMD 后执行同一清理逻辑，不回发 `call_end`。RTC 引擎保留供下一通复用，仅应用不再使用 RTC 时销毁。

```kotlin
// 本地主动挂断；远端 call_end 只执行离会，不再回发 call_end。
val end = EMMessage.createSendMessage(EMMessage.Type.CMD).apply {
    to = peerId
    addBody(EMCmdMessageBody("call_end"))
    setAttribute("callId", callId)
    setAttribute("reason", reason)
}
EMClient.getInstance().chatManager().sendMessage(end)
rtc.stopPreview()
rtc.leaveChannel()
```

##### 5.5 上报结束原因与时长

以 `callId` 对本地挂断、远端挂断、超时和异常断线做幂等处理。服务端保存主被叫、频道、开始和结束时间、已接通秒数及结束原因；未接通的呼叫时长为 0。`onUserOffline` 仅反映远端 RTC 状态，服务端仍需结合 IM 信令和心跳判定最终结果。

```kotlin
// 本地挂断与远端 call_end 进入同一个幂等收尾函数。
if (endOnce.add(callId)) {
    stopHeartbeat(callId)
    api.endCall(callId, reason, connectedSeconds)
    saveCallRecord(callId, reason, connectedSeconds)
}
```

官方入口：[Android RTC 快速开始](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/quick-start/android)｜[Android IM 消息](https://doc.easemob.com/v4/android/message_send.html)｜[RTC Token 鉴权与续期](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication/)。

#### 6. 优化体验并完成上线验证

- **首帧**：登录后创建并复用 RTC 引擎。接听后完成入会与媒体发布；音频接通后先更新通话状态，视频首帧到达后再显示画面。

- **分辨率与帧率**：1V1 建议 720p / 15–20fps 起步，弱网由 RTC 自动降级，客户端不要锁死高码率。

- **弱网与重连**：Web 监听 `connection-state-change`，原生端监听相应连接状态回调。短暂断线时提示“网络不稳定”并等待 SDK 重连；超过 30s 仍未恢复时结束并记异常。确认已离会后，才使用有效 Token 重新入会。

- **心跳**：客户端每 15s 调 `/call/{callId}/heartbeat`，服务端据此判定存活；心跳缺失用于处理未收到挂断消息的情况。

- **功耗**：后台或画中画时降低采集帧率，关闭不必要的美颜滤镜。

排障与运营官方入口：[查询频道列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-channel-list)｜[查询用户列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list)｜[云端录制 API](https://docs.shengwang.cn/api-reference/api-ref/cloud-recording)｜[RTC 错误码](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/error-code)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[声网常见问题](https://docs.shengwang.cn/reference/faq)。

- **凭证安全**：RTC Token 鉴权密钥、Client Secret、App Token 只在服务端；`App ID` 可放客户端配置，但包内无硬编码密钥。

- **信令健壮性**：`callId + action` 幂等、ack 重发、30s 振铃超时、15s 心跳全部联调通过。

- **离线处理**：被叫离线时通过 APNs / 厂商离线推送提醒，点击通知后按 `callId` 校验通话是否仍有效。

- **RTC 生命周期**：登录后只初始化一次引擎或客户端；每通结束调用原生端 `leaveChannel` 或 Web 端 `leave`，停止预览并释放本地采集资源；连续两通不得重复注册监听器或遗留采集。

- **权限与合规**：摄像头 / 麦克风 / 通知权限有说明与降级路径；通话页常驻举报入口。

- **埋点与压测**：呼叫发起 / 振铃 / 接通 / 挂断 / 失败原因全链路埋点；按峰值并发做 100 对通话压测。

### iOS

#### 1. 准备账号、Token 与服务端接口

在[环信控制台创建应用](https://doc.easemob.com/product/console/app_create.html)后，获取 App Key、Client ID 与 Client Secret。

:::tip
**官方文档：** [User Token 鉴权（含动态 Token）](https://doc.easemob.com/document/server-side/easemob_user_token.html)｜[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[授权注册用户](https://doc.easemob.com/document/server-side/account_register_authorized_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)。
:::

##### 用户体系设计

IM 用户 ID 与应用内账号需一一映射，建议规则：

- **ID 不可猜测**：不要直接用手机号、生日、连续数字（如 `1111`、`12345`），建议随机串或加盐哈希，避免被恶意枚举。

- **与业务账号解耦**：业务侧用自增 ID / UUID，映射到 IM userId 后落库，便于后续换绑与迁移。

- **注册模式用“授权注册”**：仅服务端携带 App Token 才能创建用户，防止被刷注册。

```bash
# POST /{org_name}/{app_name}/users（请求体为数组，可一次传多个用户）
curl -X POST 'https://a1.easemob.com/your_org/your_app/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '[{
    "username": "u_8f3a91c2",
    "password": "随机强密码"
  }]'
```

:::tip
用户注册、账户管理、离线推送相关接口 **合计** 调用上限为 **100 次/秒/App Key**；批量注册建议在业务低峰异步执行。
:::

##### 登录链路

客户端只与业务服务端交互：业务登录 → 服务端校验 → 返回 `userId + token` → 客户端 IM 登录。Token 到期前由 SDK 通知或业务定时刷新，客户端用更新接口替换（部分平台为 `renewToken`）。

##### 动态 User Token（可选，降低 REST 依赖）

若希望完全不依赖 REST 签发，可在服务端本地生成动态 Token：
```text
source = clientId + appkey + userId + curTime + ttl + clientSecret
signature = lowercase_hex( SHA256( UTF8(source) ) )
payload = { signature, appkey, userId, curTime, ttl }
userToken = Base64URL( "dt-" + JSON(payload) )
```

:::tip
拼接顺序必须严格一致、不插入分隔符；`curTime` 与 `ttl` 用十进制整数。签名逻辑只能放在服务端。
:::

所有接口以 `Authorization: Bearer {App Token}` 鉴权，路径前缀统一为 `https://{host}/{org_name}/{app_name}`。

| 用途 | 方法 / 路径 | 关键参数 |
| --- | --- | --- |
| 获取 App Token | POST /token | grant_type=client_credentials、client_id、client_secret |
| 获取用户 Token | POST /token | grant_type=inherit、username、autoCreateUser、ttl |
| 注册用户 | POST /users | 请求体为**数组**，元素含 username、password |
| 查询在线状态 | GET /users/{username}/status | 返回 `data.<用户ID>`，值为 online / offline |
| 发送单聊消息 | POST /messages/users | from、to（数组）、type、body.msg、sync_device |
| 封禁 / 解禁用户 | POST /users/{username}/deactivate、/users/{username}/activate | 风控处置 |
| 拉黑关系 | POST /users/{owner_username}/blocks/users | usernames（数组），与业务黑名单双向同步 |
| 消息翻译 | 翻译消息内容 / 语言列表 / 检测源语言 | 见“消息翻译”集成文档 |

调用频率：获取 App/User Token 上限 **300 次/秒/App Key**；用户账户、离线推送相关接口合计 **100 次/秒/App Key**。建议统一在一个 `EasemobClient` 里做令牌缓存、重试（401 时重建 App Token）与限流。

官方入口：[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html)｜[查询在线状态](https://doc.easemob.com/document/server-side/account_presence_obtain_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)｜[调用频率限制](https://doc.easemob.com/document/server-side/limitationapi.html)。

##### RTC 凭证与频道规划

- `App ID` 可放客户端配置；Token 鉴权密钥只放服务端，客户端仅获取服务端签发的 RTC Token；获取路径可在环信控制台的应用管理 / 实时音视频配置中查看。

- 一次通话一个频道：`channel = "vc_" + callId`；`uid` 用 userId 的稳定数字哈希，并与 IM userId 建映射落库。

- RTC Token 按“频道 + uid”签发，有效期建议 ≤ 2 小时；长通话在到期前由服务端续签。

官方入口：[管理鉴权方式](https://docs.shengwang.cn/introduction/user-guides/manage-authentication)｜[使用 Token 鉴权](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[RTC 概览](https://docs.shengwang.cn/zh-CN/realtime-media/rtc)。

##### 服务端编排接口

| 接口 | 作用 | 关键返回 |
| --- | --- | --- |
| `POST /call/create` | 在线 / 黑名单 / 忙碌 / 频次校验 → 生成 `callId`、`channel`、`uid`、RTC Token → 落库 | `callId`、`channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/accept` | 校验有效期与忙碌锁，发放入会凭证 | `channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/rtc-token/renew` | 校验本端身份与通话状态，续签当前频道和 UID 的 RTC Token | `rtcToken` |
| `POST /call/{callId}/heartbeat` | 客户端每 15s 上报存活 | `ttl` |
| `POST /call/{callId}/end` | 释放忙碌锁、写通话记录 | — |

:::tip
频道名、`uid`、RTC Token 一律由服务端生成并落库；客户端自造会导致对账、留证、封禁都无法追溯。
:::

`/call/*` 属于业务接口，不占 IM 配额；需在业务网关单独限流。

#### 2. 初始化 IM 并登录

初始化 IM SDK，使用业务服务端下发的 `userId + token` 登录，并注册消息监听。配置 APNs 证书名称，供离线消息与来电提醒使用。

```swift
import HyphenateChat

let options = EMOptions(appkey: "org#app")
options.apnsCertName = "Your_APNS_Product"
EMClient.shared().initializeSDK(with: options)

EMClient.shared().login(withUsername: userId, token: token) { _, error in
    if let error = error {
        print("login failed: \(error.errorDescription ?? "")")
    }
}
```

自建信令使用 CMD 消息传递接听、拒绝、取消与挂断状态。收到 CMD 后，以 `callId + action` 去重，再交给通话状态机；CMD 不保存、不参与消息漫游。

官方入口：[登录与鉴权](https://doc.easemob.com/v4/ios/login.html)。

#### 3. 建立单聊与通知链路

（文字主线）

视频社交的第一触点通常发生在**单聊会话**里：打招呼、发表情、发语音、约时间，再到点“视频”。会话是两条主线的共用容器，会话能力为后续通话提供用户关系与历史消息。

##### 会话模型与消息收发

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



##### 消息类型与使用建议

| 类型 | 1V1 场景用途 | 注意事项 |
| --- | --- | --- |
| 文本 | 打招呼、日常聊天、约通话 | 全量过内容审核；跨语种叠加翻译 |
| 图片 | 头像、生活照、作品 | 先压缩再上传，列表用缩略图；审核覆盖图片与图内文字 |
| 语音 | 低门槛交流、长语音留言 | 展示时长；可叠加语音转文字提升可读性 |
| 视频 / 文件 | 短视频、资料 | 限制大小与时长，上传失败要可重试 |
| 位置 | 线下见面、附近场景 | 注意隐私，默认不主动分享 |
| 自定义消息 | 通话邀请、礼物、评价卡片、系统提示 | 用 customEvent 区分语义，便于灰度与埋点 |
| 透传消息 | “正在输入”“已读”等轻指令 | 不存储、不走离线，不能承载关键业务状态 |

##### 回执、漫游与撤回

- **会话已读 vs 单条已读**：进入会话时发一次会话已读回执（Android / iOS 调 `ackConversationRead`，Web 发一条 `type: "channel"` 的会话已读回执消息）即可清红点，成本最低；只有“已读文案”类产品才需要逐条已读回执。

- **消息漫游**：换机、重装、多端登录都要能拉到历史消息；离线消息默认存储 **7 天**，存储时长与套餐相关，上线前确认。

- **撤回与编辑**：撤回默认限制 **2 分钟**内，可在控制台调整（上限 7 天）；编辑消息与表情回复属于增强项，按产品需要开启。

- **本地优先**：消息先落本地再发，弱网时展示“发送中”，失败可重发，避免用户以为丢消息。

官方入口：[会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回消息（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

##### 关系链与安全

- **关注 / 互关**：作为推荐权重与“是否允许呼叫”的软门槛，互关后才开放视频呼叫可减少陌生呼叫带来的骚扰。

- **黑名单双写**：IM 黑名单负责“消息不落地”，业务黑名单负责“不能出现在推荐、不能呼叫”，两处必须同步，否则会出现“拉黑了还能被呼”。

- **举报入口**：会话页与通话页都要常驻举报；举报成功后进入冷却期，期间禁止主动发起聊天与通话。

- **审核处置**：内容审核命中后按等级处置——拦截消息、限时禁言、封禁账号，处置结果回写到业务侧并同步黑名单。

##### 会话列表、离线推送与通知路由

- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端不必重复存；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成三件事：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不要进通话页。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页靠状态同步收起。


消息收发、回执与漫游的官方入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

邀请使用带 `callId`、`channel`、`media` 的文本消息；若不希望邀请进入会话列表，可改用可离线存储的自定义消息。接听、拒绝和挂断使用 CMD，不参与回执或漫游。

自建信令中的呼叫校验由 `/call/create` 完成，包括在线状态、拉黑、忙碌、额度与频次。来电通知点击后调用 `/call/{callId}` 校验通话是否仍有效，过期时显示“来电已结束”。离线推送沿用 APNs / 厂商通道和 Device Token 上传流程。

#### 4. 发起和接听通话

适用范围：RTC iOS 4.7.1 与 IM iOS 4.x 的调用方式（核对日期：2026-11-30）。本步骤使用本端已登录的 IM 连接和服务端分配的通话参数。`call`、`callee` 分别是主叫调用 `/call/create`、被叫调用 `/call/{callId}/accept` 的返回值；下文 `params` 指当前端持有的那一份参数，`currentCall` 指本地通话状态，`receivedAction` 来自收到的 CMD。`api.*`、界面、计时和心跳函数属于业务代码；代码块只展示 SDK 的最小调用位置。工程集成时以实际锁定版本的类型定义为准。

##### 4.1 初始化 RTC 引擎并注册监听

IM 登录成功后创建一次 RTC 引擎，注册事件，再申请权限和配置本地预览；每通入会前启动预览，结束时停止预览。后续通话复用引擎，不在每次来电时重新创建。Web 的 `user-published` 监听须早于首次 `join`。

```swift
let rtc = AgoraRtcEngineKit.sharedEngine(withAppId: appId, delegate: self)
rtc.enableVideo()
let localCanvas = AgoraRtcVideoCanvas()
localCanvas.view = localView
rtc.setupLocalVideo(localCanvas)
// IM 登录后初始化一次；先申请摄像头和麦克风权限
```

##### 4.2 主叫申请通话并发送邀请

主叫先调用业务服务端 `/call/create`，取得 `callId`、`channel`、本端 `uid` 和 RTC Token；再用 IM 文本消息发送邀请。消息扩展只携带 `callId`、`channel`、`media`，不携带 RTC Token。服务端需先完成在线状态、黑名单、忙碌和频次校验。

```swift
let call = try await api.createCall(peerId: peerId, media: "video")
let body = EMTextMessageBody(text: "邀请你进行视频通话")
let msg = EMChatMessage(conversationID: peerId, body: body,
                        ext: ["callId": call.callId, "channel": call.channel, "media": "video"])
msg.chatType = .chat
EMClient.shared().chatManager?.sendMessage(msg, progress: nil, completion: nil)
```

##### 4.3 被叫收到邀请并接听或拒绝

被叫在 IM 登录成功后调用监听注册函数，并在等待来电前完成注册；随后从文本邀请读取 `callId` 并展示来电页。点击接听时先调用 `/call/{callId}/accept` 领取本端入会参数，再发送 `call_accept` CMD；拒绝时发送 `call_reject`，不加入 RTC 频道。振铃 30 秒无响应，主叫发送 `call_cancel` 并结束本次呼叫。

CMD 回调实现见 [确认信令并停止重发](#_4-5-确认信令并停止重发-1)；本段监听与该回调需由同一对象实现。

```swift
// 在等待来电前注册 EMChatManagerDelegate；本段和“确认信令并停止重发”的 CMD 回调由同一对象实现。
func registerCallMessages() {
    EMClient.shared().chatManager?.add(self, delegateQueue: nil)
}
func messagesDidReceive(_ messages: [EMChatMessage]) {
    for msg in messages {
        guard let callId = msg.ext?["callId"] as? String else { continue }
        showIncomingCall(from: msg.from, callId: callId)
    }
}
let callee = try await api.acceptCall(callId: callId)
let body = EMCmdMessageBody(action: "call_accept") // 拒接改为 call_reject
let cmd = EMChatMessage(conversationID: peerId, body: body, ext: ["callId": callId])
cmd.chatType = .chat
EMClient.shared().chatManager?.sendMessage(cmd, progress: nil, completion: nil)
```

##### 4.4 双方使用各自的 Token 加入同一频道

主叫收到 `call_accept` 后使用 `/call/create` 保存的参数，被叫使用 `/call/{callId}/accept` 的返回值。双端的 `appId`、`channel` 相同，`uid` 和 RTC Token 各自独立；每个 `callId` 只允许执行一次入会。原生端在 `ChannelMediaOptions` 中设置发布与自动订阅，入会时即开始发布。接听后 10 秒未成功入会时按失败结束。

```swift
let options = AgoraRtcChannelMediaOptions()
options.publishMicrophoneTrack = true
options.publishCameraTrack = true // 语音通话设为 false
options.autoSubscribeAudio = true
options.autoSubscribeVideo = true
// 主叫用 createCall 的返回值；被叫用 acceptCall 的返回值。
rtc.startPreview() // 每通开始前启动；结束时 stopPreview()
rtc.joinChannel(byToken: params.rtcToken, channelId: params.channel,
                uid: UInt(params.uid), mediaOptions: options)
```

##### 4.5 确认信令并停止重发

收到 `call_accept`、`call_reject` 或 `call_end` 后，按动作返回 `call_ack`（`stage` 分别为 `accept`、`reject`、`end`）。发送方 3 秒内未收到 ACK 可重发，最多重试 2 次；以 `callId + action` 去重，避免重复入会或重复结束。此处的 ACK、重试和去重由业务状态机实现。

```swift
func cmdMessagesDidReceive(_ messages: [EMChatMessage]) {
    for msg in messages {
        guard let body = msg.body as? EMCmdMessageBody,
              let callId = msg.ext?["callId"] as? String else { continue }
        if body.action == "call_accept" { joinRtc(callerParams) }
        if body.action == "call_end" { endLocalCall(callId) }
        if ["call_accept", "call_reject", "call_end"].contains(body.action) {
            let stage = body.action.replacingOccurrences(of: "call_", with: "")
            let ack = EMChatMessage(conversationID: msg.from,
                                    body: EMCmdMessageBody(action: "call_ack"),
                                    ext: ["callId": callId, "stage": stage])
            ack.chatType = .chat
            EMClient.shared().chatManager?.sendMessage(ack, progress: nil, completion: nil)
        }
    }
}
```

#### 5. 处理接通、异常与通话记录

##### 5.1 远端媒体到达后确认接通

本端入会成功后等待远端加入或发布媒体。确认双方进入同一频道后设置远端画面、播放音频并启动计时；客户端每 15 秒调用 `/call/{callId}/heartbeat`。不要把本端点击接听或仅本端入会成功当成接通时间。

```swift
func rtcEngine(_ engine: AgoraRtcEngineKit, didJoinChannel channel: String,
               withUid uid: UInt, elapsed: Int) {
    markLocalJoined(channel: channel, uid: uid)
}
func rtcEngine(_ engine: AgoraRtcEngineKit, didJoinedOfUid uid: UInt, elapsed: Int) {
    let remote = AgoraRtcVideoCanvas()
    remote.uid = uid
    remote.view = remoteView
    engine.setupRemoteVideo(remote)
    markConnected(callId) // 双方入会后开始计时和心跳
}
```

##### 5.2 处理连接异常与超时

监听连接状态和远端离开回调。短暂断线先展示重连状态；断线超过 30 秒，或接听后 10 秒仍未入会，发送结束信令并记录异常。`onUserOffline` / `user-left` 是事件回调，不代替本端 `leaveChannel` / `leave`。

```swift
func rtcEngine(_ engine: AgoraRtcEngineKit, connectionChangedTo state: AgoraConnectionStateType,
               reason: AgoraConnectionChangedReason) {
    updateConnectionUI(state, reason)
}
func rtcEngine(_ engine: AgoraRtcEngineKit, didOfflineOfUid uid: UInt,
               reason: AgoraUserOfflineReason) {
    showReconnecting(uid) // 等待重连；不直接判定通话结束
}
// 同时处理 rtcEngine:didOccurError: 错误回调。
```

##### 5.3 在 Token 到期前续期

RTC Token 即将过期时，调用业务服务端 `/call/{callId}/rtc-token/renew`，领取当前频道和 UID 对应的新 Token，再调用 RTC 的 `renewToken`。Token 鉴权密钥始终保留在服务端。

```swift
// 在 rtcEngine:tokenPrivilegeWillExpire: 回调中执行。
let nextToken = try await api.renewRtcToken(callId: callId)
rtc.renewToken(nextToken.rtcToken)
```

##### 5.4 挂断、取消或拒接时离会并释放资源

本地主动挂断时发送 `call_end` CMD；主叫在振铃期取消时发送 `call_cancel`，被叫拒绝时发送 `call_reject`。已入会的一方主动离会并停止采集；未入会的路径只关闭来电界面和计时器。远端收到结束 CMD 后执行同一清理逻辑，不回发 `call_end`。RTC 引擎保留供下一通复用，仅应用不再使用 RTC 时销毁。

```swift
// 本地主动挂断；远端 call_end 只执行离会。
let end = EMChatMessage(conversationID: peerId,
                        body: EMCmdMessageBody(action: "call_end"),
                        ext: ["callId": callId, "reason": reason])
end.chatType = .chat
EMClient.shared().chatManager?.sendMessage(end, progress: nil, completion: nil)
rtc.stopPreview()
rtc.leaveChannel(nil)
```

##### 5.5 上报结束原因与时长

以 `callId` 对本地挂断、远端挂断、超时和异常断线做幂等处理。服务端保存主被叫、频道、开始和结束时间、已接通秒数及结束原因；未接通的呼叫时长为 0。`onUserOffline` 仅反映远端 RTC 状态，服务端仍需结合 IM 信令和心跳判定最终结果。

```swift
// 本地挂断与远端 call_end 进入同一个幂等收尾函数。
guard endedCallIds.insert(callId).inserted else { return }
stopHeartbeat(callId)
try await api.endCall(callId: callId, reason: reason, duration: connectedSeconds)
saveCallRecord(callId: callId, reason: reason, duration: connectedSeconds)
```

官方入口：[iOS RTC 快速开始](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/quick-start/ios)｜[iOS IM 发送消息](https://doc.easemob.com/v4/ios/message_send.html)｜[iOS IM 接收消息](https://doc.easemob.com/v4/ios/message_receive.html)｜[RTC Token 鉴权与续期](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication/)。

#### 6. 优化体验并完成上线验证

- **首帧**：登录后创建并复用 RTC 引擎。接听后完成入会与媒体发布；音频接通后先更新通话状态，视频首帧到达后再显示画面。

- **分辨率与帧率**：1V1 建议 720p / 15–20fps 起步，弱网由 RTC 自动降级，客户端不要锁死高码率。

- **弱网与重连**：Web 监听 `connection-state-change`，原生端监听相应连接状态回调。短暂断线时提示“网络不稳定”并等待 SDK 重连；超过 30s 仍未恢复时结束并记异常。确认已离会后，才使用有效 Token 重新入会。

- **心跳**：客户端每 15s 调 `/call/{callId}/heartbeat`，服务端据此判定存活；心跳缺失用于处理未收到挂断消息的情况。

- **功耗**：后台或画中画时降低采集帧率，关闭不必要的美颜滤镜。

排障与运营官方入口：[查询频道列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-channel-list)｜[查询用户列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list)｜[云端录制 API](https://docs.shengwang.cn/api-reference/api-ref/cloud-recording)｜[RTC 错误码](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/error-code)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[声网常见问题](https://docs.shengwang.cn/reference/faq)。

- **凭证安全**：RTC Token 鉴权密钥、Client Secret、App Token 只在服务端；`App ID` 可放客户端配置，但包内无硬编码密钥。

- **信令健壮性**：`callId + action` 幂等、ack 重发、30s 振铃超时、15s 心跳全部联调通过。

- **离线处理**：被叫离线时通过 APNs / 厂商离线推送提醒，点击通知后按 `callId` 校验通话是否仍有效。

- **RTC 生命周期**：登录后只初始化一次引擎或客户端；每通结束调用原生端 `leaveChannel` 或 Web 端 `leave`，停止预览并释放本地采集资源；连续两通不得重复注册监听器或遗留采集。

- **权限与合规**：摄像头 / 麦克风 / 通知权限有说明与降级路径；通话页常驻举报入口。

- **埋点与压测**：呼叫发起 / 振铃 / 接通 / 挂断 / 失败原因全链路埋点；按峰值并发做 100 对通话压测。

### Web

#### 1. 准备账号、Token 与服务端接口

在[环信控制台创建应用](https://doc.easemob.com/product/console/app_create.html)后，获取 App Key、Client ID 与 Client Secret。

:::tip
**官方文档：** [User Token 鉴权（含动态 Token）](https://doc.easemob.com/document/server-side/easemob_user_token.html)｜[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[授权注册用户](https://doc.easemob.com/document/server-side/account_register_authorized_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)。
:::

##### 用户体系设计

IM 用户 ID 与应用内账号需一一映射，建议规则：

- **ID 不可猜测**：不要直接用手机号、生日、连续数字（如 `1111`、`12345`），建议随机串或加盐哈希，避免被恶意枚举。

- **与业务账号解耦**：业务侧用自增 ID / UUID，映射到 IM userId 后落库，便于后续换绑与迁移。

- **注册模式用“授权注册”**：仅服务端携带 App Token 才能创建用户，防止被刷注册。

```bash
# POST /{org_name}/{app_name}/users（请求体为数组，可一次传多个用户）
curl -X POST 'https://a1.easemob.com/your_org/your_app/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '[{
    "username": "u_8f3a91c2",
    "password": "随机强密码"
  }]'
```

:::tip
用户注册、账户管理、离线推送相关接口 **合计** 调用上限为 **100 次/秒/App Key**；批量注册建议在业务低峰异步执行。
:::

##### 登录链路

客户端只与业务服务端交互：业务登录 → 服务端校验 → 返回 `userId + token` → 客户端 IM 登录。Token 到期前由 SDK 通知或业务定时刷新，客户端用更新接口替换（部分平台为 `renewToken`）。

##### 动态 User Token（可选，降低 REST 依赖）

若希望完全不依赖 REST 签发，可在服务端本地生成动态 Token：
```text
source = clientId + appkey + userId + curTime + ttl + clientSecret
signature = lowercase_hex( SHA256( UTF8(source) ) )
payload = { signature, appkey, userId, curTime, ttl }
userToken = Base64URL( "dt-" + JSON(payload) )
```
:::tip
拼接顺序必须严格一致、不插入分隔符；`curTime` 与 `ttl` 用十进制整数。签名逻辑只能放在服务端。
:::

所有接口以 `Authorization: Bearer {App Token}` 鉴权，路径前缀统一为 `https://{host}/{org_name}/{app_name}`。

| 用途 | 方法 / 路径 | 关键参数 |
| --- | --- | --- |
| 获取 App Token | POST /token | grant_type=client_credentials、client_id、client_secret |
| 获取用户 Token | POST /token | grant_type=inherit、username、autoCreateUser、ttl |
| 注册用户 | POST /users | 请求体为**数组**，元素含 username、password |
| 查询在线状态 | GET /users/{username}/status | 返回 `data.<用户ID>`，值为 online / offline |
| 发送单聊消息 | POST /messages/users | from、to（数组）、type、body.msg、sync_device |
| 封禁 / 解禁用户 | POST /users/{username}/deactivate、/users/{username}/activate | 风控处置 |
| 拉黑关系 | POST /users/{owner_username}/blocks/users | usernames（数组），与业务黑名单双向同步 |
| 消息翻译 | 翻译消息内容 / 语言列表 / 检测源语言 | 见“消息翻译”集成文档 |

调用频率：获取 App/User Token 上限 **300 次/秒/App Key**；用户账户、离线推送相关接口合计 **100 次/秒/App Key**。建议统一在一个 `EasemobClient` 里做令牌缓存、重试（401 时重建 App Token）与限流。

官方入口：[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html)｜[查询在线状态](https://doc.easemob.com/document/server-side/account_presence_obtain_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)｜[调用频率限制](https://doc.easemob.com/document/server-side/limitationapi.html)。

##### RTC 凭证与频道规划

- `App ID` 可放客户端配置；Token 鉴权密钥只放服务端，客户端仅获取服务端签发的 RTC Token；获取路径可在环信控制台的应用管理 / 实时音视频配置中查看。

- 一次通话一个频道：`channel = "vc_" + callId`；`uid` 用 userId 的稳定数字哈希，并与 IM userId 建映射落库。

- RTC Token 按“频道 + uid”签发，有效期建议 ≤ 2 小时；长通话在到期前由服务端续签。

官方入口：[管理鉴权方式](https://docs.shengwang.cn/introduction/user-guides/manage-authentication)｜[使用 Token 鉴权](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[RTC 概览](https://docs.shengwang.cn/zh-CN/realtime-media/rtc)。

##### 服务端编排接口

| 接口 | 作用 | 关键返回 |
| --- | --- | --- |
| `POST /call/create` | 在线 / 黑名单 / 忙碌 / 频次校验 → 生成 `callId`、`channel`、`uid`、RTC Token → 落库 | `callId`、`channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/accept` | 校验有效期与忙碌锁，发放入会凭证 | `channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/rtc-token/renew` | 校验本端身份与通话状态，续签当前频道和 UID 的 RTC Token | `rtcToken` |
| `POST /call/{callId}/heartbeat` | 客户端每 15s 上报存活 | `ttl` |
| `POST /call/{callId}/end` | 释放忙碌锁、写通话记录 | — |

:::tip
频道名、`uid`、RTC Token 一律由服务端生成并落库；客户端自造会导致对账、留证、封禁都无法追溯。
:::

`/call/*` 属于业务接口，不占 IM 配额；需在业务网关单独限流。

#### 2. 初始化 IM 并登录

初始化 IM 连接，注册消息监听，再使用业务服务端下发的 `userId + token` 登录。Web 页面关闭后，通过消息漫游补齐离线消息。

```javascript
import WebIM from 'easemob-websdk';

const conn = new WebIM.connection({ appKey: 'org#app' });

conn.addEventHandler('message', {
  onTextMessage: (message) => {
    // message.type: 'txt' | 'img' | 'audio' | 'video' | 'custom' ...
    handleIncoming(message);
  },
});

await conn.open({ user: userId, accessToken: token });
```

自建信令使用 CMD 消息传递接听、拒绝、取消与挂断状态。收到 CMD 后，以 `callId + action` 去重，再交给通话状态机；CMD 不保存、不参与消息漫游。

官方入口：[登录与鉴权](https://doc.easemob.com/v4/web/login.html)。

#### 3. 建立单聊与通知链路

（文字主线）

视频社交的第一触点通常发生在**单聊会话**里：打招呼、发表情、发语音、约时间，再到点“视频”。会话是两条主线的共用容器，会话能力为后续通话提供用户关系与历史消息。

##### 会话模型与消息收发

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

##### 消息类型与使用建议

| 类型 | 1V1 场景用途 | 注意事项 |
| --- | --- | --- |
| 文本 | 打招呼、日常聊天、约通话 | 全量过内容审核；跨语种叠加翻译 |
| 图片 | 头像、生活照、作品 | 先压缩再上传，列表用缩略图；审核覆盖图片与图内文字 |
| 语音 | 低门槛交流、长语音留言 | 展示时长；可叠加语音转文字提升可读性 |
| 视频 / 文件 | 短视频、资料 | 限制大小与时长，上传失败要可重试 |
| 位置 | 线下见面、附近场景 | 注意隐私，默认不主动分享 |
| 自定义消息 | 通话邀请、礼物、评价卡片、系统提示 | 用 customEvent 区分语义，便于灰度与埋点 |
| 透传消息 | “正在输入”“已读”等轻指令 | 不存储、不走离线，不能承载关键业务状态 |

##### 回执、漫游与撤回

- **会话已读 vs 单条已读**：进入会话时发一次会话已读回执（Android/iOS 调 `ackConversationRead`，Web 发一条 `type: "channel"` 的会话已读回执消息）即可清红点，成本最低；只有“已读文案”类产品才需要逐条已读回执。

- **消息漫游**：换机、重装、多端登录都要能拉到历史消息；离线消息默认存储 **7 天**，存储时长与套餐相关，上线前确认。

- **撤回与编辑**：撤回默认限制 **2 分钟**内，可在控制台调整（上限 7 天）；编辑消息与表情回复属于增强项，按产品需要开启。

- **本地优先**：消息先落本地再发，弱网时展示“发送中”，失败可重发，避免用户以为丢消息。

官方入口：[会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回消息（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

##### 关系链与安全

- **关注 / 互关**：作为推荐权重与“是否允许呼叫”的软门槛，互关后才开放视频呼叫可减少陌生呼叫带来的骚扰。

- **黑名单双写**：IM 黑名单负责“消息不落地”，业务黑名单负责“不能出现在推荐、不能呼叫”，两处必须同步，否则会出现“拉黑了还能被呼”。

- **举报入口**：会话页与通话页都要常驻举报；举报成功后进入冷却期，期间禁止主动发起聊天与通话。

- **审核处置**：内容审核命中后按等级处置——拦截消息、限时禁言、封禁账号，处置结果回写到业务侧并同步黑名单。

##### 会话列表、离线推送与通知路由

- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端不必重复存；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成三件事：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不要进通话页。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页靠状态同步收起。

- **Web 端**：Web SDK 不支持离线推送，页面关闭后的消息与来电靠重登后的消息漫游补齐；需要运营型强提醒时，用 [即时推送（运营触达）](#即时推送-运营触达) 补充。

消息收发、回执与漫游的官方入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

邀请使用带 `callId`、`channel`、`media` 的文本消息；若不希望邀请进入会话列表，可改用可离线存储的自定义消息。接听、拒绝和挂断使用 CMD，不参与回执或漫游。

自建信令中的呼叫校验由 `/call/create` 完成，包括在线状态、拉黑、忙碌、额度与频次。来电通知点击后调用 `/call/{callId}` 校验通话是否仍有效，过期时显示“来电已结束”。离线推送沿用 APNs / 厂商通道和 Device Token 上传流程。

#### 4. 发起和接听通话

适用范围：RTC Web 4.24.10 与 IM Web 4.x 的调用方式（核对日期：2026-11-30）。本步骤使用本端已登录的 IM 连接和服务端分配的通话参数。`call`、`callee` 分别是主叫调用 `/call/create`、被叫调用 `/call/{callId}/accept` 的返回值；下文 `params` 指当前端持有的那一份参数，`currentCall` 指本地通话状态，`receivedAction` 来自收到的 CMD。`api.*`、界面、计时和心跳函数属于业务代码；代码块只展示 SDK 的最小调用位置。工程集成时以实际锁定版本的类型定义为准。

##### 4.1 初始化 RTC 引擎并注册监听

IM 登录成功后创建一次 RTC 引擎，注册事件，再申请权限和配置本地预览；每通入会前启动预览，结束时停止预览。后续通话复用引擎，不在每次来电时重新创建。Web 的 `user-published` 监听须早于首次 `join`。

```javascript
const rtc = AgoraRTC.createClient({ mode: 'rtc', codec: 'vp8' });
let localTracks = [];
rtc.on('user-published', onUserPublished); // 必须在首次 join 前注册
rtc.on('user-left', onUserLeft);
rtc.on('connection-state-change', onConnectionStateChange);
rtc.on('token-privilege-will-expire', renewCurrentCallToken);
```

##### 4.2 主叫申请通话并发送邀请

主叫先调用业务服务端 `/call/create`，取得 `callId`、`channel`、本端 `uid` 和 RTC Token；再用 IM 文本消息发送邀请。消息扩展只携带 `callId`、`channel`、`media`，不携带 RTC Token。服务端需先完成在线状态、黑名单、忙碌和频次校验。

```javascript
const call = await api.createCall({ peerId, media: 'video' });
await conn.send(WebIM.message.create({
  type: 'txt', to: peerId, chatType: 'singleChat',
  msg: '邀请你进行视频通话',
  ext: { callId: call.callId, channel: call.channel, media: 'video' },
}));
```

##### 4.3 被叫收到邀请并接听或拒绝

被叫在 IM 登录成功后调用监听注册函数，并在等待来电前完成注册；随后从文本邀请读取 `callId` 并展示来电页。点击接听时先调用 `/call/{callId}/accept` 领取本端入会参数，再发送 `call_accept` CMD；拒绝时发送 `call_reject`，不加入 RTC 频道。振铃 30 秒无响应，主叫发送 `call_cancel` 并结束本次呼叫。

```javascript
conn.addEventHandler('call-signals', {
  onTextMessage: (msg) => {
    if (msg.ext?.callId) showIncomingCall(msg.from, msg.ext.callId);
  },
  onCmdMessage: (msg) => handleCallAction(msg.action, msg.ext, msg.from),
});
const callee = await api.acceptCall(callId);
await sendCmd(peerId, 'call_accept', { callId }); // 拒接用 call_reject
```

##### 4.4 双方使用各自的 Token 加入同一频道

主叫收到 `call_accept` 后使用 `/call/create` 保存的参数，被叫使用 `/call/{callId}/accept` 的返回值。双端的 `appId`、`channel` 相同，`uid` 和 RTC Token 各自独立；每个 `callId` 只允许执行一次入会。Web 端先 `join`，再创建本地麦克风和摄像头轨道并调用 `publish`；语音通话不创建摄像头轨道。接听后 10 秒未成功入会时按失败结束。

```javascript
// 主叫收到 call_accept 后用 call；被叫点击接听后用 callee。
await rtc.join(params.appId, params.channel, params.rtcToken, params.uid);
const mic = await AgoraRTC.createMicrophoneAudioTrack();
const tracks = [mic];
if (currentCall.media === 'video') tracks.push(await AgoraRTC.createCameraVideoTrack());
await rtc.publish(tracks);
tracks.find(track => track.trackMediaType === 'video')?.play('local-video');
localTracks = tracks; // 本通挂断时逐条 close()
```

##### 4.5 确认信令并停止重发

收到 `call_accept`、`call_reject` 或 `call_end` 后，按动作返回 `call_ack`（`stage` 分别为 `accept`、`reject`、`end`）。发送方 3 秒内未收到 ACK 可重发，最多重试 2 次；以 `callId + action` 去重，避免重复入会或重复结束。此处的 ACK、重试和去重由业务状态机实现。

```javascript
async function sendCmd(to, action, ext) {
  await conn.send(WebIM.message.create({
    type: 'cmd', to, chatType: 'singleChat', action, ext,
  }));
}
const stage = receivedAction.replace('call_', ''); // accept / reject / end
await sendCmd(peerId, 'call_ack', { callId, stage });
```

#### 5. 处理接通、异常与通话记录

##### 5.1 远端媒体到达后确认接通

本端入会成功后等待远端加入或发布媒体。确认双方进入同一频道后设置远端画面、播放音频并启动计时；客户端每 15 秒调用 `/call/{callId}/heartbeat`。不要把本端点击接听或仅本端入会成功当成接通时间。

```javascript
async function onUserPublished(user, mediaType) {
  const track = await rtc.subscribe(user, mediaType);
  if (mediaType === 'video') track.play('remote-video');
  if (mediaType === 'audio') track.play();
  if (mediaType === 'audio') markConnected(callId); // 幂等计时与业务心跳
}
```

##### 5.2 处理连接异常与超时

监听连接状态和远端离开回调。短暂断线先展示重连状态；断线超过 30 秒，或接听后 10 秒仍未入会，发送结束信令并记录异常。`onUserOffline` / `user-left` 是事件回调，不代替本端 `leaveChannel` / `leave`。

```javascript
function onConnectionStateChange(state) { updateConnectionUI(state); }
function onUserLeft(user) { showReconnecting(user.uid); }
// 入会超过 10 秒、断线超过 30 秒时，由业务状态机结束通话。
```

##### 5.3 在 Token 到期前续期

RTC Token 即将过期时，调用业务服务端 `/call/{callId}/rtc-token/renew`，领取当前频道和 UID 对应的新 Token，再调用 RTC 的 `renewToken`。Token 鉴权密钥始终保留在服务端。

```javascript
async function renewCurrentCallToken() {
  const { rtcToken } = await api.renewRtcToken(callId);
  await rtc.renewToken(rtcToken);
}
```

##### 5.4 挂断、取消或拒接时离会并释放资源

本地主动挂断时发送 `call_end` CMD；主叫在振铃期取消时发送 `call_cancel`，被叫拒绝时发送 `call_reject`。已入会的一方主动离会并停止采集；未入会的路径只关闭来电界面和计时器。远端收到结束 CMD 后执行同一清理逻辑，不回发 `call_end`。RTC 引擎保留供下一通复用，仅应用不再使用 RTC 时销毁。

```javascript
// 本地主动挂断；远端 call_end 只执行 leave 和轨道 close。
await sendCmd(peerId, 'call_end', { callId, reason });
try { await rtc.leave(); }
finally { localTracks.forEach(track => track.close()); localTracks = []; }
```

##### 5.5 上报结束原因与时长

以 `callId` 对本地挂断、远端挂断、超时和异常断线做幂等处理。服务端保存主被叫、频道、开始和结束时间、已接通秒数及结束原因；未接通的呼叫时长为 0。`onUserOffline` 仅反映远端 RTC 状态，服务端仍需结合 IM 信令和心跳判定最终结果。

```javascript
// call_end 与本地挂断共用此函数；callId 只处理一次。
if (!endedCallIds.has(callId)) {
  endedCallIds.add(callId);
  stopHeartbeat(callId);
  await api.endCall(callId, reason, connectedSeconds);
  saveCallRecord({ callId, reason, duration: connectedSeconds });
}
```

官方入口：[Web RTC 快速开始](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/quick-start/web)｜[Web RTC 客户端 API](https://docs.shengwang.cn/api-reference/rtc/web/interfaces/iagorartcclient)｜[Web IM 消息](https://doc.easemob.com/v4/web/message_send.html)｜[RTC Token 鉴权与续期](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication/)。

#### 6. 优化体验并完成上线验证

- **首帧**：登录后创建并复用 RTC 引擎。接听后完成入会与媒体发布；音频接通后先更新通话状态，视频首帧到达后再显示画面。

- **分辨率与帧率**：1V1 建议 720p / 15–20fps 起步，弱网由 RTC 自动降级，客户端不要锁死高码率。

- **弱网与重连**：Web 监听 `connection-state-change`，原生端监听相应连接状态回调。短暂断线时提示“网络不稳定”并等待 SDK 重连；超过 30s 仍未恢复时结束并记异常。确认已离会后，才使用有效 Token 重新入会。

- **心跳**：客户端每 15s 调 `/call/{callId}/heartbeat`，服务端据此判定存活；心跳缺失用于处理未收到挂断消息的情况。

- **功耗**：后台或画中画时降低采集帧率，关闭不必要的美颜滤镜。

排障与运营官方入口：[查询频道列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-channel-list)｜[查询用户列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list)｜[云端录制 API](https://docs.shengwang.cn/api-reference/api-ref/cloud-recording)｜[RTC 错误码](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/error-code)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[声网常见问题](https://docs.shengwang.cn/reference/faq)。

- **凭证安全**：RTC Token 鉴权密钥、Client Secret、App Token 只在服务端；`App ID` 可放客户端配置，但包内无硬编码密钥。

- **信令健壮性**：`callId + action` 幂等、ack 重发、30s 振铃超时、15s 心跳全部联调通过。

- **离线处理**：被叫离线时通过 APNs / 厂商离线推送提醒，点击通知后按 `callId` 校验通话是否仍有效。

- **RTC 生命周期**：登录后只初始化一次引擎或客户端；每通结束调用原生端 `leaveChannel` 或 Web 端 `leave`，停止预览并释放本地采集资源；连续两通不得重复注册监听器或遗留采集。

- **权限与合规**：摄像头 / 麦克风 / 通知权限有说明与降级路径；通话页常驻举报入口。

- **埋点与压测**：呼叫发起 / 振铃 / 接通 / 挂断 / 失败原因全链路埋点；按峰值并发做 100 对通话压测。

### HarmonyOS

#### 1. 准备账号、Token 与服务端接口

在[环信控制台创建应用](https://doc.easemob.com/product/console/app_create.html)后，获取 App Key、Client ID 与 Client Secret。

:::tip
**官方文档：** [User Token 鉴权（含动态 Token）](https://doc.easemob.com/document/server-side/easemob_user_token.html)｜[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[授权注册用户](https://doc.easemob.com/document/server-side/account_register_authorized_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)。
:::

##### 用户体系设计

IM 用户 ID 与应用内账号需一一映射，建议规则：

- **ID 不可猜测**：不要直接用手机号、生日、连续数字（如 `1111`、`12345`），建议随机串或加盐哈希，避免被恶意枚举。

- **与业务账号解耦**：业务侧用自增 ID / UUID，映射到 IM userId 后落库，便于后续换绑与迁移。

- **注册模式用“授权注册”**：仅服务端携带 App Token 才能创建用户，防止被刷注册。

```bash
# POST /{org_name}/{app_name}/users（请求体为数组，可一次传多个用户）
curl -X POST 'https://a1.easemob.com/your_org/your_app/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '[{
    "username": "u_8f3a91c2",
    "password": "随机强密码"
  }]'
```

:::tip
用户注册、账户管理、离线推送相关接口 **合计** 调用上限为 **100 次/秒/App Key**；批量注册建议在业务低峰异步执行。
:::

##### 登录链路

客户端只与业务服务端交互：业务登录 → 服务端校验 → 返回 `userId + token` → 客户端 IM 登录。Token 到期前由 SDK 通知或业务定时刷新，客户端用更新接口替换（部分平台为 `renewToken`）。

##### 动态 User Token（可选，降低 REST 依赖）

若希望完全不依赖 REST 签发，可在服务端本地生成动态 Token：
```text
source = clientId + appkey + userId + curTime + ttl + clientSecret
signature = lowercase_hex( SHA256( UTF8(source) ) )
payload = { signature, appkey, userId, curTime, ttl }
userToken = Base64URL( "dt-" + JSON(payload) )
```
:::tip
拼接顺序必须严格一致、不插入分隔符；`curTime` 与 `ttl` 用十进制整数。签名逻辑只能放在服务端。
:::

所有接口以 `Authorization: Bearer {App Token}` 鉴权，路径前缀统一为 `https://{host}/{org_name}/{app_name}`。

| 用途 | 方法 / 路径 | 关键参数 |
| --- | --- | --- |
| 获取 App Token | POST /token | grant_type=client_credentials、client_id、client_secret |
| 获取用户 Token | POST /token | grant_type=inherit、username、autoCreateUser、ttl |
| 注册用户 | POST /users | 请求体为**数组**，元素含 username、password |
| 查询在线状态 | GET /users/{username}/status | 返回 `data.<用户ID>`，值为 online / offline |
| 发送单聊消息 | POST /messages/users | from、to（数组）、type、body.msg、sync_device |
| 封禁 / 解禁用户 | POST /users/{username}/deactivate、/users/{username}/activate | 风控处置 |
| 拉黑关系 | POST /users/{owner_username}/blocks/users | usernames（数组），与业务黑名单双向同步 |
| 消息翻译 | 翻译消息内容 / 语言列表 / 检测源语言 | 见“消息翻译”集成文档 |

调用频率：获取 App/User Token 上限 **300 次/秒/App Key**；用户账户、离线推送相关接口合计 **100 次/秒/App Key**。建议统一在一个 `EasemobClient` 里做令牌缓存、重试（401 时重建 App Token）与限流。

官方入口：[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html)｜[查询在线状态](https://doc.easemob.com/document/server-side/account_presence_obtain_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)｜[调用频率限制](https://doc.easemob.com/document/server-side/limitationapi.html)。

##### RTC 凭证与频道规划


- `App ID` 可放客户端配置；Token 鉴权密钥只放服务端，客户端仅获取服务端签发的 RTC Token；获取路径可在环信控制台的应用管理 / 实时音视频配置中查看。

- 一次通话一个频道：`channel = "vc_" + callId`；`uid` 用 userId 的稳定数字哈希，并与 IM userId 建映射落库。

- RTC Token 按“频道 + uid”签发，有效期建议 ≤ 2 小时；长通话在到期前由服务端续签。

官方入口：[管理鉴权方式](https://docs.shengwang.cn/introduction/user-guides/manage-authentication)｜[使用 Token 鉴权](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[RTC 概览](https://docs.shengwang.cn/zh-CN/realtime-media/rtc)。

##### 服务端编排接口

| 接口 | 作用 | 关键返回 |
| --- | --- | --- |
| `POST /call/create` | 在线 / 黑名单 / 忙碌 / 频次校验 → 生成 `callId`、`channel`、`uid`、RTC Token → 落库 | `callId`、`channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/accept` | 校验有效期与忙碌锁，发放入会凭证 | `channel`、`rtcToken`、`uid`、`appId` |
| `POST /call/{callId}/rtc-token/renew` | 校验本端身份与通话状态，续签当前频道和 UID 的 RTC Token | `rtcToken` |
| `POST /call/{callId}/heartbeat` | 客户端每 15s 上报存活 | `ttl` |
| `POST /call/{callId}/end` | 释放忙碌锁、写通话记录 | — |

:::tip
频道名、`uid`、RTC Token 一律由服务端生成并落库；客户端自造会导致对账、留证、封禁都无法追溯。
:::

`/call/*` 属于业务接口，不占 IM 配额；需在业务网关单独限流。

#### 2. 初始化 IM 并登录

HarmonyOS 使用 `ChatClient.getInstance().init(...)` 初始化，使用 `loginWithToken(...)` 登录，并通过 `onCmdMessageReceived` 接收 CMD。注册监听器后，按 `callId + action` 去重，再交给通话状态机。

官方入口：[HarmonyOS 初始化](https://doc.easemob.com/v4/harmonyos/initialization.html)｜[HarmonyOS 登录](https://doc.easemob.com/v4/harmonyos/login.html)｜[发送消息](https://doc.easemob.com/v4/harmonyos/message_send.html)｜[接收消息](https://doc.easemob.com/v4/harmonyos/message_receive.html)。

#### 3. 建立单聊与通知链路

（文字主线）

视频社交的第一触点通常发生在**单聊会话**里：打招呼、发表情、发语音、约时间，再到点“视频”。会话是两条主线的共用容器，会话能力为后续通话提供用户关系与历史消息。

##### 会话模型与消息收发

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



##### 消息类型与使用建议

| 类型 | 1V1 场景用途 | 注意事项 |
| --- | --- | --- |
| 文本 | 打招呼、日常聊天、约通话 | 全量过内容审核；跨语种叠加翻译 |
| 图片 | 头像、生活照、作品 | 先压缩再上传，列表用缩略图；审核覆盖图片与图内文字 |
| 语音 | 低门槛交流、长语音留言 | 展示时长；可叠加语音转文字提升可读性 |
| 视频 / 文件 | 短视频、资料 | 限制大小与时长，上传失败要可重试 |
| 位置 | 线下见面、附近场景 | 注意隐私，默认不主动分享 |
| 自定义消息 | 通话邀请、礼物、评价卡片、系统提示 | 用 customEvent 区分语义，便于灰度与埋点 |
| 透传消息 | “正在输入”“已读”等轻指令 | 不存储、不走离线，不能承载关键业务状态 |

##### 回执、漫游与撤回

- **会话已读 vs 单条已读**：进入会话时发一次会话已读回执（Android / iOS 调 `ackConversationRead`，Web 发一条 `type: "channel"` 的会话已读回执消息）即可清红点，成本最低；只有“已读文案”类产品才需要逐条已读回执。

- **消息漫游**：换机、重装、多端登录都要能拉到历史消息；离线消息默认存储 **7 天**，存储时长与套餐相关，上线前确认。

- **撤回与编辑**：撤回默认限制 **2 分钟**内，可在控制台调整（上限 7 天）；编辑消息与表情回复属于增强项，按产品需要开启。

- **本地优先**：消息先落本地再发，弱网时展示“发送中”，失败可重发，避免用户以为丢消息。

官方入口：[会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回消息（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

##### 关系链与安全

- **关注 / 互关**：作为推荐权重与“是否允许呼叫”的软门槛，互关后才开放视频呼叫可减少陌生呼叫带来的骚扰。

- **黑名单双写**：IM 黑名单负责“消息不落地”，业务黑名单负责“不能出现在推荐、不能呼叫”，两处必须同步，否则会出现“拉黑了还能被呼”。

- **举报入口**：会话页与通话页都要常驻举报；举报成功后进入冷却期，期间禁止主动发起聊天与通话。

- **审核处置**：内容审核命中后按等级处置——拦截消息、限时禁言、封禁账号，处置结果回写到业务侧并同步黑名单。

##### 会话列表、离线推送与通知路由

- 会话列表展示最后一条消息、未读数与在线状态；通话结束后插入一条“通话时长 03:21”的系统消息，让沟通链路可追溯。

- 置顶与免打扰由 SDK 本地能力实现，服务端不必重复存；置顶会话同时作为“常联系”的推荐信号。

- 通知点击要能区分来源：**消息通知**跳到对应会话，**来电通知**先按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

**离线推送（App 未运行时的唯一触达）**：消息与来电在 App 退出或长连接不可达时，由 IM 云通过 APNs / 厂商通道唤醒设备。上线前完成三件事：控制台上传 APNs 证书（开发 / 生产环境分开）；配置华为、荣耀、小米、OPPO、vivo、魅族与 FCM（海外 Android）的推送密钥；客户端登录成功后上传 Device Token，换机或重装后重新上传。

官方文档：[离线推送概述（Android）](https://doc.easemob.com/document/android/push/push_overview.html)｜[离线推送概述（iOS）](https://doc.easemob.com/document/ios/push/push_overview.html)｜[推送证书管理](https://doc.easemob.com/value-added/push/push_certificate_config.html)。

- **消息通知**：同一会话的消息按“发送者 + 会话”聚合展示，点击后按 `conversationId` 进入会话并补拉漫游。

- **来电通知**：邀请消息的 `ext` 带 `callId`，点击后先校验该通话是否仍在振铃期，过期时提示“来电已结束”，不要进通话页。

- **多设备**：推送按设备维度下发；被叫在任一设备接听后，其余端的来电页靠状态同步收起。


消息收发、回执与漫游的官方入口：[发送消息（Android）](https://doc.easemob.com/v4/android/message_send.html)｜[iOS](https://doc.easemob.com/v4/ios/message_send.html)｜[Web](https://doc.easemob.com/v4/web/message_send.html)｜[接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[消息与会话功能详情](https://doc.easemob.com/product/conversation_function.html)。

邀请使用带 `callId`、`channel`、`media` 的文本消息；若不希望邀请进入会话列表，可改用可离线存储的自定义消息。接听、拒绝和挂断使用 CMD，不参与回执或漫游。

自建信令中的呼叫校验由 `/call/create` 完成，包括在线状态、拉黑、忙碌、额度与频次。来电通知点击后调用 `/call/{callId}` 校验通话是否仍有效，过期时显示“来电已结束”。离线推送沿用 APNs / 厂商通道和 Device Token 上传流程。

#### 4. 发起和接听通话

适用范围：RTC HarmonyOS `@shengwang/rtc-full` 当前官方 API 与 IM HarmonyOS 1.x；RTC 包版本须在工程中锁定 的调用方式（核对日期：2026-11-30）。本步骤使用本端已登录的 IM 连接和服务端分配的通话参数。`call`、`callee` 分别是主叫调用 `/call/create`、被叫调用 `/call/{callId}/accept` 的返回值；下文 `params` 指当前端持有的那一份参数，`currentCall` 指本地通话状态，`receivedAction` 来自收到的 CMD。`api.*`、界面、计时和心跳函数属于业务代码；代码块只展示 SDK 的最小调用位置。工程集成时以实际锁定版本的类型定义为准。

##### 4.1 初始化 RTC 引擎并注册监听

IM 登录成功后创建一次 RTC 引擎，注册事件，再申请权限和配置本地预览；每通入会前启动预览，结束时停止预览。后续通话复用引擎，不在每次来电时重新创建。Web 的 `user-published` 监听须早于首次 `join`。

```typescript
let rtcHandler = {
  onJoinChannelSuccess: onLocalJoined,
  onUserJoined: onRemoteJoined,
  onUserOffline: onRemoteLeft,
  onConnectionStateChanged: onConnectionChanged,
};
let cfg = new RtcEngineConfig();
cfg.mContext = context;
cfg.mAppId = appId;
cfg.mEventHandler = rtcHandler; // 先设置回调，再创建引擎
let rtc = RtcEngine.create(cfg);
rtc.enableVideo();
rtc.setupLocalVideo(new VideoCanvas('local')); // XComponent 的 ID
```

##### 4.2 主叫申请通话并发送邀请

主叫先调用业务服务端 `/call/create`，取得 `callId`、`channel`、本端 `uid` 和 RTC Token；再用 IM 文本消息发送邀请。消息扩展只携带 `callId`、`channel`、`media`，不携带 RTC Token。服务端需先完成在线状态、黑名单、忙碌和频次校验。

```typescript
let call = await api.createCall(peerId, 'video');
let msg = ChatMessage.createTextSendMessage(peerId, '邀请你进行视频通话');
let ext = new Map<string, MessageExtType>();
ext.set('callId', call.callId);
ext.set('channel', call.channel);
ext.set('media', 'video');
msg?.setExt(ext);
if (msg) ChatClient.getInstance().chatManager()?.sendMessage(msg);
```

##### 4.3 被叫收到邀请并接听或拒绝

被叫在 IM 登录成功后调用监听注册函数，并在等待来电前完成注册；随后从文本邀请读取 `callId` 并展示来电页。点击接听时先调用 `/call/{callId}/accept` 领取本端入会参数，再发送 `call_accept` CMD；拒绝时发送 `call_reject`，不加入 RTC 频道。振铃 30 秒无响应，主叫发送 `call_cancel` 并结束本次呼叫。

```typescript
ChatClient.getInstance().chatManager()?.addMessageListener({
  onMessageReceived: (messages: ChatMessage[]) => {
    messages.forEach(msg => showIncomingCall(msg.getFrom(), msg.ext().get('callId')));
  },
  onCmdMessageReceived: (messages: ChatMessage[]) => handleCmdMessages(messages),
});
let callee = await api.acceptCall(callId);
let cmd = ChatMessage.createSendMessage(peerId, new CmdMessageBody('call_accept'), ChatType.Chat);
cmd?.setExt(new Map([['callId', callId]])); // 拒接改为 call_reject
if (cmd) ChatClient.getInstance().chatManager()?.sendMessage(cmd);
```

##### 4.4 双方使用各自的 Token 加入同一频道

主叫收到 `call_accept` 后使用 `/call/create` 保存的参数，被叫使用 `/call/{callId}/accept` 的返回值。双端的 `appId`、`channel` 相同，`uid` 和 RTC Token 各自独立；每个 `callId` 只允许执行一次入会。原生端在 `ChannelMediaOptions` 中设置发布与自动订阅，入会时即开始发布。接听后 10 秒未成功入会时按失败结束。

```typescript
let options = new ChannelMediaOptions();
options.publishMicrophoneTrack = true;
options.publishCameraTrack = true; // 语音通话设为 false
options.autoSubscribeAudio = true;
options.autoSubscribeVideo = true;
// 主叫用 createCall 的返回值；被叫用 acceptCall 的返回值。
rtc.startPreview(); // 每通开始前启动；结束时 stopPreview()
rtc.joinChannelWithOptions(params.rtcToken, params.channel, params.uid, options);
```

##### 4.5 确认信令并停止重发

收到 `call_accept`、`call_reject` 或 `call_end` 后，按动作返回 `call_ack`（`stage` 分别为 `accept`、`reject`、`end`）。发送方 3 秒内未收到 ACK 可重发，最多重试 2 次；以 `callId + action` 去重，避免重复入会或重复结束。此处的 ACK、重试和去重由业务状态机实现。

```typescript
let stage = receivedAction.replace('call_', ''); // accept / reject / end
let ack = ChatMessage.createSendMessage(peerId, new CmdMessageBody('call_ack'), ChatType.Chat);
ack?.setExt(new Map([['callId', callId], ['stage', stage]]));
if (ack) ChatClient.getInstance().chatManager()?.sendMessage(ack);
```

#### 5. 处理接通、异常与通话记录

##### 5.1 远端媒体到达后确认接通

本端入会成功后等待远端加入或发布媒体。确认双方进入同一频道后设置远端画面、播放音频并启动计时；客户端每 15 秒调用 `/call/{callId}/heartbeat`。不要把本端点击接听或仅本端入会成功当成接通时间。

```typescript
function onLocalJoined(channel: string, uid: number, elapsed: number): void {
  markLocalJoined(channel, uid);
}
function onRemoteJoined(uid: number, elapsed: number): void {
  let canvas = new VideoCanvas('remote'); canvas.uid = uid;
  rtc.setupRemoteVideo(canvas);
  markConnected(callId); // 开始计时和每 15 秒一次的业务心跳
}
```

##### 5.2 处理连接异常与超时

监听连接状态和远端离开回调。短暂断线先展示重连状态；断线超过 30 秒，或接听后 10 秒仍未入会，发送结束信令并记录异常。`onUserOffline` / `user-left` 是事件回调，不代替本端 `leaveChannel` / `leave`。

```typescript
function onRemoteLeft(uid: number, reason: number): void { showReconnecting(uid); }
function onConnectionChanged(state: number, reason: number): void {
  updateConnectionUI(state, reason);
}
```

##### 5.3 在 Token 到期前续期

RTC Token 即将过期时，调用业务服务端 `/call/{callId}/rtc-token/renew`，领取当前频道和 UID 对应的新 Token，再调用 RTC 的 `renewToken`。Token 鉴权密钥始终保留在服务端。

```typescript
// 在 onTokenPrivilegeWillExpire / onRequestToken 回调中执行。
let nextToken = await api.renewRtcToken(callId);
rtc.renewToken(nextToken.rtcToken);
```

##### 5.4 挂断、取消或拒接时离会并释放资源

本地主动挂断时发送 `call_end` CMD；主叫在振铃期取消时发送 `call_cancel`，被叫拒绝时发送 `call_reject`。已入会的一方主动离会并停止采集；未入会的路径只关闭来电界面和计时器。远端收到结束 CMD 后执行同一清理逻辑，不回发 `call_end`。RTC 引擎保留供下一通复用，仅应用不再使用 RTC 时销毁。

```typescript
// 本地主动挂断；远端 call_end 只执行离会。
let end = ChatMessage.createSendMessage(peerId, new CmdMessageBody('call_end'), ChatType.Chat);
end?.setExt(new Map([['callId', callId], ['reason', reason]]));
if (end) ChatClient.getInstance().chatManager()?.sendMessage(end);
rtc.stopPreview(); rtc.leaveChannel();
```

##### 5.5 上报结束原因与时长

以 `callId` 对本地挂断、远端挂断、超时和异常断线做幂等处理。服务端保存主被叫、频道、开始和结束时间、已接通秒数及结束原因；未接通的呼叫时长为 0。`onUserOffline` 仅反映远端 RTC 状态，服务端仍需结合 IM 信令和心跳判定最终结果。

```typescript
// 本地挂断与远端 call_end 进入同一个幂等收尾函数。
if (!endedCallIds.has(callId)) {
  endedCallIds.add(callId);
  stopHeartbeat(callId);
  await api.endCall(callId, reason, connectedSeconds);
  saveCallRecord(callId, reason, connectedSeconds);
}
```

官方入口：[HarmonyOS RTC 快速开始](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/quick-start/harmonyos)｜[HarmonyOS IM 发送消息](https://doc.easemob.com/document/harmonyos/message_send.html)｜[HarmonyOS IM 接收消息](https://doc.easemob.com/document/harmonyos/message_receive.html)｜[RTC Token 鉴权与续期](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication/)。

#### 6. 优化体验并完成上线验证

- **首帧**：登录后创建并复用 RTC 引擎。接听后完成入会与媒体发布；音频接通后先更新通话状态，视频首帧到达后再显示画面。

- **分辨率与帧率**：1V1 建议 720p / 15–20fps 起步，弱网由 RTC 自动降级，客户端不要锁死高码率。

- **弱网与重连**：Web 监听 `connection-state-change`，原生端监听相应连接状态回调。短暂断线时提示“网络不稳定”并等待 SDK 重连；超过 30s 仍未恢复时结束并记异常。确认已离会后，才使用有效 Token 重新入会。

- **心跳**：客户端每 15s 调 `/call/{callId}/heartbeat`，服务端据此判定存活；心跳缺失用于处理未收到挂断消息的情况。

- **功耗**：后台或画中画时降低采集帧率，关闭不必要的美颜滤镜。

排障与运营官方入口：[查询频道列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-channel-list)｜[查询用户列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list)｜[云端录制 API](https://docs.shengwang.cn/api-reference/api-ref/cloud-recording)｜[RTC 错误码](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/error-code)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[声网常见问题](https://docs.shengwang.cn/reference/faq)。

- **凭证安全**：RTC Token 鉴权密钥、Client Secret、App Token 只在服务端；`App ID` 可放客户端配置，但包内无硬编码密钥。

- **信令健壮性**：`callId + action` 幂等、ack 重发、30s 振铃超时、15s 心跳全部联调通过。

- **离线处理**：被叫离线时通过 APNs / 厂商离线推送提醒，点击通知后按 `callId` 校验通话是否仍有效。

- **RTC 生命周期**：登录后只初始化一次引擎或客户端；每通结束调用原生端 `leaveChannel` 或 Web 端 `leave`，停止预览并释放本地采集资源；连续两通不得重复注册监听器或遗留采集。

- **权限与合规**：摄像头 / 麦克风 / 通知权限有说明与降级路径；通话页常驻举报入口。

- **埋点与压测**：呼叫发起 / 振铃 / 接通 / 挂断 / 失败原因全链路埋点；按峰值并发做 100 对通话压测。

## 开通即用

内容审核、消息翻译、语音转文字与即时推送：控制台开通 + 一处调用，不需要改服务端架构、不需要自建模型服务。单独成章，是为了不把它们混进开发排期。

### 四者的共性：开通即用，不是集成项目

| 能力 | 开通位置 | 要写的代码 | 触发位置 | 是否必做 |
| --- | --- | --- | --- | --- |
| 内容审核 | 控制台 → 增值服务 | 0 行（可选：接回调做处置） | IM 服务端自动送审 | 必做（合规） |
| 消息翻译 | 控制台 → 增值服务 | 按需：1 个调用或 1 个按钮 | 文本消息发送/展示时 | 可选（跨语言才开） |
| 语音转文字 | 控制台 → 增值服务 | 1 行 SDK 调用 | 点击语音消息“转文字” | 可选（体验项） |
| 即时推送 | 控制台 → 增值服务 | 1 次 REST 调用 | 召回、活动、系统公告 | 可选（运营需要） |

:::tip
**排期建议：** 审核在提审前 1 天开通并跑通回调即可；翻译与转文字放到体验优化阶段，先用试用额度验证效果，再决定是否长期开通。审核、翻译与转文字都不占客户端主流程的开发工时。即时推送是由服务端调用，联调 0.5 人日即可。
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

官方入口：[开通内容审核](https://doc.easemob.com/value-added/moderation/moderation_enable.html)｜[配置审核规则](https://doc.easemob.com/value-added/moderation/moderation_rule_config.html)｜[消息审核机制](https://doc.easemob.com/value-added/moderation/moderation_mechanism.html)｜[审核回调通知](https://doc.easemob.com/value-added/moderation/moderation_record_callback.html)｜[审核回调事件（服务端）](https://doc.easemob.com/document/server-side/callback_moderation.html)。

### 消息翻译（跨语言）

跨语种社交的加分项：接收方按需翻译，或发送方设置目标语言后自动翻译。官方文档：[消息翻译总览](https://doc.easemob.com/value-added/translation/message_translation_overview.html)。

| 方式 | 行为 | 适用 |
| --- | --- | --- |
| 按需翻译 | 接收方点击“翻译”，结果只在本端展示，不回传对端 | 用户主动触发，调用量可控 |
| 自动翻译 | 发送前翻译，原文与译文一起下发 | 跨语种好友聊天，适合该场景 |
| 服务端接口 | 翻译消息内容、获取翻译语言列表、检测源语言 | 批量处理、离线补翻、内容审核前置 |

- 仅支持**普通文本消息**，复合消息与其中的文本体不支持；

- 单次请求上限 **10,000 字符**；

- 目标语言需使用服务支持的语言编码，可通过语言列表接口获取。

官方入口：[翻译消息内容](https://doc.easemob.com/document/server-side/message_translation_text.html)｜[获取翻译语言列表](https://doc.easemob.com/document/server-side/message_translation_language_list.html)｜[检测文本源语言](https://doc.easemob.com/document/server-side/message_translation_detect.html)｜[Android 集成](https://doc.easemob.com/document/android/message_translation.html)｜[iOS 集成](https://doc.easemob.com/document/ios/message_translation.html)｜[Web 集成](https://doc.easemob.com/document/web/message_translation.html)｜[HarmonyOS 集成](https://doc.easemob.com/document/harmonyos/message_translation.html)。

### 语音转文字（弱听 / 不方便听语音）

语音转文字功能可将语音消息转换为文本，便于在不方便播放音频的场景中查看消息内容。推荐使用标准 **MP3** 格式语音消息以获得更稳定的识别效果。官方文档：[语音转文字](https://doc.easemob.com/value-added/stt/)｜[Android 集成](https://doc.easemob.com/value-added/stt/voice_to_text_android.html)｜[iOS 集成](https://doc.easemob.com/value-added/stt/voice_to_text_ios.html)｜[Web 集成](https://doc.easemob.com/value-added/stt/voice_to_text_web.html)｜[HarmonyOS 集成](https://doc.easemob.com/value-added/stt/voice_to_text_harmonyos.html)｜[计费说明](https://doc.easemob.com/value-added/stt/speech_to_text_billing.html)。

:::tip
**版本门槛：** Android / iOS / Web 需 IM SDK **4.21.0 及以上**（HarmonyOS chatsdk **1.13.0 及以上**）。Android 上 IM SDK 与 CallKit 版本需配套，例如用 4.21.0 的 `voiceMessageToText`，就把 `hyphenate-chat` 与 `chat-call-kit` 一起升到 4.21.0。
:::

```kotlin
EMClient.getInstance().chatManager().voiceMessageToText(message, object : EMValueCallBack<String> {
    override fun onSuccess(value: String) {
        // value 为识别结果；也可从 EMVoiceMessageBody#text 读取已持久化文本
    }
    override fun onError(code: Int, msg: String) { }
})
```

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

```javascript
const body = { type: 'audio', url: audioUrl };   // URL 需可解析出 fileId
try {
  const res = await conn.voiceMessageToText(body);
  console.log(res.data?.text);
} catch (e) {
  console.error(e.type, e.message);
}
```

语音转文字属增值服务，需先在控制台开通；开通方式与可用额度请联系环信商务确认。

### 即时推送（运营触达）

即时推送是环信提供的运营型推送服务，支持单用户、批量、标签、全量四种形态。它与 IM 自身的离线推送是两件事、两套配置：**离线推送负责“消息 / 来电必达”，已在建立单聊与通知链路（CallKit：[Android](#_3-建立单聊与通知链路)、[iOS](#_3-建立单聊与通知链路-1)、[Web](#_3-建立单聊与通知链路-2)；自建信令：[Android](#_3-建立单聊与通知链路-3)、[iOS](#_3-建立单聊与通知链路-4)、[Web](#_3-建立单聊与通知链路-5)、[HarmonyOS](#_3-建立单聊与通知链路-6)）说明；即时推送负责“运营触达”**，不能互相替代。官方文档：[即时推送服务介绍](https://doc.easemob.com/value-added/push/push_overview.html)｜[开通服务](https://doc.easemob.com/value-added/push/push_activate.html)｜[发送推送通知](https://doc.easemob.com/value-added/push/push_send_notification.html)。

| 能力 | 典型用途 | 接口形态 |
| --- | --- | --- |
| 向单个用户推送 | 召回提醒、审核结果通知 | 同步 / 异步 REST 接口 |
| 批量推送多用户 | 活动开奖、任务奖励到账 | 异步批量接口 |
| 按标签推送 | 按兴趣标签/城市定向触达 | 标签任务接口 |
| 全量推送 | 版本更新、规则变更公告 | 全量任务接口 |

:::tip
即时推送不承担来电唤醒：被叫离线时的来电提醒仍由建立单聊与通知链路（CallKit：[Android](#_3-建立单聊与通知链路)、[iOS](#_3-建立单聊与通知链路-1)、[Web](#_3-建立单聊与通知链路-2)；自建信令：[Android](#_3-建立单聊与通知链路-3)、[iOS](#_3-建立单聊与通知链路-4)、[Web](#_3-建立单聊与通知链路-5)、[HarmonyOS](#_3-建立单聊与通知链路-6)）的离线推送完成。两条通话路线都可以用它发送未接来电提醒、审核结果与召回，但不要把它当离线推送用。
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

官方入口：[推送任务](https://doc.easemob.com/value-added/push/push_task.html)｜[标签管理](https://doc.easemob.com/value-added/push/push_tag_mgmt.html)｜[推送数据统计](https://doc.easemob.com/value-added/push/push_statistics.html)｜[推送常见错误码](https://doc.easemob.com/document/server-side/push_error.html)｜[离线推送回调事件](https://doc.easemob.com/document/server-side/callback_offline_push.html)。

## 参考

接口速查、状态枚举、限制配额与官方文档索引。

### API 速查表

| API / 类 | 平台 | 说明 |
| --- | --- | --- |
| EMClient.getInstance().init(context, options)｜ChatClient.getInstance().init(context, options)｜EMClient.shared().initializeSDK(with:)｜new WebIM.connection({appKey}) | Android｜HarmonyOS｜iOS｜Web | 初始化 IM SDK，传入 App Key（Android 用 EMClient/EMOptions；HarmonyOS 用 ChatClient/ChatOptions；CallKit 的 ChatClient 只是 EMClient 别名） |
| loginWithToken｜login(withUsername:token:)｜open({user, accessToken}) | Android·HarmonyOS｜iOS｜Web | 用户 ID + Token 登录 |
| CallKitClient.init(context, config) | Android | 初始化 CallKit，可配铃声与超时 |
| CallKitClient.startSingleCall(type, userId, ext) | Android | 发起一对一通话 |
| CallKitManager.shared.setup(config) | iOS | 初始化 CallKit（EaseCallUIKit） |
| CallKitManager.shared.call(with:type:extensionInfo:) | iOS | 发起一对一通话（.singleVideo / .singleAudio） |
| CallKitListener / CallServiceListener | Android / iOS | 来电、加入/离开、结束原因、错误、RTC 引擎回调 |
| EMMessage.createSendMessage(EMMessage.Type.CUSTOM) + sendMessage｜WebIM.message.create({type:'custom'}) + conn.send | Android｜Web | 自建信令：发送/接收自定义消息（可选） |
| EMMessage.createSendMessage(EMMessage.Type.CMD) + EMCmdMessageBody(action)｜ChatMessage.createSendMessage + CmdMessageBody｜WebIM.message.create({type:'cmd', action}) | Android｜HarmonyOS｜iOS｜Web | 自建信令：CMD 透传消息，接收回调 onCmdMessageReceived / cmdMessagesDidReceive / onCmdMessage；不存储、无离线 |
| AgoraRTC.createClient / join / publish / subscribe / leave | Web | 自建信令路线的入会、媒体发布、远端订阅与离会，见 [Web：发起和接听通话（自建信令）](#_4-发起和接听通话-5) |
| RtcEngine.create / joinChannel / leaveChannel | Android | 通过 ChannelMediaOptions 设置发布与自动订阅，见 [Android：发起和接听通话（自建信令）](#_4-发起和接听通话-3) |
| AgoraRtcEngineKit.sharedEngine / joinChannel / leaveChannel | iOS | 通过 AgoraRtcChannelMediaOptions 设置发布与自动订阅，见 [iOS：发起和接听通话（自建信令）](#_4-发起和接听通话-4) |
| RtcEngine.create / joinChannelWithOptions / leaveChannel | HarmonyOS | 通过 ChannelMediaOptions 设置发布与自动订阅，见 [HarmonyOS：发起和接听通话（自建信令）](#_4-发起和接听通话-6) |
| voiceMessageToText | 全平台 | 语音消息转文字 |
| POST /token | 服务端 | App Token 与 User Token |
| GET /users/{username}/status | 服务端 | 查询在线状态，返回 data.<用户ID> |

:::tip
方法签名以项目锁定的 SDK 版本和对应官方文档为准。升级 SDK 前请核对 CallKit 依赖的 IM 版本范围（CallKit 基于 IM 4.16.0 及以上）。另：官方 CallKit API 参考只列出方法与回调签名，`CallInfo`、`CallError` 的字段清单未公开列出，字段名请对照 SDK 类型定义使用。
:::

### 通话结束原因（CallEndReason）

| Android 枚举值 | iOS（Swift）/ Web 回调值 | 含义 | 业务处置建议 |
| --- | --- | --- | --- |
| CallEndReasonHangup | hangup | 正常挂断 | 正常结束 |
| CallEndReasonCancel | cancel | 本地用户取消 | 不计时，记录主叫放弃 |
| CallEndReasonRemoteCancel | remoteCancel | 对方取消 | 不计时 |
| CallEndReasonRefuse | refuse | 本地用户拒接 | 不计时，计入拒接率 |
| CallEndReasonRemoteRefuse | remoteRefuse | 对方拒接 | 不计时，计入拒接率 |
| CallEndReasonBusy | busy | 忙线中 | 提示“对方忙线”，引导稍后再拨 |
| CallEndReasonNoResponse | noResponse | 本地用户无响应 | 超时结束，不计时 |
| CallEndReasonRemoteNoResponse | remoteNoResponse | 对方无响应 | 超时结束，不计时 |
| CallEndReasonHandleOnOtherDevice | handleOnOtherDevice | 在其他设备接听 | 本端退出，通话继续；多端一致性处理 |
| CallEndReasonRemoteDrop | remoteDrop（iOS）/ abnormalEnd（Web） | 通话中断 / 异常结束 | 按已通话时长记录，标记异常 |

:::tip
iOS 使用 Swift 枚举 case 时去掉 `CallEndReason` 前缀（如 `.hangup`、`.remoteDrop`）；Web 使用 `HANGUP_REASON` 枚举字符串。`abnormalEnd` 仅 Web 存在，iOS 对应值为 `.remoteDrop`。
:::

### 限制与配额

| 项目 | 限制 / 额度 | 备注 |
| --- | --- | --- |
| CallKit 群组通话人数 | ≤ 16 人（含发起者） | 1V1 场景不受限 |
| 呼叫超时 | Android 默认 30s，可配置 | CallKitConfig.callTimeout（默认值 30）；iOS 以 CallKitConfig 默认值为准 |
| Token 接口频率 | 300 次/秒/App Key | App Token 与 User Token 共用 |
| 用户/推送接口频率 | 100 次/秒/App Key | 合计口径 |
| 内容审核试用 | 7 天 | 开通即用，无需额外集成 |
| 消息翻译 | 单次 10,000 字符 | 仅支持普通文本消息 |
| 语音转文字调用频率 | 50 次/秒/App Key | 语音消息与语音文件转文字两个接口合计 |
| 推送任务并发 | 3 个 / 5 分钟周期 | 全量与标签任务 |

### 常见问题

#### Q1：Web 端能不能直接用 CallKit？

能。CallKit 覆盖 **Android / iOS / Web** 三端，Web 版是 `easemob-chat-uikit` 里的 React 组件（`Provider` + `CallKit`），依赖 IM SDK 4.16.0+ 或 UIKit 2.0.0+。只有 **HarmonyOS** 目前没有 CallKit，所以技术栈一旦包含鸿蒙，整包按 [开发与集成（自建信令）](#开发与集成-自建信令) 用“IM 消息 + RTC SDK”自建信令。若只做三端，在 Web 上重复实现一套信令与通话状态机属于不必要的重复开发。

#### Q2：被叫离线时来电怎么触达？

两层：IM 的离线推送负责在 App 退出时弹通知（需配置 APNs / 厂商通道并上传 Device Token）；即时推送可补一条运营型提醒。客户端点击通知后按 `callId` 校验通话是否仍有效，过期则展示“来电已结束”。

#### Q3：同一账号多端登录，来电该响在哪一端？

CallKit 已处理“其他设备接听”场景（`CallEndReasonHandleOnOtherDevice`）。业务侧建议约定优先级（手机 > 平板 > Web），非优先端仅展示提示，避免多端同时响铃打扰。

#### Q4：通话中被打断（来电、闹钟、切后台）怎么办？

移动端需处理音频焦点与中断事件：系统来电时暂停采集并提示；回到前台自动恢复。iOS 使用画中画可降低切后台断流概率，但需申请后台摄像头权限。

#### Q5：怎么判断“通话真的接通了”而不是 UI 假接通？

以“双方都成功加入同一频道”为准，可通过 RTC 的远端用户加入回调或服务端记录双向入会时间判定；不要以本地点击接听的时间作为时长起点。

### 官方文档

**CallKit（A 路线）**

- [CallKit · Android 入门指引](https://doc.easemob.com/callkit/v5/android/beginner_guide.html)

- [CallKit · Android 集成指南](https://doc.easemob.com/callkit/v5/android/integration.html)

- [CallKit · Android API 参考](https://doc.easemob.com/callkit/v5/android/api_overview.html)

- [CallKit · iOS API 参考](https://doc.easemob.com/callkit/v5/ios/api_overview.html)

- [CallKit · Web 入门指引](https://doc.easemob.com/callkit/v4/web/beginner_guide.html)

- [CallKit · Web 集成指南](https://doc.easemob.com/callkit/v4/web/integration.html)

- [CallKit · iOS 入门指引](https://doc.easemob.com/callkit/v5/ios/beginner_guide.html)

- [CallKit · iOS 集成指南](https://doc.easemob.com/callkit/v5/ios/integration.html)

- [Android 快速开始](https://doc.easemob.com/callkit/v5/android/quickstart.html)｜[iOS 快速开始](https://doc.easemob.com/callkit/v5/ios/quickstart.html)｜[Web 快速开始](https://doc.easemob.com/callkit/v4/web/quickstart.html)｜[Android 示例项目](https://doc.easemob.com/callkit/v5/android/sample_runthrough.html)｜[iOS 示例项目](https://doc.easemob.com/callkit/v5/ios/sample_runthrough.html)｜[Web 示例项目](https://doc.easemob.com/callkit/v4/web/sample_runthrough.html)

- [音视频通话信令逻辑（Android）](https://doc.easemob.com/callkit/v5/android/signaling.html)｜[iOS](https://doc.easemob.com/callkit/v5/ios/signaling.html)｜[Web](https://doc.easemob.com/callkit/v4/web/signaling.html)｜[权限与业务逻辑（Android）](https://doc.easemob.com/callkit/v5/android/permission.html)

- [Android 开通服务](https://doc.easemob.com/callkit/v5/android/product_activation.html)｜[购买指南](https://doc.easemob.com/callkit/v5/android/product_purchase.html)｜[自定义（Android）](https://doc.easemob.com/callkit/v5/android/customization.html)｜[iOS](https://doc.easemob.com/callkit/v5/ios/customization.html)｜[Web](https://doc.easemob.com/callkit/v4/web/customization.html)

- [Android 常见问题](https://doc.easemob.com/callkit/v5/android/common_issue.html)｜[iOS](https://doc.easemob.com/callkit/v5/ios/common_issue.html)｜[Web](https://doc.easemob.com/callkit/v4/web/common_issue.html)

**IM SDK 与服务端**

- [IM 文档中心](https://doc.easemob.com/)

- [Web · 发送消息](https://doc.easemob.com/v4/web/message_send.html)｜[Web · 会话已读回执](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[REST · 发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html)

- [Android 消息](https://doc.easemob.com/v4/android/message_send.html)｜[iOS 消息](https://doc.easemob.com/v4/ios/message_send.html)｜[Web 消息](https://doc.easemob.com/v4/web/message_send.html)｜[HarmonyOS 消息](https://doc.easemob.com/v4/harmonyos/message_send.html)（含文本、CMD 透传与自定义消息）

- [Android 收消息](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS 收消息](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web 收消息](https://doc.easemob.com/v4/web/message_receive.html)（CMD 走 onCmdMessageReceived / cmdMessagesDidReceive / onCmdMessage）

- [消息与会话功能详情（撤回、回执、离线存储）](https://doc.easemob.com/product/conversation_function.html)

- [Android 快速开始](https://doc.easemob.com/v4/android/quickstart.html)｜[iOS 快速开始](https://doc.easemob.com/v4/ios/quickstart.html)｜[Web 快速开始](https://doc.easemob.com/v4/web/quickstart.html)｜[HarmonyOS 快速开始](https://doc.easemob.com/v4/harmonyos/quickstart.html)

- [Android 初始化](https://doc.easemob.com/v4/android/initialization.html)｜[iOS 初始化](https://doc.easemob.com/v4/ios/initialization.html)｜[Web 初始化](https://doc.easemob.com/v4/web/initialization.html)｜[HarmonyOS 初始化](https://doc.easemob.com/v4/harmonyos/initialization.html)

- [User Token 鉴权（含动态 Token）](https://doc.easemob.com/document/server-side/easemob_user_token.html)

- [REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)｜[Restful API 调用频率限制](https://doc.easemob.com/document/server-side/limitationapi.html)

- [接收消息（Android）](https://doc.easemob.com/v4/android/message_receive.html)｜[iOS](https://doc.easemob.com/v4/ios/message_receive.html)｜[Web](https://doc.easemob.com/v4/web/message_receive.html)｜[HarmonyOS](https://doc.easemob.com/v4/harmonyos/message_receive.html)

- [会话已读回执（Android）](https://doc.easemob.com/v4/android/conversation_receipt.html)｜[iOS](https://doc.easemob.com/v4/ios/conversation_receipt.html)｜[Web](https://doc.easemob.com/v4/web/conversation_receipt.html)｜[撤回（Android）](https://doc.easemob.com/v4/android/message_recall.html)｜[iOS](https://doc.easemob.com/v4/ios/message_recall.html)｜[Web](https://doc.easemob.com/v4/web/message_recall.html)

- [App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[批量授权注册用户](https://doc.easemob.com/document/server-side/account_register_authorized_batch.html)｜[批量查询在线状态](https://doc.easemob.com/document/server-side/account_presence_obtain_batch.html)

- [离线推送回调事件](https://doc.easemob.com/document/server-side/callback_offline_push.html)｜[内容审核回调事件](https://doc.easemob.com/document/server-side/callback_moderation.html)｜[消息撤回回调事件](https://doc.easemob.com/document/server-side/callback_message_recall.html)

**增值服务**

- [增值服务总览](https://doc.easemob.com/value-added/)

- [内容审核](https://doc.easemob.com/value-added/moderation/moderation_overview.html)｜[开通](https://doc.easemob.com/value-added/moderation/moderation_enable.html)｜[配置审核规则](https://doc.easemob.com/value-added/moderation/moderation_rule_config.html)｜[审核回调通知](https://doc.easemob.com/value-added/moderation/moderation_record_callback.html)

- [消息翻译](https://doc.easemob.com/value-added/translation/message_translation_overview.html)｜[翻译消息内容](https://doc.easemob.com/document/server-side/message_translation_text.html)｜[语言列表](https://doc.easemob.com/document/server-side/message_translation_language_list.html)｜[检测源语言](https://doc.easemob.com/document/server-side/message_translation_detect.html)

- [语音转文字](https://doc.easemob.com/value-added/stt/)｜[Android 集成](https://doc.easemob.com/value-added/stt/voice_to_text_android.html)｜[iOS](https://doc.easemob.com/value-added/stt/voice_to_text_ios.html)｜[Web](https://doc.easemob.com/value-added/stt/voice_to_text_web.html)｜[HarmonyOS](https://doc.easemob.com/value-added/stt/voice_to_text_harmonyos.html)｜[计费说明](https://doc.easemob.com/value-added/stt/speech_to_text_billing.html)

- [即时推送服务介绍](https://doc.easemob.com/value-added/push/push_overview.html)｜[开通服务](https://doc.easemob.com/value-added/push/push_activate.html)｜[发送推送通知](https://doc.easemob.com/value-added/push/push_send_notification.html)｜[推送任务](https://doc.easemob.com/value-added/push/push_task.html)｜[标签管理](https://doc.easemob.com/value-added/push/push_tag_mgmt.html)｜[数据统计](https://doc.easemob.com/value-added/push/push_statistics.html)｜[推送错误码](https://doc.easemob.com/document/server-side/push_error.html)

**RTC（自建信令 B 路线）**

- [RTC 概览](https://docs.shengwang.cn/zh-CN/realtime-media/rtc)｜[实现音视频互动](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/quick-start)｜[加入和离开频道](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/initialize-and-channel/join-leave-channel)｜[跑通 API 示例项目](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/get-started/run-demo)

- [SDK 下载](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/downloads)｜[使用 Token 鉴权](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/build/setup-and-access/token-authentication)｜[Token 校验](https://docs.shengwang.cn/introduction/user-guides/token-info)｜[RTC 错误码](https://docs.shengwang.cn/zh-CN/realtime-media/rtc/reference/error-code)

- [声网 API 参考](https://docs.shengwang.cn/api-reference/api)｜[RTC REST API 分类](https://docs.shengwang.cn/api-reference/api-ref/rtc)｜[查询频道列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-channel-list)｜[查询用户列表](https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list)｜[云端录制](https://docs.shengwang.cn/api-reference/api-ref/cloud-recording)｜[声网常见问题](https://docs.shengwang.cn/reference/faq)

- 客户端 RTC SDK 的入会、推流、订阅方法以声网官方“实现音视频互动”文档与示例工程为准（本方案只固定“服务端分配频道名与 Token、客户端不自造”这一约束）。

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
