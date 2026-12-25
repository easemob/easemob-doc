# 修改 Reaction

修改指定用户在一条单聊、群聊或聊天室消息上已添加的 Reaction 分值或自定义扩展信息。

## 功能说明

- Reaction 支持修改分值 （`score`） 和自定义扩展信息 （`ext`）。
  例如，分值从 2 变为 5 时，传入 `5`，该表情总分增加 3，Reaction 的添加人数和原添加时间保持不变。
- 仅可修改已存在的记录。要更换表情标识，请先 [删除 Reaction](message_reaction_delete.html)，再 [添加 Reaction](message_reaction_add.html)。修改不会触发离线推送。

## 功能开通

调用前，请确认应用使用新版 Reaction，且当前套餐包含该功能。详见 [开通说明](message_reaction_overview.html#功能开通)。

## 调用频率上限

该接口为写接口。默认情况下，同一 App Key 下的 Reaction 读写请求合计不超过 100 次/秒，每位用户的写请求不超过 10 次/秒，每条消息的写请求不超过 2,000 次/秒。代用户操作计入 `data.userId` 指定用户的写请求额度。

SDK 和 REST API 共用上述额度。统计规则和提额方式详见 [调用频率上限](message_reaction_overview.html#调用频率上限)。

## 请求 URL

```http
PUT https://{host}/api/server/v6/{org_name}/{app_name}/messages/{msgId}/reactions
```

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `msgId` | String | 是 | 原消息 ID。 |

其他参数的说明，详见 [请求 URL 参数介绍](overview.html#请求-url)。

## 请求示例

以下两个请求依次修改同一条记录。`alice` 已为消息添加 `clap`，个人分值为 2，扩展信息为 `{"badge":"gold"}`。另一位用户的分值为 1。

### 修改个人分值

将 `alice` 的个人分值改为 5，保留原扩展信息。

```shell
curl -X PUT 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
  -H 'Content-Type: application/json' \
  -d '{
  "data": {
    "userId": "alice",
    "reaction": "clap",
    "score": 5
  }
}'
```

### 清空扩展信息

将 `data.ext` 设为 `{}`，清空扩展信息，保留上一步设置的个人分值。

```shell
curl -X PUT 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Accept: application/json' \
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

关于 `Content-Type`、`Accept`和 `Authorization` 字段的说明，详见 [请求 header 参数说明](overview.html#请求-header)。

## 请求 body 参数

请求 body 为 JSON 对象。业务参数放在 `data` 中。Reaction 支持修改分值 （`score`） 和自定义扩展信息 `ext`，两项至少传一项。省略的字段保留原值。

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `data` | JSON | 是 | 本次请求的业务参数。 |
| `data.userId` | String | 是 | Reaction 所属用户的环信用户 ID。 |
| `data.reaction` | String | 是 | Reaction 标识，例如 `clap` 或 `👏`。最多 128 个 Unicode 码点，不能为空或全为空白。 |
| `data.score` | Int | 条件必需 | 修改后的最终分值，范围为 `[1,1000000]`。仅修改扩展信息时可省略。 |
| `data.ext` | JSON | 条件必需 | 自定义扩展信息，传入该字段会整体替换原扩展信息，按 UTF-8 编码后最多 1,024 字节。传入 `{}` 清空扩展信息。仅修改分值时可省略。 |
| `meta` | JSON | 否 | 请求的附加信息。 |
| `meta.timestamp` | Long | 否 | 发起请求的 Unix 时间戳，单位为毫秒。 |

## 响应示例

### 修改个人分值成功

`alice` 的个人分值从 2 变为 5，鼓掌总分从 3 增至 6，人数和原扩展信息保持不变。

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

### 清空扩展信息成功

清空原有的扩展信息后，`changes` 中有一条变更记录，`event` 为 `reaction.updated`。`after.ext` 为 `{}`，个人分值仍为 5，鼓掌人数和总分保持不变。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "userId": "alice",
    "updatedAt": "1795507600500",
    "changes": [
      {
        "event": "reaction.updated",
        "reaction": "clap",
        "after": {
          "score": 5,
          "ext": {},
          "createdAt": "1795507380000",
          "updatedAt": "1795507600500"
        },
        "count": 2,
        "scoreSum": 6
      }
    ]
  },
  "meta": {
    "timestamp": 1795507601000,
    "requestId": "202612230002"
  }
}
```

### 重复清空扩展信息成功

再次发送相同的清空请求时，记录没有变化。服务端返回空的 `changes` 数组，`data.updatedAt` 保持不变。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "userId": "alice",
    "updatedAt": "1795507600500",
    "changes": []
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
| 400 | — | — | `data.userId` 或 `data.reaction` 缺失或无效。 | 传入有效的用户 ID。Reaction 标识不能是空字符串或全为空白，最多 128 个 Unicode 码点。 |
| 400 | — | — | 未指定要修改的内容。 | 传入 `data.score` 或 `data.ext`，也可以同时传入两者。 |
| 400 | — | — | `data.score` 或 `data.ext` 的类型或取值不符合要求。 | `data.score` 应为 `[1,1000000]` 范围内的整数。`data.ext` 应为 JSON 对象，按 UTF-8 编码后不超过 1,024 字节。 |
| 400 | — | — | 请求 Body 格式错误，或包含重复键、未知字段。 | 对照 [请求 body 参数](#请求-body-参数) 检查 JSON 结构、字段名和字段类型。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求 Header，或其值为空。 | 在请求 Header 中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对 [请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 404 | — | — | 原消息不存在或已失效。 | 核对 `msgId`，确认原消息未被撤回或从服务端删除，且未超过 [消息有效期](message_reaction_overview.html#消息有效期和状态同步)。 |
| 404 | — | — | 原消息有效，但指定用户未添加该种 Reaction。 | 核对 `data.userId` 和 `data.reaction`。如需新增记录，请调用 [添加 Reaction](message_reaction_add.html) 接口。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `PUT` 方法。 |
| 413 | — | — | 请求 Body 过大。 | 减小请求 Body，检查自定义扩展信息的大小。 |
| 415 | — | — | 请求 Body 的媒体类型不受支持。 | 将 `Content-Type` 设为 `application/json`。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应 Header 包含 `Retry-After`，请等待指定秒数后重试。 |
| 429 | — | — | 单个用户或单条消息的 Reaction 写请求频率超过上限。 | 降低该用户或该消息的写请求频率，按响应 Header `Retry-After` 指定的秒数等待后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 重试前请先 [确认操作是否生效](#请求超时后-如何确认操作是否生效)。 |

其他错误详见 [响应状态码](error.html)。

## 常见问题

#### 如何只清空扩展信息并保留个人分值？

将 `data.ext` 设为 `{}` 并省略 `data.score`。如果原扩展信息已经为空，重复清空仍返回成功，`data.changes` 为 `[]`，记录的更新时间保持不变。

#### 请求超时后，如何确认操作是否生效？

调用 [获取 Reaction 汇总信息](message_reaction_get_by_msg_id.html) 接口，使用同一条消息的 `msgId`，并在查询参数 `userId` 中传入本次请求的 `data.userId`。在 `data.ownReactions` 中按 `reaction` 查找目标记录。对照目标记录的 `score` 和 `ext`，检查需要修改的字段是否已更新。如果当前状态已符合预期，无需重试。

#### 鉴权格式正确，为什么仍然鉴权失败？

请检查 App Token 是否已过期，并确认令牌所属的应用与 URL 中的组织名和应用名匹配。排查时请保留 `meta.requestId`，避免泄露 App Token。
