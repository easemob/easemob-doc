# Integration Prerequisites

Define user tiers and account mappings before integrating messaging, support, and voice rooms. You can verify each module independently.

For details, see the initialization guides for [Android](https://doc.easyim.ai/sdk/v5/android/initialization.html), [iOS](https://doc.easyim.ai/sdk/v5/ios/initialization.html), and [Web](https://doc.easyim.ai/sdk/v5/web/initialization.html), [REST API overview](https://doc.easyim.ai/rest/overview.html), and [REST API rate limits](https://doc.easyim.ai/rest/limitationapi.html).

## Preparation steps

### Step 1. Prepare the app and test accounts

Check the [platform and version requirements](/solution/smart_contract/supported_platforms.html) before configuring your test environment.

- Register an account and create an app in the [EasyIM Console](https://console.easyim.ai/user/login). Record the **App Key** (in the format `orgname#appname`), **Client ID**, and **Client Secret**. Start with the development version. After integration testing, follow the instructions in the Console to switch to production.
- In the Console, go to **Overview > Domain Configuration** and record the **REST API address** and **WebSocket address**. When integrating the EasyIM SDK, disable DNSConfig and use fixed domains. Do not use HTTP DNS for service discovery.
- Activate an IM plan in the EasyIM Console. To test voice rooms, create a project in the Agora Console, obtain the **App ID**, and enable the **App Certificate**.
- On the **Users** page under **Operation > IM Admin**, create at least 3 test accounts, including the official operations account `u_official_ops` and the regular users `u_10001` and `u_10002`. Record the user IDs and tokens. In production, the app server issues tokens.
- If you need offline push, configure FCM for Android and APNs for iOS. EasyIM does not use device vendor push channels for mainland China.
- Create a segmentation table in the app database. Record the user ID, cohort, tier, and tags for automatic group assignment and tier changes.

:::tip
**Protect credentials.** Store the `Client Secret`, app token, and Agora `App Certificate` only on the app server. Clients use a user ID and user token to log in to IM. They also need an RTC token to join a voice room.
:::

For details, see [Create an app](https://doc.easyim.ai/product/console/app_create.html), [Data centers and fixed domains](https://doc.easyim.ai/product/data_center.html), and [Manage apps and credentials](https://doc.easyim.ai/product/console/app_manage.html).

### Step 2. Map user accounts and store segmentation tags

Map each app user ID to exactly one IM user ID and vice versa. If your app user ID meets the naming requirements, use it directly as the IM `username`. Use only lowercase letters, digits, underscores, hyphens, and periods, up to 64 bytes. Store segmentation data in the app database and the group's `custom` extension field. Keep it out of the IM nickname.

| Field | Example | Purpose |
| :--- | :--- | :--- |
| `biz_user_id` | `10001` | Primary key in the app, mapped to IM username `u_10001` |
| `tier` | `new` / `kyc` / `trader` / `kol` / `vip` | User tier and group mapping |
| `batch_id` | `2026-12-03` | Onboarding cohort that determines group assignment |
| `tags` | `kyc_done` / `deposit` / `first_trade` | Behavioral tags for tier upgrades and targeted content |
| `source` | `kol_1024` / `organic` | Channel attribution for KOL groups and dashboards |
| `risk_level` | `normal` / `watch` / `ban` | Risk status that determines permissions for private chats, group membership, and posting |

When the app server calls the authorized registration API, send an array as the request body. Each element contains only `username` and `password`.

```bash
curl -X POST 'https://{host}/your_org/your_app/users' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -H 'Content-Type: application/json' \
  -d '[{ "username": "u_10001", "password": "Init#Passw0rd" }]'
```

:::tip
Use the IM password only for initial registration. In production, after the user logs in to your app, the app server obtains a user token. The client does not need to receive or display the IM password.
:::

### Step 3. Issue tokens

Issue the following tokens on the app server.

| Token | Purpose | Issuer | Recommended lifetime or refresh policy |
| :--- | :--- | :--- | :--- |
| App token | Server-side REST calls to create groups, mute members, and send messages | App server | Cache and refresh 10 minutes before expiration. |
| User token | Client login to IM | App server | Match the app session, for example, 24 hours. |
| RTC token | Client access to a voice room channel | App server | Cover one event, for example, 2–4 hours. |

App tokens and user tokens share the `/token` endpoint and a combined limit of **300 calls per second per App Key**. The app server generates RTC tokens using the Agora App ID, App Certificate, channel name, and `uid`. Check the token generator signature in the official Agora token documentation and sample project. Clients must use the channel name and `uid` exactly as the app server provides them.

For sample requests to obtain app tokens and user tokens, see the [quick start](/solution/smart_contract/quick_start.html).

## Cache and refresh app tokens

This single-file Java example uses the `HttpClient` included in JDK 11 and later to cache an app token in memory and refresh it 10 minutes before expiration. When requesting a user token, the first HTTP 401 response invalidates the cache. The app server obtains a new app token and retries once. For deployment guidance, see [Production configuration](#production-configuration).

```java
import java.net.URI;
import java.net.http.HttpClient;
import java.net.http.HttpRequest;
import java.net.http.HttpResponse;

public final class ImTokenService {
    private final String host, org, app, clientId, clientSecret;
    private final HttpClient http = HttpClient.newHttpClient();
    private volatile String appToken;
    private volatile long expireAt; // epoch millis

    public ImTokenService(String host, String org, String app, String clientId, String clientSecret) {
        this.host = host; this.org = org; this.app = app;
        this.clientId = clientId; this.clientSecret = clientSecret;
    }

    public synchronized String appToken() throws Exception {
        if (appToken != null && System.currentTimeMillis() < expireAt - 600_000) return appToken;
        String url = host + "/" + org + "/" + app + "/token";
        String body = "{\"grant_type\":\"client_credentials\",\"client_id\":\"" + clientId
                + "\",\"client_secret\":\"" + clientSecret + "\"}";
        HttpResponse<String> resp = http.send(HttpRequest.newBuilder(URI.create(url))
                .header("Content-Type", "application/json")
                .POST(HttpRequest.BodyPublishers.ofString(body)).build(),
                HttpResponse.BodyHandlers.ofString());
        // This example uses a regular expression. In production, deserialize with Jackson or Gson.
        String token = Json.field(resp.body(), "access_token");
        long ttl = Long.parseLong(Json.field(resp.body(), "expires_in"));
        appToken = token;
        expireAt = System.currentTimeMillis() + ttl * 1000L;
        return token;
    }

    public String userToken(String username, long ttlSeconds) throws Exception {
        String url = host + "/" + org + "/" + app + "/token";
        String body = "{\"grant_type\":\"inherit\",\"username\":\"" + username
                + "\",\"autoCreateUser\":false,\"ttl\":" + ttlSeconds + "}";
        for (int attempt = 0; attempt < 2; attempt++) {
            HttpResponse<String> resp = http.send(HttpRequest.newBuilder(URI.create(url))
                    .header("Content-Type", "application/json")
                    .header("Authorization", "Bearer " + appToken())
                    .POST(HttpRequest.BodyPublishers.ofString(body)).build(),
                    HttpResponse.BodyHandlers.ofString());
            // An app token can expire before expires_in. On HTTP 401, obtain a new token and retry once.
            if (resp.statusCode() == 401 && attempt == 0) { invalidateAppToken(); continue; }
            if (resp.statusCode() != 200) {
                throw new IllegalStateException("user token failed: HTTP " + resp.statusCode());
            }
            return Json.field(resp.body(), "access_token");
        }
        throw new IllegalStateException("user token failed after 401 retry");
    }

    private synchronized void invalidateAppToken() { appToken = null; expireAt = 0; }

    private static final class Json {
        static String field(String json, String key) {
            java.util.regex.Matcher m = java.util.regex.Pattern
                    .compile("\"" + key + "\"\\s*:\\s*(\"([^\"]*)\"|(-?\\d+))").matcher(json);
            if (!m.find()) throw new IllegalStateException("missing field: " + key);
            return m.group(2) != null ? m.group(2) : m.group(3);
        }
    }
}
```

:::tip
`autoCreateUser` is required. The `ttl` parameter and the `expires_in` response field normally use seconds. **VIP 5 clusters use milliseconds.** This Java example calculates expiration in seconds. For VIP 5 clusters, use milliseconds to set the lifetime and calculate when the cache expires.
:::

## Production configuration

Review these changes before moving from the examples to production.

| Example or practice to change | Production requirement |
| :--- | :--- |
| Cache the app token in a process variable | Share the token across instances through Redis and use a refresh lock. |
| Build JSON manually | Serialize with Jackson or Gson to avoid injection and escaping issues. |
| Use a user password for IM | Store credentials in the app database and use the password for IM only when creating the account. |
| Apply no rate limits | Set separate rate limits for registration, login, and group creation. |
| Fix the token lifetime at 3600 | Configure it based on session length and security policies. |
| Rely on DNSConfig for automatic address discovery | Disable DNSConfig and use fixed REST and WebSocket domains to avoid changes in address resolution. |
| Determine tiers on the client | Run all segmentation decisions as scheduled jobs on the app server. Clients only read the results. |

For details, see [Get an app token](https://doc.easyim.ai/rest/easemob_app_token.html), [Get a user token](https://doc.easyim.ai/rest/easemob_user_token.html), [Register a user with authorization](https://doc.easyim.ai/rest/account_register_authorized_single.html), [Ban a user](https://doc.easyim.ai/rest/account_ban.html), and [REST API rate limits](https://doc.easyim.ai/rest/limitationapi.html).

## Next steps

- [Integrate the IM SDK](/solution/smart_contract/integrate_im.html)
- [Try Group Chat and Voice Rooms](/solution/smart_contract/quick_start.html)
