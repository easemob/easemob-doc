# 根据消息 ID 获取 Reaction 汇总信息

查询单条消息上每种 Reaction 的添加人数、分值总和和时间信息，也可以同时查看某个用户添加的全部表情。

## 功能说明

- 适用于单聊、群聊（含消息话题）和聊天室。每次仅查询一条消息，省略会话参数时由服务端确定所属会话。
- 传入用户 ID `userId` 时，可获取该用户的有效记录（`ownReactions`）。
- 返回结果不包含其他成员的明细。需要查看具体用户时，请调用 [获取 Reaction 成员列表](message_reaction_get_by_msg_id_emoji_id.html) 或 [批量获取 Reaction 最近成员](message_reaction_batch_get_latest_users.html)。

## 功能开通

调用前，请确认应用使用新版 Reaction，且当前套餐包含该功能。详见 [开通说明](message_reaction_overview.html#功能开通)。

## 调用频率上限

该接口为读接口。默认情况下，同一 App Key 下的 Reaction 读写请求合计不超过 100 次/秒。查询仅占用应用额度。

SDK 和 REST API 共用上述额度。统计规则和提额方式详见 [调用频率上限](message_reaction_overview.html#调用频率上限)。

## 请求 URL

```http
GET https://{host}/api/server/v6/{org_name}/{app_name}/messages/{msgId}/reactions
```

将 `msgId` 放在请求路径中。其余参数均为可选的查询参数。

| 参数         | 类型   | 是否必需 | 描述                |
| :--- | :--- | :--- | :--- |
| `msgId`      | String | 是       | 要查询 Reaction 汇总信息的消息 ID。                          |
| `msgType`    | String | 否       | 消息所属的会话类型。<br/> -  `chat`：单聊。<br/> -  `groupchat`：群聊或消息话题。 <br/> -  `chatroom`：聊天室。 |
| `groupId`    | String | 否       | 群组 ID 或消息话题 ID。查询群聊中的消息时，传入群组 ID；查询消息话题中的消息时，传入消息话题 ID。 |
| `chatRoomId` | String | 否       | 聊天室 ID。仅适用于聊天室消息。                              |
| `userId`     | String | 否       | 环信用户 ID。传入后，除返回该消息的 Reaction 汇总信息外，还会返回该用户在该消息上添加的所有 Reaction 记录（`ownReactions`）。 |

其他参数的说明，详见 [请求 URL 参数介绍](overview.html#请求-url)。

:::tip 

<br/> - 仅传入 `msgId` 即可查询 Reaction 汇总信息。若未传入会话参数，服务端会自动获取消息所属的会话信息。 <br/> - 若传入 `msgType`、`groupId` 或 `chatRoomId`，服务端会校验消息所属的会话。若传入的参数与消息实际所属的会话不匹配，则返回 HTTP 状态码 `404`。<br/> - 单聊消息无需传入 `groupId` 和 `chatRoomId`。<br/> -  同一请求中不允许重复传入同名的查询参数，否则服务端返回 HTTP 状态码 `400`。  
:::

## 请求示例

仅查询消息的汇总信息，不传查询参数。

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json'
```

查询群聊消息，同时获取 `alice` 的添加记录。

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions?msgType=groupchat&groupId=234567890123457&userId=alice' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json'
```

查询聊天室消息。

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113145/reactions?msgType=chatroom&chatRoomId=345678901234567' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json'
```

## 请求 header 参数

关于 `Content-Type`、`Accept`和 `Authorization` 字段的说明，详见 [请求 header 参数说明](overview.html#请求-header)。

## 响应示例

仅获取汇总信息时，返回各项统计。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "updatedAt": "1795507380000",
    "reactionList": [
      {
        "reactionId": "946481033434607420",
        "reaction": "clap",
        "count": 2,
        "scoreSum": 3,
        "createdAt": "1795507320000",
        "updatedAt": "1795507380000"
      }
    ]
  },
  "meta": {
    "timestamp": 1795507600000,
    "requestId": "202612230001"
  }
}
```

指定 `userId=alice` 时，额外返回 `ownReactions`。未添加过任何表情时为 `[]`。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "updatedAt": "1795507380000",
    "reactionList": [
      {
        "reactionId": "946481033434607420",
        "reaction": "clap",
        "count": 2,
        "scoreSum": 3,
        "createdAt": "1795507320000",
        "updatedAt": "1795507380000"
      }
    ],
    "ownReactions": [
      {
        "reactionId": "946481033434607420",
        "reaction": "clap",
        "score": 2,
        "ext": {
          "badge": "gold"
        },
        "createdAt": "1795507380000",
        "updatedAt": "1795507380000"
      }
    ]
  },
  "meta": {
    "timestamp": 1795507601000,
    "requestId": "202612230002"
  }
}
```

查询聊天室消息的响应示例如下。该消息有 3 人鼓掌（`clap`），总分为 10，另有 2 人点赞（`like`），总分为 2。由于请求中未传入 `userId`，响应中不包含 `ownReactions`。

```json
{
  "data": {
    "msgId": "997625372793113145",
    "updatedAt": "1795507520000",
    "reactionList": [
      {
        "reactionId": "946481033434607421",
        "reaction": "clap",
        "count": 3,
        "scoreSum": 10,
        "createdAt": "1795507420000",
        "updatedAt": "1795507520000"
      },
      {
        "reactionId": "946481033434607422",
        "reaction": "like",
        "count": 2,
        "scoreSum": 2,
        "createdAt": "1795507440000",
        "updatedAt": "1795507500000"
      }
    ]
  },
  "meta": {
    "timestamp": 1795507602000,
    "requestId": "202612230003"
  }
}
```

## 响应 body 字段

HTTP 状态码为 `200` 时，请求成功。

`data` 包含该消息的 Reaction 汇总信息。若请求时传入了 `userId`，还会返回指定用户在该消息上添加的 Reaction 记录。

下表中的 `createdAt` 和 `updatedAt` 均为 Unix 时间戳，单位为毫秒，以十进制字符串表示。

| 参数        | 类型  | 描述        |
| :--- | :--- | :--- |
| `data`                           | JSON       | 该消息的 Reaction 汇总信息。                                 |
| `data.msgId`                     | String     | 查询的消息 ID，与请求 URL 中的 `msgId` 一致。                |
| `data.updatedAt`                 | String     | 该消息上所有 Reaction 的最近更新时间。                       |
| `data.reactionList`              | JSON Array | 该消息上当前所有种类的 Reaction 的统计信息列表。每种 Reaction 对应一个数组元素，排列顺序不固定。若该消息上没有 Reaction，则返回空数组（`[]`）。 |
| `data.reactionList[].reactionId` | String     | 该消息上该种 Reaction 的唯一 ID。                            |
| `data.reactionList[].reaction`   | String     | Reaction 标识，例如 `clap`。                                 |
| `data.reactionList[].count`      | Int        | 在该消息上添加了该种 Reaction 的用户数量。同一用户只统计一次，与个人分值大小无关。 |
| `data.reactionList[].scoreSum`   | Long       | 该消息上该种 Reaction 的总分，即添加了该种 Reaction 的所有用户的当前个人分值之和。 |
| `data.reactionList[].createdAt`  | String     | 该消息上该种 Reaction 的创建时间，Unix 时间戳，单位为毫秒，以十进制字符串表示。。                           |
| `data.reactionList[].updatedAt`  | String     | 该消息上该种 Reaction 的最近更新时间，Unix 时间戳，单位为毫秒，以十进制字符串表示。。                       |
| `data.ownReactions`              | JSON Array | 指定用户在该消息上当前添加的所有 Reaction 记录。仅在请求时传入 `userId` 的情况下返回。若该用户未添加任何 Reaction，则返回空数组（`[]`）。 |
| `data.ownReactions[].reactionId` | String     | 该用户添加的 Reaction 所对应的 Reaction 项的唯一 ID，与 `reactionList` 中同一种 Reaction 的 `reactionId` 一致。 |
| `data.ownReactions[].reaction`   | String     | 该用户添加的 Reaction 的标识，例如 `clap`。                  |
| `data.ownReactions[].score`      | Int        | 该用户为该种 Reaction 设置的个人分值。                       |
| `data.ownReactions[].ext`        | JSON       | 该用户为该种 Reaction 设置的自定义扩展信息。                 |
| `data.ownReactions[].createdAt`  | String     | 该用户添加该种 Reaction 的时间。若删除后重新添加，则为重新添加的时间。 |
| `data.ownReactions[].updatedAt`  | String     | 该用户的该条 Reaction 记录的最近更新时间。首次添加时与 `createdAt` 相同。 |

:::tip
<br/> - `reactionList` 返回该消息上所有用户添加的各类 Reaction 的统计信息，不受请求参数 `userId` 的影响。 <br/> - `ownReactions` 仅返回 `userId` 指定用户的个人 Reaction 记录。若请求时未传入 `userId`，则响应中不包含该字段。 
:::

`meta` 与 `data` 同级，包含以下字段。

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `meta` | JSON | 响应的附加信息。 |
| `meta.timestamp` | Long | 服务端返回响应的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 请求 ID，可用于排查问题。 |

## 错误码

请求失败时，响应包含 `error` 和 `meta`，不包含 `data`。

| HTTP 状态码 | 业务错误码 | 错误提示 | 可能原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| 400 | — | — | 请求路径中的 `msgId` 格式错误。 | 使用原消息的消息 ID，检查路径中是否含有多余字符。 |
| 400 | — | — | 查询参数无效、重复或不受支持。 | 检查 `msgType`、`groupId`、`chatRoomId` 和 `userId`。每个参数只能出现一次，单聊不传群组或聊天室 ID。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求 Header，或其值为空。 | 在请求 Header 中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对 [请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 404 | — | — | 原消息不存在或已失效。 | 核对 `msgId`，确认原消息未被撤回或从服务端删除，且未超过 [消息有效期](message_reaction_overview.html#消息有效期和状态同步)。 |
| 404 | — | — | 原消息不属于指定会话。 | 核对 `msgType` 和会话 ID。查询消息话题时，`groupId` 应传入话题 ID。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `GET` 方法。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应 Header 包含 `Retry-After`，请等待指定秒数后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 稍后重试。如多次超时，请提供 `meta.requestId`，联系环信技术支持。 |

其他错误详见 [响应状态码](error.html)。

## 常见问题

#### 如何区分消息没有表情回复和指定用户未添加表情？

- `data.reactionList` 为 `[]` 表示这条消息当前没有有效的 Reaction。
- 传入 `userId` 后，`data.ownReactions` 为 `[]` 表示该用户当前没有为这条消息添加任何表情。其他用户仍可能添加了表情。
- 省略 `userId` 时，响应中不包含 `ownReactions`。如需核实某位用户的记录，请在查询参数中传入该用户的 ID。

#### 鉴权格式正确，为什么仍然鉴权失败？

请检查 App Token 是否已过期，并确认令牌所属的应用与 URL 中的组织名和应用名匹配。排查时请保留 `meta.requestId`，避免泄露 App Token。
