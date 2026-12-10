# 语聊房解决方案开发文档

## 场景名称

先用一句话对齐“做什么”，再决定接哪些能力。

### 场景定义

**语聊房**：一个房间里，房主与管理员控场，若干 **麦上嘉宾** 通过实时音频说话，大量 **观众** 收听并用文字互动。一句话说清业务闭环： **建房 → 进房 → 上麦 → 互动 → 散场**。

房间体验由三条线交织而成，它们的传输机制完全不同，不能混着设计：

- **聊天线（异步，聊天室消息）**：弹幕、表情、礼物、公告、系统通知。允许秒级送达，允许补拉，是房间氛围与转化载体。
- **语聊线（同步，RTC 音频频道）**：上麦说话、背景音乐、弱网对抗。一次断流就冷场，是房间的核心体验。
- **麦位线（结合，聊天室自定义属性 KV + 透传消息）**：申请、邀请、抱麦、踢麦、锁麦、换麦。它决定“谁在说话、谁能说话”，是两条线的粘合剂。

技术上四层组合： **聊天室负责消息与麦位状态**， **RTC 负责音频媒体**， **你的 App Server 负责房间、麦序仲裁与风控**，客户端只做渲染与互动。

### 业务形态与常见变体

business_form_variant.png

:::tip
主线形态取 **交友语聊房（1 个房主麦 + 8 个嘉宾麦 + 观众席）**。情感电台、游戏开黑房、相亲房按 [开发与集成](#开发与集成) 模块裁剪即可；K 歌房的合唱打分、直播推流不在覆盖范围。
:::

### 场景拆解：三条主线

三条线的技术栈、时延要求、容错策略不同，分开设计才不会互相拖累。

| 维度 | 聊天线（聊天室消息） | 语聊线（RTC 音频频道） | 麦位线（KV + 信令） |
| --- | --- | --- | --- |
| 触发方式 | 进房、发言、送礼、公告 | 上麦成功、被抱上麦 | 点“上麦”、房主邀请/抱麦 |
| 依赖组件 | IM 长连接 + 聊天室 | RTC 频道（全房间单频道） | 聊天室自定义属性 KV + 透传消息（CMD） |
| 典型时延 | 秒级送达即可，允许补拉 | 200–400ms，抖动立刻可感知 | 秒级同步，但必须全房间一致 |
| 断线处理 | 重连后补拉历史消息 | 断线重连恢复收听/发言 | 离线超 2 分钟自动退出聊天室，麦位随之释放 |
| 内容形态 | 文本、表情、图片、自定义礼物卡 | 音频轨 + 背景音乐混音 | 麦位序号、状态、占用者、麦序 |
| 核心指标 | 送达率、互动率、礼物转化率 | 上行丢包率、卡顿率、在麦时长 | 上麦成功率、麦位状态一致率 |
| 常见失败 | 消息被审核拦截、被禁言、消息洪峰 | 无声、回声、断流 | 状态不同步、重复占麦、僵尸麦 |

### 细分场景矩阵

同一个“语聊房”实际由下面这些子场景组合而成。逐行确认哪些在范围内，可以直接得到功能清单与工作量。

| 细分场景 | 所属主线 | 用户诉求 | 关键能力 | 对应小节 |
| --- | --- | --- | --- | --- |
| 建房与房间浏览 | 服务端 | 一键开房、大厅有房可逛 | REST 建房、房间列表、频道映射 | [房间管理与服务端](#房间管理与服务端) |
| 进房与状态同步 | 结合 | 进房立刻看到麦位图与公告 | 加入聊天室、拉取属性 KV、加入 RTC 频道 | [客户端 IM 集成](#客户端-im-集成)、[房间生命周期与成员事件](#房间生命周期与成员事件)、[频道模型与角色](#频道模型与角色) |
| 弹幕与表情互动 | 聊天线 | 说话被看到，氛围热烈 | 聊天室文本/表情消息 | [消息类型与礼物卡片](#消息类型与礼物卡片) |
| 礼物打赏 | 聊天线 | 送礼有动效、能上榜 | 自定义消息、服务端记账 | [消息类型与礼物卡片](#消息类型与礼物卡片) |
| 申请上麦 | 麦位线 | 举手，房主批准即说话 | 透传消息（CMD）信令 + 服务端写 KV | [信令表](#信令表) |
| 邀请与抱麦 | 麦位线 | 房主拉人活跃气氛 | 邀请信令、强制占麦 | [信令表](#信令表) |
| 麦位管控 | 麦位线 | 禁麦、锁麦、踢麦有秩序 | KV 状态机、角色校验、REST 兜底 | [信令表](#信令表)、[并发冲突与仲裁规则](#并发冲突与仲裁规则) |
| 背景音乐与音效 | 语聊线 | 放歌、鼓掌音效烘托气氛 | RTC 混音、音效播放 | [背景音乐、音效与音频路由](#背景音乐音效与音频路由) |
| 房间秩序 | 聊天线 | 广告刷屏、骂人能被管住 | 禁言、踢出、黑名单、内容审核 | [房间秩序：禁言、踢出、黑名单](#房间秩序禁言踢出黑名单)、[内容审核](#内容审核) |
| 跨语言房间 | 聊天线 | 海外用户弹幕互通 | 消息翻译 | [消息翻译](#消息翻译) |
| 离线召回 | 服务端 | 关注的主播开播能收到提醒 | 即时推送、通知路由 | [推送与离线召回](#推送与离线召回) |

:::tip
**排期建议：** 先做“进房 + 收听 + 弹幕”最小闭环（[房间生命周期与成员事件](#房间生命周期与成员事件)、[频道模型与角色](#频道模型与角色)、[消息类型与礼物卡片](#消息类型与礼物卡片)），再做麦位线（[麦位线：KV 状态与信令](#麦位线kv-状态与信令)），最后补礼物、音乐、推送。每一行都能独立验收，不要等全部做完再联调。
:::

## 概览

三条线的链路、架构、能力清单与方案取舍。

### 场景说明

一次完整的语聊房会话有五个阶段：

1. **建房配置**：服务端创建聊天室，约定 RTC 频道名，初始化麦位属性。
2. **进房入座**：客户端加聊天室、拉属性、以观众角色加入频道收听。
3. **上麦发言**：申请/邀请信令 → 服务端写麦位 → 客户端切主播角色发布音频。
4. **房间互动**：弹幕、礼物、麦位变更、背景音乐。
5. **散场归档**：下麦释放、退房、销毁房间、数据落库。

三条链路的失败原因完全不同：聊天看 **送达与秩序**，语聊看 **音质与稳定**，麦位看 **一致性**。每一种失败都要有明确状态与 UI 反馈，否则用户会重复申请、反复进出，把失败率放大。

### 用户旅程

user_journey.png

### 技术架构

整套方案四层结构，一次“进房 → 上麦 → 说话”依次穿过四层，任何一层异常都会以不同的失败原因回到界面。

- **客户端层（Web/iOS/Android/HarmonyOS）**：IM SDK 负责登录、聊天室消息与属性 KV 监听；RTC SDK 负责采集、混音、播放，默认以观众角色入会；业务 UI 承载麦位图、弹幕区、礼物面板、申请列表与管理菜单。
- **聊天室**：房间消息通道与麦位状态总线。自定义属性 KV 承载麦位，变更实时广播；透传消息（CMD）承载申请/邀请等动作信令；禁言、踢人、黑名单维护秩序。
- **RTC**：音频媒体通道，全房间共用一个频道，提供音频轨、角色切换（观众/主播）、混音与弱网对抗。
- **App Server**：账号与 Token 服务、房间服务、麦位仲裁（并发占麦裁决、与 RTC 在线状态对账）、礼物记账、审核处置。

两条数据路径必须分清：

- **状态同步走 KV**：麦位图、房间模式、公告版本这类“当前态”，以聊天室属性为准。进房先全量拉取，之后靠属性变更回调增量刷新；断线重连后重新拉取即可自愈。
- **动作请求走消息**：申请上麦、邀请、抱麦这类“瞬时动作”，用透传消息（CMD）投递给房主/服务端，处理结果落进 KV 再广播。消息丢了只影响这一次操作，KV 不一致才会搞乱整个房间。

architecture.png

:::tip
**设计口诀：**“状态进 KV，动作走消息，说话走 RTC”。需要全房间一致的画面只信 KV；需要某人响应的请求才走消息；声音一律走 RTC 频道。
:::

### 能力清单

| 能力 | 承载组件 | 必要性 | 说明 |
| --- | --- | --- | --- |
| 聊天室创建/加入/退出 | IM（REST + SDK） | 必须 | 房间容器；建房走服务端 REST，加入走客户端 SDK |
| 聊天室消息收发 | IM | 必须 | 文本/表情/图片/自定义礼物，弹幕载体 |
| 聊天室自定义属性（KV） | IM | 必须 | 麦位状态同步，本方案核心机制 |
| RTC 音频频道 | RTC SDK | 必须 | 全房间单频道，观众只订阅 |
| 上麦/下麦（角色切换） | RTC SDK | 必须 | audience ⇄ broadcaster |
| 透传消息（CMD）信令 | IM | 必须 | 申请上麦、邀请、抱麦等一次性动作 |
| 聊天室成员管理 | IM（REST） | 必须 | 禁言、踢出、黑名单、管理员 |
| 背景音乐与音效 | RTC SDK | 强建议 | 放歌、暖场音效 |
| 内容审核 | 增值服务 | 强建议 | 文本/图片/音频消息审核 |
| 离线推送 | IM 离线推送 | 不适用 | 聊天室不支持离线推送与离线消息；开播提醒、被@触达改用即时推送 |
| 即时推送 | 增值服务 | 强建议 | 开播提醒、活动召回、全服公告 |
| 消息翻译 | 增值服务 | 可选 | 跨语言弹幕互译 |
| 语音转文字 | 增值服务 | 可选 | 语音消息转文本 |

### 方案选型：为什么是聊天室 + KV 麦位 + RTC

语聊房有三种常见搭法。要先说清一点： **观众听、主播说，三种搭法都由 RTC 的 `audience`/`broadcaster` 角色直接提供**，差别不在音频本身，而在 **房间容器、麦位状态、互动消息** 由谁承载。

| 维度 | 纯 RTC 频道 | IM 群组 + RTC | 聊天室 + KV 麦位 + RTC（本方案） |
| --- | --- | --- | --- |
| 房间容器 | 无，房间列表与在线人数要另建 | 群组，进群即成员，成员管理成本高 | 聊天室，进出轻量，观众不占群组配额 |
| 观众与麦上身份 | RTC 角色齐全，但“谁在几号麦”无记录 | RTC 角色齐全，群成员身份与麦位无对应 | RTC 角色 + 聊天室成员身份，麦位归属由 KV 记录 |
| 麦位状态 | 无存储，需自建并处理断线残留 | 无存储，需另建表并自行全量广播 | 聊天室自定义属性 KV：服务端写入即全房间广播，`autoDelete` 随人离房释放 |
| 单房间规模 | 受 RTC 频道规格约束，大厅人数另算 | 受群成员上限约束，万人房要拆多群 | 聊天室单房间万人级在线（上限以 [使用限制](/product/limitation.html) 为准） |
| 互动消息 | 无，需另接 IM | 群消息，没有“只投在线用户”的弹幕语义 | 聊天室消息：弹幕、公告、禁言、优先级原生支持 |
| 主要成本 | 房态、麦位、弹幕全部自建 | 观众与麦位语义缺失，仍要补 IM 能力 | 只需自研麦位状态机（[麦位线：KV 状态与信令](#麦位线kv-状态与信令) 给完整方案） |

真正拉开差距的是三条硬指标，按顺序核对即可得出结论：

1. **麦位状态是否要全房间强一致、且能兜底**——只有 KV 满足：服务端一次写入即向全房间广播，属性以占麦者账号设置、`autoDelete` 处理断线残留；纯 RTC 要自建存储与广播，群组方案还要另建表。
2. **弹幕、礼物、公告是否高频**——只有聊天室消息原生支持，并带高/普通/低优先级与丢弃策略；纯 RTC 没有消息通道，群消息也没有“只投在线用户”的语义。
3. **房间是否要万人级在线、观众频繁进出**——聊天室进出轻量，不占群组成员配额；群组按成员制管理，万人房要拆群维护。

:::tip
**结论：** 本方案选第三种。官方 [语聊房麦位管理](/v4/android/message_send.html#语聊房麦位管理) 同样推荐用聊天室自定义属性存麦位。若产品只做无麦位、无弹幕的纯语音连麦，纯 RTC 更省；但只要涉及麦位玩法或弹幕互动，前两种都要在状态一致性与消息能力上返工。
:::

## 快速开始

先用一条能返回 User Token 的接口把客户端跑起来，再依次打通“加房 → 收消息 → 入会收听 → 上麦”。

### 准备工作

- 一个环信即时通讯 IM 应用：控制台创建应用后拿到 **App Key**、`Client ID`、`Client Secret`。
- **RTC 服务**：在环信控制台开通 **实时音视频** （应用 → 管理 → **服务开通 > 增值服务 > 实时音视频**，点“立即开通”）。
- **RTC 凭证**：`App ID` 与 Token 鉴权密钥在环信控制台的 **应用管理/实时音视频配置** 中获取（入口以控制台实际展示为准），也可由商务协助核对；不需要注册其他平台账号。
- **RTC SDK**：客户端集成 **声网官方 RTC SDK**，SDK 下载、API 与集成文档一律以 [声网官网](https://docs.shengwang.cn/reference/sdks) 为准。
- 客户端环境：Android Studio（JDK 17+、targetVersion 33+、API 21+）、Xcode（iOS 10+）、Node.js（Web）、DevEco Studio NEXT（HarmonyOS API 12+）。
- 服务端环境：JDK 17+（示例只用 JDK 自带 `java.net.http`，无第三方依赖）。

:::tip
**凭证边界：** `Client Secret`、`App Token`、RTC Token 鉴权密钥（App Certificate）只能保存在服务端，绝不能下发到客户端；客户端只拿 **用户 ID + User Token + RTC App ID** （以及按需的 RTC Token）。
:::

### 获取凭证与最小服务端

先看两条接口的实际报文：App Token 换 User Token。App Token 有效期由服务端控制，生产环境必须缓存复用，不要每次登录都新建。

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
**易错点：** 注册用户的请求体是 **数组**，且只接受 `username` 与 `password` 两个字段；传对象或塞 `nickname` 会被拒。昵称、头像走用户属性，不要塞进注册报文。
:::

服务端参考实现：App Token 进程内缓存 + 401 自动重建 + 授权注册（数组报文）+ 换发 User Token。零第三方依赖，是 **骨架写法不是生产实现**，生产改造清单见 [生产化边界](#生产化边界)。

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

    /** 用业务身份换 IM User Token，前端拿到后直接喂给 SDK 登录。 */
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

### 跑通第一个语聊房（Android/iOS/Web/HarmonyOS）

五步：初始化并登录 → 服务端建房并预设麦位 → 加入聊天室 → 以观众角色加入 RTC 频道 → 房主开播上麦。四端任选，互测请用不同 `userId`；同账号多端登录会互踢。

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

**步骤 2：服务端建房并预设麦位** （客户端不建房、不写 KV，直接调你的接口）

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

8 个嘉宾麦的空位不写 key（空麦即无属性），初始化只需 `seat_0` 与 `seat_mode` 两个 key，远低于单次 10 个 key 的上限；完整字段与批量初始化口径见 [建房流程](#建房流程)。`autoDelete=DELETE` 表示房主退房时自动释放 `seat_0`；抱麦写他人麦位时必须用 `/forced` 接口、以占麦者账号写入（见 [信令表](#信令表)）。

**步骤 3：加入聊天室并拉取麦位 KV**

::: tabs#code

@tab Android

```kotlin
// 加入聊天室：成功回调里的 room 含当前成员列表
EMClient.getInstance().chatroomManager()
    .joinChatRoom(roomId, object : EMValueCallBack<EMChatRoom> {
        override fun onSuccess(room: EMChatRoom) {
            // 进房后立刻拉麦位 KV（见 4.7）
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
// 加入聊天室；成员事件监听见 4.5.1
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
// v4 起入会统一走 ChannelMediaOptions；channelName 由服务端下发，客户端不自行拼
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
**两条最容易踩的坑：** ① 观众一定先设置 `audience` 角色再入会，否则会误采集、把环境音推进房间；② 频道名统一由服务端下发，客户端不要用房间名、城市名等可猜字符串自行拼接。<br/>
**Token 为空只适用于调试：** 仅当环信控制台未启用 App Certificate 时，RTC Token 才允许传空字符串；一旦启用证书，必须由服务端用 RTC Token 鉴权密钥签发，客户端不得内置密钥。
:::

**步骤 5：房主开播上麦** （房主切到主播角色，其余端保持观众）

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

房主也可以直接把步骤 4入会时的角色换成 `broadcaster`，省去二次切换。开播成功后麦位图由步骤 2写入的 `seat_0` KV 驱动，不需要再发消息；观众申请上麦、审批与失败回滚的完整链路见 [上下麦流程与失败处理](#上下麦流程与失败处理) 与 [信令表](#信令表)，主播端工作台的界面与操作清单见 [主播端工作台](#主播端工作台)。

### 跑通第一条聊天室消息（Android/iOS/Web/HarmonyOS）

聊天室消息的关键是 **显式指定 chatRoom 类型**，否则会被当成单聊发不出去。四端的类型常量不同，不要跨端复制。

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
| 服务端 | JDK 17+ | 示例零第三方依赖 |

:::tip
**端能力差异：** 四端按同一架构落地，差异集中在 SDK 类名、事件名与系统权限申请；RTC 只分纯音频 SDK 与全量音视频 SDK，语聊房选纯音频版即可。鸿蒙端的 IM 能力与其余三端对齐，麦位 KV 与消息接口都能用。
:::

### 自检清单

请检查如下几项，确保满足如下条件后，再进入 [开发与集成](#开发与集成)。

- 服务端能稳定返回 `userId` + `userToken`，App Token 有缓存、401 能自愈。
- 客户端登录成功后能看到聊天室列表或直接进入指定房间。
- 进房后 1 秒内渲染出麦位图（说明 KV 全量拉取成功）。
- 能发出一句聊天室消息，另一台设备 2 秒内收到并上屏。
- 观众入会后没有回声（说明没有误开采集）。
- 杀掉 App 再进来，麦位图与房间状态和退出前一致（说明状态只依赖 KV，没有本地残留）。

## 开发与集成

按模块顺序落地：选路线 → 账号鉴权 → IM 接入 → 聊天线 → 语聊线 → 麦位线 → 房间服务 → 推送 → 质量与上线检查。

### 集成顺序

integration_sequence.png

依赖关系是硬的： **IM 登录是麦位 KV 与信令的前提，麦位状态是上麦与音频发布的前提**。不要先做“点一下就能说话”的假上麦——没有 KV 仲裁，两个用户会同时占同一个麦位，且谁都不知道自己错了。

### 落地路线：一条主链路

选型对比见 [方案选型：为什么是聊天室 + KV 麦位 + RTC](#方案选型为什么是聊天室-kv-麦位-rtc)。本方案只有一条主链路： **服务端建房（聊天室 + 频道名）→ 客户端加入聊天室 → 以观众角色进入 RTC 频道 → 上麦时切主播角色**。下面四条是采用本方案的硬条件，缺一条就说明业务形态不匹配：

- 有“观众”角色，观众只听不说。
- 麦位数固定，需要锁麦/禁麦/换麦/抱麦。
- 需要弹幕、礼物、公告、榜单。
- 需要房主 + 管理员的层级管控。

:::tip
**边界：** 如果业务是全员平等发言、没有观众与麦位，用 IM 群组 + RTC 频道即可，不必引入麦位状态机；但不要在本方案里再叠一套群组成员状态，否则同一房间会有两套“谁在说话”的真相。
:::

### 账号与鉴权

#### 用户体系与 Token 换发

IM 账号即业务账号：`userId` 直接使用你系统内的用户 ID，避免二次映射。登录流程固定为三步：

1. 业务登录成功 → 服务端确认/注册 IM 用户（`POST /users`，数组报文）。
2. 服务端用 App Token 换发该用户的 User Token（`POST /token`，`grant_type=inherit`）。
3. 客户端拿 `userId + userToken` 调 `loginWithToken`，不要传密码。

Token 失效的处理只有一条正确路径： **服务端换发新 Token → 客户端 SDK 重连登录**。不要让客户端自己拼 App Token，也不要把 `Client Secret` 打到包里。

#### RTC Token

RTC 侧的身份与 IM 侧要能对上账，建议 `uid` 直接使用 IM 用户 ID 的稳定数字映射（如用户 ID 的哈希或业务自增 ID），并落库保存映射关系，用于 [与 RTC 在线状态对账：消灭僵尸麦与鬼麦](#与-rtc-在线状态对账消灭僵尸麦与鬼麦) 的在线状态对账。

:::tip
RTC Token 生成器的具体函数签名不在这里展开——它不在本次核对范围内，以官方 SDK 文档与示例工程为准。工程约定是确定的： **Token 只在服务端签发，频道名与 uid 由服务端决定，客户端原样使用，有效期覆盖单次会话即可**。
:::

#### 生产化边界

| 骨架做法 | 生产要求 |
| --- | --- |
| App Token 存进程内变量 | 放 Redis，多实例共享，带过期与刷新锁 |
| 手工拼 JSON | 用 Jackson/Gson，避免注入与转义问题 |
| `userStore` 存内存密码 | 存业务库，密码不落 IM 侧明文 |
| 无频率控制 | 登录接口限流，注册仅首次调用 |
| Token 有效期写死 3600 | 按会话时长与安全策略配置 |

### 客户端 IM 集成

四端初始化与登录的写法不同， **不要跨端复制代码**：Android 是 `EMClient`，iOS 是 `EMClient.shared()`，Web 是 `WebIM.connection`，HarmonyOS 是 `ChatClient`。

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
**登录后的必做动作：** Android 需调用 `loadAllConversations()` 与 `loadAllGroups()`，否则主页面可能读到空会话；所有 SDK 操作都必须在登录成功之后发起。
:::

### 聊天线：聊天室消息与互动

#### 房间生命周期与成员事件

房间由服务端创建与销毁，客户端只负责加入/退出和响应事件。一条关键规则： **普通成员离线超过 2 分钟会自动退出聊天室** （房主/管理员默认在聊天室白名单中，不受这条限制），因此“他还在不在”只能由事件与 KV 判断，不能靠客户端本地列表。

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
// 属性事件不携带完整键值，收到后统一回拉一次，避免依赖未文档化字段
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
**鸿蒙属性回调要真机验证：** 官方文档里 `onAttributesUpdate`/`onAttributesRemoved` 的监听归属存在两种口径（`room_attributes` 与 `room_manage` 监听列表），不同版本可能不一致。上线前必须在真机验证；若回调收不到，回退为“CMD/自定义消息通知 + 收到后全量拉取 KV + 30 秒周期对账”，不要只依赖单一回调。
:::

聊天室与 RTC 是两条连接，退房要分别收尾。RTC 侧先离频道再销毁引擎，销毁后引擎实例不可复用：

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

弹幕用文本消息，礼物与玩法用 **自定义消息** （`event` 标明动作，`params` 带业务字段）。服务端记账与消息展示要解耦： **消息只负责让所有人看见，钱和余额只走服务端**。麦位动作不在这里：它走 **透传消息（CMD）**，只用于通知对端执行动作，不展示、不落本地库，字段见 [信令表](#信令表)。

| 用途 | 消息类型 | 关键字段 | 说明 |
| --- | --- | --- | --- |
| 弹幕、欢迎语 | 文本 | `msg`、`ext.role` | 高频，注意 20 条/秒上限 |
| 表情、贴纸 | 文本/图片 | `ext.stickerId` | 建议用 `ext` 传表情 ID，不传图 |
| 礼物动效 | 自定义 | `customEvent="gift"`、`customExts{giftId,num,sender}` | 客户端收消息播动画，服务端另记账 |
| 系统提示 | 自定义 | `customEvent="room_notice"` | 上下麦、被管理、房间变更 |
| 麦位信令 | 透传（CMD） | `action="seat_apply"` 等 | 见 [信令表](#信令表)，不落本地库、不支持撤回，仅点对点/房主处理 |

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

单个聊天室 **每秒超过 20 条消息会触发丢弃**：先丢低优先级，再按发送时间丢后来的。房间越热越要分级，否则礼物、公告、麦位动作会被弹幕挤掉。

- 弹幕、普通聊天：普通优先级。
- 礼物、房主公告、系统提示：高优先级。
- 麦位控制（申请/批准/邀请/抱麦/踢麦）：高优先级——进房洪峰时不能排在弹幕后面。
- 统计、埋点类旁路消息：低优先级，允许丢。

:::tip
**设计边界：** 优先级只是“相对更容易留下”，不是必达。高价值操作（送礼、上麦）必须以服务端结果为准，不能只靠消息送达判断成功。
:::

#### 房间秩序：禁言、踢出、黑名单

管理动作全部走 REST，由服务端发起，客户端只负责提交请求与刷新界面。

| 动作 | 方法 | 关键参数/说明 |
| --- | --- | --- |
| 禁言成员（支持批量） | `POST /chatrooms/{chatroom_id}/mute` | `mute_duration` 毫秒；`0` 解除禁言，`-1` 永久禁言 |
| 移除单个成员 | `DELETE /chatrooms/{chatroom_id}/users/{username}` | 被移除者收到“被移出”事件（Android `onRemovedFromChatRoom`、iOS `didDismissFromChatroom`、Web `removeMember`、鸿蒙 `onRemovedFromChatroom`） |
| 加入黑名单 | `POST /chatrooms/{chatroom_id}/blocks/users/{username}` | 黑名单成员无法再加入该房间 |
| 添加管理员 | `POST /chatrooms/{chatroom_id}/admin` | 房主+管理员最多 100 人 |
| 更新公告 | `POST /chatrooms/{chatroom_id}/announcement` | 公告上限 512 字符 |
| 解散房间 | `DELETE /chatrooms/{chatroom_id}` | App Token 调用，接口本身不校验房主身份，业务侧自行校验 |

:::tip
**口径要写进产品文案：** IM 的“禁言”只拦消息发送，不拦 RTC 音频——要让人在麦上闭嘴，必须同时下麦或在 RTC 侧静音；“踢出”后对方还可重新进房，要防复发必须同时加黑名单。
:::

### 语聊线：RTC 音频频道与上下麦

:::tip
**SDK 与凭证来源：** RTC SDK 从声网官网下载并按官方集成文档接入；`App ID` 与 Token 鉴权密钥在环信控制台开通实时音视频后获取。两者不混：SDK、API 与示例看声网，账号、开通与用量走环信。
:::

#### 频道模型与角色

全房间共用一个频道，频道名由服务端签发（如 `room_{chatroomId}`）。角色只有两种：

- **观众（audience）**：只订阅音频，不发布。进房默认角色，必须显式设置。
- **主播（broadcaster）**：发布自己的音频，房间内其他人自动订阅。

上麦的本质就是一次 **角色切换**，不是重新入会。原生端切角色会自动开始发流，所以先 `muteLocalAudioStream(true)` 再切角色，能避免切换瞬间漏音，下麦反之。Web 端观众本来就不发布轨道，没有漏音窗口：上麦流程是“创建麦克风轨道 → 切 host → publish”，静音用轨道级 `micTrack.setMuted(true)`，不存在 `muteLocalAudioTrack` 这类客户端级接口。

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

**下麦不是一次静音。** 四端顺序一致：先停发流（`publishMicrophoneTrack=false`，Web 端 `unpublish` 后销毁本地轨道），再切回观众，最后向服务端发 `seat_leave`（见 [信令表](#信令表)）释放 `seat_n`。若用户直接断网或杀进程，由 KV 的 `autoDelete` 在离房时兜底清理——服务端不能依赖客户端一定发出 `seat_leave`。

官方参考：[Android API 概览](https://docs.shengwang.cn/api-reference/rtc/android/rtc-api-overview)、[iOS API 概览](https://docs.shengwang.cn/api-reference/rtc/ios/rtc-api-overview)、[HarmonyOS API 概览](https://docs.shengwang.cn/api-reference/rtc/harmonyos/rtc-api-overview)、[Web API 参考入口](https://docs.shengwang.cn/api-reference/api)；`updateChannelMediaOptions` 与 `setClientRole` 均在“频道相关”分组。

:::tip
**三个必须统一的口径：** ① uid 必须是服务端映射的稳定数字，不能每次随机；② 频道名全房间唯一且由服务端下发；③ 角色切换必须带幂等与超时，切失败要回滚 UI 状态，否则会出现“麦位显示在麦上、实际没声音”。
:::

#### 音频参数与首帧体验

语聊房只需要音频，优先选纯音频 SDK 减小包体。参数按“先能听清、再谈音质”的顺序调：

| 场景 | 建议 | 说明 |
| --- | --- | --- |
| 普通语聊 | 单声道、16kHz 及以上采样率、语音场景 | 兼顾清晰度与带宽 |
| 音乐/电台房 | 立体声、更高采样率、音乐场景 | 需要放歌时切换 |
| 弱网 | 降低码率、开启弱网对抗 | 优先保连续，不追高音质 |
| 进场体验 | 先渲染麦位图再出首帧音频 | 画面先到，避免“有声无人”的空白页 |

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

一次上麦要穿过三个系统，任何一步失败都要回到“观众”这一确定状态：

1. **仲裁**：服务端检查麦位空闲、用户未被禁麦、房间允许上麦，写 KV 占用。
2. **切角色**：客户端以主播角色发布音频；失败则回滚角色并通知服务端释放 KV。
3. **确认**：KV 回调到达，且本地收到 RTC 的 `onClientRoleChanged`（已切主播）与 `onAudioPublishStateChanged(channel, oldState, newState, elapseSinceLastState)` 且 `newState == Constants.PUB_STATE_PUBLISHED`（鸿蒙为 `Constants.StreamPublishState.PUBLISHED`，Web 为 `publish()` resolve），才把 UI 置为“在麦”。观众早已加入频道，切角色不会再次触发 `onJoinChannelSuccess`，不能拿它当上麦成功信号。

| 失败点 | 表现 | 处置 |
| --- | --- | --- |
| 麦位已被占 | 服务端返回占麦失败 | 提示“手慢了”，刷新麦位图 |
| 被禁麦 | 服务端拒绝 | 提示禁麦剩余时长 |
| RTC 发布失败 | 角色是主播但无音频 | 5 秒超时回滚为观众，服务端释放麦位 |
| 网络断开 | 断线重连 | 重连成功后重新拉 KV 校对状态，不一致则退出频道重进 |

申请上麦的成功路径与 RTC 发布失败的回滚路径如下。回滚释放必须带 `reqId`（与本次占麦请求关联），服务端按 `seat_n.uid == A` 且 `reqId` 匹配做 CAS，通过后才删 KV，避免误删已换人的麦位：

mike_application.png

官方参考：`setClientRole` 的回调行为见 [频道相关](https://docs.shengwang.cn/api-reference/rtc/android/channel)——本地切角色成功触发 `onClientRoleChanged`，失败触发 `onClientRoleChangeFailed`；音频发布状态见 [发布和订阅](https://docs.shengwang.cn/api-reference/rtc/android/publishnsubscribe)。各端回调名以对应平台的 API 概览为准。

#### 背景音乐、音效与音频路由

放歌、鼓掌音效是氛围的关键，但它们直接影响“谁能听到什么”，必须给房主可控开关：

- **播放背景音乐**：房主端播放，房间内其他人可听；不想让别人听到自己说话时，可把采集音量置 0，只留背景音乐。
- **只想听背景音乐、不想听人声**：房主播放时把采集音量置 0 是官方给出的解法；反过来，不想听某个说话者可单独把其播放音量置 0。
- **音效**：鼓掌、入场音效走短音效通道，避免和背景音乐抢资源。
- **第三方播放器共存**：接入第三方播放器时，入会前调用 `setParameters("{\"che.audio.keep.audiosession\":true}")`，避免相互打断；需要与其他 App 音频共存时用 `setParameters("{\"che.audio.mix_with_others\":true}")`。
- **音频路由**：Android 切后台或插入耳机时路由会变，需监听路由变化并恢复外放/听筒状态。

::: tabs#code

@tab Android

```kotlin
// RTC 集成示例：方法名与参数以官方 SDK 文档与示例工程为准
// 与第三方播放器共存：入会前设置，避免互相打断
rtc.setParameters("{\"che.audio.keep.audiosession\":true}")
// 房主放歌：其他人能听到背景音乐（v4 签名：filePath, loopback, cycle, startPos）
rtc.startAudioMixing(musicPath, false, 0, 0)
// 只让别人听到背景音乐、不听我说话
rtc.adjustRecordingSignalVolume(0)

// 不想听某个说话者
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
**坑位提醒：** 背景音乐与语音共用一条音频链路，音量叠加上限只有一份。放歌时把采集音量压到 0，再用 `adjustPlaybackSignalVolume` 调总音量，比在多处分别调音量更不容易爆音。
:::

### 麦位线：KV 状态与信令

这是语聊房最容易做坏的一段。原则只有一条： **麦位状态只有一个真相源——聊天室自定义属性 KV；消息只承载动作请求。** 信令不另建通道：房间状态写 IM 聊天室自定义属性 KV，动作请求走 IM 聊天室透传消息（CMD），两者都在环信 IM 内完成。

#### 麦位数据模型

用“一麦一键”的 KV 结构，value 存 JSON。1 个房主麦 + 8 个嘉宾麦 + 8 个锁麦 key + 1 个房间策略 key，远低于单房间 100 个属性的上限。

| Key | 示例 value | 归属 | 说明 |
| --- | --- | --- | --- |
| `seat_0` | `{"uid":"u_1001","role":"host","state":"on_mic","at":1732000000,"ver":3,"reqId":"r_9f2c"}` | 占麦者 | 0 号房主麦 |
| `seat_1`…`seat_8` | `{"uid":"u_2002","role":"guest","state":"muted","at":1732000010,"ver":7,"reqId":"r_a1b8"}` | 占麦者 | 嘉宾麦，空位不写 key |
| `seat_lock_1`…`seat_lock_8` | `{"locked":true,"by":"u_1001"}` | 房主/管理员 | 锁麦后可被房主抱麦，观众不能自助上麦 |
| `seat_mode` | `{"maxGuest":8,"applyEnabled":true,"ver":12}` | 房主 | 房间级麦位策略 |

`ver` 单调递增，用于写入时比对旧版本；`reqId` 关联本次占麦请求，释放 KV 时必须同时匹配 `uid` 与 `reqId` 才允许删除，防止 A 的旧请求误删 B 的新麦位。

约束来自官方限制，直接决定字段设计：

| 约束 | 数值 | 对设计的影响 |
| --- | --- | --- |
| 单房间自定义属性数量 | 最多 100 个 | 一麦一键可行，不要为每个麦位拆多个 key |
| key 长度 | ≤ 128 字符 | 用短 key，别把 JSON 塞进 key |
| value 长度 | ≤ 4096 字符 | 麦位 value 只放必要字段，头像昵称由客户端本地补 |
| 单次设置属性数量 | 10 个 | 批量初始化麦位要分 2 次调用 |
| 属性设置频率 | 100 次/秒/App Key | 全房间共用额度，麦位变更要做 200ms 合并 |

:::tip
**关键语义（很多人做错）：** 客户端设置属性时 `autoDelete` 决定“ **设置者** 退出聊天室时是否自动删除该属性”。因此， **谁占麦，就用谁的账号作为属性设置者**。这样用户离线超过 2 分钟被自动移出聊天室时，其麦位会被一同释放，不需要额外的清理任务。
:::

#### 信令表

动作走透传消息（CMD，用 `action` 区分类型），处理结果由服务端写入 KV 广播。CMD 用 **定向消息** 只投给需要处理的人（每条最多 20 个接收人），不要全房间广播动作请求；`action` 只放动作名，`seat`、`uid`、`reqId`、`targetUid` 等业务字段全部放消息扩展字段（Android `setAttribute`、iOS `ext`、Web `ext`、HarmonyOS `setExt`）。

| 信令 | action | 方向 | 关键字段 | 处理方 | 落地结果 |
| --- | --- | --- | --- | --- | --- |
| 申请上麦 | `seat_apply` | 观众 → 房主/管理员 | `seat`（期望麦位，可空）、`uid`、`reqId` | 房主/服务端 | 通过：写 `seat_n`；拒绝：回一条拒绝提示 |
| 邀请上麦 | `seat_invite` | 房主 → 观众 | `seat`、`uid`、`reqId`、`ttl` | 被邀请者 | 接受则回 `seat_accept` |
| 接受邀请 | `seat_accept` | 观众 → 服务端 | `seat`、`uid`、`reqId` | 服务端 | 校验后写 KV |
| 主动下麦 | `seat_leave` | 占麦者 → 服务端 | `seat`、`uid`、`reqId` | 服务端 | 按 `uid + reqId` CAS 删除该 key，或 autoDelete 自动释放 |
| 房主抱麦 | `seat_pull` | 房主 → 服务端 | `seat`、`targetUid`、`reqId` | 服务端 | 以 `targetUid` 为设置者强制写 KV |
| 踢下麦 | `seat_kick` | 房主 → 服务端 | `seat`、`targetUid`、`reason` | 服务端 | 删除 KV，并通知被踢者收起麦克风 |
| 锁麦/解锁 | `seat_lock` | 房主 → 服务端 | `seat`、`locked` | 服务端 | 写 `seat_lock_n` |

服务端把上麦/下麦封装成两个内部接口：`POST /seat/assign`（申请通过、接受邀请、抱麦共用，入参 `uid`、`seat`、`reqId`）与 `POST /seat/release`（主动下麦、踢麦共用，入参 `uid`、`seat`、`reqId`）。两者内部再调环信 REST 写/删 KV：`assign` 以 `uid` 作为 username（抱麦加 `/forced`），`release` 先做 `uid + reqId` CAS 再删除。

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
**抱麦的写入归属：** 房主抱 A 上麦时，服务端必须把 `seat_n` 以 **A 的 username** 写入，并且走强制覆盖接口 `PUT /metadata/chatroom/{chatroom_id}/user/{A}/forced`，而不是以房主名义写。否则房主一退房，这个麦位就被一起删掉。<br/>
**为什么用 CMD 而不是自定义消息：** 动作信令只需对端执行一次，不展示、不需要补拉、也不应该撤回；透传消息不落本地库、发送后不可撤回，正合该场景。玩家可见的礼物卡仍用自定义消息（见 [消息类型与礼物卡片](#消息类型与礼物卡片)）。
:::

#### 客户端读写 KV

写只有两种合法入口：占麦者写自己（`autoDelete=true`），或由房主/服务端以 **占麦者身份** 强制写入（客户端 `isForced=true`，REST 把路径里的 `username` 填成占麦者并加上 `/forced` 后缀）。其余写法一律禁止。四端接口见 [Android](/v4/android/room_attributes.html)、[iOS](/v4/ios/room_attributes.html)、[Web](/v4/web/room_attributes.html)、[HarmonyOS](/v4/harmonyos/room_attributes.html) 的自定义属性文档；REST 写入路径见 [设置聊天室自定义属性](/document/server-side/chatroom_custom_attribute_set.html) 与 [强制覆盖](/document/server-side/chatroom_custom_attribute_set_force.html)。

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
// 抱麦必须由服务端以占麦者 username 走 REST PUT /metadata/chatroom/{id}/user/{A}/forced，不能以房主身份写
// 第 4 个参数是 autoDelete（不是 isForced）；这里传 false，避免管理员退房时把纠正后的麦位带走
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

两个人同时抢 3 号麦，靠客户端“先到先得”一定会双占。规则写在服务端，客户端只认 KV：

1. **唯一仲裁方**：服务端串行处理同一房间的麦位请求，按“锁麦优先 → 房主抱麦 → 管理员操作 → 观众申请时间序”裁决。
2. **占麦必须带版本与请求号**：`seat_n` 的 value 同时写 `ver`（单调递增）与 `reqId`（本次请求 ID）；写入时校验旧版本，释放时校验 `uid + reqId`，防止 A 的旧写入覆盖或误删 B 的新上麦。
3. **写后读校验**：服务端写成功后再读一次该 key，确认 `uid` 是自己，避免并发覆盖。
4. **客户端以广播为准**：本地不先渲染成功态；收到 `onAttributesUpdate`/`updateChatRoomAttributes` 再刷新，避免“闪一下又消失”。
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

#### 与 RTC 在线状态对账：消灭僵尸麦与鬼麦

KV 说“他在麦上”，RTC 说“频道里没这个人”——这就是僵尸麦；反过来则是鬼麦。两者都只能靠 **服务端定时对账** 发现。

| 现象 | KV | RTC | 处置 |
| --- | --- | --- | --- |
| 僵尸麦 | 有人在麦 | 频道无此 uid | 释放 KV 或标记“暂时离麦”，等主播重连 |
| 鬼麦 | 麦位空/已下麦 | 频道仍有音频流 | 通知客户端 `leaveChannel`，必要时服务端踢流 |
| 双占 | 两人同麦 | 两人都在 | 按 `ver` 保留后者，前者降为观众 |

对账的数据源是 RTC 频道管理 REST：查询频道内用户列表可拿到 `broadcasters`/`audience`/`audience_total`，只关心主播时用主播列表（仅直播场景）。官方说明这两个接口所需调用频率低，房间多时要按分片轮询，别把所有房间压在同一秒。

```bash
# 查询主播列表（直播场景）：Basic Auth 用 RTC 客户 ID / 客户密钥
curl -X GET 'https://api.sd-rtn.com/dev/v1/channel/user/{appid}/room_{chatroomId}/hosts_only' \
  -H 'Authorization: Basic BASE64(clientId:clientSecret)'

# 响应：{ "success": true, "data": { "channel_exist": true, "mode": 2, "broadcasters": [574332, 1347839] } }
```

```java
// 巡检示例：单房间 10 秒一次；房间多时按分片轮询，避免集中打满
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
**鬼麦的成因已被官方写成 FAQ：** 网络中断后业务服务器把用户移出列表，但 RTC 会在网络恢复时自动重连回原频道，业务侧再也管不到这个用户。官方建议是：失联后标记离线，用户重连时如果已被标记离线，就调用 `leaveChannel` 让其离开原频道。落到本方案： **客户端 30 秒心跳 + 服务端 10 秒对账 + 重连后强制校准 KV**，三道一起上。
:::

#### 主播端工作台

主播端不是另一套 App，而是同一客户端以房主/管理员身份登录后的工作台。它和观众端共用同一条 IM 连接和 RTC 频道，差别只有两处：能开播发流、能看到并处理麦位动作。界面上通常就三块——麦位区、待处理申请、麦位菜单（踢/锁/抱麦）。

| 主播端操作 | 触发方式 | 落到哪一步 | 界面表现 |
| --- | --- | --- | --- |
| 开播 | RTC 切 `broadcaster` 并发麦克风（[跑通第一个语聊房（Android/iOS/Web/HarmonyOS）](#跑通第一个语聊房androidioswebharmonyos) 步骤 5、[频道模型与角色](#频道模型与角色)） | 写入预设的 `seat_0` 之上，不额外占位 | “开播/下播”按钮切换；下播切回观众，`seat_0` 身份保留 |
| 处理申请 | 收 `seat_apply` CMD，点“通过”后调业务服务端分配接口（[上下麦流程与失败处理](#上下麦流程与失败处理)） | 服务端校验空麦、锁麦、上限后 CAS 写 `seat_n` | 申请按到达时间排队；通过/拒绝都回一条提示 |
| 邀请上麦 | 发 `seat_invite`（带 `ttl`） | 对方回 `seat_accept` 后由服务端写 KV | 邀请进入等待态，超时自动撤回 |
| 抱麦 | 点麦位“抱上麦”发 `seat_pull` | 服务端走 `/forced` 以目标用户写入（[信令表](#信令表)） | 目标若无反应直接上麦，无需同意 |
| 踢下麦 | 麦位菜单发 `seat_kick`（带 `reason`） | 服务端删 KV 并通知被踢者停发流、切观众 | 麦位立即清空，被踢者收到理由提示 |
| 锁麦/解锁 | 麦位菜单发 `seat_lock` | 服务端写 `seat_lock_n` | 锁图标；锁定后观众不能自助申请成功，只能被抱麦 |

主播端的最小闭环只有四步：

1. **开播前**：确认 `seat_0`、`seat_mode` 已预设（[建房流程](#建房流程) 建房即写），否则先补写再开播。
2. **进房后**：拉一次全量 `seat_*` 渲染麦位，之后只吃 KV 变更回调（[客户端读写 KV](#客户端读写-kv)），不要轮询、不要本地缓存出第二份麦位状态。
3. **运行中**：CMD 只更新“待办”（新申请、邀请超时）；真正的麦位变化等 KV 回调到了再刷新界面。
4. **每次操作后**：以 KV 回调为唯一成功信号。请求发出但 3 秒内 KV 没变，按失败提示并允许重试；对账与冲突判定交给 [并发冲突与仲裁规则](#并发冲突与仲裁规则)、[与 RTC 在线状态对账：消灭僵尸麦与鬼麦](#与-rtc-在线状态对账消灭僵尸麦与鬼麦)。

:::tip
**全房静音别用本地接口冒充：** 主播端调用 `muteRemoteAudioStream` 只静音自己这一路，其他观众照样听得到。要做“全房禁麦”，正确做法是服务端把该麦位 `state` 改为 `muted`，占麦端收到 KV 后自行 `muteLocalAudioStream(true)`。同理，主播端的按钮隐藏只是界面约束，每个动作仍必须由服务端校验操作者是不是房主/管理员。
:::

### 房间管理与服务端

#### 建房流程

建房只做一次，顺序错了会留下“有聊天室没频道”的半成品：

1. 生成业务房间号 `roomId`，并在你的库中落一条房间记录（房主、麦位策略、封面、标签）。
2. 调 `POST /chatrooms` 创建聊天室，`owner` 填房主 `userId`；`members` 只放普通成员/管理员， **不含房主** （传了就至少 1 个元素，且总数不超过 `maxusers`）。
3. 把 `chatroomId` 写回房间记录； **频道名固定为 `room_{chatroomId}`**，不额外生成，避免两套 ID。
4. 初始化麦位 KV：房主占 `seat_0`，其余麦为空（不写 key）；分 2 次写，每次 ≤10 个 key。
5. 返回客户端：`chatroomId`、`channelName`、RTC Token、麦位快照。

| 建房子段 | 取值建议 | 依据 |
| --- | --- | --- |
| `name` | ≤128 字符 | 官方字段上限 |
| `description` | ≤512 字符 | 官方字段上限 |
| `maxusers` | 按房间档位设（默认 1000，范围 1–10000） | 成员上限 10000 |
| `owner` | 房主 userId | 解散、公告等操作以房主为准 |
| `members` | 普通成员/管理员数组，不含 `owner` | 含房主会报参数错误 |
| `custom`（聊天室扩展信息） | ≤8KB | 放房间标签；麦位状态走自定义属性 KV，不要塞这里 |

:::tip
**一处官方写法不一致：** 创建聊天室 REST 页写 `maxusers` 默认 1000、范围 1–10000；Web SDK 的客户端建房页写默认 200、最大 5000。此处以 **REST 创建页** 为准，且 **建房统一走服务端 REST**，客户端不建房，避免口径分裂。
:::

#### 房间列表与大厅

大厅展示用你自己的房间表（可带封面、热度、标签）。需要从 IM 侧拿公开聊天室时，四端接口不同：

| 端 | 公开聊天室列表接口 | 分页口径 |
| --- | --- | --- |
| Android | `fetchPublicChatRoomsFromServer(pageNum, pageSize)` | `pageSize` 取值 **1–50**，要更多就翻页 |
| iOS | `getChatroomsFromServer(withPage:pageSize:completion:)` | 官方示例 `pageSize: 50`；单页最多 1,000 |
| Web | `getChatRooms({ pagenum, pagesize })` | 官方页说明最多可获取 1,000 个 |
| HarmonyOS | `fetchPublicChatroomsFromServer(pageNumber, pageSize)` | 官方页说明每次最多 1,000 个 |

不要用 IM 房间列表直接当大厅列表：它没有封面、热度、榜单这些业务字段。

#### 散场、销毁与归档

- **用户退房**：先下麦（释放 KV/autoDelete 自动清理）→ 退出 RTC 频道 → 退出聊天室。
- **房主退房**：先转让或直接销毁；不要留下“没有房主”的房间。
- **空房回收**：定时任务扫描“房间内实时在线人数为 0 且持续超过 N 分钟”的房间，调 `DELETE /chatrooms/{chatroom_id}` 解散，并把业务记录置为已结束。
- **归档**：房间记录、礼物流水、举报记录、麦位变更日志分开存；麦位日志至少保留房间 ID、用户 ID、麦位、动作、时间戳，用于纠纷回溯。

### 推送与离线召回

语聊房用推送只做两件事： **关注的主播开播**、 **被邀请上麦**。不要用推送做弹幕，成本高、打扰大。

推送策略按场景选，语聊房常用 `3`（在线走环信通道、离线走厂商通道）：

| strategy | 行为 | 适用 |
| --- | --- | --- |
| `0` | 厂商通道优先，失败走环信通道 | 强触达的开播提醒 |
| `1` | 只走环信通道 | 调试、纯在线场景 |
| `2`（默认） | 只走厂商通道 | 不想占用环信通道 |
| `3` | 在线走环信、离线走厂商 | 语聊房推荐 |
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

推送字段有硬上限，超了会被截断：标题 ≤32 字符、内容 ≤100 字符（一个汉字算两个字符）、`ext` ≤10 个键值对且 ≤1024 字符。跳转需要的房间 ID 放 `ext`，客户端点击时先校验房间是否还在，避免落到已解散的房间。

:::tip
**别把单推和批量搞混：** 上面是单用户推送，目标写在路径 `{target}` 里，body 不带 `targets`；批量推送要用 `POST /{org}/{app}/push/single`，body 里才传 `targets`（≤100 个用户）。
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
| 强制设置自定义属性 | `PUT /metadata/chatroom/{chatroom_id}/user/{username}/forced` | 100 次/秒/AppKey，10 KV/次 | 同上；覆盖他人设置的 key（抱麦用） |
| 获取自定义属性 | `POST /metadata/chatroom/{chatroom_id}` | 100 次/秒/AppKey | `keys` 数组（可选，不传返回全部） |
| 发送聊天室消息 | `POST /{org}/{app}/messages/chatrooms` | 100 次/秒，100 条/秒 | `from`、`to`（≤10 个聊天室）、`type`、`body` |
| 禁言成员 | `POST /{org}/{app}/chatrooms/{chatroom_id}/mute` | 100 次/秒/AppKey | `mute_duration`（毫秒，0 解除，-1 永久）、`usernames` |
| 移除成员 | `DELETE /{org}/{app}/chatrooms/{chatroom_id}/users/{username}` | 100 次/秒/AppKey | 路径参数 |
| 加入黑名单 | `POST /{org}/{app}/chatrooms/{chatroom_id}/blocks/users/{username}` | 100 次/秒/AppKey | 路径参数 |
| 添加管理员 | `POST /{org}/{app}/chatrooms/{chatroom_id}/admin` | 100 次/秒/AppKey | `newadmin` |
| 更新公告 | `POST /{org}/{app}/chatrooms/{chatroom_id}/announcement` | 100 次/秒/AppKey | `announcement`（≤512 字符） |
| 解散聊天室 | `DELETE /{org}/{app}/chatrooms/{chatroom_id}` | 100 次/秒/AppKey | App Token 调用；官方文档只声明 401/404，未声明房主校验，业务侧需先校验房主再调用 |
| 发推送（单个用户·同步） | `POST /{org}/{app}/push/sync/{target}` | 1 次/秒/AppKey（默认） | `strategy`、`pushMessage` |
| 发推送（单个用户·异步） | `POST /{org}/{app}/push/async/{target}` | 200 次/秒/AppKey | `strategy`、`pushMessage` |
| 发推送（批量·异步） | `POST /{org}/{app}/push/single` | 10 次/秒/AppKey | `targets`（≤100）、`strategy`、`pushMessage` |
| 翻译文本 | `POST /{org}/{app}/translate` | 100 次/秒/AppKey | `from`（可选）、`text`、`to` |
| 翻译语言列表 | `GET /{org}/{app}/translate/support/language` | 100 次/秒/AppKey | 无 |
| 查询频道主播（RTC） | `GET https://api.sd-rtn.com/dev/v1/channel/user/{appid}/{channelName}/hosts_only` | 官方说明所需调用频率低 | Basic Auth；仅直播场景 |
| 查询频道用户（RTC） | `GET https://api.sd-rtn.com/dev/v1/channel/user/{appid}/{channelName}` | 官方说明所需调用频率低 | 返回 `broadcasters`/`audience`/`audience_total` |

:::tip
**批量与大小限制：** 聊天室消息体 ≤5KB、附件 ≤10MB、`to` 最多 10 个聊天室/次、定向消息单次只针对一个聊天室且最多 20 人、单次批量推送目标 ≤100 个。批量操作用“一次请求多目标”而不是循环单发。
:::

### 质量与弱网

语聊房的质量问题有固定排查顺序，别一上来就换 SDK：

| 现象 | 先查 | 再查 |
| --- | --- | --- |
| 听不到声音 | 角色是不是 audience、是否 `muteLocalAudioStream` | 音频路由、系统静音、权限 |
| 回声 | 是否误开采集、是否外放 | 双端同时主播、耳机回采 |
| 卡顿、断续 | 上下行丢包、码率 | 弱网对抗开关、服务端就近接入 |
| 无声但有麦位 | KV 在麦 vs RTC 主播列表 | 见 [与 RTC 在线状态对账：消灭僵尸麦与鬼麦](#与-rtc-在线状态对账消灭僵尸麦与鬼麦) 对账 |
| 音乐爆音 | 采集音量与播放音量叠加 | 混音参数、单声道/立体声设置 |

运营侧要盯的四个指标： **上麦成功率、平均在麦时长、音频卡顿率、麦位状态异常数**。前两个反映体验，后两个反映你的状态机是否可靠。

### 上线检查清单

- App Token 有缓存与 401 自愈，`Client Secret` 未进入客户端。
- 注册用户走数组报文；登录只发 `userId + userToken`。
- 建房统一走服务端，频道名固定 `room_{chatroomId}`，客户端不自拼。
- 观众入会前显式设置 audience 角色，进房无回声。
- 进房先全量拉 KV，再渲染麦位，再出音频首帧。
- 麦位写入归属正确：占麦者写自己，抱麦用目标用户身份写。
- 麦位 `ver` 版本校验与写后读校验已实现，双占场景压测通过。
- 服务端每 10 秒 RTC 对账运行中，僵尸麦与鬼麦都有处置动作。
- 聊天室消息优先级已分级，礼物/公告/麦位动作为高优先级。
- 禁言、踢出、黑名单、解散四个管理动作都有二次确认与日志。
- 空房回收任务与归档任务已上线，房间记录不会无限堆积。
- 推送 `ext` 带路由信息，点击时校验房间存在性。
- 内容审核已开通并配置规则，礼物等展示型自定义消息的业务字段放在 `ext`。
- 全链路埋点覆盖：进房、上麦、下麦、送礼、被踢、退房。

## 开通即用

这一章是“控制台开通 + 一到两行调用”的能力，不改变房间架构：审核守秩序，翻译扩语言，转文字补可读性，即时推送做召回。

### 共性表

| 能力 | 开通入口 | 是否需要写代码 | 语聊房用在哪 | 验收方式 |
| --- | --- | --- | --- | --- |
| 内容审核 | 控制台：应用 → 管理 → 增值服务 → 内容审核 | **0 行**，服务端自动审核 | 房名、公告、弹幕、礼物文案、自定义消息 | 发违规文本，确认被拦截/替换 |
| 消息翻译 | 联系环信商务开通 | 1 个 REST 调用 | 跨语言房间的弹幕互译 | 中英互译返回正确 |
| 语音转文字 | 联系环信商务开通 | 1 个 SDK 方法 | 语音消息转文本（ **不是** 实时麦上语音） | 60 秒内语音消息能出文字 |
| 即时推送 | 控制台 → 消息推送 → 即时推送 | 1 个 REST 调用 | 开播提醒、活动召回、全服公告 | 杀进程后仍能收到，点击能进正确房间 |

:::tip
**别混淆：** 语音转文字处理的是 **已发送成功的语音消息** 或 **本地语音文件**，不能把麦上的实时音频流转成字幕。房内实时字幕需要另接实时 ASR 服务，不属于这项能力的范围。
:::

### 内容审核

开通后消息在服务端自动过审，客户端不需要改发送逻辑。这是语聊房最划算的一项能力：房间名、公告、弹幕、礼物文案都会被覆盖。

**开通步骤**

1. 控制台进入“应用列表 → 管理 → 增值服务 → 内容审核”。
2. 按需开通：文本、图片、音频、视频、消息举报。语聊房至少要开 **文本 + 图片** （弹幕与封面），有语音消息就再开 **音频**。
3. 在“审核规则”页配置规则与处置方式（拦截、替换、仅记录）。
4. 自定义消息的审核需要 **先开通文本与图片审核**，再联系商务开通自定义消息审核——这一步不做，礼物类消息不会被审；麦位信令走 CMD、不落库，也不在内容审核范围内，权限与合法性由服务端在写 KV 前校验。

**审核范围与命中表现**

| 对象 | 审核字段 | 命中后 |
| --- | --- | --- |
| 文本/图片/音频消息 | 消息体 `body` | 按规则拦截或替换 |
| 自定义消息 | `body`（重点），`ext` 为业务透传字段 | 需单独开通自定义消息审核 |
| 房间名/公告 | 对应字段 | 按规则处置 |

:::tip
**设计要点：** 把“业务逻辑字段”全部放进 `ext`，`body` 只放会被展示的内容。这样审核不会误伤展示逻辑，也不会因为 `body` 里塞了 JSON 而判不准；不展示的动作信令则应改用透传消息（CMD），不要占用审核与存储。
:::

**驳回后的产品体验**：发送方在服务端被拦截时表现为失败或无回执；若需要让发送方看到“被替换后的内容”，需要联系商务开通相应能力，并在客户端开启“使用替换后的消息内容”策略。默认情况下，发送方看到的是自己发出的原文，别把“对方没反应”当成网络问题。

### 消息翻译

翻译由 Microsoft Azure 翻译服务提供，需要联系环信商务开通；只支持 **文本消息**，图片、语音、自定义消息都不在范围内。

- 单次上限：`text` 字符数 × 目标语言数量 ≤ 10,000。
- 频率上限：100 次/秒/App Key。
- 语言代码用“获取翻译语言列表”接口取，不要手写。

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

**语聊房落地建议**

- 只在 **跨语言房间** 开启，按房间配置开关，不要全局默认开。
- 翻译走服务端并缓存：同一条消息的翻译结果按 `messageId` 缓存，避免重复请求与额度浪费。
- 展示层做“原文/译文”切换，不要直接覆盖原文——用户对母语的信任度更高。
- 翻译失败要降级为原文 + 轻提示，不能把弹幕变成空白。

### 语音转文字

适用于“不方便听语音”的场景：礼物附言、私聊语音、房内语音留言。 **实时麦上说话不适用**。

**开通与版本**：语音转文字为增值服务，需联系环信商务开通；客户端要求 SDK 4.21.0 及以上。

**硬限制**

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

**常见失败码（分端码表不同）**：Android/iOS 为 `400 FILE_NOT_FOUND`（附件不存在）、`401 FILE_INVALID`（文件无效或格式不支持）、`403 FILE_DOWNLOAD_FAILED`（服务端拉取附件失败）、`408 FILE_DURATION_TOO_LONG`（超 60 秒）、`409 FILE_VOICE_TO_TEXT_FAILED`（识别失败）；Web 为 `410 FILE_NOT_FOUND`、`411 FILE_TOO_LARGE`（超 10MB），没有 400/401。两端都有的 `408`/`409` 含义一致。按端分别写提示文案，不要照搬另一端的码表，也不要统一成“转换失败”。

### 即时推送

即时推送和 IM 自带的 **离线推送** 是两条链路，别混：

- **离线推送** 由“有人给你发了消息”触发，跟着 IM 长连接与厂商通道走。 **聊天室不支持离线推送，也不支持离线消息**：普通成员离线超过 2 分钟即退出聊天室，离线期间收不到任何聊天室消息与推送。因此“被邀请上麦”“开播提醒”不能指望离线推送。
- **即时推送** 由 **服务端主动调 REST** 触发，不需要先有一条聊天室消息，是语聊房触达离线用户的唯一主动通道，适合“关注的主播开播了”“今晚 8 点活动召回”“全服公告”。

语聊房以即时推送为主：邀请类在对方离线时由业务服务端改发即时推送，运营类直接走即时推送；单聊、群聊里的消息仍按 IM 离线推送的常规规则处理。

**开通**：控制台 → **应用管理** → 管理 → 左侧导航栏 **消息推送** → **即时推送** 页签 → 立即订阅。不同版本控制台把该入口归在“增值服务”或“增值功能”下，以实际菜单为准。

**接口**：单推 `POST /push/sync/{target}`、批量 `POST /push/single`、异步 `POST /push/async/{target}`，报文见 [推送与离线召回](#推送与离线召回)、频率见 [服务端 REST 速查](#服务端-rest-速查)；本节只讲运营配置与验收。

| 项 | 取值/限制 | 语聊房建议 |
| --- | --- | --- |
| 目标 | 单用户/标签/全量，由 `target` 决定 | 开播提醒按“关注列表”批量，公告按标签 |
| `strategy` | 0–4（在线/离线/厂商策略组合） | 用 `3`：在线走环信通道，离线走厂商通道 |
| `title` | ≤32 字符 | “主播名 + 开播了” |
| `content` | ≤100 字符（汉字算 2） | 一句话，不塞参数 |
| `ext` | ≤10 个键值对、≤1024 字符 | 只放 `route`、`chatroomId` 这类跳转标识 |
| 频率 | `sync` 1 次/秒、`async` 200 次/秒、批量 `single` 10 次/秒 且 `targets` ≤100 | 单发测试用 `sync`，开播提醒用 `async`，人群按 100 个一批 |

**配置要点**

1. 先在控制台配好厂商通道（各 Android 厂商、iOS APNs），否则离线态收不到。
2. 客户端点击通知时解析 `ext`， **先校验房间是否还存在** 再跳转；房间已解散就落大厅并提示。
3. 同一用户对同一房间的开播提醒做短时去重（如 5 分钟），避免运营重复触发批量任务。
4. 推送只负责拉人，进房后的互动仍走聊天室消息，不要用推送做房内通知。

**验收**：杀掉 App 进程后触发一次推送能收到 → 点击进入正确房间 → 房间已解散时落大厅并提示 → 重复触发同一条提醒只到一次。

## 参考

接口速查、状态机、配额、常见问题、官方文档清单与术语表。

### API 速查（按端分组）

四端的方法名不同，混用是最常见的编译错误来源。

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
| 全量拉 KV | `getChatRoomAttributes({chatRoomId})` | `asyncFetchChatRoomAllAttributesFromServer` | `fetchChatroomAttributes(_:keys:)` | `fetchChatroomAttributes(roomId)` |
| 属性变更回调 | `updateChatRoomAttributes` | `onAttributesUpdate` | `chatroomAttributesDidUpdated` | `onAttributesUpdate` |
| 被移出房间 | `removeMember`（被踢）/ `destroy`（解散） | `onRemovedFromChatRoom`/`onChatRoomDestroyed` | `didDismissFromChatroom` | `onRemovedFromChatroom` |
| 收文本消息 | `addEventHandler("connection&message",{onTextMessage})` | `addMessageListener`（`onMessageReceived`） | `add(_:delegateQueue:)`（`messagesDidReceive`） | `addMessageListener`（`ChatMessageListener`） |
| 公开聊天室列表 | `getChatRooms({pagenum,pagesize})` | `fetchPublicChatRoomsFromServer(pageNum,pageSize)` | `getChatroomsFromServer(withPage:pageSize:)` | `fetchPublicChatroomsFromServer(pageNumber,pageSize)` |

:::tip
**易错三连：** Web 发自定义消息漏 `ext` 会创建失败；Android 的 `autoDelete` 与 `isForced` 是两个不同方法的参数，不要塞进同一个方法；iOS 属性方法参数标签以头文件为准，别照搬 Android 的位置参数。
:::

### 麦位状态机与移除原因

麦位只有五个状态，状态迁移必须由服务端驱动。

mic_seat.png

| 状态 | 含义 | 可迁移到 |
| --- | --- | --- |
| `free` | 空麦（不写 key） | `on_mic`（申请通过/被抱麦） |
| `invited` | 已发出邀请，等待接受（被邀请者客户端本地瞬时态，不落 KV） | `on_mic`、`free`（超时撤回） |
| `on_mic` | 已在麦上发言 | `muted`、`free`（下麦/被踢/离线释放） |
| `muted` | 在麦但被静音 | `on_mic`、`free` |
| `locked` | 麦位锁定（由 `seat_lock_n` 表达） | 锁定时仅房主可抱麦 |

**被移出房间的常见原因**：被房主/管理员踢出、被加入黑名单、房间被解散、账号异常。各端分别处理：Web 监听 `removeMember`（被踢）/`destroy`（解散），Android `onRemovedFromChatRoom`/`onChatRoomDestroyed`，iOS `didDismissFromChatroom`，鸿蒙 `onRemovedFromChatroom`。处理动作一致：停止音频、清理麦位 UI、跳转提示页。具体 reason 枚举值以 SDK 头文件为准，不要硬编码猜测。

### 配额与限制

| 项目 | 上限 | 备注 |
| --- | --- | --- |
| 聊天室成员 | 10,000 | 房间容量规划按此倒推 |
| 房主 + 管理员 | 100 | 层级管理最多 100 人 |
| 聊天室名称/描述 | 128/512 字符 | 建房时校验 |
| 聊天室公告 | 512 字符 | 更新公告接口 |
| 自定义属性数量 | 100 个/房间 | 一麦一键够用 |
| 属性 key/value | 128/4096 字符 | value 只放必要字段 |
| 单次设置属性 | 10 个 | 初始化麦位分 2 次 |
| 聊天室消息频率 | 20 条/秒/房间 | 超限先丢低优先级 |
| 消息体/附件 | 5KB/10MB | 大内容走文件 |
| 定向消息 | 20 人 | 群发私信注意拆分 |
| 创建聊天室 | 50 次/秒/AppKey | 建房要限流 |
| 属性设置/翻译 | 100 次/秒/AppKey | 全应用共用 |
| 聊天室消息 REST | 100 次/秒、100 条/秒 | 服务端广播注意 |
| 推送目标 | 100 个/次 | 批量推送 |
| 推送标题/内容 | 32/100 字符 | 汉字算 2 字符 |
| 推送 ext | 10 个键值对、1024 字符 | 只放路由信息 |
| 翻译文本 | 10,000 字符（×目标语言数） | 长文分段 |
| 语音转文字 | 10MB/60 秒/50 次/秒 | 语音消息不支持 PCM；本地文件支持 PCM |

### 常见问题

**Q1：观众为什么会有回声？**
大概率是入会后没有设置 audience 角色，SDK 默认采集了本地音频。规则是“进频道前先定角色”，不是进频道后再改。

**Q2：麦位显示有人，但听不到声音怎么办？**
先按 [与 RTC 在线状态对账：消灭僵尸麦与鬼麦](#与-rtc-在线状态对账消灭僵尸麦与鬼麦) 对账：KV 在麦但 RTC 不在线 → 僵尸麦；RTC 在但 KV 没记录 → 鬼麦。不要先怀疑网络。

**Q3：两个人同时上麦成功，怎么回事？**
客户端“先到先得”的实现必然双占。必须由服务端串行裁决 + `ver` 版本校验 + 写后读校验。

**Q4：为什么房主退房后，所有麦位都空了？**
属性由“设置者”持有。如果服务端用房主账号写别人的麦位，房主一退房就被批量删除。正确做法是 **以占麦者账号写入**。

**Q5：聊天室消息发出去对方收不到，但单聊正常？**
检查 `chatType` 是否显式为 `chatRoom`；Web 端漏这个字段会按单聊处理。再检查是否被禁言、是否消息洪峰被丢。

**Q6：用户断网 3 分钟回来，还在麦位上吗？**
普通观众不在：聊天室成员离线超过 2 分钟自动退出，麦位随 `autoDelete` 释放。房主/管理员默认在聊天室白名单中，不会因离线被自动移出，需业务侧主动清理。客户端重连后必须重新拉 KV，不能沿用断网前的快照。

**Q7：能不能把麦上说话实时转成字幕？**
不能。语音转文字只处理已发送的语音消息和本地语音文件；实时字幕要另接实时 ASR。

**Q8：推送能带房间 ID 吗？**
能，但只能放 `ext`（≤1024 字符），且点击时必须校验房间是否还存在。

### 官方文档链接清单

下列接口签名、字段上限、频率限制均按下表逐条核对（核对日期 2026-12-03）。分区口径：`V4 · <端>` 为客户端文档，`服务端 REST` 为 `doc.easemob.com/document/server-side`，`增值服务` 为 `doc.easemob.com/value-added`，`控制台` 为 `doc.easemob.com/product/console`，`声网` 为 `docs.shengwang.cn`。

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
| E19 | /document/server-side/chatroom_create.html | 服务端 REST | 创建聊天室字段与 `maxusers` 口径 |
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
| S09 | https://docs.shengwang.cn/realtime-media/rtc/build/audio/audio-effect-mixing | 声网 · 集成指南 | 四端音乐文件播放与 `startAudioMixing` 参数 |
| S10 | https://docs.shengwang.cn/realtime-media/rtc/reference/browser-compatibility | 声网 · 参考 | Web 端静音用 `LocalAudioTrack.setMuted`、移动端音频已知问题 |
| S11 | https://docs.shengwang.cn/introduction/security/sdk-compliance/video-sdk | 声网 · 合规说明 | 四端 `joinChannel` 与 `startAudioMixing` 的官方签名示例 |
| S12 | https://docs.shengwang.cn/realtime-media/rtc/reference/migration-guide | 声网 · 迁移指南 | v4 将媒体流发布控制收敛到 `ChannelMediaOptions` |
| S13 | https://docs.shengwang.cn/api-reference/rtc/android/channel | 声网 · API 参考 | `setClientRole` 相关回调：`onClientRoleChanged`/`onClientRoleChangeFailed`（上麦确认信号） |
| S14 | https://docs.shengwang.cn/api-reference/rtc/android/publishnsubscribe | 声网 · API 参考 | `onAudioPublishStateChanged` 音频发布状态回调（上麦确认信号） |
| S15 | https://docs.shengwang.cn/realtime-media/rtc/build/audio/audio-quick-start/android | 声网 · 集成指南 | Android 纯语音集成：Gradle 坐标 `cn.shengwang.rtc:voice-sdk`、import `io.agora.rtc2`、ProGuard、`RtcEngine.create` 与 `leaveChannel`/`destroy` |
| S16 | https://docs.shengwang.cn/api-reference/rtc/ios/play/audio-mixing | 声网 · API 参考 | iOS `startAudioMixing(_:loopback:cycle:startPos:)` 现行签名 |
| S17 | https://docs.shengwang.cn/api-reference/rtc/ios/enum-errorcodetype | 声网 · API 参考 | 错误码 110：启用 App Certificate 后必须使用 Token |

:::tip
**范围声明：** RTC 客户端的方法签名与参数以上表 S05–S17 及声网官方 SDK 文档为准；文中 RTC 代码为集成示例，端间重载差异（如 iOS `startAudioMixing` 的 `cycle` 与 `startPos` 重载）以本机头文件为准。RTC Token 生成器不在核对清单内。
:::

### 术语表

| 术语 | 含义 |
| --- | --- |
| 聊天室（Chatroom） | IM 的多人群聊容器，成员关系不持久，离线超 2 分钟自动退出 |
| 自定义属性（KV） | 挂在聊天室上的键值对，变更实时广播，是麦位状态的唯一真相源 |
| `autoDelete` | 属性设置者退出聊天室时是否自动删除该属性 |
| 麦位（Seat） | 房间内可发言的音轨位，用 `seat_n` 表达 |
| 抱麦 | 房主直接把用户拉上麦 |
| 僵尸麦 | KV 显示在麦，RTC 频道内无此人 |
| 鬼麦 | 用户已下麦/失联，RTC 仍有其音频流 |
| 广播者（Broadcaster） | RTC 中发布音频的角色，对应主播 |
| 观众（Audience） | RTC 中只订阅不发布的角色 |
| 对账 | 比对 KV 麦位与 RTC 在线状态，修正不一致 |
