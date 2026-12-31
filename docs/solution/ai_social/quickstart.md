# 实现首次 AI 回复与语音通话

完成本文操作后，用户可以向 AI 角色发送一条文本消息，在同一气泡中看到分片回复，随后发起语音通话、打断 AI 并在挂断后查看通话记录。完整集成流程详见 [接入准备](/solution/ai_social/setup_and_access.html)。

## 环境与版本要求

| 端 | 要求 | 说明 |
| --- | --- | --- |
| Android | IM SDK **4.21.0+**；RTC SDK **4.5.1+**；API 16+ | 流式消息最低 4.19.0；语音转文字 4.21.0 |
| iOS | IM SDK **4.21.0+**；RTC SDK **4.5.1+**；iOS 9.0+；Xcode 12+ | 流式消息最低 4.19.0；语音转文字 4.21.0 |
| Web | IM SDK **4.21.0+（限 4.x 线，不含 5.x）**；`agora-rtc-sdk-ng` 最新稳定版；Node 18+ | 流式消息最低 4.19.1；生产必须 HTTPS |
| 服务端 | Node.js 18+ / Go / Java 均可；能访问 IM、RTC 与 AI 引擎 REST | 需要公网可达的回调地址 |

:::tip
Web 端务必锁定 4.x 依赖：`npm i easemob-websdk@^4.21.0`（或 `@legacy`）。npm 的 `latest` 已是 5.x，**没有默认导出**，本文的 `import WebIM from "easemob-websdk"` 会直接报 `does not provide an export named 'default'`；5.x 的流式字段也改为 `msgServerId` 与 `stream.fullText`，与本文 4.x 写法不兼容。
:::

## 接入流程

### 步骤 1 准备凭证并配置应用

