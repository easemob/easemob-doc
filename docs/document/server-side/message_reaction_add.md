# 添加 Reaction

业务服务器可调用该接口，代指定用户为单聊、群聊或聊天室中的一条消息添加表情回复。你可以保留该用户已添加的其他表情，也可以只保留本次指定的表情。

为聊天室消息添加 Reaction 前，请确认应用使用新版 Reaction，且所在集群支持新版聊天室架构。详见 [功能开通](message_reaction_overview.html#功能开通)。

首次接入前，建议阅读 [消息表情回复概述](message_reaction_overview.html)，了解 [表情标识](message_reaction_overview.html#表情标识和用户记录) 和 [个人分值与总分](message_reaction_overview.html#个人分值和总分)。

## 功能说明

### 添加规则

服务端根据消息 ID（`msgId`）、用户 ID（`data.userId`）和 Reaction 标识（`data.reaction`）确定一条用户记录。App Token 用于验证应用管理员身份，表情记在 `data.userId` 指定的用户名下。

- **首次添加** 某种表情时，服务端创建用户记录。该种 Reaction 的人数增加 1，总分增加本次设置的个人分值。省略 `score` 时，个人分值为 `1`。
- 同一用户为同一条消息 **重复添加** 相同表情时，服务端保留已有记录的分值、扩展信息和添加时间。即使传入不同的有效值，也不会覆盖原记录。如需更新分值或扩展信息，请调用 [修改 Reaction](./message_reaction_update.md) 接口。
- 用户 [删除 Reaction](./message_reaction_delete.md) 后 **重新添加** 时，服务端会创建一条新记录。用户可重新设置分值和扩展信息，添加时间也会更新。

普通添加时（`enforceUnique` 为 `false` 或未传），同一条消息默认最多可有 **20 种** Reaction。达到上限后，用户仍可添加这条消息上已有的表情种类。例如，已有 20 种表情且其中包含 👏 时，尚未鼓掌的用户仍可添加 👏。

### 唯一添加

设置 `data.enforceUnique` 为 `true` 时，本次操作后，该用户在这条消息上只保留指定的表情。其他用户的记录和该用户在其他消息上的记录均不受影响。

假设 Alice 已经给一条消息添加了 👍 和 👏。下表中的每个示例都从这个初始状态开始。

| 本次指定的表情 | `enforceUnique` | Alice 操作后保留的表情 | 本次变更 |
| :--- | :--- | :--- | :--- |
| ❤️ | `false`（默认） | 👍 👏 ❤️ | 新增 ❤️。 |
| ❤️ | `true` | ❤️ | 移除 👍 和 👏，新增 ❤️。 |
| 👏 | `true` | 👏 | 只移除 👍。已有的 👏 保留原分值和扩展信息。 |

服务端按实际新增和移除的记录，分别更新每种表情的人数和总分。即使一次移除了多种表情，本次调用也只计一次写请求。

### 离线推送

应用默认关闭 Reaction 离线推送，**你需要联系环信商务开启**。开启后，只有本次新增了用户 Reaction 记录，且未设置 `data.skipPush=true` 时，才可能向符合条件的离线用户推送表情回复提醒。重复添加已有表情不会再次推送。

普通聊天室消息不支持离线推送。为聊天室消息添加 Reaction 时，只有已离线的原消息发送者可能收到表情回复提醒。若 `data.userId` 指定的用户就是原消息发送者，则不推送。设置 `data.skipPush=true` 可跳过本次提醒，不影响聊天室在线成员接收变更通知。详见 [各类会话的推送对象与触发条件](message_reaction_overview.html#离线推送)。

## 调用频率上限

本接口为写接口。默认情况下，同一应用每秒最多发起 100 次 Reaction 读写请求，每位用户每秒最多发起 10 次写请求，每条消息每秒最多接收 2,000 次写请求。

SDK 和 REST API 共用上述额度。代用户添加时，写请求计入 `data.userId` 指定用户的额度。详见 [调用频率上限](message_reaction_overview.html#调用频率上限)。

## 请求 URL

```http
POST https://{host}/api/server/v6/{org_name}/{app_name}/messages/{msgId}/reactions
```

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `msgId` | String | 是 | 要添加表情回复的原消息 ID。 |

其他参数的说明，详见 [请求 URL 参数介绍](overview.html#请求-url)。

## 请求示例

以下示例使用同一条群聊消息（`997625372793113144`）。Bob 已添加鼓掌（`clap`），分值为 1。Alice 尚未添加任何表情，消息上也没有其他 Reaction。

| 操作 | 请求示例 | 响应示例 |
| :--- | :--- | :--- |
| 第一次鼓掌 | [设置个人分值和扩展信息](#首次添加鼓掌) | [新增一条记录](#首次添加成功) |
| 再次鼓掌 | [传入不同的分值和扩展信息](#重复添加鼓掌) | [已有记录保持不变](#重复添加成功) |
| 改为只保留爱心 | [开启唯一添加](#将鼓掌替换为爱心) | [移除鼓掌并新增爱心](#唯一添加成功) |

### 首次添加鼓掌

代 Alice 添加鼓掌，将个人分值设为 2，并在自定义扩展信息中保存徽章等级。若触发离线推送，使用 👏 作为推送文案中的表情。

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -g -X POST 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Content-Type: application/json' \
  -H 'X-Request-ID: 202612240001' \
  -d '{
  "data": {
    "userId": "alice",
    "reaction": "clap",
    "score": 2,
    "ext": {
      "badge": "gold"
    },
    "enforceUnique": false,
    "skipPush": false,
    "emojiCode": "👏"
  },
  "meta": {
    "timestamp": 1795507379950,
    "requestId": "202612240001"
  }
}'
```

### 重复添加鼓掌

Alice 的鼓掌记录仍然有效。再次添加 `clap`，这次传入分值 5 和徽章等级 `silver`。请求通过校验后返回成功，已有记录仍为 2 分，徽章等级仍为 `gold`。

```shell
curl -g -X POST 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Content-Type: application/json' \
  -H 'X-Request-ID: 202612240002' \
  -d '{
  "data": {
    "userId": "alice",
    "reaction": "clap",
    "score": 5,
    "ext": {
      "badge": "silver"
    },
    "enforceUnique": false,
    "skipPush": false,
    "emojiCode": "👏"
  },
  "meta": {
    "timestamp": 1795507380950,
    "requestId": "202612240002"
  }
}'
```

### 唯一添加（将鼓掌替换为爱心）

Alice 希望将已添加的鼓掌表情（`clap`）替换为爱心表情（`love`）。将 `enforceUnique` 设为 `true`，仅保留爱心表情，同时将 `skipPush` 设为 `true`，跳过本次离线推送。

```shell
curl -g -X POST 'https://<host>/api/server/v6/easemob-demo/easeim/messages/997625372793113144/reactions' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -H 'Content-Type: application/json' \
  -H 'X-Request-ID: 202612240003' \
  -d '{
  "data": {
    "userId": "alice",
    "reaction": "love",
    "score": 1,
    "ext": {
      "badge": "gold"
    },
    "enforceUnique": true,
    "skipPush": true,
    "emojiCode": "❤️"
  },
  "meta": {
    "timestamp": 1795507381950,
    "requestId": "202612240003"
  }
}'
```

## 请求 header 参数

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `X-Request-ID` | String | 否 | 用于关联请求与响应，便于排查问题。使用 1-19 位十进制数字，最大值为 `9223372036854775807`。省略时由服务端生成。 |

关于 `Content-Type` 和 `Authorization` 字段的说明，详见 [请求 header 参数说明](overview.html#请求-header)。

## 请求 body 参数

请求体为 JSON 对象。将业务参数放在 `data` 中。如需提供请求时间或请求 ID，可在与 `data` 同级的 `meta` 中设置。请勿传入表中未列出的请求字段、重复键或 `null`。`ext` 内的自定义字段由应用定义。

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `data` | JSON | 是 | 本次添加操作的业务参数。 |
| `data.userId` | String | 是 | 添加该种 Reaction 的环信用户 ID。例如，代 Alice 添加时传 `alice`。 |
| `data.reaction` | String | 是 | Reaction 标识，例如 `clap` 或 `👏`。最多 128 个 Unicode 码点，不能为空或全为空白。各端需使用相同的标识。 |
| `data.score` | Int | 否 | 用户为该消息上的这种 Reaction 设置的 [个人分值](message_reaction_overview.html#个人分值和总分)。范围为 1-1,000,000，默认为 `1`。 |
| `data.ext` | JSON | 否 | 该用户这条记录的自定义扩展信息。按 UTF-8 编码后最多 1,024 字节，默认为 `{}`。 |
| `data.enforceUnique` | Bool | 否 | 是否 [仅保留本次指定的表情](#唯一添加)。<br/> - （默认）`false` 保留其他表情。<br/> - `true` 移除该用户在当前消息上的其他表情。 |
| `data.skipPush` | Bool | 否 | 是否跳过本次 Reaction 离线推送。<br/> - （默认）`false` 表示按应用配置和 [推送条件](message_reaction_overview.html#离线推送) 处理，无法开启应用的离线推送功能。<br/> - `true` 表示跳过本次推送，不影响在线通知。 |
| `data.emojiCode` | String | 否 | [离线推送中展示的 Unicode 表情](message_reaction_overview.html#控制单次推送和表情展示)，例如 `👏`。省略时使用不含表情的文案。该值不参与统计，也不保存到用户记录中。 |
| `meta` | JSON | 否 | 本次请求的附加信息。 |
| `meta.timestamp` | Long | 否 | 发起请求的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 否 | 请求 ID。传入时须同时设置请求头 `X-Request-ID`，两者的值须一致。 |

## 响应示例

以下三个成功响应依次对应上面的三个请求。HTTP 状态码均为 `200`。服务端在响应头 `X-Request-ID` 和响应体 `meta.requestId` 中返回相同的请求 ID。

### 首次添加成功

Alice 首次为该消息添加鼓掌表情，服务端新增一条用户 Reaction 记录。响应中的 `changes` 数组包含一条变更记录，`event` 的值为 `reaction.new`。Bob 和 Alice 的个人分值分别为 1 和 2，因此鼓掌人数（`count`）为 2，总分（`scoreSum`）为 3。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "userId": "alice",
    "updatedAt": "1795507380000",
    "changes": [
      {
        "event": "reaction.new",
        "reaction": "clap",
        "after": {
          "score": 2,
          "ext": {
            "badge": "gold"
          },
          "createdAt": "1795507380000",
          "updatedAt": "1795507380000"
        },
        "count": 2,
        "scoreSum": 3
      }
    ]
  },
  "meta": {
    "timestamp": 1795507380020,
    "requestId": "202612240001"
  }
}
```

### 重复添加成功

本次没有新增或移除记录，`changes` 为空数组，`data.updatedAt` 保持不变。鼓掌人数仍为 2，总分仍为 3。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "userId": "alice",
    "updatedAt": "1795507380000",
    "changes": []
  },
  "meta": {
    "timestamp": 1795507381020,
    "requestId": "202612240002"
  }
}
```

### 唯一添加成功

移除 Alice 的鼓掌记录后，只有 Bob 仍在鼓掌，鼓掌人数和总分都变为 1。新增 Alice 的爱心记录后，爱心人数和总分也都为 1。两条变更分别返回各自表情的统计结果。

```json
{
  "data": {
    "msgId": "997625372793113144",
    "userId": "alice",
    "updatedAt": "1795507382000",
    "changes": [
      {
        "event": "reaction.deleted",
        "reaction": "clap",
        "after": null,
        "count": 1,
        "scoreSum": 1
      },
      {
        "event": "reaction.new",
        "reaction": "love",
        "after": {
          "score": 1,
          "ext": {
            "badge": "gold"
          },
          "createdAt": "1795507382000",
          "updatedAt": "1795507382000"
        },
        "count": 1,
        "scoreSum": 1
      }
    ]
  },
  "meta": {
    "timestamp": 1795507382020,
    "requestId": "202612240003"
  }
}
```

## 响应 body 字段

成功时，`data.changes` 列出本次操作实际产生的变更。请按每条变更的 `event` 和 `reaction` 识别操作类型和表情种类。

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `data` | JSON | 本次添加操作的结果。 |
| `data.msgId` | String | 原消息 ID，与请求 URL 中的 `msgId` 一致。 |
| `data.userId` | String | 本次添加 Reaction 的用户 ID，与请求体中的 `data.userId` 一致。 |
| `data.updatedAt` | String | 该消息的 Reaction 最近更新时间，Unix 毫秒时间戳。无变更时保持不变。 |
| `data.changes` | JSON Array | 本次新增或移除的用户记录。无变更时为 `[]`。 |
| `data.changes[].event` | String | `reaction.new` 表示新增记录。唯一添加时，每移除一条已有记录，返回一条 `reaction.deleted` 变更。 |
| `data.changes[].reaction` | String | 发生变更的 Reaction 标识。唯一添加时，被移除的表情与请求中指定的表情不同。 |
| `data.changes[].after` | JSON 或 Null | 新增记录的详情。移除记录时为 `null`，此时没有下列四个子字段。 |
| `data.changes[].after.score` | Int | 本次操作后，该用户对这条消息上该种 Reaction 的个人分值。 |
| `data.changes[].after.ext` | JSON | 该用户为这条记录设置的自定义扩展信息。 |
| `data.changes[].after.createdAt` | String | 用户创建当前这条 Reaction 记录的时间，Unix 毫秒时间戳。删除后重新添加时，取重新添加的时间。 |
| `data.changes[].after.updatedAt` | String | 该记录最近一次更新的时间，Unix 毫秒时间戳。首次添加时与 `createdAt` 相同。 |
| `data.changes[].count` | Int | 本次操作后，在这条消息上添加了该种 Reaction 的用户数。同一用户只计一次。 |
| `data.changes[].scoreSum` | Long | 本次操作后，该种 Reaction 在当前消息上的总分，即所有仍保留该表情的用户的个人分值之和。 |
| `meta` | JSON | 本次响应的附加信息。 |
| `meta.timestamp` | Long | 服务端返回响应的 Unix 时间戳，单位为毫秒。 |
| `meta.requestId` | String | 请求 ID。排查问题时，可使用该值定位请求。 |

## 错误码

请求失败时，响应包含 `error` 和 `meta`，不包含 `data`。例如，未传入 `Authorization` 请求头时，平台可返回 HTTP `401`。

```json
{
  "error": {
    "code": 4011001,
    "message": "missing authorization header"
  },
  "meta": {
    "timestamp": 1795507383030,
    "requestId": "202612240004"
  }
}
```

| 参数 | 类型 | 描述 |
| :--- | :--- | :--- |
| `error` | JSON | 错误信息。 |
| `error.code` | Int | 业务错误码。请结合 HTTP 状态码判断失败原因。 |
| `error.message` | String | 错误提示，供排查问题时参考。 |
| `meta` | JSON | 响应的附加信息，字段与成功响应相同。 |
| `meta.timestamp` | Long | 响应时间，Unix 毫秒时间戳。 |
| `meta.requestId` | String | 本次请求的请求 ID。 |

请根据 HTTP 状态码和业务错误码（`error.code`）判断失败原因。错误提示（`error.message`）仅供排查问题时参考，请勿根据提示文本判断业务结果。

下表列出常见错误。`—` 表示该接口的业务错误码或提示原文尚未确认，排查时请查看实际响应。

| HTTP 状态码 | 业务错误码 | 错误提示 | 可能原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| 400 | `4000003` | `invalid request ID` | 请求头 `X-Request-ID` 格式错误。 | 省略该请求头，或传入 1～19 位十进制数字，最大值为 `9223372036854775807`。 |
| 400 | — | — | 请求路径中的 `msgId` 格式错误。 | 使用原消息的消息 ID，检查路径中是否含有多余字符。 |
| 400 | — | — | `data.userId` 或 `data.reaction` 缺失或无效。 | 传入有效的用户 ID。Reaction 标识不能是空字符串或全为空白，最多 128 个 Unicode 码点。 |
| 400 | — | — | `data.score` 或 `data.ext` 的类型或取值不符合要求。 | `data.score` 应为 1～1,000,000 的整数。`data.ext` 应为 JSON 对象，按 UTF-8 编码后不超过 1,024 字节。 |
| 400 | — | — | 请求体格式错误，或包含重复键、未知字段。 | 对照[请求 body 参数](#请求-body-参数)检查 JSON 结构、字段名和字段类型。 |
| 401 | `4011001` | `missing authorization header` | 缺少 `Authorization` 请求头，或其值为空。 | 在请求头中传入 `Authorization: Bearer <YourAppToken>`。 |
| 401 | `4011001` | `invalid authorization header` | `Authorization` 的格式错误或缺少令牌。 | 检查 `Bearer` 后是否有空格，并传入有效的 App Token。 |
| 403 | — | — | 应用未开通 Reaction。 | 检查应用套餐是否包含 Reaction，并确认功能已开通。 |
| 403 | — | — | 应用使用的 Reaction 版本与接口版本不匹配。 | 确认应用支持新版 Reaction。旧版应用请调用对应的旧版接口。 |
| 404 | `4041001` | `not found` | 请求路径未匹配到接口。 | 核对[请求 URL](#请求-url)，检查接口版本、路径和拼写。 |
| 404 | — | — | 原消息不存在或已失效。 | 核对 `msgId`，确认原消息未被撤回或从服务端删除，且未超过[消息有效期](message_reaction_overview.html#消息有效期和状态同步)。 |
| 405 | `4051001` | `method not allowed` | 请求方法错误。 | 请使用 `POST` 方法。 |
| 413 | — | — | 请求体过大。 | 减小请求体，检查自定义扩展信息的大小。 |
| 415 | — | — | 请求体的媒体类型不受支持。 | 将 `Content-Type` 设为 `application/json`。 |
| 429 | `4291001` | `rate limit exceeded` | 应用的请求频率超过平台限制。 | 降低同一 App Key 下的请求频率。若响应头包含 `Retry-After`，请等待指定秒数后重试。 |
| 429 | — | — | 单个用户或单条消息的 Reaction 写请求频率超过上限。 | 降低该用户或该消息的写请求频率，按响应头 `Retry-After` 指定的秒数等待后重试。 |
| 500 | `5001001` | `internal server error` | 平台处理请求时发生内部错误。 | 如问题持续出现，请向环信技术支持提供 `meta.requestId`。 |
| 503 | — | — | 依赖服务暂时不可用，或聊天室所在集群未部署新版聊天室架构。 | 稍后重试。若仅聊天室请求持续失败，请提供 `meta.requestId`，联系环信技术支持确认集群配置。 |
| 504 | — | — | 请求处理超时。 | 重试前先[查询当前记录](./message_reaction_get_by_msg_id.md)，确认本次操作是否已生效。 |

**表情种类达到上限时**，可以添加该消息上已有的表情。若需添加新种类，请在该消息的表情种类数降至上限以下后重试。

若鉴权格式正确但仍无法通过验证，请检查 App Token 是否已过期，以及是否属于当前应用。其他错误详见[响应状态码](error.html)。

<!-- 错误码核对依据：Fusion dev a99c994 的 v6 平台通用错误及 Reaction PRD v1.2 §5.7。管理员接口的专属错误码、提示和 HTTP 状态需在发布前核对。种类超限在 PRD 中为 HTTP 400（建议码 4003002），SDK 实现为 HTTP 409（4090001），管理员接口尚未确认。 -->
