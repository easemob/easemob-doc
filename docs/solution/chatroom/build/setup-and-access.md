---
headerDepth: 2
---

# 接入准备

本页按接入方式、环境、服务开通、账号凭证和服务端职责说明集成前的准备工作。完成后再进入快速开始，避免把凭证配置问题与消息、麦位或音频问题混在一起排查。

## 1. 确认接入方式

- 需要复用弹幕、礼物和成员交互界面：选择 [ChatroomUIKit](/solution/chatroom/build/integrate-chatroomuikit.html)，自行接入 RTC 和麦位管理。
- 需要自定义界面、信令，或需要 HarmonyOS：选择 [自定义 IM 信令](/solution/chatroom/build/implement-im-signaling.html)。

两种方式使用同一套房间与麦位服务。

选型对比详见 [方案选型：为什么是聊天室 + KV 麦位 + RTC](/solution/chatroom_solution.html#方案选型-为什么是聊天室-kv-麦位-rtc)。本方案的主流程为：**服务端建房（聊天室 + 频道名）→ 客户端加入聊天室 → 以观众角色进入 RTC 频道 → 上麦时切换为主播角色**。采用本方案需同时满足以下四项条件：

- 具有观众角色，观众仅收听音频，不发布音频。
- 麦位数固定，需要锁麦/禁麦/换麦/抱麦。
- 需要弹幕、礼物、公告、榜单。
- 需要房主 + 管理员的层级管控。

:::tip
**适用范围：** 对于所有用户均可平等发言、没有观众角色和麦位的业务，可使用 IM 群组 + RTC 频道，无需引入麦位状态机。采用本文方案时，不应额外维护一套群组成员状态，以免同一房间出现两个发言状态来源。
:::

## 2. 准备开发环境与测试设备

准备两个可独立登录的客户端，使用不同的 IM 用户 ID 和 RTC UID。语音互测建议佩戴耳机，避免同一空间内的扬声器回采。

| 组件 | 准备要求 |
| --- | --- |
| 客户端 | Android Studio、Xcode、Web 开发环境或 DevEco Studio |
| 测试设备 | 至少两台设备或两个独立会话，能使用麦克风与音频输出 |
| 服务端 | JDK 17+ 可运行本文 HTTP 示例；业务服务可使用其他语言实现 |
| 网络 | 能访问 IM、RTC 及业务服务；Web 音频采集需要安全上下文 |

各端最低版本、浏览器要求与 API 差异见 [平台支持](/solution/chatroom/reference/supported-platforms.html)。

## 3. 创建项目并开通服务

- 一个环信即时通讯 IM 应用：控制台创建应用后获取 **App Key**、`Client ID`、`Client Secret`。
- **RTC 服务**：在环信控制台开通 **实时音视频** （应用 → 管理 → **服务开通 > 增值服务 > 实时音视频**，点击“立即开通”）。
- **RTC 凭证**：`App ID` 与 Token 鉴权密钥在环信控制台的 **应用管理/实时音视频配置** 中获取（入口以控制台实际展示为准），也可由商务协助核对；不需要注册其他平台账号。
- **RTC SDK**：客户端集成 **声网官方 RTC SDK**，SDK 下载、API 与集成文档一律以 [声网官网](https://docs.shengwang.cn/reference/sdks) 为准。
- 客户端环境：Android Studio（JDK 17+、targetVersion 33+、API 21+）、Xcode（iOS 10+）、Node.js（Web）、DevEco Studio NEXT（HarmonyOS API 12+）。
- 服务端环境：JDK 17+（示例只用 JDK 自带 `java.net.http`，无第三方依赖）。

:::tip
**凭证边界：** `Client Secret`、`App Token`、RTC Token 鉴权密钥（App Certificate）只能保存在服务端，绝不能下发到客户端；客户端仅接收 **用户 ID + User Token + RTC App ID** （以及按需的 RTC Token）。
:::

## 4. 准备测试账号与凭证

### 业务账号与 IM User Token

IM 账号与业务账号使用相同的用户 ID：`userId` 直接使用业务系统中的用户 ID，以避免二次映射。登录流程如下：

1. 业务登录成功 → 服务端确认/注册 IM 用户（`POST /users`，数组报文）。
2. 服务端用 App Token 换发该用户的 User Token（`POST /token`，`grant_type=inherit`）。
3. 客户端使用 `userId + userToken` 调用 `loginWithToken`，不传入密码。

Token 失效后，必须由 **服务端换发新 Token，再由客户端 SDK 重新连接并登录**。客户端不得自行生成 App Token，也不得在安装包中包含 `Client Secret`。

### RTC Token 与 UID

RTC 身份必须能够与 IM 身份对应。建议将 IM 用户 ID 稳定映射为数字类型的 `uid`，例如使用用户 ID 的哈希或业务自增 ID，并将映射关系持久化保存，用于 [与 RTC 在线状态对账：处理僵尸麦与鬼麦](/solution/chatroom/build/offline-and-recovery.html#与-rtc-在线状态对账-处理僵尸麦与鬼麦)。

:::tip
RTC Token 生成器的函数签名以声网官方 SDK 文档与示例工程为准。实现要求为：**RTC Token 仅在服务端签发；频道名与 `uid` 由服务端确定，客户端原样使用；Token 有效期应覆盖单次会话**。
:::

<details id="获取-app-token、user-token-与-java-服务端参考实现">
<summary>获取 App Token、User Token 与 Java 服务端参考实现</summary>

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

以下服务端示例包含 App Token 进程内缓存、收到 HTTP 401 后重新获取 App Token、授权注册（数组报文）和换发 User Token。示例不依赖第三方库，仅展示基本实现流程；用于生产环境前，需按 [生产环境要求](/solution/chatroom/build/setup-and-access.html#生产环境要求) 完善相关能力。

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

</details>

### 生产环境要求

| 示例实现方式 | 生产要求 |
| --- | --- |
| App Token 存进程内变量 | 放 Redis，多实例共享，带过期与刷新锁 |
| 手工拼 JSON | 用 Jackson/Gson，避免注入与转义问题 |
| `userStore` 将密码保存在内存中 | 存业务库，密码不落 IM 侧明文 |
| 未限制请求频率 | 登录接口限流，注册仅首次调用 |
| Token 有效期固定为 3600 | 按会话时长与安全策略配置 |

示例中的 `/api/rtc/credentials` 是业务自定义接口。示例控制器只展示 IM 凭证换发，不是完整登录服务；生产实现应先验证业务登录态，校验请求身份，并按需补充 RTC 凭证与房间访问授权。

## 5. 了解服务端职责

业务服务端负责用户授权、房间创建、频道映射、麦位串行仲裁、Token 换发和业务记录。带 App Token 的环信 REST 请求只能从服务端发出。

### 建房流程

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

<details id="建房与房主麦位初始化请求">
<summary>建房与房主麦位初始化请求</summary>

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

8 个嘉宾麦的空位不写 key（空麦即无属性），初始化只需 `seat_0` 与 `seat_mode` 两个 key，远低于单次 10 个 key 的上限；完整字段与批量初始化规则见 [建房流程](/solution/chatroom/build/setup-and-access.html#建房流程)。`autoDelete=DELETE` 表示房主退房时自动释放 `seat_0`；抱麦写他人麦位时必须用 `/forced` 接口、以占麦者账号写入（见 [信令表](/solution/chatroom/build/implement-im-signaling.html#信令表)）。

</details>

### 房间列表与大厅

大厅列表应使用业务系统的房间表，以提供封面、热度和标签等业务字段。从 IM 获取公开聊天室列表时，各客户端平台使用以下接口：

| 端 | 公开聊天室列表接口 | 分页规则 |
| --- | --- | --- |
| Android | `fetchPublicChatRoomsFromServer(pageNum, pageSize)` | `pageSize` 取值 **1–50**，更多结果需通过分页获取 |
| iOS | `getChatroomsFromServer(withPage:pageSize:completion:)` | 官方示例 `pageSize: 50`；单页最多 1,000 |
| Web | `getChatRooms({ pagenum, pagesize })` | 官方页说明最多可获取 1,000 个 |
| HarmonyOS | `fetchPublicChatroomsFromServer(pageNumber, pageSize)` | 官方页说明每次最多 1,000 个 |

IM 房间列表不包含封面、热度和榜单等业务字段，不能直接作为完整的业务大厅列表。

### 麦位与房间的业务接口

本方案中的 `POST /seat/assign`、`POST /seat/release` 及房间查询、心跳接口均由业务服务端实现，不是环信预置 API。接口必须根据已验证的业务身份校验房主、管理员或占麦者权限，不能相信请求体中自行声明的角色。

接口字段及并发规则见 [参考麦位协议](/solution/chatroom/build/seat-protocol.html)。散场后按 [房间记录与在麦时长](/solution/chatroom/build/room-records.html) 保存记录并回收房间。

<details id="服务端-rest-速查">
<summary>服务端 REST 速查</summary>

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

</details>

## 6. 开始集成

![语聊房集成顺序：账号鉴权、IM 接入、聊天线、语聊线与麦位线](/images/solution/chatroom_solution/integration_sequence.png)

接入顺序：**IM 登录 → 同步麦位 KV → 占麦成功 → 切换为主播并发布音频**。未经过 KV 仲裁直接发布音频，可能导致多个用户占用同一麦位。

1. 按 [跑通第一个语聊房](/solution/chatroom/get-started/quick-start.html) 验证 IM、KV 和 RTC 的基本连接。
2. 选择 [ChatroomUIKit](/solution/chatroom/build/integrate-chatroomuikit.html) 或 [自定义 IM 信令](/solution/chatroom/build/implement-im-signaling.html)，完成界面与上下麦流程。
3. 接入 [聊天室消息](/solution/chatroom/build/implement-room-chat.html)、[异常恢复](/solution/chatroom/build/offline-and-recovery.html) 和 [业务记录](/solution/chatroom/build/room-records.html)。