登录 [环信控制台](https://console.easemob.com/user/login)，选择 **应用管理**，点击目标应用的测试版或正式版 App Key。请在同一应用、同一环境下完成以下配置，避免混用测试版与正式版凭证。

#### 获取应用凭证

在 **应用概览 > 开发配置信息** 中查看 IM 凭证。要验证语音通话，请先在 **增值服务 > 实时音视频** 中 [开通实时音视频服务](/product/console/purchase_value_added.html#实时音视频服务)，再返回应用概览查看 RTC 凭证。

| 凭证 | 获取位置 | 用途 |
| --- | --- | --- |
| App Key | [开发配置信息](/product/console/app_manage.html#获取应用凭证) 中的 AppKey | 客户端初始化 IM SDK |
| Client ID / Client Secret | [开发配置信息](/product/console/app_manage.html#获取应用凭证) 中的 Client ID 和 Client Secret | 服务端获取 IM App Token |
| RTC App ID | 开通实时音视频后，查看 [开发配置信息](/product/console/app_manage.html#获取应用凭证) 中的 RTC AppId | 初始化 RTC SDK，并指定智能体加入的 RTC 项目 |
| RTC App Certificate（App 证书） | 与 RTC App ID 对应的 RTC App Certificate | 服务端使用该证书签发 RTC Token |
| AI 引擎客户 ID / 客户密钥 | 联系环信商务 | 服务端构造调用 AI 引擎 REST API 的鉴权头 |
| LLM API Key / URL | 业务侧模型服务 | 调用模型生成回复 |
| TTS 凭证 | 业务侧 TTS 服务或引擎支持的语音合成服务商 | 使用角色音色合成语音 |
| 推送证书 | 从对应厂商平台获取，在环信控制台 [添加推送证书](/value-added/push/push_certificate_config.html#添加推送证书) | 验证 App 离线时的新消息提醒 |

:::tip
**凭证安全**：Client Secret、RTC App Certificate、AI 引擎客户密钥、LLM API Key 和 TTS 密钥只保存在服务端。客户端使用 App Key 和 RTC App ID 初始化 SDK，分别向业务服务端申请 IM 用户 Token 和用户入会用的 RTC Token。
:::

#### 签发 RTC Token

使用环信控制台中同一应用的 RTC App ID 和 RTC App Certificate，在业务服务端为用户和智能体分别生成 RTC Token。两者使用相同的频道名和不同的 UID。将用户的 Token 返回客户端，将智能体的 Token 填入创建智能体请求的 `properties.token`。

生成方法详见 [声网 RTC Token 鉴权文档](https://docs.shengwang.cn/realtime-media/rtc/build/setup-and-access/token-authentication/android)。本方案使用环信应用关联的 RTC 项目，无需为了运行示例另建声网项目。有效期和续期方式详见 [RTC Token 生成与续期](/solution/ai_social/voice_call.html#rtc-token-生成与续期)。

#### 配置 IM 应用

建议在控制台完成以下配置。

1. **用户注册模式设为授权注册**，由服务端统一建号，不让客户端开放注册。
2. **关闭好友关系检查**（如果产品允许陌生人直接和角色聊天）；否则先加好友才能发单聊。
3. **开通发送后回调**，配置回调地址；发送前回调按需开通，只用于拦截。
4. **开通内容审核**。如需消息翻译或即时推送，请在“增值服务”中开通相应服务。语音转文字需联系环信商务开通，详见 [开通方式与调用要求](/solution/ai_social/value_added.html#开通方式与调用要求)。
5. **按需配置离线推送**。在应用的左侧菜单中，根据实际显示的入口选择以下路径之一，添加对应厂商的推送证书。
   - **即时通讯 > 推送配置 > 证书配置**
   - **功能配置 > 增值功能 > 即时推送 > 证书管理**

:::tip
App Key 的格式是 `org_name#app_name`。REST 路径里的 `{org_name}`、`{app_name}` 必须与 Client ID / Secret 所属应用一致，不能拿测试应用的密钥调正式应用的域名。
:::

### 步骤 2 注册账号并验证服务端发消息

服务端获取 App Token 后，分别注册用户和 AI 角色账号，设置角色资料，再以角色身份发送一条文本消息。

#### 获取 App Token

建议在服务端缓存 App Token，在过期前 5 分钟刷新，避免每次发消息都重新申请。

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/token' \
  -H 'Content-Type: application/json' \
  -d '{
    "grant_type": "client_credentials",
    "client_id": "YOUR_CLIENT_ID",
    "client_secret": "YOUR_CLIENT_SECRET",
    "ttl": 3600
  }'
```

#### 注册用户和角色账号

用户名只能用小写字母、数字、下划线、短横线和点，长度不超过 64 字节；不要用手机号、邮箱、UUID。

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '[
    {"username": "user_10001", "password": "RANDOM_PASSWORD_1"},
    {"username": "bot_lin_001_u10001", "password": "RANDOM_PASSWORD_2"}
  ]'
```

#### 设置 AI 角色资料

将昵称、头像、签名写入用户属性，将人格、音色和形象 ID 存入业务数据库。

```bash
curl -X PUT 'https://{host}/{org_name}/{app_name}/metadata/user/bot_lin_001_u10001' \
  -H 'Content-Type: application/x-www-form-urlencoded' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  --data-urlencode 'nickname=林间' \
  --data-urlencode 'avatarurl=https://cdn.example.com/avatar/lin.png' \
  --data-urlencode 'sign=住在森林里的电台主播' \
  --data-urlencode 'ext={"personaId":"p_lin_001","voiceId":"female_warm_01"}'
```

#### 以 AI 角色身份发送文本消息

`sync_device` 控制是否同步给发送方的其他在线设备；服务端主动消息一般设为 `true`，让多端看到。

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/messages/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer YOUR_APP_TOKEN' \
  -d '{
    "from": "bot_lin_001_u10001",
    "to": ["user_10001"],
    "type": "txt",
    "sync_device": true,
    "body": {"msg": "你来了。今天想聊点什么？"}
  }'
```

单聊 REST 的默认限制是 **100 次/秒、6000 条/分钟、单次最多 600 个接收方**；超限分别返回 429、403、400。完整限制详见 [发送单聊消息](https://doc.easemob.com/document/server-side/message_single.html#调用频率上限)。

:::tip
REST 发出的消息 **默认不写入会话列表**。要让 AI 主动消息、通话记录、结果卡片在接收方的会话列表里出现，需在控制台开通 [REST 发消息写会话列表](https://doc.easemob.com/product/console/basic_conversation_group_chatroom.html#rest-发消息写会话列表)。`sync_device` 只决定消息是否同步给 **发送方自己** 的其他在线设备，与接收方会话列表无关。
:::

### 步骤 3 处理消息回调并发送流式回复

客户端向配对账号 `bot_{roleId}_{userId}` 发送消息后，IM 触发发送后回调。服务端根据 `to` 直接确定配对账号并构建上下文，无需再按 `from` 路由。模型生成回复后，服务端通过 REST 分片发送，客户端合并分片。

发送前回调会阻塞消息投递，默认等待时间为 200 毫秒，适用于审核拦截。模型生成回复容易超过这一时限，因此推荐使用不阻塞投递的发送后回调，异步生成回复。

以下 Node.js 示例演示验签、立即返回 200、按 `msg_id` 去重、异步生成和流式发送，同时处理超时、长度截断和中断收尾。示例中的 `generate` 返回模拟文本，生成任务在进程内调度。

:::tip
**生产环境配置**：请将示例中的模拟回复和进程内调度替换为实际的模型调用和任务队列，并接入 Token 服务及持久化去重机制。示例注释中的 `EX 300` 表示 5 分钟，低于 [幂等与去重](/solution/ai_social/private_chat.html#幂等与去重) 中建议的至少 10 分钟。部署前请核对去重有效期。
:::

运行前提：示例用 ESM 写法，需在 `package.json` 里设 `"type": "module"`（或把文件存为 `.mjs`），并先执行 `npm i express`；否则 `node server.js` 会报 `Cannot use import statement outside a module`。

```javascript
import crypto from "node:crypto";
import express from "express";

const {
  EM_HOST: HOST,
  EM_ORG: ORG,
  EM_APP: APP,
  EM_APP_TOKEN,
  EM_WEBHOOK_SECRET: WEBHOOK_SECRET,
} = process.env;

if (!HOST || !ORG || !APP || !EM_APP_TOKEN) {
  throw new Error("Missing required env: EM_HOST, EM_ORG, EM_APP, EM_APP_TOKEN");
}

const AGENT_ID = "bot_lin_001_u10001";  // 示例写死一个配对；生产环境按实际配对动态匹配
const MAX_SEEN = 10_000;
const seen = new Set(); // 生产环境替换为 Redis SET key NX EX 300

const app = express();
app.use(express.json({ limit: "256kb" }));

function verifySignature({ callId, timestamp, security }) {
  if (!WEBHOOK_SECRET) {
    // 仅非生产环境放行；生产环境缺密钥直接抛错
    if (process.env.NODE_ENV === "production") throw new Error("EM_WEBHOOK_SECRET required in production");
    return true;
  }
  if (!callId || !timestamp || !security) return false;
  const expected = crypto
    .createHash("md5")
    .update(`${callId}${WEBHOOK_SECRET}${timestamp}`)
    .digest("hex");
  const a = Buffer.from(expected, "utf8");
  const b = Buffer.from(String(security), "utf8");
  return a.length === b.length && crypto.timingSafeEqual(a, b);
}

function markSeen(msgId) {
  if (seen.has(msgId)) return false;
  seen.add(msgId);
  if (seen.size > MAX_SEEN) {
    const oldest = seen.values().next().value;
    seen.delete(oldest);
  }
  return true;
}

// TODO: 生产环境替换为带缓存与 401 自动刷新的 token 服务
async function getAppToken() {
  return process.env.EM_APP_TOKEN;
}

app.post("/webhook/easemob", (req, res) => {
  const e = req.body;
  if (!e || typeof e !== "object") return res.sendStatus(400);
  if (!verifySignature(e)) return res.sendStatus(401);

  res.sendStatus(200); // 验签通过后先回 200，避免回调超时重试

  if ((e.eventType !== "chat" && e.eventType !== "chat_offline") || e.chat_type !== "chat") return;
  if (e.to !== AGENT_ID || e.from === AGENT_ID) return;  // 生产：改为 e.to 匹配 bot_ 前缀，并对接业务库查配对信息

  const firstBody = e.payload?.bodies?.[0];
  if (firstBody?.type !== "txt") return;

  const text = firstBody.msg?.trim();
  if (!text || !e.msg_id || !markSeen(e.msg_id)) return;

  setImmediate(() => {
    reply(e.from, text).catch((err) => {
      console.error(`[reply error] msg_id=${e.msg_id} from=${e.from}:`, err);
    });
  });
});

async function reply(toUser, userText) {
  const answer = (await generate(userText))?.trim();
  if (!answer) return;
  await sendStream(toUser, answer);
}

async function sendStream(toUser, fullText) {
  const url = `https://${HOST}/${ORG}/${APP}/stream_message/user`;
  const token = await getAppToken();
  // 一条流式消息所有分片合计上限 128KB，做安全截断兜底
  const safeText = truncateUtf8(fullText, 120 * 1024);
  const chunks = splitByGrapheme(safeText, 24);
  let msgId = null;
  let seq = 0;

  try {
    for (let i = 0; i < chunks.length; i++) {
      seq = i; // seq 从 0 开始递增
      const isLast = i === chunks.length - 1;
      const body = {
        msg: chunks[i],
        seq,
        finish: isLast,
        ...(i === 0 ? { type: "markdown" } : {}),
        ...(isLast ? { finishReason: 0 } : {}), // 业务码可自行约定（0 表示正常结束）
        ...(msgId ? { msgId } : {}),
      };

      const r = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ from: AGENT_ID, to: toUser, body }),
        signal: AbortSignal.timeout(10_000),
      });

      if (!r.ok) {
        throw new Error(`stream seq=${i} status=${r.status}: ${await r.text()}`);
      }

      if (i === 0) {
        msgId = (await r.json())?.data?.msgId ?? null;
        if (!msgId && !isLast) {
          throw new Error("First stream chunk succeeded but returned no data.msgId");
        }
      }

      if (!isLast) await sleep(280);
    }
  } catch (err) {
    // 若已发出过非终态分片，尽力补发结束帧防止客户端气泡一直悬停
    if (msgId) {
      await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          from: AGENT_ID,
          to: toUser,
          body: {
            msgId,
            msg: "\n\n（回复中断，请稍后重试）",
            seq: seq + 1,
            finish: true,
            finishReason: 1,
          },
        }),
        signal: AbortSignal.timeout(5_000),
      }).catch(() => {});
    }
    throw err;
  }
}

