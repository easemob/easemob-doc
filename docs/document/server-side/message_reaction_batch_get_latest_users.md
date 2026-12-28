# 批量获取消息的 Reaction 最近成员

你可以一次查询多条单聊、群聊或聊天室消息，获取每条消息下最近添加各个表情回复（Reaction）的用户信息。例如，在消息列表中，你可以展示每种表情的添加人数和最近添加者的头像。

服务端针对每种表情，按用户记录的更新时间倒序返回用户信息。用户修改分值或扩展信息后，用户列表的排序可能发生变化。

## 功能说明

- 支持批量查询单聊、群聊（含消息话题）和聊天室消息的 Reaction 最近成员。每次最多可查询 20 条消息，分别返回每条消息上每种 Reaction 的添加人数及最近更新的成员记录。
- 对于每种 Reaction，成员记录按最近更新时间（`updatedAt`）从新到旧排列。新添加或修改的成员记录最多可能延迟 5 秒才会出现在正确的排序位置。
- 可通过 `limit` 指定每条消息上每种 Reaction 最多返回的成员数量，默认为 10。返回的成员数量不影响该种 Reaction 的实际添加人数（`count`）。如需获取完整的成员列表，请调用 [获取 Reaction 成员列表](message_reaction_get_by_msg_id_emoji_id.html) 接口。
- 该接口不支持查询指定用户的 Reaction 添加情况，即不支持传入 `userId`，也不返回 `ownReactions` 和 `state`。如需查询指定用户在某条消息上添加的所有 Reaction，请调用 [获取 Reaction 汇总信息](message_reaction_get_by_msg_id.html) 接口。
- 批量查询时，单条消息查询失败不影响其他消息的查询结果。若消息不存在、已失效或不属于指定会话，服务端在该条消息的查询结果中返回错误信息（`error`）。若查询的消息数量或指定的成员数量上限（`limit`）超出允许的范围，则整批查询失败。

## 功能开通

