# 语聊房解决方案开发文档

## 场景名称

本文统一使用以下术语：即时通讯（IM）负责聊天室消息与属性；实时音视频（RTC）负责实时音频；键值对（KV）表示聊天室自定义属性；透传消息（CMD）表示不展示给用户的动作信令。除特别说明外，“服务端”指业务服务端（App Server），“客户端”指 Android、iOS、Web 或 HarmonyOS 应用。

本节定义语聊房的业务范围，并据此确定需要集成的能力。

### 场景定义

**语聊房**：由房主与管理员管理房间，**麦上嘉宾** 通过实时音频发言，**观众** 收听音频并通过文字参与互动。主要业务流程为：**建房 → 进房 → 上麦 → 互动 → 散场**。

语聊房包含聊天、实时音频和麦位管理三条业务链路。三条链路使用不同的传输机制，应分别设计：

- **聊天线（异步，聊天室消息）**：承载弹幕、表情、礼物、公告和系统通知，支持秒级消息送达及消息补拉，用于房间互动与业务转化。
- **语聊线（同步，RTC 音频频道）**：承载实时语音、背景音乐和弱网处理。音频流中断会影响实时交流体验。
- **麦位线（结合，聊天室自定义属性 KV + 透传消息）**：处理申请、邀请、抱麦、踢麦、锁麦和换麦，通过麦位状态关联聊天互动与实时音频，并确定发言用户及其发言权限。

方案由四个组件构成：**聊天室负责消息传输与麦位状态同步**，**RTC 负责音频传输**，**业务服务端（App Server）负责房间管理、麦位仲裁与风控**，**客户端负责界面渲染与用户交互**。

### 业务形态与常见变体

![语聊房业务形态与常见变体](/images/solution/chatroom_solution/business_form_variant.png)

