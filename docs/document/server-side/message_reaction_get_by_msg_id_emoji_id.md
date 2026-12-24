# 根据消息 ID 和表情标识获取 Reaction 成员列表

查询一条消息上指定 Reaction 的成员及其分值、扩展信息和添加时间。

> **管理员 REST API 设计稿**　本文依据 Reaction PRD v1.2 编写。Fusion dev（2026-12-23）中的 Reaction 插件尚未注册此路径。请求、响应和错误处理示例供评审使用，接口开放前请勿用于生产环境。

## 功能说明

- 单聊一次返回会话双方的用户 ID 和各自的添加状态。无需传分页参数。未添加的一方只返回 `userId` 和 `added`。
- 群聊和聊天室分页返回已添加该表情的成员，默认按最近更新时间从新到旧排列。刚添加或修改的记录可能需要最多 5 秒才会出现在正确位置。
- 传入 `userId` 后，`state` 单独表示该用户是否添加了指定表情，即使该用户不在当前页中也会返回。省略 `userId` 时，不返回 `state`。

## 功能开通

请确认应用支持新版 Reaction，并在 [环信控制台](https://console.easemob.com/user/login) 开通消息表情回复功能。详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。

## 调用频率上限

默认 100 次/秒/App Key，SDK 与 REST API 共用。每次翻页计 1 次请求。

## 请求 URL

```http
GET https://{host}/api/server/v6/{org_name}/{app_name}/messages/{msgId}/reactions/members?reaction={reaction}&limit={limit}&cursor={cursor}&sort={sort}&userId={userId}
```

| 参数 | 类型 | 是否必需<div style="width: 80px;"></div> | 描述 |
| :--- | :--- | :--- | :--- |
| `msgId` | String | 是 | 原消息 ID。 |
| `reaction` | String | 是 | 要查询的 Reaction 标识，最多 128 个 Unicode 码点。特殊字符须进行 URL 编码。 |
| `limit` | Int | 否 | 群聊和聊天室的每页成员数。范围为 1～100，默认值为 `20`。 |
| `cursor` | String | 否 | 首次请求省略。后续请求使用上一页 `data.pagination.cursor` 返回的值，并按 URL 规则编码。 |
| `sort` | String | 否 | 排序方式。`updatedAt:desc`（默认）和 `updatedAt:asc` 分别按更新时间降序、升序排列。`createdAt:desc` 和 `createdAt:asc` 分别按添加时间降序、升序排列。 |
| `userId` | String | 否 | 需要额外查询添加状态的用户 ID。 |

关于 `host`、`org_name` 和 `app_name`，详见 [请求 URL 参数介绍](overview.html#请求-url)。

:::tip
翻页时保持应用、消息、Reaction 标识和排序方式不变。请以 `isFinished` 判断是否结束。即使 `list` 为空，只要 `isFinished` 为 `false`，仍需继续查询。
:::

## 请求示例

将 `<host>`、示例中的组织名、应用名和业务 ID 替换为实际值，并将 `<YourAppToken>` 替换为应用的 App Token。

查询群聊中的第一页，同时查询 `bob` 的添加状态。

```shell
curl -g -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions/members?reaction=clap&limit=1&sort=updatedAt%3Adesc&userId=bob' \
-H 'Authorization: Bearer <YourAppToken>'
```

使用第一页返回的游标获取下一页。

```shell
curl -g -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions/members?reaction=clap&limit=1&sort=updatedAt%3Adesc&userId=bob&cursor=Y3Vyc29yMDE' \
-H 'Authorization: Bearer <YourAppToken>'
```

查询单聊双方的添加状态。

```shell
curl -g -X GET 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113145/reactions/members?reaction=clap' \
-H 'Authorization: Bearer <YourAppToken>'
```

## 请求 header 参数

| 参数 | 类型 | 是否必需<div style="width: 80px;"></div> | 描述 |
| :--- | :--- | :--- | :--- |
| `Authorization` | String | 是 | 应用管理员凭证，格式为 `Bearer <YourAppToken>`。详见 [使用 App Token 鉴权](easemob_app_token.html)。 |
| `X-Request-ID` | String | 否 | 请求 ID，使用 1～19 位十进制数字，最大值为 `9223372036854775807`。省略时由服务端生成。 |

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

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `data` | JSON | 指定 Reaction 的成员查询结果。 |
| `data.reactionId` | String | 群聊和聊天室中该种 Reaction 的 ID。 |
| `data.reaction` | String | 查询的表情标识。 |
| `data.count` | Int | 已添加该表情的总人数。单聊中取值为 0、1 或 2。 |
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
| 400 | — | — | `reaction` 缺失或无效，或 `userId` 格式错误。 | 检查 Reaction 标识和用户 ID。对 `reaction` 中的特殊字符进行 URL 编码。 |
| 400 | — | — | `limit`、`sort` 或 `cursor` 无效。 | 将 `limit` 设为 1～100 的整数，检查[排序方式](#请求-url)。翻页时沿用原查询条件并传入上一页返回的游标。切换条件时请省略游标。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求头，或其值为空。 | 在请求头中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对[请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 404 | — | — | 原消息不存在或已失效。 | 核对 `msgId`，确认原消息未被撤回或从服务端删除，且未超过[消息有效期](message_reaction_overview.html#消息有效期和状态同步)。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `GET` 方法。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应头包含 `Retry-After`，请等待指定秒数后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 稍后重试。如多次超时，请提供 `meta.requestId`，联系环信技术支持。 |

单聊中，若双方都未添加指定的 Reaction，查询仍然成功，`data.count` 为 `0`。

若鉴权格式正确但仍无法通过验证，请检查 App Token 是否已过期，以及是否属于当前应用。其他错误详见[响应状态码](error.html)。

<!-- 编写依据：easemob-ai-workspace@fbc0a61e，Reaction_PRD.md §5.3 F-12～F-15、§5.6、§5.7、§8。Fusion@df7e5424 的 plugin/reaction/plugin.go 仅注册 /api/sdk/v6/ 路径。 -->

<!-- 错误码核对依据：Fusion dev a99c994 的 v6 平台通用错误及 Reaction PRD v1.2 §5.7。管理员接口的专属错误码、提示和 HTTP 状态需在发布前核对。 -->
