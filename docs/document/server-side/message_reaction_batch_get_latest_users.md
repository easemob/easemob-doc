# 批量获取消息的 Reaction 最近成员

一次查询 1～20 条消息，分别获取每条消息上每种 Reaction 最近更新的成员记录。

> **管理员 REST API 设计稿**　本文依据 Reaction PRD v1.2 编写。Fusion dev（2026-12-23）中的 Reaction 插件尚未注册此路径。请求、响应和错误处理示例供评审使用，接口开放前请勿用于生产环境。

## 功能说明

- 适用于单聊、群聊和聊天室。每种 Reaction 分别按成员记录的 `updatedAt` 从新到旧返回，排序更新可能延迟最多 5 秒。
- `limit` 限制每种表情返回的成员数。例如每种最多返回一人时，仍可通过 `count` 获取该表情的总人数。需要完整名单时，请 [获取 Reaction 成员列表](message_reaction_get_by_msg_id_emoji_id.html)。
- 本接口不接受 `userId`，不返回 `ownReactions` 或 `state`。需要查询指定用户添加的表情时，请 [获取 Reaction 汇总信息](message_reaction_get_by_msg_id.html)。
- 单条消息不存在、失效或不属于指定会话时，请检查该条结果中的 `error`。消息数量或 `limit` 越界时，整批请求失败。

## 功能开通