const segmenter = new Intl.Segmenter("zh", { granularity: "grapheme" });
function splitByGrapheme(text, size) {
  const chars = Array.from(segmenter.segment(text), (s) => s.segment);
  const out = [];
  for (let i = 0; i < chars.length; i += size) {
    out.push(chars.slice(i, i + size).join(""));
  }
  return out;
}

function truncateUtf8(str, maxBytes) {
  if (Buffer.byteLength(str, "utf8") <= maxBytes) return str;
  return Buffer.from(str, "utf8").subarray(0, maxBytes).toString("utf8").replace(/\uFFFD$/, "");
}

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function generate(prompt) {
  return `我听见了：「${prompt.slice(0, 40)}」。`;
}

app.listen(3000, () => console.log("webhook on :3000"));
```

流式消息有三条硬限制：**相邻分片间隔 ≤ 30 秒、总时长 ≤ 30 分钟、总文本 ≤ 128 KB**；超限分别报 14033、14034、14032。首片必须 `seq:0`，后续分片必须带同一个 `msgId`。详见 [发送单聊流式消息](https://doc.easemob.com/document/server-side/message_stream_send_single.html#支持范围与限制)。

:::tip
流式消息 **不在平台内容审核范围内**（官方“消息功能支持”表中内容审核为“否”，发送前/发送后回调同样不触发）。AI 输出必须在服务端生成侧自行审核后再分片下发，不能依赖平台进行审核。
:::

:::tip
可用两个测试账号互发一条消息，确认回调日志里有 `msg_id`，客户端能在同一条气泡里看到文字逐段出现。若一直没有分片，先查首片是否返回了 `msgId`。
:::

### 步骤 4 初始化客户端并收发消息

选择对应平台，初始化 IM SDK、注册监听并登录，然后向配对账号发送消息，检查是否收到流式回复。

::: tabs#code

@tab Android

```java
// 1) 初始化（主进程）
EMOptions options = new EMOptions();
options.setAppKey("org_name#app_name");
options.setAutoLogin(false);
EMClient.getInstance().init(getApplicationContext(), options);

