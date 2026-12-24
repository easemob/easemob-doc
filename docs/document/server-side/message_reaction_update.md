# 修改 Reaction

修改指定用户在一条单聊、群聊或聊天室消息上已添加的 Reaction 分值或自定义扩展信息。

> **管理员 REST API 设计稿**　本文依据 Reaction PRD v1.2 编写。Fusion dev（2026-12-23）中的 Reaction 插件尚未注册此路径。请求、响应和错误处理示例供评审使用，接口开放前请勿用于生产环境。

## 功能说明

- `score` 和 `ext` 至少传一项。省略的字段保留原值，传入 `ext` 时会整体替换原扩展信息。
- 例如，分值从 2 变为 5 时，传入 `5`，该表情总分增加 3，人数和原添加时间保持不变。
- 仅可修改已存在的记录。要更换表情标识，请先 [删除 Reaction](message_reaction_delete.html)，再 [添加 Reaction](message_reaction_add.html)。修改不会触发离线推送。

## 功能开通

请确认应用支持新版 Reaction，并在 [环信控制台](https://console.easemob.com/user/login) 开通消息表情回复功能。详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。

## 调用频率上限

默认 100 次/秒/App Key，SDK 与 REST API 共用。同一应用内，每个用户默认每秒最多发起 10 次写请求，每条消息默认每秒最多接收 2,000 次写请求。代用户操作计入该用户的写请求次数。

## 请求 URL

```http
PUT https://{host}/api/server/v6/{org_name}/{app_name}/messages/{msgId}/reactions
```

| 参数 | 类型 | 是否必需<div style="width: 80px;"></div> | 描述 |
| :--- | :--- | :--- | :--- |
| `msgId` | String | 是 | 原消息 ID。 |

关于 `host`、`org_name` 和 `app_name`，详见 [请求 URL 参数介绍](overview.html#请求-url)。

## 请求示例

将 `<host>`、示例中的组织名、应用名和业务 ID 替换为实际值，并将 `<YourAppToken>` 替换为应用的 App Token。

仅将 `alice` 的 `clap` 分值修改为 5。

```shell
curl -g -X PUT 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions' \
-H 'Authorization: Bearer <YourAppToken>' \
-H 'Content-Type: application/json' \
-d '{
  "data": {
    "userId": "alice",
    "reaction": "clap",
    "score": 5
  }
}'
```

如需仅清空扩展信息，可发起以下请求。

```shell
curl -g -X PUT 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions' \
-H 'Authorization: Bearer <YourAppToken>' \
-H 'Content-Type: application/json' \
-d '{
  "data": {
    "userId": "alice",
    "reaction": "clap",
    "ext": {}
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
| `data.userId` | String | 是 | Reaction 所属用户的环信用户 ID。 |
| `data.reaction` | String | 是 | Reaction 标识，例如 `clap` 或 `👏`。最多 128 个 Unicode 码点，不能为空或全为空白。 |
| `data.score` | Int | 条件必需 | 修改后的最终分值，范围为 1～1,000,000。仅修改扩展信息时可省略。 |
| `data.ext` | JSON | 条件必需 | 自定义扩展信息，按 UTF-8 编码后最多 1,024 字节。传入 `{}` 清空扩展信息。仅修改分值时可省略。 |
| `meta` | JSON | 否 | 请求的附加信息。 |
| `meta.timestamp` | Long | 否 | 发起请求的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 否 | 请求 ID。传入时须与请求头 `X-Request-ID` 一致。 |

## 响应示例

第一个请求修改成功后，`alice` 的分值变为 5，原扩展信息保留。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "userId": "alice",
    "updatedAt": "1795507500000",
    "changes": [
      {
        "event": "reaction.updated",
        "reaction": "clap",
        "after": {
          "score": 5,
          "ext": {
            "badge": "gold"
          },
          "createdAt": "1795507380000",
          "updatedAt": "1795507500000"
        },
        "count": 2,
        "scoreSum": 6
      }
    ]
  },
  "meta": {
    "timestamp": 1795507600000,
    "requestId": "202612230001"
  }
}
```

分值和扩展信息均未变化时，返回空的变更列表。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "userId": "alice",
    "updatedAt": "1795507500000",
    "changes": []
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
| `data` | JSON | 本次修改操作的结果。 |
| `data.msgId` | String | 原消息 ID。 |
| `data.userId` | String | Reaction 所属用户 ID。 |
| `data.updatedAt` | String | 该消息的 Reaction 最近更新时间，十进制 Unix 毫秒时间戳。无变更时保持原值。 |
| `data.changes` | JSON Array | 本次实际变更的个人记录。没有变更时为 `[]`。 |
| `data.changes[].event` | String | `reaction.updated` 表示修改记录。 |
| `data.changes[].reaction` | String | 发生变化的 Reaction 标识。 |
| `data.changes[].after` | JSON | 修改后的个人记录。 |
| `data.changes[].after.score` | Int | 个人分值。 |
| `data.changes[].after.ext` | JSON | 该用户的自定义扩展信息。 |
| `data.changes[].after.createdAt` | String | 原添加时间，十进制 Unix 毫秒时间戳。 |
| `data.changes[].after.updatedAt` | String | 该记录的最近更新时间，十进制 Unix 毫秒时间戳。 |
| `data.changes[].count` | Int | 操作后添加该种 Reaction 的去重用户数。 |
| `data.changes[].scoreSum` | Long | 操作后该种 Reaction 的分值总和。 |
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
| 400 | — | — | `data.userId` 或 `data.reaction` 缺失或无效。 | 传入有效的用户 ID。Reaction 标识不能是空字符串或全为空白，最多 128 个 Unicode 码点。 |
| 400 | — | — | 未指定要修改的内容。 | 传入 `data.score` 或 `data.ext`，也可以同时传入两者。 |
| 400 | — | — | `data.score` 或 `data.ext` 的类型或取值不符合要求。 | `data.score` 应为 1～1,000,000 的整数。`data.ext` 应为 JSON 对象，按 UTF-8 编码后不超过 1,024 字节。 |
| 400 | — | — | 请求体格式错误，或包含重复键、未知字段。 | 对照[请求 body 参数](#请求-body-参数)检查 JSON 结构、字段名和字段类型。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求头，或其值为空。 | 在请求头中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对[请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 404 | — | — | 原消息不存在或已失效。 | 核对 `msgId`，确认原消息未被撤回或从服务端删除，且未超过[消息有效期](message_reaction_overview.html#消息有效期和状态同步)。 |
| 404 | — | — | 原消息有效，但指定用户未添加该种 Reaction。 | 核对 `data.userId` 和 `data.reaction`。如需新增记录，请调用[添加 Reaction](./message_reaction_add.md) 接口。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `PUT` 方法。 |
| 413 | — | — | 请求体过大。 | 减小请求体，检查自定义扩展信息的大小。 |
| 415 | — | — | 请求体的媒体类型不受支持。 | 将 `Content-Type` 设为 `application/json`。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应头包含 `Retry-After`，请等待指定秒数后重试。 |
| 429 | — | — | 单个用户或单条消息的 Reaction 写请求频率超过上限。 | 降低该用户或该消息的写请求频率，按响应头 `Retry-After` 指定的秒数等待后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 重试前先[查询当前记录](./message_reaction_get_by_msg_id.md)，确认本次操作是否已生效。 |

若鉴权格式正确但仍无法通过验证，请检查 App Token 是否已过期，以及是否属于当前应用。其他错误详见[响应状态码](error.html)。

<!-- 编写依据：easemob-ai-workspace@fbc0a61e，Reaction_PRD.md §5.6 F-25、§5.2 写入结果、§5.7、§8。Fusion@df7e5424 的 plugin/reaction/plugin.go 仅注册 /api/sdk/v6/ 路径。 -->

<!-- 错误码核对依据：Fusion dev a99c994 的 v6 平台通用错误及 Reaction PRD v1.2 §5.7。管理员接口的专属错误码、提示和 HTTP 状态需在发布前核对。 -->
