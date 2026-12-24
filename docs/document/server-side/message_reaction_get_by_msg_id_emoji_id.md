# 根据消息 ID 和表情标识获取 Reaction 成员列表

查询一条消息上指定 Reaction 的成员及其分值、扩展信息和添加时间。

## 功能说明

- 支持查询单聊、群聊（含消息话题）和聊天室中指定消息的某种 Reaction 的添加人数及成员列表，包括成员的用户 ID、个人分值、自定义扩展信息、添加时间和最近更新时间。
- 对于单聊，一次返回会话双方的用户 ID 及各自是否添加了该种 Reaction（`added`），无需分页查询。对于未添加该种 Reaction 的用户，仅返回用户 ID（`userId`）和添加状态（`added`）。
- 对于群聊和聊天室，支持分页查询已添加该种 Reaction 的成员列表。可指定每页返回的成员数量（`limit`），并通过游标（`cursor`）获取下一页数据。
- 支持按成员添加 Reaction 的时间或最近更新时间进行升序或降序排列（`sort`），默认按最近更新时间从新到旧排列。新添加或修改的记录最多可能延迟 5 秒才会出现在正确的排序位置。
- 支持在查询成员列表的同时，查询指定用户是否已添加该种 Reaction。若传入用户 ID（`userId`），即使该用户不在当前页的成员列表中，服务端也会返回该用户的添加状态（`state`）。若未传入 `userId`，则不返回 `state` 字段。

## 功能开通

