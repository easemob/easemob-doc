# 接入准备

## 接入步骤

### 1. 确认接入方式

[路线 A 与路线 B 的范围和改造边界见概览。](/solution/customer_service/overview.html)

### 2. 创建应用并开通服务

在环信控制台完成以下 4 项配置，并获取 5 项必需参数。**缺少任一参数都会导致接入失败**：

| 必需参数 | 获取位置 | 用途 |
| --- | --- | --- |
| App Key | 控制台 **应用概览** | 三端 SDK 初始化 |
| Client ID | 控制台 **应用概览** | 换 App Token |
| Client Secret | 控制台 **应用概览** | 换 App Token，只放服务端 |
| REST 域名 | 控制台对应集群 | 所有 REST 请求的 host |
| 回调 Secret | 配置回调规则后由系统生成 | 校验回调签名 |

控制台配置步骤如下：

1. **创建应用**，记录 App Key、Client ID、Client Secret 与 REST 域名。
2. **将用户注册模式设为“授权注册”**：控制台 **应用管理 → 功能配置 → 基础功能 → 用户**。未完成该设置时，服务端注册请求将被拒绝。
3. **开通消息回调**：**功能配置 → 基础功能 → 消息回调**，添加一条 **发送后回调** 规则，填写业务公网回调地址（必须是 IM 能访问到的 HTTP/HTTPS 地址）。每个 App 最多 4 条发送前、4 条发送后规则。消息回调按套餐开通：免费版需先升级，专业版单独购买，旗舰版免费开通；需要保留失败回调时，另行开通“回调异常缓存”，重试失败的回调可查询、补发。
4. 记录回调规则自动生成的 **secret**，用于验签。

:::tip

请参见环信官方文档站的以下文档：

