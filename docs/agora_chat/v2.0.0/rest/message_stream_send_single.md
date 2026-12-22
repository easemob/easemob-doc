# Sending streaming messages in one-to-one chats

## Feature description

Agora Chat supports streaming messages in one-to-one and group chats. Recipients can read each part of a message as it is generated and sent. This is useful for AI conversations, real-time collaborative writing, and other scenarios where long text appears in stages.

Your application server generates streaming messages and sends them through the RESTful API. The [SDK receives the chunks, puts them in order, merges them, and invokes callbacks](/android/message_stream_receive.html). Clients cannot send streaming messages through the SDK.

## Key concepts

在阅读下文前，你可以先了解以下核心概念：

- **流式消息**：将一条完整消息拆分为多个分片，并按顺序逐步发送和接收的消息传输方式。
- **消息分片**：流式消息中的单个数据片段。多个分片按顺序组合后构成一条完整消息。
- **`msgId`**：消息 ID。整条流式消息的唯一标识。
- **seq**：消息分片标识。流式消息按序拆分为多个分片发送，首个分片序号为 `0`，后续依次递增，用于将分片合并为原消息。
- **finish**：标识当前分片是否为最后一个。

## Scope and limitations

- 会话类型：仅支持单聊和群聊，不支持聊天室。
- 消息类型：仅支持文本类型的流式消息。
- 发送方式：仅支持通过 [服务端 RESTful API](/message_stream_send_single.html) 发送。
- 客户端能力：[SDK 仅支持接收](/android/message_stream_receive.html)，不支持发送。
- 消息标识：`msgId` 标识整条流式消息。
- 消息限制：发送一条流式消息的限制如下：
  - **分片发送间隔**：相邻分片的发送间隔不能超过 30 秒，超时则返回 [错误 14033](#error-codes) 并终止流式消息。
  - **总传输时长**：所有分片的总传输时长不能超过 30 分钟，超时再发送分片则返回 [错误 14034](#error-codes)。
  - **总长度**：所有分片的文本内容总长度不能超过 128 KB，超限则返回 [错误 14032](#error-codes) 并终止流式消息。
  - **终止后**：流式消息一旦被终止，其后续的所有分片发送请求都将被拒绝。

## Sending and receiving streaming messages

![img](/images/android/message_stream_flowchart.png)

## Sending a streaming message to a user

### Rate limit

100 messages per second per App ID

### HTTP request

```http
POST https://{host}/app-id/{app_id}/stream_message/user
```

#### Path parameter

| Parameter | Type | Description | Required |
| --- | --- | --- | --- |
| `host` | String | The domain name assigned by the Chat service to access RESTful APIs. For how to get the domain name, see [Get your Chat connection details](/en/realtime-media/im/get-started/enable#get-your-chat-connection-details). | Yes |
| `app_id` | String | The unique identifier automatically assigned to each project by Agora. | Yes |

#### Request header

| Parameter       | Type   | Description                                                  | Required |
| :-------------- | :----- | :----------------------------------------------------------- | :------- |
| `Content-Type`  | String | The content type. Set it to `application/json`.              | Yes      |
| `Accept`        | String | The content type. Set it to `application/json`.              | Yes      |
| `Authorization` | String | The authentication token of the user or administrator, in the format of `Bearer ${token}`, where `Bearer` is a fixed character, followed by an English space, and then the obtained token value. | Yes      |

#### Request body

| 参数 | 类型 | 描述 | 是否必需 |
| :-------------- | :----- | :-------------------- | :----------------- |
| `from` | String | 消息发送方的用户 ID。默认为 `admin`。<Container type="tip" title="提示"><br/>- 服务器不会校验该用户 ID 是否存在。即使传入不存在的 ID，消息仍会正常下发。<br/>- 服务器不会检查接收方是否已将发送方加入黑名单，也不会校验发送方是否被禁言。<br/>- 若传入空字符串 ("")，请求将失败。</Container> | 是 |
| `to` | String | 消息接收方的用户 ID。<br/><Container type="tip" title="提示">服务器不会校验该用户 ID 是否存在。即使传入不存在的 ID，消息仍会正常下发。</Container> | 是 |
| `body` | JSON | 消息内容。字段说明请见下方 `body` 参数详情。 | 是 |
| `ext` | JSON | 消息扩展字段，用于传递自定义数据。传入时应为 JSON 对象，无自定义数据可传 `{}`。服务端会将各分片中的 `ext` 随对应分片透传，完整消息的扩展字段以 **最后一个分片** 的 `ext` 为准。如需在完整消息中保留某些扩展字段，请在最后一个分片中完整携带这些字段。 | 否 |

请求体中的 `body` 字段说明详见下表。

| 参数 | 类型 | 描述 | 是否必需 |
| :------------- | :------ | :----------------------------------------------------------- | :------- |
| `msgId` | String | 消息 ID。<br/>该 ID 对应完整的流式消息，其下的各个分片通过 `seq` 字段编号区分。<br/>**首片不传，后续分片必传**：首次发起流式消息时本字段为空，后续分片需传入首次 API 调用返回的 `msgId`。 | 是 |
| `msg` | String | 当前分片的文本内容。整条流式消息的总长度不得超过 128 KB。 | 是 |
| `seq` | Int | 分片序号。流式消息按序拆分为多个分片发送，首个分片序号为 `0`，后续依次递增，用于将分片合并为原消息。 | 是 |
| `finish` | Bool | 标识当前分片是否为最后一个。<br/> - （默认）`false`：否<br/> - `true`：是 <br/>发送最后一个分片时需设为 `true`。若消息结束后仍对同一 `msgId` 发送新分片，将返回错误码 14035。 | 否 |
| `finishReason` | Int | 自定义结束原因码，仅当 `finish` 为 `true` 时生效。可用于标识消息正常结束、被中止等场景。 | 否 |
| `type` | String | 文本格式类型，仅首个分片需传入。<br/> - （默认）`text`：纯文本 <br/> - `markdown`：Markdown 格式 | 否 |

### HTTP response

如果返回的 HTTP 状态码为 `200`，表示请求成功，响应包体中的 `data` 字段如下：

| 参数                 | 类型   | 描述            |
| :------------------- | :----- | :-------------------------------------------- |
| `data`  | JSON | 响应内容。 |
| `data.msgId`  | String | 流式消息的唯一 ID。**仅在首次分片请求的响应中返回**，后续分片请求需携带此 `msgId`。 |

响应体中的其他参数说明如下表所示：

| 字段              | 类型   | 描述                                                         |
| :---------------- | :----- | :----------------------------------------------------------- |
| `path`            | String | 请求路径，为请求 URL 的一部分，开发者无需关注。 |
| `uri`             | String | 请求 URL。                                             |
| `timestamp`       | Long   | Unix 时间戳，单位为毫秒。                      |
| `action`          | String | 请求对应的 HTTP 方法。                                       |
| `duration`        | Int    | 请求从发起到响应的总耗时，单位为毫秒。                         |

If the returned HTTP status code is not 200, the request fails. You can refer to [Status code](../http-status-codes) for possible causes.

#### Error codes

| HTTP 状态码 | 错误提示                                  | 说明                                                         |
| :---------- | :---------------------------------------- | :----------------------------------------------------------- |
| 14001       | param from can't be empty                 | `from` 为必填参数，不能为空。                                |
| 14002       | param to can't be empty                   | `to` 为必填参数，不能为空。                                  |
| 14005       | param body can't be empty                 | `body` 为必填参数，不能为空。                                |
| 14030       | param body.seq is illegal                 | `body.seq` 参数无效。若未传入或传入值小于 `0`，会触发此错误。  |
| 14031       | can not find stream message by msgId      | 未找到与传入的 `msgId` 对应的流式消息。例如，在发送第二个分片时传入了错误或已不存在的 `msgId`。 |
| 14032       | stream message total length exceeds limit | 流式消息的总长度超过 128 KB 限制。                           |
| 14033       | stream message chunk interval timeout     | 相邻两个分片的发送间隔超过 30 秒。                           |
| 14034       | stream message total timeout              | 整条流式消息的发送总时长超过 30 分钟。                       |
| 14035       | stream message has already finished       | 流式消息已完成传输。当 `finish` 已设为 `true` 后，若再尝试对同一消息发送分片，会触发此错误。 |
| 14036       | stream message from user mismatch         | 当前请求的 `from` 值与首个分片中传入的值不一致。             |
| 14037       | stream message to user mismatch           | 当前请求的 `to` 值与首个分片中传入的值不一致。               |
| 14038       | stream message chunk seq too small        | 当前分片的 `seq` 值必须大于上一个分片的 `seq`。分片序号需连续递增。 |

### Example

#### Request example

例如，一条流式消息包含三个消息分片，各分片的请求示例如下。

- 发送首个消息分片：

当发送单片流式消息（即整个消息仅由一个分片组成）时，需传入 `finish` 参数设为 `true`，以表示本次传输结束。如有需要，还可同时传入 `finishReason` 参数，用于说明传输结束的原因。

```bash
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -X POST -i 'https://XXXX/app-id/{app_id}/stream_message/user' \
-H 'Content-Type: application/json' \
-H 'Accept: application/json' \
-H 'Authorization: Bearer <YourAppToken>'  \
-d '{
    "from": "111",
    "to": "222",
    "body": {
        "msg": "第一个分片",
        "seq": 0,
        "type": "markdown"
    },
    "ext": {
    }
}'
```

- 发送第二个消息分片：

```bash
curl -X POST -i 'https://XXXX/app-id/{app_id}/stream_message/user' \
-H 'Content-Type: application/json' \
-H 'Accept: application/json' \
-H 'Authorization: Bearer <YourAppToken>'  \
-d '{
    "from": "111",
    "to": "222",
    "body": {
        "msgId": "1499696395467098072",
        "msg": "第二个分片",
        "seq": 1,
        "finish": false,
        "finishReason": 0,
        "type": "markdown"
    }
}'
```

- 发送最后一个消息分片：
  
```bash
curl -X POST -i 'https://XXXX/app-id/{app_id}/stream_message/user' \
-H 'Content-Type: application/json' \
-H 'Accept: application/json' \
-H 'Authorization: Bearer <YourAppToken>'  \
-d '{
    "from": "111",
    "to": "222",
    "body": {
        "msgId": "1499696395467098072",
        "msg": "第三个分片",
        "seq": 2,
        "finish": true,
        "finishReason": 1,
        "type": "markdown"
    }
}'
```

#### Response example

```json
{
    "path": "/stream_message/user",
    "uri": "https://XXXX/XXXX/XXXX/stream_message/user",
    "timestamp": 1766740077265,
    "action": "post",
    "data":
    {
        "msgId": "1499696395467098072"
    },
    "duration": 74
}
```

```json
{
    "error": "message_send_error",
    "exception": "MessageSendException",
    "timestamp": 1766737700561,
    "duration": 1,
    "error_code": 14035,
    "error_description": "stream message has already finished"
}
```

## Supported messaging features

流式消息支持的消息功能如下表所示：

| 功能             | 是否支持                          |
| :--------------- | :-------------------------------- |
| [发送消息](message_stream_send_single.html)         | 是（仅支持通过 RESTful API 发送） |
| [消息漫游（客户端）](/android/message_retrieve.html#从服务器获取指定会话的消息)         | 是                                |
| [消息扩展](message_stream_send_single_en.html#request-example)         | 是                                |
| [定向发送]（客户端）(/android/message_target.html)         | 否                                |
| [消息已读回执（客户端）](/android/message_receipt.html)     | 否                                |
| 消息输入状态 | 否                                |
| [消息回复（Reaction）](https://docs.agora.io/en/api-reference/api-ref/im/reaction?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Foffline-push%2Ftranslate-push-notifications#createadd-a-reaction)         | 是                                |
| [消息置顶（客户端）](/android/message_pin.html)         | 是                                |
| [消息撤回](https://docs.agora.io/en/api-reference/api-ref/im/message-management?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Foffline-push%2Ftranslate-push-notifications#recall-a-message)         | 是                                |
| [消息单向删除](message_delete_roam_single_msgid.html)     | 是                                |
| [消息编辑](https://docs.agora.io/en/api-reference/api-ref/im/message-management?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Foffline-push%2Ftranslate-push-notifications#modify-a-text-or-custom-message)         | 是                                |
| [消息搜索（客户端）](/android/message_search_local.html)         | 是                                |
| [会话未读数（客户端）](/android/conversation_unread.html)       | 是                                |
| 会话最后一条消息 | 是                                |
| [离线推送](https://docs.agora.io/en/api-reference/api-ref/im/offline-push/offline-push-configuration?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Foffline-push%2Ftranslate-push-notifications)     | 是                                |
| [消息翻译](message_translation_text.html)         | 是                                |
| [发送前回调](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/setup-webhooks#pre-delivery-callbacks)         | 否                               |
| [发送后回调](https://docs.agora.io/en/realtime-media/im/build/notifications-and-event-handling/setup-webhooks#post-delivery-callbacks)         | 否      |
| 消息发送成功后在发送方多客户端同步        |   否  |
| [发送方和接收方的本地数据库存储](limitation.html#消息存储)         | 是 |

