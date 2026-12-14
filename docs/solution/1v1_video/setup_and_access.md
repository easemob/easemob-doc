# 接入准备

## 准备步骤

### 1. 确认接入方式

[CallKit 与自建信令的适用范围及职责划分见概览。](/solution/1v1_video/overview.html)

### 2. 创建应用、开通服务并准备账号

- 登录 [环信控制台](https://console.easemob.com) 创建应用，获取 **App Key**（格式 `orgname#appname`）、**Client ID**、**Client Secret**。**CallKit 所需信息均在环信控制台获取**，无需注册其他平台账号。

- 在控制台为应用**开通 IM 套餐**，并开通 **实时音视频 RTC** 增值服务（CallKit 依赖）。开通音视频服务后需等待约 **15 分钟**才能发起通话，联调时应注意该生效时间，避免误判为代码问题。

- 在 **用户管理** 创建至少 2 个测试用户，记录用户 ID 与 Token；生产环境改用服务端签发。

- **仅自建信令路线（IM 信令 + 自建 RTC）时才需要 RTC App ID**：`App ID` 与 Token 鉴权密钥同样在**环信控制台**获取——登录后进入应用管理 / 实时音视频配置即可查看，也可由商务协助核对。快捷入口：[环信控制台](https://console.easemob.com)｜[管理和配置应用](https://doc.easemob.com/product/console/app_manage.html)｜[开通增值服务](https://doc.easemob.com/product/console/purchase_value_added.html)。A 路线用 CallKit 不需要单独申请，开通 RTC 增值服务即可。

- 若需要离线来电：配置 APNs 证书 / 各厂商推送密钥，并上传 VoIP 证书（iOS）。

:::tip
**凭证边界：** `Client Secret` 与 `App Token` 只能保存在服务端，绝不能下发到客户端；客户端仅获取 **用户 ID + User Token**。
:::

### 3. 了解用户体系与登录链路

#### 应用与服务端鉴权

在[环信控制台创建应用](https://doc.easemob.com/product/console/app_create.html)后，获取 App Key、Client ID 与 Client Secret。

:::tip
**官方文档：** [User Token 鉴权（含动态 Token）](https://doc.easemob.com/document/server-side/easemob_user_token.html)｜[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[授权注册用户](https://doc.easemob.com/document/server-side/account_register_authorized_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)。
:::

#### 用户体系设计

IM 用户 ID 与应用内账号需一一映射，建议规则：

- **ID 不可猜测**：不应直接使用手机号、生日或连续数字（如 `1111`、`12345`），建议随机串或加盐哈希，避免被恶意枚举。

- **与业务账号解耦**：业务侧用自增 ID / UUID，映射到 IM userId 后落库，便于后续换绑与迁移。

- **注册模式用“授权注册”**：仅服务端携带 App Token 才能创建用户，防止恶意批量注册。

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

#### 登录链路

客户端只与业务服务端交互：业务登录 → 服务端校验 → 返回 `userId + token` → 客户端 IM 登录。Token 到期前由 SDK 通知或业务定时刷新，客户端用更新接口替换（部分平台为 `renewToken`）。

#### 动态 User Token（可选，降低 REST 依赖）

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

官方文档入口：[App Token 鉴权](https://doc.easemob.com/document/server-side/easemob_app_token.html)｜[发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html)｜[查询在线状态](https://doc.easemob.com/document/server-side/account_presence_obtain_single.html)｜[REST API 参考](https://doc.easemob.com/document/server-side/api-reference.html)｜[调用频率限制](https://doc.easemob.com/document/server-side/limitationapi.html)。


### 4. 获取凭证与最小服务端

先提供能够返回 User Token 的服务端接口，以完成客户端登录。服务端依次获取 App Token，再换发 User Token。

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
获取 App Token 与 User Token 共用同一接口，调用频率上限为 **300 次/秒/App Key**。生产环境必须缓存 Token，避免每次登录都重新申请。
:::

## 下一步

- [实现首次视频通话](/solution/1v1_video/quick_start.html)
- [参考呼叫协议](/solution/1v1_video/call_protocol.html)
