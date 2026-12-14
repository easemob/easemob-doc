# 实现客服消息与访客端接入

本页介绍如何验证客服消息流程。完成后，访客端应能在浏览器中接收 AI 回复。

## 接入流程

### 1. 准备账号与应用配置

[按接入准备完成控制台配置与账号鉴权。](/solution/customer_service/setup_and_access.html)

### 2. 实现服务端到访客端的消息投递

先通过 curl 验证 REST 调用，无需编写业务代码。以下操作按顺序执行，后续步骤使用前序步骤的返回结果。

**第 1 步：取 App Token**（有效期按 `ttl`：普通集群单位为秒，VIP 5 集群单位为毫秒）

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/token' \
  -H 'Content-Type: application/json' \
  -d '{
    "grant_type": "client_credentials",
    "client_id": "<YourClientID>",
    "client_secret": "<YourClientSecret>",
    "ttl": 3600
  }'
```

从响应中获取 `access_token`。该 Token 仅在服务端使用，不得下发到客户端。

:::tip
请参见 [环信官方文档站的使用环信 App Token 鉴权文档](/document/server-side/easemob_app_token.html) 的 [“请求 body 参数”](/document/server-side/easemob_app_token.html#请求-body-参数) 和 [“响应 body 字段”](/document/server-side/easemob_app_token.html#响应-body-字段) 两节。
:::

**第 2 步：注册访客与机器人账号**（请求体是 **数组**，单个用户也按数组提交）

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/users' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <AppToken>' \
  -d '[{"username":"v_10001","password":"<随机密码>"},{"username":"bot_cs_01","password":"<随机密码>"}]'
```

用户 ID 仅可使用 26 个小写字母 `a-z`、数字 `0-9` 与 `_ - .`，长度不超过 64 字节，**不得使用手机号、邮箱或 UUID**。

:::tip
请参见 [环信官方文档站的授权注册单个用户 REST API 文档](/document/server-side/account_register_authorized_single.html) 的 [“请求 body 参数”](/document/server-side/account_register_authorized_single.html#请求-body-参数) 和 [“响应 body 字段”](/document/server-side/account_register_authorized_single.html#响应-body-字段) 两节。
:::

**第 3 步：建一个会话群**（群主是机器人，成员是访客）

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/chatgroups' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <AppToken>' \
  -d '{
    "groupname": "cs-demo-001",
    "description": "customer service session",
    "public": false,
    "owner": "bot_cs_01",
    "members": ["v_10001"],
    "maxusers": 20,
    "allowinvites": true,
    "invite_need_confirm": false,
    "custom": "{\"scene\":\"cs\",\"sessionId\":\"S001\"}"
  }'
```

从响应中获取 `data.groupid`。`public` 是 **必填** 字段，缺少该字段将返回 `group must contain public field!`。`members` 中不得包含群主账号。

:::tip
请参见 [环信官方文档站的创建群组 REST API 文档](/document/server-side/group_create.html) 的 [“请求 body 参数”](/document/server-side/group_create.html#请求-body-参数) 和 [“响应 body 字段”](/document/server-side/group_create.html#响应-body-字段) 两节。
:::

**第 4 步：以机器人身份往群里发一条文本**

```bash
curl -X POST 'https://{host}/{org_name}/{app_name}/messages/chatgroups' \
  -H 'Content-Type: application/json' \
  -H 'Authorization: Bearer <AppToken>' \
  -d '{
    "from": "bot_cs_01",
    "to": ["<groupid>"],
    "type": "txt",
    "body": { "msg": "您好，这里是 AI 客服，请问有什么可以帮您？" }
  }'
```

单次最多发 3 个群，每秒最多 20 次调用、20 条消息。

:::tip
请参见 [环信官方文档站的发送群聊消息 REST API 文档](/document/server-side/message_group.html) 的 [“发送文本消息”](/document/server-side/message_group.html#发送文本消息) 和 [“调用频率上限”](/document/server-side/message_group.html#调用频率上限) 两节。
:::

**第 5 步：用 Web SDK 以访客身份登录并收消息**（见 [接入 Web 与 Flutter 访客端](/solution/customer_service/quick_start.html#_3-接入-web-与-flutter-访客端)）。

### 3. 接入 Web 与 Flutter 访客端

访客端负责初始化、登录和收发群消息。两端 SDK 的能力一致，主要差异是开发语言、包名和推送方式。**同一个访客账号可以在 Web 或 App 任一端登录**，账号与 Token 都由服务端签发。

| 对比项 | Web 访客端 | Flutter 访客端 |
| --- | --- | --- |
| SDK | `easemob-websdk` 4.x | 环信 Flutter SDK 4.x |
| 初始化 | `new WebIM.connection({ appKey })` | `ChatClient.getInstance.init(ChatOptions.withAppKey(appKey))` |
| 登录 | `conn.open({ user, accessToken })` | `loginWithToken(userId, token)` |
| 发群消息 | `WebIM.message.create({ ..., chatType: "groupChat" })` | `createTxtSendMessage(..., chatType: ChatType.GroupChat)` |
| 收消息 | `addEventHandler` 的 `onTextMessage` 等 | `chatManager.addEventHandler` 的 `onMessagesReceived` |
| 群解散 | `onGroupEvent`，`operation === "destroy"` | 群事件回调（[消息与会话呈现](/solution/customer_service/implement_messages.html#消息与会话呈现)） |
| 离线推送 | 不需要，页面关闭后靠进页补拉 | 需要，另配厂商通道（[推送与离线触达](/solution/customer_service/offline_and_recovery.html#推送与离线触达)） |

#### Web 最小示例

以下示例展示初始化、登录、消息监听与发送。需要替换以下两类参数：`appKey` 和登录参数（应由服务端下发，不应在页面中硬编码）。

```javascript
import WebIM from "easemob-websdk";

