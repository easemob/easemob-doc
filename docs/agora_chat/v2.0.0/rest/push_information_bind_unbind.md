# Binding and unbinding push notification information

## Feature description

This method binds push notification information to a user's device or removes an existing binding. Each binding includes a device ID, a device token, and a push certificate.

- The Agora Chat SDK assigns a unique **device ID** to each device.
- A **device token** identifies an instance of your app on a specific device. The push notification provider uses the token to route messages to the device, which then notifies the app. For example, when your app first starts, the Firebase Cloud Messaging (FCM) SDK generates a registration token for that app instance.
- The push notification provider issues a **push certificate** for each app.

Your app obtains the device token and certificate name from the push notification provider and sends them to the Chat server. The Chat server uses the device token to send push notifications to the user.

## Rate limit

This API, the other user account management APIs, and the offline push notification APIs share a limit of 100 requests per second per App Key. For details, see [API rate limits](https://docs.agora.io/en/api-reference/api-ref/im?from=%2Fen%2Frealtime-media%2Fim%2Fbuild%2Fnotifications-and-event-handling%2Foffline-push%2Foverview#user-system-integration).

## HTTP request

```http
PUT https://{host}/app-id/{app_id}/users/{userId}/push/binding
```

For other parameters and detailed descriptions, see [Common parameters](#param).

### Path parameter

| Parameter | Type | Description | Required |
| :--------- | :----- | :------- | :------------------ |
| `userId` | String | 要绑定或解绑哪个用户的设备与推送信息。 | Yes |

For other parameters and detailed descriptions, see [Common parameters](#param).

### Request header

| Parameter       | Type   | Description                                                  | Required |
| :-------------- | :----- | :----------------------------------------------------------- | :------- |
| `Content-Type`  | String | The content type. Set it to `application/json`.              | Yes      |
| `Accept`        | String | The content type. Set it to `application/json`.              | Yes      |
| `Authorization` | String | The authentication token of the user or administrator, in the format of `Bearer ${token}`, where `Bearer` is a fixed character, followed by an English space, and then the obtained token value. | Yes      |

### Request body

| Parameter | Type | Description | Required |
| :-------------- | :----- | :----------------------------------------------------------- | :------- |
| `device_id` | String | 移动端设备标识，服务端用于识别设备，进行推送信息的绑定和解绑。 | Yes |
| `notifier_name` | String | 推送证书名称。<br/> - 传入的证书名称必需与你在 [Agora Console](https://console.agora.io/) 的 **Create push certification** 页面上填写的证书名称一致，否则推送失败。<br/> - 若 `notifier_name` 为空，表示解除当前设备与所有推送信息的绑定。 | Yes |
| `device_token` | String | 推送设备 token。错误的信息会推送失败，且服务端自动解除绑定。若 `device_token` 为空，则会解除当前用户当前设备 ID 和当前证书名的绑定。 | Yes |

## HTTP response

如果返回的 HTTP 状态码为 `200`，表示请求成功，响应包体中包含以下字段：

| Parameter | Type | Description |
| :---------- | :----- | :----------------------------------------------------------- |
| `entities` | Array | 当前设备绑定的推送信息列表。如果发送该绑定请求后该设备无任何推送绑定信息，则返回空列表。 |
| - `device_id` | String | 移动端设备标识，服务端用于识别设备，进行推送信息的绑定和解绑。 |
| - `notifier_name` | String | 推送证书名称。 |
| - `device_token` | String | 推送设备 token。 |
| `timestamp` | Long | Unix 时间戳，单位为毫秒。 |
| `action` | String | 请求方法。 |
| `duration` | Int | 从发送请求到响应的时长，单位为毫秒。 |

If the returned HTTP status code is not 200, the request fails. You can refer to [Status code](https://docs.agora.io/en/api-reference/api-ref/im/http-status-codes?from=%2Fen%2Frealtime-media%2Fim%2Freference%2Ferror-codes) for possible causes.

## Example

### Request example

**Bind**

```shell
curl -X PUT 'https://XXXX/app-id/{app_id}/users/XXXX/push/binding' \
-H 'Content-Type: application/json' \
-H 'Accept: application/json' \
-H 'Authorization: Bearer <YourAppToken>' \
-d '{
    "device_id": "8ce08cad-XXXX-XXXX-86c8-695a0d247cda",
    "device_token": "XXXX",
    "notifier_name": "104410638"
}'
```

**Unbind**

```shell
curl -X PUT 'https://XXXX/app-id/{app_id}/users/XXXX/push/binding' \
-H 'Content-Type: application/json' \
-H 'Accept: application/json' \
-H 'Authorization: Bearer <YourAppToken>' \
-d '{
    "device_id": "8ce08cad-XXXX-XXXX-86c8-695a0d247cda",
    "device_token": "",
    "notifier_name": "104410638"
}'
```

### Response example

**Bind**

```json
{
  "timestamp": 1688030642443,
  "entities": [
    {
      "device_id": "8ce08cad-9369-XXXX-XXXX-695a0d247cda",
      "device_token": "BAEAAAAAB.jkuDmf8hRUPDgOel-zX9exVlcjS1akCWQIUA3cBbB_DprnHMeFR11PV1of1sVNKPmKdKhMB22YuO8-Z_Ksoqxo8Y",
      "notifier_name": "104410638"
    }
  ],
  "action": "put",
  "duration": 28
}
```

**Unbind**

```json
{
  "timestamp": 1688030767345,
  "entities": [],
  "action": "put",
  "duration": 24
}
```