// 2) 监听消息（初始化后立即注册）
EMClient.getInstance().chatManager().addMessageListener(new EMMessageListener() {
    @Override public void onMessageReceived(java.util.List<EMMessage> messages) {
        for (EMMessage m : messages) { render(m); }
    }
    @Override public void onStreamMessageReceived(java.util.List<EMMessage> messages) {
        for (EMMessage m : messages) { renderStream(m); }
    }
});

// 3) 用服务端签发的 User Token 登录
EMClient.getInstance().loginWithToken(userId, userToken, new EMCallBack() {
    @Override public void onSuccess() { /* 进入会话页 */ }
    @Override public void onError(int code, String error) { /* 提示并重试 */ }
});

// 4) 发文本
EMMessage msg = EMMessage.createTextSendMessage("你好", agentUserId);
msg.setChatType(EMMessage.ChatType.Chat);
EMClient.getInstance().chatManager().sendMessage(msg);
```

@tab iOS

```swift
// 1) 初始化
let options = EMOptions(appkey: "org_name#app_name")
options.isAutoLogin = false
EMClient.shared().initializeSDK(with: options)

// 2) 监听（初始化后立即注册）
EMClient.shared().chatManager?.add(self, delegateQueue: nil)

// 3) 登录
EMClient.shared().login(withUsername: userId, token: userToken) { _, error in
    if let error { print("login failed: \(error)") }
}