- [消息回调文档](/product/console/basic_webhook.html) 的 [“开通服务”](/product/console/basic_webhook.html#开通服务) 和 [“配置消息回调规则”](/product/console/basic_webhook.html#配置消息回调规则) 两节。
- [授权注册单个用户 REST API 文档](/document/server-side/account_register_authorized_single.html) 的 [“设置授权注册”](/document/server-side/account_register_authorized_single.html#设置授权注册) 一节。

:::

### 3. 准备账号与鉴权

访客、坐席和 AI 机器人三类账号使用同一注册接口，通过 ID 前缀区分角色。**不为不同角色建立独立注册通道**，以免重复实现统计与封禁逻辑。

| 角色 | ID 前缀 | 创建方 | 登录端 | 备注 |
| --- | --- | --- | --- | --- |
| 访客 | `v_` | 服务端首次进线时授权注册 | Web / Flutter | 匿名，不绑定手机号也能用 |
| 坐席 | `a_` | 控制台新增坐席时注册 | 坐席工作台 | 需要工号、技能组、并发上限 |
| AI 机器人 | `bot_` | 控制台新增 AI 账号时注册 | 不登录客户端 | 由服务端用 REST 代发消息 |

#### 签发并下发 User Token

服务端使用 App Token，通过 `inherit` 模式获取指定用户的 User Token 并下发给客户端。账号已预注册时，建议显式设置 `autoCreateUser` 为 `false`；仅在获取 Token 时需要同时创建账号的情况下设置为 true。

```java
// 可直接运行的前提：EasemobProperties 已按控制台值注入；Client Secret 只从环境变量读
@Service
public class EasemobAuthService {

    private final RestTemplate rest;        // 单例 Bean，不要每次 new
    private final EasemobProperties props;
    private volatile String appToken;
    private volatile long appTokenExpireAt;

    public EasemobAuthService(RestTemplate rest, EasemobProperties props) {
        this.rest = rest;
        this.props = props;
    }

    /** App Token：进程内缓存，提前 60 秒刷新 */
    public String appToken() {
        long now = System.currentTimeMillis();
        if (appToken != null && now < appTokenExpireAt - 60_000L) {
            return appToken;
        }
        synchronized (this) {
            if (appToken != null && System.currentTimeMillis() < appTokenExpireAt - 60_000L) {
                return appToken;
            }
            Map<String, Object> body = new LinkedHashMap<>();
            body.put("grant_type", "client_credentials");
            body.put("client_id", props.getClientId());
            body.put("client_secret", props.getClientSecret());
            body.put("ttl", 3600); // 普通集群为秒；VIP 5 集群为毫秒

            ResponseEntity<Map> resp = rest.postForEntity(
                    url("/token"), new HttpEntity<>(body, jsonHeaders()), Map.class);
            Map<?, ?> data = resp.getBody();
            if (data == null || data.get("access_token") == null) {
                throw new IllegalStateException("获取 App Token 失败：" + resp.getStatusCode());
            }
            appToken = String.valueOf(data.get("access_token"));
            long ttlSeconds = Long.parseLong(String.valueOf(data.get("expires_in")));
            appTokenExpireAt = System.currentTimeMillis() + ttlSeconds * 1000L;
            return appToken;
        }
    }

    /** 为指定用户签发 User Token（inherit 模式） */
    public String userToken(String userId) {
        Map<String, Object> body = new LinkedHashMap<>();
        body.put("grant_type", "inherit");
        body.put("username", userId);
        body.put("autoCreateUser", false);
        body.put("ttl", 86400); // 普通集群为秒；VIP 5 集群需按毫秒传入

        ResponseEntity<Map> resp = rest.postForEntity(
                url("/token"), new HttpEntity<>(body, bearer(appToken())), Map.class);
        Map<?, ?> data = resp.getBody();
        if (data == null || data.get("access_token") == null) {
            throw new IllegalStateException("签发 User Token 失败：" + resp.getStatusCode());
        }
        return String.valueOf(data.get("access_token"));
    }

    private String url(String path) {
        return props.getRestHost() + "/" + props.getOrgName() + "/" + props.getAppName() + path;
    }

    private HttpHeaders jsonHeaders() {
        HttpHeaders h = new HttpHeaders();
        h.setContentType(MediaType.APPLICATION_JSON);
        return h;
    }

    private HttpHeaders bearer(String token) {
        HttpHeaders h = jsonHeaders();
        h.setBearerAuth(token);
        return h;
    }
}
```

**示例要求**：上述代码提供可运行的基础实现，需要根据控制台参数配置 `EasemobProperties`。**Client Secret 不得写入客户端、Git 仓库或日志**。

#### 设置昵称与头像

坐席与机器人账号需要配置昵称和头像，否则访客端仅显示账号 ID。调用设置用户属性接口时，使用 `nickname` 与 `avatarurl` 作为键名，客户端才能读取相应信息：

```bash
curl -X PUT 'https://{host}/{org_name}/{app_name}/metadata/user/a_1001' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -H 'Authorization: Bearer <AppToken>' \
  -d 'nickname=%E5%AE%9F%E8%B7%AF%E5%AE%9E&avatarurl=https%3A%2F%2Fcdn.example.com%2Fa1001.png'
```

单个用户的属性总长不超过 2 KB。

:::tip

请参见环信官方文档站的以下文档：

- [使用环信 User Token 鉴权文档](/document/server-side/easemob_user_token.html) 的 [“请求 body 参数”](/document/server-side/easemob_user_token.html#请求-body-参数) 和 [“响应 body 字段”](/document/server-side/easemob_user_token.html#响应-body-字段) 两节。
- [服务端设置用户属性文档](/document/server-side/user_attribute_set.html) 的 [“请求 body”](/document/server-side/user_attribute_set.html#请求-body) 和 [“调用频率上限”](/document/server-side/user_attribute_set.html#调用频率上限) 两节。

:::

## 下一步

- [实现客服消息与访客端接入](/solution/customer_service/quick_start.html)
- [下载与启动 Demo](/solution/customer_service/downloads.html)