调用前，请确认应用使用新版 Reaction，且当前套餐包含该功能。详见 [开通说明](message_reaction_overview.html#功能开通)。

## 调用频率上限

该接口为读接口。默认情况下，同一 App Key 下的 Reaction 读写请求合计不超过 100 次/秒。查询仅占用应用额度。一次批量查询计 1 次请求。

SDK 和 REST API 共用上述额度。统计规则和提额方式详见 [调用频率上限](message_reaction_overview.html#调用频率上限)。

## 请求 URL

```http
POST https://{host}/api/server/v6/{org_name}/{app_name}/reactions/members/query
```

其他参数的说明，详见 [请求 URL 参数介绍](overview.html#请求-url)。

## 请求示例

查询指定群组中的两条消息，每种表情最多返回一名最近成员。

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -X POST 'https://<host>/api/server/v6/easemob-demo/easeim/reactions/members/query' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json' \
  -d '{
  "data": {
    "messages": [
      {
        "msgId": "997625372793113144",
        "msgType": "groupchat",
        "groupId": "234567890123457"
      },
      {
        "msgId": "997625372793113145"
      }
    ],
    "limit": 1
  }
}'
```

## 请求 header 参数

关于 `Content-Type`、`Accept`和 `Authorization` 字段的说明，详见 [请求 header 参数说明](overview.html#请求-header)。

## 请求 body 参数

请求 Body 为 JSON 对象。业务参数放在 `data` 中。请勿传入未列出的字段、重复键或 `null`。

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `data` | JSON | 是 | 本次请求的业务参数。 |
| `data.messages` | JSON Array | 是 | 待查询的消息，长度为 `[1,20]`。 |
| `data.messages[].msgId` | String | 是 | 消息 ID。 |
| `data.messages[].msgType` | String | 否 | 会话类型。`chat` 为单聊，`groupchat` 为群聊，`chatroom` 为聊天室。提供时检查消息类型。 |
| `data.messages[].groupId` | String | 否 | 群组 ID 或消息话题 ID。查询群聊中的消息时，传入群组 ID；查询消息话题中的消息时，传入消息话题 ID。  |
| `data.messages[].chatRoomId` | String | 否 | 聊天室 ID。 |
| `data.limit` | Int | 否 | 每条消息中每种 Reaction 最多返回的成员数，范围为 `[1,10]`，默认为 `10`。 |
| `meta` | JSON | 否 | 请求的附加信息。 |
| `meta.timestamp` | Long | 否 | 发起请求的 Unix 时间戳，单位为毫秒。 |

## 响应示例

第一条消息有两人添加了 `clap`，返回最近更新的一人。第二条消息没有 Reaction。

```json
{
  "data": {
    "list": [
      {
        "msgId": "997625372793113144",
        "updatedAt": "1795507380000",
        "reactionList": [
          {
            "reactionId": "946481033434607420",
            "reaction": "clap",
            "count": 2,
            "latestReactions": [
              {
                "userId": "alice",
                "score": 2,
                "ext": {
                  "badge": "gold"
                },
                "createdAt": "1795507380000",
                "updatedAt": "1795507380000"
              }
            ]
          }
        ]
      },
      {
        "msgId": "997625372793113145",
        "updatedAt": "1795507380000",
        "reactionList": []
      }
    ]
  },
  "meta": {
    "timestamp": 1795507600000,
    "requestId": "202612230001"
  }
}
```

部分失败示例。第二条消息已失效。`4043001` 和“服务端消息不存在”仅用于说明单条错误的返回结构，具体错误码和提示原文尚待确认。

```json
{
  "data": {
    "list": [
      {
        "msgId": "997625372793113144",
        "updatedAt": "1795507380000",
        "reactionList": [
          {
            "reactionId": "946481033434607420",
            "reaction": "clap",
            "count": 2,
            "latestReactions": [
              {
                "userId": "alice",
                "score": 2,
                "ext": {
                  "badge": "gold"
                },
                "createdAt": "1795507380000",
                "updatedAt": "1795507380000"
              }
            ]
          }
        ]
      },
      {
        "msgId": "997625372793113145",
        "error": {
          "code": 4043001,
          "message": "服务端消息不存在"
        }
      }
    ]
  },
  "meta": {
    "timestamp": 1795507601000,
    "requestId": "202612230002"
  }
}
```

## 响应 body 字段

HTTP 状态码为 `200` 时，批量请求已处理，请逐项检查 `data.list` 中是否包含 `error`。

下表说明 `data` 及其子字段。

HTTP 状态码为 `200` 时，按 `msgId` 匹配结果。逐项检查 `data.list[].error`，仅在该项成功时读取 `reactionList`。

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `data` | JSON | 批量查询结果。 |
| `data.list` | JSON Array | 每条消息对应一项结果。 |
| `data.list[].msgId` | String | 消息 ID。 |
| `data.list[].updatedAt` | String | 查询成功时返回。该消息下任一表情记录最近一次有效变更的时间，格式为十进制字符串形式的 Unix 毫秒时间戳。 |
| `data.list[].reactionList` | JSON Array | 查询成功时返回。包含全部有效表情，表情之间的顺序不固定。没有表情时为 `[]`。关于具体参数描述，详见下表。 |
| `data.list[].error` | JSON | 仅单条消息查询失败时返回。 |
| `data.list[].error.code` | Int | 单条消息的业务错误码。 |
| `data.list[].error.message` | String | 单条消息的错误提示。 |

下表中的字段均相对于 `data.list[].reactionList[]`。业务时间均为十进制字符串形式的 Unix 毫秒时间戳。

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `reactionId` | String | 服务端为这条消息上的这种表情生成的 ID。 |
| `reaction` | String | 表情标识，例如 `clap`。 |
| `count` | Int | 添加该表情的去重用户总数，不受 `limit` 限制。 |
| `latestReactions` | JSON Array | 按成员记录的 `updatedAt` 从新到旧排列，最多返回 `limit` 条。 |
| `latestReactions[].userId` | String | 添加该表情的用户 ID。 |
| `latestReactions[].score` | Int | 用户为这条消息上的该表情设置的个人分值，默认为 `1`。 |
| `latestReactions[].ext` | JSON | 用户添加该表情时设置或随后更新的扩展信息，默认为 `{}`。 |
| `latestReactions[].createdAt` | String | 用户本次添加该表情的时间。 |
| `latestReactions[].updatedAt` | String | 用户最近更新该条记录的时间。首次添加时与 `createdAt` 相同。 |

响应 Body 中的通用字段如下表所示。

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `meta` | JSON | 服务端返回的请求追踪信息。 |
| `meta.timestamp` | Long | 服务端生成响应时的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 请求 ID，与响应 Header 中的 `X-Request-ID` 一致。 |
| `error` | JSON | 仅整批失败时返回，此时不返回 `data`。 |
| `error.code` | Int | 整批请求的错误码。 |
| `error.message` | String | 整批请求的错误提示。 |
## 错误码

整批请求失败时，响应包含 `error` 和 `meta`，不包含 `data`。

| HTTP 状态码 | 业务错误码 | 错误提示                       | 可能原因                                                     | 处理建议                                                     |
| ----------- | ---------- | ------------------------------ | ------------------------------------------------------------ | ------------------------------------------------------------ |
| 200         | `4043001`  | 服务端消息不存在               | 单条消息不存在或已失效。                                     | 核对服务端消息 ID，跳过已失效的消息。                        |
| 200         | `4043003`  | 该会话中不存在此消息           | 消息与指定的会话不匹配。                                     | 核对 `msgType`、`groupId` 或 `chatRoomId` 是否与消息所属会话一致。 |
| 400         | `4000003`  | `invalid request ID`           | 请求 ID 格式不合法。                                         | 同时省略 `X-Request-ID` 和 `meta.requestId`，或为两者设置相同且符合格式要求的值。 |
| 400         | `4003001`  | —                              | 请求 Body 格式错误，包含重复键或未知字段，消息列表为空、消息数超过上限，或 `data.limit` 超出范围。 | 对照 [请求 body 参数](#请求-body-参数) 检查 JSON 结构、字段名和字段类型。每批传入 1～20 条消息，`data.limit` 应为 `[1,10]` 范围内的整数。 |
| 401         | `4011001`  | `missing authorization header` | 缺少 `Authorization` 请求 Header，或其值为空。               | 在请求 Header 中传入 `Authorization: Bearer `。              |
| 401         | `4011001`  | `invalid authorization header` | `Authorization` 格式错误或缺少 Token。                       | 检查 `Bearer` 后是否有英文空格，并传入有效的 App Token。     |
| 403         | `4033001`  | Reaction功能未开通             | 应用套餐未包含 Reaction，或功能尚未生效。                    | 检查应用套餐是否包含 Reaction，并确认功能已开通。            |
| 403         | `4033002`  | 版本不匹配                     | 应用使用的 Reaction 版本与接口版本不匹配。                   | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。    |
| 404         | `4041001`  | `not found`                    | 请求路径未匹配到接口。                                       | 核对 [请求 URL](#请求-url) 中的域名、接口版本和路径，并确认目标集群已开放该接口。 |
| 405         | `4051001`  | `method not allowed`           | 请求方法错误。                                               | 使用 `POST` 方法。                                           |
| 413         | `4133001`  | —                              | 请求 Body 过大。                                             | 减少每批查询的消息数，移除不必要的可选字段。                 |
| 415         | `4153001`  | —                              | 请求 Body 的媒体类型不受支持。                               | 将 `Content-Type` 设置为 `application/json`。                |
| 429         | `4291001`  | `rate limit exceeded`          | 同一 App Key 下的请求频率超过限制。                          | 合并查询，降低请求频率。若响应 Header 包含 `Retry-After`，请等待指定秒数后重试。 |
| 500         | `5001001`  | `internal server error`        | 服务端处理请求时发生内部错误。                               | 稍后重试。若问题持续出现，请提供 `meta.requestId`，联系环信技术支持。 |
| 503         | `5033001`  | —                              | 依赖服务暂时不可用。                                         | 稍后重试。若问题持续出现，请提供 `meta.requestId`，联系环信技术支持。 |
| 503         | `5033002`  | —                              | 聊天室所在集群未部署新版聊天室架构。                         | 联系环信技术支持确认目标集群的聊天室服务版本。               |
| 504         | `5043001`  | —                              | 请求处理超时。                                               | 减少每批查询的消息数后重试。若多次超时，请提供 `meta.requestId`，联系环信技术支持。 |

其他错误详见 [响应状态码](error.html)。

## 常见问题

#### 返回 HTTP 200 是否表示所有消息都查询成功？

HTTP 200 表示服务端已处理这批请求。请逐项检查 `data.list`。包含 `error` 的项查询失败，请核对该项的消息 ID、会话类型和会话 ID。已失效的消息无需重试，其他成功项可直接使用。

#### 为什么返回的成员数小于 `count`？

`count` 统计该种 Reaction 的全部添加人数。`latestReactions` 仅返回最近更新的成员记录，最多返回 `limit` 条。如需查看完整名单，请调用 [获取 Reaction 成员列表](message_reaction_get_by_msg_id_emoji_id.html) 接口。
