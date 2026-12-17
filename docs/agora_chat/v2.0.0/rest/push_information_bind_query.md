# Retrieving push notification bindings

## Feature description

This method retrieves push notification bindings for all of the current user's devices.

## Rate limit

This API, the other user account management APIs, and the offline push notification APIs share a limit of 100 requests per second per App Key. For details, see [API rate limits](https://docs.agora.io/en/api-reference/api-ref/im?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Foffline-push%2Foverview#user-system-integration).

## HTTP request

```http
GET https://{host}/app-id/{app_id}/users/{userId}/push/binding
```

### Path parameter

| Parameter | Type | Description | Required |
| :------- | :----- | :----------------------------- | :------- |
| `userId` | String | 要查询哪个用户的推送绑定信息。 | Yes |

For other parameters and detailed descriptions, see [Common parameters](#param).

### Request header

| Parameter       | Type   | Description                                                  | Required |
| :-------------- | :----- | :----------------------------------------------------------- | :------- |
| `Content-Type`  | String | The content type. Set it to `application/json`.              | Yes      |
| `Accept`        | String | The content type. Set it to `application/json`.              | Yes      |
| `Authorization` | String | The authentication token of the user or administrator, in the format of `Bearer ${token}`, where `Bearer` is a fixed character, followed by an English space, and then the obtained token value. | Yes      |

## HTTP response

如果返回的 HTTP 状态码为 `200`，表示请求成功，响应包体中包含以下字段：

| Parameter | Type | Description |
| :--------- | :---- | :----------------------------------------------------------- |
| `entities` | Array | 当前用户的所有设备的推送绑定信息列表。若当前用户的任何设备均无推送绑定信息，则返回空列表。 |
| - `device_id` | String | 移动端设备标识，服务端用于识别设备，进行推送信息的绑定和解绑。 |
| - `notifier_name` | String | 推送证书名称。 |
| - `device_token` | String | 推送设备 token。 |
| `timestamp` | Long | Unix 时间戳，单位为毫秒。 |
| `action` | String | 请求方法。 |
| `duration` | Int | 从发送请求到响应的时长，单位为毫秒。 |

If the returned HTTP status code is not 200, the request fails. You can refer to [Status code](../http-status-codes) for possible causes.

## Example

### Request example

```shell
curl -X GET 'https://XXXX/app-id/{app_id}/users/XXXX/push/binding' \
-H 'Content-Type: application/json' \
-H 'Accept: application/json' \
-H 'Authorization: Bearer <YourAppToken>'
```

### Response example

```json
{
  "timestamp": 1688031327535,
  "entities": [
    {
      "device_id": "8ce08cad-9369-XXXX-XXXX-695a0d247cda",
      "device_token": "BAEAAAAAB.jkuDmf8hRUPDgOel-XXXX_XXXX_Ksoqxo8Y",
      "notifier_name": "104410638"
    },
    {
      "device_id": "8ce08cad-9369-XXXX-XXXX-695a0d247cda",
      "device_token": "BAEAAAAAB.jkuDmf8hRUPDgOel-XXXX_XXXX_Ksoqxo8Y",
      "notifier_name": "104410638"
    }
  ],
  "action": "get",
  "duration": 6
}
```
