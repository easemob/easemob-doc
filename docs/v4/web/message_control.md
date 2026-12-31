# 设置消息控制项

## 功能说明

从环信即时通讯 IM Web SDK 4.27.0 开始，你可以为每条普通单聊或群聊消息设置会话更新、未读计数和云端历史存储（消息漫游）三个控制项。三个控制项相互独立，默认均开启。

例如，发送“您的订单已发货”时，可以关闭全部三个控制项。用户仍能在聊天页面看到通知，会话列表中的消息预览、排序和未读数保持不变，服务端也不会将通知保存到漫游历史中。

三个字段均可按需设置。将字段设为 `true` 开启对应的控制项，设为 `false` 关闭。未设置的控制项按默认规则处理。读取时，建议使用 `!== false` 判断控制项是否开启。下表列出了 `msgConfig` 中的三个控制项及对应的字段。

| 控制项 | 字段 | 类型 | 设为 `false` 时的效果 |
| :--- | :--- | :--- | :--- |
| 会话更新 | `conversationUpdateEnabled` | `boolean` | 不更新会话的最后一条消息、最近更新时间和列表位置。 |
| 未读计数 | `unreadEnabled` | `boolean` | 接收方的会话未读数不增加，已有未读数不受影响。 |
| 云端历史存储 | `historyStorageEnabled` | `boolean` | 服务端不保存这条消息的漫游历史。在线投递、离线补收和客户端本地缓存不受影响。 |

## 使用限制

Web SDK 仅支持为单聊消息（`singleChat`）和群聊消息（`groupChat`）设置控制项。以下三类消息均不支持。

- 聊天室消息，`chatType` 为 `"chatRoom"`。
- 透传消息，`type` 为 `"cmd"`。
- 消息话题中的消息，`isChatThread` 为 `true`。

## 技术原理

1. 发送方调用 `WebIM.message.create` 创建消息，在 `msgConfig` 中设置控制项，再调用 `conn.send` **发送消息**。若三个控制项均未设置，SDK 不会在发送的消息中携带控制项字段。
2. 服务端根据 `historyStorageEnabled` 决定是否将消息存入**云端历史记录**。若关闭云端历史存储，接收方仍可收到该消息，但无法从服务端拉取该消息。
3. 使用 `MiniCore` 并加载 `localCache` 插件后，收发双方的 SDK 根据会话更新设置决定是否更新**本地会话**的最后一条消息、最近更新时间和列表位置。
4. 启用 `localCache` 后，接收方的 SDK 根据未读计数设置决定是否**增加会话未读数**。

若本地尚不存在对应的会话，且该消息不更新会话，`localCache` 会根据未读计数设置决定是否创建会话。若不计入未读数，SDK 不会创建空会话。若计入未读数，SDK 会在会话列表末尾创建一个未读数为 `1` 的会话，且不设置 `lastMessage`。

## 前提条件

- 已集成环信即时通讯 IM Web SDK 4.27.0 或以上版本，创建连接实例 `conn` 并登录，确保已连接到环信服务器。详见 [快速开始](quickstart.html)。
- 已获取接收方的用户 ID 或目标群组的群组 ID。发送群聊消息时，发送方须已加入目标群组且具有发言权限。
- 已了解环信即时通讯 IM 的 [使用限制](/product/limitation.html)。