:::tip
本文以 **交友语聊房（1 个房主麦 + 8 个嘉宾麦 + 观众席）** 为主要场景。情感电台、游戏开黑房和相亲房可根据业务需求选用 [开发与集成](#开发与集成) 中的模块；K 歌房的合唱评分与直播推流不在本文范围内。
:::

### 场景拆解：三条主线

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

### 细分场景矩阵

语聊房由下表中的子场景组成。确定各子场景是否属于业务范围后，可据此整理功能清单并估算工作量。

| 细分场景 | 所属主线 | 用户诉求 | 关键能力 | 对应小节 |
| --- | --- | --- | --- | --- |
| 建房与房间浏览 | 服务端 | 创建房间并在大厅浏览房间 | REST 建房、房间列表、频道映射 | [房间管理与服务端](#房间管理与服务端) |
| 进房与状态同步 | 结合 | 进房后立即显示麦位图与公告 | 加入聊天室、拉取属性 KV、加入 RTC 频道 | [客户端 IM 集成](#客户端-im-集成)、[房间生命周期与成员事件](#房间生命周期与成员事件)、[频道模型与角色](#频道模型与角色) |
| 弹幕与表情互动 | 聊天线 | 展示文字发言并支持实时互动 | 聊天室文本/表情消息 | [消息类型与礼物卡片](#消息类型与礼物卡片) |
| 礼物打赏 | 聊天线 | 展示礼物动效并更新榜单 | 自定义消息、服务端记账 | [消息类型与礼物卡片](#消息类型与礼物卡片) |
| 申请上麦 | 麦位线 | 提交申请，经房主批准后发言 | 透传消息（CMD）信令 + 服务端写 KV | [信令表](#信令表) |
| 邀请与抱麦 | 麦位线 | 房主邀请用户参与语音互动 | 邀请信令、强制占麦 | [信令表](#信令表) |
| 麦位管控 | 麦位线 | 支持禁麦、锁麦和踢麦管理 | KV 状态机、角色校验、REST 兜底 | [信令表](#信令表)、[并发冲突与仲裁规则](#并发冲突与仲裁规则) |
| 背景音乐与音效 | 语聊线 | 播放背景音乐和鼓掌音效 | RTC 混音、音效播放 | [背景音乐、音效与音频路由](#背景音乐音效与音频路由) |
| 房间秩序 | 聊天线 | 限制广告刷屏和违规发言 | 禁言、踢出、黑名单、内容审核 | [房间秩序：禁言、踢出、黑名单](#房间秩序禁言踢出黑名单)、[内容审核](#内容审核) |
| 跨语言房间 | 聊天线 | 海外用户弹幕互通 | 消息翻译 | [消息翻译](#消息翻译) |
| 离线召回 | 服务端 | 关注的主播开播能收到提醒 | 即时推送、通知路由 | [推送与离线召回](#推送与离线召回) |

:::tip
**实施建议：** 优先完成“进房 → 收听 → 弹幕互动”的基本流程（[房间生命周期与成员事件](#房间生命周期与成员事件)、[频道模型与角色](#频道模型与角色)、[消息类型与礼物卡片](#消息类型与礼物卡片)），再集成 [麦位线：KV 状态与信令](#麦位线kv-状态与信令)，最后集成礼物、背景音乐和推送能力。各子场景可独立验收，并应分阶段联调。
:::

## 概览

本节介绍三条业务链路的流程、技术架构、能力清单和方案选型依据。

### 场景说明

一次完整的语聊房会话有五个阶段：

1. **建房配置**：服务端创建聊天室，约定 RTC 频道名，初始化麦位属性。
2. **进房入座**：客户端加入聊天室，获取聊天室属性，并以观众角色加入 RTC 频道收听音频。
3. **上麦发言**：申请/邀请信令 → 服务端写麦位 → 客户端切主播角色发布音频。
4. **房间互动**：弹幕、礼物、麦位变更、背景音乐。
5. **散场归档**：用户下麦并释放麦位、退出房间，随后销毁房间并保存业务数据。

三条链路的排查重点不同：聊天线关注 **消息送达与房间秩序**，语聊线关注 **音质与传输稳定性**，麦位线关注 **状态一致性**。客户端应为各类失败提供明确的状态和界面提示，避免用户重复申请或反复进出房间而增加失败请求。

### 用户旅程

![语聊房用户旅程：建房、进房、收听、上麦、互动、下麦与散场](/images/solution/chatroom_solution/user_journey.png)

### 技术架构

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

### 能力清单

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

### 方案选型：为什么是聊天室 + KV 麦位 + RTC

语聊房有三种常见架构。三种架构均通过 RTC 的 `audience`/`broadcaster` 角色实现 **观众收听、主播发言**。架构差异在于 **房间容器、麦位状态和互动消息** 分别由哪些组件承载。

| 维度 | 纯 RTC 频道 | IM 群组 + RTC | 聊天室 + KV 麦位 + RTC（本方案） |
| --- | --- | --- | --- |
| 房间容器 | 无，房间列表与在线人数要另建 | 群组，进群即成员，成员管理成本高 | 聊天室，进出轻量，观众不占群组配额 |
| 观众与麦上身份 | RTC 角色齐全，但“谁在几号麦”无记录 | RTC 角色齐全，群成员身份与麦位无对应 | RTC 角色 + 聊天室成员身份，麦位归属由 KV 记录 |
| 麦位状态 | 无存储，需自建并处理断线残留 | 无存储，需另建表并自行全量广播 | 聊天室自定义属性 KV：服务端写入即全房间广播，`autoDelete` 在设置者离房时释放 |
| 单房间规模 | 受 RTC 频道规格约束，大厅在线人数另行统计 | 受群成员上限约束，万人房需要拆分为多个群组 | 聊天室单房间万人级在线（上限以 [使用限制](/product/limitation.html) 为准） |
| 互动消息 | 无，需另接 IM | 群消息，没有“仅向在线用户投递”的弹幕语义 | 聊天室消息：弹幕、公告、禁言、优先级原生支持 |
| 主要成本 | 房态、麦位、弹幕全部自建 | 观众与麦位语义缺失，仍要补 IM 能力 | 只需自研麦位状态机（[麦位线：KV 状态与信令](#麦位线kv-状态与信令) 提供完整方案） |

选型时应依次评估以下三项要求：

1. **麦位状态是否需要全房间强一致，以及是否需要异常清理机制**：三种方案中，仅 KV 方案直接提供所需的状态存储与广播能力。服务端写入属性后，变更向全房间广播；属性以占麦者账号设置，`autoDelete` 用于清理用户断线后残留的麦位。纯 RTC 方案需要自建存储与广播，群组方案需要额外维护麦位数据表。
2. **弹幕、礼物和公告是否需要高频发送**：聊天室消息原生提供高、普通、低三种优先级及消息丢弃策略。纯 RTC 方案没有消息通道；群消息不具备仅向在线用户投递的弹幕语义。
3. **房间是否需要支持万人级在线和观众频繁进出**：聊天室成员进出管理较轻量，不占用群组成员配额；群组采用成员制管理，万人房需要拆分并维护多个群组。

:::tip
**选型结论：** 本方案采用“聊天室 + KV 麦位 + RTC”架构。官方 [语聊房麦位管理](/v4/android/message_send.html#语聊房麦位管理) 文档也建议使用聊天室自定义属性存储麦位。对于无麦位、无弹幕的纯语音连麦业务，纯 RTC 方案的实现成本更低；涉及麦位管理或弹幕互动时，纯 RTC 和“IM 群组 + RTC”方案均需要补充状态一致性及消息能力。
:::

## 快速开始

先提供返回 User Token 的服务端接口，完成客户端登录，再依次验证“加入聊天室 → 接收消息 → 加入 RTC 频道并收听 → 上麦”的流程。

### 准备工作

- 一个环信即时通讯 IM 应用：控制台创建应用后获取 **App Key**、`Client ID`、`Client Secret`。
- **RTC 服务**：在环信控制台开通 **实时音视频** （应用 → 管理 → **服务开通 > 增值服务 > 实时音视频**，点击“立即开通”）。
- **RTC 凭证**：`App ID` 与 Token 鉴权密钥在环信控制台的 **应用管理/实时音视频配置** 中获取（入口以控制台实际展示为准），也可由商务协助核对；不需要注册其他平台账号。
- **RTC SDK**：客户端集成 **声网官方 RTC SDK**，SDK 下载、API 与集成文档一律以 [声网官网](https://docs.shengwang.cn/reference/sdks) 为准。
- 客户端环境：Android Studio（JDK 17+、targetVersion 33+、API 21+）、Xcode（iOS 10+）、Node.js（Web）、DevEco Studio NEXT（HarmonyOS API 12+）。
- 服务端环境：JDK 17+（示例只用 JDK 自带 `java.net.http`，无第三方依赖）。

:::tip
**凭证边界：** `Client Secret`、`App Token`、RTC Token 鉴权密钥（App Certificate）只能保存在服务端，绝不能下发到客户端；客户端仅接收 **用户 ID + User Token + RTC App ID** （以及按需的 RTC Token）。
:::

### 获取凭证与最小服务端

以下示例展示获取 App Token 和使用 App Token 换发 User Token 的请求报文。App Token 的有效期由服务端控制。生产环境必须缓存并复用 App Token，避免每次登录时重新获取。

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

:::tip
**注册请求要求：** 请求体必须为 **数组**，且仅接受 `username` 与 `password` 字段；使用对象作为请求体或添加 `nickname` 字段会导致请求被拒绝。昵称和头像应通过用户属性设置。
:::

以下服务端示例包含 App Token 进程内缓存、收到 HTTP 401 后重新获取 App Token、授权注册（数组报文）和换发 User Token。示例不依赖第三方库，仅展示基本实现流程；用于生产环境前，需按 [生产环境要求](#生产环境要求) 完善相关能力。

```java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;
import java.time.Duration;

public class EasemobAuth {
    private final String host;      // 例：https://a1.easemob.com
    private final String orgName;
    private final String appName;
    private final String clientId;
    private final String clientSecret;
    private final HttpClient http = HttpClient.newBuilder()
            .connectTimeout(Duration.ofSeconds(5)).build();

    private volatile String appToken;
    private volatile long appTokenExpireAt;

    public EasemobAuth(String host, String orgName, String appName,
                       String clientId, String clientSecret) {
        this.host = host; this.orgName = orgName; this.appName = appName;
        this.clientId = clientId; this.clientSecret = clientSecret;
    }

    private String base() { return host + "/" + orgName + "/" + appName; }

    /** App Token：命中缓存直接返回，提前 5 分钟过期。 */
    public String appToken() {
        if (appToken != null && System.currentTimeMillis() < appTokenExpireAt) {
            return appToken;
        }
        String body = "{\"grant_type\":\"client_credentials\",\"client_id\":\"" + clientId
                + "\",\"client_secret\":\"" + clientSecret + "\"}";
        Resp r = post("/token", null, body);
        if (r.code != 200) throw new IllegalStateException("app token failed: " + r.body);
        String token = Json.str(r.body, "access_token");
        long ttl = Json.num(r.body, "expires_in", 7200);
        appToken = token;
        appTokenExpireAt = System.currentTimeMillis() + (ttl - 300) * 1000L;
        return token;
    }

    /** 注册用户：报文是数组，字段只有 username / password。 */
    public void register(String username, String password) {
        String body = "[{\"username\":\"" + username + "\",\"password\":\"" + password + "\"}]";
        Resp r = authorized("POST", "/users", body);
        if (r.code != 200) throw new IllegalStateException("register failed: " + r.body);
    }

    /** 使用业务身份换取 IM User Token，客户端获取后将其传入 SDK 完成登录。 */
    public String userToken(String username) {
        String body = "{\"grant_type\":\"inherit\",\"username\":\"" + username
                + "\",\"autoCreateUser\":false,\"ttl\":3600}";
        Resp r = authorized("POST", "/token", body);
        if (r.code != 200) throw new IllegalStateException("user token failed: " + r.body);
        return Json.str(r.body, "access_token");
    }

    /** 带 App Token 的请求，401 时清缓存重试一次。 */
    private Resp authorized(String method, String path, String body) {
        for (int i = 0; i < 2; i++) {
            HttpRequest.Builder b = HttpRequest.newBuilder()
                    .uri(URI.create(base() + path))
                    .timeout(Duration.ofSeconds(10))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + appToken());
            HttpRequest req = "GET".equals(method)
                    ? b.GET().build()
                    : b.POST(HttpRequest.BodyPublishers.ofString(body == null ? "" : body)).build();
            Resp r = send(req);
            if (r.code != 401 || i == 1) return r;
            appToken = null;
        }
        throw new IllegalStateException("unreachable");
    }

    private Resp post(String path, String token, String body) {
        HttpRequest.Builder b = HttpRequest.newBuilder()
                .uri(URI.create(base() + path))
                .timeout(Duration.ofSeconds(10))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body));
        if (token != null) b.header("Authorization", "Bearer " + token);
        return send(b.build());
    }

    private Resp send(HttpRequest req) {
        try {
            HttpResponse<String> res = http.send(req, HttpResponse.BodyHandlers.ofString());
            return new Resp(res.statusCode(), res.body());
        } catch (Exception e) {
            return new Resp(-1, e.getMessage());
        }
    }

    private record Resp(int code, String body) {}

    /** 演示用极简 JSON 取值，生产请换 Jackson / Gson。 */
    static class Json {
        static String str(String s, String key) {
            var m = java.util.regex.Pattern
                    .compile("\"" + key + "\"\\s*:\\s*\"([^\"]*)\"").matcher(s);
            return m.find() ? m.group(1) : null;
        }
        static long num(String s, String key, long def) {
            var m = java.util.regex.Pattern
                    .compile("\"" + key + "\"\\s*:\\s*(\\d+)").matcher(s);
            return m.find() ? Long.parseLong(m.group(1)) : def;
        }
    }
}
```

```java
// Spring Boot：把业务登录身份换成 IM 凭证
@RestController
public class AuthController {
    private final EasemobAuth easemob; // 构造注入，单例
    private final Map<String, String> userStore = new ConcurrentHashMap<>();

    @PostMapping("/api/rtc/credentials")
    public Map<String, Object> credentials(@RequestBody LoginReq req) {
        String username = req.getUsername();
        if (userStore.putIfAbsent(username, req.getPassword()) == null) {
            easemob.register(username, req.getPassword()); // 首次注册
        }
        Map<String, Object> data = new HashMap<>();
        data.put("userId", username);
        data.put("easemobToken", easemob.userToken(username));
        return data;
    }
}
```

### 完成首个语聊房集成（Android/iOS/Web/HarmonyOS）

按以下五个步骤完成基本集成：初始化并登录 → 服务端建房并预设麦位 → 加入聊天室 → 以观众角色加入 RTC 频道 → 房主开播上麦。可选择任一客户端平台进行验证。跨设备互测时，请使用不同的 `userId`；同一账号在多端登录会导致已有登录端被强制退出。

**步骤 1：初始化与登录**

::: tabs#code

@tab Android

```kotlin
// App 启动时初始化一次（主进程）
val options = EMOptions().apply {
    appKey = "YOUR_APP_KEY"
    // 自动下载附件等开关按业务需要配置
}
EMClient.getInstance().init(applicationContext, options)

// 用户登录：账号用服务端换来的 userId + userToken
EMClient.getInstance().loginWithToken(userId, userToken, object : EMCallBack {
    override fun onSuccess() {
        // 回调在异步线程，更新 UI 需切主线程
        runOnUiThread { enterHall() }
    }
    override fun onError(code: Int, error: String) {
        runOnUiThread { toast("登录失败 $code $error") }
    }
})
```

@tab iOS

```swift
// App 启动时初始化一次
let options = EMOptions(appkey: "YOUR_APP_KEY")
EMClient.shared().initializeSDK(with: options)

// 登录：参数标签以 SDK 头文件为准
EMClient.shared().login(withUsername: userId, token: userToken) { username, error in
    if let error = error {
        print("login failed: \(error.code) \(error.errorDescription ?? "")")
    } else {
        enterHall()
    }
}
```

@tab Web

```javascript
WebIM.conn = new WebIM.connection({ appKey: "YOUR_APP_KEY", isHttpDNS: true });
await WebIM.conn.open({ user: userId, accessToken: userToken });
```

@tab HarmonyOS

```typescript
import { ChatClient, ChatOptions } from '@easemob/chatsdk';

let options = new ChatOptions({ appKey: "YOUR_APP_KEY" });
ChatClient.getInstance().init(context, options);

ChatClient.getInstance().loginWithToken(userId, userToken)
  .then(() => { enterHall(); })
  .catch((e: ChatError) => { toast("登录失败"); });
```

:::

**步骤 2：服务端建房并预设麦位**（客户端调用业务服务端接口，由服务端创建房间并写入 KV）

```bash
# POST https://{host}/{org_name}/{app_name}/chatrooms
# 注意：owner 必填；members 只放普通成员/管理员，不要包含房主本人
curl -X POST 'https://a1.easemob.com/your_org/your_app/chatrooms' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '{
    "name": "深夜情感电台",
    "description": "房主：小满 · 8 个嘉宾麦",
    "maxusers": 2000,
    "owner": "host_001",
    "members": ["guest_001"]
  }'

# 预设麦位：房主占 0 号麦，并写入房间麦位策略
# PUT /metadata/chatroom/{chatroom_id}/user/{username}：username 必须是占麦者本人
curl -X PUT 'https://a1.easemob.com/your_org/your_app/metadata/chatroom/ROOM_ID/user/host_001' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '{
    "metaData": {
      "seat_0": "{\"uid\":\"host_001\",\"role\":\"host\",\"state\":\"on_mic\"}",
      "seat_mode": "{\"maxGuest\":8,\"applyEnabled\":true}"
    },
    "autoDelete": "DELETE"
  }'
```

8 个嘉宾麦的空位不写 key（空麦即无属性），初始化只需 `seat_0` 与 `seat_mode` 两个 key，远低于单次 10 个 key 的上限；完整字段与批量初始化规则见 [建房流程](#建房流程)。`autoDelete=DELETE` 表示房主退房时自动释放 `seat_0`；抱麦写他人麦位时必须用 `/forced` 接口、以占麦者账号写入（见 [信令表](#信令表)）。

**步骤 3：加入聊天室并拉取麦位 KV**

::: tabs#code

@tab Android

```kotlin
// 加入聊天室：成功回调里的 room 含当前成员列表
EMClient.getInstance().chatroomManager()
    .joinChatRoom(roomId, object : EMValueCallBack<EMChatRoom> {
        override fun onSuccess(room: EMChatRoom) {
            // 加入房间后立即获取麦位 KV，参见“麦位线：KV 状态与信令”
            fetchAllSeats(roomId)
        }
        override fun onError(code: Int, error: String) {
            toast("进房失败 $code $error")
        }
    })
```

@tab iOS

```swift
// joinChatroom(_:ext:leaveOtherRooms:completion:)
EMClient.shared().roomManager?.joinChatroom(roomId, ext: nil, leaveOtherRooms: true) { room, error in
    if let error = error { return showToast("进房失败 \(error.code)") }
    fetchAllSeats(roomId)
}
```

@tab Web

```javascript
// 加入聊天室；成员事件监听参见“房间生命周期与成员事件”
await WebIM.conn.joinChatRoom({ roomId });
fetchAllSeats(roomId);
```

@tab HarmonyOS

```typescript
ChatClient.getInstance().chatroomManager()?.joinChatroom(roomId)
  .then((room) => { fetchAllSeats(roomId); })
  .catch((e: ChatError) => { showToast("进房失败"); });
```

:::

**步骤 4：以观众角色加入 RTC 频道收听**

::: tabs#code

@tab Android

```kotlin
// RTC 客户端示例：方法名与参数以官方 SDK 文档和示例工程为准
val config = RtcEngineConfig().apply {
    mAppId = "YOUR_RTC_APP_ID"
    mContext = applicationContext
    mEventHandler = rtcHandler   // 实现 IRtcEngineEventHandler
}
val rtc = RtcEngine.create(config)
rtc.setChannelProfile(Constants.CHANNEL_PROFILE_LIVE_BROADCASTING)
rtc.setClientRole(Constants.CLIENT_ROLE_AUDIENCE)    // 观众：只听不说
rtc.enableAudioVolumeIndication(200, 3, true)        // 200ms；官方建议 >100ms，驱动麦位波纹
// v4 起通过 ChannelMediaOptions 配置入会参数；channelName 由服务端下发，客户端不自行拼接
val options = ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_AUDIENCE
}
rtc.joinChannel(rtcToken, channelName, uid, options)
```

@tab iOS

```swift
// RTC 客户端示例：方法名与参数以官方 SDK 文档和示例工程为准
let config = AgoraRtcEngineConfig()
config.appId = "YOUR_RTC_APP_ID"
let rtcKit = AgoraRtcEngineKit.sharedEngine(with: config, delegate: rtcDelegate)
rtcKit.setChannelProfile(.liveBroadcasting)
rtcKit.setClientRole(.audience)
rtcKit.enableAudioVolumeIndication(200, smooth: 3, reportVad: true)
// v4 入会签名是 uid + mediaOptions；带 userInfo 的版本属于 v3，不要照抄旧示例
let options = AgoraRtcChannelMediaOptions()
options.clientRoleType = .audience
rtcKit.joinChannel(byToken: rtcToken, channelId: channelName, uid: uid, mediaOptions: options)
```

@tab Web

```javascript
// RTC 客户端示例：接口以官方 SDK 文档与示例工程为准
const rtcClient = AgoraRTC.createClient({ mode: "live", codec: "vp8" });
await rtcClient.setClientRole("audience");
await rtcClient.join(appId, channelName, rtcToken, uid);
```

@tab HarmonyOS

```typescript
// 鸿蒙 v4：先 create(config) 初始化，再用 joinChannelWithOptions 入会
import { ChannelMediaOptions, Constants, RtcEngine, RtcEngineConfig } from "@shengwang/rtc-voice";

const config = new RtcEngineConfig();
config.mContext = getContext(this) as common.UIAbilityContext;
config.mAppId = "YOUR_RTC_APP_ID";
config.mEventHandler = rtcHandler;                        // 实现 IRtcEngineEventHandler
const rtcEngine = RtcEngine.create(config);

const options = new ChannelMediaOptions();
options.channelProfile = Constants.ChannelProfile.LIVE_BROADCASTING;
options.clientRoleType = Constants.ClientRole.AUDIENCE;   // 观众：只听不说
rtcEngine.joinChannelWithOptions(rtcToken, channelName, uid, options);
```

:::

官方参考：[Android API 概览](https://docs.shengwang.cn/api-reference/rtc/android/rtc-api-overview)、[iOS API 概览](https://docs.shengwang.cn/api-reference/rtc/ios/rtc-api-overview)、[HarmonyOS API 概览](https://docs.shengwang.cn/api-reference/rtc/harmonyos/rtc-api-overview)、[Web API 参考入口](https://docs.shengwang.cn/api-reference/api)；入会与角色接口在各端“频道相关”分组。

:::tip
**入会要求：** ① 观众必须先设置 `audience` 角色再加入 RTC 频道，以避免误开启音频采集并发布环境音；② 频道名由服务端统一下发，客户端不得使用房间名、城市名等可预测字符串自行拼接。<br/>
**Token 为空只适用于调试：** 仅当环信控制台未启用 App Certificate 时，RTC Token 才允许传空字符串；一旦启用证书，必须由服务端用 RTC Token 鉴权密钥签发，客户端不得内置密钥。
:::

**步骤 5：房主开播上麦** （房主切换为主播角色，其他客户端保持观众角色）

::: tabs#code

@tab Android

```kotlin
// 房主开播：已在频道内，用 updateChannelMediaOptions 切主播并发流
rtc.updateChannelMediaOptions(ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_BROADCASTER
    publishMicrophoneTrack = true
})
```

@tab iOS

```swift
// 房主开播：切主播并发流
let hostOptions = AgoraRtcChannelMediaOptions()
hostOptions.clientRoleType = .broadcaster
hostOptions.publishMicrophoneTrack = true
rtcKit.updateChannelMediaOptions(hostOptions)
```

@tab Web

```javascript
// 房主开播：创建麦克风轨道，切 host 并发布
const micTrack = await AgoraRTC.createMicrophoneAudioTrack();
await rtcClient.setClientRole("host");
await rtcClient.publish([micTrack]);
```

@tab HarmonyOS

```typescript
// 房主开播：切主播并发流
const hostOptions = new ChannelMediaOptions();
hostOptions.clientRoleType = Constants.ClientRole.BROADCASTER;
hostOptions.publishMicrophoneTrack = true;
rtcEngine.updateChannelMediaOptions(hostOptions);
```

:::

房主也可以在步骤 4 中直接使用 `broadcaster` 角色加入 RTC 频道，以省略后续角色切换。房主开播成功后，客户端根据步骤 2 写入的 `seat_0` KV 渲染麦位，无需额外发送消息。观众申请上麦、审批与失败回滚流程详见 [上下麦流程与失败处理](#上下麦流程与失败处理) 和 [信令表](#信令表)；主播端的界面与操作要求详见 [主播端工作台](#主播端工作台)。

### 完成聊天室消息收发（Android/iOS/Web/HarmonyOS）

发送聊天室消息时，必须 **显式指定 `chatRoom` 类型**，否则消息会被按单聊类型处理，导致发送失败。各客户端平台使用的类型常量不同，应使用对应平台的示例。

**步骤 1：初始化、登录并加入聊天室**

::: tabs#code

@tab Android

```kotlin
val options = EMOptions().apply { appKey = "YOUR_APP_KEY" }
EMClient.getInstance().init(applicationContext, options)
EMClient.getInstance().loginWithToken(userId, userToken, object : EMCallBack {
    override fun onSuccess() { joinRoom() }
    override fun onError(code: Int, error: String) { toast("登录失败 $code") }
})

fun joinRoom() {
    EMClient.getInstance().chatroomManager()
        .joinChatRoom(roomId, object : EMValueCallBack<EMChatRoom> {
            override fun onSuccess(room: EMChatRoom) { sendWelcome() }
            override fun onError(code: Int, error: String) { toast("进房失败 $code") }
        })
}
```

@tab iOS

```swift
let options = EMOptions(appkey: "YOUR_APP_KEY")
EMClient.shared().initializeSDK(with: options)
EMClient.shared().login(withUsername: userId, token: userToken) { _, error in
    if let error = error { return showToast("登录失败 \(error.code)") }
    EMClient.shared().roomManager?.joinChatroom(roomId, ext: nil, leaveOtherRooms: true) { room, error in
        if let error = error { return showToast("进房失败 \(error.code)") }
        sendWelcome()
    }
}
```

@tab Web

```javascript
WebIM.conn = new WebIM.connection({ appKey: "YOUR_APP_KEY", isHttpDNS: true });
await WebIM.conn.open({ user: userId, accessToken: userToken });
await WebIM.conn.joinChatRoom({ roomId });
sendWelcome();
```

@tab HarmonyOS

```typescript
let options = new ChatOptions({ appKey: "YOUR_APP_KEY" });
ChatClient.getInstance().init(context, options);
await ChatClient.getInstance().loginWithToken(userId, userToken);
await ChatClient.getInstance().chatroomManager()?.joinChatroom(roomId);
sendWelcome();
```

:::

**步骤 2：发送文本消息并接收**

::: tabs#code

@tab Android

```kotlin
// 发送：聊天室类型必须显式指定
val msg = EMMessage.createTextSendMessage("欢迎来到深夜电台", roomId)
msg.setChatType(EMMessage.ChatType.ChatRoom)
msg.setPriority(EMChatRoomMessagePriority.PriorityNormal)
EMClient.getInstance().chatManager().sendMessage(msg)

// 接收：注册 EMMessageListener，在 onMessageReceived 里按 chatType == ChatRoom 过滤后上屏
EMClient.getInstance().chatManager().addMessageListener(messageListener)
```

@tab iOS

```swift
// 发送
let body = EMTextMessageBody(text: "欢迎来到深夜电台")
let msg = EMChatMessage(conversationID: roomId, body: body, ext: ["role": "audience"])
msg.chatType = EMChatTypeChatRoom
EMClient.shared().chatManager?.sendMessage(msg, progress: nil, completion: nil)

// 接收：实现 EMChatManagerDelegate 的 messagesDidReceive(_:)，按 chatType == EMChatTypeChatRoom 过滤
EMClient.shared().chatManager?.add(self, delegateQueue: nil)
```

@tab Web

```javascript
// 发送：chatType 必填，漏了会按单聊处理
const msg = WebIM.message.create({
  type: "txt",
  msg: "欢迎来到深夜电台",
  to: roomId,
  chatType: "chatRoom",
  ext: { role: "audience" },
});
await WebIM.conn.send(msg);

// 接收：监听文本消息回调
WebIM.conn.addEventHandler("connection&message", {
  onTextMessage: (message) => renderDanmaku(message),
});
```

@tab HarmonyOS

```typescript
// 发送
let msg = ChatMessage.createTextSendMessage(roomId, "欢迎来到深夜电台");
msg?.setChatType(ChatType.ChatRoom);
ChatClient.getInstance().chatManager()?.sendMessage(msg);

// 接收：注册 ChatMessageListener，在 onMessageReceived 里遍历并上屏
ChatClient.getInstance().chatManager()?.addMessageListener(msgListener);
```

:::

### 环境与版本要求

| 端/组件 | 要求 | 说明 |
| --- | --- | --- |
| Android SDK | API 21+，targetVersion 33+，JDK 17+ | Android Studio Meerkat 及以上 |
| iOS SDK | iOS 10.0+ | SPM 推荐，CocoaPods 即将废弃 |
| HarmonyOS SDK | API 12+，DevEco Studio NEXT 5.0.3.900+ | 1.3.0+ 采用字节码 HAR，需 `useNormalizedOHMUrl` |
| Web SDK | 4.x | 浏览器与服务端 Node 环境 |
| RTC SDK | Android 音频 SDK v4.7.1：Gradle `cn.shengwang.rtc:voice-sdk:4.7.1`，Java 包名 `io.agora.rtc2` | 纯音频场景用音频 SDK，包体更小；ProGuard 保留 `-keep class io.agora.**{*;}` |
| 服务端 | JDK 17+ | 示例不依赖第三方库 |

:::tip
**平台差异：** Android、iOS、Web 和 HarmonyOS 使用相同的架构，差异主要在 SDK 类名、事件名和系统权限申请。RTC SDK 分为纯音频版和全量音视频版，语聊房可使用纯音频版。HarmonyOS 的 IM 能力与其他三个平台一致，支持麦位 KV 和消息接口。
:::

### 自检清单

完成以下检查后，再继续 [开发与集成](#开发与集成)。

- 服务端能够稳定返回 `userId` 和 `userToken`，已缓存 App Token，并能在收到 HTTP 401 后重新获取 App Token。
- 客户端登录成功后能看到聊天室列表或直接进入指定房间。
- 进房后 1 秒内显示麦位图（说明 KV 全量拉取成功）。
- 客户端发送聊天室消息后，另一台设备能在 2 秒内接收并显示该消息。
- 观众入会后没有回声（说明没有意外开启音频采集）。
- 终止 App 进程后重新进入房间，麦位图与房间状态与退出前一致，状态由 KV 恢复，未使用残留的本地状态。

## 开发与集成

按以下模块顺序集成：方案选型 → 账号鉴权 → IM 接入 → 聊天线 → 语聊线 → 麦位线 → 房间服务 → 推送 → 质量与上线检查。

### 集成顺序

![语聊房集成顺序：账号鉴权、IM 接入、聊天线、语聊线与麦位线](/images/solution/chatroom_solution/integration_sequence.png)

接入顺序：**IM 登录 → 同步麦位 KV → 占麦成功 → 切换为主播并发布音频**。未经过 KV 仲裁直接发布音频，可能导致多个用户占用同一麦位。

### 实施路线：主流程

选型对比详见 [方案选型：为什么是聊天室 + KV 麦位 + RTC](#方案选型为什么是聊天室-kv-麦位-rtc)。本方案的主流程为：**服务端建房（聊天室 + 频道名）→ 客户端加入聊天室 → 以观众角色进入 RTC 频道 → 上麦时切换为主播角色**。采用本方案需同时满足以下四项条件：

- 具有观众角色，观众仅收听音频，不发布音频。
- 麦位数固定，需要锁麦/禁麦/换麦/抱麦。
- 需要弹幕、礼物、公告、榜单。
- 需要房主 + 管理员的层级管控。

:::tip
**适用范围：** 对于所有用户均可平等发言、没有观众角色和麦位的业务，可使用 IM 群组 + RTC 频道，无需引入麦位状态机。采用本文方案时，不应额外维护一套群组成员状态，以免同一房间出现两个发言状态来源。
:::

### 账号与鉴权

#### 用户体系与 Token 换发

IM 账号与业务账号使用相同的用户 ID：`userId` 直接使用业务系统中的用户 ID，以避免二次映射。登录流程如下：

1. 业务登录成功 → 服务端确认/注册 IM 用户（`POST /users`，数组报文）。
2. 服务端用 App Token 换发该用户的 User Token（`POST /token`，`grant_type=inherit`）。
3. 客户端使用 `userId + userToken` 调用 `loginWithToken`，不传入密码。

Token 失效后，必须由 **服务端换发新 Token，再由客户端 SDK 重新连接并登录**。客户端不得自行生成 App Token，也不得在安装包中包含 `Client Secret`。

#### RTC Token

RTC 身份必须能够与 IM 身份对应。建议将 IM 用户 ID 稳定映射为数字类型的 `uid`，例如使用用户 ID 的哈希或业务自增 ID，并将映射关系持久化保存，用于 [与 RTC 在线状态对账：处理僵尸麦与鬼麦](#与-rtc-在线状态对账处理僵尸麦与鬼麦)。

:::tip
本文不展开 RTC Token 生成器的具体函数签名；该部分未纳入文末记录的接口核对范围，应以官方 SDK 文档与示例工程为准。实现要求为：**RTC Token 仅在服务端签发；频道名与 `uid` 由服务端确定，客户端原样使用；Token 有效期应覆盖单次会话**。
:::

#### 生产环境要求

| 示例实现方式 | 生产要求 |
| --- | --- |
| App Token 存进程内变量 | 放 Redis，多实例共享，带过期与刷新锁 |
| 手工拼 JSON | 用 Jackson/Gson，避免注入与转义问题 |
| `userStore` 将密码保存在内存中 | 存业务库，密码不落 IM 侧明文 |
| 未限制请求频率 | 登录接口限流，注册仅首次调用 |
| Token 有效期固定为 3600 | 按会话时长与安全策略配置 |

### 客户端 IM 集成

各客户端平台的初始化与登录接口不同，**应使用对应平台的代码**：Android 使用 `EMClient`，iOS 使用 `EMClient.shared()`，Web 使用 `WebIM.connection`，HarmonyOS 使用 `ChatClient`。

::: tabs#code

@tab Android

```kotlin
val options = EMOptions().apply {
    appKey = "YOUR_APP_KEY"
    // 消息与附件相关开关按业务配置
}
EMClient.getInstance().init(applicationContext, options)

EMClient.getInstance().loginWithToken(userId, userToken, object : EMCallBack {
    override fun onSuccess() { /* 切主线程后进房 */ }
    override fun onError(code: Int, error: String) { /* 失败提示 + 重试策略 */ }
})
```

@tab iOS

```swift
// App 启动时初始化一次
let options = EMOptions(appkey: "YOUR_APP_KEY")
options.apnsCertName = nil
EMClient.shared().initializeSDK(with: options)

// 用户登录：参数标签以 SDK 头文件为准
EMClient.shared().login(withUsername: userId, token: userToken) { username, error in
    if let error = error {
        print("login failed: \(error.code) \(error.errorDescription ?? "")")
    } else {
        enterHall()
    }
}
```

@tab Web

```javascript
WebIM.conn = new WebIM.connection({ appKey: "YOUR_APP_KEY", isHttpDNS: true });
await WebIM.conn.open({ user: userId, accessToken: userToken });
```

@tab HarmonyOS

```typescript
import { ChatClient, ChatOptions } from '@easemob/chatsdk';

let options = new ChatOptions({ appKey: "YOUR_APP_KEY" });
ChatClient.getInstance().init(context, options);

ChatClient.getInstance().loginWithToken(userId, userToken)
  .then(() => { /* 进房 */ })
  .catch((e: ChatError) => { /* 失败处理 */ });
```

:::

:::tip
**登录后的操作：** Android 需调用 `loadAllConversations()` 与 `loadAllGroups()`，否则主页面可能显示空会话列表。登录后的 SDK 业务操作必须在登录成功后发起。
:::

### 聊天线：聊天室消息与互动

#### 房间生命周期与成员事件

房间由服务端创建与销毁，客户端负责加入、退出和处理相关事件。**普通成员离线超过 2 分钟会自动退出聊天室**；房主与管理员默认在聊天室白名单中，不受此限制。因此，判断用户是否仍在房间内，应依据成员事件与 KV 状态，不能仅依赖客户端本地成员列表。

::: tabs#code

@tab Android

```kotlin
// 加入聊天室（可携带扩展信息、可指定是否退出其他房间）
EMClient.getInstance().chatroomManager()
    .joinChatRoom(roomId, object : EMValueCallBack<EMChatRoom> {
        override fun onSuccess(room: EMChatRoom) { fetchAllSeats(roomId) }
        override fun onError(code: Int, error: String) { /* 提示重试 */ }
    })

// 监听成员与属性事件
EMClient.getInstance().chatroomManager()
    .addChatRoomChangeListener(object : EMChatRoomChangeListener {
        override fun onMemberJoined(roomId: String, participant: String) { renderSeatList() }
        override fun onMemberExited(roomId: String, roomName: String, participant: String) { renderSeatList() }
        override fun onRemovedFromChatRoom(reason: Int, roomId: String, roomName: String, participant: String?) {
            leaveRoom(roomId, "removed_$reason")   // 被踢 / 被加入黑名单
        }
        override fun onChatRoomDestroyed(roomId: String, roomName: String) {
            leaveRoom(roomId, "room_destroyed")    // 房间被解散
        }
        override fun onAttributesUpdate(roomId: String, attributes: Map<String, String>, from: String) {
            applySeatPatch(attributes)
        }
        override fun onAttributesRemoved(roomId: String, removedKeys: List<String>, from: String) {
            clearSeats(removedKeys)
        }
    })

// 退房：先停发流，再离开聊天室；麦位由 autoDelete 自动释放
EMClient.getInstance().chatroomManager().leaveChatRoom(roomId)
```

@tab iOS

```swift
EMClient.shared().roomManager?.joinChatroom(roomId, ext: nil, leaveOtherRooms: true) { room, error in
    if let error = error { return showToast("进房失败 \(error.code)") }
    self.fetchAllSeats(roomId)
}

// 实现 EMChatroomManagerDelegate 并 addDelegate
EMClient.shared().roomManager?.add(self, delegateQueue: nil)
// 成员进出：userDidJoinChatroom / userDidLeaveChatroom
// 属性变更：chatroomAttributesDidUpdated / chatroomAttributesDidRemoved
// 自己被移出或被解散：didDismissFromChatroom 内做退房收尾

// 退房：先停发流，再离开聊天室
EMClient.shared().roomManager?.leaveChatroom(roomId, completion: nil)
```

@tab Web

```javascript
await WebIM.conn.joinChatRoom({ roomId });
// 属性事件不携带完整键值；收到事件后全量获取属性，避免依赖官方文档未说明的字段
const syncSeats = () =>
  WebIM.conn.getChatRoomAttributes({ chatRoomId: roomId }).then(renderSeats);

WebIM.conn.addEventHandler("CHATROOM", {
  onChatroomEvent: (e) => {
    if (e.operation === "memberPresence") renderMemberCount(e.memberCount);
    if (e.operation === "memberAbsence") renderMemberCount(e.memberCount);
    if (e.operation === "removeMember") leaveRoom("removed");
    if (e.operation === "updateChatRoomAttributes") syncSeats();
    if (e.operation === "removeChatRoomAttributes") syncSeats();
    if (e.operation === "destroy") leaveRoom("room_destroyed");
  },
});

// 退房：先停轨道/切观众，再离开聊天室
await WebIM.conn.leaveChatRoom({ roomId });
```

@tab HarmonyOS

```typescript
ChatClient.getInstance().chatroomManager()?.joinChatroom(roomId)
  .then((room) => { fetchAllSeats(roomId); })
  .catch((e: ChatError) => { /* 失败处理 */ });

// 实现 ChatroomListener：成员进出 onMemberJoined / onMemberExited，被移出 onRemovedFromChatroom
// 属性变更回调：onAttributesUpdate / onAttributesRemoved
ChatClient.getInstance().chatroomManager()?.addListener(chatroomListener);

// 退房：先停发流，再离开聊天室
ChatClient.getInstance().chatroomManager()?.leaveChatroom(roomId);
```

:::

:::tip
**HarmonyOS 属性回调验证：** 官方 `room_attributes` 与 `room_manage` 文档对 `onAttributesUpdate`/`onAttributesRemoved` 所属监听列表的说明不同，实际行为可能随 SDK 版本变化。上线前必须在真机验证。若无法收到回调，应使用“CMD/自定义消息通知 → 收到通知后全量获取 KV”，并每 30 秒对账，避免仅依赖属性回调。
:::

聊天室与 RTC 使用独立连接，退房时需要分别退出聊天室和 RTC 频道。RTC 端先退出频道，再销毁引擎；销毁后的引擎实例不可复用：

::: tabs#code

@tab Android

```kotlin
// 退房：先离开 RTC 频道，再销毁引擎（destroy 为同步调用，建议放到后台线程）
rtc.leaveChannel()
RtcEngine.destroy()          // 之后所有方法和回调都不可用，需要时重新 RtcEngine.create
```

@tab iOS

```swift
// 退房：离开频道后销毁引擎；再次使用需重新 sharedEngine
rtcKit.leaveChannel(nil)
AgoraRtcEngineKit.destroy()
```

@tab Web

```javascript
// 退房：先停并关闭本地轨道，再离开频道
micTrack?.stop();
micTrack?.close();
await rtcClient.leave();
```

@tab HarmonyOS

```typescript
// 退房：离开频道后销毁引擎，销毁后不可复用
rtcEngine.leaveChannel();
RtcEngine.destroy();
```

:::

#### 消息类型与礼物卡片

弹幕使用文本消息，礼物及其他互动功能使用 **自定义消息**，其中 `event` 标识动作，`params` 携带业务字段。**消息用于展示互动结果，资金记账与余额处理仅由服务端执行**。麦位动作使用 **透传消息（CMD）** 通知接收方执行操作，不展示给用户，也不保存到本地数据库；字段详见 [信令表](#信令表)。

| 用途 | 消息类型 | 关键字段 | 说明 |
| --- | --- | --- | --- |
| 弹幕、欢迎语 | 文本 | `msg`、`ext.role` | 高频，注意 20 条/秒上限 |
| 表情、贴纸 | 文本/图片 | `ext.stickerId` | 建议用 `ext` 传表情 ID，不传输图片数据 |
| 礼物动效 | 自定义 | `customEvent="gift"`、`customExts{giftId,num,sender}` | 客户端收到消息后播放动画，服务端单独记账 |
| 系统提示 | 自定义 | `customEvent="room_notice"` | 上下麦、成员管理操作、房间变更 |
| 麦位信令 | 透传（CMD） | `action="seat_apply"` 等 | 见 [信令表](#信令表)，不保存到本地数据库、不支持撤回，仅点对点/房主处理 |

::: tabs#code

@tab Android

```kotlin
// 文本消息
val msg = EMMessage.createTextSendMessage(content, roomId)
msg.setChatType(EMMessage.ChatType.ChatRoom)
msg.setPriority(EMChatRoomMessagePriority.PriorityNormal)
EMClient.getInstance().chatManager().sendMessage(msg)

// 自定义礼物消息
val msg = EMMessage.createSendMessage(EMMessage.Type.CUSTOM)
val body = EMCustomMessageBody("gift").apply {
    params = mapOf("giftId" to "rose", "num" to "1", "sender" to myUserId)
}
msg.addBody(body)
msg.setTo(roomId)
msg.setChatType(EMMessage.ChatType.ChatRoom)
msg.setPriority(EMChatRoomMessagePriority.PriorityHigh)  // 礼物别被丢弃
EMClient.getInstance().chatManager().sendMessage(msg)
```

@tab iOS

```swift
// 文本消息（聊天室）
let body = EMTextMessageBody(text: content)
let message = EMChatMessage(conversationID: roomId, body: body, ext: ["role": "audience"])
message.chatType = EMChatTypeChatRoom
EMClient.shared().chatManager?.sendMessage(message, progress: nil, completion: nil)

// 自定义礼物消息
let giftBody = EMCustomMessageBody(event: "gift", customExt: ["giftId": "rose", "num": "1"])
let gift = EMChatMessage(conversationID: roomId, body: giftBody, ext: nil)
gift.chatType = EMChatTypeChatRoom
gift.priority = .high                                    // 礼物别被丢弃
EMClient.shared().chatManager?.sendMessage(gift, progress: nil, completion: nil)
```

@tab Web

```javascript
// 文本
const txt = WebIM.message.create({
  type: "txt", msg: "欢迎", to: roomId, chatType: "chatRoom",
  priority: "normal",
});
await WebIM.conn.send(txt);

// 自定义礼物：customExts 必须是 object，ext 必须传（可传空对象）
const gift = WebIM.message.create({
  type: "custom", to: roomId, chatType: "chatRoom",
  customEvent: "gift", customExts: { giftId: "rose", num: 1 },
  ext: {}, priority: "high",
});
await WebIM.conn.send(gift);
```

@tab HarmonyOS

```typescript
// 文本消息
let message = ChatMessage.createTextSendMessage(roomId, content);
message?.setChatType(ChatType.ChatRoom);
ChatClient.getInstance().chatManager()?.sendMessage(message);

// 自定义礼物消息
let body = new CustomMessageBody("gift");
body.setParams(new Map<string, string>([["giftId", "rose"], ["num", "1"]]));
let giftMsg = ChatMessage.createSendMessage(roomId, body, ChatType.ChatRoom);
giftMsg.setPriority(ChatroomMessagePriority.PriorityHigh);   // 礼物别被丢弃
ChatClient.getInstance().chatManager()?.sendMessage(giftMsg);
```

:::

#### 消息洪峰与优先级

单个聊天室 **每秒消息数超过 20 条时会触发丢弃策略**：先丢弃低优先级消息，再按发送时间丢弃较晚发送的消息。高并发房间应区分消息优先级，以降低礼物、公告和麦位动作消息被丢弃的概率。

- 弹幕、普通聊天：普通优先级。
- 礼物、房主公告、系统提示：高优先级。
- 麦位控制（申请、批准、邀请、抱麦、踢麦）：高优先级，避免在集中进房时排在弹幕消息之后。
- 统计、埋点类旁路消息：低优先级，允许丢弃。

:::tip
**投递可靠性：** 高优先级只能降低消息被丢弃的概率，不保证消息必达。送礼、上麦等重要操作必须以服务端处理结果为准，不能仅根据消息送达判断成功。
:::

#### 房间秩序：禁言、踢出、黑名单

禁言、移除成员、加入黑名单、添加管理员、更新公告和解散房间等管理操作均由服务端调用 REST 接口完成，客户端负责提交请求与刷新界面。

| 动作 | 方法 | 关键参数/说明 |
| --- | --- | --- |
| 禁言成员（支持批量） | `POST /chatrooms/{chatroom_id}/mute` | `mute_duration` 毫秒；`0` 解除禁言，`-1` 永久禁言 |
| 移除单个成员 | `DELETE /chatrooms/{chatroom_id}/users/{username}` | 被移除者收到“被移出”事件（Android `onRemovedFromChatRoom`、iOS `didDismissFromChatroom`、Web `removeMember`、鸿蒙 `onRemovedFromChatroom`） |
| 加入黑名单 | `POST /chatrooms/{chatroom_id}/blocks/users/{username}` | 黑名单成员无法再加入该房间 |
| 添加管理员 | `POST /chatrooms/{chatroom_id}/admin` | 房主+管理员最多 100 人 |
| 更新公告 | `POST /chatrooms/{chatroom_id}/announcement` | 公告上限 512 字符 |
| 解散房间 | `DELETE /chatrooms/{chatroom_id}` | App Token 调用，接口本身不校验房主身份，业务侧自行校验 |

:::tip
**管理操作的作用范围：** IM 禁言仅限制消息发送，不限制 RTC 音频发布。需要停止用户发言时，必须同时将用户移下麦位或在 RTC 端静音。移除成员后，该用户仍可重新加入房间；如需禁止再次加入，必须同时将其加入黑名单。产品文案应明确这些区别。
:::

### 语聊线：RTC 音频频道与上下麦

:::tip
**SDK 与凭证来源：** RTC SDK 从声网官网下载，并按声网官方文档集成；`App ID` 与 Token 鉴权密钥在环信控制台开通实时音视频后获取。SDK、API 与示例以声网文档为准，账号、服务开通及用量通过环信管理。
:::

#### 频道模型与角色

全房间共用一个频道，频道名由服务端生成并下发（如 `room_{chatroomId}`）。角色只有两种：

- **观众（audience）**：只订阅音频，不发布。进房默认角色，必须显式设置。
- **主播（broadcaster）**：发布自己的音频，房间内其他人自动订阅。

上麦通过 **角色切换** 实现，无需重新加入 RTC 频道。原生端切换为主播角色时会自动开始发布音频，因此应先调用 `muteLocalAudioStream(true)`，再切换角色，以避免切换期间意外发布声音；下麦顺序见下文。Web 端观众未发布本地轨道，上麦流程为“创建麦克风轨道 → 切换为 `host` → `publish`”。Web 静音使用轨道级接口 `micTrack.setMuted(true)`，不存在 `muteLocalAudioTrack` 这类客户端级接口。

::: tabs#code

@tab Android

```kotlin
// 观众入会（只听）：v4 用 ChannelMediaOptions 指定角色
rtc.setChannelProfile(Constants.CHANNEL_PROFILE_LIVE_BROADCASTING)
rtc.joinChannel(rtcToken, channelName, uid, ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_AUDIENCE
})

// 上麦：先静音，再切主播并发流
rtc.muteLocalAudioStream(true)
rtc.updateChannelMediaOptions(ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_BROADCASTER
    publishMicrophoneTrack = true
})
rtc.muteLocalAudioStream(false)

// 下麦：先停发流，再切回观众
rtc.updateChannelMediaOptions(ChannelMediaOptions().apply {
    clientRoleType = Constants.CLIENT_ROLE_AUDIENCE
    publishMicrophoneTrack = false
})
```

@tab iOS

```swift
// 观众入会
rtcKit.setChannelProfile(.liveBroadcasting)
let joinOptions = AgoraRtcChannelMediaOptions()
joinOptions.clientRoleType = .audience
rtcKit.joinChannel(byToken: rtcToken, channelId: channelName, uid: uid, mediaOptions: joinOptions)

// 上麦 / 下麦：用媒体选项同时切角色与发流，先静音再切
rtcKit.muteLocalAudioStream(true)
let onMicOptions = AgoraRtcChannelMediaOptions()
onMicOptions.clientRoleType = .broadcaster
onMicOptions.publishMicrophoneTrack = true
rtcKit.updateChannelMediaOptions(onMicOptions)
rtcKit.muteLocalAudioStream(false)

// 下麦：先停发流，再切回观众
let offMicOptions = AgoraRtcChannelMediaOptions()
offMicOptions.clientRoleType = .audience
offMicOptions.publishMicrophoneTrack = false
rtcKit.updateChannelMediaOptions(offMicOptions)
```

@tab Web

```javascript
// 观众入会：不创建、不发布任何轨道
await rtcClient.setClientRole("audience");
await rtcClient.join(appId, channelName, rtcToken, uid);

// 上麦：先创建麦克风轨道，再切 host 并 publish
const micTrack = await AgoraRTC.createMicrophoneAudioTrack();
await rtcClient.setClientRole("host");
await rtcClient.publish([micTrack]);
// publish resolve 表示本地已开始发流；再等 KV 回调把 UI 置为“在麦”
// 静音是轨道级操作：await micTrack.setMuted(true)

// 下麦：先取消发布并销毁本地轨道，再切回观众
await rtcClient.unpublish([micTrack]);
micTrack.stop();
micTrack.close();
await rtcClient.setClientRole("audience");
```

@tab HarmonyOS

```typescript
// RTC 客户端示例：接口以官方 SDK 文档与示例工程为准
rtcEngine.setChannelProfile(Constants.ChannelProfile.LIVE_BROADCASTING);
const options = new ChannelMediaOptions();
options.clientRoleType = Constants.ClientRole.AUDIENCE;
rtcEngine.joinChannelWithOptions(rtcToken, channelName, uid, options);

// 上麦：切主播并发流
const onMicOptions = new ChannelMediaOptions();
onMicOptions.clientRoleType = Constants.ClientRole.BROADCASTER;
onMicOptions.publishMicrophoneTrack = true;
rtcEngine.updateChannelMediaOptions(onMicOptions);

// 上麦成功确认：回调注册在初始化时的 rtcHandler 中
// onClientRoleChanged(oldRole, newRole)：newRole === Constants.ClientRole.BROADCASTER
// onAudioPublishStateChanged(channel, oldState, newState, elapsed)：
//   newState === Constants.StreamPublishState.PUBLISHED 才算真正发流成功

// 下麦：先停发流，再切回观众
const offMicOptions = new ChannelMediaOptions();
offMicOptions.clientRoleType = Constants.ClientRole.AUDIENCE;
offMicOptions.publishMicrophoneTrack = false;
rtcEngine.updateChannelMediaOptions(offMicOptions);
```

:::

**下麦流程：** 先停止发布音频（原生端设置 `publishMicrophoneTrack=false`；Web 端调用 `unpublish` 后销毁本地轨道），再切换为观众，最后向服务端发送 `seat_leave`（详见 [信令表](#信令表)）以释放 `seat_n`。单独静音不等于下麦。用户断网或进程被终止时，KV 的 `autoDelete` 在用户离开聊天室时执行自动清理，因此服务端不能仅依赖客户端发送 `seat_leave`。

官方参考：[Android API 概览](https://docs.shengwang.cn/api-reference/rtc/android/rtc-api-overview)、[iOS API 概览](https://docs.shengwang.cn/api-reference/rtc/ios/rtc-api-overview)、[HarmonyOS API 概览](https://docs.shengwang.cn/api-reference/rtc/harmonyos/rtc-api-overview)、[Web API 参考入口](https://docs.shengwang.cn/api-reference/api)；`updateChannelMediaOptions` 与 `setClientRole` 均在“频道相关”分组。

:::tip
**一致性要求：** ① `uid` 必须为服务端维护的稳定数字映射，不得在每次连接时随机生成；② 同一房间的客户端必须使用由服务端统一下发的频道名；③ 角色切换必须具有幂等控制和超时处理，切换失败时需回滚 UI 状态，避免麦位显示为“在麦”但实际未发布音频。
:::

#### 音频参数与首帧体验

语聊房仅需音频能力，优先使用纯音频 SDK 以减小安装包体积。配置音频参数时，应先保障语音清晰可辨，再优化音质：

| 场景 | 建议 | 说明 |
| --- | --- | --- |
| 普通语聊 | 单声道、16kHz 及以上采样率、语音场景 | 兼顾清晰度与带宽 |
| 音乐/电台房 | 立体声、更高采样率、音乐场景 | 需要播放背景音乐时切换 |
| 弱网 | 降低码率、开启弱网对抗 | 优先保障音频连续性，再考虑音质 |
| 进场体验 | 先渲染麦位图再出首帧音频 | 先显示麦位信息，避免音频播放时麦位图仍为空白 |

::: tabs#code

@tab Android

```kotlin
// 默认语聊场景：频繁上下麦/静音时音量更稳；电台房再切 GAME_STREAMING
rtc.setAudioScenario(Constants.AUDIO_SCENARIO_CHATROOM)
rtc.enableAudioVolumeIndication(200, 3, true)   // 200ms；官方建议 >100ms，驱动麦位波纹
// 音乐/电台房改用：rtc.setAudioScenario(Constants.AUDIO_SCENARIO_GAME_STREAMING)
```

@tab iOS

```swift
// 默认语聊场景；电台房再切 .gameStreaming
rtcKit.setAudioScenario(.chatRoom)
rtcKit.enableAudioVolumeIndication(200, smooth: 3, reportVad: true)   // 官方建议 >100ms
```

@tab Web

```javascript
// Web 端音频编码由客户端配置与浏览器采集参数决定；音量回调驱动麦位波纹
rtcClient.enableAudioVolumeIndicator();
rtcClient.on("volume-indicator", (volumes) => renderVolume(volumes));
```

@tab HarmonyOS

```typescript
// RTC 客户端示例：接口以官方 SDK 文档与示例工程为准
rtcEngine.setAudioScenario(Constants.AudioScenarioType.CHATROOM);
rtcEngine.enableAudioVolumeIndication(200, 3, true);   // 官方建议 >100ms
```

:::

官方参考：iOS 音量回调的完整 Swift 签名为 `enableAudioVolumeIndication(_:smooth:reportVad:)`，详见 [音频基础功能](https://docs.shengwang.cn/api-reference/rtc/ios/audio/audio-basic)；Android、HarmonyOS 的对应接口详见各自 [API 概览](https://docs.shengwang.cn/api-reference/rtc/android/rtc-api-overview)“音频基础功能”；Web 端音量回调与静音兼容建议详见 [浏览器兼容性](https://docs.shengwang.cn/realtime-media/rtc/reference/browser-compatibility)。`interval` 须大于 10ms，官方建议大于 100ms，本文统一取 200ms；音频场景 Android 为 `AUDIO_SCENARIO_CHATROOM`、iOS 为 `.chatRoom`、HarmonyOS 为 `Constants.AudioScenarioType.CHATROOM`，音乐/电台房再切 `GAME_STREAMING`。

#### 上下麦流程与失败处理

上麦流程涉及业务服务端、IM 麦位 KV 和 RTC 音频频道。任一步骤失败时，客户端均应恢复为观众状态：

1. **仲裁**：服务端检查麦位空闲、用户未被禁麦、房间允许上麦，写 KV 占用。
2. **切角色**：客户端以主播角色发布音频；失败则回滚角色并通知服务端释放 KV。
3. **确认**：客户端收到 KV 变更回调后，还需确认 RTC 已切换为主播并成功发布音频。原生端通过 `onClientRoleChanged` 确认角色切换，通过 `onAudioPublishStateChanged(channel, oldState, newState, elapseSinceLastState)` 确认发布状态为 `newState == Constants.PUB_STATE_PUBLISHED`；HarmonyOS 的发布状态值为 `Constants.StreamPublishState.PUBLISHED`，Web 端通过 `publish()` 返回的 Promise 成功完成确认音频发布。满足上述条件后，客户端才将 UI 置为“在麦”。观众已在 RTC 频道中，角色切换不会再次触发 `onJoinChannelSuccess`，因此不能以该回调作为上麦成功信号。

| 失败点 | 表现 | 处置 |
| --- | --- | --- |
| 麦位已被占 | 服务端返回占麦失败 | 提示“麦位已被占用”，刷新麦位图 |
| 被禁麦 | 服务端拒绝 | 提示禁麦剩余时长 |
| RTC 发布失败 | 角色是主播但无音频 | 5 秒超时回滚为观众，服务端释放麦位 |
| 网络断开 | 断线重连 | 重连成功后重新获取 KV 并核对状态，不一致则退出 RTC 频道后重新加入 |

申请上麦成功与 RTC 发布失败回滚的流程如下。释放麦位的回滚请求必须携带与本次占麦请求关联的 `reqId`。其中，A 为本次占麦用户。服务端执行 CAS 校验，确认 `seat_n.uid == A` 且 `reqId` 匹配后，才删除对应 KV，以避免误删已分配给其他用户的麦位：

![申请上麦时序：服务端仲裁、写入 KV、发布音频、成功确认、失败回滚与异常回收](/images/solution/chatroom_solution/mic_application.png)

官方参考：`setClientRole` 的回调行为见 [频道相关](https://docs.shengwang.cn/api-reference/rtc/android/channel)——本地切角色成功触发 `onClientRoleChanged`，失败触发 `onClientRoleChangeFailed`；音频发布状态见 [发布和订阅](https://docs.shengwang.cn/api-reference/rtc/android/publishnsubscribe)。各端回调名以对应平台的 API 概览为准。

#### 背景音乐、音效与音频路由

背景音乐和音效会影响房间内的音频收听内容，应为房主提供相应控制开关：

- **播放背景音乐**：房主端播放的背景音乐可由其他房间成员收听。若仅需发布背景音乐，应将房主端的采集音量设为 0，以停止发布房主语音。
- **分别控制背景音乐与人声**：仅发布背景音乐时，房主端将采集音量设为 0；若某个客户端不希望收听指定用户的语音，则将该用户在本地的播放音量设为 0。
- **音效**：鼓掌、入场等短音效通过短音效通道播放，避免与背景音乐争用资源。
- **第三方播放器共存**：接入第三方播放器时，入会前调用 `setParameters("{\"che.audio.keep.audiosession\":true}")`，避免相互打断；需要与其他 App 音频共存时用 `setParameters("{\"che.audio.mix_with_others\":true}")`。
- **音频路由**：Android 切后台或插入耳机时路由会变，需监听路由变化并恢复外放/听筒状态。

::: tabs#code

@tab Android

```kotlin
// RTC 集成示例：方法名与参数以官方 SDK 文档与示例工程为准
// 与第三方播放器共存：入会前设置，以避免音频中断
rtc.setParameters("{\"che.audio.keep.audiosession\":true}")
// 房主放歌：其他人能听到背景音乐（v4 签名：filePath, loopback, cycle, startPos）
rtc.startAudioMixing(musicPath, false, 0, 0)
// 仅发布背景音乐，不发布本地麦克风采集的语音
rtc.adjustRecordingSignalVolume(0)

// 停止在本地播放指定用户的语音
rtc.adjustUserPlaybackSignalVolume(targetUid, 0)
```

@tab iOS

```swift
// RTC 集成示例：方法名与参数以官方 SDK 文档与示例工程为准
rtcKit.startAudioMixing(musicPath, loopback: false, cycle: 0, startPos: 0)
rtcKit.adjustRecordingSignalVolume(0)
rtcKit.adjustUserPlaybackSignalVolume(targetUid, volume: 0)
```

@tab Web

```javascript
// RTC 集成示例：Web 端用 BufferSourceAudioTrack 播放，并单独 publish
const musicTrack = await AgoraRTC.createBufferSourceAudioTrack({ source: musicUrl });
musicTrack.startProcessAudioBuffer();
await rtcClient.publish([musicTrack]);
```

@tab HarmonyOS

```typescript
// RTC 客户端示例：接口以官方 SDK 文档与示例工程为准
rtcEngine.startAudioMixing(musicPath, false, 0, 0);
rtcEngine.adjustRecordingSignalVolume(0);
```

:::

官方参考：[播放音效或音乐文件（四端集成指南）](https://docs.shengwang.cn/realtime-media/rtc/build/audio/audio-effect-mixing)；`startAudioMixing` 参数按端区分——Android/HarmonyOS 为 `(filePath, loopback, cycle, startPos)`，iOS 为 `(_:loopback:cycle:startPos:)`。注意：S11 合规页面仍残留带 `replace:` 的旧签名，以 [iOS API 参考](https://docs.shengwang.cn/api-reference/rtc/ios/play/audio-mixing) 为准。

:::tip
**音量控制：** 背景音乐与语音共用音频链路，叠加后的音量受同一上限约束。仅播放背景音乐时，可将采集音量设为 0，再通过 `adjustPlaybackSignalVolume` 调整总播放音量，以降低多处音量调节造成失真的风险。
:::

### 麦位线：KV 状态与信令

麦位管理必须保证状态一致性。**聊天室自定义属性 KV 是麦位状态的唯一权威来源，消息仅传递动作请求。** 房间状态写入 IM 聊天室自定义属性 KV，动作请求使用 IM 聊天室透传消息（CMD），无需另建信令通道。

#### 麦位数据模型

每个麦位使用一个 KV 键，值为 JSON。1 个房主麦位、8 个嘉宾麦位、8 个锁麦键和 1 个房间策略键合计 18 个属性，低于单房间 100 个属性的上限。

| Key | 示例 value | 归属 | 说明 |
| --- | --- | --- | --- |
| `seat_0` | `{"uid":"u_1001","role":"host","state":"on_mic","at":1732000000,"ver":3,"reqId":"r_9f2c"}` | 占麦者 | 0 号房主麦 |
| `seat_1`…`seat_8` | `{"uid":"u_2002","role":"guest","state":"muted","at":1732000010,"ver":7,"reqId":"r_a1b8"}` | 占麦者 | 嘉宾麦，空位不写 key |
| `seat_lock_1`…`seat_lock_8` | `{"locked":true,"by":"u_1001"}` | 房主/管理员 | 锁麦后可被房主抱麦，观众不能自助上麦 |
| `seat_mode` | `{"maxGuest":8,"applyEnabled":true,"ver":12}` | 房主 | 房间级麦位策略 |

`ver` 为单调递增的版本号，写入时用于与旧版本比较；`reqId` 标识本次占麦请求。释放 KV 时，必须同时匹配 `uid` 与 `reqId` 才允许删除，以防止用户 A 的旧请求误删已分配给用户 B 的麦位。

约束来自官方限制，直接决定字段设计：

| 约束 | 数值 | 对设计的影响 |
| --- | --- | --- |
| 单房间自定义属性数量 | 最多 100 个 | 一麦一键可行，不要为每个麦位拆多个 key |
| key 长度 | ≤ 128 字符 | 使用简短的键名，不在键名中保存 JSON |
| value 长度 | ≤ 4096 字符 | 麦位 value 仅保存必要字段，头像和昵称由客户端另行补充 |
| 单次设置属性数量 | 10 个 | 批量初始化麦位要分 2 次调用 |
| 属性设置频率 | 100 次/秒/App Key | 所有房间共用该额度，麦位变更按 200ms 窗口合并 |

:::tip
**自动删除属性的条件：** 客户端设置属性时，`autoDelete` 决定 **属性设置者退出聊天室时，是否自动删除该属性**。因此，麦位属性的设置者必须为占麦用户。普通成员离线超过 2 分钟被自动移出聊天室时，其麦位属性会随之删除，无需为这一情形单独执行清理任务。
:::

#### 信令表

麦位动作使用透传消息（CMD），通过 `action` 区分动作类型；处理结果由服务端写入 KV 并广播。CMD 应使用 **定向消息**，仅发送给需要处理该请求的接收方，每条消息最多 20 个接收人，不应向全房间广播动作请求。`action` 仅保存动作名称，`seat`、`uid`、`reqId`、`targetUid` 等业务字段保存到消息扩展字段中（Android `setAttribute`、iOS `ext`、Web `ext`、HarmonyOS `setExt`）。

| 信令 | action | 方向 | 关键字段 | 处理方 | 处理结果 |
| --- | --- | --- | --- | --- | --- |
| 申请上麦 | `seat_apply` | 观众 → 房主/管理员 | `seat`（期望麦位，可空）、`uid`、`reqId` | 房主/服务端 | 通过：写 `seat_n`；拒绝：返回拒绝提示 |
| 邀请上麦 | `seat_invite` | 房主 → 观众 | `seat`、`uid`、`reqId`、`ttl` | 被邀请者 | 接受后返回 `seat_accept` |
| 接受邀请 | `seat_accept` | 观众 → 服务端 | `seat`、`uid`、`reqId` | 服务端 | 校验后写 KV |
| 主动下麦 | `seat_leave` | 占麦者 → 服务端 | `seat`、`uid`、`reqId` | 服务端 | 按 `uid + reqId` CAS 删除该 key，或 autoDelete 自动释放 |
| 房主抱麦 | `seat_pull` | 房主 → 服务端 | `seat`、`targetUid`、`reqId` | 服务端 | 以 `targetUid` 为设置者强制写 KV |
| 踢下麦 | `seat_kick` | 房主 → 服务端 | `seat`、`targetUid`、`reason` | 服务端 | 删除 KV，并通知被移下麦位的用户停止音频采集 |
| 锁麦/解锁 | `seat_lock` | 房主 → 服务端 | `seat`、`locked` | 服务端 | 写 `seat_lock_n` |

业务服务端将上麦与下麦分别封装为内部接口：`POST /seat/assign` 用于申请通过、接受邀请和抱麦，`POST /seat/release` 用于主动下麦和踢麦，两者均接收 `uid`、`seat`、`reqId`。这两个接口为业务自定义接口，由业务服务端实现，并在内部调用环信 REST 接口写入或删除 KV。`assign` 将 `uid` 作为 `username`，抱麦时使用带 `/forced` 后缀的接口；`release` 先校验 `uid + reqId`，通过 CAS 校验后再删除 KV。

::: tabs#code

@tab Android

```kotlin
// 发送：定向给房主（最多 20 人）；action 只放动作名，业务字段放扩展字段
val cmd = EMMessage.createSendMessage(EMMessage.Type.CMD)
cmd.to = roomId
cmd.chatType = EMMessage.ChatType.ChatRoom
cmd.setBody(EMCmdMessageBody("seat_apply"))
cmd.setReceiverList(listOf(hostUid))
cmd.setAttribute("seat", seatIndex)
cmd.setAttribute("uid", myUid)
cmd.setAttribute("reqId", reqId)
cmd.setPriority(EMChatRoomMessagePriority.PriorityHigh)   // 麦位信令高优先级
EMClient.getInstance().chatManager().sendMessage(cmd)

// 接收：只处理 CMD，按 action 分发；字段从扩展字段取
override fun onMessageReceived(messages: MutableList<EMMessage>) {
    messages.filter { it.type == EMMessage.Type.CMD }.forEach { msg ->
        val action = (msg.body as EMCmdMessageBody).action
        val seat = msg.getStringAttribute("seat")?.toIntOrNull() ?: -1
        val reqId = msg.getStringAttribute("reqId")
        if (action == "seat_apply") enqueueApply(msg.from, seat, reqId)
    }
}
```

@tab iOS

```swift
let body = EMCmdMessageBody(action: "seat_apply")
let cmd = EMChatMessage(
    conversationID: roomId,
    body: body,
    ext: ["seat": seatIndex, "uid": myUid, "reqId": reqId]
)
cmd.chatType = .chatRoom
cmd.receiverList = [hostUid]
cmd.priority = .high
EMClient.shared().chatManager?.sendMessage(cmd, progress: nil) { _, error in
    if let error = error { retryOrToast(error) }
}

// 接收：messagesDidReceive 里按消息体类型分发
func messagesDidReceive(_ messages: [EMChatMessage]) {
    for msg in messages {
        guard let body = msg.body as? EMCmdMessageBody else { continue }
        if body.action == "seat_apply" {
            enqueueApply(from: msg.from, seat: msg.ext?["seat"] as? Int ?? -1,
                         reqId: msg.ext?["reqId"] as? String)
        }
    }
}
```

@tab Web

```javascript
const cmd = WebIM.message.create({
  type: "cmd",
  to: roomId,
  chatType: "chatRoom",
  action: "seat_apply",
  ext: { seat: seatIndex, uid: myUid, reqId },
  receiverList: [hostUid],   // 最多 20 人；不传则全房间可见
  priority: "high",          // 麦位信令高优先级
});
await WebIM.conn.send(cmd);

// 接收：onCmdMessage 里读 action 与 ext
WebIM.conn.addEventHandler("message", {
  onCmdMessage: (msg) => {
    if (msg.action === "seat_apply") {
      enqueueApply(msg.from, msg.ext?.seat, msg.ext?.reqId);
    }
  },
});
```

@tab HarmonyOS

```typescript
let cmd = ChatMessage.createSendMessage(
  roomId, new CmdMessageBody("seat_apply"), ChatType.ChatRoom
);
let ext = new Map<string, MessageExtType>();
ext.set("seat", seatIndex);
ext.set("uid", myUid);
ext.set("reqId", reqId);
cmd.setExt(ext);
cmd.setReceiverList([hostUid]);
cmd.setPriority(ChatroomMessagePriority.PriorityHigh);
ChatClient.getInstance().chatManager()?.sendMessage(cmd);

// 接收：ChatMessageListener#onMessageReceived，按消息体类型分发
onMessageReceived(messages: ChatMessage[]): void {
  for (const msg of messages) {
    const body = msg.getBody();
    if (body instanceof CmdMessageBody && body.action === "seat_apply") {
      enqueueApply(msg.getFrom(), msg.getExt()?.get("seat"), msg.getExt()?.get("reqId"));
    }
  }
}
```

:::

:::tip
**抱麦时的属性归属：** 房主将用户 A 移入麦位时，服务端必须以 **用户 A 的 `username`** 写入 `seat_n`，并调用强制覆盖接口 `PUT /metadata/chatroom/{chatroom_id}/user/{A}/forced`。如果使用房主身份设置该属性，房主退出聊天室时会触发该麦位属性的自动删除。<br/>
**CMD 的适用性：** 麦位动作信令仅需由接收方执行一次，不展示给用户，无需补拉，也不应撤回。透传消息不保存到本地数据库，发送后不可撤回，符合上述要求。用户可见的礼物卡片仍使用自定义消息，详见 [消息类型与礼物卡片](#消息类型与礼物卡片)。
:::

#### 客户端读写 KV

麦位 KV 仅允许以下两种写入方式：占麦者为自己的麦位写入属性（`autoDelete=true`），或房主、服务端以 **占麦者身份** 强制写入。客户端强制写入使用 `isForced=true`；REST 强制写入将路径中的 `username` 设置为占麦者，并使用 `/forced` 后缀。禁止使用其他属性归属方式。各平台接口详见 [Android](/v4/android/room_attributes.html)、[iOS](/v4/ios/room_attributes.html)、[Web](/v4/web/room_attributes.html)、[HarmonyOS](/v4/harmonyos/room_attributes.html) 的自定义属性文档；REST 写入路径详见 [设置聊天室自定义属性](/document/server-side/chatroom_custom_attribute_set.html) 和 [强制覆盖](/document/server-side/chatroom_custom_attribute_set_force.html)。

::: tabs#code

@tab Android

```kotlin
// 占麦者写自己的麦位：第 5 个参数 autoDelete=true，退出即释放
EMClient.getInstance().chatroomManager().asyncSetChatroomAttribute(
    roomId, "seat_$seatIndex", seatJson, true,
    object : EMValueCallBack<String> {
        override fun onSuccess(key: String) { /* 等 KV 广播，不本地抢先渲染 */ }
        override fun onError(code: Int, error: String) { /* 提示并刷新全量 */ }
    }
)

// 客户端 Forced 只用于管理员纠错/清理（如清占位、纠错写错人）；
// 抱麦必须由服务端以占麦者 username 调用 REST PUT /metadata/chatroom/{id}/user/{A}/forced，不能以房主身份写
// 第 4 个参数是 autoDelete（不是 isForced）；此处传 false，避免管理员退房时自动删除已修正的麦位属性
EMClient.getInstance().chatroomManager().asyncSetChatroomAttributeForced(
    roomId, "seat_$seatIndex", seatJson, false,
    object : EMValueCallBack<String> {
        override fun onSuccess(key: String) {}
        override fun onError(code: Int, error: String) {}
    }
)

// 进房全量拉取
EMClient.getInstance().chatroomManager()
    .asyncFetchChatRoomAllAttributesFromServer(roomId, object : EMValueCallBack<Map<String, String>> {
        override fun onSuccess(value: Map<String, String>) { renderSeats(value) }
        override fun onError(code: Int, error: String) { retryWithBackoff() }
    })
```

@tab iOS

```swift
// 写自己的麦位（参数含义同 Android，Swift 调用形式以 SDK 头文件为准）
EMClient.shared().roomManager?.setChatroomAttributes(
    roomId, key: "seat_\(seatIndex)", value: seatJson, autoDelete: true
) { error, failureKeys in
    if let error = error { self.refreshAllSeats() }
}

// 进房全量拉取
EMClient.shared().roomManager?.fetchChatroomAttributes(roomId, keys: nil) { map, error in
    if let map = map { self.renderSeats(map) }
}
```

@tab Web

```javascript
// 写自己的麦位：autoDelete 默认 true
await WebIM.conn.setChatRoomAttribute({
  chatRoomId: roomId, attributeKey: "seat_" + index,
  attributeValue: JSON.stringify(seat), autoDelete: true, isForced: false,
});

// 全量拉取（不传 attributeKeys 即全部）
const attrs = await WebIM.conn.getChatRoomAttributes({ chatRoomId: roomId });
renderSeats(attrs);
```

@tab HarmonyOS

```typescript
let params: SetChatroomAttributeParams = {
  chatroomId: roomId,
  attributeKeyOrMap: "seat_" + index,
  attributeValue: seatJson,
  autoDelete: true,
  isForced: false,
};
ChatClient.getInstance().chatroomManager()?.setChatroomAttributes(params).then(result => {
  if (result.code !== ChatError.EM_NO_ERROR) {
    result.errorKeyMap?.forEach((errorCode, key) => { refreshAllSeats(); });
  }
});

// 全量拉取：不传 keyArr 即取全部
ChatClient.getInstance().chatroomManager()?.fetchChatroomAttributes(roomId)
  .then(map => renderSeats(map));
```

:::

#### 并发冲突与仲裁规则

多个用户同时申请同一麦位时，仅依赖客户端按请求到达顺序处理，会导致重复占麦。服务端负责仲裁，客户端根据 KV 更新状态：

1. **唯一仲裁方**：服务端串行处理同一房间的麦位请求，按“锁麦优先 → 房主抱麦 → 管理员操作 → 观众申请时间序”裁决。
2. **占麦必须带版本与请求号**：`seat_n` 的 value 同时写 `ver`（单调递增）与 `reqId`（本次请求 ID）；写入时校验旧版本，释放时校验 `uid + reqId`，防止用户 A 的旧请求覆盖或误删用户 B 新建立的麦位记录。
3. **写后读校验**：服务端写入成功后重新读取该键，确认 `uid` 与本次占麦用户一致，以检查是否发生并发覆盖。
4. **客户端以广播为准**：客户端不得在本地预先显示操作成功；收到 `onAttributesUpdate`/`updateChatRoomAttributes` 后再刷新麦位，避免先显示成功、随后又回退。
5. **幂等**：同一 `uid + seat + ver` 的重复请求直接返回成功，不重复通知。

```text
仲裁伪代码（服务端）
seat = read(seat_n)
if seat.uid not empty and seat.uid != me:        reject(SEAT_OCCUPIED)
if is_muted(me) or is_blocked(me):               reject(SEAT_FORBIDDEN)
if is_locked(seat_n) and not host(me):           reject(SEAT_LOCKED, host_pull_pending=true)
write(seat_n, {uid: me, ver: seat.ver + 1, reqId: reqId}, autoDelete=DELETE)
verify(seat_n.uid == me and seat_n.reqId == reqId) else reject(SEAT_CONFLICT)
broadcast(seat_n)   // 由 KV 变更自动广播，无需额外发消息

释放（下麦/踢麦）伪代码：
if seat_n.uid != me or seat_n.reqId != reqId:  abort   // CAS，防误删新麦位
delete(seat_n)
```

#### 与 RTC 在线状态对账：处理僵尸麦与鬼麦

**僵尸麦** 指 KV 显示用户在麦，但 RTC 频道内不存在对应用户；**鬼麦** 指 KV 中麦位已空闲或用户已下麦，但 RTC 频道内仍存在对应音频流。本方案通过 **服务端定时对账** 检测这两类状态不一致。

| 现象 | KV | RTC | 处置 |
| --- | --- | --- | --- |
| 僵尸麦 | 有人在麦 | 频道无此 uid | 释放 KV 或标记“暂时离麦”，等主播重连 |
| 鬼麦 | 麦位空/已下麦 | 频道仍有音频流 | 通知客户端 `leaveChannel`，必要时服务端踢流 |
| 双占 | 两人同麦 | 两人都在 | 按 `ver` 保留后者，前者降为观众 |

对账数据来自 RTC 频道管理 REST 接口。频道用户列表接口返回 `broadcasters`、`audience` 和 `audience_total`；仅查询主播时，可使用主播列表接口，该接口仅适用于直播场景。官方文档说明这两个接口适用于较低调用频率。房间较多时，应分片轮询并分散请求时间，避免在同一秒内集中查询全部房间。

```bash
# 查询主播列表（直播场景）：Basic Auth 用 RTC 客户 ID / 客户密钥
curl -X GET 'https://api.sd-rtn.com/dev/v1/channel/user/{appid}/room_{chatroomId}/hosts_only' \
  -H 'Authorization: Basic BASE64(clientId:clientSecret)'

# 响应：{ "success": true, "data": { "channel_exist": true, "mode": 2, "broadcasters": [574332, 1347839] } }
```

```java
// 巡检示例：单房间 10 秒一次；房间较多时按分片轮询，避免集中请求导致超限
Set<Long> onKv  = roomService.seatsOnMic(chatroomId);   // 来自 seat_* 属性
Set<Long> onRtc = rtcAdmin.broadcasters(chatroomId);    // 来自 hosts_only

for (Long uid : onKv) {
    if (!onRtc.contains(uid)) roomService.markSeatSuspect(chatroomId, uid); // 僵尸麦
}
for (Long uid : onRtc) {
    if (!onKv.contains(uid)) roomService.kickFromChannel(chatroomId, uid);  // 鬼麦
}
```

:::tip
**网络恢复后的状态校验：** 声网 FAQ 说明，网络中断后，业务服务器可能已将用户移出列表，但 RTC 会在网络恢复时自动重连原频道，导致业务状态与 RTC 状态不一致。官方建议先将失联用户标记为离线；该用户重连时，若业务状态仍为离线，则调用 `leaveChannel` 退出原频道。本方案同时采用 **客户端每 30 秒发送心跳、服务端每 10 秒对账、重连后重新校验 KV** 三项措施。
:::

#### 主播端工作台

主播端工作台是同一客户端以房主或管理员身份登录后提供的管理界面，与观众端共用 IM 连接和 RTC 频道。工作台支持开播发布音频，以及查看和处理麦位操作。界面通常包含麦位区、待处理申请列表和麦位菜单（踢麦、锁麦、抱麦）。

| 主播端操作 | 触发方式 | 麦位处理方式 | 界面表现 |
| --- | --- | --- | --- |
| 开播 | RTC 切 `broadcaster` 并发布麦克风音频（[完成首个语聊房集成（Android/iOS/Web/HarmonyOS）](#完成首个语聊房集成androidioswebharmonyos) 步骤 5、[频道模型与角色](#频道模型与角色)） | 写入预设的 `seat_0` 之上，不额外占位 | “开播/下播”按钮切换；下播切回观众，`seat_0` 身份保留 |
| 处理申请 | 收 `seat_apply` CMD，点击“通过”后调用业务服务端分配接口（[上下麦流程与失败处理](#上下麦流程与失败处理)） | 服务端校验空麦、锁麦、上限后 CAS 写 `seat_n` | 申请按到达时间排队；通过/拒绝均返回处理结果提示 |
| 邀请上麦 | 发 `seat_invite`（带 `ttl`） | 被邀请者返回 `seat_accept` 后，服务端写入 KV | 邀请进入等待态，超时自动撤回 |
| 抱麦 | 点击麦位中的“抱上麦”并发送 `seat_pull` | 服务端调用带 `/forced` 后缀的接口 以目标用户身份写入（[信令表](#信令表)） | 直接将目标用户移入麦位，无需其确认 |
| 踢下麦 | 通过麦位菜单发送 `seat_kick`（带 `reason`） | 服务端删除 KV，并通知被移下麦位的用户停止发布音频、切换为观众 | 麦位立即清空，被踢者收到理由提示 |
| 锁麦/解锁 | 通过麦位菜单发送 `seat_lock` | 服务端写 `seat_lock_n` | 锁图标；锁定后不允许观众自助上麦，仅允许房主抱麦 |

主播端工作台的基本操作流程如下：

1. **开播前**：确认建房时已设置 `seat_0` 与 `seat_mode`（详见 [建房流程](#建房流程)）；若尚未设置，应先写入这些属性，再开播。
2. **进房后**：全量获取 `seat_*` 并渲染麦位，随后通过 KV 变更回调刷新界面（详见 [客户端读写 KV](#客户端读写-kv)）。不要通过轮询更新界面，也不要另行维护独立于 KV 的本地麦位状态。
3. **运行中**：CMD 仅更新新申请、邀请超时等待处理事项；麦位显示在收到 KV 变更回调后更新。
4. **每次操作后**：以 KV 回调确认麦位状态变更成功。请求发出后，若 3 秒内 KV 未变化，则提示失败并允许重试；对账与冲突处理详见 [并发冲突与仲裁规则](#并发冲突与仲裁规则) 和 [与 RTC 在线状态对账：处理僵尸麦与鬼麦](#与-rtc-在线状态对账处理僵尸麦与鬼麦)。

:::tip
**全房间禁麦与本地静音：** 主播端调用 `muteRemoteAudioStream` 仅停止本机播放对应用户的音频，其他观众仍可收听。若需让全房间停止收听某个麦位的音频，应由服务端将该麦位的 `state` 改为 `muted`，占麦客户端收到 KV 变更后调用 `muteLocalAudioStream(true)` 停止发布本地音频。隐藏管理按钮仅属于界面限制；服务端仍须逐项校验操作发起者是否具有房主或管理员权限。
:::

### 房间管理与服务端

#### 建房流程

房间应按以下顺序创建一次，以保证聊天室与 RTC 频道映射完整：

1. 生成业务房间号 `roomId`，并在业务数据库中保存房间记录，包括房主、麦位策略、封面和标签。
2. 调 `POST /chatrooms` 创建聊天室，`owner` 填房主 `userId`；`members` 只放普通成员/管理员， **不含房主** （传入时至少包含 1 个元素，且总数不超过 `maxusers`）。
3. 把 `chatroomId` 写回房间记录； **频道名固定为 `room_{chatroomId}`**，不额外生成，避免两套 ID。
4. 初始化麦位 KV：房主占 `seat_0`，其余麦为空（不设置对应键）；分 2 次写，每次 ≤10 个 key。
5. 返回客户端：`chatroomId`、`channelName`、RTC Token、麦位快照。

| 建房字段 | 取值建议 | 依据 |
| --- | --- | --- |
| `name` | ≤128 字符 | 官方字段上限 |
| `description` | ≤512 字符 | 官方字段上限 |
| `maxusers` | 按房间档位设（默认 1000，范围 1–10000） | 成员上限 10000 |
| `owner` | 房主 userId | 解散、公告等操作以房主为准 |
| `members` | 普通成员/管理员数组，不含 `owner` | 含房主会报参数错误 |
| `custom`（聊天室扩展信息） | ≤8KB | 存储房间标签；麦位状态存储在自定义属性 KV 中，不应存放在该字段中 |

:::tip
**不同接口的容量说明：** 创建聊天室 REST 页写 `maxusers` 默认 1000、范围 1–10000；Web SDK 的客户端建房页写默认 200、最大 5000。此处以 **REST 创建页** 为准，且 **统一由服务端建房 REST**，客户端不建房，以统一创建方式及容量依据。
:::

#### 房间列表与大厅

大厅列表应使用业务系统的房间表，以提供封面、热度和标签等业务字段。从 IM 获取公开聊天室列表时，各客户端平台使用以下接口：

| 端 | 公开聊天室列表接口 | 分页规则 |
| --- | --- | --- |
| Android | `fetchPublicChatRoomsFromServer(pageNum, pageSize)` | `pageSize` 取值 **1–50**，更多结果需通过分页获取 |
| iOS | `getChatroomsFromServer(withPage:pageSize:completion:)` | 官方示例 `pageSize: 50`；单页最多 1,000 |
| Web | `getChatRooms({ pagenum, pagesize })` | 官方页说明最多可获取 1,000 个 |
| HarmonyOS | `fetchPublicChatroomsFromServer(pageNumber, pageSize)` | 官方页说明每次最多 1,000 个 |

IM 房间列表不包含封面、热度和榜单等业务字段，不能直接作为完整的业务大厅列表。

#### 散场、销毁与归档

- **用户退房**：先下麦（释放 KV/autoDelete 自动清理）→ 退出 RTC 频道 → 退出聊天室。
- **房主退房**：先转让或直接销毁；不要留下“没有房主”的房间。
- **空房回收**：定时任务扫描“房间内实时在线人数为 0 且持续超过 N 分钟”的房间，调 `DELETE /chatrooms/{chatroom_id}` 解散，并把业务记录置为已结束。
- **归档**：房间记录、礼物流水、举报记录、麦位变更日志分开存；麦位日志至少保留房间 ID、用户 ID、麦位、动作、时间戳，用于纠纷回溯。

### 推送与离线召回

语聊房推送用于 **关注的主播开播提醒** 和 **上麦邀请通知**。弹幕应通过聊天室消息发送，避免推送产生额外成本和过多通知。

根据业务场景选择推送策略。语聊房通常使用 `3`：在线用户通过环信通道接收，离线用户通过厂商通道接收。

| strategy | 行为 | 适用 |
| --- | --- | --- |
| `0` | 优先使用厂商通道，失败后使用环信通道 | 强触达的开播提醒 |
| `1` | 仅使用环信通道 | 调试、纯在线场景 |
| `2`（默认） | 仅使用厂商通道 | 无需使用环信通道的场景 |
| `3` | 在线用户使用环信通道，离线用户使用厂商通道 | 语聊房推荐 |
| `4` | 只推在线用户 | 房内提醒 |

```bash
# POST https://{host}/{org_name}/{app_name}/push/sync/{target}
curl -X POST 'https://a1.easemob.com/your_org/your_app/push/sync/user_a' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '{
    "strategy": 3,
    "pushMessage": {
      "title": "你关注的主播开播了",
      "content": "小满的深夜电台已开播，快来上麦",
      "ext": { "route": "chatroom", "chatroomId": "1234567890" }
    }
  }'
```

推送字段上限为：标题 ≤32 字符、内容 ≤100 字符（一个汉字计为两个字符）、`ext` ≤10 个键值对且 ≤1024 字符。超出上限的内容会被截断。跳转所需的房间 ID 放在 `ext` 中；用户点击通知时，客户端应先校验房间是否存在，避免跳转到已解散的房间。

:::tip
**单用户与批量推送：** 上述示例为单用户推送，目标在路径参数 `{target}` 中指定，请求体不包含 `targets`。批量推送使用 `POST /{org}/{app}/push/single`，并在请求体中传入 `targets`，单次最多 100 个用户。
:::

### 服务端 REST 速查

下表是方案用到的全部服务端接口，频率为官方文档给出的上限，务必在网关侧做限流与重试退避。

| 用途 | 方法与路径 | 频率上限 | 关键参数 |
| --- | --- | --- | --- |
| 获取 App Token | `POST /{org}/{app}/token` | 300 次/秒/AppKey | `grant_type=client_credentials`、`client_id`、`client_secret` |
| 获取 User Token | `POST /{org}/{app}/token` | 300 次/秒/AppKey | `grant_type=inherit`、`username`、`ttl` |
| 授权注册用户 | `POST /{org}/{app}/users` | 100 次/秒/AppKey（与用户体系、离线推送接口合计） | 数组报文，仅 `username`、`password` |
| 创建聊天室 | `POST /{org}/{app}/chatrooms` | 50 次/秒/AppKey | `name`、`description`、`maxusers`、`owner`、`members`（不含 owner） |
| 设置自定义属性 | `PUT /metadata/chatroom/{chatroom_id}/user/{username}` | 100 次/秒/AppKey，10 KV/次 | `metaData` 对象（Map<String,String>）、`autoDelete`=`DELETE`/`NO_DELETE` |
| 强制设置自定义属性 | `PUT /metadata/chatroom/{chatroom_id}/user/{username}/forced` | 100 次/秒/AppKey，10 KV/次 | `metaData` 对象、`autoDelete`；覆盖其他用户设置的键，用于抱麦 |
| 获取自定义属性 | `POST /metadata/chatroom/{chatroom_id}` | 100 次/秒/AppKey | `keys` 数组（可选，不传返回全部） |
| 发送聊天室消息 | `POST /{org}/{app}/messages/chatrooms` | 100 次/秒，100 条/秒 | `from`、`to`（≤10 个聊天室）、`type`、`body` |
| 禁言成员 | `POST /{org}/{app}/chatrooms/{chatroom_id}/mute` | 100 次/秒/AppKey | `mute_duration`（毫秒，0 解除，-1 永久）、`usernames` |
| 移除成员 | `DELETE /{org}/{app}/chatrooms/{chatroom_id}/users/{username}` | 100 次/秒/AppKey | 路径参数 |
| 加入黑名单 | `POST /{org}/{app}/chatrooms/{chatroom_id}/blocks/users/{username}` | 100 次/秒/AppKey | 路径参数 |
| 添加管理员 | `POST /{org}/{app}/chatrooms/{chatroom_id}/admin` | 100 次/秒/AppKey | `newadmin` |
| 更新公告 | `POST /{org}/{app}/chatrooms/{chatroom_id}/announcement` | 100 次/秒/AppKey | `announcement`（≤512 字符） |
| 解散聊天室 | `DELETE /{org}/{app}/chatrooms/{chatroom_id}` | 100 次/秒/AppKey | App Token 调用；官方文档只声明 401/404，未声明房主校验，业务侧需先校验房主再调用 |
| 发送推送（单个用户·同步） | `POST /{org}/{app}/push/sync/{target}` | 1 次/秒/AppKey（默认） | `strategy`、`pushMessage` |
| 发送推送（单个用户·异步） | `POST /{org}/{app}/push/async/{target}` | 200 次/秒/AppKey | `strategy`、`pushMessage` |
| 发送推送（批量·异步） | `POST /{org}/{app}/push/single` | 10 次/秒/AppKey | `targets`（≤100）、`strategy`、`pushMessage` |
| 翻译文本 | `POST /{org}/{app}/translate` | 100 次/秒/AppKey | `from`（可选）、`text`、`to` |
| 翻译语言列表 | `GET /{org}/{app}/translate/support/language` | 100 次/秒/AppKey | 无 |
| 查询频道主播（RTC） | `GET https://api.sd-rtn.com/dev/v1/channel/user/{appid}/{channelName}/hosts_only` | 官方说明所需调用频率低 | Basic Auth；仅直播场景 |
| 查询频道用户（RTC） | `GET https://api.sd-rtn.com/dev/v1/channel/user/{appid}/{channelName}` | 官方说明所需调用频率低 | 返回 `broadcasters`/`audience`/`audience_total` |

:::tip
**批量与大小限制：** 聊天室消息体 ≤5KB、附件 ≤10MB、`to` 最多 10 个聊天室/次、定向消息单次只针对一个聊天室且最多 20 人、单次批量推送目标 ≤100 个。批量操作用“一次请求多目标”而不是循环单发。
:::

### 质量与弱网

音频质量问题应按下表顺序排查，再根据排查结果评估是否需要调整 SDK：

| 现象 | 先查 | 再查 |
| --- | --- | --- |
| 听不到声音 | 发言端是否误设为 `audience`、是否 `muteLocalAudioStream` | 音频路由、系统静音、权限 |
| 回声 | 是否意外开启音频采集、是否外放 | 两个客户端同时作为主播、耳机回采 |
| 卡顿、断续 | 上下行丢包、码率 | 弱网对抗开关、服务端就近接入 |
| 无声但有麦位 | 比较 KV 麦位状态与 RTC 主播列表 | 见 [与 RTC 在线状态对账：处理僵尸麦与鬼麦](#与-rtc-在线状态对账处理僵尸麦与鬼麦) 对账 |
| 背景音乐音量失真 | 采集音量与播放音量叠加 | 混音参数、单声道/立体声设置 |

运营监控应关注 **上麦成功率、平均在麦时长、音频卡顿率和麦位状态异常数**。前两项用于评估用户体验，后两项用于评估状态机的可靠性。

### 上线检查清单

- App Token 有缓存与 HTTP 401 后自动重新获取 App Token，`Client Secret` 未进入客户端。
- 注册用户的请求体使用数组；客户端登录仅传入 `userId + userToken`。
- 统一由服务端建房，频道名固定 `room_{chatroomId}`，客户端不自行拼接。
- 观众入会前显式设置 audience 角色，进房无回声。
- 进房先全量获取 KV，再渲染麦位，再播放首帧音频。
- 麦位写入归属正确：以占麦者身份写入，抱麦用目标用户身份写。
- 麦位 `ver` 版本校验与写后读校验已实现，重复占麦场景压测通过。
- 服务端每 10 秒 RTC 对账运行中，僵尸麦与鬼麦都有处置动作。
- 聊天室消息优先级已分级，礼物/公告/麦位动作为高优先级。
- 禁言、踢出、黑名单、解散四个管理动作都有二次确认与日志。
- 空房回收任务与归档任务已上线，房间记录不会无限堆积。
- 推送 `ext` 带路由信息，点击时校验房间存在性。
- 内容审核已开通并配置规则，礼物等展示型自定义消息的业务字段放在 `ext`。
- 全链路埋点覆盖：进房、上麦、下麦、送礼、被踢、退房。

## 开通即用

本节介绍通过控制台开通并调用的增值能力：内容审核、消息翻译、语音转文字和即时推送。这些能力不改变语聊房的主体架构，分别用于内容管理、跨语言交流、语音内容阅读和用户召回。

### 增值能力概览

| 能力 | 开通入口 | 是否需要写代码 | 语聊房适用场景 | 验收方式 |
| --- | --- | --- | --- | --- |
| 内容审核 | 控制台：应用 → 管理 → 增值服务 → 内容审核 | **0 行**，服务端自动审核 | 房名、公告、弹幕、礼物文案、自定义消息 | 发违规文本，确认被拦截/替换 |
| 消息翻译 | 联系环信商务开通 | 1 个 REST 调用 | 跨语言房间的弹幕互译 | 中英互译返回正确 |
| 语音转文字 | 联系环信商务开通 | 1 个 SDK 方法 | 语音消息转文本（ **不是** 麦位上的实时语音） | 60 秒内语音消息能返回识别文本 |
| 即时推送 | 控制台 → 消息推送 → 即时推送 | 1 个 REST 调用 | 开播提醒、活动召回、全服公告 | 终止 App 进程后仍能收到通知，点击后可进入目标房间 |

:::tip
**语音转文字的适用范围：** 该能力处理 **已发送成功的语音消息** 或 **本地语音文件**，不处理麦位上的实时音频流。房间内的实时字幕需要另行接入实时 ASR 服务。
:::

### 内容审核

开通内容审核后，服务端会自动审核相关消息，客户端无需修改发送逻辑。审核范围包括房间名、公告、弹幕和礼物文案。

**开通步骤**

1. 控制台进入“应用列表 → 管理 → 增值服务 → 内容审核”。
2. 按需开通：文本、图片、音频、视频、消息举报。语聊房至少要开 **文本 + 图片** （弹幕与封面），有语音消息就再开 **音频**。
3. 在“审核规则”页配置规则与处置方式（拦截、替换、仅记录）。
4. 自定义消息审核需 **先开通文本与图片审核**，再联系环信商务开通自定义消息审核；未完成该步骤时，礼物类自定义消息不会被审核。麦位信令使用 CMD，不保存到本地数据库，也不属于内容审核范围；服务端应在写入 KV 前校验信令权限与合法性。

**审核范围与命中表现**

| 对象 | 审核字段 | 命中后 |
| --- | --- | --- |
| 文本/图片/音频消息 | 消息体 `body` | 按规则拦截或替换 |
| 自定义消息 | `body`（重点），`ext` 为业务透传字段 | 需单独开通自定义消息审核 |
| 房间名/公告 | 对应字段 | 按规则处置 |

:::tip
**字段划分：** 业务逻辑字段存放在 `ext` 中，`body` 仅存放需要展示的内容，以减少内容审核对业务处理的影响，并避免 `body` 中的 JSON 影响审核判断。不展示给用户的动作信令应使用透传消息（CMD），不占用内容审核与消息存储资源。
:::

**审核拦截后的客户端表现：** 消息被服务端拦截时，发送方可能收到失败结果或无法收到回执。若需要向发送方展示替换后的内容，应联系环信商务开通相应能力，并在客户端启用“使用替换后的消息内容”策略。默认情况下，发送方看到的仍是发送原文。因此，接收方未响应时，还应检查内容审核结果，不能直接判断为网络故障。

### 消息翻译

翻译由 Microsoft Azure 翻译服务提供，需要联系环信商务开通；只支持 **文本消息**，图片、语音、自定义消息都不在范围内。

- 单次上限：`text` 字符数 × 目标语言数量 ≤ 10,000。
- 频率上限：100 次/秒/App Key。
- 语言代码应通过“获取翻译语言列表”接口获取，不应手动填写。

```bash
# 查询支持的语言
curl -X GET 'https://a1.easemob.com/your_org/your_app/translate/support/language' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN'

# 翻译一条弹幕：一条文本 -> 两种目标语言
curl -X POST 'https://a1.easemob.com/your_org/your_app/translate' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '{
    "from": "zh-Hans",
    "text": "欢迎来到深夜电台，一起聊聊天",
    "to": ["en", "ja"]
  }'
```

**语聊房集成建议**

- 仅在 **跨语言房间** 开启消息翻译，并通过房间配置控制开关，不应全局默认开启。
- 服务端调用翻译接口，并按 `messageId` 缓存同一条消息的翻译结果，以减少重复请求与额度消耗。
- 客户端提供“原文/译文”切换并保留原文，以便用户核对原始内容。
- 翻译失败时显示原文并给出简要提示，不应将弹幕内容置空。

### 语音转文字

语音转文字适用于用户不便收听语音的场景，例如礼物附言、私聊语音和房内语音留言。**该能力不适用于麦位上的实时语音**。

**开通与版本**：语音转文字为增值服务，需联系环信商务开通；客户端要求 SDK 4.21.0 及以上。

**使用限制**

| 限制 | 数值 |
| --- | --- |
| 单个本地语音文件大小 | ≤10 MB |
| 音频时长 | ≤60 秒 |
| 调用频率 | 语音消息转文字 + 语音文件转文字合计 50 次/秒/App Key |
| 支持格式（语音消息） | AMR、MP3、WAV、M4A、AAC； **不支持 PCM 语音消息** |
| 支持格式（本地文件） | AMR、MP3、WAV、M4A、AAC、 **PCM** （PCM 无文件头，必须传采样率/位深/声道） |

:::tip
**建议用 MP3 或 PCM**：官方明确推荐标准 MP3（语音消息）与 PCM/MP3（本地文件）以获得更好性能；PCM 本地文件必须传采样率、位深、声道等参数。
:::

::: tabs#code

@tab Android

```kotlin
// 仅支持已发送成功的语音消息；结果可从 EMVoiceMessageBody#getText() 读取持久化文本
EMClient.getInstance().chatManager().voiceMessageToText(voiceMessage, object : EMValueCallBack<String> {
    override fun onSuccess(value: String) {
        val body = voiceMessage.body as EMVoiceMessageBody
        renderAsr(body.text)     // 持久化文本
    }
    override fun onError(error: Int, errorMsg: String) {
        showTranscribeFailed(error)
    }
})
```

@tab iOS

```swift
// voiceMessageToText:completion:，结果同样可从 EMVoiceMessageBody.text 读取
EMClient.shared().chatManager?.voiceMessageToText(voiceMessage) { text, error in
    if let error = error { return showTranscribeFailed(error.code) }
    if let body = voiceMessage.body as? EMVoiceMessageBody {
        renderAsr(body.text ?? text ?? "")
    }
}
```

@tab Web

```javascript
// 异步接口，结果在 res.data.text；不会回写到原消息体
const res = await WebIM.conn.voiceMessageToText(messageBody);
renderAsr(res.data.text);
```

@tab HarmonyOS

```typescript
// HarmonyOS 端语音转文字支持范围以官方文档为准；未开通时请在 UI 层隐藏入口
// 相关能力见 value-added/stt 分区的 HarmonyOS 页
```

:::

**常见失败码（各平台错误码不同）**：Android/iOS 为 `400 FILE_NOT_FOUND`（附件不存在）、`401 FILE_INVALID`（文件无效或格式不支持）、`403 FILE_DOWNLOAD_FAILED`（服务端拉取附件失败）、`408 FILE_DURATION_TOO_LONG`（超 60 秒）、`409 FILE_VOICE_TO_TEXT_FAILED`（识别失败）；Web 为 `410 FILE_NOT_FOUND`、`411 FILE_TOO_LARGE`（超 10MB），没有 400/401。Android/iOS 与 Web 共有的 `408`、`409` 错误码含义一致。应根据各平台的错误码分别提供提示，不得直接使用其他平台的码表，也不应统一显示为“转换失败”。

### 即时推送

即时推送与 IM **离线推送** 的触发方式和适用场景不同：

- **离线推送** 由 IM 消息触发，通过 IM 与厂商推送通道投递。**聊天室不支持离线推送，也不支持离线消息**：普通成员离线超过 2 分钟即退出聊天室，离线期间无法接收聊天室消息或对应推送。因此，上麦邀请和开播提醒不能依赖聊天室离线推送。
- **即时推送** 由 **业务服务端主动调用 REST 接口** 触发，无需先发送聊天室消息。它是本方案中主动通知离线用户的通道，适用于关注主播的开播提醒、活动召回和全服公告。

语聊房以即时推送为主：邀请类在对方离线时由业务服务端改发即时推送，运营通知直接使用即时推送；单聊与群聊消息仍按 IM 离线推送的常规规则处理。

**开通**：控制台 → **应用管理** → 管理 → 左侧导航栏 **消息推送** → **即时推送** 页签 → 立即订阅。不同版本控制台把该入口归在“增值服务”或“增值功能”下，以实际菜单为准。

**接口**：单用户推送 `POST /push/sync/{target}`、批量 `POST /push/single`、异步 `POST /push/async/{target}`，报文见 [推送与离线召回](#推送与离线召回)、频率见 [服务端 REST 速查](#服务端-rest-速查)；本节只讲运营配置与验收。

| 项 | 取值/限制 | 语聊房建议 |
| --- | --- | --- |
| 目标 | 单用户/标签/全量，由 `target` 决定 | 开播提醒按“关注列表”批量，公告按标签 |
| `strategy` | 0–4（在线/离线/厂商策略组合） | 使用 `3`：在线用户使用环信通道，离线用户使用厂商通道 |
| `title` | ≤32 字符 | “主播名 + 开播了” |
| `content` | ≤100 字符（汉字算 2） | 使用简明文案，不包含业务参数 |
| `ext` | ≤10 个键值对、≤1024 字符 | 只放 `route`、`chatroomId` 这类跳转标识 |
| 频率 | `sync` 1 次/秒、`async` 200 次/秒、批量 `single` 10 次/秒 且 `targets` ≤100 | 单发测试用 `sync`，开播提醒用 `async`，目标用户按每批 100 人分组 |

**配置要点**

1. 先在控制台配置厂商通道，包括各 Android 厂商通道和 iOS APNs；未完成配置时，离线用户无法收到通知。
2. 用户点击通知后，客户端解析 `ext`，并 **先校验目标房间是否存在**，再执行跳转。目标房间已解散时，应进入大厅并提示用户。
3. 同一用户对同一房间的开播提醒做短时去重（如 5 分钟），避免运营重复触发批量任务。
4. 推送用于通知用户并引导其进入房间；进房后的互动使用聊天室消息，不应使用推送发送房内通知。

**验收流程**：终止 App 进程后触发送推送，确认收到通知 → 点击通知后进入目标房间 → 目标房间已解散时进入大厅并显示提示 → 重复触发同一条提醒时，用户仅收到一次通知。

## 参考

接口速查、状态机、配额、常见问题、官方文档清单与术语表。

### API 速查（按端分组）

Android、iOS、Web 和 HarmonyOS的方法名不同，混用是最常见的编译错误来源。

| 能力 | Web（4.x） | Android（4.x） | iOS（4.x） | HarmonyOS |
| --- | --- | --- | --- | --- |
| 初始化 | `new WebIM.connection({appKey})` | `EMClient.getInstance().init(ctx, EMOptions)` | `EMClient.shared().initializeSDK(with:)` | `ChatClient.getInstance().init(ctx, ChatOptions)` |
| 登录 | `conn.open({user, accessToken})` | `loginWithToken(user, token, EMCallBack)` | `login(withUsername:token:)` | `loginWithToken(userId, token)` |
| 加入聊天室 | `conn.joinChatRoom({roomId})` | `chatroomManager().joinChatRoom(roomId, cb)` | `roomManager?.joinChatroom(_:ext:leaveOtherRooms:)` | `chatroomManager()?.joinChatroom(roomId)` |
| RTC 退房 | `track.stop()` + `track.close()` + `await client.leave()` | `leaveChannel()` + `RtcEngine.destroy()` | `leaveChannel(_:)` + `AgoraRtcEngineKit.destroy()` | `leaveChannel()` + `RtcEngine.destroy()` |
| 发聊天室消息 | `conn.send(WebIM.message.create(...))` | `EMMessage.createTextSendMessage` + `setChatType(ChatRoom)` + `sendMessage` | `EMChatMessage(conversationID:body:ext:)` + `chatType = .chatRoom` + `chatManager?.sendMessage(...)` | `ChatMessage.createTextSendMessage` + `setChatType(ChatType.ChatRoom)` + `sendMessage` |
| 发自定义消息 | `type:"custom"` + `customEvent` + `customExts` + `ext` | `EMCustomMessageBody(event)` | `EMCustomMessageBody(event:customExt:)` | `CustomMessageBody(event)` + `setParams` |
| 发透传消息（CMD） | `type:"cmd"` + `action` + `ext` + `receiverList` | `EMMessage.createSendMessage(Type.CMD)` + `EMCmdMessageBody(action)` + `setChatType(ChatRoom)` + `setReceiverList` | `EMCmdMessageBody(action:)` + `chatType = .chatRoom` + `receiverList` | `CmdMessageBody(action)` + `createSendMessage(to, body, ChatType.ChatRoom)` + `setReceiverList` |
| 收透传消息（CMD） | `onCmdMessage` | `onMessageReceived`（`Type.CMD`） | `messagesDidReceive`（`EMCmdMessageBody`） | `onMessageReceived`（`CmdMessageBody`） |
| 设置麦位 KV | `conn.setChatRoomAttribute({...})` | `asyncSetChatroomAttribute(roomId,key,value,autoDelete,cb)` | `setChatroomAttributes(_:key:value:autoDelete:)` | `setChatroomAttributes(params)` |
| 强制写 KV | `isForced: true` | `asyncSetChatroomAttributeForced(...)` | `setChatroomAttributesForced(...)` | `params.isForced = true` |
| 全量获取 KV | `getChatRoomAttributes({chatRoomId})` | `asyncFetchChatRoomAllAttributesFromServer` | `fetchChatroomAttributes(_:keys:)` | `fetchChatroomAttributes(roomId)` |
| 属性变更回调 | `updateChatRoomAttributes` | `onAttributesUpdate` | `chatroomAttributesDidUpdated` | `onAttributesUpdate` |
| 被移出房间 | `removeMember`（被踢）/ `destroy`（解散） | `onRemovedFromChatRoom`/`onChatRoomDestroyed` | `didDismissFromChatroom` | `onRemovedFromChatroom` |
| 收文本消息 | `addEventHandler("connection&message",{onTextMessage})` | `addMessageListener`（`onMessageReceived`） | `add(_:delegateQueue:)`（`messagesDidReceive`） | `addMessageListener`（`ChatMessageListener`） |
| 公开聊天室列表 | `getChatRooms({pagenum,pagesize})` | `fetchPublicChatRoomsFromServer(pageNum,pageSize)` | `getChatroomsFromServer(withPage:pageSize:)` | `fetchPublicChatroomsFromServer(pageNumber,pageSize)` |

:::tip
**平台接口注意事项：** Web 创建自定义消息时，缺少 `ext` 会导致创建失败；Android 的 `autoDelete` 与 `isForced` 分属不同方法的参数，不应传入同一方法；iOS 属性接口的参数标签以 SDK 头文件为准，不应直接使用 Android 的参数顺序。
:::

### 麦位状态机与移除原因

麦位包含以下五种状态。麦位状态变更必须由服务端驱动；`invited` 为被邀请者客户端的临时状态，不写入 KV。

![麦位状态转换：free、invited、on_mic、muted 与 locked](/images/solution/chatroom_solution/mic_seat.png)

| 状态 | 含义 | 可迁移到 |
| --- | --- | --- |
| `free` | 空麦（不设置对应键） | `on_mic`（申请通过/被抱麦） |
| `invited` | 已发出邀请并等待接受；为被邀请者客户端的临时状态，不写入 KV | `on_mic`、`free`（超时撤回） |
| `on_mic` | 已在麦上发言 | `muted`、`free`（下麦/被踢/离线释放） |
| `muted` | 在麦但被静音 | `on_mic`、`free` |
| `locked` | 麦位锁定（由 `seat_lock_n` 表达） | 锁定时仅房主可抱麦 |

**用户被移出房间的常见原因** 包括被房主或管理员移除、被加入黑名单、房间被解散和账号异常。各平台需分别监听事件：Web 为 `removeMember`（被移除）和 `destroy`（房间解散），Android 为 `onRemovedFromChatRoom` 和 `onChatRoomDestroyed`，iOS 为 `didDismissFromChatroom`，HarmonyOS 为 `onRemovedFromChatroom`。收到事件后，客户端应停止音频、清理麦位 UI，并跳转到提示页。具体 `reason` 枚举值以 SDK 头文件为准，不应使用未经确认的硬编码值。

### 配额与限制

| 项目 | 上限 | 备注 |
| --- | --- | --- |
| 聊天室成员 | 10,000 | 房间容量规划按此倒推 |
| 房主 + 管理员 | 100 | 层级管理最多 100 人 |
| 聊天室名称/描述 | 128/512 字符 | 建房时校验 |
| 聊天室公告 | 512 字符 | 更新公告接口 |
| 自定义属性数量 | 100 个/房间 | 每个麦位使用一个键即可满足本方案需求 |
| 属性 key/value | 128/4096 字符 | value 仅保存必要字段 |
| 单次设置属性 | 10 个 | 初始化麦位分 2 次 |
| 聊天室消息频率 | 20 条/秒/房间 | 超限先丢低优先级 |
| 消息体/附件 | 5KB/10MB | 较大内容使用文件传输 |
| 定向消息 | 20 人 | 定向发送时按接收人数上限拆分 |
| 创建聊天室 | 50 次/秒/AppKey | 建房要限流 |
| 属性设置/翻译 | 100 次/秒/AppKey | 全应用共用 |
| 聊天室消息 REST | 100 次/秒、100 条/秒 | 服务端广播需遵守该上限 |
| 推送目标 | 100 个/次 | 批量推送 |
| 推送标题/内容 | 32/100 字符 | 汉字算 2 字符 |
| 推送 ext | 10 个键值对、1024 字符 | 只放路由信息 |
| 翻译文本 | 10,000 字符（×目标语言数） | 长文分段 |
| 语音转文字 | 10MB/60 秒/50 次/秒 | 语音消息不支持 PCM；本地文件支持 PCM |

### 常见问题

#### Q1：观众收听时为什么出现回声？
可能原因是客户端未在加入 RTC 频道前设置 `audience` 角色，导致 SDK 开启本地音频采集。客户端必须先设置观众角色，再加入频道。

#### Q2：麦位显示用户在麦，但无音频时如何处理？
先按 [与 RTC 在线状态对账：处理僵尸麦与鬼麦](#与-rtc-在线状态对账处理僵尸麦与鬼麦) 核对状态：KV 显示在麦但 RTC 中不存在对应用户，属于僵尸麦；RTC 中存在对应音频流但 KV 无记录，属于鬼麦。应先核对这两类状态不一致，再排查网络。

#### Q3：同一麦位出现两个用户上麦成功的原因是什么？
仅依赖客户端按先到先得的方式处理并发请求，会导致同一麦位被重复占用。必须由服务端串行仲裁，并执行 `ver` 版本校验和写后读校验。

#### Q4：为什么房主退房后所有麦位都被释放？
麦位属性归属于属性设置者。如果服务端以房主账号设置其他用户的麦位，房主退出时会触发这些属性的自动删除。应 **以占麦者账号写入麦位属性**。

#### Q5：单聊正常，但聊天室消息无法送达时如何排查？
先检查 `chatType` 是否显式设置为 `chatRoom`；Web 端缺少该字段时会按单聊处理。再检查发送方是否被禁言，以及消息是否因发送量超过上限而被丢弃。

#### Q6：用户断网 3 分钟后重新连接，是否保留麦位？
普通成员的麦位会被释放：离线超过 2 分钟后，普通成员自动退出聊天室，并通过 `autoDelete` 释放麦位。房主与管理员默认在聊天室白名单中，不会因离线被自动移出，需要由业务系统主动清理。客户端重连后必须重新获取 KV，不能沿用断网前的状态快照。

#### Q7：语音转文字能力是否支持麦位上的实时语音字幕？
本文的语音转文字能力不支持实时字幕，仅处理已发送的语音消息和本地语音文件。实时字幕需另行接入实时自动语音识别（ASR）服务。

#### Q8：推送是否支持携带房间 ID？
可以。房间 ID 必须放在 `ext` 中，该字段上限为 1024 字符。用户点击通知时，客户端必须校验目标房间是否仍存在。

### 官方文档链接清单

下列接口签名、字段上限、频率限制均按下表逐条核对（核对日期 2026-12-03）。文档分区说明：`V4 · <端>` 为客户端文档，`服务端 REST` 为 `doc.easemob.com/document/server-side`，`增值服务` 为 `doc.easemob.com/value-added`，`控制台` 为 `doc.easemob.com/product/console`，`声网` 为 `docs.shengwang.cn`。

| 编号 | 文档 | 分区 | 支撑内容 |
| --- | --- | --- | --- |
| E01 | /v4/web/room_attributes.html | V4 · Web | Web 端 KV 读写、属性变更回调 |
| E02 | /v4/web/room_manage.html | V4 · Web | Web 加入聊天室、监听事件 |
| E03 | /v4/web/quickstart.html | V4 · Web | Web 初始化与登录 |
| E04 | /v4/web/message_send.html | V4 · Web | 聊天室消息、自定义消息、优先级、审核关注点 |
| E05 | /v4/android/room_attributes.html | V4 · Android | Android KV 写入归属与 `autoDelete` 语义 |
| E06 | /v4/android/room_manage.html | V4 · Android | 加入聊天室、成员事件、公开房间列表 |
| E07 | /v4/android/message_send.html | V4 · Android | Android 消息与优先级 |
| E08 | /v4/android/quickstart.html | V4 · Android | Android 初始化、登录、必做加载动作 |
| E09 | /v4/ios/room_attributes.html | V4 · iOS | iOS KV 接口 |
| E10 | /v4/ios/room_manage.html | V4 · iOS | iOS 加房与代理事件 |
| E11 | /v4/ios/message_send.html | V4 · iOS | iOS 消息构造 |
| E12 | /v4/ios/quickstart.html | V4 · iOS | iOS 初始化、登录 |
| E13 | /v4/harmonyos/room_attributes.html | V4 · HarmonyOS | 鸿蒙 `setChatroomAttributes(params)` |
| E14 | /v4/harmonyos/room_manage.html | V4 · HarmonyOS | 鸿蒙加房、监听器、2 分钟离线自动退出 |
| E15 | /v4/harmonyos/message_send.html | V4 · HarmonyOS | 鸿蒙自定义消息 |
| E16 | /v4/harmonyos/quickstart.html | V4 · HarmonyOS | 鸿蒙初始化、登录、环境要求 |
| E17 | /v4/android/room_overview.html | V4 · Android | 聊天室概述、离线 2 分钟自动退出 |
| E18 | /v4/android/limitation.html | V4 · Android | 特性限制：成员 10000、属性 100、消息 5KB 等 |
| E19 | /document/server-side/chatroom_create.html | 服务端 REST | 创建聊天室字段与 `maxusers` 的取值说明 |
| E20 | /document/server-side/chatroom_custom_attribute_set.html | 服务端 REST | 属性写入路径、`metaData` 为 Map、10 KV/次、100 次/秒 |
| E21 | /document/server-side/chatroom_custom_attribute_set_force.html | 服务端 REST | 强制覆盖属性 `.../user/{username}/forced`（抱麦用） |
| E22 | /document/server-side/chatroom_custom_attribute_get.html | 服务端 REST | `POST /metadata/chatroom/{id}` 读取、100 次/秒 |
| E23 | /document/server-side/message_chatroom.html | 服务端 REST | 服务端发聊天室消息、`to` ≤10 个房间、5KB |
| E24 | /document/server-side/chatroom_member_mute.html | 服务端 REST | 禁言时长语义 |
| E25 | /document/server-side/chatroom_member_remove_single.html | 服务端 REST | 移除成员 |
| E26 | /document/server-side/chatroom_delete.html | 服务端 REST | 解散房间（App Token 调用） |
| E27 | /document/server-side/chatroom_announcement_update.html | 服务端 REST | 公告 512 字符 |
| E28 | /document/server-side/chatroom_admin_add.html | 服务端 REST | 管理员上限 100 |
| E29 | /document/server-side/chatroom_member_blocklist_add_single.html | 服务端 REST | 黑名单 |
| E30 | /document/server-side/easemob_app_token.html | 服务端 REST | App Token |
| E31 | /document/server-side/easemob_user_token.html | 服务端 REST | User Token |
| E32 | /document/server-side/account_register_authorized_single.html | 服务端 REST | 注册报文为数组、字段限制 |
| E33 | /document/server-side/account_register_authorized_batch.html | 服务端 REST | 批量注册 |
| E34 | /value-added/moderation/moderation_enable.html | 增值服务 · 内容审核 | 开通路径与自定义消息审核前置 |
| E35 | /value-added/translation/message_translation_overview.html | 增值服务 · 消息翻译 | 仅文本、单次 10,000 字符 |
| E36 | /value-added/translation/message_translation_text_rest.html | 增值服务 · 消息翻译 | `POST /translate`、100 次/秒 |
| E37 | /value-added/translation/message_translation_language_list_rest.html | 增值服务 · 消息翻译 | 语言列表接口 |
| E38 | /value-added/stt/voice_to_text_web.html | 增值服务 · 语音转文字 | Web 接口、10MB/60 秒/50 次 |
| E39 | /value-added/stt/voice_to_text_android.html | 增值服务 · 语音转文字 | Android `voiceMessageToText` |
| E40 | /value-added/stt/voice_to_text_ios.html | 增值服务 · 语音转文字 | iOS `voiceMessageToText:completion:` |
| E41 | /value-added/push/push_send_notification.html | 增值服务 · 即时推送 | 推送接口、strategy 取值 |
| E42 | /value-added/push/push_notification_config.html | 增值服务 · 即时推送 | 推送字段上限 |
| E43 | /value-added/push/push_activate.html | 增值服务 · 即时推送 | 开通路径：增值功能 > 消息推送 > 即时推送、订阅入口 |
| E44 | /product/console/purchase_value_added.html | 控制台 · 实时音视频 | 实时音视频服务开通入口与服务信息 |
| E45 | /product/console/app_manage.html | 控制台 · 应用管理 | 应用概览：开发配置、应用基本信息与服务开通信息的查看入口 |
| S01 | https://docs.shengwang.cn/api-reference/api-ref/rtc/query-user-list | 声网 · API 参考 | 频道用户列表 |
| S02 | https://docs.shengwang.cn/api-reference/api-ref/rtc/query-host-list | 声网 · API 参考 | 频道主播列表（对账用） |
| S03 | https://docs.shengwang.cn/reference/sdks | 声网 · SDK 下载 | Android 音频 SDK v4.7.1、包名 |
| S04 | https://docs.shengwang.cn/reference/faq/other/chatroom | 声网 · FAQ | 鬼麦成因、音量控制、音频共存参数 |
| S05 | https://docs.shengwang.cn/api-reference/rtc/android/rtc-api-overview | 声网 · API 参考 | Android 频道、角色、音频 API 概览；`joinChannel[2/2]` 带 `ChannelMediaOptions` |
| S06 | https://docs.shengwang.cn/api-reference/rtc/ios/rtc-api-overview | 声网 · API 参考 | iOS `joinChannel(byToken:channelId:uid:mediaOptions:)`、`updateChannelMediaOptions` |
| S07 | https://docs.shengwang.cn/api-reference/rtc/harmonyos/rtc-api-overview | 声网 · API 参考 | 鸿蒙 `joinChannelWithOptions`、`setClientRole`、`startAudioMixing` |
| S08 | https://docs.shengwang.cn/api-reference/rtc/ios/audio/audio-basic | 声网 · API 参考 | iOS 音量回调 `enableAudioVolumeIndication(_:smooth:reportVad:)` |
| S09 | https://docs.shengwang.cn/realtime-media/rtc/build/audio/audio-effect-mixing | 声网 · 集成指南 | Android、iOS、Web 和 HarmonyOS音乐文件播放与 `startAudioMixing` 参数 |
| S10 | https://docs.shengwang.cn/realtime-media/rtc/reference/browser-compatibility | 声网 · 参考 | Web 端静音用 `LocalAudioTrack.setMuted`、移动端音频已知问题 |
| S11 | https://docs.shengwang.cn/introduction/security/sdk-compliance/video-sdk | 声网 · 合规说明 | Android、iOS、Web 和 HarmonyOS `joinChannel` 与 `startAudioMixing` 的官方签名示例 |
| S12 | https://docs.shengwang.cn/realtime-media/rtc/reference/migration-guide | 声网 · 迁移指南 | v4 将媒体流发布控制收敛到 `ChannelMediaOptions` |
| S13 | https://docs.shengwang.cn/api-reference/rtc/android/channel | 声网 · API 参考 | `setClientRole` 相关回调：`onClientRoleChanged`/`onClientRoleChangeFailed`（上麦确认信号） |
| S14 | https://docs.shengwang.cn/api-reference/rtc/android/publishnsubscribe | 声网 · API 参考 | `onAudioPublishStateChanged` 音频发布状态回调（上麦确认信号） |
| S15 | https://docs.shengwang.cn/realtime-media/rtc/build/audio/audio-quick-start/android | 声网 · 集成指南 | Android 纯语音集成：Gradle 坐标 `cn.shengwang.rtc:voice-sdk`、import `io.agora.rtc2`、ProGuard、`RtcEngine.create` 与 `leaveChannel`/`destroy` |
| S16 | https://docs.shengwang.cn/api-reference/rtc/ios/play/audio-mixing | 声网 · API 参考 | iOS `startAudioMixing(_:loopback:cycle:startPos:)` 现行签名 |
| S17 | https://docs.shengwang.cn/api-reference/rtc/ios/enum-errorcodetype | 声网 · API 参考 | 错误码 110：启用 App Certificate 后必须使用 Token |

:::tip
**范围声明：** RTC 客户端的方法签名与参数以上表 S05–S17 及声网官方 SDK 文档为准；文中 RTC 代码为集成示例，不同平台的接口重载差异（如 iOS `startAudioMixing` 的 `cycle` 与 `startPos` 重载）以当前集成版本的 SDK 头文件为准。RTC Token 生成器未纳入上述文档核对范围。
:::

### 术语表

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