extension ChatViewController: EMChatManagerDelegate {
    func messagesDidReceive(_ messages: [EMChatMessage]) {
        messages.forEach { render($0) }
    }
    func onStreamMessagesReceived(_ messages: [EMChatMessage]) {
        messages.forEach { renderStream($0) }
    }
}

// 4) 发文本
let body = EMTextMessageBody(text: "你好")
let msg = EMChatMessage(conversationID: agentUserId, body: body, ext: nil)
msg.chatType = .chat
EMClient.shared().chatManager?.send(msg, progress: nil, completion: nil)
```

@tab Web

```javascript
import WebIM from "easemob-websdk";

// 1) 初始化
const conn = new WebIM.connection({ appKey: "org_name#app_name" });

// 2) 监听（连接创建后立即注册）
conn.addEventHandler("chat", {
  onTextMessage: (message) => render(message)
});

// 3) 登录
await conn.open({ user: userId, accessToken: userToken });

// 4) 发文本
const msg = WebIM.message.create({
  type: "txt",
  msg: "你好",
  to: agentUserId,
  chatType: "singleChat"
});
await conn.send(msg);
```

:::

:::tip
Android、iOS 和 Web 的流式回调分别为 `onStreamMessageReceived`、`onStreamMessagesReceived` 和 `onStreamMessage`。请单独注册流式回调，普通消息回调只能收到最后的完整消息。

Web 端同名回调只应注册在 **一个** handler ID 下。`dispatch` 会遍历所有 ID 分发事件。若在 `"chat"` 和另一个 handler 中分别注册 `onStreamMessage`，同一分片会触发两次回调。请集中注册流式监听，分别处理普通消息和流式消息。
:::

### 步骤 5 发起 AI 语音通话

建议先让客户端加入 RTC 频道，再由服务端创建 AI 智能体并让它加入同一频道，减少用户在空频道中的等待时间。以 RTC 远端用户加入或收到首帧音频作为通话开始的依据。

#### 客户端加入 RTC 频道

客户端先向业务服务端申请 `channel`、`uid` 和 `rtcToken`，再加入频道。

::: tabs#code

@tab Android

```java
RtcEngineConfig config = new RtcEngineConfig();
config.mContext = getApplicationContext();
config.mAppId = rtcAppId;
config.mEventHandler = handler;
RtcEngine engine = RtcEngine.create(config);

ChannelMediaOptions options = new ChannelMediaOptions();
options.clientRoleType = Constants.CLIENT_ROLE_BROADCASTER;
options.channelProfile = Constants.CHANNEL_PROFILE_LIVE_BROADCASTING;
options.publishMicrophoneTrack = true;
options.autoSubscribeAudio = true;
engine.joinChannel(rtcToken, channel, uid, options);
```

@tab iOS

```swift
let engine = AgoraRtcEngineKit.sharedEngine(withAppId: rtcAppId, delegate: self)
let options = AgoraRtcChannelMediaOptions()
options.clientRoleType = .broadcaster
options.publishMicrophoneTrack = true
options.autoSubscribeAudio = true
engine.joinChannel(byToken: rtcToken, channelId: channel, uid: uid, mediaOptions: options)
```

@tab Web

```javascript
import AgoraRTC from "agora-rtc-sdk-ng";