如需由 SDK 自动维护 [本地会话](conversation_local.html)，请使用 `MiniCore` 并加载 `localCache` 插件。若要通过 `getServerConversations` 验证服务端会话数据，请先在 [环信控制台开通服务端会话列表功能](/product/console/basic_conversation_group_chatroom.html#服务端会话列表)。

## 发送带控制项的消息

:::notice
控制项仅接受布尔值 `true` 和 `false`。传入字符串 `"false"`、数字或 `null` 时，`conn.send` 会返回错误码 `205`。对不支持的消息类型设置任一控制项，即使显式设为 `true`，也会返回此错误。请先按 [使用限制](#使用限制) 判断消息类型，再设置控制项。
:::

以下示例发送一条单聊订单通知，并关闭全部三个控制项。`user2` 为接收方的用户 ID。若要发送群聊消息，请将 `to` 设为群组 ID，并将 `chatType` 设为 `"groupChat"`。

三个控制项与群消息已读回执字段 `allowGroupAck` 在 `msgConfig` 中处于同一级，可按需组合使用。

```javascript
const msg = WebIM.message.create({
  type: "txt",
  chatType: "singleChat", // 支持 "singleChat" | "groupChat"
  to: "user2",
  msg: "您的订单已发货",
  msgConfig: {
    conversationUpdateEnabled: false, // 不更新会话摘要与排序
    unreadEnabled: false,             // 不计入会话未读数
    historyStorageEnabled: false,     // 不保存服务端云端漫游历史
  },
});

conn
  .send(msg)
  .then((res) => {
    console.log("发送成功", res.serverMsgId, res.message.msgConfig);
  })
  .catch((err) => {
    console.error("发送失败", err);
  });
```

发送成功时，示例在 `then` 回调中输出服务端消息 ID（`res.serverMsgId`）和消息配置（`res.message.msgConfig`）。发送失败时，示例在 `catch` 回调中输出错误对象 `err`。

若要保留这条通知的漫游历史，省略示例中 `msgConfig` 的 `historyStorageEnabled` 字段即可。

## 接收消息并读取控制项

接收方在消息到达前调用 `conn.addEventHandler` 注册消息监听器。SDK 收到文本消息时触发 `onTextMessage` 回调。对于业务服务端通过 RESTful API 发送的普通文本消息，也可以在该回调中读取控制项。

以下示例在 `onTextMessage` 回调中逐项读取 `message.msgConfig` 中的控制项。只有字段值为 `false` 时，对应的控制项才关闭。

```javascript
conn.addEventHandler("messageControlHandler", {
  onTextMessage: (message) => {
    const conversationUpdateEnabled =
      message.msgConfig?.conversationUpdateEnabled !== false;
    const unreadEnabled = message.msgConfig?.unreadEnabled !== false;
    const historyStorageEnabled =
      message.msgConfig?.historyStorageEnabled !== false;

    console.log(conversationUpdateEnabled, unreadEnabled, historyStorageEnabled);
  },
});
```

示例依次输出是否更新会话、是否计入会话未读数和是否保存云端历史。不再需要监听消息时，调用 `conn.removeEventHandler("messageControlHandler")` 移除注册时使用的监听器。

如果还需要 [接收流式消息](message_stream_receive.html)，请在 `onStreamMessage` 回调中读取控制项。服务端在首个分片上设置的控制项对整条流式消息生效，后续分片回调中的控制项与首个分片一致。

## 验证设置是否生效

使用两个测试账号，选择已有消息预览的单聊会话。请在浏览器控制台查看发送结果和接收日志。验证期间避免收发其他消息，也不要将会话标为已读。

1. 在接收端注册监听器。若已启用 `localCache`，优先调用 [getLocalConversation](conversation_local.html) 获取目标会话。若未启用该插件，可调用 [getServerConversations](conversation_list.html) 获取服务端会话列表。记录目标会话中最后一条消息（`lastMessage`）的 ID 和未读数（`unReadCount`）。
2. 在发送端运行 [发送示例](#发送带控制项的消息)，确认控制台输出“发送成功”，并记录 `res.serverMsgId`。
3. 在接收端的 `onTextMessage` 回调中找到这条订单通知，确认控制台依次输出 `false false false`。
4. 在接收端使用与步骤 1 相同的方法再次查询会话，确认最后一条消息的 ID 和未读数与发送前一致。服务端会话列表异步更新。若使用 `getServerConversations`，请等待服务端完成更新后再核对。刚收到消息时查询到的旧数据无法证明控制项已生效。
5. 调用 `getHistoryMessages` 从服务端 [获取历史消息](message_retrieve.html)，确保查询范围覆盖通知的发送时间。核对消息 ID，确认结果中不包含这条通知。

## 注意事项

- 启用 `localCache` 后，通过 `getLocalConversation` 或 `getLocalConversations` 返回的 `lastMessage` 字段获取会话的最后一条消息时，SDK 会跳过已关闭会话更新的消息。撤回或删除会话中的最后一条消息后，重新确定最后一条消息时也遵循此规则。
- 如果由业务层自行维护会话列表，请在消息回调中分别判断 `conversationUpdateEnabled` 和 `unreadEnabled`，决定是否更新会话摘要和累加未读数。`getServerConversations` 返回的会话列表由服务端按控制项维护。
- 发送失败后，复用原消息对象调用 `conn.send` 重发消息时，SDK 保留原消息的控制项。

## 常见错误与排查

如果消息发送失败，先查看 `catch` 回调中的错误对象 `err`。若发送成功但会话显示与预期不符，请对照接收端读取的控制项排查。

### 常见错误码

下表列出了设置消息控制项时可能遇到的错误。

| 错误码 | 常量 | 说明 | 常见原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| `205` | `MESSAGE_PARAMETER_ERROR` | 消息参数错误。 | 控制项的值不是布尔值，或为不支持的消息类型设置了控制项。 | 检查字段类型。对不支持的消息类型，删除 `msgConfig` 中的三个控制项字段后再发送。 |

### 常见问题

**为什么本地创建的消息和接收方收到的消息中，控制项字段的数量不同？**

本地创建的消息对象只保留显式设置的字段，不会为未设置的字段补上 `true`。只要设置了任一控制项，发送成功回调中的 `res.message.msgConfig` 和接收端的 `message.msgConfig` 就会包含全部三个布尔字段。若均未设置，两处都不会出现这三个字段。

**为什么关闭未读计数后，页面上的未读数仍会增加？**

如果业务层在收到消息后直接累加未读数，请改为仅在 `message.msgConfig?.unreadEnabled !== false` 时累加。若使用 `localCache`，可调用 `getLocalConversation` 对比消息到达前后的 `unReadCount`，检查页面是否重复计数。

**为什么关闭云端历史存储后，本地仍能查到消息？**

将 `historyStorageEnabled` 设为 `false` 只控制服务端的漫游存储，本地缓存仍可保存这条消息。若未设置 `deliverOnlineOnly: true`，离线用户重新上线后仍可补收。请通过 `getHistoryMessages` 查询服务端历史消息，并按消息 ID 核对结果。

## 相关文档

- [发送消息](message_send.html)
- [接收消息](message_receive.html)
- [接收流式消息](message_stream_receive.html)
- [会话列表](conversation_list.html)
