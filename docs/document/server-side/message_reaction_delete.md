# 删除 Reaction

使用 App Token 代指定用户删除单聊、群聊或聊天室消息上的一种 Reaction。

## 功能说明

- 应用管理员可代指定用户删除 Reaction。即使应用不允许用户自行删除 Reaction，管理员仍可调用该接口代为删除。
- 删除一条用户 Reaction 记录后，服务端将该消息上该种 Reaction 的添加人数减 1，并从总分中扣除该用户当前的个人分值。该用户添加的其他种类的 Reaction 和其他用户的 Reaction 记录均不受影响。
- 重复删除同一用户在同一条消息上添加的同一种 Reaction 时，只要原消息仍然有效，请求仍返回成功，但不会再次扣减该种 Reaction 的添加人数和总分。响应中的 `data.changes` 为空数组（`[]`），`data.updatedAt` 保持不变。
- 若原消息已删除或过期，服务端返回 HTTP 状态码 `404`。
- 删除 Reaction 不会触发离线推送。

## 功能开通

调用前，请确认应用使用新版 Reaction，且当前套餐包含该功能。详见 [开通说明](message_reaction_overview.html#功能开通)。

## 调用频率上限

该接口为写接口。默认情况下，同一 App Key 下的 Reaction 读写请求合计不超过 100 次/秒，每位用户的写请求不超过 10 次/秒，每条消息的写请求不超过 2,000 次/秒。代用户操作计入 `userId` 指定用户的写请求额度。

SDK 和 REST API 共用上述额度。统计规则和提额方式详见 [调用频率上限](message_reaction_overview.html#调用频率上限)。

## 请求 URL

```http
DELETE https://{host}/api/server/v6/{org_name}/{app_name}/messages/{msgId}/reactions?userId={userId}&reaction={reaction}
```

将 `msgId` 放在请求路径中，将 `userId` 和 `reaction` 作为查询参数传入。

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `msgId` | String | 是 | 要删除的 Reaction 所在的消息 ID。 |
| `userId` | String | 是 | 要删除的 Reaction 所属用户 ID。 |
| `reaction` | String | 是 | 要删除的 Reaction 标识。特殊字符须进行 URL 编码，例如 `👏` 编码为 `%F0%9F%91%8F`。 |

其他参数的说明，详见 [请求 URL 参数介绍](overview.html#请求-url)。

## 请求示例

以下示例删除 `alice` 添加的 `clap`。

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -X DELETE 'https://xxx/api/server/v6/xxx/xxx/messages/997625372793113144/reactions?userId=alice&reaction=clap' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json'
```

## 请求 header 参数

关于 `Content-Type`、`Accept`和 `Authorization` 字段的说明，详见 [请求 header 参数说明](overview.html#请求-header)。

## 响应示例

`alice` 的分值为 5。删除后，还剩一人，总分为 1。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "userId": "alice",
    "updatedAt": "1795507520000",
    "changes": [
      {
        "event": "reaction.deleted",
        "reaction": "clap",
        "after": null,
        "count": 1,
        "scoreSum": 1
      }
    ]
  },
  "meta": {
    "timestamp": 1795507600000,
    "requestId": "202612230001"
  }
}
```

原消息仍有效、该用户的表情记录已不存在时，返回空的变更列表。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "userId": "alice",
    "updatedAt": "1795507520000",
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

下表说明 `data` 及其子字段。

| 参数    | 类型   | 描述     |
| :--- | :--- | :--- |
| `data`      | JSON       | 本次删除操作的结果。      |
| `data.msgId`   | String     | 删除的 Reaction 所在的消息 ID。     |
| `data.userId`      | String     | 删除的 Reaction 所属的用户 ID。     |
| `data.updatedAt`     | String     | 该消息上所有 Reaction 的最近更新时间，Unix 时间戳，单位为毫秒，以十进制字符串表示。若本次操作未产生变更，则保持不变。 |
| `data.changes`            | JSON Array | 本次删除操作产生的变更记录列表。若指定的 Reaction 记录已不存在，则返回空数组（`[]`）。 |
| `data.changes[].event`    | String     | 变更事件类型，固定为 `reaction.deleted`，表示删除 Reaction 记录。 |
| `data.changes[].reaction` | String     | 已删除的 Reaction 的标识。                                   |
| `data.changes[].after`    | Null       | 变更后的用户 Reaction 记录。由于该记录已删除，固定为 `null`。 |
| `data.changes[].count`    | Int        | 删除后，该消息上仍保留该种 Reaction 的用户数量。             |
| `data.changes[].scoreSum` | Long       | 删除后，该消息上该种 Reaction 的总分，即仍保留该种 Reaction 的所有用户的个人分值之和。 |

`meta` 与 `data` 同级，包含以下字段。

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `meta` | JSON | 响应的附加信息。 |
| `meta.timestamp` | Long | 服务端返回响应的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 请求 ID，可用于排查问题。 |

## 错误码

请求失败时，响应包含 `error` 和 `meta`，不包含 `data`。

// TODO：这里的横线 — 需要补齐吗？


| HTTP 状态码 | 业务错误码 | 错误提示 | 可能原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| 400 | — | — | 请求路径中的 `msgId` 格式错误。 | 使用原消息的消息 ID，检查路径中是否含有多余字符。 |
| 400 | — | — | 查询参数 `userId` 或 `reaction` 缺失或无效。 | 核对用户 ID 和 Reaction 标识。对 `reaction` 中的特殊字符进行 URL 编码。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求 Header，或其值为空。 | 在请求 Header 中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对 [请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 404 | — | — | 原消息不存在或已失效。 | 核对 `msgId`，确认原消息未被撤回或从服务端删除，且未超过 [消息有效期](message_reaction_overview.html#消息有效期和状态同步)。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `DELETE` 方法。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应 Header 包含 `Retry-After`，请等待指定秒数后重试。 |
| 429 | — | — | 单个用户或单条消息的 Reaction 写请求频率超过上限。 | 降低该用户或该消息的写请求频率，按响应 Header `Retry-After` 指定的秒数等待后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 重试前请先 [确认操作是否生效](#请求超时后-如何确认操作是否生效)。 |

其他错误详见 [响应状态码](error.html)。

## 常见问题

### 删除成功后，为什么人数和总分没有变化？

请检查 `data.changes`。若该数组为空，说明记录已不存在，本次请求未改变统计结果。若数组中有一条 `event` 为 `reaction.deleted` 的记录，请使用该记录中的 `count` 和 `scoreSum` 更新统计结果。

### 请求超时后，如何确认操作是否生效？

调用 [获取 Reaction 汇总信息](message_reaction_get_by_msg_id.html) 接口，使用同一条消息的 `msgId`，并在查询参数 `userId` 中传入删除请求中的 `userId`。在 `data.ownReactions` 中按 `reaction` 查找目标记录。若未找到目标记录，说明该用户当前没有添加此表情，无需再次删除。

### 鉴权格式正确，为什么仍然鉴权失败？

请检查 App Token 是否已过期，并确认令牌所属的应用与 URL 中的组织名和应用名匹配。排查时请保留 `meta.requestId`，避免泄露 App Token。