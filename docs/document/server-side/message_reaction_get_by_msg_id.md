# 根据消息 ID 获取 Reaction 汇总信息

查询单条消息上每种 Reaction 的添加人数、分值总和和时间信息，也可以同时查看某个用户添加的全部表情。

> **管理员 REST API 设计稿**　本文依据 Reaction PRD v1.2 编写。Fusion dev（2026-12-23）中的 Reaction 插件尚未注册此路径。请求、响应和错误处理示例供评审使用，接口开放前请勿用于生产环境。

## 功能说明

- 适用于单聊、群聊（含消息话题）和聊天室。每次仅查询一条消息，省略会话参数时由服务端确定所属会话。
- 传入 `userId` 时，`ownReactions` 返回该用户的有效记录。未添加过任何表情时为 `[]`。省略 `userId` 时不返回该字段。
- 返回结果不包含其他成员的明细。需要查看具体用户时，请调用 [获取 Reaction 成员列表](message_reaction_get_by_msg_id_emoji_id.html) 或 [批量获取 Reaction 最近成员](message_reaction_batch_get_latest_users.html)。

## 功能开通

请确认应用支持新版 Reaction，并在 [环信控制台](https://console.easemob.com/user/login) 开通消息表情回复功能。详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。

## 调用频率上限

默认 100 次/秒/App Key，SDK 与 REST API 共用。

## 请求 URL

```http
GET https://{host}/api/server/v6/{org_name}/{app_name}/messages/{msgId}/reactions
```

| 参数 | 类型 | 是否必需<div style="width: 80px;"></div> | 描述 |
| :--- | :--- | :--- | :--- |
| `msgId` | String | 是 | 原消息 ID。 |
| `msgType` | String | 否 | 会话类型。`chat` 为单聊，`groupchat` 为群聊，`chatroom` 为聊天室。提供时检查消息类型。 |
| `groupId` | String | 否 | 群组 ID。消息话题按群聊处理，传话题 ID。提供时检查消息归属。 |
| `chatRoomId` | String | 否 | 聊天室 ID。提供时检查消息归属。 |
| `userId` | String | 否 | 同时查询该用户添加的 Reaction，不影响汇总范围。 |

关于 `host`、`org_name` 和 `app_name`，详见 [请求 URL 参数介绍](overview.html#请求-url)。

:::tip
查询参数均为可选参数。单聊不传 `groupId` 和 `chatRoomId`。群聊可传 `groupId`，聊天室可传 `chatRoomId`。每个参数只能出现一次。
:::

## 请求示例

将 `<host>`、示例中的组织名、应用名和业务 ID 替换为实际值，并将 `<YourAppToken>` 替换为应用的 App Token。

仅获取汇总信息。

```shell
curl -g -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions' \
-H 'Authorization: Bearer <YourAppToken>'
```

查询群聊消息，同时获取 `alice` 的添加记录。

```shell
curl -g -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions?msgType=groupchat&groupId=234567890123457&userId=alice' \
-H 'Authorization: Bearer <YourAppToken>'
```

查询聊天室消息。

```shell
curl -g -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113145/reactions?msgType=chatroom&chatRoomId=345678901234567' \
-H 'Authorization: Bearer <YourAppToken>'
```

## 请求 header 参数

| 参数 | 类型 | 是否必需<div style="width: 80px;"></div> | 描述 |
| :--- | :--- | :--- | :--- |
| `Authorization` | String | 是 | 应用管理员凭证，格式为 `Bearer <YourAppToken>`。详见 [使用 App Token 鉴权](easemob_app_token.html)。 |
| `X-Request-ID` | String | 否 | 请求 ID，使用 1～19 位十进制数字，最大值为 `9223372036854775807`。省略时由服务端生成。 |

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

指定 `userId=alice` 时，额外返回 `ownReactions`。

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

## 响应 body 字段

HTTP 状态码为 `200` 时，请求成功。

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `data` | JSON | 消息的 Reaction 汇总。 |
| `data.msgId` | String | 原消息 ID。 |
| `data.updatedAt` | String | 消息的 Reaction 最近更新时间，十进制 Unix 毫秒时间戳。 |
| `data.reactionList` | JSON Array | 当前全部有效的 Reaction 项，顺序不固定。无有效记录时为 `[]`。 |
| `data.reactionList[].reactionId` | String | 该消息上这一种 Reaction 的 ID。 |
| `data.reactionList[].reaction` | String | Reaction 标识，例如 `clap`。 |
| `data.reactionList[].count` | Int | 添加该种表情的去重用户数。 |
| `data.reactionList[].scoreSum` | Long | 该种表情所有有效成员的分值总和。 |
| `data.reactionList[].createdAt` | String | 该种 Reaction 的创建时间，十进制 Unix 毫秒时间戳。 |
| `data.reactionList[].updatedAt` | String | 该种 Reaction 的最近更新时间，十进制 Unix 毫秒时间戳。 |
| `data.ownReactions` | JSON Array | 仅指定 `userId` 时返回，列出该用户在本消息上的有效记录。 |
| `data.ownReactions[].reactionId` | String | 该消息上这一种 Reaction 的 ID。 |
| `data.ownReactions[].reaction` | String | Reaction 标识，例如 `clap`。 |
| `data.ownReactions[].score` | Int | 该成员的分值。 |
| `data.ownReactions[].ext` | JSON | 该成员的自定义扩展信息。 |
| `data.ownReactions[].createdAt` | String | 成员添加时间，十进制 Unix 毫秒时间戳。 |
| `data.ownReactions[].updatedAt` | String | 成员记录的最近更新时间，十进制 Unix 毫秒时间戳。 |
| `meta` | JSON | 响应的附加信息。 |
| `meta.timestamp` | Long | 服务端返回响应的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 请求 ID，与响应头 `X-Request-ID` 一致，可用于排查问题。 |

## 错误码

请求失败时，响应包含 `error` 和 `meta`，不包含 `data`。

请根据 HTTP 状态码和业务错误码（`error.code`）判断失败原因。错误提示（`error.message`）仅供排查问题时参考，请勿根据提示文本判断业务结果。

下表列出常见错误。`—` 表示该接口的业务错误码或提示原文尚未确认，排查时请查看实际响应。

| HTTP 状态码 | 业务错误码 | 错误提示 | 可能原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| 400 | `4000003` | `invalid request ID` | 请求头 `X-Request-ID` 格式错误。 | 省略该请求头，或传入 1～19 位十进制数字，最大值为 `9223372036854775807`。 |
| 400 | — | — | 请求路径中的 `msgId` 格式错误。 | 使用原消息的消息 ID，检查路径中是否含有多余字符。 |
| 400 | — | — | 查询参数无效、重复或不受支持。 | 检查 `msgType`、`groupId`、`chatRoomId` 和 `userId`。每个参数只能出现一次，单聊不传群组或聊天室 ID。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求头，或其值为空。 | 在请求头中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对[请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 404 | — | — | 原消息不存在或已失效。 | 核对 `msgId`，确认原消息未被撤回或从服务端删除，且未超过[消息有效期](message_reaction_overview.html#消息有效期和状态同步)。 |
| 404 | — | — | 原消息不属于指定会话。 | 核对 `msgType` 和会话 ID。查询消息话题时，`groupId` 应传入话题 ID。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `GET` 方法。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应头包含 `Retry-After`，请等待指定秒数后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 稍后重试。如多次超时，请提供 `meta.requestId`，联系环信技术支持。 |

若鉴权格式正确但仍无法通过验证，请检查 App Token 是否已过期，以及是否属于当前应用。其他错误详见[响应状态码](error.html)。

<!-- 编写依据：easemob-ai-workspace@fbc0a61e，Reaction_PRD.md §5.3 F-11、F-13～F-15、§5.7、§8。Fusion@df7e5424 的 plugin/reaction/plugin.go 仅注册 /api/sdk/v6/ 路径。 -->

<!-- 错误码核对依据：Fusion dev a99c994 的 v6 平台通用错误及 Reaction PRD v1.2 §5.7。管理员接口的专属错误码、提示和 HTTP 状态需在发布前核对。 -->