// 1. 初始化：只需 appKey
const conn = new WebIM.connection({ appKey: "<YourAppKey>" });

// 2. 先挂监听，再登录，避免登录后到的消息漏掉
conn.addEventHandler("cs", {
  onTextMessage: (message) => {
    console.log("收到文本：", message.from, message.msg);
  },
});

// 3. 登录：user 与 accessToken 都必须由你的服务端签发
conn.open({ user: "v_10001", accessToken: "<UserToken>" })
  .then(() => console.log("登录成功"))
  .catch((reason) => console.error("登录失败", reason));
```

发消息只需把 `chatType` 写成 `groupChat`、`to` 写成群组 ID：

```javascript
const msg = WebIM.message.create({
  type: "txt",
  msg: "我要退货",
  to: "<groupid>",
  chatType: "groupChat",
});
conn.send(msg).then(() => console.log("已发送"));
```

#### Flutter 初始化、登录与群消息发送

```dart
// 1. 初始化（appKey 来自控制台）
await ChatClient.getInstance.init(ChatOptions.withAppKey(appKey));

// 2. 登录：userId 与 token 由服务端下发
await ChatClient.getInstance.loginWithToken(userId, token);

// 3. 发文本：群聊必须显式 chatType，否则默认按单聊发送
final msg = ChatMessage.createTxtSendMessage(
  targetId: groupId,
  content: "我要退货",
  chatType: ChatType.GroupChat,
);
await ChatClient.getInstance.chatManager.sendMessage(msg);
```

两端均需满足以下条件：客户端完成登录，且账号为群成员，否则无法接收群消息；Flutter 的文本 / 图片 / 语音三个创建方法默认按单聊发送，群聊必须显式传 `ChatType.GroupChat`。

:::tip

请参见环信官方文档站的以下文档：

- [Web SDK 初始化文档](/v4/web/initialization.html) 的 [“初始化 SDK”](/v4/web/initialization.html#初始化-sdk) 一节。
- [Web SDK 登录文档](/v4/web/login.html) 的 [“登录方式”](/v4/web/login.html#登录方式) 一节。
- [Web SDK 发送消息文档](/v4/web/message_send.html) 的 [“发送文本消息”](/v4/web/message_send.html#发送文本消息) 一节。
- [Flutter SDK 初始化文档](/v4/flutter/initialization.html) 的 [“初始化 SDK”](/v4/flutter/initialization.html#初始化-sdk) 一节。
- [Flutter SDK 登录文档](/v4/flutter/login.html) 的 [“主动登录”](/v4/flutter/login.html#主动登录) 一节。
- [Flutter SDK 发送消息文档](/v4/flutter/message_send.html) 的 [“发送文本消息”](/v4/flutter/message_send.html#发送文本消息) 一节。

:::

## 检查集成结果

按表中顺序验收。任一项未通过时，应先排查对应原因，解决后再继续后续步骤。

| 序号 | 验收项 | 确认方式 | 失败排查项 |
| --- | --- | --- | --- |
| 1 | 服务端能换到 App Token | 响应含 `access_token`、`expires_in` | Client ID / Secret 是否同属一个 App；REST 域名是否对应集群 |
| 2 | 访客账号已建 | 注册响应 `entities[].username` 与预期一致 | 是否用了大写字母、手机号；是否重复注册返回 400 |
| 3 | 会话群已建 | 响应 `data.groupid` 非空 | `public` 是否传了；`owner` 是否存在 |
| 4 | 群里能收到机器人消息 | Web 端 `onTextMessage` 打印出内容 | 访客是否真是该群成员；是否登录成功 |
| 5 | 回调可到达客服中台 | 中台日志出现 `msg_id` | 回调地址是否可从公网访问；是否返回 200；secret 是否正确 |
| 6 | 中台能回一条 | 群里出现 AI 回复，且 `msg_id` 不重复 | 幂等键是否生效；状态是否仍为 AI 接待 |

回调自测不得使用返回 HTTP 302 重定向的地址，重定向将被判定为非 200 响应，30 秒内累计 90 次失败会封禁规则。

:::tip
请参见 [环信官方文档站的发送后回调文档](/document/server-side/callback_postsending.html) 的 [“重试与封禁机制”](/document/server-side/callback_postsending.html#重试与封禁机制) 和 [“回调响应”](/document/server-side/callback_postsending.html#回调响应) 两节。
:::

## 下一步

- [获取 Demo 并按原文顺序启动](/solution/customer_service/downloads.html)
- [基于 Demo 集成客服](/solution/customer_service/integrate_demo.html)
