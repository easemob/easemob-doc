# Transferring chat room ownership

## Feature description

Transfer ownership of a chat room to another member of the same chat room.

## Rate limit

100 requests per second per App ID

## HTTP request

```http
PUT https://{host}/app-id/{app_id}/chatrooms/{chatroom_id}
```

#### Path parameter

| Parameter       | Type   | Description                                                  | Required |
| :------------ | :----- | :--------------- | :------- |
| `chatroom_id` | String | 要转让的聊天室的 ID。 | Yes |

For other parameters and detailed descriptions, see [Common parameters](#param).

### Request header

| Parameter       | Type   | Description                                                  | Required |
| :-------------- | :----- | :----------------------------------------------------------- | :------- |
| `Content-Type`  | String | The content type. Set it to `application/json`.              | Yes      |
| `Accept`        | String | The content type. Set it to `application/json`.              | Yes      |
| `Authorization` | String | The authentication token of the user or administrator, in the format of `Bearer ${token}`, where `Bearer` is a fixed character, followed by an English space, and then the obtained token value. | Yes      |

### Request body

| Parameter       | Type   | Description        |
| :--------- | :----- | :------------------------ |
| `newowner` | String | 聊天室新的所有者的用户 ID。 |

## HTTP response

如果返回的 HTTP 状态码为 `200`，表示请求成功，响应包体中包含以下字段：

| Parameter       | Type   | Description        |
| :------------------- | :----- | :------------ |
| `data`               | JSON   | 数据详情。 |
| - `newowner` | Boolean | 操作结果：<br/> - `true`：转让成功。<br/> - `false`：转让失败。 |

响应体中的其他参数说明如下表所示：

| Parameter       | Type   | Description        |
| :---------------- | :----- | :----------------------------------------------------------------------------- |
| `action`          | String | 请求方法。                                                                     |
| `uri`             | String | 请求 URL。                                                                     |
| `entities`        | JSON Array   | 响应实体。           |
| `timestamp`       | Long   | Unix 时间戳，单位为毫秒。                                                      |
| `duration`        | Int    | 从发送请求到响应的时长，单位为毫秒。                                           |

If the returned HTTP status code is not 200, the request fails. You can refer to [Status code](../http-status-codes) for possible causes.

### Error codes

| HTTP 状态码        | 错误类型 | 错误提示          | 可能原因 | 处理建议 |
| :----------- | :--- | :------------- | :----------- | :----------- |
| 401     | unauthorized | Unable to authenticate (OAuth) | token 不合法，可能过期或 token 错误。 | 使用新的 token 访问。|
| 404     | resource_not_found | grpID XX does not exist! | 聊天室 ID 不存在。 | 传入存在的合法的聊天室 ID。 |
| 404     | resource_not_found | username XX doesn't exist! | 传入的聊天室新所有者的用户 ID 不存在。 | 传入存在的合法的用户 ID。|
| 403     | forbidden_op     | "new owner and old owner are the same" | 新的聊天室所有者和旧的所有者不能是同一聊天室成员。 | 传入的聊天室新所有者的用户 ID 不能与旧的所有者的用户 ID 相同。|

## Example

### Request example

```shell
# 将 <YourAppToken> 替换为你在服务端生成的 App Token

curl -X PUT 'https://XXXX/app-id/{app_id}/chatrooms/66XXXX85'   \
-H 'Content-Type: application/json' \
-H 'Accept: application/json' \
-H 'Authorization: Bearer <YourAppToken>' \
-d '{
    "newowner": "user2"
   }' 
```

### Response example

```json
{
  "action": "put",
  "uri": "https://XXXX/XXXX/XXXX/chatrooms/66XXXX85",
  "entities": [],
  "data": {
    "newowner": true
  },
  "timestamp": 1542537813420,
  "duration": 0
}
```