请确认应用支持新版 Reaction，并在 [环信控制台](https://console.easemob.com/user/login) 开通消息表情回复功能。详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。

## 调用频率上限

默认 100 次/秒/App Key，SDK 与 REST API 共用。一次批量查询计 1 次请求。

## 请求 URL

```http
POST https://{host}/api/server/v6/{org_name}/{app_name}/reactions/members/query
```

关于 `host`、`org_name` 和 `app_name`，详见 [请求 URL 参数介绍](overview.html#请求-url)。

## 请求示例

将 `<host>`、示例中的组织名、应用名和业务 ID 替换为实际值，并将 `<YourAppToken>` 替换为应用的 App Token。

查询两条消息，每种表情最多返回一名最近成员。

```shell
curl -g -X POST 'https://<host>/api/server/v6/easemob-demo/easeim/reactions/members/query' \
-H 'Authorization: Bearer <YourAppToken>' \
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

| 参数 | 类型 | 是否必需<div style="width: 80px;"></div> | 描述 |
| :--- | :--- | :--- | :--- |
| `Authorization` | String | 是 | 应用管理员凭证，格式为 `Bearer <YourAppToken>`。详见 [使用 App Token 鉴权](easemob_app_token.html)。 |
| `Content-Type` | String | 是 | `application/json`。 |
| `X-Request-ID` | String | 否 | 请求 ID，使用 1～19 位十进制数字，最大值为 `9223372036854775807`。省略时由服务端生成。 |

## 请求 body 参数

请求体为 JSON 对象。业务参数放在 `data` 中。请勿传入未列出的字段、重复键或 `null`。

| 参数 | 类型 | 是否必需<div style="width: 80px;"></div> | 描述 |
| :--- | :--- | :--- | :--- |
| `data` | JSON | 是 | 本次请求的业务参数。 |
| `data.messages` | JSON Array | 是 | 待查询的消息，长度为 1～20。 |
| `data.messages[].msgId` | String | 是 | 消息 ID。 |
| `data.messages[].msgType` | String | 否 | 会话类型。`chat` 为单聊，`groupchat` 为群聊，`chatroom` 为聊天室。提供时检查消息类型。 |
| `data.messages[].groupId` | String | 否 | 群组 ID。消息话题按群聊处理，传话题 ID。提供时检查消息归属。 |
| `data.messages[].chatRoomId` | String | 否 | 聊天室 ID。提供时检查消息归属。 |
| `data.limit` | Int | 否 | 每条消息中每种 Reaction 最多返回的成员数，范围为 1～10，默认为 `10`。 |
| `meta` | JSON | 否 | 请求的附加信息。 |
| `meta.timestamp` | Long | 否 | 发起请求的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 否 | 请求 ID。传入时须与请求头 `X-Request-ID` 一致。 |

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

部分失败示例。第二条消息已失效，示例中的业务码为 PRD 建议值。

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

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `data` | JSON | 批量查询结果。 |
| `data.list` | JSON Array | 每条消息对应一个查询结果。 |
| `data.list[].msgId` | String | 原消息 ID。 |
| `data.list[].updatedAt` | String | 查询成功时返回的消息 Reaction 最近更新时间，十进制 Unix 毫秒时间戳。 |
| `data.list[].reactionList` | JSON Array | 成功时返回该消息的所有有效表情，顺序不固定。没有有效记录时为 `[]`。 |
| `data.list[].reactionList[].reactionId` | String | 该消息上这一种 Reaction 的 ID。 |
| `data.list[].reactionList[].reaction` | String | Reaction 标识，例如 `clap`。 |
| `data.list[].reactionList[].count` | Int | 添加该表情的去重总人数，不受 `limit` 限制。 |
| `data.list[].reactionList[].latestReactions` | JSON Array | 该表情最近更新的成员记录，最多返回 `limit` 条。 |
| `data.list[].reactionList[].latestReactions[].userId` | String | 成员的用户 ID。 |
| `data.list[].reactionList[].latestReactions[].score` | Int | 该成员的分值。 |
| `data.list[].reactionList[].latestReactions[].ext` | JSON | 该成员的自定义扩展信息。 |
| `data.list[].reactionList[].latestReactions[].createdAt` | String | 成员添加时间，十进制 Unix 毫秒时间戳。 |
| `data.list[].reactionList[].latestReactions[].updatedAt` | String | 成员记录的最近更新时间，十进制 Unix 毫秒时间戳。 |
| `data.list[].error` | JSON | 单条消息查询失败时返回的错误信息。 |
| `data.list[].error.code` | Int | 该消息的业务错误码。 |
| `data.list[].error.message` | String | 该消息的失败原因。 |
| `meta` | JSON | 响应的附加信息。 |
| `meta.timestamp` | Long | 服务端返回响应的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 请求 ID，与响应头 `X-Request-ID` 一致，可用于排查问题。 |

## 错误码

整批请求失败时，响应包含 `error` 和 `meta`，不包含 `data`。

请根据 HTTP 状态码和业务错误码（`error.code`）判断失败原因。错误提示（`error.message`）仅供排查问题时参考，请勿根据提示文本判断业务结果。

下表列出常见错误。`—` 表示该接口的业务错误码或提示原文尚未确认，排查时请查看实际响应。

| HTTP 状态码 | 业务错误码 | 错误提示 | 可能原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| 400 | `4000003` | `invalid request ID` | 请求头 `X-Request-ID` 格式错误。 | 省略该请求头，或传入 1～19 位十进制数字，最大值为 `9223372036854775807`。 |
| 400 | — | — | `data.messages` 为空、消息数超过上限，或 `data.limit` 超出范围。 | 每批传入 1～20 条消息。`data.limit` 应为 1～10 的整数。 |
| 400 | — | — | 请求体格式错误，或包含重复键、未知字段。 | 对照[请求 body 参数](#请求-body-参数)检查 JSON 结构、字段名和字段类型。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求头，或其值为空。 | 在请求头中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对[请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `POST` 方法。 |
| 413 | — | — | 请求体过大。 | 减少每批查询的消息数，分批请求。 |
| 415 | — | — | 请求体的媒体类型不受支持。 | 将 `Content-Type` 设为 `application/json`。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应头包含 `Retry-After`，请等待指定秒数后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 稍后重试。如多次超时，请提供 `meta.requestId`，联系环信技术支持。 |

若鉴权格式正确但仍无法通过验证，请检查 App Token 是否已过期，以及是否属于当前应用。其他错误详见[响应状态码](error.html)。

<!-- 编写依据：easemob-ai-workspace@fbc0a61e，Reaction_PRD.md §5.3 F-36、§5.6、§5.7、§8。Fusion@df7e5424 的 plugin/reaction/plugin.go 仅注册 /api/sdk/v6/ 路径。 -->

<!-- 错误码核对依据：Fusion dev a99c994 的 v6 平台通用错误及 Reaction PRD v1.2 §5.7。管理员接口的专属错误码、提示和 HTTP 状态需在发布前核对。 -->