const client = AgoraRTC.createClient({ mode: "rtc", codec: "vp8" });
client.on("user-published", async (user, mediaType) => {
  await client.subscribe(user, mediaType);
  if (mediaType === "audio") user.audioTrack.play();
});
await client.join(rtcAppId, channel, rtcToken, uid);
const mic = await AgoraRTC.createMicrophoneAudioTrack();
await client.publish([mic]);
```

:::

:::tip
RTC SDK 的包名、类名以控制台下载的集成包与示例工程为准；示例沿用 SDK 原始命名，请使用对应平台的接口。Android 的 `RtcEngine.create(config)` 声明 `throws Exception`，粘贴进方法体时需 try/catch 或在方法签名上声明，否则无法通过编译。
:::

#### 服务端创建智能体

将智能体加入客户端所在的频道。`token` 是智能体入会使用的 RTC Token，`remote_rtc_uids` 填写用户 ID。目前只支持订阅一个用户。

```bash
curl -X POST "https://${AI_ENGINE_HOST}/cn/api/conversational-ai-agent/v2/projects/YOUR_APP_ID/join" \
  -H "Authorization: ${AI_ENGINE_AUTH_HEADER}" \
  -H 'Content-Type: application/json' \
  -d '{
    "name": "call_bot_lin_001_u10001_1737111452",
    "properties": {
      "channel": "ai_call_bot_lin_001_u10001",
      "token": "AI_RTC_TOKEN",
      "agent_rtc_uid": "900001",
      "remote_rtc_uids": ["10001"],
      "asr": {"language": "zh-CN"},
      "llm": {
        "url": "https://your-llm.example.com/v1/chat/completions",
        "api_key": "YOUR_LLM_KEY",
        "system_messages": [
          {"role": "system", "content": "你是林间，一位温柔的电台主播。用口语回答，每句不超过 40 字。"}
        ],
        "greeting_message": "喂，我在呢。",
        "failure_message": "刚才走神了，你再说一遍好吗？",
        "max_history": 20
      },
      "tts": {
        "vendor": "TTS_VENDOR",
        "params": {
          "group_id": "YOUR_TTS_GROUP_ID",
          "key": "YOUR_TTS_KEY",
          "model": "TTS_MODEL",
          "voice_setting": {"voice_id": "VOICE_ID", "speed": 1, "vol": 1, "pitch": 0},
          "audio_setting": {"sample_rate": 16000}
        }
      },
      "idle_timeout": 120
    }
  }'
```

请按以下方式替换示例参数。

- `AI_ENGINE_HOST` 使用对话式 AI 引擎开通页提供的服务地址，`YOUR_APP_ID` 使用客户端加入频道时所用的 RTC App ID。
- `AI_ENGINE_AUTH_HEADER` 由业务服务端使用 AI 引擎客户 ID 和客户密钥生成，或由业务侧 Token 服务统一签发。该鉴权头仅用于服务端请求，不下发给客户端。
- `AI_RTC_TOKEN` 使用服务端为智能体签发的 RTC Token。签发时的 UID 必须与 `agent_rtc_uid` 一致，`remote_rtc_uids` 填写用户入会时使用的 RTC UID。
- `TTS_VENDOR`、`TTS_MODEL` 和 `VOICE_ID` 按控制台支持的供应商、模型和音色列表填写。

调用成功返回 `agent_id` 和 `status: RUNNING`。注意：**`/join` 返回成功只代表请求被接受，不代表智能体已经在频道里说话**；客户端要以 RTC 的远端用户加入或首帧音频为准。

#### 结束通话并写入记录

客户端先调用 `leaveChannel`，服务端再调用 `POST /v2/projects/{appid}/agents/{agent_id}/leave`。最后，业务侧发送一条通话记录消息，否则用户在会话中看不到本次通话记录。

:::tip
对话式 AI 引擎目前只支持中文和英文；单个 App ID 的并发用户数上限为 20，需要更高配额要联系商务申请。超过上限时 `/join` 会失败，客户端应提示“稍后再试”，请勿将用户留在空频道里。
:::

## 检查集成结果

请按顺序逐项验证。所有检查项通过后，再继续接入业务功能。

- 成功获取 App Token，且服务端缓存生效（连续两次调用不重复请求）。
- 用户与 AI 角色账号注册成功，用户名符合小写规则。
- 客户端能登录，会话列表出现与角色的单聊。
- 用户发消息后，回调在 30 秒内到达，日志里有 `msg_id`。
- 同一条消息重复回调两次，AI 只回复一次。
- 流式回复在同一气泡里逐字出现，结束后消息完整。
- 关掉 App 再打开，历史消息能漫游回来。
- 点“通话”能听到 AI 声音，说话能打断，挂断后会话里有通话记录。
- 角色头像、昵称在会话列表和聊天页一致。

## 下一步

完成验证后，按 [接入准备](/solution/ai_social/setup_and_access.html) 中的集成顺序接入完整功能。遇到问题时，详见 [常见问题与排查](/solution/ai_social/faq.html)。
