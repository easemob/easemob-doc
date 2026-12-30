# 批量查询 Reaction 的添加用户

## 功能说明

你可以一次查询一条消息下所有表情回复（Reaction）的添加情况。对于每种表情，接口分别返回添加该表情的用户总数、用户 ID 列表以及指定用户是否已添加该表情。用户 ID 列表按添加该表情的时间正序排列，最早添加的用户排在首位。

例如，在群聊消息下，你可以展示添加每种表情的用户总数和最早添加该表情的两名用户的头像，还可以高亮指定用户已添加的表情。

查询不会更改消息的 Reaction，也不会触发 Reaction 变更通知。

## 使用限制

- 支持单聊和群聊消息，不支持聊天室和消息话题中的消息。
- 每次只能传入一个消息 ID。如需同时查询多条消息的表情概览，参见 [根据消息 ID 获取 Reaction](reaction_get_by_msg_id.html)。
- 每种表情最多返回 50 个用户 ID。若添加人数超过 50 人，仅返回最早添加该表情的 50 名用户的 ID。该接口不支持分页。如需查看某种表情的全部添加者，参见 [根据消息 ID 和表情 ID 获取 Reaction 信息](reaction_get_by_msg_id_emoji_id.html)。

## 开通服务

要使用 Reaction 功能，你需要在 [环信控制台](https://console.easemob.com/user/login) 开通。详见 [环信控制台文档](/product/console/basic_message.html#消息表情回复)。

## 调用频率上限

100 次/秒/App Key

## 请求 URL

```http
POST https://{host}/{org_name}/{app_name}/reaction/user/{userId}/detail/batch
```

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `userId` | String | 是 | 指定用户的 ID。响应中的 `state` 表示该用户是否已添加对应的表情。 |

关于请求 URL 中其他参数的说明，详见 [请求 URL 参数介绍](overview.html#请求-url)。

## 请求示例

以下示例查询一条群聊消息下的所有表情。将 `userId` 设为 `alice`，可查看 `alice` 是否已添加每种表情。将 `limit` 设为 `2`，每种表情最多返回前两名添加者的用户 ID。

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token
curl -X POST 'https://XXXX/XXXX/XXXX/reaction/user/alice/detail/batch' \
  -H 'Content-Type: application/json' \
  -H 'Accept: application/json' \
  -H 'Authorization: Bearer <YourAppToken>' \
  -d '{
    "msgId": "997625372793113144",
    "limit": 2
  }'
```

## 请求 header 参数

关于 `Content-Type`、`Accept` 和 `Authorization` 的通用格式，详见 [请求 header 参数说明](overview.html#请求-header)。

## 请求 body 参数

请求 Body 为 JSON 对象，参数如下。

| 参数 | 类型 | 是否必需 | 描述 |
| :--- | :--- | :--- | :--- |
| `msgId` | String | 是 | 待查询消息的消息 ID，不能为空。 |
| `limit` | Int | 否 | 每种表情最多返回的用户 ID 数量，取值范围为 1-50，默认为 `50`。若该参数不传，服务端返回最早添加 Reaction 的 50 名用户。若添加人数超过该值，仅返回最早添加该表情的 `limit` 名用户的 ID。 |

## 响应示例

以下为 HTTP 状态码为 `200` 时的响应示例。共有 5 名用户添加了 `emoji_1`，最早添加该表情的两名用户依次是 `bob` 和 `carol`。由于 `limit` 为 `2`，`userList` 只返回 `["bob", "carol"]`，`count` 仍为 `5`。若将 `limit` 设为 `1`，则 `userList` 只返回 `["bob"]`。

```json
{
  "requestStatusCode": "ok",
  "data": [
    {
      "reaction": "emoji_1",
      "count": 5,
      "state": true,
      "userList": ["bob", "carol"]
    },
    {
      "reaction": "emoji_2",
      "count": 1,
      "state": false,
      "userList": ["dave"]
    }
  ]
}
```

如果查询成功且消息没有任何表情回复，`data` 为空数组。

```json
{
  "requestStatusCode": "ok",
  "data": []
}
```

## 响应 body 字段

如果返回的 HTTP 状态码为 `200`，表示请求成功，响应 body 包含以下字段：

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `requestStatusCode` | String | 请求结果。`ok` 表示查询成功。 |
| `data` | JSON Array | 该消息的所有 Reaction，每个元素对应一种表情。表情的排列顺序不固定，请根据 `reaction` 区分表情。 |

`data` 数组中每个对象包含以下字段。

| 字段 | 类型 | 描述 |
| :--- | :--- | :--- |
| `reaction` | String | 表情 ID，对应 [添加 Reaction](reaction_add.html) 时传入的 `message`。 |
| `count` | Int | 添加该表情的用户总数，不受 `limit` 限制。 |
| `state` | Bool | 请求路径中的 `userId` 对应的用户是否添加了该表情。<br/> - `true` 表示已添加。<br/> - `false` 表示未添加。 |
| `userList` | String Array | 按添加该表情的时间正序排列的用户 ID 列表，最早添加的用户排在首位。最多返回 `limit` 个 ID，不足时返回所有用户 ID。已注销用户保留原用户 ID。 |

## 常见错误与排查

### 错误码

如果返回的 HTTP 状态码非 `200`，表示请求失败，可能提示以下错误码：

| HTTP 状态码 | 错误类型 | 错误提示 | 可能原因 | 处理建议 |
| :--- | :--- | :--- | :--- | :--- |
| 400 | Bad Request | `this appKey is not open reaction service!` | 当前应用未开通消息表情回复。 | 确认 URL 中的组织名和应用名，在 [环信控制台](https://console.easemob.com/user/login) 开通该服务。 详见 [开通服务](#开通服务)。|
| 401 | unauthorized | `Unable to authenticate (OAuth)` | 身份验证失败。 | 检查 `Bearer` 后是否有空格，并确认 App Token 属于请求 URL 中的应用。若已过期，请重新获取 App Token 后重试。 |
| 403 | per_app_domain_mismatch | `This application has a fixed domain enabled. Please use the assigned application domain.` | 应用已启用固定域名，实际请求域名不匹配。 | 将 `host` 改为分配给该应用的域名。 |
| 429 | reach_limit | `This request has reached api limit.` | 请求触发网关限流。 | 合并重复请求，降低并发数，逐步延长重试间隔。 |

其他 HTTP 状态码的含义参见 [响应状态码](error.html)。

### 常见问题

**为什么 `state` 为 `true`，但 `userList` 中没有指定用户？**

`state` 表示请求路径中的用户是否已添加该表情，不受 `limit` 限制。例如，`alice` 在 `bob` 和 `carol` 之后添加了 `emoji_1`。当 `limit` 为 `2` 时，`userList` 中只有 `bob` 和 `carol`，但 `alice` 对应的 `state` 仍为 `true`。

**如何查看超出 `limit` 的其他用户？**

当 `count` 大于 `userList` 的长度时，可调用 [单个表情的分页查询接口](reaction_get_by_msg_id_emoji_id.html)，将消息 ID 作为 `msgId`，将返回的 `reaction` 作为 `message`，从第一页开始查询。该接口按添加时间正序返回，请按其鉴权和分页说明调用。

**请求失败时，如何排查消息 ID 和访问权限？**

先确认 `msgId` 为非空的消息 ID 字符串。若传入 `limit`，其值应为 1-50 的整数。再确认消息存在，且 App Token 与消息属于同一应用。若收到 `404`，还需核对请求路径和集群是否已开放此接口。请求失败时，请保留 HTTP 状态码和错误信息，避免将失败当作消息没有表情回复。