调用前，请确认应用使用新版 Reaction，且当前套餐包含该功能。详见 [开通说明](message_reaction_overview.html#功能开通)。

## 调用频率上限

该接口为读接口。默认情况下，同一 App Key 下的 Reaction 读写请求合计不超过 100 次/秒。查询仅占用应用额度。每次翻页计 1 次请求。

SDK 和 REST API 共用上述额度。统计规则和提额方式详见 [调用频率上限](message_reaction_overview.html#调用频率上限)。

## 请求 URL

```http
GET https://{host}/api/server/v6/{org_name}/{app_name}/messages/{msgId}/reactions/members?reaction={reaction}&limit={limit}&cursor={cursor}&sort={sort}&userId={userId}
```

将 `msgId` 放在请求路径中，将 `reaction` 和其他查询参数附加到 URL。

| 参数 | 类型 | 是否必需<div style="width: 80px;"></div> | 描述 |
| :--- | :--- | :--- | :--- |
| `msgId` | String | 是 | 要查询的 Reaction 所属的消息 ID。 |
| `reaction` | String | 是 | 要查询的 Reaction 标识，最多 128 个 Unicode 码点。特殊字符须进行 URL 编码。 |
| `limit` | Int | 否 | 群聊和聊天室的每页成员数。范围为 `[1,100]`，默认值为 `20`。 |
| `cursor` | String | 否 | 首次请求省略。后续请求使用上一页 `data.pagination.cursor` 返回的值，并按 URL 规则编码。 |
| `sort` | String | 否 | 排序方式。`updatedAt:desc`（默认）和 `updatedAt:asc` 分别按更新时间降序、升序排列。`createdAt:desc` 和 `createdAt:asc` 分别按添加时间降序、升序排列。 |
| `userId` | String | 否 | 需要额外查询添加状态的用户 ID。 |

其他参数的说明，详见 [请求 URL 参数介绍](overview.html#请求-url)。

:::tip
查询群聊或聊天室时，若未传入 `limit`、`cursor` 和 `sort`，服务端按最近更新时间从新到旧返回第一页，最多返回 20 人。

翻页时，请保持应用、消息、Reaction 标识和排序方式不变。以 `data.pagination.isFinished` 判断查询是否结束。
:::

## 请求示例

查询群聊中的第一页，同时查询 `bob` 的添加状态。

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions/members?reaction=clap&limit=1&sort=updatedAt%3Adesc&userId=bob' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json'
```

使用第一页返回的游标获取下一页。

```shell
curl -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions/members?reaction=clap&limit=1&sort=updatedAt%3Adesc&userId=bob&cursor=Y3Vyc29yMDE' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json'
```

查询单聊双方的添加状态。

```shell
curl -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113145/reactions/members?reaction=clap' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json'
```

## 请求 header 参数

关于 `Content-Type`、`Accept`和 `Authorization` 字段的说明，详见 [请求 header 参数说明](overview.html#请求-header)。

## 响应示例

群聊第一页仅返回 `alice`。`state` 为 `true`，说明 `bob` 也已添加 `clap`。

```json
{
  "data": {
    "reactionId": "946481033434607420",
    "reaction": "clap",
    "count": 2,
    "state": true,
    "list": [
      {
        "userId": "alice",
        "score": 2,
        "ext": {
          "badge": "gold"
        },
        "createdAt": "1795507380000",
        "updatedAt": "1795507380000"
      }
    ],
    "pagination": {
      "cursor": "Y3Vyc29yMDE",
      "isFinished": false
    }
  },
  "meta": {
    "timestamp": 1795507600000,
    "requestId": "202612230001"
  }
}
```

群聊最后一页。

```json
{
  "data": {
    "reactionId": "946481033434607420",
    "reaction": "clap",
    "count": 2,
    "state": true,
    "list": [
      {
        "userId": "bob",
        "score": 1,
        "ext": {},
        "createdAt": "1795507320000",
        "updatedAt": "1795507320000"
      }
    ],
    "pagination": {
      "cursor": "",
      "isFinished": true
    }
  },
  "meta": {
    "timestamp": 1795507601000,
    "requestId": "202612230002"
  }
}
```

单聊中，`alice` 已添加，`bob` 未添加。

```json
{
  "data": {
    "reaction": "clap",
    "count": 1,
    "list": [
      {
        "userId": "alice",
        "score": 2,
        "ext": {
          "badge": "gold"
        },
        "createdAt": "1795507380000",
        "updatedAt": "1795507380000",
        "added": true
      },
      {
        "userId": "bob",
        "added": false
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

下表说明 `data` 及其子字段。

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `data` | JSON | 指定 Reaction 的成员查询结果。 |
| `data.reactionId` | String | 群聊和聊天室中该种 Reaction 的 ID。 |
| `data.reaction` | String | 查询的表情标识。 |
| `data.count` | Int | 已添加该表情的总人数。单聊中取值为 `0`、`1` 或 `2`。 |
| `data.state` | Bool | 传入 `userId` 才返回。`true` 表示指定用户已添加，`false` 表示未添加。 |
| `data.list` | JSON Array | 单聊返回会话双方，群聊和聊天室返回当前页已添加的成员。 |
| `data.list[].userId` | String | 成员的用户 ID。 |
| `data.list[].added` | Bool | 仅单聊返回。`true` 表示该成员已添加，`false` 表示未添加。 |
| `data.list[].score` | Int | 该成员的分值。仅已添加的成员返回。 |
| `data.list[].ext` | JSON | 该成员的自定义扩展信息。仅已添加的成员返回。 |
| `data.list[].createdAt` | String | 成员添加时间，十进制 Unix 毫秒时间戳。仅已添加的成员返回。 |
| `data.list[].updatedAt` | String | 成员记录的最近更新时间，十进制 Unix 毫秒时间戳。仅已添加的成员返回。 |
| `data.pagination` | JSON | 群聊和聊天室的分页信息。单聊不返回。 |
| `data.pagination.cursor` | String | 下一页游标。末页为 `""`。 |
| `data.pagination.isFinished` | Bool | `true` 表示查询结束，`false` 表示还有下一页。 |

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
| 400 | — | — | `reaction` 缺失或无效，或 `userId` 格式错误。 | 检查 Reaction 标识和用户 ID。对 `reaction` 中的特殊字符进行 URL 编码。 |
| 400 | — | — | `limit`、`sort` 或 `cursor` 无效。 | 将 `limit` 设为 `[1,100]` 范围内的整数，检查 [排序方式](#请求-url)。翻页时沿用原查询条件并传入上一页返回的游标。切换条件时请省略游标。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求 Header，或其值为空。 | 在请求 Header 中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对 [请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 404 | — | — | 原消息不存在或已失效。 | 核对 `msgId`，确认原消息未被撤回或从服务端删除，且未超过 [消息有效期](message_reaction_overview.html#消息有效期和状态同步)。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `GET` 方法。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应 Header 包含 `Retry-After`，请等待指定秒数后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 稍后重试。如多次超时，请提供 `meta.requestId`，联系环信技术支持。 |

其他错误详见 [响应状态码](error.html)。

## 常见问题

### 群聊或聊天室的成员列表为空，还需要翻页吗？

请检查 `data.pagination.isFinished`。如果为 `false`，即使 `data.list` 为空，也要使用本页返回的 `data.pagination.cursor` 继续查询。如果为 `true`，查询已结束。

### 单聊双方都未添加指定表情时会返回什么？

查询仍然成功。`data.count` 为 `0`，`data.list` 包含双方的用户 ID，两人的 `added` 均为 `false`。

### 鉴权格式正确，为什么仍然鉴权失败？

请检查 App Token 是否已过期，并确认令牌所属的应用与 URL 中的组织名和应用名匹配。排查时请保留 `meta.requestId`，避免泄露 App Token。
