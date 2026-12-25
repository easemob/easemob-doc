# 批量获取消息的 Reaction 最近成员

一次查询 1-20 条消息，分别获取每条消息上每种 Reaction 最近更新的成员记录。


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

查询两条消息，每种表情最多返回一名最近成员。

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

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `data` | JSON | 批量查询结果。 |
| `data.list` | JSON Array | 每条消息对应一个查询结果。 |
| `data.list[].msgId` | String | 原消息 ID。 |
| `data.list[].updatedAt` | String | 查询成功时返回的消息 Reaction 最近更新时间，十进制 Unix 毫秒时间戳。 |
| `data.list[].reactionList` | JSON Array | 成功时返回该消息的所有有效表情，顺序不固定。没有有效记录时为 `[]`。 |
| `data.list[].reactionList[].reactionId` | String | 该消息上这一种 Reaction 的 ID。 |
| `data.list[].reactionList[].reaction` | String | Reaction 标识，例如 `clap`。 |
| `data.list[].reactionList[].count` | Int | 在该消息上添加了该种 Reaction 的用户数量，不受 `limit` 限制。 |
| `data.list[].reactionList[].latestReactions` | JSON Array | 该表情最近更新的成员记录，最多返回 `limit` 条。 |
| `data.list[].reactionList[].latestReactions[].userId` | String | 成员的用户 ID。 |
| `data.list[].reactionList[].latestReactions[].score` | Int | 该成员的分值。 |
| `data.list[].reactionList[].latestReactions[].ext` | JSON | 该成员的自定义扩展信息。 |
| `data.list[].reactionList[].latestReactions[].createdAt` | String | 成员添加时间，十进制 Unix 毫秒时间戳。 |
| `data.list[].reactionList[].latestReactions[].updatedAt` | String | 成员记录的最近更新时间，十进制 Unix 毫秒时间戳。 |
| `data.list[].error` | JSON | 单条消息查询失败时返回的错误信息。 |
| `data.list[].error.code` | Int | 该消息的业务错误码。 |
| `data.list[].error.message` | String | 该消息的失败原因。 |

`meta` 与 `data` 同级，包含以下字段。

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `meta` | JSON | 响应的附加信息。 |
| `meta.timestamp` | Long | 服务端返回响应的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 请求 ID，可用于排查问题。 |

## 错误码

整批请求失败时，响应包含 `error` 和 `meta`，不包含 `data`。

| HTTP 状态码 | 业务错误码 | 错误提示 | 可能原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| 400 | — | — | `data.messages` 为空、消息数超过上限，或 `data.limit` 超出范围。 | 每批至少传入 1 条消息，最多传入 20 条。`data.limit` 应为 `[1,10]` 范围内的整数。 |
| 400 | — | — | 请求 Body 格式错误，或包含重复键、未知字段。 | 对照 [请求 body 参数](#请求-body-参数) 检查 JSON 结构、字段名和字段类型。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求 Header，或其值为空。 | 在请求 Header 中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对 [请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `POST` 方法。 |
| 413 | — | — | 请求 Body 过大。 | 减少每批查询的消息数，分批请求。 |
| 415 | — | — | 请求 Body 的媒体类型不受支持。 | 将 `Content-Type` 设为 `application/json`。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应 Header 包含 `Retry-After`，请等待指定秒数后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 稍后重试。如多次超时，请提供 `meta.requestId`，联系环信技术支持。 |

其他错误详见 [响应状态码](error.html)。

## 常见问题

### 返回 HTTP 200 是否表示所有消息都查询成功？

HTTP 200 表示服务端已处理这批请求。请逐项检查 `data.list`。包含 `error` 的项查询失败，请核对该项的消息 ID、会话类型和会话 ID。已失效的消息无需重试，其他成功项可直接使用。

### 为什么返回的成员数小于 `count`？

`count` 统计该种 Reaction 的全部添加人数。`latestReactions` 仅返回最近更新的成员记录，最多返回 `limit` 条。如需查看完整名单，请调用 [获取 Reaction 成员列表](message_reaction_get_by_msg_id_emoji_id.html) 接口。

### 鉴权格式正确，为什么仍然鉴权失败？

请检查 App Token 是否已过期，并确认令牌所属的应用与 URL 中的组织名和应用名匹配。排查时请保留 `meta.requestId`，避免泄露 App Token。
